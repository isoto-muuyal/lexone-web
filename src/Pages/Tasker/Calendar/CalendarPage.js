import React, { Component } from 'react';
import { Link } from 'react-router-dom';
import { Button, Modal, Select, Input } from 'antd';
import axios from 'axios';
import moment from 'moment';
import MetaDecorator from '../../../components/MetaDecorator';
import { isMockToken, MOCK_APPOINTMENTS } from '../../../utils/mockAuth';

const { Option } = Select;
const DAY_NAMES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MONTH_NAMES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

class CalendarPage extends Component {
    constructor(props) {
        super(props);
        const today = moment();
        this.state = {
            appointments: [],
            is_mock: false,
            view_year: today.year(),
            view_month: today.month() + 1,
            selected_date: today.format('YYYY-MM-DD'),
            selected: null,
            modal_open: false,
            edit_mode: false,
            edit_form: {},
        };
    }

    componentDidMount() {
        this.load_appointments();
    }

    load_appointments = () => {
        const token = localStorage.getItem('access_token');
        if (isMockToken(token)) {
            this.setState({ appointments: MOCK_APPOINTMENTS, is_mock: true });
            return;
        }
        const user_info = JSON.parse(localStorage.getItem('user') || 'null');
        if (!user_info) return;
        axios.get(
            `${process.env.REACT_APP_BASE_URL}/web/api/v1/tasker/appointments/${user_info.user_id}`,
            { headers: { Authorization: token } }
        ).then(res => {
            if (res.data.status_code === 200) {
                this.setState({ appointments: res.data.appointments || [] });
            }
        }).catch(() => {});
    }

    prev_month = () => {
        const { view_year, view_month } = this.state;
        if (view_month === 1) this.setState({ view_year: view_year - 1, view_month: 12 });
        else this.setState({ view_month: view_month - 1 });
    }

    next_month = () => {
        const { view_year, view_month } = this.state;
        if (view_month === 12) this.setState({ view_year: view_year + 1, view_month: 1 });
        else this.setState({ view_month: view_month + 1 });
    }

    build_grid() {
        const { view_year, view_month } = this.state;
        const first = moment([view_year, view_month - 1, 1]);
        const start = first.clone().startOf('week');
        const grid = [];
        let cur = start.clone();
        for (let week = 0; week < 6; week++) {
            const row = [];
            for (let d = 0; d < 7; d++) {
                row.push(cur.clone());
                cur.add(1, 'day');
            }
            grid.push(row);
            if (week >= 4 && cur.month() !== view_month - 1) break;
        }
        return grid;
    }

    open_detail = (appt) => {
        this.setState({ selected: appt, modal_open: true, edit_mode: false, edit_form: { ...appt } });
    }

    close_detail = () => {
        this.setState({ modal_open: false, selected: null, edit_mode: false });
    }

    save_edit = () => {
        const { is_mock, edit_form, appointments } = this.state;
        if (is_mock) {
            const updated = appointments.map(a =>
                a.appointment_id === edit_form.appointment_id ? { ...edit_form } : a
            );
            this.setState({ appointments: updated, selected: edit_form, edit_mode: false });
            return;
        }
        const token = localStorage.getItem('access_token');
        const config = {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: token },
        };
        const params = new URLSearchParams();
        params.append('title', edit_form.title || '');
        params.append('date', edit_form.date || '');
        params.append('time', edit_form.time || '');
        params.append('type', edit_form.type || 'online');
        if (edit_form.link) params.append('link', edit_form.link);
        if (edit_form.location) params.append('location', edit_form.location);
        if (edit_form.notes) params.append('notes', edit_form.notes);

        axios.put(
            `${process.env.REACT_APP_BASE_URL}/web/api/v1/tasker/appointments/${edit_form.appointment_id}`,
            params, config
        ).then(res => {
            if (res.data.status_code === 200) {
                const appt = res.data.appointment || edit_form;
                const updated = appointments.map(a =>
                    a.appointment_id === edit_form.appointment_id ? appt : a
                );
                this.setState({ appointments: updated, selected: appt, edit_mode: false });
            }
        }).catch(() => {});
    }

    format_date(dateStr) {
        if (!dateStr) return '';
        const [y, m, d] = dateStr.split('-');
        const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
        return `${parseInt(d)} ${months[parseInt(m) - 1]} ${y}`;
    }

    render() {
        const { appointments, view_year, view_month, selected_date, selected, modal_open, edit_mode, edit_form } = this.state;
        const today = moment().format('YYYY-MM-DD');
        const apptDates = new Set(appointments.map(a => a.date));
        const grid = this.build_grid();
        const day_appts = appointments
            .filter(a => a.date === selected_date)
            .sort((a, b) => (a.time || '').localeCompare(b.time || ''));

        return (
            <React.Fragment>
                <MetaDecorator title="| Calendario" description="Mi calendario de citas" />
                <div className="container pt-5 pb-5">
                    <div className="d-flex justify-content-between align-items-center mb-4" style={{ flexWrap: 'wrap', gap: 12 }}>
                        <div>
                            <h4 className="title fM mb-1">Mi Calendario</h4>
                            <Link to="/tasker" className="defaultColor font-sm">← Dashboard</Link>
                        </div>
                        <Link to="/tasker/availability">
                            <Button className="PrimaryBtn">Editar Disponibilidad</Button>
                        </Link>
                    </div>

                    {/* Month grid */}
                    <div className="my-card p-4 mb-4">
                        <div className="d-flex justify-content-between align-items-center mb-3">
                            <button className="lexone-cal-nav-btn" onClick={this.prev_month}>‹</button>
                            <h5 className="fM mb-0">{MONTH_NAMES[view_month - 1]} {view_year}</h5>
                            <button className="lexone-cal-nav-btn" onClick={this.next_month}>›</button>
                        </div>

                        <div className="lexone-cal-grid">
                            {DAY_NAMES.map(d => (
                                <div key={d} className="lexone-cal-weekday">{d}</div>
                            ))}
                            {grid.map((row, ri) =>
                                row.map((day, di) => {
                                    const dateStr = day.format('YYYY-MM-DD');
                                    const isThisMonth = day.month() + 1 === view_month;
                                    const isToday = dateStr === today;
                                    const isSelected = dateStr === selected_date;
                                    const hasAppt = apptDates.has(dateStr);
                                    return (
                                        <div
                                            key={`${ri}-${di}`}
                                            className={[
                                                'lexone-cal-day',
                                                !isThisMonth ? 'other-month' : '',
                                                isToday ? 'today' : '',
                                                isSelected ? 'selected' : '',
                                            ].filter(Boolean).join(' ')}
                                            onClick={() => this.setState({ selected_date: dateStr })}
                                        >
                                            <span className="lexone-cal-day-num">{day.date()}</span>
                                            {hasAppt && <span className="lexone-cal-dot" />}
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>

                    {/* Selected day appointments */}
                    <div>
                        <h6 className="fM mb-3">{this.format_date(selected_date)}</h6>
                        {day_appts.length === 0 ? (
                            <p className="lexone-empty-state">Sin citas para este día.</p>
                        ) : (
                            <div className="d-flex flex-column" style={{ gap: 10 }}>
                                {day_appts.map(appt => (
                                    <button
                                        key={appt.appointment_id}
                                        className="lexone-appt-card"
                                        onClick={() => this.open_detail(appt)}
                                    >
                                        <div className="lexone-appt-time">{appt.time}</div>
                                        <div className="lexone-appt-body">
                                            <strong>{appt.title}</strong>
                                            <span className="lexone-appt-client">{appt.client_name}</span>
                                            {appt.reference_id && (
                                                <span className="lexone-appt-caseid">{appt.reference_id}</span>
                                            )}
                                        </div>
                                        <span className={`lexone-appt-type-badge ${appt.type === 'online' ? 'online' : 'in-person'}`}>
                                            {appt.type === 'online' ? '🎥 En línea' : '📍 Presencial'}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Detail / Edit modal */}
                <Modal
                    title={selected ? selected.title : ''}
                    visible={modal_open}
                    onCancel={this.close_detail}
                    footer={
                        edit_mode ? (
                            <div className="d-flex justify-content-end" style={{ gap: 8 }}>
                                <Button onClick={() => this.setState({ edit_mode: false })}>Cancelar</Button>
                                <Button className="PrimaryBtn" onClick={this.save_edit}>Guardar</Button>
                            </div>
                        ) : (
                            <Button className="PrimaryBtn" onClick={() => this.setState({ edit_mode: true })}>
                                Editar
                            </Button>
                        )
                    }
                    centered
                    width={520}
                >
                    {selected && !edit_mode && (
                        <div>
                            <table className="w-100 font-sm mb-3">
                                <tbody>
                                    <tr>
                                        <td className="pr-3 pb-2 lexone-text-muted" style={{ whiteSpace: 'nowrap', width: 110 }}>Fecha:</td>
                                        <td className="pb-2 fM">{this.format_date(selected.date)} — {selected.time}</td>
                                    </tr>
                                    <tr>
                                        <td className="pr-3 pb-2 lexone-text-muted">Modalidad:</td>
                                        <td className="pb-2">{selected.type === 'online' ? '🎥 En línea' : '📍 Presencial'}</td>
                                    </tr>
                                    <tr>
                                        <td className="pr-3 pb-2 lexone-text-muted">Cliente:</td>
                                        <td className="pb-2">
                                            {selected.client_id ? (
                                                <Link to={`/tasker/clients/${selected.client_id}`} onClick={this.close_detail} className="defaultColor">
                                                    {selected.client_name}
                                                </Link>
                                            ) : (
                                                <span>{selected.client_name} {!selected.client_id && <em className="lexone-text-muted">(nuevo cliente)</em>}</span>
                                            )}
                                        </td>
                                    </tr>
                                    <tr>
                                        <td className="pr-3 pb-2 lexone-text-muted">Caso:</td>
                                        <td className="pb-2">
                                            {selected.case_id ? (
                                                <Link to={`/tasker/cases/${selected.case_id}`} onClick={this.close_detail} className="defaultColor">
                                                    {selected.reference_id}
                                                </Link>
                                            ) : (
                                                <em className="lexone-text-muted">Sin caso asignado</em>
                                            )}
                                        </td>
                                    </tr>
                                    {selected.type === 'online' && selected.link && (
                                        <tr>
                                            <td className="pr-3 pb-2 lexone-text-muted">Enlace:</td>
                                            <td className="pb-2">
                                                <a href={selected.link} target="_blank" rel="noopener noreferrer" className="defaultColor">
                                                    Unirse a la reunión →
                                                </a>
                                            </td>
                                        </tr>
                                    )}
                                    {selected.type === 'in-person' && selected.location && (
                                        <tr>
                                            <td className="pr-3 pb-2 lexone-text-muted">Lugar:</td>
                                            <td className="pb-2">{selected.location}</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                            {selected.notes && (
                                <div className="lexone-appt-notes">
                                    <strong className="font-sm fM d-block mb-1">Notas</strong>
                                    <p className="mb-0 font-sm">{selected.notes}</p>
                                </div>
                            )}
                        </div>
                    )}

                    {edit_mode && (
                        <div className="font-sm">
                            <div className="mb-3">
                                <label className="d-block mb-1 fM">Título</label>
                                <Input
                                    value={edit_form.title || ''}
                                    onChange={e => this.setState({ edit_form: { ...edit_form, title: e.target.value } })}
                                />
                            </div>
                            <div className="d-flex mb-3" style={{ gap: 12 }}>
                                <div className="flex-fill">
                                    <label className="d-block mb-1 fM">Fecha</label>
                                    <Input
                                        type="date"
                                        value={edit_form.date || ''}
                                        onChange={e => this.setState({ edit_form: { ...edit_form, date: e.target.value } })}
                                    />
                                </div>
                                <div className="flex-fill">
                                    <label className="d-block mb-1 fM">Hora</label>
                                    <Input
                                        type="time"
                                        value={edit_form.time || ''}
                                        onChange={e => this.setState({ edit_form: { ...edit_form, time: e.target.value } })}
                                    />
                                </div>
                            </div>
                            <div className="mb-3">
                                <label className="d-block mb-1 fM">Modalidad</label>
                                <Select
                                    style={{ width: '100%' }}
                                    value={edit_form.type}
                                    onChange={v => this.setState({ edit_form: { ...edit_form, type: v } })}
                                    getPopupContainer={t => t.parentNode}
                                >
                                    <Option value="online">En línea</Option>
                                    <Option value="in-person">Presencial</Option>
                                </Select>
                            </div>
                            {edit_form.type === 'online' && (
                                <div className="mb-3">
                                    <label className="d-block mb-1 fM">Enlace</label>
                                    <Input
                                        value={edit_form.link || ''}
                                        onChange={e => this.setState({ edit_form: { ...edit_form, link: e.target.value } })}
                                    />
                                </div>
                            )}
                            {edit_form.type === 'in-person' && (
                                <div className="mb-3">
                                    <label className="d-block mb-1 fM">Lugar</label>
                                    <Input
                                        value={edit_form.location || ''}
                                        onChange={e => this.setState({ edit_form: { ...edit_form, location: e.target.value } })}
                                    />
                                </div>
                            )}
                            <div className="mb-3">
                                <label className="d-block mb-1 fM">Notas</label>
                                <Input.TextArea
                                    rows={3}
                                    value={edit_form.notes || ''}
                                    onChange={e => this.setState({ edit_form: { ...edit_form, notes: e.target.value } })}
                                />
                            </div>
                        </div>
                    )}
                </Modal>
            </React.Fragment>
        );
    }
}

export default CalendarPage;
