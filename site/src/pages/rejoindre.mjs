import config from '../../config.mjs';
import { symbole } from '../icones.mjs';

// Page d'arrivée d'un lien de partage. La clé est après le # : elle reste dans le navigateur,
// cette page ne l'envoie nulle part et ne la lit même pas.
const corps = (t) => `<section class="introuvable" aria-labelledby="titre">
<div class="introuvable__symbole">${symbole(120, true)}</div>
<h1 id="titre" class="introuvable__titre">${t.titre}</h1>
<p>${t.texte}</p>
<ol class="rejoindre__etapes">
${t.etapes.map((e) => `<li>${e}</li>`).join('\n')}
</ol>
<p>${t.pasCapsule}</p>
<p class="introuvable__liens"><a class="bouton-contour bouton-plein" href="${config.telechargements.windows}">${t.windows}</a><a class="bouton-contour" href="${config.telechargements.mac}">${t.mac}</a></p>
<p class="article__maj">${t.secret}</p>
</section>`;

export default {
  cle: 'rejoindre',
  fr: {
    titre: 'Rejoindre un projet partagé — Capsule',
    description: 'On t’a partagé un projet Capsule : colle ce lien dans Capsule pour le recevoir.',
    corps: corps({
      titre: 'UN PROJET T’ATTEND.',
      texte: 'On t’a partagé la Constellation d’un projet. Pour la recevoir :',
      etapes: [
        'Copie l’adresse de cette page, en entier.',
        'Dans Capsule, ouvre Constellation, puis Choisir le projet, puis Rejoindre un projet partagé.',
        'Colle le lien : le projet arrive dans ta Capsule et se met à jour tout seul.',
      ],
      pasCapsule: 'Pas encore Capsule ? Installe-la, crée ta capsule, puis suis les étapes.',
      windows: 'Télécharger pour Windows',
      mac: 'Télécharger pour Mac',
      secret: 'Ce lien contient la clé du projet. Ne le partage qu’avec les personnes concernées.',
    }),
  },
  en: {
    titre: 'Join a shared project — Capsule',
    description: 'Someone shared a Capsule project with you: paste this link in Capsule to receive it.',
    corps: corps({
      titre: 'A PROJECT IS WAITING.',
      texte: 'Someone shared a project Constellation with you. To receive it:',
      etapes: [
        'Copy the full address of this page.',
        'In Capsule, open Constellation, then Choose project, then Join a shared project.',
        'Paste the link: the project lands in your Capsule and updates on its own.',
      ],
      pasCapsule: 'No Capsule yet? Install it, create your capsule, then follow the steps.',
      windows: 'Download for Windows',
      mac: 'Download for Mac',
      secret: 'This link holds the project key. Only share it with the people involved.',
    }),
  },
};
