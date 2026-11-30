import config from '../../config.mjs';
import { article, externe } from '../article.mjs';
import { icones } from '../icones.mjs';
import { lien } from '../gabarit.mjs';

// Aucune adresse perso : le contact passe par les tickets GitHub, ou par une adresse dédiée si config.email est rempli.
const bloc = (l) =>
  config.email
    ? `<p class="adresse">${icones.mail()}<a href="mailto:${config.email}">${config.email}</a></p>`
    : `<p class="adresse">${icones.code()}<a href="${config.tickets}" rel="noopener">${l === 'fr' ? 'Ouvrir un ticket sur GitHub' : 'Open an issue on GitHub'}${icones.externe()}</a></p>`;

const fr = article({
  titre: 'CONTACT',
  chapo: 'Une question, un bug, une idée : écris-moi sur GitHub.',
  avant: bloc('fr'),
  sections: [
    [
      'Comment ça marche',
      `<p>Crée un compte GitHub gratuit si tu n’en as pas, puis ouvre un ticket. Je te réponds directement dessus. Les tickets sont publics : n’y écris aucune donnée personnelle.</p>`,
    ],
    [
      'Pour un bug',
      `<p>Précise ton système (Windows ou Mac), la version de Capsule et ce que tu faisais quand le problème est arrivé. Une capture d’écran aide beaucoup.</p>`,
    ],
    [
      'Pour tes données',
      `<p>Pour exercer tes droits RGPD (accès, effacement, opposition…), ouvre un ticket intitulé « Demande RGPD », sans détail personnel. Tout est expliqué dans la <a href="${lien('confidentialite', 'fr')}">politique de confidentialité</a>.</p>`,
    ],
  ],
});

const en = article({
  titre: 'CONTACT',
  chapo: 'A question, a bug, an idea: write to me on GitHub.',
  avant: bloc('en'),
  sections: [
    [
      'How it works',
      `<p>Create a free GitHub account if you do not have one, then open an issue. I answer you right there. Issues are public: do not write any personal data in them.</p>`,
    ],
    [
      'For a bug',
      `<p>Tell me your system (Windows or Mac), your Capsule version and what you were doing when the problem happened. A screenshot helps a lot.</p>`,
    ],
    [
      'For your data',
      `<p>To exercise your GDPR rights (access, deletion, objection…), open an issue titled “GDPR request”, without personal details. Everything is explained in the <a href="${lien('confidentialite', 'en')}">privacy policy</a>.</p>`,
    ],
  ],
});

export default {
  cle: 'contact',
  fr: {
    titre: 'Contact — Capsule',
    description: 'Une question, un bug ou une idée pour Capsule : ouvre un ticket sur GitHub, je te réponds directement.',
    corps: fr,
  },
  en: {
    titre: 'Contact — Capsule',
    description: 'A question, a bug or an idea for Capsule: open an issue on GitHub, I answer you right there.',
    corps: en,
  },
};
