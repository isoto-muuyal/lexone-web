import React, { Component } from 'react';
import { Button, Tabs, Select, Input } from 'antd';
import axios from 'axios';
import Swal from 'sweetalert2';
import MetaDecorator from '../../components/MetaDecorator';
import i18next from 'i18next';

const { TabPane } = Tabs;
const { Option } = Select;

const Toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
});

class AdminDashboard extends Component {
    constructor(props) {
        super(props);
        this.state = {
            users: [],
            role_filter: '',
            plan_filter: '',
            pricing: null,
            pricing_err: '',
            banners: [],
            banner_url: '',
            banner_file: null,
            banner_file_name: '',
            banner_uploading: false,
        };
        this.banner_input_ref = React.createRef();
    }

    componentDidMount = () => {
        this.load_users();
        this.load_pricing();
        this.load_banners();
    };

    auth_config = () => ({ headers: { Authorization: localStorage.getItem('access_token') } });

    load_users = () => {
        const { role_filter, plan_filter } = this.state;
        const params = new URLSearchParams();
        if (role_filter) params.append('role', role_filter);
        if (plan_filter) params.append('plan', plan_filter);

        axios.get(`${process.env.REACT_APP_BASE_URL}/web/api/v1/admin/users?${params.toString()}`, this.auth_config()).then((res) => {
            if (res.data.status_code === 200) {
                this.setState({ users: res.data.users });
            }
        });
    };

    load_pricing = () => {
        axios.get(`${process.env.REACT_APP_BASE_URL}/web/api/v1/admin/pricing`, this.auth_config()).then((res) => {
            if (res.data.status_code === 200) {
                this.setState({ pricing: res.data });
            }
        });
    };

    export_csv = () => {
        axios.get(`${process.env.REACT_APP_BASE_URL}/web/api/v1/admin/users/export`, {
            ...this.auth_config(),
            responseType: 'blob',
        }).then((res) => {
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'lexone-users.csv');
            document.body.appendChild(link);
            link.click();
            link.remove();
        });
    };

    freeze_user = (user_id) => {
        axios.post(`${process.env.REACT_APP_BASE_URL}/web/api/v1/admin/users/${user_id}/freeze`, null, this.auth_config()).then(() => {
            this.load_users();
        });
    };

    unfreeze_user = (user_id) => {
        axios.post(`${process.env.REACT_APP_BASE_URL}/web/api/v1/admin/users/${user_id}/unfreeze`, null, this.auth_config()).then(() => {
            this.load_users();
        });
    };

    delete_user = (user_id) => {
        Swal.fire({
            title: i18next.t('LexOne Confirm Delete Account'),
            icon: 'warning',
            showCancelButton: true,
        }).then((result) => {
            if (result.isConfirmed) {
                axios.delete(`${process.env.REACT_APP_BASE_URL}/web/api/v1/admin/users/${user_id}`, this.auth_config()).then(() => {
                    this.load_users();
                });
            }
        });
    };

    set_plan = (user_id, plan) => {
        const config = { headers: { ...this.auth_config().headers, 'Content-Type': 'application/x-www-form-urlencoded' } };
        const params = new URLSearchParams();
        params.append('plan', plan);
        axios.post(`${process.env.REACT_APP_BASE_URL}/web/api/v1/admin/users/${user_id}/plan`, params, config).then(() => {
            this.load_users();
        });
    };

    update_pricing_field = (field, value) => {
        this.setState({ pricing: { ...this.state.pricing, [field]: value } });
    };

    save_pricing = () => {
        const { pricing } = this.state;
        const config = { headers: { ...this.auth_config().headers, 'Content-Type': 'application/x-www-form-urlencoded' } };
        const params = new URLSearchParams();
        params.append('basic_plan_price', pricing.basic_plan_price);
        params.append('pro_plan_price', pricing.pro_plan_price);
        params.append('lawyer_seat_price', pricing.lawyer_seat_price);
        params.append('trial_days', pricing.trial_days);
        params.append('basic_storage_limit_mb', pricing.basic_storage_limit_mb);
        params.append('pro_storage_limit_mb', pricing.pro_storage_limit_mb);

        axios.post(`${process.env.REACT_APP_BASE_URL}/web/api/v1/admin/pricing`, params, config).then((res) => {
            if (res.data.status_code === 200) {
                this.setState({ pricing: res.data, pricing_err: '' });
                Toast.fire({ icon: 'success', title: i18next.t('Save') });
            } else {
                this.setState({ pricing_err: res.data.message });
            }
        });
    };

    load_banners = () => {
        axios.get(`${process.env.REACT_APP_BASE_URL}/web/api/v1/admin/banners`, this.auth_config()).then((res) => {
            if (res.data.status_code === 200) this.setState({ banners: res.data.banners });
        });
    };

    upload_banner = () => {
        const { banner_file, banner_url } = this.state;
        if (!banner_file) return;
        const formData = new FormData();
        formData.append('image', banner_file);
        formData.append('url', banner_url || '#');
        const config = { headers: { ...this.auth_config().headers, 'Content-Type': 'multipart/form-data' } };
        this.setState({ banner_uploading: true });
        axios.post(`${process.env.REACT_APP_BASE_URL}/web/api/v1/admin/banners`, formData, config).then((res) => {
            this.setState({ banner_uploading: false });
            if (res.data.status_code === 200) {
                this.setState({ banners: [res.data.banner, ...this.state.banners], banner_file: null, banner_file_name: '', banner_url: '' });
                Toast.fire({ icon: 'success', title: 'Banner agregado' });
            }
        }).catch(() => this.setState({ banner_uploading: false }));
    };

    delete_banner = (banner_id) => {
        axios.delete(`${process.env.REACT_APP_BASE_URL}/web/api/v1/admin/banners/${banner_id}`, this.auth_config()).then(() => {
            this.setState({ banners: this.state.banners.filter(b => b.banner_id !== banner_id) });
        });
    };

    toggle_banner = (banner_id) => {
        axios.put(`${process.env.REACT_APP_BASE_URL}/web/api/v1/admin/banners/${banner_id}/toggle`, null, this.auth_config()).then((res) => {
            if (res.data.status_code === 200) {
                this.setState({
                    banners: this.state.banners.map(b => b.banner_id === banner_id ? { ...b, status: res.data.status } : b),
                });
            }
        });
    };

    statusLabel(status) {
        if (status === 0) return i18next.t('LexOne Frozen');
        if (status === 2) return i18next.t('LexOne Deleted');
        return i18next.t('LexOne Active');
    }

    render_users_tab = () => {
        const { users, role_filter, plan_filter } = this.state;
        return (
            <div>
                <div className="d-flex mb-3" style={{ gap: 12 }}>
                    <Select placeholder={i18next.t('LexOne Filter Role')} allowClear style={{ width: 160 }} value={role_filter || undefined} onChange={(v) => this.setState({ role_filter: v || '' }, this.load_users)}>
                        <Option value="user">user</Option>
                        <Option value="tasker">tasker</Option>
                        <Option value="despacho">despacho</Option>
                        <Option value="admin">admin</Option>
                    </Select>
                    <Select placeholder={i18next.t('LexOne Filter Plan')} allowClear style={{ width: 160 }} value={plan_filter || undefined} onChange={(v) => this.setState({ plan_filter: v || '' }, this.load_users)}>
                        <Option value="trial">trial</Option>
                        <Option value="basic">basic</Option>
                        <Option value="pro">pro</Option>
                    </Select>
                    <Button onClick={this.export_csv}>{i18next.t('LexOne Export CSV')}</Button>
                </div>

                <div className="my-card p-0 overflow-hidden">
                    <div className="lexone-case-table-wrap">
                        <table className="lexone-case-table">
                            <thead>
                                <tr>
                                    <th>{i18next.t('Name')}</th>
                                    <th>{i18next.t('Email')}</th>
                                    <th>Role</th>
                                    <th>Plan</th>
                                    <th>Status</th>
                                    <th>{i18next.t('LexOne Actions')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.map((u) => (
                                    <tr key={u.user_id}>
                                        <td>{u.name}</td>
                                        <td>{u.email}</td>
                                        <td>{u.role}</td>
                                        <td>
                                            {u.role === 'tasker' ? (
                                                <Select size="small" value={u.plan} style={{ width: 100 }} onChange={(v) => this.set_plan(u.user_id, v)}>
                                                    <Option value="trial">trial</Option>
                                                    <Option value="basic">basic</Option>
                                                    <Option value="pro">pro</Option>
                                                </Select>
                                            ) : ('—')}
                                        </td>
                                        <td>{this.statusLabel(u.status)}</td>
                                        <td>
                                            <div className="d-flex" style={{ gap: 8 }}>
                                                {u.status === 0 ? (
                                                    <Button size="small" onClick={() => this.unfreeze_user(u.user_id)}>{i18next.t('LexOne Unfreeze')}</Button>
                                                ) : (
                                                    <Button size="small" onClick={() => this.freeze_user(u.user_id)}>{i18next.t('LexOne Freeze')}</Button>
                                                )}
                                                <Button size="small" danger onClick={() => this.delete_user(u.user_id)}>{i18next.t('Delete')}</Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        );
    };

    render_pricing_tab = () => {
        const { pricing, pricing_err } = this.state;
        if (!pricing) return null;
        return (
            <div className="my-card p-4" style={{ maxWidth: 480 }}>
                <div className="mb-3">
                    <label className="d-block mb-1 font-sm fM">{i18next.t('LexOne Basic Plan Price')}</label>
                    <Input value={pricing.basic_plan_price} onChange={(e) => this.update_pricing_field('basic_plan_price', e.target.value)} />
                </div>
                <div className="mb-3">
                    <label className="d-block mb-1 font-sm fM">{i18next.t('LexOne Pro Plan Price')}</label>
                    <Input value={pricing.pro_plan_price} onChange={(e) => this.update_pricing_field('pro_plan_price', e.target.value)} />
                </div>
                <div className="mb-3">
                    <label className="d-block mb-1 font-sm fM">{i18next.t('LexOne Despacho Seat Price')}</label>
                    <Input value={pricing.lawyer_seat_price} onChange={(e) => this.update_pricing_field('lawyer_seat_price', e.target.value)} />
                </div>
                <div className="mb-3">
                    <label className="d-block mb-1 font-sm fM">{i18next.t('LexOne Trial Days')}</label>
                    <Input type="number" value={pricing.trial_days} onChange={(e) => this.update_pricing_field('trial_days', e.target.value)} />
                </div>
                <div className="mb-3">
                    <label className="d-block mb-1 font-sm fM">{i18next.t('LexOne Basic Storage Limit MB')}</label>
                    <Input type="number" value={pricing.basic_storage_limit_mb} onChange={(e) => this.update_pricing_field('basic_storage_limit_mb', e.target.value)} />
                </div>
                <div className="mb-4">
                    <label className="d-block mb-1 font-sm fM">{i18next.t('LexOne Pro Storage Limit MB')}</label>
                    <Input type="number" value={pricing.pro_storage_limit_mb} onChange={(e) => this.update_pricing_field('pro_storage_limit_mb', e.target.value)} />
                </div>
                <p className="text-danger">{pricing_err}</p>
                <Button onClick={this.save_pricing} className="PrimaryBtn">{i18next.t('Save')}</Button>
            </div>
        );
    };

    render_banners_tab = () => {
        const { banners, banner_url, banner_file_name, banner_uploading } = this.state;
        return (
            <div>
                <div className="my-card p-4 mb-4" style={{ maxWidth: 520 }}>
                    <h6 className="fM mb-3">Agregar banner</h6>
                    <div className="mb-3">
                        <label className="d-block mb-1 font-sm fM">Imagen</label>
                        <div className="d-flex align-items-center" style={{ gap: 10 }}>
                            <Button onClick={() => this.banner_input_ref.current.click()} className="SecondaryBtn">
                                Seleccionar imagen
                            </Button>
                            <span className="font-sm lexone-text-muted">{banner_file_name || 'Ningún archivo seleccionado'}</span>
                            <input
                                ref={this.banner_input_ref}
                                type="file"
                                accept="image/*"
                                style={{ display: 'none' }}
                                onChange={e => {
                                    const f = e.target.files[0];
                                    if (f) this.setState({ banner_file: f, banner_file_name: f.name });
                                }}
                            />
                        </div>
                    </div>
                    <div className="mb-3">
                        <label className="d-block mb-1 font-sm fM">URL al hacer click (opcional)</label>
                        <Input
                            placeholder="https://..."
                            value={banner_url}
                            onChange={e => this.setState({ banner_url: e.target.value })}
                        />
                    </div>
                    <Button
                        className="PrimaryBtn"
                        loading={banner_uploading}
                        disabled={!this.state.banner_file}
                        onClick={this.upload_banner}
                    >
                        Agregar banner
                    </Button>
                </div>

                {banners.length === 0 ? (
                    <p className="lexone-empty-state">Sin banners publicados.</p>
                ) : (
                    <div className="d-flex flex-wrap" style={{ gap: 16 }}>
                        {banners.map(b => (
                            <div key={b.banner_id} className="my-card p-3" style={{ width: 280 }}>
                                <img
                                    src={b.image}
                                    alt="banner"
                                    style={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 6, marginBottom: 8 }}
                                    onError={e => { e.target.style.display = 'none'; }}
                                />
                                <p className="font-sm mb-2 lexone-text-muted" style={{ wordBreak: 'break-all' }}>{b.url}</p>
                                <div className="d-flex" style={{ gap: 8 }}>
                                    <Button size="small" onClick={() => this.toggle_banner(b.banner_id)}>
                                        {b.status === 1 ? 'Desactivar' : 'Activar'}
                                    </Button>
                                    <Button size="small" danger onClick={() => this.delete_banner(b.banner_id)}>
                                        Eliminar
                                    </Button>
                                </div>
                                {b.status === 0 && <span className="lexone-status-badge lexone-status-muted mt-2 d-inline-block">Inactivo</span>}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        );
    };

    render() {
        return (
            <React.Fragment>
                <MetaDecorator title="| Admin Dashboard" description="LexOne Admin Dashboard" />
                <div className="container pt-5 pb-5">
                    <h4 className="title fM mb-4">{i18next.t('LexOne Admin Dashboard')}</h4>
                    <Tabs defaultActiveKey="users">
                        <TabPane tab={i18next.t('LexOne Users Tab')} key="users">
                            {this.render_users_tab()}
                        </TabPane>
                        <TabPane tab={i18next.t('LexOne Pricing Tab')} key="pricing">
                            {this.render_pricing_tab()}
                        </TabPane>
                        <TabPane tab="Banners" key="banners">
                            {this.render_banners_tab()}
                        </TabPane>
                    </Tabs>
                </div>
            </React.Fragment>
        );
    }
}

export default AdminDashboard;
