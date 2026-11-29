// Subscription API helpers shared by the lawyer (Tasker/AccountPlan) and law office
// (Despacho/DespachoSubscription) pages. Contract: Endpoints.md → "Subscriptions (PayPal / Stripe)".

const API = () => `${process.env.REACT_APP_BASE_URL}/web/api/v1`;

function authConfig() {
    return { headers: { Authorization: localStorage.getItem('access_token') } };
}

/** Reads what PayPal/Stripe appended to the return URL. */
export function readCheckoutReturn(search) {
    const params = new URLSearchParams(search || '');
    const result = params.get('checkout');
    return {
        result: result === 'success' || result === 'cancelled' ? result : null,
        provider: params.get('provider'),
        paypalSubscriptionId: params.get('subscription_id'),
    };
}

/** "$399.00 MXN / mes" style label; falls back to the raw value. */
export function formatPrice(price, currency, perMonthLabel) {
    const amount = Number(price);
    if (!(amount > 0)) return '';
    let text;
    try {
        text = new Intl.NumberFormat(undefined, { style: 'currency', currency: currency || 'USD' }).format(amount);
    } catch (e) {
        text = `${amount.toFixed(2)} ${currency || ''}`.trim();
    }
    return perMonthLabel ? `${text} ${perMonthLabel}` : text;
}

/** Unwraps `{status_code, message}` bodies (HTTP is always 200 on this API). */
function unwrap(res, fallbackMessage) {
    const body = res && res.data ? res.data : {};
    if (body.status_code === 200) return body;
    const error = new Error(body.message || fallbackMessage);
    error.statusCode = body.status_code;
    throw error;
}

export async function loadMySubscription(axios) {
    const res = await axios.get(`${API()}/subscription/me`, authConfig());
    return unwrap(res, 'Unable to load subscription');
}

export async function startPaypalCheckout(axios, plan) {
    const res = await axios.post(`${API()}/subscription/checkout/paypal`, { plan }, authConfig());
    const body = unwrap(res, 'Unable to start PayPal checkout');
    if (!body.url) throw new Error('PayPal did not return an approval URL');
    return body.url;
}

export async function startStripeCheckout(axios, plan) {
    const res = await axios.post(`${API()}/subscription/checkout/stripe`, { plan, period: 'monthly' }, authConfig());
    const body = unwrap(res, 'Unable to start card checkout');
    if (!body.url) throw new Error('Stripe did not return a checkout URL');
    return body.url;
}

export async function confirmPaypal(axios, subscriptionId) {
    const res = await axios.post(`${API()}/subscription/paypal/confirm`, { subscription_id: subscriptionId }, authConfig());
    return unwrap(res, 'Unable to confirm PayPal subscription').subscription;
}

export async function cancelMySubscription(axios) {
    const res = await axios.post(`${API()}/subscription/cancel`, {}, authConfig());
    return unwrap(res, 'Unable to cancel subscription').subscription;
}
