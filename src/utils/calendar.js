// Lawyer calendar + client booking helpers (same endpoints as iOS).
// Contract: Endpoints.md → "Lawyer calendar (lawyer side)" and "Follow-up endpoints from a lawyer card".

import moment from 'moment';
import 'moment/locale/es';
import 'moment/locale/fr';
import 'moment/locale/ar';

// Importing a moment locale switches the global locale; keep the app default and pick
// the language per call with calendarMoment().
moment.locale('en');

const API = () => `${process.env.REACT_APP_BASE_URL}/web/api/v1`;

/** moment instance in the UI language (es/en/fr/ar). */
export function calendarMoment(value, format, language) {
    const m = format ? moment(value, format, true) : moment(value);
    return m.locale(language || 'es');
}

export const SLOT_LENGTHS = [30, 45, 60, 90];
export const APPOINTMENT_TYPES = ['online', 'in-person'];
// Monday first, as shown in the UI. Values are the API's day_of_week (0 = Sunday … 6 = Saturday).
export const WEEK_DAYS = [1, 2, 3, 4, 5, 6, 0];

const pad = (n) => String(n).padStart(2, '0');

function authConfig(json) {
    const headers = { Authorization: localStorage.getItem('access_token') };
    if (json) headers['Content-Type'] = 'application/json';
    return { headers };
}

function unwrap(res, fallbackMessage) {
    const body = res && res.data ? res.data : {};
    if (body.status_code === 200) return body;
    const error = new Error(body.message || fallbackMessage);
    error.statusCode = body.status_code;
    throw error;
}

/** "YYYY-MM-DD" in the browser's time zone. */
export function dayKey(date) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** "HH:mm" in the browser's time zone. */
export function timeKey(date) {
    return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function browserTimezone() {
    try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Mexico_City';
    } catch (e) {
        return 'America/Mexico_City';
    }
}

/**
 * API appointments carry start_at/end_at (ISO). Adds local `date`/`time`/`end_time` for display.
 * Legacy/mock items that already have date/time are kept as-is.
 */
export function normalizeAppointment(appt) {
    if (!appt) return appt;
    if (appt.start_at) {
        const start = new Date(appt.start_at);
        const end = appt.end_at ? new Date(appt.end_at) : null;
        if (!isNaN(start.getTime())) {
            return {
                ...appt,
                date: dayKey(start),
                time: timeKey(start),
                end_time: end && !isNaN(end.getTime()) ? timeKey(end) : '',
                status: appt.status || 'scheduled',
            };
        }
    }
    return { ...appt, status: appt.status || 'scheduled' };
}

/** Visible agenda: cancelled appointments are hidden (same as iOS). Sorted by date/time. */
export function visibleAppointments(appointments) {
    return (appointments || [])
        .map(normalizeAppointment)
        .filter((a) => a && a.status !== 'cancelled')
        .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
}

/** New start/end ISO strings for a local date + time, keeping the original duration. */
export function rescheduleTimes(appt, date, time) {
    const start = new Date(`${date}T${time}:00`);
    if (isNaN(start.getTime())) return null;
    const oldStart = appt.start_at ? new Date(appt.start_at) : null;
    const oldEnd = appt.end_at ? new Date(appt.end_at) : null;
    const duration = oldStart && oldEnd && oldEnd > oldStart ? oldEnd - oldStart : 60 * 60000;
    return { start_at: start.toISOString(), end_at: new Date(start.getTime() + duration).toISOString() };
}

/** weekly_windows → { [day_of_week]: { enabled, blocks: [{start_time, end_time}] } } for all 7 days. */
export function windowsToDayMap(windows) {
    const map = {};
    WEEK_DAYS.forEach((d) => { map[d] = { enabled: false, blocks: [] }; });
    (windows || []).forEach((w) => {
        const day = map[w.day_of_week];
        if (!day) return;
        if (w.enabled !== false) day.enabled = true;
        day.blocks.push({ start_time: w.start_time, end_time: w.end_time });
    });
    WEEK_DAYS.forEach((d) => {
        if (map[d].blocks.length === 0) map[d].blocks.push({ start_time: '09:00', end_time: '17:00' });
    });
    return map;
}

/** Inverse of windowsToDayMap. Days off are sent with enabled:false so an all-off week is not "empty" (= default). */
export function dayMapToWindows(dayMap) {
    const result = [];
    WEEK_DAYS.forEach((d) => {
        const day = dayMap[d];
        if (!day) return;
        day.blocks.forEach((b) => {
            if (b.start_time && b.end_time) {
                result.push({ day_of_week: d, start_time: b.start_time, end_time: b.end_time, enabled: Boolean(day.enabled) });
            }
        });
    });
    return result;
}

/** Returns the first enabled day whose block does not end after it starts, or null. */
export function invalidDay(dayMap) {
    for (const d of WEEK_DAYS) {
        const day = dayMap[d];
        if (day && day.enabled && day.blocks.some((b) => !b.start_time || !b.end_time || b.end_time <= b.start_time)) return d;
    }
    return null;
}

// ---- API (lawyer side) ----

export async function getAvailability(axios, taskerId) {
    const res = await axios.get(`${API()}/tasker/${taskerId}/availability`, authConfig());
    return unwrap(res, 'Unable to load availability').availability;
}

export async function saveAvailability(axios, taskerId, availability) {
    const res = await axios.put(`${API()}/tasker/${taskerId}/availability`, availability, authConfig(true));
    return unwrap(res, 'Unable to save availability').availability;
}

export async function listAppointments(axios, taskerId) {
    const res = await axios.get(`${API()}/tasker/appointments/${taskerId}`, authConfig());
    return unwrap(res, 'Unable to load appointments').appointments || [];
}

export async function updateAppointment(axios, taskerId, appointmentId, fields) {
    const res = await axios.put(`${API()}/tasker/appointments/${appointmentId}`, { ...fields, tasker_id: taskerId }, authConfig(true));
    return unwrap(res, 'Unable to update appointment').appointment;
}

export async function cancelAppointment(axios, taskerId, appointmentId) {
    const res = await axios.put(`${API()}/tasker/appointments/${appointmentId}/cancel`, { tasker_id: taskerId }, authConfig(true));
    return unwrap(res, 'Unable to cancel appointment').appointment;
}

/** Opens a case for the client who booked this appointment; the client then sees it in "Mis casos". */
export async function createCaseFromAppointment(axios, taskerId, appointmentId, referenceId, description) {
    const res = await axios.post(`${API()}/tasker/cases`, {
        tasker_id: taskerId,
        appointment_id: appointmentId,
        reference_id: referenceId,
        description: description || '',
    }, authConfig(true));
    return unwrap(res, 'Unable to create case').case;
}

// ---- API (client side) ----

export async function availableSlots(axios, taskerId, from, to) {
    const q = new URLSearchParams({ from, to, include_booked: '1' });
    const res = await axios.get(`${API()}/lawyers/${taskerId}/available-slots?${q.toString()}`, authConfig());
    return unwrap(res, 'Unable to load available slots');
}

/** Books a slot. A 409 means it was just taken (error.statusCode === 409). */
export async function bookAppointment(axios, taskerId, payload) {
    const res = await axios.post(`${API()}/lawyers/${taskerId}/appointments`, payload, authConfig(true));
    return unwrap(res, 'Unable to book appointment').appointment;
}
