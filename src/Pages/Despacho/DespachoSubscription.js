import React, { Component } from 'react';
import { Link } from 'react-router-dom';
import { Button } from 'antd';
import MetaDecorator from '../../components/MetaDecorator';
import i18next from 'i18next';

const PLANS = [
    {
        key: 'free',
        label: 'Free',
        seats: 3,
        storage: '2 GB',
        price: i18next.t('LexOne Free Plan Price'),
        features: [
            i18next.t('LexOne Despacho Free Seats'),
            '2 GB ' + i18next.t('LexOne Storage Label'),
            i18next.t('LexOne Free Feature Chat'),
            i18next.t('LexOne Free Feature Search'),
        ],
    },
    {
        key: 'pro',
        label: 'Pro',
        seats: 10,
        storage: '10 GB',
        price: i18next.t('LexOne Pro Plan Price'),
        features: [
            i18next.t('LexOne Despacho Pro Seats'),
            '10 GB ' + i18next.t('LexOne Storage Label'),
            i18next.t('LexOne Pro Feature Top Search'),
            i18next.t('LexOne Free Feature Chat'),
        ],
    },
    {
        key: 'premium',
        label: 'Premium',
        seats: null,
        storage: '50 GB',
        price: i18next.t('LexOne Premium Plan Price'),
        features: [
            i18next.t('LexOne Despacho Premium Seats'),
            '50 GB ' + i18next.t('LexOne Storage Label'),
            i18next.t('LexOne Pro Feature Top Search'),
            i18next.t('LexOne Free Feature Chat'),
        ],
    },
];

class DespachoSubscription extends Component {
    constructor(props) {
        super(props);
        this.state = {
            plan: 'free',
            trial_days_remaining: 30,
            isTrial: true,
        };
    }

    select_plan = (key) => {
        this.setState({ plan: key });
    };

    render() {
        const { plan, isTrial, trial_days_remaining } = this.state;

        return (
            <React.Fragment>
                <MetaDecorator title="| Subscription" description="Despacho subscription" />
                <div className="container pt-5 pb-5" style={{ maxWidth: 860 }}>
                    <div className="d-flex justify-content-between align-items-center mb-4">
                        <h4 className="title fM mb-0">{i18next.t('Subscription')}</h4>
                        <Link to="/despacho/dashboard" className="defaultColor font-sm">← {i18next.t('Dashboard')}</Link>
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

                    <div className="d-flex mb-5" style={{ gap: 20, flexWrap: 'wrap' }}>
                        {PLANS.map((p) => {
                            const isCurrent = plan === p.key;
                            return (
                                <div key={p.key} className="my-card p-4 flex-fill" style={{ minWidth: 220, border: isCurrent ? '2px solid #0A214D' : undefined }}>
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

export default DespachoSubscription;
