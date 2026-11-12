import React, { Component } from 'react';
import { Button } from 'antd';
import axios from 'axios';
import Loader from 'react-loader-spinner';
import MetaDecorator from '../../components/MetaDecorator';

const DAY_NAMES = { 1: 'Lunes', 2: 'Martes', 3: 'Miércoles', 4: 'Jueves', 5: 'Viernes', 6: 'Sábado', 7: 'Domingo' };

function group_windows(weekly_windows) {
    const map = {};
    (weekly_windows || []).forEach(w => {
        if (!map[w.day_of_week]) map[w.day_of_week] = [];
        map[w.day_of_week].push(`${w.start_time} – ${w.end_time}`);
    });
    return map;
}

function fmt_time(t) {
    if (!t) return t;
    const [h, m] = t.split(':');
    const hour = parseInt(h);
    const ampm = hour >= 12 ? 'pm' : 'am';
    const h12 = hour % 12 || 12;
    return `${h12}:${m} ${ampm}`;
}

class LawyerPublicProfile extends Component {
    constructor(props) {
        super(props);
        this.state = {
            profile: null,
            is_loading: true,
            not_found: false,
            copied: false,
        };
    }

    componentDidMount() {
        this.load_profile();
    }

    load_profile = () => {
        const { tasker_id } = this.props.match.params;
        axios.get(`${process.env.REACT_APP_BASE_URL}/web/api/v1/lawyers/${tasker_id}/profile`)
            .then(res => {
                if (res.data.status_code === 200) {
                    this.setState({ profile: res.data, is_loading: false });
                } else {
                    this.setState({ not_found: true, is_loading: false });
                }
            })
            .catch(() => this.setState({ not_found: true, is_loading: false }));
    }

    copy_link = () => {
        navigator.clipboard.writeText(window.location.href).then(() => {
            this.setState({ copied: true });
            setTimeout(() => this.setState({ copied: false }), 2000);
        });
    }

    send_message = () => {
        const user_info = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
        if (!user_info || user_info.type !== 'user') {
            this.props.history.push('/user/user-signup');
        } else {
            this.props.history.push('/chat');
        }
    }

    img_err = (e) => {
        e.target.src = require('../../assets/images/default_user_image_rectangle.png');
    }

    render() {
        const { profile, is_loading, not_found, copied } = this.state;

        if (is_loading) {
            return (
                <div className="loadercls">
                    <Loader type="ThreeDots" color="#C09B4B" height={100} width={100} />
                </div>
            );
        }

        if (not_found || !profile) {
            return (
                <div className="container pt-5 pb-5 text-center">
                    <h4 className="title fM mb-3">Perfil no encontrado</h4>
                    <p className="lexone-text-muted">Este abogado no existe o no está disponible.</p>
                </div>
            );
        }

        const stars = Math.round(profile.rating || 0);

        return (
            <React.Fragment>
                <MetaDecorator
                    title={`| ${profile.name}`}
                    description={profile.about || `Perfil público de ${profile.name} en LexOne`}
                />
                <div className="container pt-5 pb-5" style={{ maxWidth: 720 }}>

                    {/* Header card */}
                    <div className="my-card p-4 mb-4">
                        <div className="d-flex align-items-center mb-4" style={{ gap: 20, flexWrap: 'wrap' }}>
                            {profile.user_image ? (
                                <img
                                    src={profile.user_image}
                                    alt={profile.name}
                                    onError={this.img_err}
                                    style={{ width: 90, height: 90, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                                />
                            ) : (
                                <div style={{
                                    width: 90, height: 90, borderRadius: '50%', background: '#0A214D',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    fontSize: '2rem', color: '#fff', fontFamily: 'AvertaBold', flexShrink: 0,
                                }}>
                                    {profile.name.charAt(0).toUpperCase()}
                                </div>
                            )}

                            <div className="flex-fill">
                                <div className="d-flex align-items-center flex-wrap" style={{ gap: 10 }}>
                                    <h4 className="title fB mb-0">{profile.name}</h4>
                                    {profile.profile_verified === 'true' && (
                                        <span className="lexone-status-badge lexone-status-success" style={{ fontSize: '0.7rem' }}>
                                            Verificado
                                        </span>
                                    )}
                                    {profile.plan === 'pro' && (
                                        <span className="lexone-status-badge lexone-status-active" style={{ fontSize: '0.7rem' }}>
                                            Pro
                                        </span>
                                    )}
                                </div>
                                {profile.location && (
                                    <p className="lexone-text-muted font-sm mb-1 mt-1"><span role="img" aria-label="ubicación">📍</span> {profile.location}</p>
                                )}
                                {stars > 0 && (
                                    <div style={{ color: '#C09B4B', letterSpacing: 2 }}>
                                        {'★'.repeat(stars)}{'☆'.repeat(5 - stars)}
                                        <span className="font-sm lexone-text-muted ml-2">{profile.rating.toFixed(1)}</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {profile.about && (
                            <div className="mb-4">
                                <h6 className="fM mb-2">Acerca de</h6>
                                <p className="font-sm" style={{ lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{profile.about}</p>
                            </div>
                        )}

                        <div className="d-flex" style={{ gap: 12, flexWrap: 'wrap' }}>
                            <Button className="PrimaryBtn" onClick={this.send_message}>
                                Enviar mensaje
                            </Button>
                            <Button onClick={this.copy_link}>
                                {copied ? '¡Enlace copiado!' : 'Copiar enlace'}
                            </Button>
                        </div>
                    </div>

                    {/* Availability */}
                    {(() => {
                        const avail_map = group_windows(profile.weekly_windows);
                        const days_with_avail = Object.keys(avail_map).map(Number).sort();
                        if (days_with_avail.length === 0) return null;
                        return (
                            <div className="my-card p-4 mb-4">
                                <h6 className="fM mb-3">Disponibilidad</h6>
                                <table className="w-100 font-sm">
                                    <tbody>
                                        {[1, 2, 3, 4, 5].map(day => (
                                            <tr key={day}>
                                                <td className="pb-2 lexone-text-muted" style={{ width: 110, verticalAlign: 'top' }}>
                                                    {DAY_NAMES[day]}
                                                </td>
                                                <td className="pb-2">
                                                    {avail_map[day] ? (
                                                        avail_map[day].map((block, i) => {
                                                            const [s, e] = block.split(' – ');
                                                            return (
                                                                <span key={i} className="d-inline-block mr-2 mb-1" style={{
                                                                    background: '#f0f4ff', borderRadius: 4,
                                                                    padding: '2px 8px', color: '#0A214D', fontFamily: 'AvertaSemiBold',
                                                                }}>
                                                                    {fmt_time(s)} – {fmt_time(e)}
                                                                </span>
                                                            );
                                                        })
                                                    ) : (
                                                        <span className="lexone-text-muted">No disponible</span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        );
                    })()}

                    <p className="font-sm lexone-text-muted text-center">
                        ¿No tienes cuenta? <a href="/user/user-signup" className="defaultColor">Crea una cuenta gratis</a> para enviar mensajes a este abogado.
                    </p>
                </div>
            </React.Fragment>
        );
    }
}

export default LawyerPublicProfile;
