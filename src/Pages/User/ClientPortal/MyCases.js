import React, { Component } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import i18next from 'i18next';
import MetaDecorator from '../../../components/MetaDecorator';
import { listMyCases, getMyCase } from '../../../utils/clientPortal';

const CASE_STATUS_CLASS = {
    started: 'lexone-status-active',
    accepted: 'lexone-status-active',
    pending: 'lexone-status-pending',
    settled: 'lexone-status-success',
    completed: 'lexone-status-success',
};

const ACTIVITY_STATUS_CLASS = {
    en_progreso: 'lexone-status-active',
    pausada: 'lexone-status-pending',
    completada: 'lexone-status-success',
};

/** Client "Mis casos": read-only cases a lawyer opened for this client. /user/cases and /user/cases/:case_id */
class MyCases extends Component {
    state = { loading: true, cases: [], detail: null, err: '' };

    componentDidMount() {
        this.load();
    }

    componentDidUpdate(prevProps) {
        if (prevProps.match.params.case_id !== this.props.match.params.case_id) this.load();
    }

    load = () => {
        const { case_id } = this.props.match.params;
        this.setState({ loading: true, err: '' });
        const request = case_id
            ? getMyCase(axios, case_id).then((detail) => this.setState({ loading: false, detail }))
            : listMyCases(axios).then((cases) => this.setState({ loading: false, cases, detail: null }));
        request.catch((error) => this.setState({ loading: false, err: error.message }));
    };

    render_detail(c) {
        return (
            <div>
                <Link to="/user/cases" className="defaultColor font-sm">← {i18next.t('LexOne Client My Cases')}</Link>
                <div className="my-card p-4 mt-3 mb-4">
                    <div className="d-flex justify-content-between align-items-start" style={{ gap: 12, flexWrap: 'wrap' }}>
                        <div>
                            <h5 className="fB mb-1">{c.reference_id}</h5>
                            <div className="font-sm">
                                {i18next.t('LexOne Client Lawyer')}: <Link to={`/lawyers/${c.tasker_id}`} className="defaultColor">{c.lawyer_name}</Link>
                            </div>
                            <div className="font-sm lexone-text-muted">{i18next.t('LexOne Client Opened')} {c.created_date}</div>
                        </div>
                        <span className={`lexone-status-badge ${CASE_STATUS_CLASS[c.status] || ''}`}>{i18next.t(`LexOne Client Case Status ${c.status}`)}</span>
                    </div>
                    {c.description && <p className="font-sm mt-3 mb-0" style={{ whiteSpace: 'pre-wrap' }}>{c.description}</p>}
                </div>

                <h6 className="fM mb-3">{i18next.t('LexOne Client Case Progress')}</h6>
                {(c.activities || []).length === 0 ? (
                    <p className="lexone-empty-state">{i18next.t('LexOne Client No Activities')}</p>
                ) : (
                    <div className="d-flex flex-column" style={{ gap: 8 }}>
                        {c.activities.map((a) => (
                            <div key={a.activity_id} className="my-card p-3 d-flex justify-content-between align-items-center" style={{ gap: 12 }}>
                                <div>
                                    <div>{a.description}</div>
                                    <div className="font-sm lexone-text-muted">{a.date}</div>
                                </div>
                                <span className={`lexone-status-badge ${ACTIVITY_STATUS_CLASS[a.status] || ''}`}>{i18next.t(`LexOne Client Activity ${a.status}`)}</span>
                            </div>
                        ))}
                    </div>
                )}
                <p className="font-sm lexone-text-muted mt-4">
                    {i18next.t('LexOne Client Case Chat Hint')} <Link to="/chat" className="defaultColor">{i18next.t('Chats')}</Link>
                </p>
            </div>
        );
    }

    render_list(cases) {
        if (cases.length === 0) return <p className="lexone-empty-state">{i18next.t('LexOne Client No Cases')}</p>;
        return (
            <div className="d-flex flex-column" style={{ gap: 10 }}>
                {cases.map((c) => (
                    <Link key={c.case_id} to={`/user/cases/${c.case_id}`} className="my-card p-3 d-flex justify-content-between align-items-center" style={{ gap: 12, color: 'inherit' }}>
                        <div>
                            <strong>{c.reference_id}</strong>
                            <div className="font-sm">{c.lawyer_name}</div>
                            {c.description && <div className="font-sm lexone-text-muted" style={{ maxWidth: 560, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.description}</div>}
                        </div>
                        <span className={`lexone-status-badge ${CASE_STATUS_CLASS[c.status] || ''}`}>{i18next.t(`LexOne Client Case Status ${c.status}`)}</span>
                    </Link>
                ))}
            </div>
        );
    }

    render() {
        const { loading, cases, detail, err } = this.state;
        return (
            <React.Fragment>
                <MetaDecorator title={`| ${i18next.t('LexOne Client My Cases')}`} description={i18next.t('LexOne Client My Cases')} />
                <div className="container pt-5 pb-5" style={{ maxWidth: 820 }}>
                    {!detail && <h4 className="title fM mb-2">{i18next.t('LexOne Client My Cases')}</h4>}
                    {!detail && <p className="font-sm lexone-text-muted mb-4">{i18next.t('LexOne Client Cases Help')}</p>}
                    {err && <p className="text-danger">{err}</p>}
                    {!loading && (detail ? this.render_detail(detail) : this.render_list(cases))}
                </div>
            </React.Fragment>
        );
    }
}

export default MyCases;
