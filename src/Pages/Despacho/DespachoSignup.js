import React, { Component } from 'react';
import { Link } from 'react-router-dom';
import FloatingInputs from '../../components/FloatingLabel';
import { RightOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import axios from 'axios';
import Swal from 'sweetalert2';
import MetaDecorator from '../../components/MetaDecorator';
import i18next from 'i18next';
import CedulaVerification, { cedulaErrorText } from '../../components/Cedula/CedulaVerification';

const validEmailRegex = RegExp(/^[a-zA-Z0-9.!#$%&’*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/i);

class DespachoSignup extends Component {
    constructor(props) {
        super(props);
        this.state = {
            contact_name: '',
            contact_email: '',
            password: '',
            c_password: '',
            pin: '',
            c_pin: '',
            address: '',
            office_address: '',
            contact_name_err: '',
            contact_email_err: '',
            password_err: '',
            c_password_err: '',
            pin_err: '',
            c_pin_err: '',
            address_err: '',
            office_address_err: '',
            // first lawyer of the office: every office starts with one verified cédula
            lawyer_name: '',
            lawyer_email: '',
            lawyer_pin: '',
            c_lawyer_pin: '',
            lawyer_name_err: '',
            lawyer_email_err: '',
            lawyer_pin_err: '',
            c_lawyer_pin_err: '',
            cedula_token: null,
            cedula_name: '',
            submit_err: '',
        };
    }

    save_despacho = () => {
        const config = {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        };
        const params = new URLSearchParams();
        params.append('contact_name', this.state.contact_name);
        params.append('contact_email', this.state.contact_email);
        params.append('password', this.state.password);
        params.append('pin', this.state.pin);
        params.append('address', this.state.address);
        params.append('office_address', this.state.office_address);
        params.append('device_platform', 'web');
        params.append('lawyer_name', this.state.lawyer_name.trim());
        params.append('lawyer_email', this.state.lawyer_email.trim());
        params.append('lawyer_pin', this.state.lawyer_pin);
        params.append('cedula_token', this.state.cedula_token);

        axios.post(`${process.env.REACT_APP_BASE_URL}/web/api/v1/despacho/signup`, params, config).then((res) => {
            if (res.data.status_code === 200) {
                localStorage.setItem('user', JSON.stringify(res.data));
                localStorage.setItem('access_token', res.data.access_token);
                Swal.fire({ icon: 'success', title: 'Account created!', timer: 2000, showConfirmButton: false }).then(() => {
                    this.props.history.push('/despacho/dashboard');
                    window.location.reload(false);
                });
            } else if (res.data.error_code && res.data.error_code.indexOf('CEDULA') === 0) {
                this.setState({ submit_err: cedulaErrorText(res.data), cedula_token: null });
            } else {
                this.setState({ submit_err: res.data.message });
            }
        }).catch(() => {
            this.setState({ submit_err: i18next.t('Something went wrong') });
        });
    };

    submit = (event) => {
        event.preventDefault();
        let err = 0;

        if (this.state.contact_name.trim() === '') {
            this.setState({ contact_name_err: i18next.t('Name is required!') });
            err++;
        } else {
            this.setState({ contact_name_err: '' });
        }

        if (this.state.contact_email.trim() === '') {
            this.setState({ contact_email_err: i18next.t('Email is required!') });
            err++;
        } else if (!validEmailRegex.test(this.state.contact_email)) {
            this.setState({ contact_email_err: i18next.t('Email is Invalid') });
            err++;
        } else {
            this.setState({ contact_email_err: '' });
        }

        if (this.state.password.length < 6) {
            this.setState({ password_err: i18next.t('Password Must be in above 6 Characters') });
            err++;
        } else {
            this.setState({ password_err: '' });
        }

        if (this.state.c_password !== this.state.password) {
            this.setState({ c_password_err: i18next.t('Password is Mismatch!') });
            err++;
        } else {
            this.setState({ c_password_err: '' });
        }

        if (!/^\d{4}$/.test(this.state.pin)) {
            this.setState({ pin_err: i18next.t('LexOne Pin Must Be 4 Digits') });
            err++;
        } else {
            this.setState({ pin_err: '' });
        }

        if (this.state.c_pin !== this.state.pin) {
            this.setState({ c_pin_err: i18next.t('LexOne Pin Mismatch') });
            err++;
        } else {
            this.setState({ c_pin_err: '' });
        }

        if (this.state.address.trim() === '') {
            this.setState({ address_err: i18next.t('Location is required!') });
            err++;
        } else {
            this.setState({ address_err: '' });
        }

        if (this.state.office_address.trim() === '') {
            this.setState({ office_address_err: i18next.t('Location is required!') });
            err++;
        } else {
            this.setState({ office_address_err: '' });
        }

        if (this.state.lawyer_name.trim().length < 3) {
            this.setState({ lawyer_name_err: i18next.t('Name is required!') });
            err++;
        } else {
            this.setState({ lawyer_name_err: '' });
        }

        if (!validEmailRegex.test(this.state.lawyer_email.trim())) {
            this.setState({ lawyer_email_err: i18next.t('Email is Invalid') });
            err++;
        } else if (this.state.lawyer_email.trim().toLowerCase() === this.state.contact_email.trim().toLowerCase()) {
            this.setState({ lawyer_email_err: i18next.t('LexOne Lawyer Email Different') });
            err++;
        } else {
            this.setState({ lawyer_email_err: '' });
        }

        if (!/^\d{4}$/.test(this.state.lawyer_pin)) {
            this.setState({ lawyer_pin_err: i18next.t('LexOne Pin Must Be 4 Digits') });
            err++;
        } else {
            this.setState({ lawyer_pin_err: '' });
        }

        if (this.state.c_lawyer_pin !== this.state.lawyer_pin) {
            this.setState({ c_lawyer_pin_err: i18next.t('LexOne Pin Mismatch') });
            err++;
        } else {
            this.setState({ c_lawyer_pin_err: '' });
        }

        if (!this.state.cedula_token || this.state.cedula_name !== this.state.lawyer_name.trim()) {
            this.setState({ submit_err: i18next.t('LexOne Cedula Required') });
            err++;
        } else {
            this.setState({ submit_err: '' });
        }

        if (err === 0) {
            this.save_despacho();
        }
    };

    render() {
        return (
            <React.Fragment>
                <MetaDecorator title="| Despacho Signup" description="LexOne Despacho Signup Page" />
                <div className="container">
                    <div className="my-5">
                        <div className="authenticateWidth user">
                            <div className="d-flex justify-content-between mb-3">
                                <div className="align-self-center"><h4 className="fB mb-0">{i18next.t('LexOne Despacho Signup Title')}</h4></div>
                                <div className="align-self-center"><Link to="/despacho/despacho-login"><div className="d-flex"><h6 className="mb-0 fM primaryClr">{i18next.t('LexOne Role Card Login')}</h6> <RightOutlined className="primaryClr align-self-end ml-1" /></div></Link></div>
                            </div>
                            <div className="authenticateField mb-4">
                                <form className="floatingLabelStyle p-4 py-5 px-sm-5">
                                    <FloatingInputs labelName={i18next.t('LexOne Contact Name')}>
                                        <input type="text" placeholder=" " onChange={(e) => this.setState({ contact_name: e.target.value })} value={this.state.contact_name} maxLength="50" />
                                        <p className="text-danger">{this.state.contact_name_err}</p>
                                    </FloatingInputs>

                                    <FloatingInputs labelName={i18next.t('Email')}>
                                        <input type="email" placeholder=" " onChange={(e) => this.setState({ contact_email: e.target.value })} value={this.state.contact_email} maxLength="100" />
                                        <p className="text-danger">{this.state.contact_email_err}</p>
                                    </FloatingInputs>

                                    <p className="font-sm txtClr mb-2">{i18next.t('LexOne Despacho Password Hint')}</p>

                                    <FloatingInputs labelName={i18next.t('Password')}>
                                        <input type="password" placeholder=" " onChange={(e) => this.setState({ password: e.target.value })} value={this.state.password} maxLength="50" />
                                        <p className="text-danger">{this.state.password_err}</p>
                                    </FloatingInputs>

                                    <FloatingInputs labelName={i18next.t('Confirm Password')}>
                                        <input type="password" placeholder=" " onChange={(e) => this.setState({ c_password: e.target.value })} value={this.state.c_password} maxLength="50" />
                                        <p className="text-danger">{this.state.c_password_err}</p>
                                    </FloatingInputs>

                                    <p className="font-sm txtClr mb-2">{i18next.t('LexOne Despacho Pin Hint')}</p>

                                    <FloatingInputs labelName={i18next.t('LexOne 4 Digit Pin')}>
                                        <input type="password" inputMode="numeric" maxLength="4" placeholder=" " onChange={(e) => this.setState({ pin: e.target.value.replace(/\D/g, '') })} value={this.state.pin} />
                                        <p className="text-danger">{this.state.pin_err}</p>
                                    </FloatingInputs>

                                    <FloatingInputs labelName={i18next.t('LexOne Confirm Pin')}>
                                        <input type="password" inputMode="numeric" maxLength="4" placeholder=" " onChange={(e) => this.setState({ c_pin: e.target.value.replace(/\D/g, '') })} value={this.state.c_pin} />
                                        <p className="text-danger">{this.state.c_pin_err}</p>
                                    </FloatingInputs>

                                    <FloatingInputs labelName={i18next.t('LexOne Contact Address')}>
                                        <input type="text" placeholder=" " onChange={(e) => this.setState({ address: e.target.value })} value={this.state.address} maxLength="150" />
                                        <p className="text-danger">{this.state.address_err}</p>
                                    </FloatingInputs>

                                    <FloatingInputs labelName={i18next.t('LexOne Office Address')}>
                                        <input type="text" placeholder=" " onChange={(e) => this.setState({ office_address: e.target.value })} value={this.state.office_address} maxLength="150" />
                                        <p className="text-danger">{this.state.office_address_err}</p>
                                    </FloatingInputs>

                                    <h6 className="fB mt-4 mb-1">{i18next.t('LexOne First Lawyer Title')}</h6>
                                    <p className="font-sm txtClr mb-2">{i18next.t('LexOne First Lawyer Hint')}</p>

                                    <FloatingInputs labelName={i18next.t('LexOne Lawyer Full Name')}>
                                        <input type="text" placeholder=" " onChange={(e) => { const lawyer_name = e.target.value; this.setState(lawyer_name.trim() === this.state.cedula_name ? { lawyer_name } : { lawyer_name, cedula_token: null }); }} value={this.state.lawyer_name} maxLength="50" />
                                        <p className="text-danger">{this.state.lawyer_name_err}</p>
                                    </FloatingInputs>

                                    <FloatingInputs labelName={i18next.t('LexOne Lawyer Email')}>
                                        <input type="email" placeholder=" " onChange={(e) => this.setState({ lawyer_email: e.target.value })} value={this.state.lawyer_email} maxLength="100" />
                                        <p className="text-danger">{this.state.lawyer_email_err}</p>
                                    </FloatingInputs>

                                    <FloatingInputs labelName={i18next.t('LexOne Lawyer Pin')}>
                                        <input type="password" inputMode="numeric" maxLength="4" placeholder=" " onChange={(e) => this.setState({ lawyer_pin: e.target.value.replace(/\D/g, '') })} value={this.state.lawyer_pin} />
                                        <p className="text-danger">{this.state.lawyer_pin_err}</p>
                                    </FloatingInputs>

                                    <FloatingInputs labelName={i18next.t('LexOne Confirm Pin')}>
                                        <input type="password" inputMode="numeric" maxLength="4" placeholder=" " onChange={(e) => this.setState({ c_lawyer_pin: e.target.value.replace(/\D/g, '') })} value={this.state.c_lawyer_pin} />
                                        <p className="text-danger">{this.state.c_lawyer_pin_err}</p>
                                    </FloatingInputs>

                                    <CedulaVerification
                                        name={this.state.lawyer_name}
                                        token={this.state.cedula_token}
                                        onVerified={(token) => this.setState({ cedula_token: token, cedula_name: this.state.lawyer_name.trim(), submit_err: '' })}
                                        onReset={() => this.setState({ cedula_token: null })}
                                    />

                                    <p className="text-center text-danger">{this.state.submit_err}</p>
                                    <Button onClick={this.submit} size="large" className="PrimaryBtn lg fM my-4" block>{i18next.t('Signup')}</Button>
                                    <p className="text-center mb-0 fM mt-3">{i18next.t('LexOne Already Have Account')} <Link to="/despacho/despacho-login">{i18next.t('LexOne Role Card Login')}</Link></p>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            </React.Fragment>
        );
    }
}

export default DespachoSignup;
