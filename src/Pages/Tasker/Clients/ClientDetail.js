import React, { Component } from 'react';
import { Link } from 'react-router-dom';
import { Button } from 'antd';
import axios from 'axios';
import MetaDecorator from '../../../components/MetaDecorator';
import { isMockToken, MOCK_CLIENTS, MOCK_CASES } from '../../../utils/mockAuth';

class ClientDetail extends Component {
    constructor(props) {
        super(props);
        this.state = {
            client: null,
            cases: [],
            notes: '',
            notes_saved: false,
            notes_saving: false,
        };
    }

    componentDidMount() {
        const { client_id } = this.props.match.params;
        const token = localStorage.getItem('access_token');
        if (isMockToken(token)) {
            const client = MOCK_CLIENTS.find(c => c.client_id === client_id);
            if (client) {
                const cases = MOCK_CASES.filter(cas => (client.case_ids || []).includes(cas.case_id));
                const saved_notes = localStorage.getItem(`mock_notes_${client_id}`) || '';
                this.setState({ client, cases, notes: saved_notes });
            }
            return;
        }
        const user_info = JSON.parse(localStorage.getItem('user') || 'null');
        if (!user_info) return;
        const cfg = { headers: { Authorization: token } };
        axios.get(
            `${process.env.REACT_APP_BASE_URL}/web/api/v1/tasker/clients/${user_info.user_id}/${client_id}`,
            cfg
        ).then(res => {
            if (res.data.status_code === 200) {
                this.setState({ client: res.data.client, notes: res.data.client.notes || '' });
                return axios.get(
                    `${process.env.REACT_APP_BASE_URL}/web/api/v1/tasker/cases/${user_info.user_id}`,
                    cfg
                );
            }
        }).then(res => {
            if (res && res.data.status_code === 200) {
                const { client } = this.state;
                const caseIds = (client && client.case_ids) || [];
                const cases = (res.data.cases || []).filter(c => caseIds.includes(c.case_id));
                this.setState({ cases });
            }
        }).catch(() => {});
    }

    save_notes = () => {
        const { client, notes } = this.state;
        if (!client) return;
        const token = localStorage.getItem('access_token');
        if (isMockToken(token)) {
            localStorage.setItem(`mock_notes_${client.client_id}`, notes);
            this.setState({ notes_saved: true }, () => {
                setTimeout(() => this.setState({ notes_saved: false }), 2000);
            });
            return;
        }
        const user_info = JSON.parse(localStorage.getItem('user') || 'null');
        if (!user_info) return;
        this.setState({ notes_saving: true });
        axios.put(
            `${process.env.REACT_APP_BASE_URL}/web/api/v1/tasker/clients/${client.client_id}/notes`,
            { tasker_id: user_info.user_id, notes },
            { headers: { Authorization: token, 'Content-Type': 'application/json' } }
        ).then(res => {
            const ok = res.data.status_code === 200;
            this.setState({ notes_saved: ok, notes_saving: false }, () => {
                if (ok) setTimeout(() => this.setState({ notes_saved: false }), 2000);
            });
        }).catch(() => this.setState({ notes_saving: false }));
    }

    open_chat = () => {
        const { client } = this.state;
        if (client) {
            this.props.history.push('/chat', { chat_id: client.chat_id });
        }
    }

    getInitials(name) {
        return name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
    }

    statusLabel(status) {
        const map = { started: 'En curso', accepted: 'Aceptado', completed: 'Completado', pending: 'Pendiente' };
        return map[status] || status;
    }

    statusClass(status) {
        const map = {
            started: 'lexone-status-active',
            accepted: 'lexone-status-active',
            completed: 'lexone-status-success',
            pending: 'lexone-status-pending',
        };
        return map[status] || 'lexone-status-pending';
    }

    render() {
        const { client, cases, notes, notes_saved, notes_saving } = this.state;
        if (!client) return null;

        return (
            <React.Fragment>
                <MetaDecorator title={`| ${client.name}`} description="Detalle de cliente" />
                <div className="container pt-5 pb-5">
                    <div className="d-flex align-items-center mb-4" style={{ gap: 12 }}>
                        <Link to="/tasker/clients" className="defaultColor font-sm">← Clientes</Link>
                        <h4 className="title fM mb-0">{client.name}</h4>
                    </div>

                    <div className="row">
                        <div className="col-md-8">
                            <div className="my-card p-4 mb-4">
                                <div className="d-flex align-items-center mb-3">
                                    <div className="lexone-avatar mr-3">{this.getInitials(client.name)}</div>
                                    <div>
                                        <h5 className="fM mb-2">{client.name}</h5>
                                        <Button size="small" onClick={this.open_chat} className="PrimaryBtn">
                                            Abrir chat
                                        </Button>
                                    </div>
                                </div>
                                <table className="w-100 font-sm">
                                    <tbody>
                                        <tr>
                                            <td className="pr-3 pb-2 lexone-text-muted" style={{ whiteSpace: 'nowrap' }}>Correo:</td>
                                            <td className="pb-2">{client.email}</td>
                                        </tr>
                                        <tr>
                                            <td className="pr-3 pb-2 lexone-text-muted" style={{ whiteSpace: 'nowrap' }}>Teléfono:</td>
                                            <td className="pb-2">{client.phone}</td>
                                        </tr>
                                        <tr>
                                            <td className="pr-3 pb-2 lexone-text-muted" style={{ whiteSpace: 'nowrap' }}>Dirección:</td>
                                            <td className="pb-2">{client.address}</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>

                            <div className="my-card p-4">
                                <h6 className="fM mb-3">Casos del cliente</h6>
                                {cases.length === 0 ? (
                                    <p className="lexone-empty-state">Sin casos registrados.</p>
                                ) : (
                                    <ul className="lexone-history-list">
                                        {cases.map(cas => (
                                            <li
                                                key={cas.case_id}
                                                className="lexone-history-item cursorPointer"
                                                onClick={() => this.props.history.push(`/tasker/cases/${cas.case_id}`)}
                                            >
                                                <div className="lexone-history-details">
                                                    <strong>{cas.reference_id}</strong>
                                                    <span className="lexone-history-specialty">
                                                        {(cas.description || '').substring(0, 80)}{cas.description && cas.description.length > 80 ? '…' : ''}
                                                    </span>
                                                    <span className="lexone-history-date">{cas.created_date}</span>
                                                </div>
                                                <span className={`lexone-status-badge ${this.statusClass(cas.status)}`}>
                                                    {this.statusLabel(cas.status)}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </div>

                        <div className="col-md-4 mt-4 mt-md-0">
                            <div className="my-card p-4">
                                <h6 className="fM mb-2">Notas privadas</h6>
                                <p className="font-sm lexone-text-muted mb-2">
                                    Solo tú puedes ver estas notas.
                                </p>
                                <textarea
                                    className="form-control mb-3"
                                    rows={10}
                                    placeholder="Agrega notas privadas sobre este cliente..."
                                    value={notes}
                                    onChange={e => this.setState({ notes: e.target.value })}
                                    style={{ resize: 'vertical', fontSize: '0.9rem' }}
                                />
                                <Button onClick={this.save_notes} className="PrimaryBtn" block loading={notes_saving}>
                                    {notes_saved ? '✓ Guardado' : 'Guardar notas'}
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            </React.Fragment>
        );
    }
}

export default ClientDetail;
