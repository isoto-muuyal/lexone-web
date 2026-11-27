import { evaluatePaywall, planRouteFor, PAYWALL_UPGRADE, PAYWALL_FROZEN } from './paywall';

describe('evaluatePaywall', () => {
    it('ignores allowed responses', () => {
        expect(evaluatePaywall({ status: 200, headers: { 'x-feature-access': 'allowed' }, data: { status_code: 200, authorized: true } })).toBeNull();
    });

    it('ignores responses without entitlement info', () => {
        expect(evaluatePaywall({ status: 200, headers: {}, data: [1, 2] })).toBeNull();
        expect(evaluatePaywall(undefined)).toBeNull();
    });

    it('does not treat an unrelated 403 as a frozen account', () => {
        expect(evaluatePaywall({ status: 200, headers: {}, data: { status_code: 403, message: "You can't delete this account" } })).toBeNull();
    });

    it('detects a 402 denial from the body', () => {
        const decision = evaluatePaywall({ status: 200, headers: {}, data: { status_code: 402, authorized: false, feature: 'tasker.cases', message: 'Upgrade' } });
        expect(decision).toEqual({ kind: PAYWALL_UPGRADE, message: 'Upgrade', feature: 'tasker.cases' });
    });

    it('detects a frozen account denial', () => {
        const decision = evaluatePaywall({ status: 200, headers: { 'x-feature-access': 'denied' }, data: { status_code: 403, authorized: false, message: 'Account is not active.' } });
        expect(decision.kind).toBe(PAYWALL_FROZEN);
    });

    it('detects the denied header alone', () => {
        const decision = evaluatePaywall({ status: 200, headers: { 'x-feature-access': 'DENIED' }, data: '' });
        expect(decision).toEqual({ kind: PAYWALL_UPGRADE, message: '', feature: null });
    });
});

describe('planRouteFor', () => {
    it('routes lawyers and despachos to their plan page', () => {
        expect(planRouteFor({ type: 'tasker' })).toBe('/tasker/account-plan');
        expect(planRouteFor({ type: 'despacho' })).toBe('/despacho/subscription');
    });

    it('returns null for clients and anonymous users', () => {
        expect(planRouteFor({ type: 'user' })).toBeNull();
        expect(planRouteFor(null)).toBeNull();
    });
});
