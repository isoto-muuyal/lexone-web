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

    select_plan = (plan) => {
        const tasker_id = this.get_tasker_id();
        const config = {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                Authorization: localStorage.getItem('access_token'),
            },
        };
        const params = new URLSearchParams();
        params.append('plan', plan);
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

        return (
            <React.Fragment>
                <MetaDecorator title="| Mi Plan" description="Plan de suscripcion" />
                <div className="container pt-5 pb-5">
                    <div className="d-flex justify-content-between align-items-center mb-4">
                        <h4 className="title fM mb-0">{i18next.t('LexOne My Plan')}</h4>
                        <Link to="/tasker" className="defaultColor font-sm">← Dashboard</Link>
                    </div>

                    {plan === 'trial' && (
                        <p className="lexone-empty-state">
                            {i18next.t('LexOne Trial Days Remaining')}: {trial_days_remaining}
                        </p>
                    )}

                    <div className="my-card p-4 mb-4" style={{ maxWidth: 480 }}>
                        <div className="d-flex justify-content-between mb-2">
                            <span className="fM">{i18next.t('LexOne Storage Used')}</span>
                            <span>{storage_used_mb} / {storage_limit_mb} MB</span>
                        </div>
                        <div style={{ background: '#eee', borderRadius: 8, height: 10, overflow: 'hidden' }}>
                            <div style={{ background: '#0A214D', height: '100%', width: `${storagePct}%` }} />
                        </div>
                    </div>

                    <p className="text-danger">{err}</p>

                    <div className="d-flex" style={{ gap: 24, flexWrap: 'wrap' }}>
                        <div className="my-card p-4" style={{ width: 280, border: plan === 'basic' ? '2px solid #0A214D' : undefined }}>
                            <h5 className="fB mb-2">{i18next.t('LexOne Basic Plan')}</h5>
                            <ul className="font-sm">
                                <li>{i18next.t('LexOne Basic Feature Profile')}</li>
                                <li>{i18next.t('LexOne Basic Feature Chat')}</li>
                                <li>{i18next.t('LexOne Basic Feature Storage')}</li>
                                <li>{i18next.t('LexOne Basic Feature Search')}</li>
                            </ul>
                            <Button block className={plan === 'basic' ? '' : 'PrimaryBtn'} disabled={plan === 'basic'} onClick={() => this.select_plan('basic')}>
                                {plan === 'basic' ? i18next.t('LexOne Current Plan') : i18next.t('LexOne Choose Plan')}
                            </Button>
                        </div>
                        <div className="my-card p-4" style={{ width: 280, border: plan === 'pro' ? '2px solid #0A214D' : undefined }}>
                            <h5 className="fB mb-2">{i18next.t('LexOne Pro Plan')}</h5>
                            <ul className="font-sm">
                                <li>{i18next.t('LexOne Pro Feature Top Search')}</li>
                                <li>{i18next.t('LexOne Pro Feature Despacho')}</li>
                                <li>{i18next.t('LexOne Pro Feature Storage')}</li>
                            </ul>
                            <Button block className={plan === 'pro' ? '' : 'PrimaryBtn'} disabled={plan === 'pro'} onClick={() => this.select_plan('pro')}>
                                {plan === 'pro' ? i18next.t('LexOne Current Plan') : i18next.t('LexOne Choose Plan')}
                            </Button>
                        </div>
                    </div>
                </div>
            </React.Fragment>
        );
    }
}

export default AccountPlan;
