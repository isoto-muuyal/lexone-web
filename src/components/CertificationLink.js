import React, { Component } from 'react';
import axios from 'axios';
import i18next from 'i18next';

const SAFE = (url) => (/^https?:\/\//i.test(url || '') ? url : '');

/**
 * Buttons at the bottom of the login screens, links set by the admin (Admin → Configuración),
 * served by GET /app-config:
 *   - "Solicitar certificación"                         (certification_url, backlog #48)
 *   - "Solicitar Constancia de Situación Profesional"   (constancia_url, backlog #55)
 * Each button is hidden until its link is configured.
 */
class CertificationLink extends Component {
    state = { certification_url: '', constancia_url: '' };

    componentDidMount() {
        this.mounted = true;
        axios.get(`${process.env.REACT_APP_BASE_URL}/web/api/v1/app-config`)
            .then((res) => {
                if (!this.mounted || !res.data || res.data.status_code !== 200) return;
                this.setState({
                    certification_url: SAFE(res.data.certification_url),
                    constancia_url: SAFE(res.data.constancia_url),
                });
            })
            .catch(() => {});
    }

    componentWillUnmount() {
        this.mounted = false;
    }

    render() {
        const links = [
            [this.state.certification_url, 'LexOne Request Certification'],
            [this.state.constancia_url, 'LexOne Request Constancia'],
        ].filter(([url]) => url);
        if (links.length === 0) return null;
        return (
            <div className="text-center mt-3">
                {links.map(([url, label]) => (
                    <a key={label} href={url} target="_blank" rel="noopener noreferrer" className="ant-btn ant-btn-lg mb-2" style={{ width: '100%', whiteSpace: 'normal', height: 'auto' }}>
                        {i18next.t(label)}
                    </a>
                ))}
            </div>
        );
    }
}

export default CertificationLink;
