import React, { Component } from 'react';
import { Button, Tabs, Select, Input, Modal } from 'antd';
import axios from 'axios';
import Swal from 'sweetalert2';
import MetaDecorator from '../../components/MetaDecorator';
import SiteContentTab from './SiteContentTab';
import AppConfigTab from './AppConfigTab';
import i18next from 'i18next';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const { TabPane } = Tabs;
const { Option } = Select;

// Internal role ids stay as-is (API contract); only the visible label changes.
const ROLE_OPTIONS = ['user', 'tasker', 'despacho', 'admin'];
const ROLE_LABEL_KEYS = {
    user: 'LexOne Role Client',
    tasker: 'LexOne Role Lawyer',
    despacho: 'LexOne Role Despacho',
    admin: 'LexOne Role Admin',
};
const roleLabel = (role) => (ROLE_LABEL_KEYS[role] ? i18next.t(ROLE_LABEL_KEYS[role]) : role);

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
            approval_filter: '',
            plan_filter: '',
            pricing: null,
            pricing_err: '',
            banners: [],
            banner_url: '',
            banner_file: null,
            banner_file_name: '',
            banner_uploading: false,
            reports: null,
            reports_start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            reports_end: new Date().toISOString().split('T')[0],
            subscriptions: [],
            sub_status_filter: '',
            sub_plan_filter: '',
            sub_override_modal: null,
            sub_override_form: { plan: 'basic', status: 'active' },
            reset_password_result: null,
            resetting_user_id: null,
        };
        this.banner_input_ref = React.createRef();
    }

    componentDidMount = () => {
        if (this.admin_token_expired()) {
            this.logout();
            return;
        }
        this.auth_interceptor = axios.interceptors.response.use((res) => {
            if (res.config && res.config.url && res.config.url.indexOf('/admin/') !== -1 && res.data && res.data.status_code === 401) {
                this.logout();
            }
            return res;
        });
        this.load_users();
        this.load_pricing();
        this.load_banners();
        this.load_reports();
        this.load_subscriptions();
    };

    componentWillUnmount = () => {
        if (this.auth_interceptor !== undefined) {
            axios.interceptors.response.eject(this.auth_interceptor);
        }
    };

    admin_token_expired = () => {
        const token = localStorage.getItem('access_token');
        if (!token) return true;
        try {
            const parts = token.split('.');
            if (parts.length < 2) return true;
            const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
            if (!payload.exp) return true;
            return Date.now() / 1000 >= payload.exp;
        } catch (e) {
            return true;
        }
    };

    logout = () => {
        localStorage.removeItem('user');
        localStorage.removeItem('access_token');
        window.location.href = '/admin/admin-login';
    };

    auth_config = () => ({ headers: { Authorization: localStorage.getItem('access_token') } });

    load_users = () => {
        const { role_filter, plan_filter, approval_filter } = this.state;
        const params = new URLSearchParams();
        if (role_filter) params.append('role', role_filter);
        if (plan_filter) params.append('plan', plan_filter);
        if (approval_filter !== '') params.append('verified', approval_filter);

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

    set_verified = (user_id, verified) => {
        axios.post(`${process.env.REACT_APP_BASE_URL}/web/api/v1/admin/users/${user_id}/verify`, { verified }, this.auth_config()).then((res) => {
            if (res.data && res.data.status_code !== 200) {
                Swal.fire({ icon: 'error', title: res.data.message || i18next.t('Something Went Wrong, Try Again') });
            }
            this.load_users();
        }).catch((error) => {
            console.error('verify user failed', error);
            Swal.fire({ icon: 'error', title: i18next.t('Something Went Wrong, Try Again') });
        });
    };

    reset_user_password = (user) => {
        Swal.fire({
            title: 'Issue one-time password?',
            text: `This will invalidate current sessions for ${user.name} and require a password change at the next web login.`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Generate temporary password',
            cancelButtonText: 'Cancel',
        }).then((result) => {
            if (!result.isConfirmed) return;
            this.setState({ resetting_user_id: user.user_id });
            axios.post(
                `${process.env.REACT_APP_BASE_URL}/web/api/v1/admin/users/${user.user_id}/reset-password`,
                null,
                this.auth_config()
            ).then((res) => {
                this.setState({ resetting_user_id: null });
                if (res.data && res.data.status_code === 200) {
                    this.setState({ reset_password_result: { name: user.name, password: res.data.temporary_password } });
                } else {
                    Swal.fire({ icon: 'error', title: res.data.message || i18next.t('Something Went Wrong, Try Again') });
                }
            }).catch((error) => {
                this.setState({ resetting_user_id: null });
                console.error('reset user password failed', error);
                Swal.fire({ icon: 'error', title: i18next.t('Something Went Wrong, Try Again') });
            });
        });
    };

    copy_temporary_password = async () => {
        const password = this.state.reset_password_result && this.state.reset_password_result.password;
        if (!password || !navigator.clipboard) return;
        try {
            await navigator.clipboard.writeText(password);
            Toast.fire({ icon: 'success', title: 'Temporary password copied' });
        } catch (error) {
            Toast.fire({ icon: 'error', title: 'Could not copy password' });
        }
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
        params.append('despacho_plan_price', pricing.despacho_plan_price || '0');
        params.append('lawyer_seat_price', pricing.lawyer_seat_price);
        params.append('trial_days', pricing.trial_days);
        params.append('basic_storage_limit_mb', pricing.basic_storage_limit_mb);
        params.append('pro_storage_limit_mb', pricing.pro_storage_limit_mb);
        // Stripe Price IDs
        ['stripe_basic_monthly_price_id','stripe_basic_annual_price_id','stripe_pro_monthly_price_id',
         'stripe_pro_annual_price_id','stripe_despacho_monthly_price_id'].forEach((k) => {
            if (pricing[k] !== undefined) params.append(k, pricing[k]);
        });
        // PayPal Plan IDs
        ['paypal_basic_monthly_plan_id','paypal_pro_monthly_plan_id','paypal_despacho_monthly_plan_id',
         'paypal_webhook_id','paypal_client_id','paypal_client_secret','paypal_mode'].forEach((k) => {
            if (pricing[k] !== undefined) params.append(k, pricing[k]);
        });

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

    load_subscriptions = () => {
        const { sub_status_filter, sub_plan_filter } = this.state;
        const q = new URLSearchParams();
        if (sub_status_filter) q.append('status', sub_status_filter);
        if (sub_plan_filter)   q.append('plan',   sub_plan_filter);
        axios.get(`${process.env.REACT_APP_BASE_URL}/web/api/v1/admin/subscriptions?${q.toString()}`, this.auth_config()).then((res) => {
            if (res.data.status_code === 200) this.setState({ subscriptions: res.data.subscriptions });
        }).catch(() => {});
    };

    override_subscription = () => {
        const { sub_override_modal, sub_override_form } = this.state;
        if (!sub_override_modal) return;
        const config = { headers: { ...this.auth_config().headers, 'Content-Type': 'application/json' } };
        axios.post(
            `${process.env.REACT_APP_BASE_URL}/web/api/v1/admin/subscriptions/${sub_override_modal}/override`,
            sub_override_form,
            config
        ).then((res) => {
            if (res.data.status_code === 200) {
                this.setState({ sub_override_modal: null });
                this.load_subscriptions();
                Toast.fire({ icon: 'success', title: 'Suscripción actualizada' });
            }
        });
    };

    load_reports = () => {
        const { reports_start, reports_end } = this.state;
        axios.get(
            `${process.env.REACT_APP_BASE_URL}/web/api/v1/admin/reports?start=${reports_start}&end=${reports_end}`,
            this.auth_config()
        ).then((res) => {
            if (res.data.status_code === 200) this.setState({ reports: res.data });
        });
    };

    statusLabel(status) {
        if (status === 0) return i18next.t('LexOne Frozen');
        if (status === 2) return i18next.t('LexOne Deleted');
        return i18next.t('LexOne Active');
    }

    render_users_tab = () => {
        const { users, role_filter, plan_filter, approval_filter } = this.state;
        return (
            <div>
                <div className="d-flex mb-3" style={{ gap: 12 }}>
                    <Select placeholder={i18next.t('LexOne Filter Role')} allowClear style={{ width: 160 }} value={role_filter || undefined} onChange={(v) => this.setState({ role_filter: v || '' }, this.load_users)}>
                        {ROLE_OPTIONS.map((role) => (
                            <Option key={role} value={role}>{roleLabel(role)}</Option>
                        ))}
                    </Select>
                    <Select placeholder={i18next.t('LexOne Filter Plan')} allowClear style={{ width: 160 }} value={plan_filter || undefined} onChange={(v) => this.setState({ plan_filter: v || '' }, this.load_users)}>
                        <Option value="trial">trial</Option>
                        <Option value="basic">basic</Option>
                        <Option value="pro">pro</Option>
                    </Select>
                    <Select placeholder={i18next.t('LexOne Approval')} allowClear style={{ width: 200 }} value={approval_filter === '' ? undefined : approval_filter} onChange={(v) => this.setState({ approval_filter: v === undefined ? '' : v }, this.load_users)}>
                        <Option value="0">{i18next.t('LexOne Pending Approval')}</Option>
                        <Option value="1">{i18next.t('LexOne Approved')}</Option>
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
                                    <th>{i18next.t('LexOne Role')}</th>
                                    <th>{i18next.t('LexOne Plan')}</th>
                                    <th>{i18next.t('LexOne Status')}</th>
                                    <th>{i18next.t('LexOne Approval')}</th>
                                    <th>{i18next.t('LexOne Actions')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.map((u) => (
                                    <tr key={u.user_id}>
                                        <td>{u.name}</td>
                                        <td>{u.email}</td>
                                        <td>{roleLabel(u.role)}</td>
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
                                            {u.role === 'tasker' || u.role === 'despacho'
                                                ? (u.verified === 1 ? i18next.t('LexOne Approved') : i18next.t('LexOne Pending Approval'))
                                                : '—'}
                                        </td>
                                        <td>
                                            <div className="d-flex" style={{ gap: 8 }}>
                                                {(u.role === 'tasker' || u.role === 'despacho') && (u.verified === 1 ? (
                                                    <Button size="small" onClick={() => this.set_verified(u.user_id, 0)}>{i18next.t('LexOne Revoke Approval')}</Button>
                                                ) : (
                                                    <Button size="small" type="primary" onClick={() => this.set_verified(u.user_id, 1)}>{i18next.t('LexOne Approve')}</Button>
                                                ))}
                                                {(u.role === 'user' || u.role === 'tasker') && (
                                                    <Button
                                                        size="small"
                                                        loading={this.state.resetting_user_id === u.user_id}
                                                        onClick={() => this.reset_user_password(u)}
                                                    >Reset password</Button>
                                                )}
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
                    <label className="d-block mb-1 font-sm fM">{i18next.t('LexOne Despacho Plan Price')} ({pricing.currency_code})</label>
                    <Input value={pricing.despacho_plan_price} onChange={(e) => this.update_pricing_field('despacho_plan_price', e.target.value)} />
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
                <h6 className="fM mt-4 mb-3">Stripe — Price IDs</h6>
                {[
                    ['stripe_basic_monthly_price_id',    'Basic mensual (price_...)'],
                    ['stripe_basic_annual_price_id',     'Basic anual (price_...)'],
                    ['stripe_pro_monthly_price_id',      'Pro mensual (price_...)'],
                    ['stripe_pro_annual_price_id',       'Pro anual (price_...)'],
                    ['stripe_despacho_monthly_price_id', 'Despacho mensual (price_...)'],
                ].map(([field, label]) => (
                    <div key={field} className="mb-3">
                        <label className="d-block mb-1 font-sm fM">{label}</label>
                        <Input
                            value={pricing[field] || ''}
                            placeholder="price_..."
                            onChange={(e) => this.update_pricing_field(field, e.target.value)}
                        />
                    </div>
                ))}

                <h6 className="fM mt-4 mb-1">PayPal — Plan IDs</h6>
                <p className="font-sm lexone-text-muted mb-3">
                    {pricing.paypal_credentials_set ? i18next.t('LexOne PayPal Credentials Set') : i18next.t('LexOne PayPal Credentials Missing')}
                </p>
                {[
                    ['paypal_basic_monthly_plan_id',    'Basic mensual (P-...)'],
                    ['paypal_pro_monthly_plan_id',      'Pro mensual (P-...)'],
                    ['paypal_despacho_monthly_plan_id', 'Despacho mensual (P-...)'],
                    ['paypal_webhook_id',               'PayPal Webhook ID'],
                    ['paypal_client_id',                'PayPal Client ID'],
                ].map(([field, label]) => (
                    <div key={field} className="mb-3">
                        <label className="d-block mb-1 font-sm fM">{label}</label>
                        <Input
                            value={pricing[field] || ''}
                            placeholder={label}
                            onChange={(e) => this.update_pricing_field(field, e.target.value)}
                        />
                    </div>
                ))}
                <div className="mb-3">
                    <label className="d-block mb-1 font-sm fM">PayPal Client Secret</label>
                    <Input.Password
                        value={pricing.paypal_client_secret || ''}
                        placeholder={pricing.paypal_credentials_set ? '••••••••' : 'PayPal Client Secret'}
                        autoComplete="new-password"
                        onChange={(e) => this.update_pricing_field('paypal_client_secret', e.target.value)}
                    />
                </div>
                <div className="mb-4">
                    <label className="d-block mb-1 font-sm fM">PayPal modo</label>
                    <Select
                        value={pricing.paypal_mode || 'sandbox'}
                        style={{ width: '100%' }}
                        onChange={(v) => this.update_pricing_field('paypal_mode', v)}
                    >
                        <Option value="sandbox">Sandbox (pruebas)</Option>
                        <Option value="live">Live (producción)</Option>
                    </Select>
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

    render_reports_tab = () => {
        const { reports, reports_start, reports_end } = this.state;
        const planData = reports ? [
            { name: 'Trial', value: reports.by_plan.trial || 0 },
            { name: 'Basic', value: reports.by_plan.basic || 0 },
            { name: 'Pro', value: reports.by_plan.pro || 0 },
        ] : [];
        const signupData = (reports && reports.signups_by_date) || [];

        return (
            <div>
                {/* Date range filter */}
                <div className="my-card p-4 mb-4 d-flex align-items-center" style={{ gap: 16, flexWrap: 'wrap' }}>
                    <div>
                        <label className="d-block font-sm fM mb-1">Desde</label>
                        <Input
                            type="date"
                            value={reports_start}
                            onChange={e => this.setState({ reports_start: e.target.value })}
                            style={{ width: 160 }}
                        />
                    </div>
                    <div>
                        <label className="d-block font-sm fM mb-1">Hasta</label>
                        <Input
                            type="date"
                            value={reports_end}
                            onChange={e => this.setState({ reports_end: e.target.value })}
                            style={{ width: 160 }}
                        />
                    </div>
                    <div style={{ paddingTop: 22 }}>
                        <Button className="PrimaryBtn" onClick={this.load_reports}>Actualizar</Button>
                    </div>
                </div>

                {reports && (
                    <React.Fragment>
                        {/* Totals */}
                        <div className="d-flex mb-4" style={{ gap: 16, flexWrap: 'wrap' }}>
                            {[
                                { label: 'Abogados', value: reports.totals.lawyers, color: '#0A214D' },
                                { label: 'Clientes', value: reports.totals.users, color: '#C09B4B' },
                                { label: 'Despachos', value: reports.totals.despachos, color: '#22a045' },
                                { label: 'Trial', value: reports.by_plan.trial || 0, color: '#888' },
                                { label: 'Basic', value: reports.by_plan.basic || 0, color: '#1890ff' },
                                { label: 'Pro', value: reports.by_plan.pro || 0, color: '#C09B4B' },
                            ].map(item => (
                                <div key={item.label} className="my-card p-3 text-center" style={{ minWidth: 120, flex: '1 1 120px' }}>
                                    <div style={{ fontSize: '2rem', fontFamily: 'AvertaBold', color: item.color }}>{item.value}</div>
                                    <div className="font-sm lexone-text-muted">{item.label}</div>
                                </div>
                            ))}
                        </div>

                        {/* Signups over time */}
                        <div className="my-card p-4 mb-4">
                            <h6 className="fM mb-3">Registros por día</h6>
                            {signupData.length === 0 ? (
                                <p className="lexone-empty-state">Sin registros en el período seleccionado.</p>
                            ) : (
                                <ResponsiveContainer width="100%" height={220}>
                                    <LineChart data={signupData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f2f5" />
                                        <XAxis dataKey="_id" tick={{ fontSize: 11 }} />
                                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                                        <Tooltip />
                                        <Line type="monotone" dataKey="count" stroke="#0A214D" strokeWidth={2} dot={false} name="Registros" />
                                    </LineChart>
                                </ResponsiveContainer>
                            )}
                        </div>

                        {/* Plan distribution bar chart */}
                        <div className="my-card p-4 mb-4">
                            <h6 className="fM mb-3">Abogados por plan</h6>
                            <ResponsiveContainer width="100%" height={180}>
                                <BarChart data={planData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f2f5" />
                                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                                    <Tooltip />
                                    <Legend />
                                    <Bar dataKey="value" name="Abogados" fill="#0A214D" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </React.Fragment>
                )}
            </div>
        );
    };

    render_subscriptions_tab = () => {
        const {
            subscriptions, sub_status_filter, sub_plan_filter,
            sub_override_modal, sub_override_form,
        } = this.state;

        const STATUS_CLS = {
            trialing: 'lexone-status-active',
            active:   'lexone-status-success',
            past_due: 'lexone-status-pending',
            cancelled:'lexone-status-muted',
            expired:  'lexone-status-muted',
        };

        return (
            <div>
                <div className="d-flex mb-3" style={{ gap: 12, flexWrap: 'wrap' }}>
                    <Select placeholder="Filtrar por estado" allowClear style={{ width: 180 }}
                        value={sub_status_filter || undefined}
                        onChange={(v) => this.setState({ sub_status_filter: v || '' }, this.load_subscriptions)}>
                        {['trialing','active','past_due','cancelled','expired'].map(s => (
                            <Option key={s} value={s}>{s}</Option>
                        ))}
                    </Select>
                    <Select placeholder="Filtrar por plan" allowClear style={{ width: 160 }}
                        value={sub_plan_filter || undefined}
                        onChange={(v) => this.setState({ sub_plan_filter: v || '' }, this.load_subscriptions)}>
                        {['basic','pro','despacho'].map(p => <Option key={p} value={p}>{p}</Option>)}
                    </Select>
                    <Button onClick={this.load_subscriptions}>Actualizar</Button>
                </div>

                <div className="my-card p-0 overflow-hidden">
                    <div className="lexone-case-table-wrap">
                        <table className="lexone-case-table">
                            <thead>
                                <tr>
                                    <th>Abogado</th>
                                    <th>{i18next.t('LexOne Plan')}</th>
                                    <th>Estado</th>
                                    <th>Proveedor</th>
                                    <th>Período</th>
                                    <th>Vence</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {subscriptions.length === 0 && (
                                    <tr><td colSpan={7} className="text-center lexone-text-muted" style={{ padding: 24 }}>Sin suscripciones</td></tr>
                                )}
                                {subscriptions.map((sub) => (
                                    <tr key={sub.subscription_id}>
                                        <td>
                                            <div style={{ fontWeight: 600 }}>{sub.user_name || '—'}</div>
                                            <div className="font-sm lexone-text-muted">{sub.user_email || sub.subscriber_id}</div>
                                        </td>
                                        <td>{sub.plan}</td>
                                        <td>
                                            <span className={`lexone-status-badge ${STATUS_CLS[sub.status] || ''}`}>
                                                {sub.status}
                                            </span>
                                        </td>
                                        <td>{sub.provider}</td>
                                        <td>{sub.billing_period}</td>
                                        <td className="font-sm">
                                            {sub.current_period_end
                                                ? new Date(sub.current_period_end).toLocaleDateString()
                                                : '—'}
                                        </td>
                                        <td>
                                            <Button size="small" onClick={() => this.setState({
                                                sub_override_modal: sub.subscriber_id,
                                                sub_override_form: { plan: sub.plan, status: sub.status },
                                            })}>Editar</Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                <Modal
                    title="Editar suscripción"
                    open={!!sub_override_modal}
                    onOk={this.override_subscription}
                    onCancel={() => this.setState({ sub_override_modal: null })}
                    okText="Guardar"
                    cancelText="Cancelar"
                >
                    <div className="mb-3">
                        <label className="d-block mb-1 font-sm fM">Plan</label>
                        <Select style={{ width: '100%' }} value={sub_override_form.plan}
                            onChange={(v) => this.setState({ sub_override_form: { ...sub_override_form, plan: v } })}>
                            <Option value="basic">basic</Option>
                            <Option value="pro">pro</Option>
                            <Option value="despacho">despacho</Option>
                        </Select>
                    </div>
                    <div className="mb-3">
                        <label className="d-block mb-1 font-sm fM">Estado</label>
                        <Select style={{ width: '100%' }} value={sub_override_form.status}
                            onChange={(v) => this.setState({ sub_override_form: { ...sub_override_form, status: v } })}>
                            {['trialing','active','past_due','cancelled','expired'].map(s => (
                                <Option key={s} value={s}>{s}</Option>
                            ))}
                        </Select>
                    </div>
                </Modal>
            </div>
        );
    };

    render() {
        return (
            <React.Fragment>
                <MetaDecorator title="| Admin Dashboard" description="LexOne Admin Dashboard" />
                <div className="container pt-5 pb-5">
                    <div className="d-flex justify-content-between align-items-center mb-4">
                        <h4 className="title fM mb-0">{i18next.t('LexOne Admin Dashboard')}</h4>
                        <Button onClick={this.logout}>{i18next.t('Logout')}</Button>
                    </div>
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
                        <TabPane tab="Suscripciones" key="subscriptions">
                            {this.render_subscriptions_tab()}
                        </TabPane>
                        <TabPane tab="Reportes" key="reports">
                            {this.render_reports_tab()}
                        </TabPane>
                        <TabPane tab={i18next.t('LexOne Site Content Tab')} key="site-content">
                            <SiteContentTab />
                        </TabPane>
                        <TabPane tab={i18next.t('LexOne Config Tab')} key="config">
                            <AppConfigTab />
                        </TabPane>
                    </Tabs>
                </div>
                <Modal
                    title="Temporary password generated"
                    open={!!this.state.reset_password_result}
                    footer={null}
                    onCancel={() => this.setState({ reset_password_result: null })}
                >
                    {this.state.reset_password_result && (
                        <>
                            <p>Share this password securely with {this.state.reset_password_result.name}. It is shown only once and permits one web login. The user must choose a new password immediately after login.</p>
                            <Input.Password value={this.state.reset_password_result.password} readOnly />
                            <div className="d-flex justify-content-end mt-3" style={{ gap: 8 }}>
                                <Button onClick={this.copy_temporary_password}>Copy password</Button>
                                <Button type="primary" onClick={() => this.setState({ reset_password_result: null })}>Done</Button>
                            </div>
                        </>
                    )}
                </Modal>
            </React.Fragment>
        );
    }
}

export default AdminDashboard;
