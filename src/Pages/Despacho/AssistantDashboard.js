import React, { Component } from 'react';
import FloatingInputs from '../../components/FloatingLabel';
import { Button, Upload, Modal } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import axios from 'axios';
import Swal from 'sweetalert2';
import MetaDecorator from '../../components/MetaDecorator';
import i18next from 'i18next';

const Toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
});

const SEAT_CAP = 10;

class AssistantDashboard extends Component {
    constructor(props) {
        super(props);
        this.state = {
            assistant: null,
            lawyers: [],
            add_modal: false,
            name: '',
            email: '',
            pin: '',
            areas_of_expertise: '',
            file_list: [],
            form_err: '',
            seat_price: '0',
            is_saving: false,
        };
    }

    componentDidMount = () => {
        const general_info = JSON.parse(localStorage.getItem('general_info') || '{}');
        this.setState({ seat_price: general_info.lawyer_seat_price || '0' });
        this.load_roster();
    };

    load_roster = () => {
        const config = { headers: { Authorization: localStorage.getItem('access_token') } };
        axios.get(`${process.env.REACT_APP_BASE_URL}/web/api/v1/despacho/roster`, config).then((res) => {
            if (res.data.status_code === 200) {
                this.setState({ assistant: res.data.assistant, lawyers: res.data.lawyers });
            } else if (res.data.status_code === 401) {
                localStorage.removeItem('access_token');
                localStorage.removeItem('user');
                this.props.history.push('/');
                window.location.reload(false);
            }
        });
    };

    open_add_modal = () => {
        this.setState({
            add_modal: true,
            name: '',
            email: '',
            pin: '',
            areas_of_expertise: '',
            file_list: [],
            form_err: '',
        });
    };

    close_add_modal = () => {
        this.setState({ add_modal: false });
    };

    submit_lawyer = () => {
        if (this.state.name.trim() === '' || this.state.email.trim() === '' || !/^\d{4}$/.test(this.state.pin)) {
            this.setState({ form_err: i18next.t('Invalid Params') });
            return;
        }

        const formData = new FormData();
        formData.append('name', this.state.name);
        formData.append('email', this.state.email);
        formData.append('pin', this.state.pin);
        this.state.areas_of_expertise.split(',').map((s) => s.trim()).filter((s) => s !== '').forEach((area) => {
            formData.append('areas_of_expertise', area);
        });
        this.state.file_list.forEach((file) => {
            formData.append('files', file);
        });

        this.setState({ is_saving: true });
        axios({
            method: 'post',
            url: `${process.env.REACT_APP_BASE_URL}/web/api/v1/despacho/addlawyer`,
            data: formData,
            headers: {
                'Content-Type': 'multipart/form-data',
                Authorization: localStorage.getItem('access_token'),
            },
        }).then((res) => {
            this.setState({ is_saving: false });
            if (res.data.status_code === 200) {
                Toast.fire({ icon: 'success', title: i18next.t('LexOne Lawyer Added') });
                this.setState({ add_modal: false });
                this.load_roster();
            } else if (res.data.status_code === 409) {
                this.setState({
                    form_err: `${i18next.t('LexOne Seat Limit Reached')} (${res.data.lawyer_seat_price || this.state.seat_price})`,
                });
            } else {
                this.setState({ form_err: res.data.message });
            }
        }).catch(() => {
            this.setState({ is_saving: false, form_err: i18next.t('Something went wrong') });
        });
    };

    render() {
        const { lawyers, add_modal } = this.state;
        const at_cap = lawyers.length >= SEAT_CAP;

        return (
            <React.Fragment>
                <MetaDecorator title="| Despacho Dashboard" description="LexOne Despacho Assistant Dashboard" />
                <div className="container">
                    <div className="my-5">
                        <div className="d-flex justify-content-between align-items-center mb-4">
                            <h4 className="fB mb-0">{i18next.t('LexOne Lawyer Roster')}</h4>
                            <Button className="PrimaryBtn" disabled={at_cap} onClick={this.open_add_modal}>
                                {i18next.t('LexOne Add Lawyer')}
                            </Button>
                        </div>

                        {at_cap && (
                            <p className="text-warning">
                                {i18next.t('LexOne Seat Limit Reached')} ({this.state.seat_price})
                            </p>
                        )}

                        <div className="border rounded">
                            {lawyers.length === 0 && (
                                <p className="p-4 mb-0">{i18next.t('LexOne No Lawyers Yet')}</p>
                            )}
                            {lawyers.map((lawyer) => (
                                <div key={lawyer.user_id} className="d-flex justify-content-between align-items-center p-3 border-bottom">
                                    <div>
                                        <div className="fM">{lawyer.name}</div>
                                        <div className="text-muted font-sm">{lawyer.email}</div>
                                        {lawyer.areas_of_expertise && lawyer.areas_of_expertise.length > 0 && (
                                            <div className="font-sm">{lawyer.areas_of_expertise.join(', ')}</div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <Modal
                    title={i18next.t('LexOne Add Lawyer')}
                    visible={add_modal}
                    onCancel={this.close_add_modal}
                    footer={null}
                >
                    <FloatingInputs labelName={i18next.t('Name')}>
                        <input type="text" placeholder=" " onChange={(e) => this.setState({ name: e.target.value })} value={this.state.name} maxLength="50" />
                    </FloatingInputs>
                    <FloatingInputs labelName={i18next.t('Email')}>
                        <input type="email" placeholder=" " onChange={(e) => this.setState({ email: e.target.value })} value={this.state.email} maxLength="100" />
                    </FloatingInputs>
                    <FloatingInputs labelName={i18next.t('LexOne 4 Digit Pin')}>
                        <input type="password" inputMode="numeric" maxLength="4" placeholder=" " onChange={(e) => this.setState({ pin: e.target.value.replace(/\D/g, '') })} value={this.state.pin} />
                    </FloatingInputs>
                    <FloatingInputs labelName={i18next.t('LexOne Areas Of Expertise')}>
                        <input type="text" placeholder=" " onChange={(e) => this.setState({ areas_of_expertise: e.target.value })} value={this.state.areas_of_expertise} maxLength="200" />
                    </FloatingInputs>

                    <Upload
                        beforeUpload={(file) => {
                            this.setState({ file_list: [...this.state.file_list, file] });
                            return false;
                        }}
                        onRemove={(file) => {
                            this.setState({ file_list: this.state.file_list.filter((f) => f.uid !== file.uid) });
                        }}
                        fileList={this.state.file_list}
                        multiple
                    >
                        <Button icon={<UploadOutlined />}>{i18next.t('LexOne Upload Credentials')}</Button>
                    </Upload>

                    <p className="text-danger mt-3">{this.state.form_err}</p>
                    <Button onClick={this.submit_lawyer} loading={this.state.is_saving} size="large" className="PrimaryBtn lg fM mt-3" block>
                        {i18next.t('Save')}
                    </Button>
                </Modal>
            </React.Fragment>
        );
    }
}

export default AssistantDashboard;
