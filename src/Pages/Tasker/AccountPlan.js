import React, { Component } from 'react';
import { Link } from 'react-router-dom';
import { Button, Select, Modal } from 'antd';
import axios from 'axios';
import MetaDecorator from '../../components/MetaDecorator';
import i18next from 'i18next';

const { Option } = Select;

const STATUS_LABEL = {
    trialing:  { label: 'Trial activo',    cls: 'lexone-status-active'  },
    active:    { label: 'Activo',           cls: 'lexone-status-success' },
    past_due:  { label: 'Pago pendiente',  cls: 'lexone-status-pending' },
    cancelled: { label: 'Cancelado',        cls: 'lexone-status-muted'   },
    expired:   { label: 'Expirado',         cls: 'lexone-status-muted'   },
};

class AccountPlan extends Component {
    constructor(props) {
        super(props);
        const params = new URLSearchParams(window.location.search);
        this.state = {
            plan: null,
            trial_ends_at: null,
            trial_days_remaining: 0,
            storage_used_mb: 0,
            storage_limit_mb: 0,
            subscription: null,
            selected_plan: 'basic',
            selected_period: 'monthly',
            loading: false,
            err: '',
            checkout_result: params.get('checkout') || null,
        };
    }

    componentDidMount() {
        this.load_plan();
        this.load_subscription();
    }

    get_tasker_id() {
        const user = JSON.parse(localStorage.getItem('user') || 'null');
        return user ? user.user_id : null;
    }

    auth_config = () => ({ headers: { Authorization: localStorage.getItem('access_token') } });

    load_plan = () => {
        const tasker_id = this.get_tasker_id();
        if (!tasker_id) return;
        axios.get(`${process.env.REACT_APP_BASE_URL}/web/api/v1/tasker/plan/${tasker_id}`, this.auth_config()).then((res) => {
            if (res.data.status_code === 200) {
                const remaining = res.data.trial_ends_at
                    ? Math.max(0, Math.ceil((new Date(res.data.trial_ends_at) - Date.now()) / (1000 * 60 * 60 * 24)))
                    : 0;
                this.setState({
                    plan: res.data.plan,
                    trial_ends_at: res.data.trial_ends_at,
                    trial_days_remaining: remaining,
                    storage_used_mb: res.data.storage_used_mb || 0,
                    storage_limit_mb: res.data.storage_limit_mb || 0,
                });
            }
        });
    };

    load_subscription = () => {
        const tasker_id = this.get_tasker_id();
        if (!tasker_id) return;
        axios.get(
            `${process.env.REACT_APP_BASE_URL}/web/api/v1/subscription/me?tasker_id=${tasker_id}`,
            this.auth_config()
        ).then((res) => {
            if (res.data.status_code === 200) {
                this.setState({ subscription: res.data.subscription });
            }
        }).catch(() => {});
    };

    checkout_stripe = () => {
        const tasker_id = this.get_tasker_id();
        const { selected_plan, selected_period } = this.state;
        this.setState({ loading: true, err: '' });
        axios.post(
            `${process.env.REACT_APP_BASE_URL}/web/api/v1/subscription/checkout/stripe`,
            { tasker_id, plan: selected_plan, period: selected_period, subscriber_type: 'tasker' },
            this.auth_config()
        ).then((res) => {
            if (res.data.status_code === 200 && res.data.url) {
                window.location.href = res.data.url;
            } else {
                this.setState({ err: res.data.message || 'Unable to start Stripe checkout', loading: false });
            }
        }).catch(() => {
            this.setState({ err: 'Network error. Please try again.', loading: false });
        });
    };

    checkout_paypal = () => {
        const tasker_id = this.get_tasker_id();
        const { selected_plan, selected_period } = this.state;
        this.setState({ loading: true, err: '' });
        axios.post(
            `${process.env.REACT_APP_BASE_URL}/web/api/v1/subscription/checkout/paypal`,
            { tasker_id, plan: selected_plan, period: selected_period },
            this.auth_config()
        ).then((res) => {
            if (res.data.status_code === 200 && res.data.url) {
                window.location.href = res.data.url;
            } else {
                this.setState({ err: res.data.message || 'Unable to start PayPal checkout', loading: false });
            }
        }).catch(() => {
            this.setState({ err: 'Network error. Please try again.', loading: false });
        });
    };

    cancel_subscription = () => {
        Modal.confirm({
            title: 'Cancelar suscripción',
            content: 'Se cancelará al final del período de facturación actual. ¿Confirmas?',
            okText: 'Cancelar suscripción',
            cancelText: 'No',
            onOk: () => {
                const tasker_id = this.get_tasker_id();
                axios.post(
                    `${process.env.REACT_APP_BASE_URL}/web/api/v1/subscription/cancel`,
                    { tasker_id },
                    this.auth_config()
                ).then((res) => {
                    if (res.data.status_code === 200) {
                        this.setState({ subscription: res.data.subscription });
                    } else {
                        this.setState({ err: res.data.message || 'Error al cancelar' });
                    }
                });
            },
        });
    };

    render() {
        const {
            plan, trial_days_remaining, storage_used_mb, storage_limit_mb,
            subscription, selected_plan, selected_period, loading, err, checkout_result,
        } = this.state;

        const storagePct = storage_limit_mb > 0
            ? Math.min(100, Math.round((storage_used_mb / storage_limit_mb) * 100)) : 0;

        const isTrial = plan === 'trial';
        const subStatus = subscription ? subscription.status : null;
        const statusInfo = STATUS_LABEL[subStatus] || null;

        const plans = [
            {
                key: 'basic',
                label: 'Basic',
                price: i18next.t('LexOne Basic Plan Price') || 'Desde $9.99/mes',
                features: [
                    i18next.t('LexOne Free Feature Profile'),
                    i18next.t('LexOne Free Feature Chat'),
                    '500 MB ' + i18next.t('LexOne Storage Label'),
                    i18next.t('LexOne Free Feature Search'),
                ],
            },
            {
                key: 'pro',
                label: 'Pro',
                price: i18next.t('LexOne Pro Plan Price') || 'Desde $24.99/mes',
                features: [
                    i18next.t('LexOne Pro Feature Top Search'),
                    i18next.t('LexOne Pro Feature Despacho'),
                    '5 GB ' + i18next.t('LexOne Storage Label'),
                    i18next.t('LexOne Free Feature Chat'),
                ],
            },
        ];

        return (
            <React.Fragment>
                <MetaDecorator title="| Suscripción" description="Plan de suscripción" />
                <div className="container pt-5 pb-5" style={{ maxWidth: 800 }}>
                    <div className="d-flex justify-content-between align-items-center mb-4">
                        <h4 className="title fM mb-0">{i18next.t('Subscription')}</h4>
                        <Link to="/tasker" className="defaultColor font-sm">← {i18next.t('Dashboard')}</Link>
                    </div>

                    {checkout_result === 'success' && (
                        <div className="my-card p-3 mb-4" style={{ background: 'rgba(0,180,80,0.08)', border: '1.5px solid #00b450' }}>
                            <strong style={{ color: '#00b450' }}>¡Pago procesado correctamente! Tu suscripción estará activa en unos momentos.</strong>
                        </div>
                    )}
                    {checkout_result === 'cancelled' && (
                        <div className="my-card p-3 mb-4" style={{ background: 'rgba(200,0,0,0.06)', border: '1.5px solid #e00' }}>
                            <strong style={{ color: '#c00' }}>Pago cancelado. Puedes intentarlo de nuevo cuando quieras.</strong>
                        </div>
                    )}

                    {subStatus && statusInfo && (
                        <div className="my-card p-4 mb-4 d-flex align-items-center justify-content-between">
                            <div>
                                <strong className="fM">Suscripción actual</strong>
                                <p className="mb-0 font-sm mt-1 text-muted">
                                    {subscription.plan && subscription.plan.charAt(0).toUpperCase() + subscription.plan.slice(1)}
                                    {' · '}{(subscription.provider || '').charAt(0).toUpperCase() + (subscription.provider || '').slice(1)}
                                    {subscription.current_period_end && (
                                        ` · Renueva ${new Date(subscription.current_period_end).toLocaleDateString()}`
                                    )}
                                </p>
                                {subscription.cancel_at_period_end && (
                                    <p className="font-sm mt-1" style={{ color: '#c00' }}>
                                        Se cancelará al final del período de facturación
                                    </p>
                                )}
                            </div>
                            <div className="d-flex flex-column align-items-end" style={{ gap: 8 }}>
                                <span className={`lexone-status-badge ${statusInfo.cls}`}>{statusInfo.label}</span>
                                {['active', 'trialing'].includes(subStatus) && !subscription.cancel_at_period_end && (
                                    <button
                                        className="font-sm"
                                        style={{ background: 'none', border: 'none', color: '#999', cursor: 'pointer', padding: 0 }}
                                        onClick={this.cancel_subscription}
                                    >
                                        Cancelar suscripción
                                    </button>
                                )}
                            </div>
                        </div>
                    )}

                    {isTrial && !subStatus && (
                        <div className="my-card p-3 mb-4 d-flex align-items-center justify-content-between"
                            style={{ background: 'rgba(192,155,75,0.08)', border: '1.5px solid #C09B4B' }}>
                            <div>
                                <strong className="fM" style={{ color: '#C09B4B' }}>Período de prueba activo</strong>
                                <p className="mb-0 font-sm mt-1">
                                    {trial_days_remaining} días restantes
                                </p>
                            </div>
                            <span className="lexone-status-badge lexone-status-active">Trial</span>
                        </div>
                    )}

                    {storage_limit_mb > 0 && (
                        <div className="my-card p-4 mb-4">
                            <div className="d-flex justify-content-between mb-2">
                                <span className="fM">Almacenamiento usado</span>
                                <span className="font-sm">{storage_used_mb} / {storage_limit_mb} MB</span>
                            </div>
                            <div style={{ background: '#eee', borderRadius: 8, height: 10, overflow: 'hidden' }}>
                                <div style={{ background: '#0A214D', height: '100%', width: `${storagePct}%`, transition: 'width 0.3s' }} />
                            </div>
                        </div>
                    )}

                    <div className="d-flex mb-4" style={{ gap: 20, flexWrap: 'wrap' }}>
                        {plans.map((p) => {
                            const isCurrent = subscription && subscription.plan === p.key && ['active', 'trialing'].includes(subStatus);
                            const isSelected = selected_plan === p.key;
                            return (
                                <div
                                    key={p.key}
                                    className="my-card p-4 flex-fill cursorPointer"
                                    style={{
                                        minWidth: 240,
                                        border: isSelected ? '2px solid #0A214D' : isCurrent ? '2px solid #00b450' : undefined,
                                    }}
                                    onClick={() => this.setState({ selected_plan: p.key })}
                                >
                                    <div className="d-flex justify-content-between align-items-start mb-1">
                                        <h5 className="fB mb-0">{p.label}</h5>
                                        {isCurrent && <span className="lexone-status-badge lexone-status-success">Actual</span>}
                                    </div>
                                    <p className="font-sm mb-3" style={{ color: '#9a9aae' }}>{p.price}</p>
                                    <ul className="font-sm mb-0" style={{ paddingLeft: 18 }}>
                                        {p.features.map((f, idx) => <li key={idx}>{f}</li>)}
                                    </ul>
                                </div>
                            );
                        })}
                    </div>

                    <div className="d-flex align-items-center mb-4" style={{ gap: 12 }}>
                        <span className="fM">Período:</span>
                        <Select value={selected_period} onChange={(v) => this.setState({ selected_period: v })} style={{ width: 180 }}>
                            <Option value="monthly">Mensual</Option>
                            <Option value="annual">Anual (descuento)</Option>
                        </Select>
                    </div>

                    {err && <p className="text-danger mb-3">{err}</p>}

                    <div className="my-card p-4">
                        <h5 className="fB mb-1">Suscribirse</h5>
                        <p className="font-sm mb-4" style={{ color: '#9a9aae' }}>
                            Plan <strong>{selected_plan.charAt(0).toUpperCase() + selected_plan.slice(1)}</strong>
                            {' · '}{selected_period === 'monthly' ? 'Mensual' : 'Anual'}.
                            Selecciona el método de pago:
                        </p>
                        <div className="d-flex" style={{ gap: 16, flexWrap: 'wrap' }}>
                            <Button
                                className="PrimaryBtn"
                                loading={loading}
                                onClick={this.checkout_stripe}
                                style={{ minWidth: 200, height: 44 }}
                            >
                                Pagar con Tarjeta (Stripe)
                            </Button>
                            <button
                                disabled={loading}
                                onClick={this.checkout_paypal}
                                style={{
                                    background: '#FFC439', border: 'none', borderRadius: 6,
                                    padding: '10px 36px', fontWeight: 'bold', fontSize: '1rem',
                                    cursor: loading ? 'not-allowed' : 'pointer',
                                    opacity: loading ? 0.7 : 1, minWidth: 160,
                                }}
                            >
                                PayPal
                            </button>
                        </div>
                        <p className="font-sm mt-3" style={{ color: '#9a9aae' }}>
                            Serás redirigido al proveedor de pago. Los IDs de plan deben estar configurados en Admin → Precios.
                        </p>
                    </div>
                </div>
            </React.Fragment>
        );
    }
}

export default AccountPlan;
