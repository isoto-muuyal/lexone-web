import React, { Component } from 'react';
import { Link } from 'react-router-dom';
import FloatingInputs from '../../components/FloatingLabel';
import { RightOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import axios from 'axios';
import MetaDecorator from '../../components/MetaDecorator';
import i18next from 'i18next';
import CertificationLink from '../../components/CertificationLink';

class DespachoLogin extends Component {
    constructor(props) {
        super(props);
        this.state = {
            email: '',
            password: '',
            login_err: '',
            step: 'signin',
            assistant: null,
            lawyers: [],
            selected_identity: null,
            identity_pin: '',
            identity_pin_err: '',
        };
    }

    authenticate_despacho = () => {
        if (this.state.email.trim() === '' || this.state.password.trim() === '') {
            this.setState({ login_err: i18next.t('Invalid Params') });
            return;
        }
        const config = { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } };
        const params = new URLSearchParams();
        params.append('email', this.state.email);
        params.append('password', this.state.password);

        axios.post(`${process.env.REACT_APP_BASE_URL}/web/api/v1/despacho/signin`, params, config).then((res) => {
            if (res.data.status_code === 200) {
                localStorage.setItem('user', JSON.stringify(res.data));
                localStorage.setItem('access_token', res.data.access_token);
                this.setState({ login_err: '' });
                this.load_roster();
            } else {
                this.setState({ login_err: res.data.message });
            }
        });
    };

    handle_signin_key = (event) => {
        if (event.key === 'Enter') this.authenticate_despacho();
    };

    load_roster = () => {
        const config = { headers: { Authorization: localStorage.getItem('access_token') } };
        axios.get(`${process.env.REACT_APP_BASE_URL}/web/api/v1/despacho/roster`, config).then((res) => {
            if (res.data.status_code === 200) {
                this.setState({
                    step: 'roster',
                    assistant: res.data.assistant,
                    lawyers: res.data.lawyers,
                });
            } else {
                this.setState({ login_err: res.data.message });
            }
        });
    };

    select_identity = (identity) => {
        this.setState({ selected_identity: identity, identity_pin: '', identity_pin_err: '' });
    };

    authenticate_identity = () => {
        if (!/^\d{4}$/.test(this.state.identity_pin)) {
            this.setState({ identity_pin_err: i18next.t('LexOne Pin Must Be 4 Digits') });
            return;
        }
        const { selected_identity } = this.state;
        const config = {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                Authorization: localStorage.getItem('access_token'),
            },
        };
        const params = new URLSearchParams();
        params.append('pin', this.state.identity_pin);

        if (selected_identity.type === 'lawyer') {
            params.append('tasker_id', selected_identity.user_id);
        }

        const endpoint = selected_identity.type === 'lawyer' ? 'despacho/lawyersignin' : 'despacho/assistantsignin';

        axios.post(`${process.env.REACT_APP_BASE_URL}/web/api/v1/${endpoint}`, params, config).then((res) => {
            if (res.data.status_code === 200) {
                localStorage.setItem('user', JSON.stringify(res.data));
                localStorage.setItem('access_token', res.data.access_token);
                window.location.href = selected_identity.type === 'lawyer' ? '/tasker' : '/despacho/dashboard';
            } else {
                this.setState({ identity_pin_err: res.data.message });
            }
        });
    };

    handle_identity_key = (event) => {
        if (event.key === 'Enter') this.authenticate_identity();
    };

    render_signin = () => (
        <div className="authenticateField mb-4">
            <div className="d-flex justify-content-around border-bottom p-3">
                <span className="primaryClr fM">{i18next.t('Login')}</span>
                <span><Link to="/despacho/despacho-signup" className="txtClr fM">{i18next.t('Signup')}</Link></span>
            </div>
            <form className="floatingLabelStyle p-4 pb-3 px-sm-5 mt-3">
                <FloatingInputs labelName={i18next.t('Email')}>
                    <input type="email" maxLength="50" placeholder=" " onChange={(e) => this.setState({ email: e.target.value })} onKeyDown={this.handle_signin_key} value={this.state.email} />
                </FloatingInputs>
                <FloatingInputs labelName={i18next.t('Password')}>
                    <input type="password" maxLength="50" placeholder=" " onChange={(e) => this.setState({ password: e.target.value })} onKeyDown={this.handle_signin_key} value={this.state.password} />
                </FloatingInputs>
                <Button onClick={this.authenticate_despacho} size="large" className="PrimaryBtn lg my-3" block>{i18next.t('Login')}</Button>
                <p className="text-danger">{this.state.login_err}</p>
                <p className="mb-0 text-center">{i18next.t('LexOne No Account Yet')} <Link to="/despacho/despacho-signup">{i18next.t('Signup')}</Link></p>
                <CertificationLink />
            </form>
        </div>
    );

    render_roster = () => {
        const { selected_identity } = this.state;
        return (
            <div className="authenticateField mb-4">
                <div className="p-4">
                    <h5 className="fB mb-3">{i18next.t('LexOne Choose Lawyer Title')}</h5>
                    <div className="p-3 border-bottom">
                        <div className="d-flex justify-content-between align-items-center cursorPointer" onClick={() => this.select_identity({ type: 'assistant', user_id: this.state.assistant ? this.state.assistant.user_id : null, name: this.state.assistant ? this.state.assistant.name : i18next.t('LexOne Assistant') })}>
                            <span className="fM">{this.state.assistant ? this.state.assistant.name : i18next.t('LexOne Assistant')}</span>
                            <RightOutlined />
                        </div>
                        {selected_identity && selected_identity.type === 'assistant' && this.render_pin_input()}
                    </div>
                    {this.state.lawyers.map((lawyer) => (
                        <div key={lawyer.user_id} className="p-3 border-bottom">
                            <div className="d-flex justify-content-between align-items-center cursorPointer" onClick={() => this.select_identity({ type: 'lawyer', user_id: lawyer.user_id, name: lawyer.name })}>
                                <span className="fM">{lawyer.name}</span>
                                <RightOutlined />
                            </div>
                            {selected_identity && selected_identity.type === 'lawyer' && selected_identity.user_id === lawyer.user_id && this.render_pin_input()}
                        </div>
                    ))}
                </div>
            </div>
        );
    };

    render_pin_input = () => (
        <div className="mt-3">
            <FloatingInputs labelName={i18next.t('LexOne 4 Digit Pin')}>
                <input type="password" inputMode="numeric" maxLength="4" placeholder=" " autoFocus onChange={(e) => this.setState({ identity_pin: e.target.value.replace(/\D/g, '') })} onKeyDown={this.handle_identity_key} value={this.state.identity_pin} />
            </FloatingInputs>
            <p className="text-danger">{this.state.identity_pin_err}</p>
            <Button onClick={this.authenticate_identity} size="large" className="PrimaryBtn lg my-2" block>{i18next.t('Login')}</Button>
        </div>
    );

    render() {
        return (
            <React.Fragment>
                <MetaDecorator title="| Despacho Login" description="LexOne Despacho Login Page" />
                <div className="container">
                    <div className="my-5">
                        <div className="authenticateWidth user">
                            <div className="d-flex justify-content-between mb-3">
                                <div className="align-self-center"><h4 className="fB mb-0">{i18next.t('LexOne Despacho Login Title')}</h4></div>
                            </div>
                            {this.state.step === 'signin' ? this.render_signin() : this.render_roster()}
                        </div>
                    </div>
                </div>
            </React.Fragment>
        );
    }
}

export default DespachoLogin;
