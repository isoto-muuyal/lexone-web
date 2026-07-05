import React, { Component } from 'react';
import { Link } from 'react-router-dom';
import { Button, Drawer, Modal, Select } from 'antd';
import axios from 'axios';
import MetaDecorator from '../../../components/MetaDecorator';
import { isMockToken, MOCK_CASES, MOCK_CLIENTS } from '../../../utils/mockAuth';

const { Option } = Select;
const ACTIVITY_DESC_LIMIT = 300;

const truncate = (text, limit) => {
    if (!text || text.length <= limit) return text;
    return `${text.slice(0, limit).trim()}…`;
};

const DOCUMENT_TYPES = [
    'Contrato de Compraventa',
    'Poder Notarial General',
    'Poder Notarial Especial',
    'Contrato de Arrendamiento',
    'Escritura Pública',
    'Demanda Civil',
    'Contestación de Demanda',
    'Acuerdo de Divorcio',
    'Testamento',
    'Contrato de Prestación de Servicios',
    'Acta Constitutiva de Sociedad',
    'Convenio de Transacción',
    'Amparo Indirecto',
    'Recurso de Apelación',
    'Dictamen Jurídico',
    'Carta Poder',
    'Certificado de Antecedentes No Penales',
    'Contrato de Trabajo',
    'Acta de Nacimiento',
    'Licencia de Funcionamiento',
];

class CaseDetail extends Component {
    constructor(props) {
        super(props);
        this.state = {
            cas: null,
            client: null,
            documents: [],
            activities: [],
            is_mock: false,
            upload_modal: false,
            upload_type: null,
            upload_file: null,
            upload_file_name: '',
            activity_drawer: false,
            selected_activity: null,
            activity_form: false,
            new_activity_desc: '',
            new_activity_date: '',
            new_activity_status: 'en_progreso',
            activity_saving: false,
            colleagues: [],
            assign_selection: [],
            assign_saving: false,
            assign_msg: '',
        };
        this.file_input_ref = React.createRef();
    }

    get_tasker_id() {
        const user = JSON.parse(localStorage.getItem('user') || 'null');
        return user ? user.user_id : null;
    }

    componentDidMount() {
        const { case_id } = this.props.match.params;
        if (isMockToken(localStorage.getItem('access_token'))) {
            this.setState({ is_mock: true });
            const cas = MOCK_CASES.find(c => c.case_id === case_id);
            if (cas) {
                const client = MOCK_CLIENTS.find(c => c.client_id === cas.client_id);
                let documents;
                try {
                    const saved = localStorage.getItem(`mock_docs_${case_id}`);
                    documents = saved ? JSON.parse(saved) : [...cas.documents];
                } catch {
                    documents = [...cas.documents];
                }
                let activities;
                try {
                    const savedActs = localStorage.getItem(`mock_acts_${case_id}`);
                    activities = savedActs ? JSON.parse(savedActs) : [...(cas.activities || [])];
                } catch {
                    activities = [...(cas.activities || [])];
                }
                this.setState({ cas, client, documents, activities });
            }
            return;
        }
        this.load_case();
        this.load_colleagues();
        this.load_activities();
    }

    auth_config() {
        return { headers: { Authorization: localStorage.getItem('access_token') } };
    }

    load_case = () => {
        const tasker_id = this.get_tasker_id();
        const { case_id } = this.props.match.params;
        axios.get(`${process.env.REACT_APP_BASE_URL}/web/api/v1/tasker/cases/${tasker_id}/${case_id}`, this.auth_config()).then((res) => {
            if (res.data.status_code === 200) {
                this.setState({
                    cas: res.data.case,
                    documents: res.data.case.documents,
                    activities: res.data.case.activities || [],
                    assign_selection: (res.data.case.assigned_tasker_ids || []).filter((id) => id !== tasker_id),
                });
            }
        });
    };

    load_activities = () => {
        const { case_id } = this.props.match.params;
        const tasker_id = this.get_tasker_id();
        axios.get(`${process.env.REACT_APP_BASE_URL}/web/api/v1/tasker/cases/${case_id}/activities?tasker_id=${tasker_id}`, this.auth_config())
            .then((res) => {
                if (res.data && res.data.status_code === 200) {
                    this.setState({ activities: res.data.activities });
                }
            }).catch(() => {});
    };

    load_colleagues = () => {
        const tasker_id = this.get_tasker_id();
        axios.get(`${process.env.REACT_APP_BASE_URL}/web/api/v1/tasker/cases/${tasker_id}/colleagues`, this.auth_config()).then((res) => {
            if (res.data.status_code === 200) {
                this.setState({ colleagues: res.data.colleagues });
            }
        });
    };

    save_assignment = () => {
        const tasker_id = this.get_tasker_id();
        const { cas, assign_selection } = this.state;
        const config = {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                Authorization: localStorage.getItem('access_token'),
            },
        };
        const params = new URLSearchParams();
        params.append('tasker_id', tasker_id);
        assign_selection.forEach((id) => params.append('assigned_tasker_ids', id));

        this.setState({ assign_saving: true, assign_msg: '' });
        axios.post(`${process.env.REACT_APP_BASE_URL}/web/api/v1/tasker/cases/${cas.case_id}/assign`, params, config).then((res) => {
            this.setState({ assign_saving: false });
            if (res.data.status_code === 200) {
                this.setState({ cas: res.data.case, assign_msg: 'Caso compartido correctamente.' });
            } else {
                this.setState({ assign_msg: res.data.message });
            }
        }).catch(() => this.setState({ assign_saving: false }));
    };

    open_upload = () => {
        this.setState({ upload_modal: true, upload_type: null, upload_file: null, upload_file_name: '' });
    }

    close_upload = () => {
        this.setState({ upload_modal: false });
    }

    on_file_change = (e) => {
        const file = e.target.files[0];
        if (file) {
            this.setState({ upload_file: file, upload_file_name: file.name });
        }
    }

    confirm_upload = () => {
        const { is_mock, cas, documents, upload_type, upload_file, upload_file_name } = this.state;
        if (!upload_type || !upload_file_name) return;

        if (is_mock) {
            const same_type = documents.filter(d => d.type === upload_type);
            const next_version = same_type.length > 0
                ? Math.max(...same_type.map(d => d.version)) + 1
                : 1;

            const new_doc = {
                doc_id: `doc-${cas.case_id}-${Date.now()}`,
                name: upload_type,
                type: upload_type,
                version: next_version,
                date: new Date().toISOString().split('T')[0],
                file_name: upload_file_name,
            };

            const new_docs = [...documents, new_doc];
            localStorage.setItem(`mock_docs_${cas.case_id}`, JSON.stringify(new_docs));
            this.setState({ documents: new_docs, upload_modal: false });
            return;
        }

        const tasker_id = this.get_tasker_id();
        const formData = new FormData();
        formData.append('tasker_id', tasker_id);
        formData.append('doc_type', upload_type);
        formData.append('file', upload_file);
        const config = {
            headers: {
                'Content-Type': 'multipart/form-data',
                Authorization: localStorage.getItem('access_token'),
            },
        };
        axios.post(`${process.env.REACT_APP_BASE_URL}/web/api/v1/tasker/cases/${cas.case_id}/documents`, formData, config).then((res) => {
            if (res.data.status_code === 200) {
                this.setState({ documents: [...documents, res.data.document], upload_modal: false });
            }
        });
    }

    open_activity = (activity) => {
        this.setState({ activity_drawer: true, selected_activity: activity });
    }

    close_activity = () => {
        this.setState({ activity_drawer: false });
    }

    toggle_activity_form = () => {
        this.setState(s => ({
            activity_form: !s.activity_form,
            new_activity_desc: '',
            new_activity_date: '',
            new_activity_status: 'en_progreso',
        }));
    }

    create_activity = () => {
        const { is_mock, cas, activities, new_activity_desc, new_activity_date, new_activity_status } = this.state;
        if (!new_activity_desc.trim()) return;

        if (is_mock) {
            const new_act = {
                activity_id: `act-${cas.case_id}-${Date.now()}`,
                description: new_activity_desc.trim(),
                date: new_activity_date || new Date().toISOString().split('T')[0],
                status: new_activity_status,
                category: '',
                type: '',
                notes: '',
            };
            const updated = [...activities, new_act];
            localStorage.setItem(`mock_acts_${cas.case_id}`, JSON.stringify(updated));
            this.setState({ activities: updated, activity_form: false, new_activity_desc: '', new_activity_date: '', new_activity_status: 'en_progreso' });
            return;
        }

        const { case_id } = this.props.match.params;
        const config = { headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: localStorage.getItem('access_token') } };
        const params = new URLSearchParams();
        params.append('description', new_activity_desc.trim());
        if (new_activity_date) params.append('date', new_activity_date);
        params.append('status', new_activity_status);
        params.append('tasker_id', this.get_tasker_id());

        this.setState({ activity_saving: true });
        axios.post(`${process.env.REACT_APP_BASE_URL}/web/api/v1/tasker/cases/${case_id}/activities`, params, config)
            .then(res => {
                this.setState({ activity_saving: false });
                if (res.data.status_code === 200) {
                    this.setState({ activities: [...activities, res.data.activity], activity_form: false, new_activity_desc: '', new_activity_date: '', new_activity_status: 'en_progreso' });
                }
            }).catch(() => this.setState({ activity_saving: false }));
    }

    activityStatusLabel(status) {
        const map = { en_progreso: 'En progreso', pausada: 'Pausada', completada: 'Completada', cancelada: 'Cancelada' };
        return map[status] || status;
    }

    activityStatusClass(status) {
        const map = { en_progreso: 'lexone-status-active', pausada: 'lexone-status-pending', completada: 'lexone-status-success', cancelada: 'lexone-status-muted' };
        return map[status] || 'lexone-status-pending';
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
        const {
            cas, client, documents, activities, is_mock, upload_modal, upload_type, upload_file_name,
            activity_drawer, selected_activity, activity_form, new_activity_desc, new_activity_date,
            new_activity_status, activity_saving, colleagues, assign_selection, assign_saving, assign_msg,
        } = this.state;
        if (!cas) return null;

        return (
            <React.Fragment>
                <MetaDecorator title={`| Caso ${cas.reference_id}`} description="Detalle del caso" />
                <div className="container pt-5 pb-5">
                    <div className="d-flex align-items-center mb-4" style={{ gap: 12, flexWrap: 'wrap' }}>
                        <Link to="/tasker/cases" className="defaultColor font-sm">← Casos</Link>
                        <h4 className="title fM mb-0">Caso {cas.reference_id}</h4>
                        <span className={`lexone-status-badge ${this.statusClass(cas.status)}`}>
                            {this.statusLabel(cas.status)}
                        </span>
                    </div>

                    <div className="row">
                        {/* Left: case info + client */}
                        <div className="col-md-4 mb-4">
                            <div className="my-card p-4 mb-4">
                                <h6 className="fM mb-3">Información del caso</h6>
                                <table className="w-100 font-sm">
                                    <tbody>
                                        <tr>
                                            <td className="pr-3 pb-2 lexone-text-muted" style={{ whiteSpace: 'nowrap' }}>ID:</td>
                                            <td className="pb-2 fM">{cas.reference_id}</td>
                                        </tr>
                                        <tr>
                                            <td className="pr-3 pb-2 lexone-text-muted" style={{ whiteSpace: 'nowrap' }}>Apertura:</td>
                                            <td className="pb-2">{cas.created_date}</td>
                                        </tr>
                                        <tr>
                                            <td className="pr-3 pb-2 lexone-text-muted" style={{ whiteSpace: 'nowrap' }}>Estado:</td>
                                            <td className="pb-2">
                                                <span className={`lexone-status-badge ${this.statusClass(cas.status)}`}>
                                                    {this.statusLabel(cas.status)}
                                                </span>
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>
                                <hr style={{ borderColor: '#eee', margin: '12px 0' }} />
                                <p className="font-sm mb-0" style={{ color: '#444', lineHeight: 1.7 }}>
                                    {cas.description}
                                </p>
                            </div>

                            {is_mock && client && (
                                <div className="my-card p-4 mb-4">
                                    <h6 className="fM mb-3">Cliente</h6>
                                    <table className="w-100 font-sm">
                                        <tbody>
                                            <tr>
                                                <td className="pr-3 pb-2 lexone-text-muted" style={{ whiteSpace: 'nowrap' }}>Nombre:</td>
                                                <td className="pb-2">
                                                    <Link to={`/tasker/clients/${client.client_id}`} className="defaultColor">
                                                        {client.name}
                                                    </Link>
                                                </td>
                                            </tr>
                                            <tr>
                                                <td className="pr-3 pb-2 lexone-text-muted" style={{ whiteSpace: 'nowrap' }}>Correo:</td>
                                                <td className="pb-2">{client.email}</td>
                                            </tr>
                                            <tr>
                                                <td className="pr-3 pb-2 lexone-text-muted" style={{ whiteSpace: 'nowrap' }}>Tel:</td>
                                                <td className="pb-2">{client.phone}</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                            )}

                            {!is_mock && cas.client_name && (
                                <div className="my-card p-4 mb-4">
                                    <h6 className="fM mb-3">Cliente</h6>
                                    <p className="font-sm mb-0">{cas.client_name}</p>
                                </div>
                            )}

                            {!is_mock && colleagues.length > 0 && (
                                <div className="my-card p-4">
                                    <h6 className="fM mb-3">Compartir con colegas</h6>
                                    <Select
                                        mode="multiple"
                                        style={{ width: '100%' }}
                                        placeholder="Selecciona colegas del despacho"
                                        value={assign_selection}
                                        onChange={(vals) => this.setState({ assign_selection: vals, assign_msg: '' })}
                                        getPopupContainer={trigger => trigger.parentNode}
                                    >
                                        {colleagues.map(c => (
                                            <Option key={c.user_id} value={c.user_id}>{c.name}</Option>
                                        ))}
                                    </Select>
                                    <Button
                                        onClick={this.save_assignment}
                                        className="PrimaryBtn mt-3"
                                        loading={assign_saving}
                                        block
                                    >
                                        Guardar
                                    </Button>
                                    {assign_msg && <p className="font-sm mt-2 mb-0">{assign_msg}</p>}
                                </div>
                            )}
                        </div>

                        {/* Right: documents */}
                        <div className="col-md-8 mb-4">
                            <div className="my-card p-4">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <h6 className="fM mb-0">Documentos</h6>
                                    <Button onClick={this.open_upload} className="PrimaryBtn">
                                        + Subir documento
                                    </Button>
                                </div>

                                {documents.length === 0 ? (
                                    <p className="lexone-empty-state">Sin documentos adjuntos.</p>
                                ) : (
                                    <div className="lexone-doc-list">
                                        {documents.map(doc => (
                                            <div key={doc.doc_id} className="lexone-doc-item">
                                                <div className="lexone-doc-icon">📄</div>
                                                <div className="lexone-doc-details">
                                                    <strong>{doc.type}</strong>
                                                    <span className="lexone-doc-filename">{doc.file_name}</span>
                                                    <span className="lexone-doc-date">{doc.date}</span>
                                                </div>
                                                <span className="lexone-doc-version">v{doc.version}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="my-card p-4 mt-4">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <h6 className="fM mb-0">Actividades</h6>
                                    <Button onClick={this.toggle_activity_form} className="PrimaryBtn">
                                        {activity_form ? 'Cancelar' : '+ Nueva actividad'}
                                    </Button>
                                </div>

                                {activity_form && (
                                    <div className="my-card p-3 mb-4" style={{ background: 'rgba(10,33,77,0.04)' }}>
                                        <div className="mb-3">
                                            <label className="d-block mb-1 font-sm fM">Descripción</label>
                                            <textarea
                                                className="form-control font-sm"
                                                rows={3}
                                                value={new_activity_desc}
                                                onChange={e => this.setState({ new_activity_desc: e.target.value })}
                                                placeholder="Descripción breve de la actividad..."
                                            />
                                        </div>
                                        <div className="d-flex mb-3" style={{ gap: 12, flexWrap: 'wrap' }}>
                                            <div className="flex-fill">
                                                <label className="d-block mb-1 font-sm fM">Fecha</label>
                                                <input
                                                    type="date"
                                                    className="form-control font-sm"
                                                    value={new_activity_date}
                                                    onChange={e => this.setState({ new_activity_date: e.target.value })}
                                                />
                                            </div>
                                            <div className="flex-fill">
                                                <label className="d-block mb-1 font-sm fM">Estado</label>
                                                <Select
                                                    style={{ width: '100%' }}
                                                    value={new_activity_status}
                                                    onChange={val => this.setState({ new_activity_status: val })}
                                                    getPopupContainer={trigger => trigger.parentNode}
                                                >
                                                    <Option value="en_progreso">En progreso</Option>
                                                    <Option value="pausada">Pausada</Option>
                                                    <Option value="completada">Completada</Option>
                                                    <Option value="cancelada">Cancelada</Option>
                                                </Select>
                                            </div>
                                        </div>
                                        <div className="d-flex justify-content-end">
                                            <Button
                                                onClick={this.create_activity}
                                                className="PrimaryBtn"
                                                loading={activity_saving}
                                                disabled={!new_activity_desc.trim()}
                                            >
                                                Guardar
                                            </Button>
                                        </div>
                                    </div>
                                )}

                                {activities.length === 0 ? (
                                    <p className="lexone-empty-state">Sin actividades registradas.</p>
                                ) : (
                                    <div className="lexone-case-table-wrap">
                                        <table className="lexone-case-table">
                                            <thead>
                                                <tr>
                                                    <th>Fecha</th>
                                                    <th>Estado</th>
                                                    <th>Descripción</th>
                                                    {activities[0] && activities[0].category !== undefined && <th>Categoría</th>}
                                                    {activities[0] && activities[0].notes !== undefined && <th>Notas</th>}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {activities.map(activity => (
                                                    <tr
                                                        key={activity.activity_id || activity._id}
                                                        className="lexone-activity-row"
                                                        onClick={() => this.open_activity(activity)}
                                                    >
                                                        <td style={{ whiteSpace: 'nowrap' }}>{activity.date}</td>
                                                        <td>
                                                            <span className={`lexone-status-badge ${this.activityStatusClass(activity.status)}`}>
                                                                {this.activityStatusLabel(activity.status)}
                                                            </span>
                                                        </td>
                                                        <td className="lexone-case-desc">
                                                            {truncate(activity.description, ACTIVITY_DESC_LIMIT)}
                                                        </td>
                                                        {activity.category !== undefined && <td>{activity.category}</td>}
                                                        {activity.notes !== undefined && (
                                                            <td className="lexone-case-desc">
                                                                {truncate(activity.notes, ACTIVITY_DESC_LIMIT)}
                                                            </td>
                                                        )}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                <Drawer
                    title={selected_activity ? (selected_activity.category || 'Actividad') : 'Actividad'}
                    placement="right"
                    onClose={this.close_activity}
                    visible={activity_drawer}
                    width={420}
                >
                    {selected_activity && (
                        <div className="font-sm">
                            <table className="w-100 mb-4">
                                <tbody>
                                    <tr>
                                        <td className="pr-3 pb-2 lexone-text-muted" style={{ whiteSpace: 'nowrap' }}>Fecha:</td>
                                        <td className="pb-2">{selected_activity.date}</td>
                                    </tr>
                                    <tr>
                                        <td className="pr-3 pb-2 lexone-text-muted" style={{ whiteSpace: 'nowrap' }}>Estado:</td>
                                        <td className="pb-2">
                                            <span className={`lexone-status-badge ${this.activityStatusClass(selected_activity.status)}`}>
                                                {this.activityStatusLabel(selected_activity.status)}
                                            </span>
                                        </td>
                                    </tr>
                                    {selected_activity.category && (
                                        <tr>
                                            <td className="pr-3 pb-2 lexone-text-muted" style={{ whiteSpace: 'nowrap' }}>Categoría:</td>
                                            <td className="pb-2">{selected_activity.category}</td>
                                        </tr>
                                    )}
                                    {selected_activity.type && (
                                        <tr>
                                            <td className="pr-3 pb-2 lexone-text-muted" style={{ whiteSpace: 'nowrap' }}>Tipo:</td>
                                            <td className="pb-2">{selected_activity.type}</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>

                            <h6 className="fM mb-2">Descripción</h6>
                            <p style={{ lineHeight: 1.7, color: '#444' }}>{selected_activity.description}</p>

                            {selected_activity.notes !== undefined && (
                                <React.Fragment>
                                    <h6 className="fM mb-2 mt-4">Notas</h6>
                                    <p style={{ lineHeight: 1.7, color: '#444' }}>{selected_activity.notes || 'Sin notas.'}</p>
                                </React.Fragment>
                            )}
                        </div>
                    )}
                </Drawer>

                <Modal
                    title="Subir documento"
                    visible={upload_modal}
                    onCancel={this.close_upload}
                    footer={null}
                    centered
                >
                    <div className="mb-3">
                        <label className="d-block mb-1 font-sm fM">Tipo de documento</label>
                        <Select
                            style={{ width: '100%' }}
                            placeholder="Selecciona el tipo de documento"
                            value={upload_type}
                            onChange={val => this.setState({ upload_type: val })}
                            showSearch
                            getPopupContainer={trigger => trigger.parentNode}
                        >
                            {DOCUMENT_TYPES.map(t => (
                                <Option key={t} value={t}>{t}</Option>
                            ))}
                        </Select>
                    </div>

                    <div className="mb-4">
                        <label className="d-block mb-1 font-sm fM">Archivo</label>
                        <div className="lexone-file-input-wrap">
                            <Button
                                onClick={() => this.file_input_ref.current.click()}
                                className="SecondaryBtn"
                            >
                                Seleccionar archivo
                            </Button>
                            <span className="lexone-file-name ml-2 font-sm">
                                {upload_file_name || 'Ningún archivo seleccionado'}
                            </span>
                            <input
                                ref={this.file_input_ref}
                                type="file"
                                style={{ display: 'none' }}
                                onChange={this.on_file_change}
                            />
                        </div>
                    </div>

                    <div className="d-flex justify-content-end" style={{ gap: 8 }}>
                        <Button onClick={this.close_upload}>Cancelar</Button>
                        <Button
                            onClick={this.confirm_upload}
                            className="PrimaryBtn"
                            disabled={!upload_type || !upload_file_name}
                        >
                            Subir
                        </Button>
                    </div>
                </Modal>
            </React.Fragment>
        );
    }
}

export default CaseDetail;
