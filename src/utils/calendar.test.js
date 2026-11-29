import {
    normalizeAppointment, visibleAppointments, windowsToDayMap, dayMapToWindows,
    invalidDay, rescheduleTimes, dayKey, timeKey,
} from './calendar';

describe('calendar utils', () => {
    test('normalizeAppointment derives local date/time from start_at', () => {
        const start = new Date(2026, 10, 30, 10, 30);
        const end = new Date(2026, 10, 30, 11, 30);
        const appt = normalizeAppointment({ appointment_id: 'a1', start_at: start.toISOString(), end_at: end.toISOString() });
        expect(appt.date).toBe(dayKey(start));
        expect(appt.time).toBe('10:30');
        expect(appt.end_time).toBe('11:30');
        expect(appt.status).toBe('scheduled');
    });

    test('mock appointments with date/time are kept', () => {
        const appt = normalizeAppointment({ appointment_id: 'm', date: '2026-06-23', time: '10:00' });
        expect(appt.date).toBe('2026-06-23');
        expect(appt.time).toBe('10:00');
    });

    test('visibleAppointments hides cancelled and sorts', () => {
        const list = visibleAppointments([
            { appointment_id: 'b', date: '2026-06-24', time: '09:00' },
            { appointment_id: 'c', date: '2026-06-23', time: '12:00', status: 'cancelled' },
            { appointment_id: 'a', date: '2026-06-23', time: '10:00' },
        ]);
        expect(list.map((a) => a.appointment_id)).toEqual(['a', 'b']);
    });

    test('day map round trip keeps days off with enabled:false', () => {
        const windows = [
            { day_of_week: 1, start_time: '09:00', end_time: '13:00' },
            { day_of_week: 1, start_time: '15:00', end_time: '19:00' },
            { day_of_week: 6, start_time: '10:00', end_time: '14:00', enabled: false },
        ];
        const map = windowsToDayMap(windows);
        expect(map[1].enabled).toBe(true);
        expect(map[1].blocks).toHaveLength(2);
        expect(map[6].enabled).toBe(false);
        expect(map[0].enabled).toBe(false);

        const out = dayMapToWindows(map);
        expect(out).toHaveLength(8); // 2 Monday blocks + 1 block for each of the other 6 days
        expect(out.filter((w) => w.enabled)).toHaveLength(2);
        expect(out.find((w) => w.day_of_week === 6)).toEqual({ day_of_week: 6, start_time: '10:00', end_time: '14:00', enabled: false });
    });

    test('invalidDay flags end before start only on enabled days', () => {
        const map = windowsToDayMap([{ day_of_week: 2, start_time: '18:00', end_time: '09:00' }]);
        expect(invalidDay(map)).toBe(2);
        map[2].enabled = false;
        expect(invalidDay(map)).toBeNull();
    });

    test('rescheduleTimes keeps the original duration', () => {
        const start = new Date(2026, 10, 30, 10, 0);
        const appt = { start_at: start.toISOString(), end_at: new Date(start.getTime() + 45 * 60000).toISOString() };
        const times = rescheduleTimes(appt, '2026-12-01', '16:15');
        const newStart = new Date(times.start_at);
        expect(dayKey(newStart)).toBe('2026-12-01');
        expect(timeKey(newStart)).toBe('16:15');
        expect(new Date(times.end_at) - newStart).toBe(45 * 60000);
        expect(rescheduleTimes(appt, 'bad', '10:00')).toBeNull();
    });
});
