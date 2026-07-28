import React, { Component } from 'react';
import { NavLink } from "react-router-dom";
import { withRouter } from 'react-router-dom';
import i18next from 'i18next';

const termsContent = {
    en: {
        title: 'Terms and Conditions',
        updated: 'Last updated: July 11, 2026',
        intro: 'These Terms and Conditions govern access to and use of LexOne. By creating an account, browsing, communicating, uploading documents, booking appointments, or otherwise using LexOne, you agree to these terms. If you do not agree, do not use the platform.',
        sections: [
            ['Platform role', 'LexOne provides software tools that help clients find lawyers and helps lawyers or law firms manage communications, appointments, case materials, and related workflows. LexOne is not a law firm, does not provide legal advice, does not guarantee legal outcomes, and does not supervise or control the professional judgment of any lawyer.'],
            ['Attorney-client relationship', 'Using LexOne, submitting information, messaging a lawyer, or receiving a lawyer match does not by itself create an attorney-client relationship. Any attorney-client relationship is formed only when a client and lawyer expressly agree to representation under the lawyer or law firm terms that apply to that matter.'],
            ['User responsibilities', 'Users must provide accurate information, keep account credentials confidential, use the platform lawfully, avoid uploading unlawful or harmful content, respect other users, and promptly review messages, deadlines, and documents. Lawyers and law firms are responsible for licenses, ethics compliance, conflict checks, client engagement terms, legal advice, billing, trust-account obligations, recordkeeping, and professional confidentiality duties.'],
            ['Data security', 'LexOne uses reasonable safeguards, including encryption where supported, to help protect information. You acknowledge that no system is perfectly secure. To the maximum extent permitted by law, LexOne is not liable for loss, disclosure, alteration, or unauthorized access to information caused by user conduct, compromised credentials, third-party services, internet or device failures, force majeure events, or security incidents that occur despite reasonable protective measures.'],
            ['Documents, messages, and legal content', 'Users remain responsible for the accuracy, legality, backup, and retention of materials they upload or send. LexOne may store, transmit, process, or display user content only as needed to provide the service, support security, comply with law, or follow user instructions.'],
            ['Payments and services', 'Fees, subscriptions, consultations, retainers, refunds, taxes, and any legal-service charges may be subject to additional terms shown in the platform or agreed between the client and lawyer. LexOne is not responsible for disputes about legal advice, representation, fees, or outcomes between clients and lawyers except where required by law.'],
            ['Availability and third-party services', 'LexOne may depend on hosting, payment, email, messaging, analytics, identity, and other third-party services. We may modify, suspend, or discontinue features at any time. We do not guarantee uninterrupted or error-free availability.'],
            ['Limitation of liability', 'To the maximum extent permitted by law, LexOne and its affiliates are not liable for indirect, incidental, special, consequential, exemplary, or punitive damages, lost profits, lost data, legal outcomes, professional negligence by lawyers, or damages arising from events outside our reasonable control.'],
            ['Changes and termination', 'We may update these terms from time to time. Continued use after changes become effective means you accept the revised terms. We may suspend or terminate access for misuse, legal risk, nonpayment, security concerns, or violation of these terms.'],
            ['Contact', 'Questions about these Terms and Conditions can be sent through the Contact Us page.']
        ]
    },
    es: {
        title: 'Terminos y Condiciones',
        updated: 'Ultima actualizacion: 11 de julio de 2026',
        intro: 'Estos Terminos y Condiciones regulan el acceso y uso de LexOne. Al crear una cuenta, navegar, comunicarse, cargar documentos, reservar citas o usar LexOne de cualquier forma, aceptas estos terminos. Si no estas de acuerdo, no uses la plataforma.',
        sections: [
            ['Rol de la plataforma', 'LexOne proporciona herramientas de software que ayudan a clientes a encontrar abogados y ayudan a abogados o despachos a gestionar comunicaciones, citas, materiales de casos y flujos relacionados. LexOne no es un despacho juridico, no brinda asesoria legal, no garantiza resultados legales y no supervisa ni controla el criterio profesional de ningun abogado.'],
            ['Relacion abogado-cliente', 'Usar LexOne, enviar informacion, escribir a un abogado o recibir una recomendacion no crea por si solo una relacion abogado-cliente. Cualquier relacion abogado-cliente se forma solo cuando cliente y abogado aceptan expresamente la representacion bajo los terminos del abogado o despacho aplicables al asunto.'],
            ['Responsabilidades del usuario', 'Los usuarios deben proporcionar informacion precisa, mantener credenciales confidenciales, usar la plataforma legalmente, evitar cargar contenido ilegal o danino, respetar a otros usuarios y revisar oportunamente mensajes, plazos y documentos. Los abogados y despachos son responsables de licencias, cumplimiento etico, revisiones de conflicto, contratos con clientes, asesoria legal, facturacion, obligaciones de cuentas fiduciarias, conservacion de registros y deberes de confidencialidad profesional.'],
            ['Seguridad de datos', 'LexOne usa medidas razonables, incluido cifrado cuando sea compatible, para ayudar a proteger la informacion. Reconoces que ningun sistema es perfectamente seguro. En la medida maxima permitida por la ley, LexOne no es responsable por perdida, divulgacion, alteracion o acceso no autorizado a informacion causado por conducta del usuario, credenciales comprometidas, servicios de terceros, fallas de internet o dispositivos, fuerza mayor o incidentes de seguridad que ocurran pese a medidas razonables.'],
            ['Documentos, mensajes y contenido legal', 'Los usuarios siguen siendo responsables de la exactitud, legalidad, respaldo y conservacion de los materiales que cargan o envian. LexOne puede almacenar, transmitir, procesar o mostrar contenido de usuario solo cuando sea necesario para prestar el servicio, apoyar la seguridad, cumplir la ley o seguir instrucciones del usuario.'],
            ['Pagos y servicios', 'Tarifas, suscripciones, consultas, anticipos, reembolsos, impuestos y cargos por servicios legales pueden estar sujetos a terminos adicionales mostrados en la plataforma o acordados entre cliente y abogado. LexOne no es responsable por disputas sobre asesoria legal, representacion, honorarios o resultados entre clientes y abogados, salvo cuando la ley lo exija.'],
            ['Disponibilidad y servicios de terceros', 'LexOne puede depender de servicios de alojamiento, pago, correo, mensajeria, analitica, identidad y otros terceros. Podemos modificar, suspender o descontinuar funciones en cualquier momento. No garantizamos disponibilidad ininterrumpida o libre de errores.'],
            ['Limitacion de responsabilidad', 'En la medida maxima permitida por la ley, LexOne y sus afiliadas no son responsables por danos indirectos, incidentales, especiales, consecuenciales, ejemplares o punitivos, perdida de ganancias, perdida de datos, resultados legales, negligencia profesional de abogados o danos derivados de eventos fuera de nuestro control razonable.'],
            ['Cambios y terminacion', 'Podemos actualizar estos terminos periodicamente. El uso continuado despues de que los cambios entren en vigor significa que aceptas los terminos revisados. Podemos suspender o terminar el acceso por abuso, riesgo legal, falta de pago, preocupaciones de seguridad o incumplimiento de estos terminos.'],
            ['Contacto', 'Las preguntas sobre estos Terminos y Condiciones pueden enviarse desde la pagina de Contacto.']
        ]
    },
    fr: {
        title: 'Conditions Generales',
        updated: 'Derniere mise a jour : 11 juillet 2026',
        intro: 'Les presentes Conditions Generales regissent l acces et l utilisation de LexOne. En creant un compte, naviguant, communiquant, televersant des documents, reservant des rendez-vous ou utilisant LexOne autrement, vous acceptez ces conditions. Si vous ne les acceptez pas, n utilisez pas la plateforme.',
        sections: [
            ['Role de la plateforme', 'LexOne fournit des outils logiciels qui aident les clients a trouver des avocats et aident les avocats ou cabinets a gerer communications, rendez-vous, documents de dossiers et flux connexes. LexOne n est pas un cabinet d avocats, ne fournit pas de conseils juridiques, ne garantit aucun resultat juridique et ne supervise ni ne controle le jugement professionnel d un avocat.'],
            ['Relation avocat-client', 'Utiliser LexOne, soumettre des informations, envoyer un message a un avocat ou recevoir une mise en relation ne cree pas en soi une relation avocat-client. Une telle relation n est formee que lorsqu un client et un avocat acceptent expressement la representation selon les conditions applicables de l avocat ou du cabinet.'],
            ['Responsabilites des utilisateurs', 'Les utilisateurs doivent fournir des informations exactes, garder leurs identifiants confidentiels, utiliser la plateforme legalement, eviter tout contenu illicite ou nuisible, respecter les autres utilisateurs et examiner rapidement messages, delais et documents. Les avocats et cabinets sont responsables des licences, regles deontologiques, controles de conflits, conditions d engagement client, conseils juridiques, facturation, obligations de comptes de tiers, conservation des dossiers et devoirs de confidentialite professionnelle.'],
            ['Securite des donnees', 'LexOne utilise des mesures raisonnables, y compris le chiffrement lorsque compatible, pour aider a proteger les informations. Vous reconnaissez qu aucun systeme n est parfaitement securise. Dans toute la mesure permise par la loi, LexOne n est pas responsable de la perte, divulgation, alteration ou acces non autorise aux informations cause par la conduite d un utilisateur, des identifiants compromis, services tiers, pannes internet ou appareil, force majeure ou incidents de securite survenant malgre des mesures raisonnables.'],
            ['Documents, messages et contenu juridique', 'Les utilisateurs restent responsables de l exactitude, legalite, sauvegarde et conservation des elements qu ils televersent ou envoient. LexOne peut stocker, transmettre, traiter ou afficher le contenu utilisateur uniquement lorsque cela est necessaire pour fournir le service, soutenir la securite, respecter la loi ou suivre les instructions utilisateur.'],
            ['Paiements et services', 'Les frais, abonnements, consultations, provisions, remboursements, taxes et frais de services juridiques peuvent etre soumis a des conditions supplementaires affichees dans la plateforme ou convenues entre client et avocat. LexOne n est pas responsable des litiges concernant conseils juridiques, representation, honoraires ou resultats entre clients et avocats, sauf obligation legale.'],
            ['Disponibilite et services tiers', 'LexOne peut dependre de services tiers d hebergement, paiement, email, messagerie, analyse, identite et autres. Nous pouvons modifier, suspendre ou arreter des fonctionnalites a tout moment. Nous ne garantissons pas une disponibilite ininterrompue ou sans erreur.'],
            ['Limitation de responsabilite', 'Dans toute la mesure permise par la loi, LexOne et ses societes affiliees ne sont pas responsables des dommages indirects, accessoires, speciaux, consecutifs, exemplaires ou punitifs, pertes de profits, pertes de donnees, resultats juridiques, negligence professionnelle des avocats ou dommages dus a des evenements hors de notre controle raisonnable.'],
            ['Modifications et resiliation', 'Nous pouvons mettre a jour ces conditions periodiquement. L utilisation continue apres l entree en vigueur des changements signifie que vous acceptez les conditions revisees. Nous pouvons suspendre ou resilier l acces en cas d abus, risque legal, non-paiement, probleme de securite ou violation de ces conditions.'],
            ['Contact', 'Les questions concernant ces Conditions Generales peuvent etre envoyees via la page Contact.']
        ]
    }
};

class TermsCondition extends Component {
    render() {
        const language = (i18next.language || 'en').split('-')[0];
        const content = termsContent[language] || termsContent.en;

        return (
            <React.Fragment>
                <div className="container">
                    <div className="pt-5">
                        <div className="row px-3">
                            <div className="col-sm-4 col-md-3 col-lg-3 col-xl-2 pb-4 pb-lg-0 px-0">
                                <NavLink to="/contactus/form" className=""> <p className="txtClr mb-2 fM">{ i18next.t("Contact us") }</p></NavLink>
                                <NavLink to="/privacy-policy" className=""> <p className="txtClr mb-2 fM">{ i18next.t("Privacy Policy") }</p></NavLink>
                                <NavLink to="/terms-condition" className=""> <p className="mb-2 fM">{ content.title }</p></NavLink>
                                <NavLink to="/contracts" className=""> <p className="txtClr mb-2 fM">Contracts</p></NavLink>
                            </div>
                            <div className="col-sm-8 col-md-9 col-lg-9 col-xl-10 pl-0 pl-sm-3 pl-lg-0 pr-0">
                                <h1 className="fM font-xxl">{ content.title }</h1>
                                <p className="text-muted">{ content.updated }</p>
                                <p>{ content.intro }</p>
                                {content.sections.map(([heading, body]) => (
                                    <section className="mb-4" key={heading}>
                                        <h5 className="fM">{ heading }</h5>
                                        <p>{ body }</p>
                                    </section>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </React.Fragment>
        );
    }
}

export default withRouter(TermsCondition);
