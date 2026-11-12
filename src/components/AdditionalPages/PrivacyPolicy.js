import React from 'react';
import LegalDocument, { resolveLegalContent } from './legal/LegalDocument';
import privacyContent from './legal/privacyContent';

const PrivacyPolicy = () => (
    <LegalDocument content={resolveLegalContent(privacyContent)} active="privacy" />
);

export default PrivacyPolicy;
