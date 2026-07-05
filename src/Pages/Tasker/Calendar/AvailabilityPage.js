import React, { Component } from 'react';
import { Link } from 'react-router-dom';
import { Button, Switch } from 'antd';
import axios from 'axios';
import MetaDecorator from '../../../components/MetaDecorator';

const DAYS = [
    { label: 'Lunes', value: 1 },
    { label: 'Martes', value: 2 },
    { label: 'Miércoles', value: 3 },
    { label: 'Jueves', value: 4 },
    { label: 'Viernes', value: 5 },
];

const DEFAULT_WINDOW = { start_time: '09:00', end_time: '18:00', enabled: false };

class AvailabilityPage extends Component {
    constructor(props) {
        super(props);
        this.state = {
            windows: DAYS.map(d => ({ day_of_week: d.value, ...DEFAULT_WINDOW })),
            saving: false,
            save_msg: '',
            save_ok: false,
        };
    }

    componentDidMount() {
        this.load_availability();
    }

    get_tasker_id() {
        const user = JSON.parse(localStorage.getItem('user') || 'null');
        return user ? user.user_id : null;
    }

    auth_config() {
        return { headers: { Authorization: localStorage.getItem('access_token') } };
    }

    load_availability = () => {
        const tasker_id = this.get_tasker_id();
        if (!tasker_id) return;
        axios.get(
            `${process.env.REACT_APP_BASE_URL}/web/api/v1/tasker/${tasker_id}/availability`,
            this.auth_config()
        ).then(res => {
            if (res.data.status_code === 200 && res.data.availability) {
                const saved = res.data.availability.weekly_windows || [];
                const windows = DAYS.map(d => {
                    const found = saved.find(w => w.day_of_week === d.value);
                    return {
                        day_of_week: d.value,
                        start_time: found ? found.start_time : DEFAULT_WINDOW.start_time,
                        end_time: found ? found.end_time : DEFAULT_WINDOW.end_time,
                        enabled: found ? found.enabled !== false : false,
                    };
                });
                this.setState({ windows });
            }
        }).catch(() => {});
    }

    update_window = (day_of_week, field, value) => {
        this.setState(s => ({
            windows: s.windows.map(w =>
                w.day_of_week === day_of_week ? { ...w, [field]: value } : w
            ),
            save_msg: '',
            save_ok: false,
        }));
    }

    save = () => {
        const tasker_id = this.get_tasker_id();
        if (!tasker_id) return;
        const config = {
            headers: {
                'Content-Type': 'application/json',
                Authorization: localStorage.getItem('access_token'),
            },
        };
        this.setState({ saving: true, save_msg: '', save_ok: false });
        axios.put(
            `${process.env.REACT_APP_BASE_URL}/web/api/v1/tasker/${tasker_id}/availability`,
            { weekly_windows: this.state.windows },
            config
        ).then(res => {
            const ok = res.data.status_code === 200;
            this.setState({ saving: false, save_msg: ok ? 'Disponibilidad guardada correctamente.' : (res.data.message || 'Error al guardar.'), save_ok: ok });
        }).catch(() => this.setState({ saving: false, save_msg: 'Error al guardar.', save_ok: false }));
    }

    render() {
        const { windows, saving, save_msg, save_ok } = this.state;

        return (
            <React.Fragment>
                <MetaDecorator title="| Disponibilidad" description="Editar disponibilidad" />
                <div className="container pt-5 pb-5" style={{ maxWidth: 640 }}>
                    <div className="d-flex justify-content-between align-items-center mb-2">
                        <h4 className="title fM mb-0">Editar Disponibilidad</h4>
                        <Link to="/tasker/calendar" className="defaultColor font-sm">← Calendario</Link>
                    </div>
                    <p className="font-sm lexone-text-muted mb-4">
                        Selecciona los días y horarios en los que estás disponible para citas (Lunes a Viernes).
                    </p>

                    <div className="my-card p-4 mb-4">
                        {DAYS.map(day => {
                            const w = windows.find(x => x.day_of_week === day.value) || { ...DEFAULT_WINDOW };
                            return (
                                <div key={day.value} className="lexone-avail-row">
                                    <div className="lexone-avail-day">
                                        <Switch
                                            checked={w.enabled}
                                            onChange={v => this.update_window(day.value, 'enabled', v)}
                                        />
                                        <span className="ml-2 fM font-sm">{day.label}</span>
                                    </div>
                                    {w.enabled ? (
                                        <div className="lexone-avail-times">
                                            <input
                                                type="time"
                                                className="form-control font-sm"
                                                value={w.start_time}
                                                onChange={e => this.update_window(day.value, 'start_time', e.target.value)}
                                            />
                                            <span className="font-sm lexone-text-muted px-2">a</span>
                                            <input
                                                type="time"
                                                className="form-control font-sm"
                                                value={w.end_time}
                                                onChange={e => this.update_window(day.value, 'end_time', e.target.value)}
                                            />
                                        </div>
                                    ) : (
                                        <span className="font-sm lexone-text-muted">No disponible</span>
                                    )}
                                </div>
                            );
                        })}

                        <hr style={{ borderColor: '#eef0f3', marginTop: 8 }} />

                        <div className="d-flex align-items-center justify-content-between mt-3">
                            {save_msg && (
                                <p className="font-sm mb-0" style={{ color: save_ok ? '#22a045' : '#e00020' }}>
                                    {save_msg}
                                </p>
                            )}
                            <Button className="PrimaryBtn ml-auto" loading={saving} onClick={this.save}>
                                Guardar disponibilidad
                            </Button>
                        </div>
                    </div>

                    <div className="my-card p-4">
                        <h6 className="fM mb-1">Google Calendar</h6>
                        <p className="font-sm lexone-text-muted mb-3">
                            Conecta tu Google Calendar para sincronizar tus citas automáticamente y evitar conflictos de agenda.
                        </p>
                        <Button disabled>Conectar Google Calendar (próximamente)</Button>
                    </div>
                </div>
            </React.Fragment>
        );
    }
}

export default AvailabilityPage;
