// Client portal ("Mis citas", "Mis casos"). Contract: Endpoints.md → "Client portal (Mis citas / Mis casos)".
import { normalizeAppointment } from './calendar';

const API = () => `${process.env.REACT_APP_BASE_URL}/web/api/v1`;

function authConfig() {
    return { headers: { Authorization: localStorage.getItem('access_token') } };
}

function unwrap(res, fallbackMessage) {
    const body = res && res.data ? res.data : {};
    if (body.status_code === 200) return body;
    const error = new Error(body.message || fallbackMessage);
    error.statusCode = body.status_code;
    throw error;
}

/** Upcoming first (soonest on top), then past (most recent on top). Adds local date/time. */
export function splitAppointments(appointments, now) {
    const at = (now || new Date()).getTime();
    const items = (appointments || []).map(normalizeAppointment);
    const endOf = (a) => new Date(a.end_at || a.start_at).getTime();
    const upcoming = items.filter((a) => endOf(a) >= at && a.status === 'scheduled')
        .sort((a, b) => new Date(a.start_at) - new Date(b.start_at));
    const past = items.filter((a) => !(endOf(a) >= at && a.status === 'scheduled'))
        .sort((a, b) => new Date(b.start_at) - new Date(a.start_at));
    return { upcoming, past };
}

/** A client may cancel only a scheduled appointment that has not started. */
export function canCancel(appt, now) {
    return Boolean(appt && appt.status === 'scheduled' && new Date(appt.start_at).getTime() > (now || new Date()).getTime());
}

export async function listMyAppointments(axios) {
    const res = await axios.get(`${API()}/user/appointments`, authConfig());
    return unwrap(res, 'Unable to load appointments').appointments || [];
}

export async function cancelMyAppointment(axios, appointmentId) {
    const res = await axios.put(`${API()}/user/appointments/${encodeURIComponent(appointmentId)}/cancel`, {}, authConfig());
    return unwrap(res, 'Unable to cancel appointment').appointment;
}

export async function listMyCases(axios) {
    const res = await axios.get(`${API()}/user/cases`, authConfig());
    return unwrap(res, 'Unable to load cases').cases || [];
}

export async function getMyCase(axios, caseId) {
    const res = await axios.get(`${API()}/user/cases/${encodeURIComponent(caseId)}`, authConfig());
    return unwrap(res, 'Unable to load case').case;
}
