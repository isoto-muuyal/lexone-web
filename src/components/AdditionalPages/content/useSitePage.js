// Loads the admin-edited text of a website page for the active language, falling back to the
// built-in default when the page was never edited or the API cannot be reached.
import { useEffect, useState } from 'react';
import axios from 'axios';
import i18next from 'i18next';
import { currentSiteLang, getDefaultPage } from './siteDefaults';

const formatUpdated = (date, lang) => {
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return null;
    const formatted = parsed.toLocaleDateString(lang, { year: 'numeric', month: 'long', day: 'numeric' });
    return `${i18next.t('LexOne Last Updated')}: ${formatted}`;
};

export default function useSitePage(slug) {
    const lang = currentSiteLang();
    const [state, setState] = useState({ loading: true, page: getDefaultPage(slug, lang) });

    useEffect(() => {
        let active = true;
        const fallback = getDefaultPage(slug, lang);
        axios.get(`${process.env.REACT_APP_BASE_URL}/web/api/v1/pages/${slug}`, { params: { lang }, timeout: 8000 })
            .then((res) => {
                const data = res.data || {};
                const page = data.status_code === 200 && data.page
                    ? { title: data.page.title, body: data.page.body, updated: formatUpdated(data.page.updated_at, lang) }
                    : fallback;
                if (active) setState({ loading: false, page });
            })
            .catch((error) => {
                console.error(`site page ${slug} could not be loaded, showing the default text`, error);
                if (active) setState({ loading: false, page: fallback });
            });
        return () => { active = false; };
    }, [slug, lang]);

    return state;
}
