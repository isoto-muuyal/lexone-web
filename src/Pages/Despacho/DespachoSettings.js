import React, { Component } from 'react';
import { Button } from 'antd';
import axios from 'axios';
import Swal from 'sweetalert2';
import MetaDecorator from '../../components/MetaDecorator';

const Toast = Swal.mixin({
    toast: true, position: 'top-end', showConfirmButton: false, timer: 3000, timerProgressBar: true,
});

function safeParseUser() {
    try {
        const raw = localStorage.getItem('user');
        if (!raw) return null;
        const p = JSON.parse(raw);
        return p && p.type ? p : null;
    } catch { return null; }
}

class DespachoSettings extends Component {
    constructor(props) {
        super(props);
        const u = safeParseUser() || {};
        this.state = {
            name: u.name || '',
            contact_name: '',
            office_address: '',
            current_password: '',
            new_password: '',
            confirm_password: '',
            profile_saving: false,
            pw_saving: false,
        };
    }

    auth_config() {
        return {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                Authorization: localStorage.getItem('access_token'),
            },
        };
    }

    save_profile = (e) => {
        e.preventDefault();
        const { name, contact_name, office_address } = this.state;
        const params = new URLSearchParams();
        if (name.trim()) params.append('name', name.trim());
        if (contact_name.trim()) params.append('contact_name', contact_name.trim());
        if (office_address.trim()) params.append('office_address', office_address.trim());

        this.setState({ profile_saving: true });
        axios.put(`${process.env.REACT_APP_BASE_URL}/web/api/v1/despacho/profile`, params, this.auth_config())
            .then((res) => {
                this.setState({ profile_saving: false });
                if (res.data.status_code === 200) {
                    Toast.fire({ icon: 'success', title: 'Perfil actualizado correctamente.' });
                    // Update cached user name
                    try {
                        const u = JSON.parse(localStorage.getItem('user') || '{}');
                        if (res.data.name) u.name = res.data.name;
                        localStorage.setItem('user', JSON.stringify(u));
                    } catch {}
                } else {
                    Toast.fire({ icon: 'error', title: res.data.message || 'Error al guardar.' });
                }
            })
            .catch(() => {
                this.setState({ profile_saving: false });
                Toast.fire({ icon: 'error', title: 'Error de conexión.' });
            });
    };

    save_password = (e) => {
        e.preventDefault();
        const { current_password, new_password, confirm_password } = this.state;
        if (!current_password || !new_password) {
            Toast.fire({ icon: 'warning', title: 'Completa todos los campos de contraseña.' });
            return;
        }
        if (new_password !== confirm_password) {
            Toast.fire({ icon: 'warning', title: 'Las contraseñas no coinciden.' });
            return;
        }
        if (new_password.length < 6) {
            Toast.fire({ icon: 'warning', title: 'La nueva contraseña debe tener al menos 6 caracteres.' });
            return;
        }
        const params = new URLSearchParams();
        params.append('current_password', current_password);
        params.append('new_password', new_password);

        this.setState({ pw_saving: true });
        axios.put(`${process.env.REACT_APP_BASE_URL}/web/api/v1/despacho/profile`, params, this.auth_config())
            .then((res) => {
                this.setState({ pw_saving: false });
                if (res.data.status_code === 200) {
                    Toast.fire({ icon: 'success', title: 'Contraseña actualizada.' });
                    this.setState({ current_password: '', new_password: '', confirm_password: '' });
                } else {
                    Toast.fire({ icon: 'error', title: res.data.message || 'Error al cambiar contraseña.' });
                }
            })
            .catch(() => {
                this.setState({ pw_saving: false });
                Toast.fire({ icon: 'error', title: 'Error de conexión.' });
            });
    };

    field(label, value, key, type = 'text', placeholder = '') {
        return (
            <div className="mb-3">
                <label className="d-block mb-1 font-sm fM">{label}</label>
                <input
                    type={type}
                    className="form-control font-sm"
                    value={value}
                    placeholder={placeholder}
                    onChange={e => this.setState({ [key]: e.target.value })}
                />
            </div>
        );
    }

    render() {
        const { name, contact_name, office_address, current_password, new_password, confirm_password, profile_saving, pw_saving } = this.state;
        return (
            <React.Fragment>
                <MetaDecorator title="| Configuración del Despacho" description="Ajustes del despacho" />
                <div className="container pt-5 pb-5" style={{ maxWidth: 640 }}>
                    <h4 className="fM mb-4">Configuración del Despacho</h4>

                    {/* Profile section */}
                    <div className="my-card p-4 mb-4">
                        <h6 className="fM mb-3">Información del despacho</h6>
                        <form onSubmit={this.save_profile}>
                            {this.field('Nombre del despacho', name, 'name', 'text', 'Nombre del despacho')}
                            {this.field('Nombre de contacto', contact_name, 'contact_name', 'text', 'Nombre del representante')}
                            {this.field('Dirección del despacho', office_address, 'office_address', 'text', 'Calle, ciudad, estado...')}
                            <div className="d-flex justify-content-end">
                                <Button htmlType="submit" className="PrimaryBtn" loading={profile_saving}>
                                    Guardar cambios
                                </Button>
                            </div>
                        </form>
                    </div>

                    {/* Password section */}
                    <div className="my-card p-4">
                        <h6 className="fM mb-3">Cambiar contraseña</h6>
                        <form onSubmit={this.save_password}>
                            {this.field('Contraseña actual', current_password, 'current_password', 'password')}
                            {this.field('Nueva contraseña', new_password, 'new_password', 'password')}
                            {this.field('Confirmar nueva contraseña', confirm_password, 'confirm_password', 'password')}
                            <div className="d-flex justify-content-end">
                                <Button htmlType="submit" className="PrimaryBtn" loading={pw_saving}>
                                    Cambiar contraseña
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            </React.Fragment>
        );
    }
}

export default DespachoSettings;
