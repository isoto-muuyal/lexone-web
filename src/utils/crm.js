// Lawyer CRM ("Administración de clientes"): clients, leads, consolidated calendar and
// the calendar feed used to sync with Google Calendar. Same endpoints as iOS and Android.
// API: lexone-api src/routes/crm.js.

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

export const CASE_STATUS_LABEL = {
    started: 'En curso',
    accepted: 'Aceptado',
    pending: 'Pendiente',
    settled: 'Conciliado',
    completed: 'Completado',
};

export const EVENT_KIND_LABEL = {
    appointment: 'Cita',
    block: 'Bloqueo',
    case_activity: 'Actividad de caso',
};

export const LEAD_SOURCE_LABEL = {
    consultation: 'Consulta',
    appointment: 'Cita',
};

export function listCrmClients(http, status) {
    const query = status ? `?status=${encodeURIComponent(status)}` : '';
    return http.get(`${API()}/crm/clients${query}`, authConfig())
        .then((res) => unwrap(res, 'No se pudieron cargar los clientes').clients || []);
}

export function getCrmClient(http, crmId) {
    return http.get(`${API()}/crm/clients/${encodeURIComponent(crmId)}`, authConfig())
        .then((res) => unwrap(res, 'No se pudo cargar el cliente').client);
}

export function listCrmLeads(http) {
    return http.get(`${API()}/crm/leads`, authConfig())
        .then((res) => unwrap(res, 'No se pudieron cargar los prospectos').leads || []);
}

export function listCrmEvents(http, from, to) {
    const query = `?from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}`;
    return http.get(`${API()}/crm/calendar${query}`, authConfig())
        .then((res) => unwrap(res, 'No se pudo cargar el calendario').events || []);
}

export function getCalendarFeed(http) {
    return http.get(`${API()}/crm/calendar/feed`, authConfig())
        .then((res) => unwrap(res, 'No se pudo cargar la sincronización'));
}

export function createCalendarFeed(http) {
    return http.post(`${API()}/crm/calendar/feed`, {}, authConfig())
        .then((res) => unwrap(res, 'No se pudo crear el enlace del calendario'));
}

export function deleteCalendarFeed(http) {
    return http.delete(`${API()}/crm/calendar/feed`, authConfig())
        .then((res) => unwrap(res, 'No se pudo desactivar la sincronización'));
}

/** Case-insensitive search over name, email and phone. */
export function filterBySearch(items, text) {
    const needle = (text || '').trim().toLowerCase();
    if (!needle) return items;
    return items.filter((item) => [item.name, item.email, item.phone]
        .some((value) => (value || '').toLowerCase().includes(needle)));
}

export function initials(name) {
    return (name || '?').split(' ').filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase() || '?';
}

/** First and last instant of a month (month is 1-12), in the browser's time zone. */
export function monthRange(year, month) {
    return {
        from: new Date(year, month - 1, 1, 0, 0, 0, 0),
        to: new Date(year, month, 0, 23, 59, 59, 999),
    };
}

/** Groups events by local day ("YYYY-MM-DD"), days in order, events by start time. */
export function groupEventsByDay(events) {
    const pad = (n) => String(n).padStart(2, '0');
    const groups = {};
    events.forEach((event) => {
        const start = new Date(event.start_at);
        const key = `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`;
        if (!groups[key]) groups[key] = [];
        groups[key].push(event);
    });
    return Object.keys(groups).sort().map((day) => ({
        day,
        events: groups[day].sort((a, b) => new Date(a.start_at) - new Date(b.start_at)),
    }));
}
