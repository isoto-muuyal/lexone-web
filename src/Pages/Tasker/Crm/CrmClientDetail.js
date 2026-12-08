import React, { Component } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import moment from 'moment';
import MetaDecorator from '../../../components/MetaDecorator';
import { getCrmClient, initials, CASE_STATUS_LABEL } from '../../../utils/crm';

const CASE_STATUS_CLASS = {
    started: 'lexone-status-active',
    accepted: 'lexone-status-active',
    pending: 'lexone-status-pending',
    settled: 'lexone-status-success',
    completed: 'lexone-status-success',
};

const APPOINTMENT_STATUS_LABEL = {
    scheduled: 'Programada',
    completed: 'Completada',
    cancelled: 'Cancelada',
    no_show: 'No asistió',
};

const formatDate = (value) => (value ? moment(value).locale('es').format('D MMM YYYY') : '—');
const formatDateTime = (value) => (value ? moment(value).locale('es').format('D MMM YYYY, HH:mm') : '—');

class CrmClientDetail extends Component {
    constructor(props) {
        super(props);
        this.state = { client: null, loading: true, err: '' };
    }

    componentDidMount() {
        const crmId = decodeURIComponent(this.props.match.params.crm_id);
        getCrmClient(axios, crmId)
            .then((client) => this.setState({ client, loading: false }))
            .catch((e) => this.setState({ loading: false, err: e.message }));
    }

    renderContact(client) {
        const rows = [
            ['Correo', client.email ? <a href={`mailto:${client.email}`}>{client.email}</a> : '—'],
            ['Teléfono', client.phone ? <a href={`tel:${client.phone}`}>{client.phone}</a> : '—'],
            ['Dirección', client.address || '—'],
            ['Estado', client.status === 'active' ? 'Activo' : 'Anterior'],
            ['Última actividad', formatDate(client.last_activity_at)],
        ];
        return (
            <div className="my-card p-4 mb-4">
                <div className="d-flex align-items-center mb-3">
                    <div className="lexone-avatar lexone-avatar-md mr-3">{initials(client.name)}</div>
                    <div>
                        <h5 className="fM mb-0">{client.name || 'Sin nombre'}</h5>
                        <span className="font-sm lexone-text-muted">
                            {client.kind === 'contact' ? 'Contacto guardado' : 'Cliente de la app'}
                        </span>
                    </div>
                </div>
                {rows.map(([label, value]) => (
                    <div className="d-flex mb-2 font-sm" key={label}>
                        <span className="lexone-text-muted" style={{ width: 130 }}>{label}</span>
                        <span style={{ flex: 1, minWidth: 0 }}>{value}</span>
                    </div>
                ))}
                {client.notes ? (
                    <div className="mt-3 font-sm"><span className="lexone-text-muted d-block">Notas</span>{client.notes}</div>
                ) : null}
            </div>
        );
    }

    renderCases(client) {
        return (
            <div className="mb-4">
                <h6 className="fM mb-3">Casos ({client.cases.length})</h6>
                {client.cases.length === 0 ? (
                    <p className="lexone-empty-state">Sin casos.</p>
                ) : (
                    <div className="my-card">
                        {client.cases.map((cas) => (
                            <Link to={`/tasker/cases/${cas.case_id}`} key={cas.case_id} className="d-flex align-items-center p-3 border-bottom" style={{ gap: 12 }}>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <strong className="d-block text-truncate">{cas.reference_id || 'Sin referencia'}</strong>
                                    <span className="font-sm lexone-text-muted d-block text-truncate">{cas.description}</span>
                                </div>
                                <span className="font-sm lexone-text-muted">{formatDate(cas.created_date)}</span>
                                <span className={`lexone-status-badge ${CASE_STATUS_CLASS[cas.status] || 'lexone-status-pending'}`}>
                                    {CASE_STATUS_LABEL[cas.status] || cas.status}
                                </span>
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        );
    }

    renderAppointments(client) {
        if (client.appointments.length === 0) return null;
        return (
            <div className="mb-4">
                <h6 className="fM mb-3">Citas</h6>
                <div className="my-card">
                    {client.appointments.map((appt) => (
                        <div key={appt.appointment_id} className="d-flex align-items-center p-3 border-bottom" style={{ gap: 12 }}>
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <strong className="d-block text-truncate">{appt.title}</strong>
                                <span className="font-sm lexone-text-muted">{formatDateTime(appt.start_at)}</span>
                            </div>
                            <span className="font-sm">{APPOINTMENT_STATUS_LABEL[appt.status] || appt.status}</span>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    render() {
        const { client, loading, err } = this.state;
        return (
            <React.Fragment>
                <MetaDecorator title="| CRM" description="Detalle del cliente" />
                <div className="container pt-5 pb-5" style={{ maxWidth: 860 }}>
                    <div className="d-flex justify-content-between align-items-center mb-4">
                        <h4 className="title fM mb-0">Cliente</h4>
                        <Link to="/tasker/crm" className="defaultColor font-sm">← CRM</Link>
                    </div>
                    {err ? <p className="text-danger font-sm">{err}</p> : null}
                    {loading || !client ? null : (
                        <React.Fragment>
                            {this.renderContact(client)}
                            {this.renderCases(client)}
                            {this.renderAppointments(client)}
                        </React.Fragment>
                    )}
                </div>
            </React.Fragment>
        );
    }
}

export default CrmClientDetail;
