import { Modal } from 'antd';
import i18next from 'i18next';

/**
 * Paywall / entitlements handling for the web app (parity with Android PaywallInterceptor).
 *
 * The backend adds `authorized: true|false` to every JSON object response and the
 * `X-Feature-Access: allowed|denied` header. A denied request returns
 * `{ status_code: 402 | 403, authorized: false, feature, message }`.
 * See ../../../Paywall.md
 *
 * Unlike Android, a bare `status_code: 403` is NOT treated as a frozen account: the backend
 * also uses 403 for unrelated errors (e.g. "You can't delete this account"). Only denials
 * produced by the entitlement layer (`authorized === false` or the denied header) trigger UI.
 */

export const PAYWALL_UPGRADE = 'upgrade';
export const PAYWALL_FROZEN = 'frozen';

const PLAN_ROUTES = {
    tasker: '/tasker/account-plan',
    despacho: '/despacho/subscription',
};

/**
 * Pure decision function. Returns null when the response is not a paywall denial,
 * otherwise `{ kind, message, feature }`.
 */
export function evaluatePaywall(response) {
    if (!response) {
        return null;
    }
    const headers = response.headers || {};
    const headerValue = headers['x-feature-access'] || headers['X-Feature-Access'];
    const deniedHeader = typeof headerValue === 'string' && headerValue.toLowerCase() === 'denied';
    const data = response.data && typeof response.data === 'object' && !Array.isArray(response.data)
        ? response.data
        : null;
    const deniedBody = data !== null && data.authorized === false;

    if (!deniedHeader && !deniedBody) {
        return null;
    }
    const statusCode = data && typeof data.status_code === 'number' ? data.status_code : response.status;
    return {
        kind: statusCode === 403 ? PAYWALL_FROZEN : PAYWALL_UPGRADE,
        message: data && typeof data.message === 'string' ? data.message : '',
        feature: data && typeof data.feature === 'string' ? data.feature : null,
    };
}

/** Plan page for the logged-in account type, or null for clients/anonymous. */
export function planRouteFor(storedUser) {
    if (!storedUser || typeof storedUser !== 'object') {
        return null;
    }
    return PLAN_ROUTES[storedUser.type] || null;
}

function readStoredUser() {
    try {
        const raw = localStorage.getItem('user');
        return raw ? JSON.parse(raw) : null;
    } catch (error) {
        console.warn('paywall: could not parse stored user', error);
        return null;
    }
}

let modalOpen = false;
let lastDeniedFeature = null;

export function getLastDeniedFeature() {
    return lastDeniedFeature;
}

function showPaywallModal(decision) {
    if (modalOpen) {
        return;
    }
    modalOpen = true;
    const close = () => { modalOpen = false; };

    if (decision.kind === PAYWALL_FROZEN) {
        Modal.warning({
            title: i18next.t('paywall_account_frozen_title'),
            content: decision.message || i18next.t('paywall_account_frozen_message'),
            onOk: close,
        });
        return;
    }

    const planRoute = planRouteFor(readStoredUser());
    const content = decision.message || i18next.t('paywall_upgrade_plan_message');
    if (!planRoute) {
        Modal.info({ title: i18next.t('paywall_upgrade_plan_title'), content, onOk: close });
        return;
    }
    Modal.confirm({
        title: i18next.t('paywall_upgrade_plan_title'),
        content,
        okText: i18next.t('paywall_view_plans'),
        cancelText: i18next.t('Cancel'),
        onOk: () => {
            close();
            if (window.location.pathname !== planRoute) {
                window.location.assign(planRoute);
            }
        },
        onCancel: close,
    });
}

/** Installs the global response interceptor. Returns the interceptor id. */
export function setupPaywallInterceptor(axiosInstance) {
    return axiosInstance.interceptors.response.use((response) => {
        const decision = evaluatePaywall(response);
        if (decision) {
            lastDeniedFeature = decision.feature;
            showPaywallModal(decision);
        }
        return response;
    });
}
