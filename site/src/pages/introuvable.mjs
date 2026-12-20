// Page 404 (FR et EN), DA V2 : section noire, une note à la main, trois chemins pour repartir.
import { symbole, fleche } from '../icones.mjs';
import { lien } from '../gabarit.mjs';

const T = {
  fr: {
    titre: 'Page introuvable — Capsule',
    description: 'Cette page n’existe pas ou a changé d’adresse. Retourne à l’accueil de Capsule, reçois le guide offert ou découvre tout ce que fait l’app.',
    h1: ['Cette page a pris', 'une pause.'],
    texte: 'Elle n’existe pas, ou elle a changé d’adresse. Ton projet, lui, peut repartir d’ici.',
    note: 'pas de panique, on repart',
    accueil: 'Retour à l’accueil',
    guide: 'Recevoir le guide offert',
    fonctions: 'Voir tout ce que fait Capsule',
    contact: 'Signaler un lien cassé',
  },
  en: {
    titre: 'Page not found — Capsule',
    description: 'This page does not exist or has moved. Go back to the Capsule home page, get the free guide or see everything the app does.',
    h1: ['This page is', 'on a break.'],
    texte: 'It does not exist, or it has moved. Your project can start again from here.',
    note: 'no panic, we start again',
    accueil: 'Back to home',
    guide: 'Get the free guide',
    fonctions: 'See everything Capsule does',
    contact: 'Report a broken link',
  },
};

const corps = (l) => {
  const t = T[l];
  return `<section class="s sombre introuvable-v2" aria-labelledby="titre">
<div class="introuvable-v2__symbole">${symbole(96, true)}</div>
<h1 id="titre" class="introuvable-v2__titre">${t.h1[0]}<br><span class="v">${t.h1[1]}</span></h1>
<p class="note c">${t.note}${fleche('fleche')}</p>
<p class="corps c">${t.texte}</p>
<div class="ctas c">
<a class="btn-blanc" href="${lien('accueil', l)}">${t.accueil}</a>
<a class="btn-contour" href="${lien('accueil', l, 'guide')}">${t.guide}</a>
</div>
<p class="introuvable-v2__liens c"><a href="${lien('fonctions', l)}">${t.fonctions}</a><a href="${lien('contact', l)}">${t.contact}</a></p>
</section>`;
};

export default {
  cle: 'introuvable',
  fr: { titre: T.fr.titre, description: T.fr.description, corps: corps('fr') },
  en: { titre: T.en.titre, description: T.en.description, corps: corps('en') },
};
