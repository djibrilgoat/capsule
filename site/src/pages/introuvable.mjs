import { symbole } from '../icones.mjs';
import { lien } from '../gabarit.mjs';

const corps = (titre, texte, retour, contact, langue) => `<section class="introuvable" aria-labelledby="titre">
<div class="introuvable__symbole">${symbole(120, true)}</div>
<h1 id="titre" class="introuvable__titre">${titre}</h1>
<p>${texte}</p>
<p class="introuvable__liens"><a class="bouton-contour" href="${lien('accueil', langue)}">${retour}</a><a href="${lien('contact', langue)}">${contact}</a></p>
</section>`;

export default {
  cle: 'introuvable',
  fr: {
    titre: 'Page introuvable — Capsule',
    description: 'Cette page n’existe pas ou a changé d’adresse. Retourne à l’accueil de Capsule pour télécharger l’app.',
    corps: corps('PAGE INTROUVABLE.', 'La capsule est vide : cette page n’existe pas ou a changé d’adresse.', 'Retour à l’accueil', 'Signaler un lien cassé', 'fr'),
  },
  en: {
    titre: 'Page not found — Capsule',
    description: 'This page does not exist or has moved. Go back to the Capsule home page to download the app.',
    corps: corps('PAGE NOT FOUND.', 'The capsule is empty: this page does not exist or has moved.', 'Back to home', 'Report a broken link', 'en'),
  },
};
