import React, { Component } from 'react';
import { Link } from 'react-router-dom';
import { Button, Modal, Select, Input } from 'antd';
import axios from 'axios';
import moment from 'moment';
import i18next from 'i18next';
import MetaDecorator from '../../../components/MetaDecorator';
import { isMockToken, MOCK_APPOINTMENTS } from '../../../utils/mockAuth';
import {
    visibleAppointments, normalizeAppointment, rescheduleTimes, calendarMoment,
    listAppointments, updateAppointment, cancelAppointment, createCaseFromAppointment,
} from '../../../utils/calendar';

const { Option } = Select;

const STATUS_CLASS = {
    scheduled: 'lexone-status-active',
    completed: 'lexone-status-success',
    no_show: 'lexone-status-pending',
};

function currentTaskerId() {
    const user = JSON.parse(localStorage.getItem('user') || 'null');
    return user ? user.user_id : null;
}

class CalendarPage extends Component {
    constructor(props) {
        super(props);
        const today = moment();
        this.state = {
            appointments: [],
            is_mock: false,
            loading: true,
            err: '',
            view_year: today.year(),
            view_month: today.month() + 1,
            selected_date: today.format('YYYY-MM-DD'),
            selected: null,
            modal_open: false,
            edit_mode: false,
            edit_form: {},
            busy: false,
            case_form: null, // { reference_id, description } while "Crear caso" is open
        };
    }

    componentDidMount() {
        this.load_appointments();
    }

    load_appointments = () => {
        if (isMockToken(localStorage.getItem('access_token'))) {
            this.setState({ appointments: MOCK_APPOINTMENTS, is_mock: true, loading: false });
            return;
        }
        const tasker_id = currentTaskerId();
        if (!tasker_id) return;
        listAppointments(axios, tasker_id)
            .then((appointments) => this.setState({ appointments, loading: false, err: '' }))
            .catch((error) => this.setState({ loading: false, err: error.message }));
    };

    prev_month = () => {
        const { view_year, view_month } = this.state;
        if (view_month === 1) this.setState({ view_year: view_year - 1, view_month: 12 });
        else this.setState({ view_month: view_month - 1 });
    };

    next_month = () => {
        const { view_year, view_month } = this.state;
        if (view_month === 12) this.setState({ view_year: view_year + 1, view_month: 1 });
        else this.setState({ view_month: view_month + 1 });
    };

    build_grid() {
        const { view_year, view_month } = this.state;
        const first = moment([view_year, view_month - 1, 1]);
        const start = first.clone().startOf('isoWeek');
        const grid = [];
        const cur = start.clone();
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
        this.setState({ selected: appt, modal_open: true, edit_mode: false, edit_form: { ...appt }, case_form: null, err: '' });
    };

    close_detail = () => {
        this.setState({ modal_open: false, selected: null, edit_mode: false });
    };

    replace_appointment = (appt) => {
        const normalized = normalizeAppointment(appt);
        this.setState((s) => ({
            appointments: s.appointments.map((a) => (a.appointment_id === normalized.appointment_id ? appt : a)),
            selected: normalized.status === 'cancelled' ? null : normalized,
            modal_open: normalized.status !== 'cancelled',
            edit_mode: false,
            busy: false,
        }));
    };

    run = (promise) => {
        this.setState({ busy: true, err: '' });
        promise
            .then(this.replace_appointment)
            .catch((error) => this.setState({ busy: false, err: error.statusCode === 409 ? i18next.t('LexOne Cal Slot Taken') : error.message }));
    };

    set_status = (status) => {
        const { selected, is_mock } = this.state;
        if (is_mock) return this.replace_appointment({ ...selected, status });
        this.run(updateAppointment(axios, currentTaskerId(), selected.appointment_id, { status }));
    };

    cancel_appt = () => {
        const { selected, is_mock } = this.state;
        Modal.confirm({
            title: i18next.t('LexOne Cal Cancel Appointment'),
            content: i18next.t('LexOne Cal Cancel Confirm'),
            okText: i18next.t('LexOne Cal Cancel Appointment'),
            okButtonProps: { danger: true },
            cancelText: i18next.t('No'),
            onOk: () => {
                if (is_mock) return this.replace_appointment({ ...selected, status: 'cancelled' });
                this.run(cancelAppointment(axios, currentTaskerId(), selected.appointment_id));
            },
        });
    };

    save_edit = () => {
        const { is_mock, edit_form, selected } = this.state;
        if (is_mock) return this.replace_appointment({ ...edit_form });

        const fields = {
            title: edit_form.title || '',
            type: edit_form.type || 'online',
            link: edit_form.link || null,
            location: edit_form.location || null,
            notes: edit_form.notes || '',
        };
        if (edit_form.date !== selected.date || edit_form.time !== selected.time) {
            const times = rescheduleTimes(selected, edit_form.date, edit_form.time);
            if (!times) return this.setState({ err: i18next.t('LexOne Cal Invalid Date') });
            Object.assign(fields, times);
        }
        this.run(updateAppointment(axios, currentTaskerId(), selected.appointment_id, fields));
    };

    open_case_form = () => {
        const { selected } = this.state;
        this.setState({ case_form: { reference_id: `EXP-${(selected.date || '').replace(/-/g, '')}-${(selected.client_name || '').split(' ')[0].toUpperCase()}`, description: selected.notes || '' }, err: '' });
    };

    create_case = () => {
        const { selected, case_form } = this.state;
        if (!case_form.reference_id.trim()) return this.setState({ err: i18next.t('LexOne Cal Case Reference Required') });
        this.setState({ busy: true, err: '' });
        createCaseFromAppointment(axios, currentTaskerId(), selected.appointment_id, case_form.reference_id.trim(), case_form.description)
            .then((cas) => {
                const linked = { ...selected, case_id: cas.case_id, reference_id: cas.reference_id };
                this.setState((s) => ({
                    busy: false,
                    case_form: null,
                    selected: linked,
                    appointments: s.appointments.map((a) => (a.appointment_id === linked.appointment_id ? { ...a, case_id: cas.case_id, reference_id: cas.reference_id } : a)),
                }));
            })
            .catch((error) => this.setState({ busy: false, err: error.message }));
    };

    render_case_form() {
        const { case_form } = this.state;
        return (
            <div className="font-sm mt-3 p-3" style={{ background: '#f7f8fb', borderRadius: 8 }}>
                <p className="mb-2 lexone-text-muted">{i18next.t('LexOne Cal Create Case Help')}</p>
                <label className="d-block mb-1 fM">{i18next.t('LexOne Cal Case Reference')}</label>
                <Input className="mb-2" value={case_form.reference_id} onChange={(e) => this.setState({ case_form: { ...case_form, reference_id: e.target.value } })} />
                <label className="d-block mb-1 fM">{i18next.t('LexOne Cal Case Description')}</label>
                <Input.TextArea rows={3} value={case_form.description} onChange={(e) => this.setState({ case_form: { ...case_form, description: e.target.value } })} />
            </div>
        );
    }

    format_date(dateStr) {
        const m = calendarMoment(dateStr, 'YYYY-MM-DD', i18next.language);
        return m.isValid() ? m.format('dddd D MMMM YYYY') : '';
    }

    render_detail() {
        const { selected } = this.state;
        return (
            <div>
                <table className="w-100 font-sm mb-3">
                    <tbody>
                        <tr>
                            <td className="pr-3 pb-2 lexone-text-muted" style={{ whiteSpace: 'nowrap', width: 110 }}>{i18next.t('LexOne Cal Date')}:</td>
                            <td className="pb-2 fM">{this.format_date(selected.date)} — {selected.time}{selected.end_time ? `–${selected.end_time}` : ''}</td>
                        </tr>
                        <tr>
                            <td className="pr-3 pb-2 lexone-text-muted">{i18next.t('LexOne Cal Status')}:</td>
                            <td className="pb-2"><span className={`lexone-status-badge ${STATUS_CLASS[selected.status] || ''}`}>{i18next.t(`LexOne Cal Status ${selected.status}`)}</span></td>
                        </tr>
                        <tr>
                            <td className="pr-3 pb-2 lexone-text-muted">{i18next.t('LexOne Cal Mode')}:</td>
                            <td className="pb-2">{selected.type === 'online' ? i18next.t('LexOne Cal Online') : i18next.t('LexOne Cal In Person')}</td>
                        </tr>
                        <tr>
                            <td className="pr-3 pb-2 lexone-text-muted">{i18next.t('LexOne Cal Client')}:</td>
                            <td className="pb-2">
                                {selected.client_id ? (
                                    <Link to={`/tasker/clients/${selected.client_id}`} onClick={this.close_detail} className="defaultColor">{selected.client_name}</Link>
                                ) : (<span>{selected.client_name}</span>)}
                                {selected.client_phone && (
                                    <span> · <a href={`tel:${selected.client_phone}`} className="defaultColor">{selected.client_phone}</a></span>
                                )}
                                {selected.client_email && (
                                    <span> · <a href={`mailto:${selected.client_email}`} className="defaultColor">{selected.client_email}</a></span>
                                )}
                            </td>
                        </tr>
                        {selected.case_id && (
                            <tr>
                                <td className="pr-3 pb-2 lexone-text-muted">{i18next.t('LexOne Cal Case')}:</td>
                                <td className="pb-2">
                                    <Link to={`/tasker/cases/${selected.case_id}`} onClick={this.close_detail} className="defaultColor">{selected.reference_id || selected.case_id}</Link>
                                </td>
                            </tr>
                        )}
                        {selected.type === 'online' && selected.link && (
                            <tr>
                                <td className="pr-3 pb-2 lexone-text-muted">{i18next.t('LexOne Cal Link')}:</td>
                                <td className="pb-2"><a href={selected.link} target="_blank" rel="noopener noreferrer" className="defaultColor">{i18next.t('LexOne Cal Join')} →</a></td>
                            </tr>
                        )}
                        {selected.type === 'in-person' && selected.location && (
                            <tr>
                                <td className="pr-3 pb-2 lexone-text-muted">{i18next.t('LexOne Cal Place')}:</td>
                                <td className="pb-2">{selected.location}</td>
                            </tr>
                        )}
                    </tbody>
                </table>
                {selected.notes && (
                    <div className="lexone-appt-notes">
                        <strong className="font-sm fM d-block mb-1">{i18next.t('LexOne Cal Notes')}</strong>
                        <p className="mb-0 font-sm">{selected.notes}</p>
                    </div>
                )}
            </div>
        );
    }

    render_edit() {
        const { edit_form } = this.state;
        const set = (field) => (e) => this.setState({ edit_form: { ...edit_form, [field]: e.target ? e.target.value : e } });
        return (
            <div className="font-sm">
                <div className="mb-3">
                    <label className="d-block mb-1 fM">{i18next.t('LexOne Cal Title')}</label>
                    <Input value={edit_form.title || ''} onChange={set('title')} />
                </div>
                <div className="d-flex mb-3" style={{ gap: 12 }}>
                    <div className="flex-fill">
                        <label className="d-block mb-1 fM">{i18next.t('LexOne Cal Date')}</label>
                        <Input type="date" value={edit_form.date || ''} onChange={set('date')} />
                    </div>
                    <div className="flex-fill">
                        <label className="d-block mb-1 fM">{i18next.t('LexOne Cal Time')}</label>
                        <Input type="time" step={900} value={edit_form.time || ''} onChange={set('time')} />
                    </div>
                </div>
                <div className="mb-3">
                    <label className="d-block mb-1 fM">{i18next.t('LexOne Cal Mode')}</label>
                    <Select style={{ width: '100%' }} value={edit_form.type} onChange={set('type')} getPopupContainer={(t) => t.parentNode}>
                        <Option value="online">{i18next.t('LexOne Cal Online')}</Option>
                        <Option value="in-person">{i18next.t('LexOne Cal In Person')}</Option>
                    </Select>
                </div>
                {edit_form.type === 'online' && (
                    <div className="mb-3">
                        <label className="d-block mb-1 fM">{i18next.t('LexOne Cal Link')}</label>
                        <Input value={edit_form.link || ''} onChange={set('link')} />
                    </div>
                )}
                {edit_form.type === 'in-person' && (
                    <div className="mb-3">
                        <label className="d-block mb-1 fM">{i18next.t('LexOne Cal Place')}</label>
                        <Input value={edit_form.location || ''} onChange={set('location')} />
                    </div>
                )}
                <div className="mb-3">
                    <label className="d-block mb-1 fM">{i18next.t('LexOne Cal Notes')}</label>
                    <Input.TextArea rows={3} value={edit_form.notes || ''} onChange={set('notes')} />
                </div>
            </div>
        );
    }

    render_footer() {
        const { edit_mode, selected, busy, case_form } = this.state;
        if (case_form) {
            return (
                <div className="d-flex justify-content-end" style={{ gap: 8 }}>
                    <Button onClick={() => this.setState({ case_form: null, err: '' })}>{i18next.t('Cancel')}</Button>
                    <Button className="PrimaryBtn" loading={busy} onClick={this.create_case}>{i18next.t('LexOne Cal Create Case')}</Button>
                </div>
            );
        }
        if (edit_mode) {
            return (
                <div className="d-flex justify-content-end" style={{ gap: 8 }}>
                    <Button onClick={() => this.setState({ edit_mode: false, err: '' })}>{i18next.t('Cancel')}</Button>
                    <Button className="PrimaryBtn" loading={busy} onClick={this.save_edit}>{i18next.t('Save')}</Button>
                </div>
            );
        }
        const scheduled = selected && selected.status === 'scheduled';
        return (
            <div className="d-flex justify-content-end flex-wrap" style={{ gap: 8 }}>
                {scheduled && <Button disabled={busy} onClick={() => this.set_status('completed')}>{i18next.t('LexOne Cal Mark Done')}</Button>}
                {scheduled && <Button disabled={busy} onClick={() => this.set_status('no_show')}>{i18next.t('LexOne Cal Mark No Show')}</Button>}
                {!scheduled && <Button disabled={busy} onClick={() => this.set_status('scheduled')}>{i18next.t('LexOne Cal Mark Scheduled')}</Button>}
                {selected && selected.client_id && !selected.case_id && (
                    <Button disabled={busy} onClick={this.open_case_form}>{i18next.t('LexOne Cal Create Case')}</Button>
                )}
                <Button danger disabled={busy} onClick={this.cancel_appt}>{i18next.t('LexOne Cal Cancel Appointment')}</Button>
                <Button className="PrimaryBtn" disabled={busy} onClick={() => this.setState({ edit_mode: true, err: '' })}>{i18next.t('LexOne Cal Edit')}</Button>
            </div>
        );
    }

    render() {
        const { appointments, view_year, view_month, selected_date, selected, modal_open, edit_mode, err, loading } = this.state;
        const visible = visibleAppointments(appointments);
        const today = moment().format('YYYY-MM-DD');
        const apptDates = new Set(visible.map((a) => a.date));
        const grid = this.build_grid();
        const day_appts = visible.filter((a) => a.date === selected_date);
        const monthTitle = calendarMoment([view_year, view_month - 1, 1], null, i18next.language).format('MMMM YYYY');
        const weekdays = [1, 2, 3, 4, 5, 6, 0].map((d) => calendarMoment(undefined, null, i18next.language).day(d).format('ddd'));

        return (
            <React.Fragment>
                <MetaDecorator title={`| ${i18next.t('LexOne Cal My Calendar')}`} description={i18next.t('LexOne Cal My Calendar')} />
                <div className="container pt-5 pb-5">
                    <div className="d-flex justify-content-between align-items-center mb-4" style={{ flexWrap: 'wrap', gap: 12 }}>
                        <div>
                            <h4 className="title fM mb-1">{i18next.t('LexOne Cal My Calendar')}</h4>
                            <Link to="/tasker" className="defaultColor font-sm">← {i18next.t('Dashboard')}</Link>
                        </div>
                        <Link to="/tasker/availability">
                            <Button className="PrimaryBtn">{i18next.t('LexOne Cal Edit Availability')}</Button>
                        </Link>
                    </div>

                    {err && !modal_open && <p className="text-danger">{err}</p>}

                    <div className="my-card p-4 mb-4">
                        <div className="d-flex justify-content-between align-items-center mb-3">
                            <button className="lexone-cal-nav-btn" onClick={this.prev_month}>‹</button>
                            <h5 className="fM mb-0" style={{ textTransform: 'capitalize' }}>{monthTitle}</h5>
                            <button className="lexone-cal-nav-btn" onClick={this.next_month}>›</button>
                        </div>
                        <div className="lexone-cal-grid">
                            {weekdays.map((d) => <div key={d} className="lexone-cal-weekday" style={{ textTransform: 'capitalize' }}>{d}</div>)}
                            {grid.map((row, ri) => row.map((day, di) => {
                                const dateStr = day.format('YYYY-MM-DD');
                                return (
                                    <div
                                        key={`${ri}-${di}`}
                                        className={[
                                            'lexone-cal-day',
                                            day.month() + 1 !== view_month ? 'other-month' : '',
                                            dateStr === today ? 'today' : '',
                                            dateStr === selected_date ? 'selected' : '',
                                        ].filter(Boolean).join(' ')}
                                        onClick={() => this.setState({ selected_date: dateStr })}
                                    >
                                        <span className="lexone-cal-day-num">{day.date()}</span>
                                        {apptDates.has(dateStr) && <span className="lexone-cal-dot" />}
                                    </div>
                                );
                            }))}
                        </div>
                    </div>

                    <div>
                        <h6 className="fM mb-3" style={{ textTransform: 'capitalize' }}>{this.format_date(selected_date)}</h6>
                        {loading ? null : day_appts.length === 0 ? (
                            <p className="lexone-empty-state">{i18next.t('LexOne Cal No Appointments Day')}</p>
                        ) : (
                            <div className="d-flex flex-column" style={{ gap: 10 }}>
                                {day_appts.map((appt) => (
                                    <button key={appt.appointment_id} className="lexone-appt-card" onClick={() => this.open_detail(appt)}>
                                        <div className="lexone-appt-time">{appt.time}</div>
                                        <div className="lexone-appt-body">
                                            <strong>{appt.title}</strong>
                                            <span className="lexone-appt-client">{appt.client_name}</span>
                                            {appt.status !== 'scheduled' && (
                                                <span className={`lexone-status-badge ${STATUS_CLASS[appt.status] || ''}`} style={{ fontSize: '0.7rem', alignSelf: 'flex-start' }}>
                                                    {i18next.t(`LexOne Cal Status ${appt.status}`)}
                                                </span>
                                            )}
                                        </div>
                                        <span className={`lexone-appt-type-badge ${appt.type === 'online' ? 'online' : 'in-person'}`}>
                                            {appt.type === 'online' ? i18next.t('LexOne Cal Online') : i18next.t('LexOne Cal In Person')}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <Modal
                    title={selected ? selected.title : ''}
                    visible={modal_open}
                    onCancel={this.close_detail}
                    footer={selected ? this.render_footer() : null}
                    centered
                    width={600}
                >
                    {err && <p className="text-danger font-sm">{err}</p>}
                    {selected && (edit_mode ? this.render_edit() : this.render_detail())}
                    {selected && this.state.case_form && this.render_case_form()}
                </Modal>
            </React.Fragment>
        );
    }
}

export default CalendarPage;
