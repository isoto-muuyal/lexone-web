import React, { Component } from 'react';
import axios from 'axios';
import i18next from 'i18next';

/**
 * "Solicitar certificación" button shown at the bottom of the login screens.
 * The link is set by the admin (Admin → Configuración) and served by GET /app-config.
 * Renders nothing until a link is configured.
 */
class CertificationLink extends Component {
    state = { url: '' };

    componentDidMount() {
        this.mounted = true;
        axios.get(`${process.env.REACT_APP_BASE_URL}/web/api/v1/app-config`)
            .then((res) => {
                const url = res.data && res.data.status_code === 200 ? res.data.certification_url : '';
                if (this.mounted && /^https?:\/\//i.test(url || '')) this.setState({ url });
            })
            .catch(() => {});
    }

    componentWillUnmount() {
        this.mounted = false;
    }

    render() {
        const { url } = this.state;
        if (!url) return null;
        return (
            <div className="text-center mt-3">
                <a href={url} target="_blank" rel="noopener noreferrer" className="ant-btn ant-btn-lg" style={{ width: '100%' }}>
                    {i18next.t('LexOne Request Certification')}
                </a>
            </div>
        );
    }
}

export default CertificationLink;
