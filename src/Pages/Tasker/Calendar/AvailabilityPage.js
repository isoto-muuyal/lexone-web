import React, { Component } from 'react';
import { Link } from 'react-router-dom';
import { Button, Switch, Select } from 'antd';
import axios from 'axios';
import i18next from 'i18next';
import MetaDecorator from '../../../components/MetaDecorator';
import {
    WEEK_DAYS, SLOT_LENGTHS, windowsToDayMap, dayMapToWindows, invalidDay,
    browserTimezone, calendarMoment, getAvailability, saveAvailability,
} from '../../../utils/calendar';

const { Option } = Select;

function currentTaskerId() {
    const user = JSON.parse(localStorage.getItem('user') || 'null');
    return user ? user.user_id : null;
}

/** Weekly schedule (all 7 days), slot length and time zone. Same rules as iOS LawyerScheduleSettingsPage. */
class AvailabilityPage extends Component {
    constructor(props) {
        super(props);
        this.state = {
            loaded: false,
            day_map: windowsToDayMap([]),
            slot_duration_minutes: 60,
            timezone: browserTimezone(),
            is_default: false,
            // Sent back unchanged so saving here never resets them.
            extra: { buffer_minutes: 0, min_notice_minutes: 120, booking_window_days: 60 },
            saving: false,
            save_msg: '',
            save_ok: false,
        };
    }

    componentDidMount() {
        const tasker_id = currentTaskerId();
        if (!tasker_id) return;
        getAvailability(axios, tasker_id).then((a) => {
            this.setState({
                loaded: true,
                day_map: windowsToDayMap(a.weekly_windows),
                slot_duration_minutes: a.slot_duration_minutes || 60,
                // A lawyer who never saved a schedule gets the browser's zone proposed.
                timezone: a.is_default ? browserTimezone() : (a.timezone || browserTimezone()),
                is_default: a.is_default === true,
                extra: {
                    buffer_minutes: a.buffer_minutes != null ? a.buffer_minutes : 0,
                    min_notice_minutes: a.min_notice_minutes != null ? a.min_notice_minutes : 120,
                    booking_window_days: a.booking_window_days != null ? a.booking_window_days : 60,
                },
            });
        }).catch((error) => this.setState({ loaded: true, save_msg: error.message, save_ok: false }));
    }

    update_day = (day_value, changes) => {
        this.setState((s) => ({
            day_map: { ...s.day_map, [day_value]: { ...s.day_map[day_value], ...changes } },
            save_msg: '',
        }));
    };

    update_block = (day_value, index, field, value) => {
        const day = this.state.day_map[day_value];
        this.update_day(day_value, { blocks: day.blocks.map((b, i) => (i === index ? { ...b, [field]: value } : b)) });
    };

    add_block = (day_value) => {
        const day = this.state.day_map[day_value];
        const last = day.blocks[day.blocks.length - 1];
        this.update_day(day_value, { blocks: [...day.blocks, { start_time: last ? last.end_time : '09:00', end_time: '18:00' }] });
    };

    remove_block = (day_value, index) => {
        const day = this.state.day_map[day_value];
        const blocks = day.blocks.filter((_, i) => i !== index);
        this.update_day(day_value, { blocks: blocks.length ? blocks : [{ start_time: '09:00', end_time: '17:00' }] });
    };

    save = () => {
        const tasker_id = currentTaskerId();
        const { day_map, slot_duration_minutes, timezone, extra } = this.state;
        if (!tasker_id) return;

        const bad = invalidDay(day_map);
        if (bad !== null) {
            this.setState({ save_ok: false, save_msg: `${this.day_name(bad)}: ${i18next.t('LexOne Cal End After Start')}` });
            return;
        }

        this.setState({ saving: true, save_msg: '' });
        saveAvailability(axios, tasker_id, {
            weekly_windows: dayMapToWindows(day_map),
            slot_duration_minutes,
            timezone,
            ...extra,
        }).then(() => {
            this.setState({ saving: false, is_default: false, save_ok: true, save_msg: i18next.t('LexOne Cal Availability Saved') });
        }).catch((error) => this.setState({ saving: false, save_ok: false, save_msg: error.message }));
    };

    day_name(day_value) {
        return calendarMoment(undefined, null, i18next.language).day(day_value).format('dddd');
    }

    render() {
        const { loaded, day_map, slot_duration_minutes, timezone, is_default, saving, save_msg, save_ok } = this.state;
        const deviceZone = browserTimezone();

        return (
            <React.Fragment>
                <MetaDecorator title={`| ${i18next.t('LexOne Cal Edit Availability')}`} description={i18next.t('LexOne Cal Edit Availability')} />
                <div className="container pt-5 pb-5" style={{ maxWidth: 720 }}>
                    <div className="d-flex justify-content-between align-items-center mb-2">
                        <h4 className="title fM mb-0">{i18next.t('LexOne Cal Edit Availability')}</h4>
                        <Link to="/tasker/calendar" className="defaultColor font-sm">← {i18next.t('LexOne Cal My Calendar')}</Link>
                    </div>
                    <p className="font-sm lexone-text-muted mb-4">{i18next.t('LexOne Cal Availability Help')}</p>

                    {is_default && (
                        <div className="my-card p-3 mb-4" style={{ background: 'rgba(192,155,75,0.08)', border: '1.5px solid #C09B4B' }}>
                            {i18next.t('LexOne Cal Default Schedule Notice')}
                        </div>
                    )}

                    <div className="my-card p-4 mb-4">
                        <div className="d-flex flex-wrap mb-4" style={{ gap: 24 }}>
                            <div>
                                <label className="d-block mb-1 font-sm fM">{i18next.t('LexOne Cal Slot Length')}</label>
                                <Select value={slot_duration_minutes} style={{ width: 160 }} onChange={(v) => this.setState({ slot_duration_minutes: v, save_msg: '' })}>
                                    {SLOT_LENGTHS.map((m) => <Option key={m} value={m}>{m} min</Option>)}
                                </Select>
                            </div>
                            <div>
                                <label className="d-block mb-1 font-sm fM">{i18next.t('LexOne Cal Timezone')}</label>
                                <div className="d-flex align-items-center" style={{ gap: 8 }}>
                                    <span className="font-sm">{timezone}</span>
                                    {timezone !== deviceZone && (
                                        <button className="lexone-cal-nav-btn font-sm" style={{ fontSize: '0.8rem', padding: '3px 12px' }} onClick={() => this.setState({ timezone: deviceZone, save_msg: '' })}>
                                            {i18next.t('LexOne Cal Use Device Timezone')} ({deviceZone})
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>

                        {loaded && WEEK_DAYS.map((day_value) => {
                            const d = day_map[day_value];
                            return (
                                <div key={day_value} className="mb-4 pb-4" style={{ borderBottom: '1px solid #f0f2f5' }}>
                                    <div className="d-flex align-items-center mb-3">
                                        <Switch checked={d.enabled} onChange={(v) => this.update_day(day_value, { enabled: v })} />
                                        <span className="ml-2 fM" style={{ minWidth: 110, textTransform: 'capitalize' }}>{this.day_name(day_value)}</span>
                                        {!d.enabled && <span className="font-sm lexone-text-muted">{i18next.t('LexOne Cal Day Off')}</span>}
                                    </div>
                                    {d.enabled && (
                                        <div style={{ paddingLeft: 52 }}>
                                            {d.blocks.map((block, bi) => (
                                                <div key={bi} className="d-flex align-items-center mb-2" style={{ gap: 8 }}>
                                                    <input type="time" step={900} className="form-control font-sm" style={{ width: 120 }} value={block.start_time} onChange={(e) => this.update_block(day_value, bi, 'start_time', e.target.value)} />
                                                    <span className="font-sm lexone-text-muted">–</span>
                                                    <input type="time" step={900} className="form-control font-sm" style={{ width: 120 }} value={block.end_time} onChange={(e) => this.update_block(day_value, bi, 'end_time', e.target.value)} />
                                                    {d.blocks.length > 1 && (
                                                        <button
                                                            className="lexone-cal-nav-btn"
                                                            style={{ fontSize: '1rem', padding: '2px 10px', color: '#e00020', borderColor: '#ffd6d6' }}
                                                            onClick={() => this.remove_block(day_value, bi)}
                                                            title={i18next.t('LexOne Cal Remove Block')}
                                                        >
                                                            ×
                                                        </button>
                                                    )}
                                                </div>
                                            ))}
                                            <button className="lexone-cal-nav-btn font-sm" style={{ fontSize: '0.8rem', padding: '3px 12px', marginTop: 4 }} onClick={() => this.add_block(day_value)}>
                                                + {i18next.t('LexOne Cal Add Block')}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            );
                        })}

                        <div className="d-flex align-items-center justify-content-between mt-2">
                            {save_msg && <p className="font-sm mb-0" style={{ color: save_ok ? '#22a045' : '#e00020' }}>{save_msg}</p>}
                            <Button className="PrimaryBtn ml-auto" loading={saving} disabled={!loaded} onClick={this.save}>
                                {i18next.t('LexOne Cal Save Availability')}
                            </Button>
                        </div>
                    </div>
                </div>
            </React.Fragment>
        );
    }
}

export default AvailabilityPage;
