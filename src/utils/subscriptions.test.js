import { readCheckoutReturn, formatPrice, startPaypalCheckout, confirmPaypal } from './subscriptions';

describe('subscription utils', () => {
    test('reads the PayPal return parameters', () => {
        const r = readCheckoutReturn('?checkout=success&provider=paypal&subscription_id=I-ABC&ba_token=x');
        expect(r).toEqual({ result: 'success', provider: 'paypal', paypalSubscriptionId: 'I-ABC' });
        expect(readCheckoutReturn('?checkout=weird').result).toBeNull();
    });

    test('formatPrice hides zero prices', () => {
        expect(formatPrice('0', 'MXN', '/ mes')).toBe('');
        expect(formatPrice('399', 'MXN', '/ mes')).toMatch(/399/);
        expect(formatPrice('399', 'MXN', '/ mes')).toMatch(/\/ mes$/);
    });

    test('checkout sends only the plan (subscriber comes from the token)', async () => {
        const axios = { post: jest.fn().mockResolvedValue({ data: { status_code: 200, url: 'https://paypal.test/approve' } }) };
        await expect(startPaypalCheckout(axios, 'pro')).resolves.toBe('https://paypal.test/approve');
        expect(axios.post.mock.calls[0][0]).toMatch(/\/subscription\/checkout\/paypal$/);
        expect(axios.post.mock.calls[0][1]).toEqual({ plan: 'pro' });
    });

    test('API errors in the body become rejected promises', async () => {
        const axios = { post: jest.fn().mockResolvedValue({ data: { status_code: 403, message: 'Subscription does not belong to this account' } }) };
        await expect(confirmPaypal(axios, 'I-X')).rejects.toThrow('Subscription does not belong to this account');
    });
});
