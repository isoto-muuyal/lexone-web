import React, { Component } from 'react';
import { Link } from 'react-router-dom';
import { Button } from 'antd';
import axios from 'axios';
import MetaDecorator from '../../components/MetaDecorator';
import i18next from 'i18next';

class AccountPlan extends Component {
    constructor(props) {
        super(props);
        this.state = {
            plan: null,
            trial_ends_at: null,
            trial_days_remaining: 0,
            storage_used_mb: 0,
            storage_limit_mb: 0,
            err: '',
        };
    }

    componentDidMount() {
        this.load_plan();
    }

    get_tasker_id() {
        const user = JSON.parse(localStorage.getItem('user') || 'null');
        return user ? user.user_id : null;
    }

    load_plan = () => {
        const tasker_id = this.get_tasker_id();
        if (!tasker_id) return;
        const config = { headers: { Authorization: localStorage.getItem('access_token') } };
        axios.get(`${process.env.REACT_APP_BASE_URL}/web/api/v1/tasker/plan/${tasker_id}`, config).then((res) => {
            if (res.data.status_code === 200) {
                this.setState({
                    plan: res.data.plan,
                    trial_ends_at: res.data.trial_ends_at,
                    trial_days_remaining: res.data.trial_days_remaining,
                    storage_used_mb: res.data.storage_used_mb,
                    storage_limit_mb: res.data.storage_limit_mb,
                });
            }
        });
    };

    select_plan = (planKey) => {
        const tasker_id = this.get_tasker_id();
        const config = {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                Authorization: localStorage.getItem('access_token'),
            },
        };
        const params = new URLSearchParams();
        params.append('plan', planKey);
        axios.post(`${process.env.REACT_APP_BASE_URL}/web/api/v1/tasker/plan/${tasker_id}`, params, config).then((res) => {
            if (res.data.status_code === 200) {
                this.setState({ plan: res.data.plan, err: '' });
            } else {
                this.setState({ err: res.data.message });
            }
        });
    };

    render() {
        const { plan, trial_days_remaining, storage_used_mb, storage_limit_mb, err } = this.state;
        const storagePct = storage_limit_mb > 0 ? Math.min(100, Math.round((storage_used_mb / storage_limit_mb) * 100)) : 0;
        const isTrial = plan === 'trial';

        const plans = [
            {
                key: 'basic',
                label: 'Free',
                price: i18next.t('LexOne Free Plan Price'),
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
                price: i18next.t('LexOne Pro Plan Price'),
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
                <MetaDecorator title="| Subscription" description="Subscription plan" />
                <div className="container pt-5 pb-5" style={{ maxWidth: 760 }}>
                    <div className="d-flex justify-content-between align-items-center mb-4">
                        <h4 className="title fM mb-0">{i18next.t('Subscription')}</h4>
                        <Link to="/tasker" className="defaultColor font-sm">← {i18next.t('Dashboard')}</Link>
                    </div>

                    {isTrial && (
                        <div className="my-card p-3 mb-4 d-flex align-items-center justify-content-between"
                            style={{ background: 'rgba(192,155,75,0.08)', border: '1.5px solid #C09B4B' }}>
                            <div>
                                <strong className="fM" style={{ color: '#C09B4B' }}>{i18next.t('LexOne Trial Active')}</strong>
                                <p className="mb-0 font-sm mt-1">
                                    {trial_days_remaining} {i18next.t('LexOne Trial Days Left')}
                                </p>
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

                    {err && <p className="text-danger mb-3">{err}</p>}

                    <div className="d-flex mb-5" style={{ gap: 20, flexWrap: 'wrap' }}>
                        {plans.map((p) => {
                            const isCurrent = plan === p.key || (isTrial && p.key === 'basic');
                            return (
                                <div key={p.key} className="my-card p-4 flex-fill" style={{ minWidth: 240, border: isCurrent ? '2px solid #0A214D' : undefined }}>
                                    <div className="d-flex justify-content-between align-items-start mb-1">
                                        <h5 className="fB mb-0">{p.label}</h5>
                                        {isCurrent && (
                                            <span className="lexone-status-badge lexone-status-active">{i18next.t('LexOne Current Plan')}</span>
                                        )}
                                    </div>
                                    <p className="font-sm mb-3" style={{ color: '#9a9aae' }}>{p.price}</p>
                                    <ul className="font-sm mb-4" style={{ paddingLeft: 18 }}>
                                        {p.features.map((f, idx) => <li key={idx}>{f}</li>)}
                                    </ul>
                                    {!isCurrent && (
                                        <Button block className="PrimaryBtn" onClick={() => this.select_plan(p.key)}>
                                            {i18next.t('LexOne Choose Plan')}
                                        </Button>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    <div className="my-card p-4 text-center">
                        <h5 className="fB mb-1">{i18next.t('Payments')}</h5>
                        <p className="font-sm mb-4" style={{ color: '#9a9aae' }}>{i18next.t('LexOne Payment Subtitle')}</p>
                        <button
                            onClick={() => {}}
                            style={{
                                background: '#FFC439', border: 'none', borderRadius: 6,
                                padding: '12px 48px', fontWeight: 'bold', fontSize: '1rem',
                                cursor: 'pointer',
                            }}
                        >
                            PayPal
                        </button>
                        <p className="font-sm mt-3" style={{ color: '#9a9aae' }}>{i18next.t('LexOne Payment Coming Soon')}</p>
                    </div>
                </div>
            </React.Fragment>
        );
    }
}

export default AccountPlan;
