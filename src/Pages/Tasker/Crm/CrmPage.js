import React, { Component } from 'react';
import { Link } from 'react-router-dom';
import { Tabs, Input, Radio, Button, Modal } from 'antd';
import axios from 'axios';
import moment from 'moment';
import MetaDecorator from '../../../components/MetaDecorator';
import {
    listCrmClients, listCrmLeads, listCrmEvents, getCalendarFeed, createCalendarFeed, deleteCalendarFeed,
    filterBySearch, initials, monthRange, groupEventsByDay, EVENT_KIND_LABEL, LEAD_SOURCE_LABEL,
} from '../../../utils/crm';

const { TabPane } = Tabs;

const formatDate = (value) => (value ? moment(value).locale('es').format('D MMM YYYY') : '—');
const formatDateTime = (value) => (value ? moment(value).locale('es').format('D MMM YYYY, HH:mm') : '—');

class CrmPage extends Component {
    constructor(props) {
        super(props);
        const today = moment();
        this.state = {
            tab: 'clients',
            search: '',
            status: 'active',
            clients: [],
            clients_loading: true,
            leads: [],
            leads_loading: true,
            leads_loaded: false,
            events: [],
            events_loading: false,
            view_year: today.year(),
            view_month: today.month() + 1,
            feed: null,
            sync_open: false,
            sync_busy: false,
            err: '',
        };
    }

    componentDidMount() {
        this.loadClients();
    }

    loadClients = () => {
        this.setState({ clients_loading: true });
        listCrmClients(axios, this.state.status)
            .then((clients) => this.setState({ clients, clients_loading: false, err: '' }))
            .catch((e) => this.setState({ clients_loading: false, err: e.message }));
    };

    loadLeads = () => {
        this.setState({ leads_loading: true });
        listCrmLeads(axios)
            .then((leads) => this.setState({ leads, leads_loading: false, leads_loaded: true, err: '' }))
            .catch((e) => this.setState({ leads_loading: false, err: e.message }));
    };

    loadEvents = () => {
        const { from, to } = monthRange(this.state.view_year, this.state.view_month);
        this.setState({ events_loading: true });
        listCrmEvents(axios, from, to)
            .then((events) => this.setState({ events, events_loading: false, err: '' }))
            .catch((e) => this.setState({ events_loading: false, err: e.message }));
    };

    onTabChange = (tab) => {
        this.setState({ tab, search: '' });
        if (tab === 'leads' && !this.state.leads_loaded) this.loadLeads();
        if (tab === 'calendar') this.loadEvents();
    };

    onStatusChange = (e) => {
        this.setState({ status: e.target.value }, this.loadClients);
    };

    moveMonth = (delta) => {
        const next = moment({ year: this.state.view_year, month: this.state.view_month - 1, day: 1 }).add(delta, 'month');
        this.setState({ view_year: next.year(), view_month: next.month() + 1 }, this.loadEvents);
    };

    openSync = () => {
        this.setState({ sync_open: true, feed: null });
        getCalendarFeed(axios)
            .then((feed) => this.setState({ feed }))
            .catch((e) => this.setState({ err: e.message }));
    };

    generateFeed = () => {
        this.setState({ sync_busy: true });
        createCalendarFeed(axios)
            .then((feed) => this.setState({ feed, sync_busy: false }))
            .catch((e) => this.setState({ sync_busy: false, err: e.message }));
    };

    disableFeed = () => {
        this.setState({ sync_busy: true });
        deleteCalendarFeed(axios)
            .then((feed) => this.setState({ feed, sync_busy: false }))
            .catch((e) => this.setState({ sync_busy: false, err: e.message }));
    };

    copyFeedUrl = () => {
        const { feed } = this.state;
        if (feed && feed.feed_url && navigator.clipboard) navigator.clipboard.writeText(feed.feed_url);
    };

    renderClients() {
        const { clients, clients_loading, search, status } = this.state;
        const list = filterBySearch(clients, search);
        return (
            <React.Fragment>
                <div className="d-flex flex-wrap align-items-center mb-4" style={{ gap: 12 }}>
                    <Radio.Group value={status} onChange={this.onStatusChange} buttonStyle="solid">
                        <Radio.Button value="active">Activos</Radio.Button>
                        <Radio.Button value="past">Anteriores</Radio.Button>
                    </Radio.Group>
                    <Input.Search
                        placeholder="Buscar por nombre, correo o teléfono"
                        value={search}
                        onChange={(e) => this.setState({ search: e.target.value })}
                        style={{ maxWidth: 360 }}
                        allowClear
                    />
                </div>
                {clients_loading ? null : list.length === 0 ? (
                    <p className="lexone-empty-state">
                        {status === 'active' ? 'No hay clientes activos.' : 'No hay clientes anteriores.'}
                    </p>
                ) : (
                    <div className="row">
                        {list.map((client) => (
                            <div className="col-xl-4 col-md-6 mb-4" key={client.crm_id}>
                                <Link to={`/tasker/crm/clients/${encodeURIComponent(client.crm_id)}`} className="d-block h-100">
                                    <div className="my-card p-4 h-100 d-flex flex-column">
                                        <div className="d-flex align-items-center mb-3">
                                            <div className="lexone-avatar lexone-avatar-md mr-3">{initials(client.name)}</div>
                                            <div style={{ minWidth: 0 }}>
                                                <strong className="d-block text-truncate">{client.name || 'Sin nombre'}</strong>
                                                <span className="font-sm lexone-text-muted text-truncate d-block">{client.email}</span>
                                            </div>
                                        </div>
                                        {client.phone ? <p className="mb-1 font-sm">{client.phone}</p> : null}
                                        {client.address ? <p className="mb-2 font-sm lexone-text-muted">{client.address}</p> : null}
                                        <p className="mb-1 font-sm">
                                            <strong>{client.open_cases_count}</strong> caso(s) abierto(s) de {client.cases_count}
                                        </p>
                                        <p className="mb-0 font-sm lexone-text-muted">
                                            {client.next_appointment_at
                                                ? `Próxima cita: ${formatDateTime(client.next_appointment_at)}`
                                                : `Última actividad: ${formatDate(client.last_activity_at)}`}
                                        </p>
                                    </div>
                                </Link>
                            </div>
                        ))}
                    </div>
                )}
            </React.Fragment>
        );
    }

    renderLeads() {
        const { leads, leads_loading, search } = this.state;
        const list = filterBySearch(leads, search);
        return (
            <React.Fragment>
                <p className="font-sm lexone-text-muted mb-3">
                    Personas que te contactaron por consulta o cita y aún no tienen un caso contigo.
                </p>
                <Input.Search
                    placeholder="Buscar prospecto"
                    value={search}
                    onChange={(e) => this.setState({ search: e.target.value })}
                    style={{ maxWidth: 360 }}
                    className="mb-4"
                    allowClear
                />
                {leads_loading ? null : list.length === 0 ? (
                    <p className="lexone-empty-state">No hay prospectos por ahora.</p>
                ) : (
                    <div className="my-card">
                        {list.map((lead) => (
                            <div key={lead.lead_id} className="d-flex align-items-start p-3 border-bottom">
                                <div className="lexone-avatar lexone-avatar-md mr-3">{initials(lead.name)}</div>
                                <div style={{ minWidth: 0, flex: 1 }}>
                                    <div className="d-flex justify-content-between flex-wrap">
                                        <strong>{lead.name || 'Sin nombre'}</strong>
                                        <span className="font-sm lexone-text-muted">{formatDateTime(lead.last_contact_at)}</span>
                                    </div>
                                    <div className="mb-1">
                                        {lead.sources.map((s) => (
                                            <span key={s} className="lexone-status-badge lexone-status-active mr-2">{LEAD_SOURCE_LABEL[s] || s}</span>
                                        ))}
                                    </div>
                                    {lead.subject ? <p className="mb-1 font-sm">{lead.subject}</p> : null}
                                    {(lead.email || lead.phone) ? (
                                        <p className="mb-0 font-sm lexone-text-muted">
                                            {lead.email ? <a href={`mailto:${lead.email}`} className="mr-3">{lead.email}</a> : null}
                                            {lead.phone ? <a href={`tel:${lead.phone}`}>{lead.phone}</a> : null}
                                        </p>
                                    ) : null}
                                    {lead.next_appointment_at ? (
                                        <p className="mb-0 font-sm">Cita: {formatDateTime(lead.next_appointment_at)}</p>
                                    ) : null}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </React.Fragment>
        );
    }

    renderCalendar() {
        const { events, events_loading, view_year, view_month } = this.state;
        const title = moment({ year: view_year, month: view_month - 1, day: 1 }).locale('es').format('MMMM YYYY');
        const groups = groupEventsByDay(events);
        return (
            <React.Fragment>
                <div className="d-flex flex-wrap justify-content-between align-items-center mb-4" style={{ gap: 12 }}>
                    <div className="d-flex align-items-center" style={{ gap: 8 }}>
                        <Button onClick={() => this.moveMonth(-1)}>‹</Button>
                        <strong className="text-capitalize" style={{ minWidth: 140, textAlign: 'center' }}>{title}</strong>
                        <Button onClick={() => this.moveMonth(1)}>›</Button>
                    </div>
                    <div className="d-flex" style={{ gap: 8 }}>
                        <Link to="/tasker/calendar"><Button>Administrar citas</Button></Link>
                        <Button className="PrimaryBtn" onClick={this.openSync}>Sincronizar con Google Calendar</Button>
                    </div>
                </div>
                {events_loading ? null : groups.length === 0 ? (
                    <p className="lexone-empty-state">Sin eventos este mes.</p>
                ) : groups.map((group) => (
                    <div key={group.day} className="mb-3">
                        <h6 className="fM text-capitalize mb-2">{moment(group.day, 'YYYY-MM-DD').locale('es').format('dddd D [de] MMMM')}</h6>
                        <div className="my-card">
                            {group.events.map((event) => (
                                <div key={event.event_id} className="d-flex align-items-center p-3 border-bottom" style={{ gap: 12 }}>
                                    <div style={{ width: 70 }} className="font-sm fM">
                                        {event.all_day ? 'Todo el día' : moment(event.start_at).format('HH:mm')}
                                    </div>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <strong className="d-block text-truncate">{event.title}</strong>
                                        <span className="font-sm lexone-text-muted">
                                            {[event.client_name, event.case_reference].filter(Boolean).join(' · ')}
                                        </span>
                                    </div>
                                    <span className={`lexone-status-badge ${event.status === 'cancelled' ? 'lexone-status-muted' : 'lexone-status-active'}`}>
                                        {EVENT_KIND_LABEL[event.kind] || event.kind}
                                    </span>
                                    {event.case_id ? <Link to={`/tasker/cases/${event.case_id}`} className="font-sm">Ver caso</Link> : null}
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </React.Fragment>
        );
    }

    renderSyncModal() {
        const { feed, sync_open, sync_busy } = this.state;
        return (
            <Modal
                visible={sync_open}
                title="Sincronizar con Google Calendar"
                onCancel={() => this.setState({ sync_open: false })}
                footer={null}
            >
                <p className="font-sm">
                    LexOne crea un enlace privado con tus citas y bloqueos. Google Calendar lo agrega como un calendario
                    y lo actualiza automáticamente cada pocas horas. También funciona con Apple Calendar y Outlook.
                </p>
                {feed && feed.feed_url ? (
                    <React.Fragment>
                        <Input value={feed.feed_url} readOnly className="mb-2" />
                        <div className="d-flex flex-wrap mb-3" style={{ gap: 8 }}>
                            <a href={feed.google_calendar_url} target="_blank" rel="noopener noreferrer">
                                <Button className="PrimaryBtn">Agregar a Google Calendar</Button>
                            </a>
                            <Button onClick={this.copyFeedUrl}>Copiar enlace</Button>
                        </div>
                        <p className="font-sm lexone-text-muted">No compartas este enlace: cualquiera que lo tenga puede ver tu agenda.</p>
                    </React.Fragment>
                ) : feed && feed.enabled ? (
                    <p className="font-sm">
                        La sincronización está activa desde {formatDate(feed.created_at)}. Si generas un enlace nuevo, el anterior deja de funcionar.
                    </p>
                ) : null}
                <div className="d-flex flex-wrap" style={{ gap: 8 }}>
                    <Button loading={sync_busy} onClick={this.generateFeed}>
                        {feed && feed.enabled ? 'Generar enlace nuevo' : 'Generar enlace'}
                    </Button>
                    {feed && feed.enabled ? (
                        <Button danger loading={sync_busy} onClick={this.disableFeed}>Desactivar</Button>
                    ) : null}
                </div>
            </Modal>
        );
    }

    render() {
        const { tab, err } = this.state;
        return (
            <React.Fragment>
                <MetaDecorator title="| CRM" description="Administración de clientes" />
                <div className="container pt-5 pb-5">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                        <div>
                            <h4 className="title fM mb-0">CRM</h4>
                            <span className="font-sm lexone-text-muted">Administración de clientes</span>
                        </div>
                        <Link to="/tasker" className="defaultColor font-sm">← Dashboard</Link>
                    </div>
                    {err ? <p className="text-danger font-sm">{err}</p> : null}
                    <Tabs activeKey={tab} onChange={this.onTabChange}>
                        <TabPane tab="Clientes" key="clients">{this.renderClients()}</TabPane>
                        <TabPane tab="Prospectos" key="leads">{this.renderLeads()}</TabPane>
                        <TabPane tab="Calendario" key="calendar">{this.renderCalendar()}</TabPane>
                    </Tabs>
                </div>
                {this.renderSyncModal()}
            </React.Fragment>
        );
    }
}

export default CrmPage;
