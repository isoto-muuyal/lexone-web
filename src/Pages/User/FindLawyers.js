import React, { Component } from 'react';
import axios from 'axios';
import i18next from 'i18next';
import Swal from 'sweetalert2';
import MetaDecorator from '../../components/MetaDecorator';

const Toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
    didOpen: (toast) => {
        toast.addEventListener('mouseenter', Swal.stopTimer)
        toast.addEventListener('mouseleave', Swal.resumeTimer)
    }
});

const getInitials = (name) => {
    if (!name) return '?';
    return name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
};

class FindLawyers extends Component {
    constructor(props) {
        super(props);
        this.state = {
            input: '',
            loading: false,
            messages: [],
            matches: [],
        };
        this.nextMessageId = 1;
        this.thinkingTimeout = null;
    }

    componentDidMount = () => {
        this.pushMessage('ai', i18next.t('LexOne Find Lawyers Intro Message'));
        const params = new URLSearchParams(this.props.location && this.props.location.search);
        const q = params.get('q') || '';
        if (q) {
            const history = this.mapHistory(this.state.messages);
            this.pushMessage('user', q);
            this.setState({ loading: true });
            this.sendToAgent(q, history).then(() => this.setState({ loading: false }))
                .catch(() => this.setState({ loading: false }));
        }
    }

    componentWillUnmount = () => {
        if (this.thinkingTimeout) clearTimeout(this.thinkingTimeout);
    }

    pushMessage = (role, text) => {
        const message = { id: this.nextMessageId++, role, text };
        this.setState((prev) => ({ messages: [...prev.messages, message] }));
    }

    // Maps our chat transcript (role: 'ai'|'user') to the {role: 'model'|'user', text}
    // shape the agent endpoint expects, so it can keep conversational context.
    mapHistory = (messages) => messages.map((m) => ({ role: m.role === 'ai' ? 'model' : 'user', text: m.text }));

    sendToAgent = (message, history) => {
        const url = `${process.env.REACT_APP_BASE_URL}/web/api/v1/lawyers/agent`;
        const location = (this.props.user_info && this.props.user_info.location) || '';
        return axios.post(url, { message, history, location }).then((res) => {
            if (res.data.status_code !== 200) {
                this.pushMessage('ai', i18next.t('LexOne Find Lawyers No Results'));
                return;
            }
            this.pushMessage('ai', res.data.reply);
            if (res.data.type === 'results') {
                const matches = (res.data.lawyers || []).map((l) => ({
                    lawyer: {
                        id: l.user_id,
                        name: l.name,
                        specialty: '',
                        rating: l.rating || '—',
                        location: l.location || '—',
                        price_range: '',
                        bio: l.about || '',
                        user_image: l.user_image,
                    },
                    reason: l.about || '',
                }));
                this.setState({ matches });
            }
        });
    }

    handleSend = () => {
        const query = this.state.input.trim();
        if (query === '' || this.state.loading) return;

        const history = this.mapHistory(this.state.messages);
        this.pushMessage('user', query);
        this.setState({ input: '', loading: true });

        this.sendToAgent(query, history)
            .then(() => this.setState({ loading: false }))
            .catch(() => {
                this.pushMessage('ai', i18next.t('LexOne Find Lawyers No Results'));
                this.setState({ loading: false });
            });
    }

    // Opens the lawyer's public profile, where the client can see availability and book.
    handleContact = (lawyer) => {
        const taskerId = lawyer.user_id || lawyer.id;
        if (!taskerId) {
            Toast.fire({ icon: 'info', title: `${i18next.t('LexOne Find Lawyers Demo Notice')} (${lawyer.name})` });
            return;
        }
        this.props.history.push(`/lawyers/${encodeURIComponent(taskerId)}`);
    }

    render() {
        const { input, loading, messages, matches } = this.state;
        return (
            <React.Fragment>
                <MetaDecorator title='| Find Lawyers' description="LexOne — search for lawyers by name, location or specialty." />
                <div className="lexone-home lexone-search-page">
                    <section className="container lexone-search-content">
                        <header className="lexone-search-header">
                            <h1>{i18next.t('LexOne Find Lawyers Title')}</h1>
                            <p>{i18next.t('LexOne Find Lawyers Subtitle')}</p>
                        </header>

                        <div className="lexone-card lexone-card-light lexone-chat-card">
                            <div className="lexone-chat-transcript">
                                {messages.map((m) => (
                                    <div key={m.id} className={`lexone-chat-bubble lexone-chat-${m.role}`}>
                                        {m.text}
                                    </div>
                                ))}
                                {loading && (
                                    <div className="lexone-chat-bubble lexone-chat-ai lexone-chat-thinking">
                                        {i18next.t('LexOne Find Lawyers Thinking')}
                                    </div>
                                )}
                            </div>
                            <div className="lexone-chat-input-row">
                                <input
                                    type="text"
                                    value={input}
                                    placeholder={i18next.t('LexOne Find Lawyers Placeholder')}
                                    onChange={(e) => this.setState({ input: e.target.value })}
                                    onKeyUp={(e) => { if (e.keyCode === 13) this.handleSend(); }}
                                    disabled={loading}
                                    maxLength="500"
                                />
                                <button
                                    type="button"
                                    className="lexone-btn lexone-btn-gold"
                                    onClick={this.handleSend}
                                    disabled={loading || input.trim() === ''}
                                >
                                    {i18next.t('LexOne Find Lawyers Send')}
                                </button>
                            </div>
                        </div>

                        {matches.length > 0 && (
                            <div className="lexone-search-results">
                                <h2>{i18next.t('LexOne Find Lawyers Results Title')}</h2>
                                <div className="lexone-lawyer-grid">
                                    {matches.map(({ lawyer, reason }) => (
                                        <article key={lawyer.id} className="lexone-card lexone-card-light lexone-lawyer-card">
                                            <div className="lexone-avatar lexone-avatar-md">
                                                {lawyer.user_image
                                                    ? <img src={lawyer.user_image} alt={lawyer.name} />
                                                    : <span>{getInitials(lawyer.name)}</span>
                                                }
                                            </div>
                                            <div className="lexone-lawyer-info">
                                                <h3>{lawyer.name}</h3>
                                                {lawyer.specialty && <span className="lexone-lawyer-specialty">{lawyer.specialty}</span>}
                                                <div className="lexone-lawyer-meta">
                                                    <span>★ {lawyer.rating}</span>
                                                    <span>{lawyer.location}</span>
                                                    {lawyer.price_range && <span>{lawyer.price_range}</span>}
                                                </div>
                                                {reason && <p className="lexone-lawyer-reason">{reason}</p>}
                                            </div>
                                            <button
                                                type="button"
                                                className="lexone-btn lexone-btn-gold lexone-btn-sm"
                                                onClick={() => this.handleContact(lawyer)}
                                            >
                                                {i18next.t('LexOne Cal View And Book')}
                                            </button>
                                        </article>
                                    ))}
                                </div>
                            </div>
                        )}
                    </section>
                </div>
            </React.Fragment>
        );
    }
}

export default FindLawyers;
