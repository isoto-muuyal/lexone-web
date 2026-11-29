import React, { Component } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import MetaDecorator from '../../components/MetaDecorator';
import SubscriptionPanel from '../../components/Subscription/SubscriptionPanel';
import i18next from 'i18next';

const PLAN_DETAILS = () => ({
    basic: {
        label: 'Basic',
        features: [
            i18next.t('LexOne Free Feature Profile'),
            i18next.t('LexOne Free Feature Chat'),
            '500 MB ' + i18next.t('LexOne Storage Label'),
            i18next.t('LexOne Free Feature Search'),
        ],
    },
    pro: {
        label: 'Pro',
        features: [
            i18next.t('LexOne Pro Feature Top Search'),
            i18next.t('LexOne Pro Feature Despacho'),
            '5 GB ' + i18next.t('LexOne Storage Label'),
            i18next.t('LexOne Free Feature Chat'),
        ],
    },
});

class AccountPlan extends Component {
    constructor(props) {
        super(props);
        this.state = {
            plan: null,
            trial_days_remaining: 0,
            storage_used_mb: 0,
            storage_limit_mb: 0,
            has_subscription: false,
        };
    }

    componentDidMount() {
        this.load_plan();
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
                    trial_days_remaining: remaining,
                    storage_used_mb: res.data.storage_used_mb || 0,
                    storage_limit_mb: res.data.storage_limit_mb || 0,
                });
            }
        }).catch(() => {});
    };

    render() {
        const { plan, trial_days_remaining, storage_used_mb, storage_limit_mb, has_subscription } = this.state;
        const storagePct = storage_limit_mb > 0
            ? Math.min(100, Math.round((storage_used_mb / storage_limit_mb) * 100)) : 0;

        return (
            <React.Fragment>
                <MetaDecorator title="| Suscripción" description="Plan de suscripción" />
                <div className="container pt-5 pb-5" style={{ maxWidth: 800 }}>
                    <div className="d-flex justify-content-between align-items-center mb-4">
                        <h4 className="title fM mb-0">{i18next.t('Subscription')}</h4>
                        <Link to="/tasker" className="defaultColor font-sm">← {i18next.t('Dashboard')}</Link>
                    </div>

                    {plan === 'trial' && !has_subscription && (
                        <div className="my-card p-3 mb-4 d-flex align-items-center justify-content-between"
                            style={{ background: 'rgba(192,155,75,0.08)', border: '1.5px solid #C09B4B' }}>
                            <div>
                                <strong className="fM" style={{ color: '#C09B4B' }}>{i18next.t('LexOne Trial Active')}</strong>
                                <p className="mb-0 font-sm mt-1">{trial_days_remaining} {i18next.t('LexOne Trial Days Left')}</p>
                            </div>
                            <span className="lexone-status-badge lexone-status-active">Trial</span>
                        </div>
                    )}

                    {storage_limit_mb > 0 && (
                        <div className="my-card p-4 mb-4">
                            <div className="d-flex justify-content-between mb-2">
                                <span className="fM">{i18next.t('LexOne Storage Used')}</span>
                                <span className="font-sm">{storage_used_mb} / {storage_limit_mb} MB</span>
                            </div>
                            <div style={{ background: '#eee', borderRadius: 8, height: 10, overflow: 'hidden' }}>
                                <div style={{ background: '#0A214D', height: '100%', width: `${storagePct}%`, transition: 'width 0.3s' }} />
                            </div>
                        </div>
                    )}

                    <SubscriptionPanel
                        planDetails={PLAN_DETAILS()}
                        onChange={(subscription) => this.setState({ has_subscription: Boolean(subscription) }, this.load_plan)}
                    />
                </div>
            </React.Fragment>
        );
    }
}

export default AccountPlan;
