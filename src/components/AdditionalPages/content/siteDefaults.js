// Built-in text of the editable website pages. An admin edit (Admin → Site content) replaces
// the text for one page and language; deleting the edit brings this default back.
import i18next from 'i18next';
import privacyContent from '../legal/privacyContent';
import termsContent from '../legal/termsContent';
import helpContent from './helpContent';
import aboutContent from './aboutContent';

export const SITE_LANGS = ['en', 'es', 'fr'];

export const SITE_PAGES = [
    { slug: 'privacy', path: '/privacy-policy', labelKey: 'Privacy Policy' },
    { slug: 'terms', path: '/terms-condition', labelKey: 'Terms and Condition' },
    { slug: 'help', path: '/help', labelKey: 'Help' },
    { slug: 'about', path: '/about', labelKey: 'LexOne About Us' },
];

/** Active website language limited to the languages that have page text (default English). */
export const currentSiteLang = () => {
    const lang = (i18next.language || localStorage.getItem('lang') || 'en').split('-')[0];
    return SITE_LANGS.includes(lang) ? lang : 'en';
};

/** Converts the structured legal documents (privacy/terms) to the editable text format. */
export const legalToMarkdown = (content) => {
    const parts = [...content.intro];
    content.sections.forEach((section, index) => {
        parts.push(`## ${index + 1}. ${section.heading}`);
        (section.paragraphs || []).forEach((paragraph) => parts.push(paragraph));
        if (section.items && section.items.length) parts.push(section.items.map((item) => `- ${item}`).join('\n'));
    });
    if (content.disclaimer) parts.push(content.disclaimer);
    return parts.join('\n\n');
};

const pick = (byLang, lang) => byLang[lang] || byLang.en;

/** Default { title, body, updated } for a page and language. */
export const getDefaultPage = (slug, lang) => {
    switch (slug) {
        case 'privacy':
        case 'terms': {
            const content = pick(slug === 'privacy' ? privacyContent : termsContent, lang);
            return { title: content.title, body: legalToMarkdown(content), updated: content.updated };
        }
        case 'help': {
            const content = pick(helpContent, lang);
            return { title: content.title, body: content.body, updated: null };
        }
        case 'about': {
            const content = pick(aboutContent, lang);
            return { title: content.title, body: content.body, updated: null };
        }
        default:
            return { title: '', body: '', updated: null };
    }
};

/** Texts of the fixed "Still need help?" box on the Help page. */
export const getHelpContactBox = (lang) => pick(helpContent, lang);
