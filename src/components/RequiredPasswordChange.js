import React, { Component } from 'react';
import { Button, Input } from 'antd';
import axios from 'axios';

class RequiredPasswordChange extends Component {
    state = { temporary_password: '', new_password: '', confirm_password: '', error: '', saving: false };

    submit = async (event) => {
        event.preventDefault();
        const { temporary_password, new_password, confirm_password } = this.state;
        if (!temporary_password || !new_password || !confirm_password) {
            this.setState({ error: 'Complete all password fields.' });
            return;
        }
        if (new_password.length < 6) {
            this.setState({ error: 'The new password must be at least 6 characters.' });
            return;
        }
        if (new_password !== confirm_password) {
            this.setState({ error: 'The new passwords do not match.' });
            return;
        }
        if (new_password === temporary_password) {
            this.setState({ error: 'Choose a password different from the temporary password.' });
            return;
        }

        const role = this.props.userInfo.type === 'tasker' ? 'tasker' : 'user';
        const params = new URLSearchParams();
        params.append('user_id', this.props.userInfo.user_id);
        params.append('current_password', temporary_password);
        params.append('new_password', new_password);
        this.setState({ saving: true, error: '' });
        try {
            const response = await axios.post(
                `${process.env.REACT_APP_BASE_URL}/web/api/v1/${role}/resetpassword`,
                params,
                { headers: { Authorization: localStorage.getItem('access_token'), 'Content-Type': 'application/x-www-form-urlencoded' } }
            );
            if (!response.data || response.data.status_code !== 200) {
                this.setState({ saving: false, error: response.data && response.data.message ? response.data.message : 'Could not change the password.' });
                return;
            }
            this.props.onComplete();
        } catch (error) {
            this.setState({ saving: false, error: 'Could not change the password. Please try again.' });
        }
    };

    render() {
        const { temporary_password, new_password, confirm_password, error, saving } = this.state;
        return (
            <div className="container py-5">
                <div className="my-card p-4 mx-auto" style={{ maxWidth: 520 }}>
                    <h3 className="fM mb-2">Change your temporary password</h3>
                    <p className="lexone-text-muted">Your administrator issued a one-time password. Choose a new password to continue.</p>
                    <form onSubmit={this.submit}>
                        <label className="d-block mb-1">Temporary password</label>
                        <Input.Password autoComplete="current-password" value={temporary_password} onChange={(e) => this.setState({ temporary_password: e.target.value })} />
                        <label className="d-block mb-1 mt-3">New password</label>
                        <Input.Password autoComplete="new-password" value={new_password} onChange={(e) => this.setState({ new_password: e.target.value })} />
                        <label className="d-block mb-1 mt-3">Confirm new password</label>
                        <Input.Password autoComplete="new-password" value={confirm_password} onChange={(e) => this.setState({ confirm_password: e.target.value })} />
                        {error && <p className="text-danger mt-3 mb-0">{error}</p>}
                        <Button htmlType="submit" type="primary" loading={saving} className="PrimaryBtn mt-4" block>
                            Save new password
                        </Button>
                    </form>
                </div>
            </div>
        );
    }
}

export default RequiredPasswordChange;
