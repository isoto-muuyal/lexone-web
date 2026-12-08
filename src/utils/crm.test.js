import {
    filterBySearch, initials, monthRange, groupEventsByDay, listCrmClients, createCalendarFeed,
} from './crm';

describe('crm utils', () => {
    test('filterBySearch matches name, email or phone', () => {
        const items = [
            { name: 'Ana López', email: 'ana@example.com', phone: '555' },
            { name: 'Beto', email: '', phone: '777' },
        ];
        expect(filterBySearch(items, 'lóp')).toHaveLength(1);
        expect(filterBySearch(items, '777')[0].name).toBe('Beto');
        expect(filterBySearch(items, '  ')).toHaveLength(2);
    });

    test('initials handles empty names', () => {
        expect(initials('Ana María López')).toBe('AM');
        expect(initials('')).toBe('?');
    });

    test('monthRange covers the whole month', () => {
        const { from, to } = monthRange(2026, 2);
        expect(from.getDate()).toBe(1);
        expect(to.getMonth()).toBe(1);
        expect(to.getDate()).toBe(28);
    });

    test('groupEventsByDay sorts days and events', () => {
        const groups = groupEventsByDay([
            { event_id: 'b', start_at: new Date(2026, 11, 10, 15).toISOString() },
            { event_id: 'a', start_at: new Date(2026, 11, 10, 9).toISOString() },
            { event_id: 'c', start_at: new Date(2026, 11, 9, 12).toISOString() },
        ]);
        expect(groups.map((g) => g.day)).toEqual(['2026-12-09', '2026-12-10']);
        expect(groups[1].events.map((e) => e.event_id)).toEqual(['a', 'b']);
    });

    test('API helpers unwrap status_code and throw on errors', async () => {
        const ok = { get: () => Promise.resolve({ data: { status_code: 200, clients: [{ crm_id: 'c_1' }] } }) };
        await expect(listCrmClients(ok, 'active')).resolves.toEqual([{ crm_id: 'c_1' }]);
        const denied = { post: () => Promise.resolve({ data: { status_code: 403, message: 'Only lawyers can use the CRM' } }) };
        await expect(createCalendarFeed(denied)).rejects.toThrow('Only lawyers can use the CRM');
    });
});
