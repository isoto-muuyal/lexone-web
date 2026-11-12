import React from 'react';
import LegalDocument, { resolveLegalContent } from './legal/LegalDocument';
import termsContent from './legal/termsContent';

const TermsCondition = () => (
    <LegalDocument content={resolveLegalContent(termsContent)} active="terms" />
);

export default TermsCondition;
