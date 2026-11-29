import React, { Component } from 'react';
import { Link } from 'react-router-dom';
import MetaDecorator from '../../components/MetaDecorator';
import SubscriptionPanel from '../../components/Subscription/SubscriptionPanel';
import i18next from 'i18next';

// Law office plan. Price, PayPal plan id: Admin → Pricing ("Despacho plan price") + scripts/paypalSetup.js.
const PLAN_DETAILS = () => ({
    despacho: {
        label: i18next.t('LexOne Despacho Plan'),
        features: [
            i18next.t('LexOne Despacho Feature Seats'),
            i18next.t('LexOne Pro Feature Top Search'),
            i18next.t('LexOne Despacho Feature Shared Cases'),
            i18next.t('LexOne Free Feature Chat'),
        ],
    },
});

class DespachoSubscription extends Component {
    render() {
        return (
            <React.Fragment>
                <MetaDecorator title="| Subscription" description="Despacho subscription" />
                <div className="container pt-5 pb-5" style={{ maxWidth: 860 }}>
                    <div className="d-flex justify-content-between align-items-center mb-4">
                        <h4 className="title fM mb-0">{i18next.t('Subscription')}</h4>
                        <Link to="/despacho/dashboard" className="defaultColor font-sm">← {i18next.t('Dashboard')}</Link>
                    </div>
                    <SubscriptionPanel planDetails={PLAN_DETAILS()} />
                </div>
            </React.Fragment>
        );
    }
}

export default DespachoSubscription;
