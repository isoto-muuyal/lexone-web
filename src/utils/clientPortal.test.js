import { splitAppointments, canCancel, cancelMyAppointment } from './clientPortal';

const now = new Date('2026-11-29T12:00:00Z');
const at = (iso, extra = {}) => ({ appointment_id: iso, start_at: iso, end_at: new Date(new Date(iso).getTime() + 3600000).toISOString(), status: 'scheduled', ...extra });

describe('client portal utils', () => {
    test('splits upcoming (soonest first) and past (latest first)', () => {
        const { upcoming, past } = splitAppointments([
            at('2026-12-05T10:00:00Z'),
            at('2026-11-20T10:00:00Z'),
            at('2026-12-01T10:00:00Z'),
            at('2026-12-03T10:00:00Z', { status: 'cancelled' }),
            at('2026-11-25T10:00:00Z', { status: 'completed' }),
        ], now);
        expect(upcoming.map((a) => a.appointment_id)).toEqual(['2026-12-01T10:00:00Z', '2026-12-05T10:00:00Z']);
        expect(past.map((a) => a.appointment_id)).toEqual(['2026-12-03T10:00:00Z', '2026-11-25T10:00:00Z', '2026-11-20T10:00:00Z']);
    });

    test('only future scheduled appointments can be cancelled', () => {
        expect(canCancel(at('2026-12-01T10:00:00Z'), now)).toBe(true);
        expect(canCancel(at('2026-11-29T11:30:00Z'), now)).toBe(false);
        expect(canCancel(at('2026-12-01T10:00:00Z', { status: 'completed' }), now)).toBe(false);
    });

    test('cancel calls the client endpoint and surfaces API errors', async () => {
        const axios = { put: jest.fn().mockResolvedValue({ data: { status_code: 404, message: 'Appointment not found or can no longer be cancelled' } }) };
        await expect(cancelMyAppointment(axios, 'a1')).rejects.toThrow('can no longer be cancelled');
        expect(axios.put.mock.calls[0][0]).toMatch(/\/user\/appointments\/a1\/cancel$/);
    });
});
