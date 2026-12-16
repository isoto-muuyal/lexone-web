import React, { Component } from 'react';
import { Button, Input } from 'antd';
import axios from 'axios';
import i18next from 'i18next';
import Swal from 'sweetalert2';

const API = () => `${process.env.REACT_APP_BASE_URL}/web/api/v1`;

/** Admin → Configuración: links for the two buttons at the bottom of the login screens. */
class AppConfigTab extends Component {
    state = { certification_url: '', constancia_url: '', saving: false, err: '' };

    componentDidMount() {
        axios.get(`${API()}/app-config`).then((res) => {
            if (res.data && res.data.status_code === 200) {
                this.setState({ certification_url: res.data.certification_url || '', constancia_url: res.data.constancia_url || '' });
            }
        }).catch(() => this.setState({ err: i18next.t('Something Went Wrong, Try Again') }));
    }

    save = () => {
        const certification_url = this.state.certification_url.trim();
        const constancia_url = this.state.constancia_url.trim();
        if ([certification_url, constancia_url].some((url) => url && !/^https?:\/\//i.test(url))) {
            this.setState({ err: i18next.t('LexOne Config Url Invalid') });
            return;
        }
        this.setState({ saving: true, err: '' });
        axios.post(`${API()}/admin/app-config`, { certification_url, constancia_url }, {
            headers: { Authorization: localStorage.getItem('access_token'), 'Content-Type': 'application/json' },
        }).then((res) => {
            if (res.data.status_code === 200) {
                this.setState({ saving: false, certification_url: res.data.certification_url || '', constancia_url: res.data.constancia_url || '' });
                Swal.fire({ icon: 'success', title: i18next.t('Save'), timer: 1500, showConfirmButton: false });
            } else {
                this.setState({ saving: false, err: res.data.message || i18next.t('Something Went Wrong, Try Again') });
            }
        }).catch(() => this.setState({ saving: false, err: i18next.t('Something Went Wrong, Try Again') }));
    };

    render() {
        const { certification_url, constancia_url, saving, err } = this.state;
        return (
            <div className="my-card p-4" style={{ maxWidth: 560 }}>
                <label className="d-block mb-1 font-sm fM">{i18next.t('LexOne Config Certification Url')}</label>
                <p className="font-sm lexone-text-muted mb-2">{i18next.t('LexOne Config Certification Help')}</p>
                <Input
                    value={certification_url}
                    placeholder="https://…"
                    onChange={(e) => this.setState({ certification_url: e.target.value, err: '' })}
                />
                <label className="d-block mb-1 mt-4 font-sm fM">{i18next.t('LexOne Config Constancia Url')}</label>
                <Input
                    value={constancia_url}
                    placeholder="https://…"
                    onChange={(e) => this.setState({ constancia_url: e.target.value, err: '' })}
                />
                {err && <p className="text-danger font-sm mt-2 mb-0">{err}</p>}
                <Button className="PrimaryBtn mt-3" loading={saving} onClick={this.save}>{i18next.t('Save')}</Button>
            </div>
        );
    }
}

export default AppConfigTab;
