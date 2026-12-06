// Admin → Site content: edit the text of the public pages (privacy, terms, help, about) per
// language. Saving stores an edited version (PUT /admin/pages/:slug/:lang); "Restore default"
// deletes it (DELETE) so the page shows its built-in text again. Text format: see
// components/AdditionalPages/content/markdown.js.
import React, { useCallback, useEffect, useState } from 'react';
import { Button, Input, Select, Tag } from 'antd';
import axios from 'axios';
import Swal from 'sweetalert2';
import i18next from 'i18next';
import { MarkdownView } from '../../components/AdditionalPages/content/markdown';
import { SITE_LANGS, SITE_PAGES, getDefaultPage } from '../../components/AdditionalPages/content/siteDefaults';

const { Option } = Select;
const { TextArea } = Input;

const LANG_LABELS = { en: 'English', es: 'Español', fr: 'Français' };
const MAX_TITLE_LENGTH = 200;
const MAX_BODY_LENGTH = 40000; // same limits as the API (sitePageModel.js)

const apiUrl = (path) => `${process.env.REACT_APP_BASE_URL}/web/api/v1/admin/pages${path}`;
const authConfig = () => ({ headers: { Authorization: localStorage.getItem('access_token') } });
const keyOf = (slug, lang) => `${slug}:${lang}`;

function SiteContentTab() {
    const [edited, setEdited] = useState({});
    const [slug, setSlug] = useState(SITE_PAGES[0].slug);
    const [lang, setLang] = useState('es');
    const [title, setTitle] = useState('');
    const [body, setBody] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [preview, setPreview] = useState(false);

    const current = edited[keyOf(slug, lang)];
    const defaults = getDefaultPage(slug, lang);
    const page = SITE_PAGES.find((item) => item.slug === slug);
    const dirty = title !== (current ? current.title : defaults.title) || body !== (current ? current.body : defaults.body);

    const load = useCallback(() => {
        setLoading(true);
        axios.get(apiUrl(''), authConfig())
            .then((res) => {
                const data = res.data || {};
                if (data.status_code !== 200) throw new Error(data.message || `status_code ${data.status_code}`);
                const map = {};
                (data.pages || []).forEach((item) => { map[keyOf(item.slug, item.lang)] = item; });
                setEdited(map);
            })
            .catch((error) => {
                console.error('site content: load failed', error);
                Swal.fire({ icon: 'error', text: i18next.t('LexOne Site Content Load Error') });
            })
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => { load(); }, [load]);

    // Show the edited text, or the default text so the admin starts from what visitors see.
    useEffect(() => {
        const source = edited[keyOf(slug, lang)] || getDefaultPage(slug, lang);
        setTitle(source.title);
        setBody(source.body);
    }, [slug, lang, edited]);

    const confirmDiscard = async () => {
        if (!dirty) return true;
        const result = await Swal.fire({
            icon: 'warning',
            text: i18next.t('LexOne Site Content Discard'),
            showCancelButton: true,
            confirmButtonText: i18next.t('LexOne Site Content Discard Confirm'),
            cancelButtonText: i18next.t('Cancel'),
        });
        return result.isConfirmed === true || result.value === true;
    };

    const change = async (setter, value) => {
        if (await confirmDiscard()) setter(value);
    };

    const save = () => {
        const cleanTitle = title.trim();
        const cleanBody = body.trim();
        if (!cleanTitle || !cleanBody) {
            Swal.fire({ icon: 'warning', text: i18next.t('LexOne Site Content Required') });
            return;
        }
        setSaving(true);
        axios.put(apiUrl(`/${slug}/${lang}`), { title: cleanTitle, body: cleanBody }, authConfig())
            .then((res) => {
                const data = res.data || {};
                if (data.status_code !== 200 || !data.page) {
                    Swal.fire({ icon: 'error', text: data.message || i18next.t('LexOne Site Content Save Error') });
                    return;
                }
                setEdited((prev) => ({ ...prev, [keyOf(slug, lang)]: data.page }));
                Swal.fire({ icon: 'success', text: i18next.t('LexOne Site Content Saved'), timer: 1500, showConfirmButton: false });
            })
            .catch((error) => {
                console.error('site content: save failed', error);
                Swal.fire({ icon: 'error', text: i18next.t('LexOne Site Content Save Error') });
            })
            .finally(() => setSaving(false));
    };

    const restoreDefault = async () => {
        const result = await Swal.fire({
            icon: 'warning',
            text: i18next.t('LexOne Site Content Restore Confirm'),
            showCancelButton: true,
            confirmButtonText: i18next.t('LexOne Site Content Restore'),
            cancelButtonText: i18next.t('Cancel'),
        });
        if (!(result.isConfirmed === true || result.value === true)) return;
        setSaving(true);
        axios.delete(apiUrl(`/${slug}/${lang}`), authConfig())
            .then((res) => {
                if ((res.data || {}).status_code !== 200) throw new Error((res.data || {}).message || 'restore failed');
                setEdited((prev) => {
                    const next = { ...prev };
                    delete next[keyOf(slug, lang)];
                    return next;
                });
            })
            .catch((error) => {
                console.error('site content: restore failed', error);
                Swal.fire({ icon: 'error', text: i18next.t('LexOne Site Content Save Error') });
            })
            .finally(() => setSaving(false));
    };

    return (
        <div className="my-card p-4">
            <div className="d-flex flex-wrap align-items-center mb-3" style={{ gap: 12 }}>
                <Select value={slug} style={{ minWidth: 220 }} onChange={(value) => change(setSlug, value)} disabled={loading}>
                    {SITE_PAGES.map((item) => <Option key={item.slug} value={item.slug}>{i18next.t(item.labelKey)}</Option>)}
                </Select>
                <Select value={lang} style={{ minWidth: 140 }} onChange={(value) => change(setLang, value)} disabled={loading}>
                    {SITE_LANGS.map((code) => <Option key={code} value={code}>{LANG_LABELS[code]}</Option>)}
                </Select>
                {current
                    ? <Tag color="gold">{i18next.t('LexOne Site Content Edited')} · {new Date(current.updated_at).toLocaleString()}</Tag>
                    : <Tag>{i18next.t('LexOne Site Content Default')}</Tag>}
                <a href={page.path} target="_blank" rel="noopener noreferrer">{i18next.t('LexOne Site Content Open Page')}</a>
            </div>

            <p className="font-sm text-muted mb-3" style={{ whiteSpace: 'pre-line' }}>{i18next.t('LexOne Site Content Format Help')}</p>

            <label className="fM mb-1" htmlFor="site-content-title">{i18next.t('LexOne Site Content Title')}</label>
            <Input
                id="site-content-title"
                className="mb-3"
                value={title}
                maxLength={MAX_TITLE_LENGTH}
                onChange={(e) => setTitle(e.target.value)}
                disabled={loading}
            />

            <div className="d-flex justify-content-between align-items-center mb-1">
                <label className="fM mb-0" htmlFor="site-content-body">{i18next.t('LexOne Site Content Text')}</label>
                <span className="font-sm text-muted">{body.length.toLocaleString()} / {MAX_BODY_LENGTH.toLocaleString()}</span>
            </div>
            {preview ? (
                <div className="border rounded p-3 mb-3" style={{ maxHeight: 600, overflowY: 'auto' }}>
                    <h1 className="fM font-xxl">{title}</h1>
                    <MarkdownView text={body} />
                </div>
            ) : (
                <TextArea
                    id="site-content-body"
                    className="mb-3"
                    value={body}
                    maxLength={MAX_BODY_LENGTH}
                    onChange={(e) => setBody(e.target.value)}
                    autoSize={{ minRows: 18, maxRows: 40 }}
                    style={{ fontFamily: 'monospace', fontSize: 13 }}
                    disabled={loading}
                />
            )}

            <div className="d-flex flex-wrap" style={{ gap: 12 }}>
                <Button type="primary" onClick={save} loading={saving} disabled={loading || !dirty}>
                    {i18next.t('LexOne Site Content Save')}
                </Button>
                <Button onClick={() => setPreview(!preview)} disabled={loading}>
                    {i18next.t(preview ? 'LexOne Site Content Edit' : 'LexOne Site Content Preview')}
                </Button>
                {current && (
                    <Button danger onClick={restoreDefault} disabled={saving}>
                        {i18next.t('LexOne Site Content Restore')}
                    </Button>
                )}
            </div>
        </div>
    );
}

export default SiteContentTab;
