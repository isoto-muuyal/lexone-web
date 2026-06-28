import React, { Component } from 'react';
import { Link } from 'react-router-dom';
import FloatingInputs from '../../components/FloatingLabel';
import { RightOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import axios from 'axios';
import MetaDecorator from '../../components/MetaDecorator';
import i18next from 'i18next';

class DespachoLogin extends Component {
    constructor(props) {
        super(props);
        this.state = {
            email: '',
            pin: '',
            login_err: '',
            step: 'signin',
            assistant: null,
            lawyers: [],
            selected_lawyer: null,
            lawyer_pin: '',
            lawyer_pin_err: '',
        };
    }

    authenticate_despacho = () => {
        if (this.state.email.trim() === '' || !/^\d{4}$/.test(this.state.pin)) {
            this.setState({ login_err: i18next.t('Invalid Params') });
            return;
        }
        const config = { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } };
        const params = new URLSearchParams();
        params.append('email', this.state.email);
        params.append('pin', this.state.pin);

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

    authenticate_lawyer = () => {
        if (!/^\d{4}$/.test(this.state.lawyer_pin)) {
            this.setState({ lawyer_pin_err: i18next.t('LexOne Pin Must Be 4 Digits') });
            return;
        }
        const config = {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                Authorization: localStorage.getItem('access_token'),
            },
        };
        const params = new URLSearchParams();
        params.append('tasker_id', this.state.selected_lawyer.user_id);
        params.append('pin', this.state.lawyer_pin);

        axios.post(`${process.env.REACT_APP_BASE_URL}/web/api/v1/despacho/lawyersignin`, params, config).then((res) => {
            if (res.data.status_code === 200) {
                localStorage.setItem('user', JSON.stringify(res.data));
                localStorage.setItem('access_token', res.data.access_token);
                this.props.history.push('/tasker');
                window.location.reload(false);
            } else {
                this.setState({ lawyer_pin_err: res.data.message });
            }
        });
    };

    render_signin = () => (
        <div className="authenticateField mb-4">
            <div className="d-flex justify-content-around border-bottom p-3">
                <span className="primaryClr fM">{i18next.t('Login')}</span>
                <span><Link to="/despacho/despacho-signup" className="txtClr fM">{i18next.t('Signup')}</Link></span>
            </div>
            <form className="floatingLabelStyle p-4 pb-3 px-sm-5 mt-3">
                <FloatingInputs labelName={i18next.t('Email')}>
                    <input type="email" maxLength="50" placeholder=" " onChange={(e) => this.setState({ email: e.target.value })} value={this.state.email} />
                </FloatingInputs>
                <FloatingInputs labelName={i18next.t('LexOne 4 Digit Pin')}>
                    <input type="password" inputMode="numeric" maxLength="4" placeholder=" " onChange={(e) => this.setState({ pin: e.target.value.replace(/\D/g, '') })} value={this.state.pin} />
                </FloatingInputs>
                <Button onClick={this.authenticate_despacho} size="large" className="PrimaryBtn lg my-3" block>{i18next.t('Login')}</Button>
                <p className="text-danger">{this.state.login_err}</p>
                <p className="mb-0 text-center">{i18next.t('LexOne No Account Yet')} <Link to="/despacho/despacho-signup">{i18next.t('Signup')}</Link></p>
            </form>
        </div>
    );

    render_roster = () => (
        <div className="authenticateField mb-4">
            <div className="p-4">
                <h5 className="fB mb-3">{i18next.t('LexOne Choose Lawyer Title')}</h5>
                <div className="d-flex justify-content-between align-items-center p-3 border-bottom cursorPointer" onClick={() => { this.props.history.push('/despacho/dashboard'); window.location.reload(false); }}>
                    <span className="fM">{this.state.assistant ? this.state.assistant.name : i18next.t('LexOne Assistant')}</span>
                    <RightOutlined />
                </div>
                {this.state.lawyers.map((lawyer) => (
                    <div key={lawyer.user_id} className="p-3 border-bottom">
                        <div className="d-flex justify-content-between align-items-center cursorPointer" onClick={() => this.setState({ selected_lawyer: lawyer, lawyer_pin: '', lawyer_pin_err: '' })}>
                            <span className="fM">{lawyer.name}</span>
                            <RightOutlined />
                        </div>
                        {this.state.selected_lawyer && this.state.selected_lawyer.user_id === lawyer.user_id && (
                            <div className="mt-3">
                                <FloatingInputs labelName={i18next.t('LexOne 4 Digit Pin')}>
                                    <input type="password" inputMode="numeric" maxLength="4" placeholder=" " onChange={(e) => this.setState({ lawyer_pin: e.target.value.replace(/\D/g, '') })} value={this.state.lawyer_pin} />
                                </FloatingInputs>
                                <p className="text-danger">{this.state.lawyer_pin_err}</p>
                                <Button onClick={this.authenticate_lawyer} size="large" className="PrimaryBtn lg my-2" block>{i18next.t('Login')}</Button>
                            </div>
                        )}
                    </div>
                ))}
            </div>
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
