import React from 'react';
import { NavLink } from 'react-router-dom';
import i18next from 'i18next';
import MarkdownView from '../content/markdown';
import useSitePage from '../content/useSitePage';

const sidebarLinks = [
    { to: '/contactus/form', key: 'contact', label: () => i18next.t('Contact us') },
    { to: '/help', key: 'help', label: () => i18next.t('Help') },
    { to: '/about', key: 'about', label: () => i18next.t('LexOne About Us') },
    { to: '/privacy-policy', key: 'privacy', label: () => i18next.t('Privacy Policy') },
    { to: '/terms-condition', key: 'terms', label: () => i18next.t('Terms and Condition') },
    { to: '/contracts', key: 'contracts', label: () => i18next.t('Contracts') }
];

/** Sidebar + content column shared by the information pages (privacy, terms, help, about). */
export const SitePageLayout = ({ active, children }) => (
    <div className="container pb-5">
        <div className="pt-5">
            <div className="row px-3">
                <div className="col-sm-4 col-md-3 col-lg-3 col-xl-2 pb-4 pb-lg-0 px-0">
                    {sidebarLinks.map((link) => (
                        <NavLink to={link.to} key={link.key}>
                            <p className={`${link.key === active ? '' : 'txtClr '}mb-2 fM`}>{link.label()}</p>
                        </NavLink>
                    ))}
                </div>
                <div className="col-sm-8 col-md-9 col-lg-9 col-xl-10 pl-0 pl-sm-3 pl-lg-0 pr-0">
                    {children}
                </div>
            </div>
        </div>
    </div>
);

export const PageLoading = () => (
    <div className="text-center py-5"><div className="spinner-border text-secondary" role="status" /></div>
);

/**
 * Editable text page (privacy, terms, about): admin-edited text for the active language, or
 * the built-in default (content/siteDefaults.js).
 */
const LegalDocument = ({ slug, active }) => {
    const { loading, page } = useSitePage(slug);
    return (
        <SitePageLayout active={active || slug}>
            {loading ? <PageLoading /> : (
                <React.Fragment>
                    <h1 className="fM font-xxl">{page.title}</h1>
                    {page.updated && <p className="text-muted">{page.updated}</p>}
                    <MarkdownView text={page.body} />
                </React.Fragment>
            )}
        </SitePageLayout>
    );
};

export default LegalDocument;
