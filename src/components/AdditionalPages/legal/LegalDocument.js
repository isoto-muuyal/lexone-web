import React from 'react';
import { NavLink } from 'react-router-dom';
import i18next from 'i18next';

export const SUPPORTED_LEGAL_LANGUAGES = ['en', 'es', 'fr'];

/**
 * Picks the localized document for the active i18next language.
 * Falls back to English when the language has no translation.
 */
export const resolveLegalContent = (contentByLanguage) => {
    const language = (i18next.language || 'en').split('-')[0];
    return contentByLanguage[language] || contentByLanguage.en;
};

const sidebarLinks = [
    { to: '/contactus/form', key: 'contact', label: () => i18next.t('Contact us') },
    { to: '/privacy-policy', key: 'privacy', label: () => i18next.t('Privacy Policy') },
    { to: '/terms-condition', key: 'terms', label: () => i18next.t('Terms and Condition') },
    { to: '/contracts', key: 'contracts', label: () => i18next.t('Contracts') }
];

const LegalDocument = ({ content, active }) => (
    <div className="container">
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
                    <h1 className="fM font-xxl">{content.title}</h1>
                    <p className="text-muted">{content.updated}</p>
                    {content.intro.map((paragraph, index) => (
                        <p key={`intro-${index}`}>{paragraph}</p>
                    ))}
                    {content.sections.map((section, index) => (
                        <section className="mb-4" key={section.id} id={section.id}>
                            <h5 className="fM">{`${index + 1}. ${section.heading}`}</h5>
                            {(section.paragraphs || []).map((paragraph, pIndex) => (
                                <p key={`${section.id}-p-${pIndex}`}>{paragraph}</p>
                            ))}
                            {section.items && section.items.length > 0 && (
                                <ul>
                                    {section.items.map((item, iIndex) => (
                                        <li key={`${section.id}-i-${iIndex}`}>{item}</li>
                                    ))}
                                </ul>
                            )}
                        </section>
                    ))}
                    {content.disclaimer && (
                        <p className="text-muted font-sm mb-5">{content.disclaimer}</p>
                    )}
                </div>
            </div>
        </div>
    </div>
);

export default LegalDocument;
