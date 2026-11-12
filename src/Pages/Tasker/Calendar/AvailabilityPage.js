import React, { Component } from 'react';
import { Link } from 'react-router-dom';
import { Button, Switch } from 'antd';
import axios from 'axios';
import MetaDecorator from '../../../components/MetaDecorator';

const DAYS = [
    { label: 'Lunes',     value: 1 },
    { label: 'Martes',    value: 2 },
    { label: 'Miércoles', value: 3 },
    { label: 'Jueves',    value: 4 },
    { label: 'Viernes',   value: 5 },
];

function build_day_map(windows) {
    const map = {};
    DAYS.forEach(d => { map[d.value] = { enabled: false, blocks: [{ start_time: '09:00', end_time: '18:00' }] }; });
    windows.forEach(w => {
        if (!map[w.day_of_week]) return;
        if (!map[w.day_of_week].enabled) {
            map[w.day_of_week].enabled = true;
            map[w.day_of_week].blocks = [];
        }
        map[w.day_of_week].blocks.push({ start_time: w.start_time, end_time: w.end_time });
    });
    return map;
}

function flatten_day_map(day_map) {
    const result = [];
    DAYS.forEach(d => {
        const day = day_map[d.value];
        if (day && day.enabled) {
            day.blocks.forEach(b => {
                if (b.start_time && b.end_time) {
                    result.push({ day_of_week: d.value, start_time: b.start_time, end_time: b.end_time });
                }
            });
        }
    });
    return result;
}

class AvailabilityPage extends Component {
    constructor(props) {
        super(props);
        this.state = {
            day_map: build_day_map([]),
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
            if (res.data.status_code === 200) {
                const windows = (res.data.availability && res.data.availability.weekly_windows) || [];
                this.setState({ day_map: build_day_map(windows) });
            }
        }).catch(() => {});
    }

    toggle_day = (day_value, enabled) => {
        this.setState(s => ({
            day_map: { ...s.day_map, [day_value]: { ...s.day_map[day_value], enabled } },
            save_msg: '',
        }));
    }

    update_block = (day_value, block_index, field, value) => {
        this.setState(s => {
            const day = s.day_map[day_value];
            const blocks = day.blocks.map((b, i) => i === block_index ? { ...b, [field]: value } : b);
            return { day_map: { ...s.day_map, [day_value]: { ...day, blocks } }, save_msg: '' };
        });
    }

    add_block = (day_value) => {
        this.setState(s => {
            const day = s.day_map[day_value];
            const last = day.blocks[day.blocks.length - 1];
            const blocks = [...day.blocks, { start_time: last ? last.end_time : '09:00', end_time: '18:00' }];
            return { day_map: { ...s.day_map, [day_value]: { ...day, blocks } } };
        });
    }

    remove_block = (day_value, block_index) => {
        this.setState(s => {
            const day = s.day_map[day_value];
            const blocks = day.blocks.filter((_, i) => i !== block_index);
            if (blocks.length === 0) blocks.push({ start_time: '09:00', end_time: '18:00' });
            return { day_map: { ...s.day_map, [day_value]: { ...day, blocks } } };
        });
    }

    save = () => {
        const tasker_id = this.get_tasker_id();
        if (!tasker_id) return;
        const config = {
            headers: { 'Content-Type': 'application/json', Authorization: localStorage.getItem('access_token') },
        };
        this.setState({ saving: true, save_msg: '', save_ok: false });
        axios.put(
            `${process.env.REACT_APP_BASE_URL}/web/api/v1/tasker/${tasker_id}/availability`,
            { weekly_windows: flatten_day_map(this.state.day_map) },
            config
        ).then(res => {
            const ok = res.data.status_code === 200;
            this.setState({
                saving: false,
                save_msg: ok ? 'Disponibilidad guardada correctamente.' : (res.data.message || 'Error al guardar.'),
                save_ok: ok,
            });
        }).catch(() => this.setState({ saving: false, save_msg: 'Error al guardar.', save_ok: false }));
    }

    render() {
        const { day_map, saving, save_msg, save_ok } = this.state;

        return (
            <React.Fragment>
                <MetaDecorator title="| Disponibilidad" description="Editar disponibilidad" />
                <div className="container pt-5 pb-5" style={{ maxWidth: 680 }}>
                    <div className="d-flex justify-content-between align-items-center mb-2">
                        <h4 className="title fM mb-0">Editar Disponibilidad</h4>
                        <Link to="/tasker/calendar" className="defaultColor font-sm">← Calendario</Link>
                    </div>
                    <p className="font-sm lexone-text-muted mb-4">
                        Define los bloques de tiempo en que estás disponible cada día. Puedes agregar más de un bloque por día.
                    </p>

                    <div className="my-card p-4 mb-4">
                        {DAYS.map(day => {
                            const d = day_map[day.value];
                            return (
                                <div key={day.value} className="mb-4 pb-4" style={{ borderBottom: '1px solid #f0f2f5' }}>
                                    <div className="d-flex align-items-center mb-3">
                                        <Switch
                                            checked={d.enabled}
                                            onChange={v => this.toggle_day(day.value, v)}
                                        />
                                        <span className="ml-2 fM" style={{ minWidth: 100 }}>{day.label}</span>
                                        {!d.enabled && (
                                            <span className="font-sm lexone-text-muted">No disponible</span>
                                        )}
                                    </div>

                                    {d.enabled && (
                                        <div style={{ paddingLeft: 52 }}>
                                            {d.blocks.map((block, bi) => (
                                                <div key={bi} className="d-flex align-items-center mb-2" style={{ gap: 8 }}>
                                                    <input
                                                        type="time"
                                                        className="form-control font-sm"
                                                        style={{ width: 120 }}
                                                        value={block.start_time}
                                                        onChange={e => this.update_block(day.value, bi, 'start_time', e.target.value)}
                                                    />
                                                    <span className="font-sm lexone-text-muted">–</span>
                                                    <input
                                                        type="time"
                                                        className="form-control font-sm"
                                                        style={{ width: 120 }}
                                                        value={block.end_time}
                                                        onChange={e => this.update_block(day.value, bi, 'end_time', e.target.value)}
                                                    />
                                                    {d.blocks.length > 1 && (
                                                        <button
                                                            className="lexone-cal-nav-btn"
                                                            style={{ fontSize: '1rem', padding: '2px 10px', color: '#e00020', borderColor: '#ffd6d6' }}
                                                            onClick={() => this.remove_block(day.value, bi)}
                                                            title="Eliminar bloque"
                                                        >
                                                            ×
                                                        </button>
                                                    )}
                                                </div>
                                            ))}
                                            <button
                                                className="lexone-cal-nav-btn font-sm"
                                                style={{ fontSize: '0.8rem', padding: '3px 12px', marginTop: 4 }}
                                                onClick={() => this.add_block(day.value)}
                                            >
                                                + Agregar bloque
                                            </button>
                                        </div>
                                    )}
                                </div>
                            );
                        })}

                        <div className="d-flex align-items-center justify-content-between mt-2">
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
