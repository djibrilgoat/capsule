// Pages de retour du guide offert : /guide/merci/ et /guide/erreur/ (non indexées).
// La page merci donne toujours les liens directs vers les PDF : l'e-mail n'est qu'une copie.
import config from '../../config.mjs';
import { icones } from '../icones.mjs';
import { lien } from '../gabarit.mjs';

const { windows, mac } = config.telechargements;
const g = config.guide;

const T = {
  fr: {
    titre: 'Ton guide est là.',
    tete: 'Ton guide Un projet à 100K — Capsule',
    description: 'Ton guide Un projet à 100K, en version téléphone et en A5 à imprimer. Une copie part aussi dans ta boîte mail.',
    telephone: 'Version téléphone',
    a5: 'Version A5 à imprimer',
    texte: 'Une copie part aussi dans ta boîte mail. Si tu ne la vois pas, regarde dans les indésirables.',
    note: 'commence par la page 2',
    capsule: 'Le guide dit quoi faire. Capsule le fait avec toi.',
    ctaWindows: 'Télécharger pour Windows',
    ctaMac: 'Télécharger pour Mac',
    mobile: 'Ouvre cette page sur ton ordinateur pour installer Capsule.',
    erreurTitre: 'Adresse à vérifier.',
    erreurTete: 'Adresse à vérifier — Capsule',
    erreurDescription: 'L’adresse e-mail ne semble pas valide. Reviens au formulaire du guide offert pour la corriger.',
    erreurTexte: 'L’adresse e-mail ne semble pas valide.',
    retour: 'Revenir au formulaire',
  },
  en: {
    titre: 'Your guide is here.',
    tete: 'Your guide Un projet à 100K — Capsule',
    description: 'Your guide Un projet à 100K, in a phone version and an A5 version to print. A copy is also on its way to your inbox.',
    telephone: 'Phone version',
    a5: 'A5 version to print',
    texte: 'A copy is also on its way to your inbox. If you do not see it, check your spam folder. The guide is in French.',
    note: 'start with page 2',
    capsule: 'The guide tells you what to do. Capsule does it with you.',
    ctaWindows: 'Download for Windows',
    ctaMac: 'Download for Mac',
    mobile: 'Open this page on your computer to install Capsule.',
    erreurTitre: 'Check your address.',
    erreurTete: 'Check your address — Capsule',
    erreurDescription: 'The email address does not look valid. Go back to the free guide form to fix it.',
    erreurTexte: 'The email address does not look valid.',
    retour: 'Back to the form',
  },
};

const corpsMerci = (l) => {
  const t = T[l];
  return `<section class="s sombre retour-guide" aria-labelledby="titre">
<h1 id="titre" class="retour-guide__titre">${t.titre}</h1>
<div class="ctas c">
<a class="btn-blanc" href="${g.telephone}" download>${icones.telecharger()}<span>${t.telephone}</span></a>
<a class="btn-blanc" href="${g.a5}" download>${icones.telecharger()}<span>${t.a5}</span></a>
</div>
<p class="corps c">${t.texte}</p>
<p class="note c">${t.note}</p>
</section>
<section class="s papier retour-guide__capsule" aria-label="Capsule">
<p class="phrase c">${t.capsule}</p>
<div class="ctas c">
<a class="cta seulement-windows" href="${windows}" data-cible="windows">${icones.telecharger()}<span class="cta__libelle">${t.ctaWindows}</span></a>
<a class="cta seulement-mac" href="${mac}" data-cible="mac">${icones.telecharger()}<span class="cta__libelle">${t.ctaMac}</span></a>
</div>
<p class="seulement-mobile seulement-linux corps c">${t.mobile}</p>
</section>`;
};

const corpsErreur = (l) => {
  const t = T[l];
  return `<section class="s sombre retour-guide" aria-labelledby="titre">
<h1 id="titre" class="retour-guide__titre">${t.erreurTitre}</h1>
<p class="corps c">${t.erreurTexte}</p>
<div class="ctas c"><a class="btn-blanc" href="${lien('accueil', l, 'guide')}">${t.retour}</a></div>
</section>`;
};

export const guideMerci = {
  cle: 'guideMerci',
  fr: { titre: T.fr.tete, description: T.fr.description, corps: corpsMerci('fr') },
  en: { titre: T.en.tete, description: T.en.description, corps: corpsMerci('en') },
};

export const guideErreur = {
  cle: 'guideErreur',
  fr: { titre: T.fr.erreurTete, description: T.fr.erreurDescription, corps: corpsErreur('fr') },
  en: { titre: T.en.erreurTete, description: T.en.erreurDescription, corps: corpsErreur('en') },
};
