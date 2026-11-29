import React, { Component } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import MetaDecorator from '../../../components/MetaDecorator';
import Loader from "react-loader-spinner";
import i18next from "i18next";
import { isMockToken, MOCK_LAWYER_PROFILE_DETAIL, MOCK_LAWYER_DASHBOARD, MOCK_APPOINTMENTS, MOCK_CASES } from '../../../utils/mockAuth';
import { visibleAppointments, dayKey } from '../../../utils/calendar';

const PAGE_SIZE = 5;

const ACTIVITY_STATUS_LABEL = {
    en_progreso: 'En progreso',
    pausada: 'Pausada',
    completada: 'Completada',
    cancelada: 'Cancelada',
};

const ACTIVITY_STATUS_CLASS = {
    en_progreso: 'lexone-status-active',
    pausada: 'lexone-status-pending',
    completada: 'lexone-status-success',
    cancelada: 'lexone-status-muted',
};

class TaskerHome extends Component {
    constructor(props) {
        super(props);
        this.state = {
            is_loading: true,
            user_profile: null,
            appointments: [],
            cases: [],
            caseQuery: '',
            caseResults: null,
            pageOpenCases: 1,
            profile_link_copied: false,
        };
    }

    componentDidMount = () => {
        this.get_tasker_home();
    }

    get_tasker_home = () => {
        if (localStorage.getItem('user') === null) return;
        const user_info = JSON.parse(localStorage.getItem('user'));

        if (isMockToken(localStorage.getItem('access_token'))) {
            this.setState({
                user_info,
                user_profile: MOCK_LAWYER_PROFILE_DETAIL,
                home_info: MOCK_LAWYER_DASHBOARD,
                appointments: MOCK_APPOINTMENTS,
                cases: MOCK_CASES || [],
                is_loading: false,
            });
            return;
        }

        this.setState({ user_info });
        const user_id = user_info.user_id;
        const authConfig = { headers: { Authorization: localStorage.getItem('access_token') } };
        const config = { headers: { 'Content-type': 'application/x-www-form-urlencoded' } };
        const params = new URLSearchParams();
        params.append('user_id', user_id);

        axios.post(`${process.env.REACT_APP_BASE_URL}/web/api/v1/tasker/profile`, params, config)
            .then(res => {
                if (res.data.status_code === 200) {
                    this.setState({ user_profile: res.data, is_loading: false });
                } else if (res.data.status_code === 401) {
                    localStorage.removeItem('access_token');
                    localStorage.removeItem('user');
                    this.props.history.push('/');
                }
            });

        axios.get(`${process.env.REACT_APP_BASE_URL}/web/api/v1/tasker/cases/${user_id}`, authConfig)
            .then(res => {
                if (res.data.status_code === 200) {
                    this.setState({ cases: res.data.cases });
                }
            }).catch(() => {});

        axios.get(`${process.env.REACT_APP_BASE_URL}/web/api/v1/tasker/appointments/${user_id}`, authConfig)
            .then(res => {
                if (res.data && res.data.appointments) {
                    this.setState({ appointments: res.data.appointments });
                }
            }).catch(() => {});
    }

    copy_profile_link = () => {
        const user_info = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
        if (!user_info) return;
        const url = `${window.location.origin}/lawyers/${user_info.user_id}`;
        navigator.clipboard.writeText(url).then(() => {
            this.setState({ profile_link_copied: true });
            setTimeout(() => this.setState({ profile_link_copied: false }), 2000);
        });
    }

    searchCases = () => {
        const q = this.state.caseQuery.trim();
        if (!q) { this.setState({ caseResults: null }); return; }
        const words = q.toLowerCase().split(/\s+/).filter(Boolean);
        const scored = this.state.cases.map(c => {
            const text = `${c.reference_id || ''} ${c.description || ''} ${c.client_name || ''}`.toLowerCase();
            const score = words.filter(w => text.includes(w)).length;
            return { ...c, _score: score };
        }).filter(c => c._score > 0).sort((a, b) => b._score - a._score);
        this.setState({ caseResults: scored });
    }

    renderUpcomingAppointments() {
        const { appointments } = this.state;
        const today = dayKey(new Date());
        const upcoming = visibleAppointments(appointments)
            .filter(a => a.date >= today && a.status === 'scheduled')
            .slice(0, 5);

        if (upcoming.length === 0) {
            return <p className="lexone-empty-state">Sin citas próximas.</p>;
        }

        return (
            <ul className="lexone-history-list">
                {upcoming.map(appt => (
                    <li key={appt.appointment_id} className="lexone-history-item cursorPointer"
                        onClick={() => this.props.history.push('/tasker/calendar')}>
                        <div className="lexone-history-details">
                            <strong>{appt.title}</strong>
                            <span className="lexone-history-specialty">{appt.client_name}</span>
                            <span className="lexone-history-date">{appt.date} {appt.time} · {appt.type === 'online' ? i18next.t('LexOne Cal Online') : i18next.t('LexOne Cal In Person')}</span>
                        </div>
                        <span className={`lexone-status-badge ${appt.type === 'online' ? 'lexone-status-active' : 'lexone-status-pending'}`}>
                            {appt.type === 'online' ? 'Online' : 'Presencial'}
                        </span>
                    </li>
                ))}
            </ul>
        );
    }

    renderUpcomingActivities() {
        const { cases } = this.state;
        const openCases = cases.filter(c => c.status !== 'completed');
        const activities = [];
        openCases.forEach(c => {
            (c.activities || []).forEach(act => {
                if (act.status === 'en_progreso' || act.status === 'pausada') {
                    activities.push({ ...act, case_ref: c.reference_id, case_id: c.case_id, client_name: c.client_name });
                }
            });
        });

        // en_progreso first, then pausada, then sort by date ascending
        activities.sort((a, b) => {
            if (a.status !== b.status) {
                return a.status === 'en_progreso' ? -1 : 1;
            }
            return (a.date || '').localeCompare(b.date || '');
        });

        if (activities.length === 0) {
            return <p className="lexone-empty-state">Sin actividades en progreso o pausadas.</p>;
        }

        return (
            <ul className="lexone-history-list">
                {activities.slice(0, 5).map(act => (
                    <li key={act.activity_id} className="lexone-history-item cursorPointer"
                        onClick={() => this.props.history.push(`/tasker/cases/${act.case_id}`)}>
                        <div className="lexone-history-details">
                            <strong>{act.description ? (act.description.length > 70 ? act.description.slice(0, 70) + '…' : act.description) : 'Actividad'}</strong>
                            <span className="lexone-history-specialty">{act.case_ref} · {act.client_name}</span>
                            {act.date && <span className="lexone-history-date">{act.date}</span>}
                        </div>
                        <span className={`lexone-status-badge ${ACTIVITY_STATUS_CLASS[act.status] || 'lexone-status-pending'}`}>
                            {ACTIVITY_STATUS_LABEL[act.status] || act.status}
                        </span>
                    </li>
                ))}
            </ul>
        );
    }

    renderOpenCases() {
        const { cases, pageOpenCases } = this.state;
        const open = cases.filter(c => c.status !== 'completed');
        const total = open.length;
        const totalPages = Math.ceil(total / PAGE_SIZE);
        const slice = open.slice((pageOpenCases - 1) * PAGE_SIZE, pageOpenCases * PAGE_SIZE);

        if (total === 0) {
            return <p className="lexone-empty-state">{i18next.t('No cases yet.')}</p>;
        }

        return (
            <React.Fragment>
                <ul className="lexone-history-list">
                    {slice.map(c => (
                        <li key={c.case_id} className="lexone-history-item cursorPointer"
                            onClick={() => this.props.history.push(`/tasker/cases/${c.case_id}`)}>
                            <div className="lexone-history-details">
                                <strong>{c.reference_id || i18next.t('Untitled Case')}</strong>
                                {c.client_name && <span className="lexone-history-specialty">{c.client_name}</span>}
                                {c.description && (
                                    <span className="lexone-history-date">
                                        {c.description.length > 90 ? c.description.slice(0, 90) + '…' : c.description}
                                    </span>
                                )}
                            </div>
                            <span className={`lexone-status-badge ${
                                c.status === 'completed' ? 'lexone-status-success' :
                                c.status === 'accepted'  ? 'lexone-status-active'  :
                                c.status === 'started'   ? 'lexone-status-active'  :
                                'lexone-status-pending'
                            }`}>{c.status}</span>
                        </li>
                    ))}
                </ul>
                {totalPages > 1 && (
                    <div className="lexone-pagination">
                        <button className="lexone-page-btn" disabled={pageOpenCases <= 1}
                            onClick={() => this.setState({ pageOpenCases: pageOpenCases - 1 })}>‹</button>
                        <span className="lexone-page-info">{pageOpenCases} / {totalPages}</span>
                        <button className="lexone-page-btn" disabled={pageOpenCases >= totalPages}
                            onClick={() => this.setState({ pageOpenCases: pageOpenCases + 1 })}>›</button>
                    </div>
                )}
            </React.Fragment>
        );
    }

    render() {
        const { is_loading, caseQuery, caseResults, cases } = this.state;

        return (
            <React.Fragment>
                <div className={is_loading ? 'loadercls' : ''}>
                    <MetaDecorator title='| Dashboard' description="LexOne Lawyer Dashboard" />
                    {is_loading ? (
                        <div>
                            <Loader type="ThreeDots" color="#0313FC" height={100} width={100} />
                        </div>
                    ) : (
                        <React.Fragment>
                            <div className="container pt-4 d-flex justify-content-end">
                                <button
                                    className="lexone-cal-nav-btn font-sm"
                                    onClick={this.copy_profile_link}
                                    style={{ fontSize: '0.85rem', padding: '6px 18px' }}
                                >
                                    {this.state.profile_link_copied ? '¡Enlace copiado!' : 'Compartir mi perfil'}
                                </button>
                            </div>
                            <div className="lexone-dashboard-search-bar">
                                <div className="container">
                                    <input
                                        type="text"
                                        className="lexone-dashboard-search-input"
                                        placeholder={i18next.t('Tasker Case Search Placeholder')}
                                        value={caseQuery}
                                        onChange={(e) => this.setState({ caseQuery: e.target.value, caseResults: e.target.value.trim() === '' ? null : caseResults })}
                                        onKeyUp={(e) => { if (e.keyCode === 13) this.searchCases(); }}
                                    />
                                    {caseResults !== null && (
                                        <div className="lexone-case-search-results">
                                            {caseResults.length === 0 ? (
                                                <p className="lexone-empty-state">{i18next.t('Tasker Case Search No Results')}</p>
                                            ) : (
                                                <ul className="lexone-history-list mt-2">
                                                    {caseResults.map(c => (
                                                        <li key={c.case_id} className="lexone-history-item cursorPointer"
                                                            onClick={() => this.props.history.push(`/tasker/cases/${c.case_id}`)}>
                                                            <div className="lexone-history-details">
                                                                <strong>{c.reference_id || i18next.t('Untitled Case')}</strong>
                                                                <span className="lexone-history-specialty">{c.client_name}</span>
                                                                {c.description && <span className="lexone-history-date">{c.description.slice(0, 80)}{c.description.length > 80 ? '…' : ''}</span>}
                                                            </div>
                                                            <span className={`lexone-status-badge ${c.status === 'completed' ? 'lexone-status-success' : 'lexone-status-active'}`}>{c.status}</span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="container">
                                <div className="pt-5 pb-5">
                                    <h3 className="title fB mb-5">{i18next.t('Tasker Dashboard What Today')}</h3>

                                    <section className="mb-5">
                                        <div className="d-flex justify-content-between align-items-center mb-3">
                                            <h4 className="title fM mb-0">Citas próximas</h4>
                                            <Link to="/tasker/calendar" className="defaultColor font-sm">{i18next.t('View all')}</Link>
                                        </div>
                                        {this.renderUpcomingAppointments()}
                                    </section>

                                    <section className="mb-5">
                                        <div className="d-flex justify-content-between align-items-center mb-3">
                                            <h4 className="title fM mb-0">Actividades próximas</h4>
                                        </div>
                                        {this.renderUpcomingActivities()}
                                    </section>

                                    <section className="mb-5">
                                        <div className="d-flex justify-content-between align-items-center mb-3">
                                            <h4 className="title fM mb-0">Casos abiertos ({cases.filter(c => c.status !== 'completed').length})</h4>
                                        </div>
                                        {this.renderOpenCases()}
                                    </section>

                                    <div className="text-center mt-4 mb-5">
                                        <Link to="/tasker/cases">
                                            <button className="PrimaryBtn lg" style={{ minWidth: 200 }}>Todos los casos</button>
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        </React.Fragment>
                    )}
                </div>
            </React.Fragment>
        );
    }
}

export default TaskerHome;
