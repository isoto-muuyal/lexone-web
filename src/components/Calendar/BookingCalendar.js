import React, { Component } from 'react';
import { Button, Input, Radio } from 'antd';
import axios from 'axios';
import i18next from 'i18next';
import { dayKey, calendarMoment, availableSlots, bookAppointment } from '../../utils/calendar';

const DAYS_SHOWN = 21;

function sessionUser() {
    const user = JSON.parse(localStorage.getItem('user') || 'null');
    return user && localStorage.getItem('access_token') ? user : null;
}

function nextDays(count) {
    const today = new Date();
    return Array.from({ length: count }, (_, i) => dayKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() + i)));
}

/**
 * Client books a lawyer: day strip, slots (green available / grey booked / blue selected),
 * online or in person, notes. Same endpoints and rules as iOS LawyerAvailabilityPage.
 */
class BookingCalendar extends Component {
    constructor(props) {
        super(props);
        const days = nextDays(DAYS_SHOWN);
        this.state = {
            days,
            selected_day: days[0],
            slots: [],
            timezone: '',
            loading: false,
            selected_slot: null,
            type: 'online',
            notes: '',
            booking: false,
            message: '',
            message_ok: false,
        };
    }

    componentDidMount() {
        if (this.canBook()) this.load();
    }

    canBook() {
        const user = sessionUser();
        return Boolean(user && user.type === 'user');
    }

    load = () => {
        const { days } = this.state;
        this.setState({ loading: true });
        availableSlots(axios, this.props.taskerId, days[0], days[days.length - 1])
            .then((body) => {
                const slots = body.slots || [];
                const firstOpen = slots.find((s) => s.status !== 'booked');
                this.setState((s) => ({
                    loading: false,
                    slots,
                    timezone: body.timezone || '',
                    // Jump to the first day with a free slot the first time.
                    selected_day: s.slots.length === 0 && firstOpen ? firstOpen.local_date : s.selected_day,
                }));
            })
            .catch((error) => this.setState({ loading: false, message: error.message, message_ok: false }));
    };

    book = () => {
        const { selected_slot, type, notes } = this.state;
        const user = sessionUser();
        if (!selected_slot || !user) return;
        this.setState({ booking: true, message: '' });
        bookAppointment(axios, this.props.taskerId, {
            start_at: selected_slot.start_at,
            end_at: selected_slot.end_at,
            type,
            title: i18next.t('LexOne Cal Consultation'),
            notes,
            client_id: user.user_id || '',
            client_name: user.name || '',
            client_email: user.email || '',
            client_phone: user.mobile || user.phone_number || '',
        }).then(() => {
            this.setState({ booking: false, selected_slot: null, notes: '', message_ok: true, message: i18next.t('LexOne Cal Booked') }, this.load);
        }).catch((error) => {
            const taken = error.statusCode === 409;
            this.setState({
                booking: false,
                selected_slot: null,
                message_ok: false,
                message: taken ? i18next.t('LexOne Cal Slot Taken') : error.message,
            }, taken ? this.load : undefined);
        });
    };

    render_login_prompt() {
        return (
            <div className="my-card p-4 mb-4 text-center">
                <h6 className="fM mb-2">{i18next.t('LexOne Cal Book Title')}</h6>
                <p className="font-sm lexone-text-muted mb-3">{i18next.t('LexOne Cal Login To Book')}</p>
                <a href="/user/user-login" className="PrimaryBtn ant-btn">{i18next.t('Login')}</a>
            </div>
        );
    }

    render() {
        if (!this.canBook()) return this.render_login_prompt();

        const { days, selected_day, slots, timezone, loading, selected_slot, type, notes, booking, message, message_ok } = this.state;
        const lang = i18next.language;
        const freeDays = new Set(slots.filter((s) => s.status !== 'booked').map((s) => s.local_date));
        const daySlots = slots.filter((s) => s.local_date === selected_day);

        return (
            <div className="my-card p-4 mb-4">
                <h6 className="fM mb-1">{i18next.t('LexOne Cal Book Title')}</h6>
                {timezone && <p className="font-sm lexone-text-muted mb-3">{i18next.t('LexOne Cal Times In')} {timezone}</p>}

                <div className="d-flex mb-3" style={{ gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
                    {days.map((d) => {
                        const m = calendarMoment(d, 'YYYY-MM-DD', lang);
                        const isSelected = d === selected_day;
                        const hasFree = freeDays.has(d);
                        return (
                            <button
                                key={d}
                                onClick={() => this.setState({ selected_day: d, selected_slot: null, message: '' })}
                                style={{
                                    minWidth: 58, padding: '8px 4px', borderRadius: 12, cursor: 'pointer',
                                    border: `1px solid ${isSelected ? '#0A214D' : '#e3e6ee'}`,
                                    background: isSelected ? '#0A214D' : '#fff',
                                    color: isSelected ? '#fff' : '#0A214D',
                                    opacity: hasFree || isSelected ? 1 : 0.5,
                                }}
                            >
                                <div className="font-sm" style={{ textTransform: 'capitalize' }}>{m.format('ddd')}</div>
                                <div className="fB">{m.date()}</div>
                            </button>
                        );
                    })}
                </div>

                {loading ? (
                    <p className="font-sm lexone-text-muted">{i18next.t('LexOne Cal Loading')}</p>
                ) : daySlots.length === 0 ? (
                    <p className="lexone-empty-state">{i18next.t('LexOne Cal No Slots Day')}</p>
                ) : (
                    <div className="d-flex flex-wrap mb-3" style={{ gap: 8 }}>
                        {daySlots.map((slot) => {
                            const booked = slot.status === 'booked';
                            const isSelected = selected_slot && selected_slot.start_at === slot.start_at;
                            return (
                                <button
                                    key={slot.start_at}
                                    disabled={booked}
                                    title={booked ? i18next.t('LexOne Cal Slot Booked') : ''}
                                    onClick={() => this.setState({ selected_slot: slot, message: '' })}
                                    style={{
                                        padding: '6px 14px', borderRadius: 8, fontFamily: 'AvertaSemiBold',
                                        cursor: booked ? 'not-allowed' : 'pointer',
                                        border: `1px solid ${booked ? '#d9d9d9' : isSelected ? '#1677ff' : '#22a045'}`,
                                        background: booked ? '#f2f2f2' : isSelected ? '#1677ff' : 'rgba(34,160,69,0.08)',
                                        color: booked ? '#9a9aae' : isSelected ? '#fff' : '#22a045',
                                        textDecoration: booked ? 'line-through' : 'none',
                                    }}
                                >
                                    {slot.local_start_time}
                                </button>
                            );
                        })}
                    </div>
                )}

                {selected_slot && (
                    <div className="mt-3">
                        <div className="mb-3">
                            <Radio.Group value={type} onChange={(e) => this.setState({ type: e.target.value })}>
                                <Radio value="online">{i18next.t('LexOne Cal Online')}</Radio>
                                <Radio value="in-person">{i18next.t('LexOne Cal In Person')}</Radio>
                            </Radio.Group>
                        </div>
                        <Input.TextArea
                            rows={2}
                            className="mb-3"
                            maxLength={500}
                            placeholder={i18next.t('LexOne Cal Notes Placeholder')}
                            value={notes}
                            onChange={(e) => this.setState({ notes: e.target.value })}
                        />
                        <Button className="PrimaryBtn" loading={booking} onClick={this.book}>
                            {i18next.t('LexOne Cal Book At')} {calendarMoment(selected_slot.local_date, 'YYYY-MM-DD', lang).format('ddd D MMM')} · {selected_slot.local_start_time}
                        </Button>
                    </div>
                )}

                {message && <p className="font-sm mt-3 mb-0" style={{ color: message_ok ? '#22a045' : '#e00020' }}>{message}</p>}
            </div>
        );
    }
}

export default BookingCalendar;
