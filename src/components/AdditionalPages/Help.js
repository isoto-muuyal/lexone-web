import React, { Component } from 'react';
import { NavLink } from 'react-router-dom';
import i18next from 'i18next';

const helpContent = {
    en: {
        title: 'Help Center',
        subtitle: 'Find answers, guides, and support for using LexOne.',
        sections: [
            {
                heading: 'Getting started',
                items: [
                    { q: 'What is LexOne?', a: 'LexOne is a platform that connects clients with licensed attorneys and helps law firms manage their practice — including appointments, cases, documents, and client communications.' },
                    { q: 'Who can use LexOne?', a: 'LexOne is available to individual clients (looking for legal help), attorneys (managing their practice), and law offices (despachos) that manage multiple attorneys.' },
                    { q: 'Is LexOne free?', a: 'Clients can use LexOne for free. Attorneys can start with a free trial and then subscribe to a Basic or Pro plan. Law offices contact us for pricing.' },
                ]
            },
            {
                heading: 'For attorneys',
                items: [
                    { q: 'How do I set my availability?', a: 'Go to My Calendar → Edit Availability. You can set one or more time blocks per day, for each day of the week.' },
                    { q: 'How do I manage cases?', a: 'From your dashboard go to Cases. You can create a case, add activities, upload documents, and link a client to each case.' },
                    { q: 'How does the subscription work?', a: 'After your free trial, you choose a plan (Basic or Pro) and pay via Stripe or PayPal. Your plan renews monthly or annually. You can cancel at any time from Account → Subscription.' },
                    { q: 'Can I belong to a law office?', a: 'Yes. A law office admin can add you to their office. Once added, you appear in the office roster and your plan may be managed at the office level.' },
                ]
            },
            {
                heading: 'For clients',
                items: [
                    { q: 'How do I find a lawyer?', a: 'Use the Find Lawyers page to search by name or specialty. You can view a lawyer\'s public profile and book an appointment directly.' },
                    { q: 'How do I book an appointment?', a: 'Open a lawyer\'s public profile and select an available time slot. You will receive confirmation once the appointment is scheduled.' },
                    { q: 'Is my information private?', a: 'Yes. All personal information is encrypted and only visible to you and the attorney handling your case. LexOne staff cannot read your case documents or private messages.' },
                ]
            },
            {
                heading: 'Account and security',
                items: [
                    { q: 'I forgot my password.', a: 'On the login page click "Forgot password" and enter your email. You will receive a link to set a new password.' },
                    { q: 'How do I change the language?', a: 'Use the language selector in the footer to switch between English, Spanish, and French.' },
                    { q: 'How do I delete my account?', a: 'Go to the Delete Account page or contact us and we will process the request within 30 days.' },
                ]
            },
        ],
        contact_heading: 'Still need help?',
        contact_body: 'Send us a message and we will get back to you as soon as possible.',
        contact_btn: 'Contact us',
    },
    es: {
        title: 'Centro de Ayuda',
        subtitle: 'Encuentra respuestas, guias y soporte para usar LexOne.',
        sections: [
            {
                heading: 'Primeros pasos',
                items: [
                    { q: '¿Que es LexOne?', a: 'LexOne es una plataforma que conecta clientes con abogados certificados y ayuda a los despachos a gestionar su practica: citas, casos, documentos y comunicaciones con clientes.' },
                    { q: '¿Quien puede usar LexOne?', a: 'LexOne esta disponible para clientes que buscan ayuda legal, abogados que gestionan su practica y despachos juridicos con multiples abogados.' },
                    { q: '¿LexOne es gratuito?', a: 'Los clientes usan LexOne gratis. Los abogados comienzan con un periodo de prueba y luego se suscriben a un plan Basic o Pro. Los despachos pueden contactarnos para conocer precios.' },
                ]
            },
            {
                heading: 'Para abogados',
                items: [
                    { q: '¿Como configuro mi disponibilidad?', a: 'Ve a Mi Calendario → Editar Disponibilidad. Puedes definir uno o mas bloques de tiempo por dia, para cada dia de la semana.' },
                    { q: '¿Como gestiono los casos?', a: 'Desde tu panel ve a Casos. Puedes crear un caso, agregar actividades, subir documentos y vincular un cliente a cada caso.' },
                    { q: '¿Como funciona la suscripcion?', a: 'Despues de tu prueba gratuita, eliges un plan (Basic o Pro) y pagas via Stripe o PayPal. Tu plan se renueva mensual o anualmente. Puedes cancelar en cualquier momento desde Cuenta → Suscripcion.' },
                    { q: '¿Puedo pertenecer a un despacho?', a: 'Si. El administrador del despacho puede agregarte. Una vez incluido, aparecerias en el directorio del despacho y tu plan podria gestionarse a nivel de despacho.' },
                ]
            },
            {
                heading: 'Para clientes',
                items: [
                    { q: '¿Como encuentro un abogado?', a: 'Usa la pagina Encontrar Abogados para buscar por nombre o especialidad. Puedes ver el perfil publico del abogado y reservar una cita directamente.' },
                    { q: '¿Como reservo una cita?', a: 'Abre el perfil publico de un abogado y selecciona un horario disponible. Recibiras confirmacion una vez agendada la cita.' },
                    { q: '¿Mi informacion es privada?', a: 'Si. Toda la informacion personal esta encriptada y solo es visible para ti y el abogado encargado de tu caso. El personal de LexOne no puede leer tus documentos ni mensajes privados.' },
                ]
            },
            {
                heading: 'Cuenta y seguridad',
                items: [
                    { q: 'Olvide mi contrasena.', a: 'En la pagina de inicio de sesion haz clic en "Olvide mi contrasena" e ingresa tu correo. Recibiras un enlace para establecer una nueva contrasena.' },
                    { q: '¿Como cambio el idioma?', a: 'Usa el selector de idioma en el pie de pagina para cambiar entre ingles, espanol y frances.' },
                    { q: '¿Como elimino mi cuenta?', a: 'Ve a la pagina Eliminar cuenta o contactanos y procesaremos tu solicitud en un plazo de 30 dias.' },
                ]
            },
        ],
        contact_heading: '¿Necesitas mas ayuda?',
        contact_body: 'Envianos un mensaje y te responderemos lo antes posible.',
        contact_btn: 'Contactar',
    },
    fr: {
        title: 'Centre d aide',
        subtitle: 'Trouvez des reponses, guides et assistance pour utiliser LexOne.',
        sections: [
            {
                heading: 'Premiers pas',
                items: [
                    { q: 'Qu est-ce que LexOne ?', a: 'LexOne est une plateforme qui met en relation des clients avec des avocats agrees et aide les cabinets a gerer leur activite : rendez-vous, dossiers, documents et communications clients.' },
                    { q: 'Qui peut utiliser LexOne ?', a: 'LexOne est disponible pour les clients cherchant une aide juridique, les avocats gerant leur activite, et les cabinets avec plusieurs avocats.' },
                    { q: 'LexOne est-il gratuit ?', a: 'Les clients utilisent LexOne gratuitement. Les avocats commencent par un essai gratuit puis souscrivent un abonnement Basic ou Pro. Les cabinets peuvent nous contacter pour les tarifs.' },
                ]
            },
            {
                heading: 'Pour les avocats',
                items: [
                    { q: 'Comment definir mes disponibilites ?', a: 'Allez dans Mon Calendrier → Modifier les disponibilites. Vous pouvez definir un ou plusieurs creneaux horaires par jour, pour chaque jour de la semaine.' },
                    { q: 'Comment gerer les dossiers ?', a: 'Depuis votre tableau de bord, allez dans Dossiers. Vous pouvez creer un dossier, ajouter des activites, televerser des documents et lier un client a chaque dossier.' },
                    { q: 'Comment fonctionne l abonnement ?', a: 'Apres votre essai gratuit, choisissez un plan (Basic ou Pro) et payez via Stripe ou PayPal. Votre abonnement se renouvelle mensuellement ou annuellement. Vous pouvez annuler a tout moment depuis Compte → Abonnement.' },
                    { q: 'Puis-je rejoindre un cabinet ?', a: 'Oui. L administrateur du cabinet peut vous ajouter. Une fois integre, vous apparaissez dans le repertoire du cabinet et votre plan peut etre gere au niveau du cabinet.' },
                ]
            },
            {
                heading: 'Pour les clients',
                items: [
                    { q: 'Comment trouver un avocat ?', a: 'Utilisez la page Trouver des avocats pour rechercher par nom ou specialite. Vous pouvez consulter le profil public d un avocat et prendre rendez-vous directement.' },
                    { q: 'Comment prendre rendez-vous ?', a: 'Ouvrez le profil public d un avocat et selectionnez un creneau disponible. Vous recevrez une confirmation une fois le rendez-vous programme.' },
                    { q: 'Mes informations sont-elles privees ?', a: 'Oui. Toutes les informations personnelles sont chiffrees et visibles uniquement par vous et l avocat en charge de votre dossier. Le personnel de LexOne ne peut pas lire vos documents ni vos messages prives.' },
                ]
            },
            {
                heading: 'Compte et securite',
                items: [
                    { q: 'J ai oublie mon mot de passe.', a: 'Sur la page de connexion, cliquez sur "Mot de passe oublie" et entrez votre email. Vous recevrez un lien pour definir un nouveau mot de passe.' },
                    { q: 'Comment changer la langue ?', a: 'Utilisez le selecteur de langue dans le pied de page pour basculer entre anglais, espagnol et francais.' },
                    { q: 'Comment supprimer mon compte ?', a: 'Rendez-vous sur la page Supprimer le compte ou contactez-nous et nous traiterons votre demande dans un delai de 30 jours.' },
                ]
            },
        ],
        contact_heading: 'Besoin d aide supplementaire ?',
        contact_body: 'Envoyez-nous un message et nous vous repondrons dans les plus brefs delais.',
        contact_btn: 'Nous contacter',
    },
};

class Help extends Component {
    constructor(props) {
        super(props);
        this.state = { open: {} };
    }

    toggle = (key) => {
        this.setState((prev) => ({ open: { ...prev.open, [key]: !prev.open[key] } }));
    };

    render() {
        const lang = (i18next.language || 'en').split('-')[0];
        const content = helpContent[lang] || helpContent.en;

        return (
            <React.Fragment>
                <div className="container pb-5">
                    <div className="pt-5">
                        <div className="row px-3">
                            {/* Sidebar nav */}
                            <div className="col-sm-4 col-md-3 col-lg-3 col-xl-2 pb-4 pb-lg-0 px-0">
                                <NavLink to="/contactus/form" className=""><p className="txtClr mb-2 fM">{i18next.t('Contact us')}</p></NavLink>
                                <NavLink to="/help" className=""><p className="mb-2 fM">{i18next.t('Help')}</p></NavLink>
                                <NavLink to="/privacy-policy" className=""><p className="txtClr mb-2 fM">{i18next.t('Privacy Policy')}</p></NavLink>
                                <NavLink to="/terms-condition" className=""><p className="txtClr mb-2 fM">{i18next.t('Terms and Condition')}</p></NavLink>
                            </div>

                            {/* Main content */}
                            <div className="col-sm-8 col-md-9 col-lg-9 col-xl-10 pl-0 pl-sm-3 pl-lg-0 pr-0">
                                <h1 className="fM font-xxl mb-1">{content.title}</h1>
                                <p className="text-muted mb-5">{content.subtitle}</p>

                                {content.sections.map((section) => (
                                    <section key={section.heading} className="mb-5">
                                        <h5 className="fM mb-3" style={{ borderBottom: '1px solid #eee', paddingBottom: 8 }}>
                                            {section.heading}
                                        </h5>
                                        {section.items.map((item, idx) => {
                                            const key = `${section.heading}-${idx}`;
                                            const isOpen = this.state.open[key];
                                            return (
                                                <div key={key} className="mb-3">
                                                    <button
                                                        onClick={() => this.toggle(key)}
                                                        style={{
                                                            background: 'none', border: 'none', padding: 0,
                                                            textAlign: 'left', cursor: 'pointer', width: '100%',
                                                            display: 'flex', justifyContent: 'space-between',
                                                            alignItems: 'flex-start', gap: 8,
                                                        }}
                                                    >
                                                        <span className="fM" style={{ fontSize: '0.95rem' }}>{item.q}</span>
                                                        <span style={{ flexShrink: 0, color: '#C09B4B', fontWeight: 'bold', fontSize: '1.1rem' }}>
                                                            {isOpen ? '−' : '+'}
                                                        </span>
                                                    </button>
                                                    {isOpen && (
                                                        <p className="text-muted mt-2 mb-0" style={{ paddingLeft: 4, lineHeight: 1.6 }}>
                                                            {item.a}
                                                        </p>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </section>
                                ))}

                                {/* Contact block */}
                                <div className="my-card p-4 text-center mt-4" style={{ background: 'rgba(192,155,75,0.06)', border: '1px solid #e8dcc9' }}>
                                    <h5 className="fM mb-2">{content.contact_heading}</h5>
                                    <p className="text-muted mb-4">{content.contact_body}</p>
                                    <NavLink to="/contactus/form">
                                        <button className="PrimaryBtn" style={{ minWidth: 160, padding: '10px 32px' }}>
                                            {content.contact_btn}
                                        </button>
                                    </NavLink>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </React.Fragment>
        );
    }
}

export default Help;
