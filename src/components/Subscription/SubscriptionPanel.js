import React, { Component } from 'react';
import { Button, Modal } from 'antd';
import axios from 'axios';
import i18next from 'i18next';
import {
    readCheckoutReturn, formatPrice, loadMySubscription, startPaypalCheckout,
    startStripeCheckout, confirmPaypal, cancelMySubscription,
} from '../../utils/subscriptions';

const STATUS_CLASS = {
    trialing: 'lexone-status-active',
    active: 'lexone-status-success',
    past_due: 'lexone-status-pending',
    cancelled: 'lexone-status-muted',
    expired: 'lexone-status-muted',
};

/**
 * Current subscription, plan cards with live prices, PayPal (and card, when configured) checkout,
 * and the confirmation after PayPal sends the user back.
 * Props: planDetails = { [planKey]: { label, features: string[] } }, onChange?(subscription)
 */
class SubscriptionPanel extends Component {
    constructor(props) {
        super(props);
        const checkout = readCheckoutReturn(window.location.search);
        this.state = {
            loaded: false,
            subscription: null,
            plans: [],
            selected_plan: null,
            busy: false,
            err: '',
            checkout,
            confirming: checkout.result === 'success' && checkout.provider === 'paypal' && Boolean(checkout.paypalSubscriptionId),
        };
    }

    componentDidMount() {
        const { checkout, confirming } = this.state;
        if (confirming) {
            confirmPaypal(axios, checkout.paypalSubscriptionId)
                .then(() => this.setState({ confirming: false }, this.load))
                .catch((error) => this.setState({ confirming: false, err: error.message }, this.load));
        } else {
            this.load();
        }
    }

    load = () => {
        loadMySubscription(axios).then((body) => {
            const plans = body.plans || [];
            const current = body.subscription;
            const selected = this.state.selected_plan
                || (plans.find((p) => !current || p.plan !== current.plan) || plans[0] || {}).plan
                || null;
            this.setState({ loaded: true, subscription: current, plans, selected_plan: selected });
            if (this.props.onChange) this.props.onChange(current);
        }).catch((error) => this.setState({ loaded: true, err: error.message }));
    };

    go = (starter) => {
        const { selected_plan } = this.state;
        if (!selected_plan) return;
        this.setState({ busy: true, err: '' });
        starter(axios, selected_plan)
            .then((url) => { window.location.href = url; })
            .catch((error) => this.setState({ busy: false, err: error.message }));
    };

    cancel = () => {
        Modal.confirm({
            title: i18next.t('LexOne Cancel Subscription'),
            content: i18next.t('LexOne Cancel Subscription Confirm'),
            okText: i18next.t('LexOne Cancel Subscription'),
            cancelText: i18next.t('No'),
            onOk: () => cancelMySubscription(axios)
                .then((subscription) => this.setState({ subscription }))
                .catch((error) => this.setState({ err: error.message })),
        });
    };

    planLabel(key) {
        const details = this.props.planDetails[key];
        return details ? details.label : key;
    }

    render() {
        const { planDetails } = this.props;
        const { loaded, subscription, plans, selected_plan, busy, err, checkout, confirming } = this.state;
        const status = subscription ? subscription.status : null;
        const selected = plans.find((p) => p.plan === selected_plan) || null;
        const perMonth = i18next.t('LexOne Per Month');

        return (
            <div>
                {confirming && (
                    <div className="my-card p-3 mb-4">{i18next.t('LexOne Confirming Payment')}</div>
                )}
                {!confirming && checkout.result === 'success' && !err && (
                    <div className="my-card p-3 mb-4" style={{ background: 'rgba(0,180,80,0.08)', border: '1.5px solid #00b450' }}>
                        <strong style={{ color: '#00b450' }}>{i18next.t('LexOne Payment Success')}</strong>
                    </div>
                )}
                {checkout.result === 'cancelled' && (
                    <div className="my-card p-3 mb-4" style={{ background: 'rgba(200,0,0,0.06)', border: '1.5px solid #e00' }}>
                        <strong style={{ color: '#c00' }}>{i18next.t('LexOne Payment Cancelled')}</strong>
                    </div>
                )}

                {subscription && (
                    <div className="my-card p-4 mb-4 d-flex align-items-center justify-content-between" style={{ gap: 12, flexWrap: 'wrap' }}>
                        <div>
                            <strong className="fM">{i18next.t('LexOne Current Subscription')}</strong>
                            <p className="mb-0 font-sm mt-1 text-muted">
                                {this.planLabel(subscription.plan)}
                                {' · '}{subscription.provider === 'paypal' ? 'PayPal' : subscription.provider === 'stripe' ? i18next.t('LexOne Card') : i18next.t('LexOne Manual')}
                                {subscription.current_period_end && !subscription.cancel_at_period_end && (
                                    ` · ${i18next.t('LexOne Renews On')} ${new Date(subscription.current_period_end).toLocaleDateString()}`
                                )}
                            </p>
                            {subscription.cancel_at_period_end && (
                                <p className="font-sm mt-1 mb-0" style={{ color: '#c00' }}>
                                    {i18next.t('LexOne Ends On')} {subscription.current_period_end ? new Date(subscription.current_period_end).toLocaleDateString() : ''}
                                </p>
                            )}
                        </div>
                        <div className="d-flex flex-column align-items-end" style={{ gap: 8 }}>
                            <span className={`lexone-status-badge ${STATUS_CLASS[status] || ''}`}>{i18next.t(`LexOne Sub Status ${status}`)}</span>
                            {['active', 'trialing', 'past_due'].includes(status) && !subscription.cancel_at_period_end && subscription.provider !== 'manual' && (
                                <button
                                    className="font-sm"
                                    style={{ background: 'none', border: 'none', color: '#999', cursor: 'pointer', padding: 0 }}
                                    onClick={this.cancel}
                                >
                                    {i18next.t('LexOne Cancel Subscription')}
                                </button>
                            )}
                        </div>
                    </div>
                )}

                <div className="d-flex mb-4" style={{ gap: 20, flexWrap: 'wrap' }}>
                    {plans.map((p) => {
                        const details = planDetails[p.plan] || { label: p.plan, features: [] };
                        const isCurrent = subscription && subscription.plan === p.plan && ['active', 'trialing', 'past_due'].includes(status) && !subscription.cancel_at_period_end;
                        const isSelected = selected_plan === p.plan;
                        return (
                            <div
                                key={p.plan}
                                className="my-card p-4 flex-fill cursorPointer"
                                style={{ minWidth: 240, border: isSelected ? '2px solid #0A214D' : isCurrent ? '2px solid #00b450' : undefined }}
                                onClick={() => this.setState({ selected_plan: p.plan, err: '' })}
                            >
                                <div className="d-flex justify-content-between align-items-start mb-1">
                                    <h5 className="fB mb-0">{details.label}</h5>
                                    {isCurrent && <span className="lexone-status-badge lexone-status-success">{i18next.t('LexOne Current Plan')}</span>}
                                </div>
                                <p className="font-sm mb-3" style={{ color: '#9a9aae' }}>{formatPrice(p.price, p.currency, perMonth)}</p>
                                <ul className="font-sm mb-0" style={{ paddingLeft: 18 }}>
                                    {details.features.map((f, idx) => <li key={idx}>{f}</li>)}
                                </ul>
                            </div>
                        );
                    })}
                </div>

                {err && <p className="text-danger mb-3">{err}</p>}

                {loaded && selected && (
                    <div className="my-card p-4 text-center">
                        <h5 className="fB mb-1">{i18next.t('LexOne Subscribe To')} {this.planLabel(selected.plan)}</h5>
                        <p className="font-sm mb-4" style={{ color: '#9a9aae' }}>
                            {formatPrice(selected.price, selected.currency, perMonth)}
                        </p>
                        <div className="d-flex justify-content-center" style={{ gap: 16, flexWrap: 'wrap' }}>
                            <button
                                disabled={busy || !selected.paypal_available}
                                onClick={() => this.go(startPaypalCheckout)}
                                style={{
                                    background: '#FFC439', border: 'none', borderRadius: 6,
                                    padding: '12px 48px', fontWeight: 'bold', fontSize: '1rem',
                                    cursor: busy || !selected.paypal_available ? 'not-allowed' : 'pointer',
                                    opacity: busy || !selected.paypal_available ? 0.6 : 1, minWidth: 200,
                                }}
                            >
                                {i18next.t('LexOne Pay With PayPal')}
                            </button>
                            {selected.stripe_available && (
                                <Button className="PrimaryBtn" loading={busy} onClick={() => this.go(startStripeCheckout)} style={{ minWidth: 200, height: 44 }}>
                                    {i18next.t('LexOne Pay With Card')}
                                </Button>
                            )}
                        </div>
                        <p className="font-sm mt-3 mb-0" style={{ color: '#9a9aae' }}>
                            {selected.paypal_available ? i18next.t('LexOne PayPal Redirect Note') : i18next.t('LexOne Payment Coming Soon')}
                        </p>
                    </div>
                )}
            </div>
        );
    }
}

export default SubscriptionPanel;
