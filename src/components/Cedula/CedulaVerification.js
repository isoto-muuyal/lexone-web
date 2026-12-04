// Cédula profesional verification step, shared by lawyer sign-up, law office sign-up and
// "add member" (lawyer). Uploads the PDF with the name typed in the parent form to
// POST /web/api/v1/cedula/verify; the API reads the number, checks SEP and compares the name.
// On success the parent receives the verification token (valid 1 hour) and sends it as
// `cedula_token` with the sign-up request. Contract: LexOneWeb-API/CedulaVerification.md
//
// Props:
//   name        full name to verify (from the parent form)
//   token       current token (controlled by the parent; null when not verified)
//   onVerified  (token, cedula) => void
//   onReset     () => void   called when the user picks another file
import React, { useState } from 'react';
import axios from 'axios';
import i18next from 'i18next';
import { Button, Upload } from 'antd';
import { UploadOutlined, CheckCircleFilled } from '@ant-design/icons';

const MAX_PDF_BYTES = 5 * 1024 * 1024;

const ERROR_TEXT = {
    CEDULA_NUMBER_MISMATCH: 'LexOne Cedula Number Mismatch',
    CEDULA_NOT_FOUND: 'LexOne Cedula Not Found',
    CEDULA_NOT_LAW_PROFESSION: 'LexOne Cedula Not Law',
    CEDULA_ALREADY_REGISTERED: 'LexOne Cedula Already Registered',
    CEDULA_FILE_INVALID: 'LexOne Cedula File Invalid',
    CEDULA_FILE_TOO_LARGE: 'LexOne Cedula File Invalid',
    CEDULA_NUMBER_INVALID: 'LexOne Cedula Number Invalid',
    CEDULA_TOO_MANY_ATTEMPTS: 'LexOne Cedula Too Many',
    CEDULA_SERVICE_UNAVAILABLE: 'LexOne Cedula Service Unavailable',
};

export function cedulaErrorText(data) {
    if (!data) return i18next.t('LexOne Cedula Service Unavailable');
    if (data.error_code === 'CEDULA_NAME_MISMATCH') {
        const holder = data.cedula && data.cedula.nombre_completo ? ` ${data.cedula.nombre_completo}` : '';
        return `${i18next.t('LexOne Cedula Name Mismatch')}${holder}`;
    }
    if (data.error_code === 'CEDULA_REQUIRED' || data.error_code === 'CEDULA_TOKEN_INVALID') {
        return i18next.t('LexOne Cedula Required');
    }
    if (ERROR_TEXT[data.error_code]) return i18next.t(ERROR_TEXT[data.error_code]);
    return data.message || i18next.t('LexOne Cedula Service Unavailable');
}

function CedulaVerification({ name, token, onVerified, onReset }) {
    const [file, setFile] = useState(null);
    const [askNumber, setAskNumber] = useState(false);
    const [number, setNumber] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [cedula, setCedula] = useState(null);

    const pickFile = (picked) => {
        const isPdf = picked.type === 'application/pdf' || /\.pdf$/i.test(picked.name || '');
        if (!isPdf || picked.size > MAX_PDF_BYTES) {
            setError(i18next.t('LexOne Cedula File Invalid'));
            return false;
        }
        setFile(picked);
        setError('');
        setCedula(null);
        setAskNumber(false);
        setNumber('');
        if (onReset) onReset();
        return false; // keep the file in memory; uploaded on "Verify"
    };

    const verify = async () => {
        if (!name || name.trim().length < 3) {
            setError(i18next.t('LexOne Cedula Name First'));
            return;
        }
        if (!file) {
            setError(i18next.t('LexOne Cedula File Invalid'));
            return;
        }
        if (askNumber && !/^\d{4,10}$/.test(number)) {
            setError(i18next.t('LexOne Cedula Number Invalid'));
            return;
        }
        const formData = new FormData();
        formData.append('file', file);
        formData.append('name', name.trim());
        if (askNumber) formData.append('cedula_number', number);

        setLoading(true);
        setError('');
        try {
            const res = await axios.post(`${process.env.REACT_APP_BASE_URL}/web/api/v1/cedula/verify`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
                timeout: 45000,
            });
            const data = res.data || {};
            if (data.status_code === 200 && data.verification_token) {
                setCedula(data.cedula);
                onVerified(data.verification_token, data.cedula);
            } else if (data.error_code === 'CEDULA_NUMBER_NOT_FOUND') {
                setAskNumber(true);
                setError(i18next.t('LexOne Cedula Number Hint'));
            } else {
                setError(cedulaErrorText(data));
            }
        } catch (requestError) {
            console.error('cedula verification failed', requestError);
            setError(i18next.t('LexOne Cedula Service Unavailable'));
        } finally {
            setLoading(false);
        }
    };

    if (token && cedula) {
        return (
            <div className="border rounded p-3 mb-3">
                <div className="fM" style={{ color: '#10AB81' }}>
                    <CheckCircleFilled /> {i18next.t('LexOne Cedula Verified')}
                </div>
                <div className="font-sm mt-1">{cedula.nombre_completo}</div>
                <div className="font-sm">{i18next.t('LexOne Cedula')}: {cedula.numero}</div>
                <div className="font-sm text-muted">{cedula.profesion}</div>
                <div className="font-sm text-muted">{cedula.institucion}</div>
            </div>
        );
    }

    return (
        <div className="border rounded p-3 mb-3">
            <div className="fM mb-1">{i18next.t('LexOne Cedula')}</div>
            <p className="font-sm txtClr mb-2">{i18next.t('LexOne Cedula Intro')}</p>
            <Upload
                accept="application/pdf,.pdf"
                beforeUpload={pickFile}
                onRemove={() => { setFile(null); setCedula(null); if (onReset) onReset(); }}
                fileList={file ? [{ uid: '-1', name: file.name, status: 'done' }] : []}
            >
                <Button icon={<UploadOutlined />}>{i18next.t('LexOne Cedula Pick PDF')}</Button>
            </Upload>
            {askNumber && (
                <input
                    className="form-control mt-2"
                    type="text"
                    inputMode="numeric"
                    maxLength="10"
                    placeholder={i18next.t('LexOne Cedula Number')}
                    value={number}
                    onChange={(e) => setNumber(e.target.value.replace(/\D/g, ''))}
                />
            )}
            {error && <p className="text-danger font-sm mt-2 mb-0">{error}</p>}
            <Button className="mt-2" type="primary" ghost loading={loading} disabled={!file} onClick={verify}>
                {i18next.t('LexOne Cedula Verify')}
            </Button>
        </div>
    );
}

export default CedulaVerification;
