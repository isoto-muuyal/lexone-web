import React, { Component } from 'react';
import { Link } from 'react-router-dom';
import { Button, Modal, Input } from 'antd';
import axios from 'axios';
import MetaDecorator from '../../../components/MetaDecorator';
import { isMockToken, MOCK_CASES } from '../../../utils/mockAuth';

class CaseList extends Component {
    constructor(props) {
        super(props);
        this.state = {
            cases: [],
            loading: false,
            create_modal: false,
            client_name: '',
            reference_id: '',
            description: '',
            create_err: '',
        };
    }

    componentDidMount() {
        if (isMockToken(localStorage.getItem('access_token'))) {
            this.setState({ cases: MOCK_CASES });
            return;
        }
        this.load_cases();
    }

    get_tasker_id() {
        const user = JSON.parse(localStorage.getItem('user') || 'null');
        return user ? user.user_id : null;
    }

    load_cases = () => {
        const tasker_id = this.get_tasker_id();
        if (!tasker_id) return;
        const config = { headers: { Authorization: localStorage.getItem('access_token') } };
        this.setState({ loading: true });
        axios.get(`${process.env.REACT_APP_BASE_URL}/web/api/v1/tasker/cases/${tasker_id}`, config).then((res) => {
            this.setState({ loading: false });
            if (res.data.status_code === 200) {
                this.setState({ cases: res.data.cases });
            }
        }).catch(() => this.setState({ loading: false }));
    };

    open_create = () => {
        this.setState({ create_modal: true, client_name: '', reference_id: '', description: '', create_err: '' });
    };

    close_create = () => {
        this.setState({ create_modal: false });
    };

    submit_create = () => {
        const { client_name, reference_id, description } = this.state;
        if (reference_id.trim() === '') {
            this.setState({ create_err: 'El identificador del caso es obligatorio.' });
            return;
        }
        const tasker_id = this.get_tasker_id();
        const config = {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                Authorization: localStorage.getItem('access_token'),
            },
        };
        const params = new URLSearchParams();
        params.append('tasker_id', tasker_id);
        params.append('reference_id', reference_id);
        params.append('client_name', client_name);
        params.append('description', description);

        axios.post(`${process.env.REACT_APP_BASE_URL}/web/api/v1/tasker/cases`, params, config).then((res) => {
            if (res.data.status_code === 200) {
                this.setState({ create_modal: false });
                this.load_cases();
            } else {
                this.setState({ create_err: res.data.message });
            }
        });
    };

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
        const { cases, create_modal, client_name, reference_id, description, create_err } = this.state;
        return (
            <React.Fragment>
                <MetaDecorator title="| Casos" description="Lista de casos" />
                <div className="container pt-5 pb-5">
                    <div className="d-flex justify-content-between align-items-center mb-4">
                        <h4 className="title fM mb-0">Mis Casos</h4>
                        <div className="d-flex align-items-center" style={{ gap: 16 }}>
                            <Button onClick={this.open_create} className="PrimaryBtn">+ Nuevo caso</Button>
                            <Link to="/tasker" className="defaultColor font-sm">← Dashboard</Link>
                        </div>
                    </div>

                    {cases.length === 0 ? (
                        <p className="lexone-empty-state">No hay casos registrados.</p>
                    ) : (
                        <div className="my-card p-0 overflow-hidden">
                            <div className="lexone-case-table-wrap">
                                <table className="lexone-case-table">
                                    <thead>
                                        <tr>
                                            <th>ID</th>
                                            <th>Cliente</th>
                                            <th>Descripción</th>
                                            <th>Estado</th>
                                            <th>Documentos</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {cases.map(cas => (
                                            <tr key={cas.case_id}>
                                                <td>
                                                    <Link
                                                        to={`/tasker/cases/${cas.case_id}`}
                                                        className="fM"
                                                        style={{ color: '#0A214D' }}
                                                    >
                                                        {cas.reference_id}
                                                    </Link>
                                                </td>
                                                <td>
                                                    {cas.client_id ? (
                                                        <Link to={`/tasker/clients/${cas.client_id}`} className="defaultColor">
                                                            {cas.client_name}
                                                        </Link>
                                                    ) : (cas.client_name || '—')}
                                                </td>
                                                <td className="lexone-case-desc">
                                                    {(cas.description || '').substring(0, 90)}…
                                                </td>
                                                <td>
                                                    <span className={`lexone-status-badge ${this.statusClass(cas.status)}`}>
                                                        {this.statusLabel(cas.status)}
                                                    </span>
                                                </td>
                                                <td>
                                                    <Link
                                                        to={`/tasker/cases/${cas.case_id}`}
                                                        className="defaultColor"
                                                    >
                                                        {(cas.documents || []).length} doc(s)
                                                    </Link>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>

                <Modal
                    title="Nuevo caso"
                    visible={create_modal}
                    onCancel={this.close_create}
                    footer={null}
                    centered
                >
                    <div className="mb-3">
                        <label className="d-block mb-1 font-sm fM">Identificador del caso</label>
                        <Input
                            placeholder="CASO-2026-003"
                            value={reference_id}
                            onChange={(e) => this.setState({ reference_id: e.target.value })}
                        />
                    </div>
                    <div className="mb-3">
                        <label className="d-block mb-1 font-sm fM">Nombre del cliente</label>
                        <Input
                            placeholder="Nombre completo"
                            value={client_name}
                            onChange={(e) => this.setState({ client_name: e.target.value })}
                        />
                    </div>
                    <div className="mb-4">
                        <label className="d-block mb-1 font-sm fM">Descripción</label>
                        <Input.TextArea
                            rows={4}
                            placeholder="Describe el caso"
                            value={description}
                            onChange={(e) => this.setState({ description: e.target.value })}
                        />
                    </div>
                    <p className="text-danger">{create_err}</p>
                    <div className="d-flex justify-content-end" style={{ gap: 8 }}>
                        <Button onClick={this.close_create}>Cancelar</Button>
                        <Button onClick={this.submit_create} className="PrimaryBtn">Crear caso</Button>
                    </div>
                </Modal>
            </React.Fragment>
        );
    }
}

export default CaseList;
