// Default Help Center text (editable from Admin → Site content). Format: see ./markdown.js.
// "## " = section, "### " = question (shown as an expandable item), text below = answer.
// The "Still need help? / Contact us" box is part of the page, not of this text.

const helpContent = {
    en: {
        title: 'Help Center',
        body: `Find answers about how LexOne works. If you cannot find what you need, [contact us](/contactus/form).

## Getting started

### What is LexOne?
LexOne is a platform that connects people and businesses with independent lawyers and law firms. Clients find a lawyer, book appointments and follow their cases; lawyers and law offices manage their practice in one place.

### Who can use LexOne?
- **Clients** looking for legal help.
- **Lawyers** who want to offer their services and manage their practice.
- **Law offices** that manage several lawyers and staff members.

### How much does it cost?
Clients can search for and contact lawyers for free. Lawyers and law offices use a subscription plan; prices are shown during sign-up and in Account → Subscription.

### How do I create an account?
Choose **Get started**, select client, lawyer or law office, and complete the form. Lawyers verify their cédula profesional with the PDF issued by the SEP before the account is created.

## For clients

### How do I find a lawyer?
Use [Find lawyers](/find-lawyers) to search by name, practice area or location, and open a profile to see experience, fees, reviews and availability.

### How do I book an appointment?
Open the lawyer's profile, choose an available time and confirm. You receive a confirmation and reminders, and you can see your appointments in My appointments.

### How do I follow my case?
In My cases you can see the status, activities and documents your lawyer shares with you, and send messages to your lawyer.

### Is my information private?
Your information is only shared with the lawyers you decide to contact. Read our [Privacy Policy](/privacy-policy) for details.

## For lawyers and law offices

### How do I set my availability?
Go to Calendar → Availability and set your working hours for each day. Clients can only book free time slots.

### How do I manage clients and cases?
From your dashboard open Clients or Cases to create records, add activities, upload documents and share updates with your clients.

### How does the subscription work?
After the trial period you choose a plan and pay with the payment methods shown at checkout. The plan renews automatically until you cancel it from Account → Subscription.

### How do I add members to my law office?
In the law office dashboard choose **Add member** and select Lawyer or Staff. Lawyers need a verified cédula profesional and use a lawyer seat; staff members do not.

## Account and security

### I forgot my password
On the sign-in page choose **Forgot password** and follow the link we send to your email.

### How do I change the language?
Use the language selector at the bottom of any page.

### How do I delete my account?
Go to [Delete account](/delete) or [contact us](/contactus/form). We process requests within 30 days.`,
        contact_heading: 'Still need help?',
        contact_body: 'Send us a message and we will get back to you as soon as possible.',
        contact_btn: 'Contact us',
    },
    es: {
        title: 'Centro de ayuda',
        body: `Encuentra respuestas sobre cómo funciona LexOne. Si no encuentras lo que buscas, [contáctanos](/contactus/form).

## Primeros pasos

### ¿Qué es LexOne?
LexOne es una plataforma que conecta a personas y empresas con abogados y despachos independientes. Los clientes encuentran un abogado, agendan citas y dan seguimiento a sus casos; los abogados y despachos gestionan su práctica en un solo lugar.

### ¿Quién puede usar LexOne?
- **Clientes** que buscan ayuda legal.
- **Abogados** que quieren ofrecer sus servicios y gestionar su práctica.
- **Despachos** que administran a varios abogados y personal.

### ¿Cuánto cuesta?
Los clientes pueden buscar y contactar abogados sin costo. Los abogados y despachos usan un plan de suscripción; los precios se muestran durante el registro y en Cuenta → Suscripción.

### ¿Cómo creo una cuenta?
Elige **Comenzar**, selecciona cliente, abogado o despacho y completa el formulario. Los abogados verifican su cédula profesional con el PDF emitido por la SEP antes de crear la cuenta.

## Para clientes

### ¿Cómo encuentro un abogado?
Usa [Buscar abogados](/find-lawyers) para buscar por nombre, área de práctica o ubicación, y abre un perfil para ver experiencia, honorarios, reseñas y disponibilidad.

### ¿Cómo agendo una cita?
Abre el perfil del abogado, elige un horario disponible y confirma. Recibirás una confirmación y recordatorios, y podrás ver tus citas en Mis citas.

### ¿Cómo doy seguimiento a mi caso?
En Mis casos puedes ver el estado, las actividades y los documentos que tu abogado comparte contigo, y enviarle mensajes.

### ¿Mi información es privada?
Tu información solo se comparte con los abogados que decides contactar. Consulta nuestra [Política de privacidad](/privacy-policy) para más detalles.

## Para abogados y despachos

### ¿Cómo configuro mi disponibilidad?
Ve a Calendario → Disponibilidad y define tu horario para cada día. Los clientes solo pueden agendar en horarios libres.

### ¿Cómo gestiono clientes y casos?
Desde tu panel abre Clientes o Casos para crear registros, agregar actividades, subir documentos y compartir avances con tus clientes.

### ¿Cómo funciona la suscripción?
Al terminar el periodo de prueba eliges un plan y pagas con los métodos de pago que se muestran al contratar. El plan se renueva automáticamente hasta que lo canceles en Cuenta → Suscripción.

### ¿Cómo agrego integrantes a mi despacho?
En el panel del despacho elige **Agregar integrante** y selecciona Abogado o Personal. Los abogados necesitan una cédula profesional verificada y ocupan un lugar de abogado; el personal no.

## Cuenta y seguridad

### Olvidé mi contraseña
En la página de inicio de sesión elige **Olvidé mi contraseña** y sigue el enlace que enviaremos a tu correo.

### ¿Cómo cambio el idioma?
Usa el selector de idioma al final de cualquier página.

### ¿Cómo elimino mi cuenta?
Ve a [Eliminar cuenta](/delete) o [contáctanos](/contactus/form). Atendemos las solicitudes en un plazo de 30 días.`,
        contact_heading: '¿Necesitas más ayuda?',
        contact_body: 'Envíanos un mensaje y te responderemos lo antes posible.',
        contact_btn: 'Contáctanos',
    },
    fr: {
        title: "Centre d'aide",
        body: `Trouvez des réponses sur le fonctionnement de LexOne. Si vous ne trouvez pas ce que vous cherchez, [contactez-nous](/contactus/form).

## Premiers pas

### Qu'est-ce que LexOne ?
LexOne est une plateforme qui met en relation des particuliers et des entreprises avec des avocats et des cabinets indépendants. Les clients trouvent un avocat, prennent rendez-vous et suivent leurs dossiers ; les avocats et les cabinets gèrent leur activité au même endroit.

### Qui peut utiliser LexOne ?
- **Les clients** qui recherchent une aide juridique.
- **Les avocats** qui souhaitent proposer leurs services et gérer leur activité.
- **Les cabinets** qui gèrent plusieurs avocats et collaborateurs.

### Combien ça coûte ?
Les clients peuvent rechercher et contacter des avocats gratuitement. Les avocats et les cabinets utilisent un abonnement ; les prix sont indiqués lors de l'inscription et dans Compte → Abonnement.

### Comment créer un compte ?
Choisissez **Commencer**, sélectionnez client, avocat ou cabinet et remplissez le formulaire. Les avocats vérifient leur cédula profesional avec le PDF délivré par la SEP avant la création du compte.

## Pour les clients

### Comment trouver un avocat ?
Utilisez [Trouver un avocat](/find-lawyers) pour rechercher par nom, domaine ou lieu, et ouvrez un profil pour voir l'expérience, les honoraires, les avis et les disponibilités.

### Comment prendre rendez-vous ?
Ouvrez le profil de l'avocat, choisissez un créneau disponible et confirmez. Vous recevez une confirmation et des rappels, et vos rendez-vous apparaissent dans Mes rendez-vous.

### Comment suivre mon dossier ?
Dans Mes dossiers, vous voyez l'état, les activités et les documents que votre avocat partage avec vous, et vous pouvez lui envoyer des messages.

### Mes informations sont-elles privées ?
Vos informations ne sont partagées qu'avec les avocats que vous choisissez de contacter. Consultez notre [Politique de confidentialité](/privacy-policy).

## Pour les avocats et les cabinets

### Comment définir mes disponibilités ?
Allez dans Calendrier → Disponibilités et définissez vos horaires pour chaque jour. Les clients ne peuvent réserver que les créneaux libres.

### Comment gérer mes clients et dossiers ?
Depuis votre tableau de bord, ouvrez Clients ou Dossiers pour créer des fiches, ajouter des activités, téléverser des documents et partager l'avancement avec vos clients.

### Comment fonctionne l'abonnement ?
Après la période d'essai, vous choisissez un plan et payez avec les moyens de paiement proposés. Le plan se renouvelle automatiquement jusqu'à son annulation dans Compte → Abonnement.

### Comment ajouter des membres à mon cabinet ?
Dans le tableau de bord du cabinet, choisissez **Ajouter un membre** puis Avocat ou Collaborateur. Les avocats ont besoin d'une cédula profesional vérifiée et occupent une place d'avocat ; les collaborateurs non.

## Compte et sécurité

### J'ai oublié mon mot de passe
Sur la page de connexion, choisissez **Mot de passe oublié** et suivez le lien envoyé à votre adresse e-mail.

### Comment changer la langue ?
Utilisez le sélecteur de langue en bas de chaque page.

### Comment supprimer mon compte ?
Allez sur [Supprimer le compte](/delete) ou [contactez-nous](/contactus/form). Nous traitons les demandes sous 30 jours.`,
        contact_heading: "Besoin d'aide supplémentaire ?",
        contact_body: 'Envoyez-nous un message et nous vous répondrons dans les plus brefs délais.',
        contact_btn: 'Nous contacter',
    },
};

export default helpContent;
