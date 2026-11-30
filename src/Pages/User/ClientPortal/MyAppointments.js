import React, { Component } from 'react';
import { Link } from 'react-router-dom';
import { Button, Modal } from 'antd';
import axios from 'axios';
import i18next from 'i18next';
import MetaDecorator from '../../../components/MetaDecorator';
import { calendarMoment } from '../../../utils/calendar';
import { splitAppointments, canCancel, listMyAppointments, cancelMyAppointment } from '../../../utils/clientPortal';

const STATUS_CLASS = {
    scheduled: 'lexone-status-active',
    completed: 'lexone-status-success',
    no_show: 'lexone-status-pending',
    cancelled: 'lexone-status-muted',
};

/** Client "Mis citas": upcoming and past appointments with any lawyer; cancel upcoming ones. */
class MyAppointments extends Component {
    state = { loading: true, appointments: [], err: '', busy_id: null };

    componentDidMount() {
        this.load();
    }

    load = () => {
        listMyAppointments(axios)
            .then((appointments) => this.setState({ loading: false, appointments, err: '' }))
            .catch((error) => this.setState({ loading: false, err: error.message }));
    };

    cancel = (appt) => {
        Modal.confirm({
            title: i18next.t('LexOne Cal Cancel Appointment'),
            content: i18next.t('LexOne Client Cancel Confirm'),
            okText: i18next.t('LexOne Cal Cancel Appointment'),
            okButtonProps: { danger: true },
            cancelText: i18next.t('No'),
            onOk: () => {
                this.setState({ busy_id: appt.appointment_id, err: '' });
                return cancelMyAppointment(axios, appt.appointment_id)
                    .then(() => this.setState({ busy_id: null }, this.load))
                    .catch((error) => this.setState({ busy_id: null, err: error.message }));
            },
        });
    };

    render_item(appt, upcoming) {
        const lang = i18next.language;
        const day = calendarMoment(appt.date, 'YYYY-MM-DD', lang);
        return (
            <div key={appt.appointment_id} className="my-card p-3 d-flex align-items-center" style={{ gap: 16, flexWrap: 'wrap' }}>
                <div style={{ minWidth: 90, textAlign: 'center' }}>
                    <div className="font-sm" style={{ textTransform: 'capitalize' }}>{day.isValid() ? day.format('ddd D MMM') : appt.date}</div>
                    <div className="fB">{appt.time}{appt.end_time ? `–${appt.end_time}` : ''}</div>
                </div>
                <div className="flex-fill">
                    <strong>{appt.title}</strong>
                    <div className="font-sm">
                        <Link to={`/lawyers/${appt.tasker_id}`} className="defaultColor">{appt.lawyer_name}</Link>
                        {' · '}{appt.type === 'online' ? i18next.t('LexOne Cal Online') : i18next.t('LexOne Cal In Person')}
                    </div>
                    {appt.type === 'online' && appt.link && upcoming && (
                        <a href={appt.link} target="_blank" rel="noopener noreferrer" className="defaultColor font-sm">{i18next.t('LexOne Cal Join')} →</a>
                    )}
                    {appt.type === 'in-person' && appt.location && <div className="font-sm lexone-text-muted">{appt.location}</div>}
                    {appt.case_id && (
                        <div className="font-sm"><Link to={`/user/cases/${appt.case_id}`} className="defaultColor">{i18next.t('LexOne Client View Case')} →</Link></div>
                    )}
                </div>
                <div className="d-flex flex-column align-items-end" style={{ gap: 6 }}>
                    <span className={`lexone-status-badge ${STATUS_CLASS[appt.status] || ''}`}>{i18next.t(`LexOne Cal Status ${appt.status}`)}</span>
                    {canCancel(appt) && (
                        <Button size="small" danger loading={this.state.busy_id === appt.appointment_id} onClick={() => this.cancel(appt)}>
                            {i18next.t('LexOne Cal Cancel Appointment')}
                        </Button>
                    )}
                </div>
            </div>
        );
    }

    render() {
        const { loading, appointments, err } = this.state;
        const { upcoming, past } = splitAppointments(appointments);
        return (
            <React.Fragment>
                <MetaDecorator title={`| ${i18next.t('LexOne Client My Appointments')}`} description={i18next.t('LexOne Client My Appointments')} />
                <div className="container pt-5 pb-5" style={{ maxWidth: 820 }}>
                    <div className="d-flex justify-content-between align-items-center mb-4" style={{ gap: 12, flexWrap: 'wrap' }}>
                        <h4 className="title fM mb-0">{i18next.t('LexOne Client My Appointments')}</h4>
                        <Link to="/find-lawyers"><Button className="PrimaryBtn">{i18next.t('LexOne Client Book New')}</Button></Link>
                    </div>
                    {err && <p className="text-danger">{err}</p>}
                    {!loading && (
                        <React.Fragment>
                            <h6 className="fM mb-3">{i18next.t('LexOne Client Upcoming')}</h6>
                            {upcoming.length === 0
                                ? <p className="lexone-empty-state">{i18next.t('LexOne Client No Upcoming')}</p>
                                : <div className="d-flex flex-column mb-4" style={{ gap: 10 }}>{upcoming.map((a) => this.render_item(a, true))}</div>}
                            {past.length > 0 && (
                                <React.Fragment>
                                    <h6 className="fM mb-3 mt-4">{i18next.t('LexOne Client Past')}</h6>
                                    <div className="d-flex flex-column" style={{ gap: 10 }}>{past.map((a) => this.render_item(a, false))}</div>
                                </React.Fragment>
                            )}
                        </React.Fragment>
                    )}
                </div>
            </React.Fragment>
        );
    }
}

export default MyAppointments;
