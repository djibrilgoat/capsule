import { article } from '../article.mjs';
import { lien } from '../gabarit.mjs';

// Formulaire de contact : envoyé à /api/contact (fonction Cloudflare), qui transmet le message par e-mail.
// Aucune adresse n'est affichée sur le site.
const T = {
  fr: {
    nom: 'Ton prénom',
    nomAide: 'Facultatif',
    email: 'Ton e-mail',
    emailAide: 'Pour que je puisse te répondre',
    sujet: 'Sujet',
    sujets: [['question', 'Une question'], ['bug', 'Un bug'], ['idee', 'Une idée'], ['donnees', 'Mes données (RGPD)'], ['autre', 'Autre chose']],
    message: 'Ton message',
    messageAide: 'Pour un bug : ton système (Windows ou Mac), ta version de Capsule et ce que tu faisais.',
    envoyer: 'Envoyer le message',
    envoi: 'Envoi…',
    piege: 'Ne remplis pas ce champ',
    mentions: (conf) => `Ton e-mail et ton message servent seulement à te répondre. <a href="${conf}">En savoir plus</a>.`,
    ok: 'Message envoyé. Je te réponds dès que possible, par e-mail.',
    champs: 'Vérifie ton e-mail et écris un message d’au moins 10 caractères.',
    nonConfigure: 'Le formulaire n’est pas encore branché. Réessaie un peu plus tard.',
    erreur: 'L’envoi n’a pas marché. Réessaie dans un instant.',
  },
  en: {
    nom: 'Your first name',
    nomAide: 'Optional',
    email: 'Your email',
    emailAide: 'So I can answer you',
    sujet: 'Subject',
    sujets: [['question', 'A question'], ['bug', 'A bug'], ['idee', 'An idea'], ['donnees', 'My data (GDPR)'], ['autre', 'Something else']],
    message: 'Your message',
    messageAide: 'For a bug: your system (Windows or Mac), your Capsule version and what you were doing.',
    envoyer: 'Send the message',
    envoi: 'Sending…',
    piege: 'Do not fill in this field',
    mentions: (conf) => `Your email and message are only used to answer you. <a href="${conf}">Learn more</a>.`,
    ok: 'Message sent. I will answer you by email as soon as I can.',
    champs: 'Check your email and write a message of at least 10 characters.',
    nonConfigure: 'The form is not connected yet. Try again a bit later.',
    erreur: 'Sending failed. Try again in a moment.',
  },
};

const formulaire = (l) => {
  const t = T[l];
  return `<form class="formulaire" method="post" action="/api/contact" data-contact
  data-ok="${t.ok}" data-champs="${t.champs}" data-non-configure="${t.nonConfigure}" data-erreur="${t.erreur}" data-envoi="${t.envoi}">
<input type="hidden" name="langue" value="${l}">
<input type="hidden" name="debut" value="" data-debut>
<div class="champ champ--piege" aria-hidden="true"><label for="site_web">${t.piege}</label><input id="site_web" name="site_web" type="text" tabindex="-1" autocomplete="off"></div>
<div class="formulaire__ligne">
<div class="champ"><label for="nom">${t.nom} <span>${t.nomAide}</span></label><input id="nom" name="nom" type="text" maxlength="80" autocomplete="given-name"></div>
<div class="champ"><label for="email">${t.email} <span>${t.emailAide}</span></label><input id="email" name="email" type="email" maxlength="200" autocomplete="email" required></div>
</div>
<div class="champ"><label for="sujet">${t.sujet}</label><select id="sujet" name="sujet">${t.sujets.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select></div>
<div class="champ"><label for="message">${t.message} <span>${t.messageAide}</span></label><textarea id="message" name="message" rows="6" minlength="10" maxlength="5000" required></textarea></div>
<div class="formulaire__pied">
<button class="bouton-contour bouton-plein" type="submit" data-envoyer>${t.envoyer}</button>
<p class="formulaire__mentions">${t.mentions(lien('confidentialite', l))}</p>
</div>
<p class="formulaire__statut" role="status" data-statut-contact></p>
</form>`;
};

const fr = article({
  titre: 'CONTACT',
  chapo: 'Une question, un bug, une idée : écris-moi, je te réponds par e-mail.',
  avant: formulaire('fr'),
});

const en = article({
  titre: 'CONTACT',
  chapo: 'A question, a bug, an idea: write to me, I will answer by email.',
  avant: formulaire('en'),
});

export default {
  cle: 'contact',
  scripts: true,
  fr: {
    titre: 'Contact — Capsule',
    description: 'Une question, un bug ou une idée pour Capsule : écris-moi depuis ce formulaire, je te réponds par e-mail.',
    corps: fr,
  },
  en: {
    titre: 'Contact — Capsule',
    description: 'A question, a bug or an idea for Capsule: write to me with this form, I will answer you by email.',
    corps: en,
  },
};

// Pages de retour pour les navigateurs sans JavaScript (le formulaire redirige vers elles).
const retour = (cle, titre, texte, bouton, l) => ({
  titre: `${titre} — Capsule`,
  description: `${texte} ${l === 'fr' ? 'Retour au site Capsule.' : 'Back to the Capsule website.'}`,
  corps: `<section class="introuvable" aria-labelledby="titre"><h1 id="titre" class="introuvable__titre">${titre.toUpperCase()}.</h1><p>${texte}</p><p class="introuvable__liens"><a class="bouton-contour" href="${lien(cle === 'contactMerci' ? 'accueil' : 'contact', l)}">${bouton}</a></p></section>`,
});

export const merci = {
  cle: 'contactMerci',
  fr: retour('contactMerci', 'Message envoyé', T.fr.ok, 'Retour à l’accueil', 'fr'),
  en: retour('contactMerci', 'Message sent', T.en.ok, 'Back to home', 'en'),
};

export const erreur = {
  cle: 'contactErreur',
  fr: retour('contactErreur', 'Message non envoyé', `${T.fr.erreur} Vérifie aussi ton e-mail et la longueur de ton message.`, 'Revenir au formulaire', 'fr'),
  en: retour('contactErreur', 'Message not sent', `${T.en.erreur} Also check your email and the length of your message.`, 'Back to the form', 'en'),
};
