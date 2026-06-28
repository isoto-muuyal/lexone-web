import React from 'react';
import { Link } from 'react-router-dom';
import i18next from 'i18next';
import MetaDecorator from '../components/MetaDecorator';

const ROLES = [
    {
        key: 'tasker',
        icon: 'lexone-icon-scales',
        title: 'LexOne Role Lawyer',
        description: 'LexOne Role Lawyer Description',
        signup: '/tasker/tasker-signup',
        login: '/tasker/tasker-login',
    },
    {
        key: 'despacho',
        icon: 'lexone-icon-shield',
        title: 'LexOne Role Despacho',
        description: 'LexOne Role Despacho Description',
        signup: '/despacho/despacho-signup',
        login: '/despacho/despacho-login',
    },
    {
        key: 'user',
        icon: 'lexone-icon-chart',
        title: 'LexOne Role Client',
        description: 'LexOne Role Client Description',
        signup: '/user/user-signup',
        login: '/user/user-login',
    },
];

const RoleSelect = ({ mode }) => {
    const isLogin = mode === 'login';
    const otherModePath = isLogin ? '/get-started' : '/login';

    return (
        <React.Fragment>
            <MetaDecorator title={isLogin ? '| Iniciar sesión' : '| Crear cuenta'} description="LexOne — selecciona tu tipo de cuenta" />
            <div className="lexone-home">
                <section className="lexone-hero lexone-hero-compact">
                    <div className="lexone-hero-overlay" />
                    <div className="lexone-hero-content">
                        <span className="lexone-badge">LexOne</span>
                        <h1 className="lexone-hero-title-sm">
                            {isLogin ? i18next.t('LexOne Choose Role Login Title') : i18next.t('LexOne Choose Role Signup Title')}
                        </h1>
                        <p className="lexone-hero-subtitle">
                            {isLogin ? i18next.t('LexOne Choose Role Login Subtitle') : i18next.t('LexOne Choose Role Signup Subtitle')}
                        </p>
                    </div>
                </section>

                <section className="lexone-features">
                    <div className="container">
                        <div className="lexone-role-grid">
                            {ROLES.map((role) => (
                                <Link key={role.key} to={isLogin ? role.login : role.signup} className="lexone-card lexone-card-light lexone-role-card">
                                    <div className={`lexone-card-icon ${role.icon}`} aria-hidden="true" />
                                    <h2>{i18next.t(role.title)}</h2>
                                    <p>{i18next.t(role.description)}</p>
                                    <span className="lexone-role-card-cta">{isLogin ? i18next.t('LexOne Role Card Login') : i18next.t('LexOne Role Card Signup')} →</span>
                                </Link>
                            ))}
                        </div>

                        <p className="text-center mt-4">
                            {isLogin ? i18next.t('LexOne No Account Yet') : i18next.t('LexOne Already Have Account')}
                            {' '}
                            <Link to={otherModePath}>{isLogin ? i18next.t('LexOne Create Account') : i18next.t('LexOne Sign In CTA')}</Link>
                        </p>
                    </div>
                </section>
            </div>
        </React.Fragment>
    );
};

export default RoleSelect;
