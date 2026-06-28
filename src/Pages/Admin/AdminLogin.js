import React, { Component } from 'react';
import FloatingInputs from '../../components/FloatingLabel';
import { Button } from 'antd';
import axios from 'axios';
import MetaDecorator from '../../components/MetaDecorator';
import i18next from 'i18next';

class AdminLogin extends Component {
    constructor(props) {
        super(props);
        this.state = {
            email: '',
            password: '',
            login_err: '',
        };
    }

    authenticate = () => {
        if (this.state.email.trim() === '' || this.state.password.trim() === '') {
            this.setState({ login_err: i18next.t('Invalid Params') });
            return;
        }
        const config = { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } };
        const params = new URLSearchParams();
        params.append('email', this.state.email);
        params.append('password', this.state.password);

        axios.post(`${process.env.REACT_APP_BASE_URL}/web/api/v1/admin/signin`, params, config).then((res) => {
            if (res.data.status_code === 200) {
                localStorage.setItem('user', JSON.stringify(res.data));
                localStorage.setItem('access_token', res.data.access_token);
                this.props.history.push('/admin/dashboard');
                window.location.reload(false);
            } else {
                this.setState({ login_err: res.data.message });
            }
        });
    };

    render() {
        return (
            <React.Fragment>
                <MetaDecorator title="| Admin Login" description="LexOne Admin Login Page" />
                <div className="container">
                    <div className="my-5">
                        <div className="authenticateWidth user">
                            <div className="d-flex justify-content-between mb-3">
                                <div className="align-self-center"><h4 className="fB mb-0">{i18next.t('LexOne Admin Login Title')}</h4></div>
                            </div>
                            <div className="authenticateField mb-4">
                                <form className="floatingLabelStyle p-4 pb-3 px-sm-5 mt-3">
                                    <FloatingInputs labelName={i18next.t('Email')}>
                                        <input type="email" maxLength="50" placeholder=" " onChange={(e) => this.setState({ email: e.target.value })} value={this.state.email} />
                                    </FloatingInputs>
                                    <FloatingInputs labelName={i18next.t('Password')}>
                                        <input type="password" maxLength="50" placeholder=" " onChange={(e) => this.setState({ password: e.target.value })} value={this.state.password} />
                                    </FloatingInputs>
                                    <Button onClick={this.authenticate} size="large" className="PrimaryBtn lg my-3" block>{i18next.t('Login')}</Button>
                                    <p className="text-danger">{this.state.login_err}</p>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            </React.Fragment>
        );
    }
}

export default AdminLogin;
