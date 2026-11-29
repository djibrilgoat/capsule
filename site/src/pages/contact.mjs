import config from '../../config.mjs';
import { article, externe } from '../article.mjs';
import { icones } from '../icones.mjs';
import { lien } from '../gabarit.mjs';

const adresse = `<p class="adresse">${icones.mail()}<a href="mailto:${config.email}">${config.email}</a></p>`;

const fr = article({
  titre: 'CONTACT',
  chapo: 'Une question, un bug, une idée : écris-moi.',
  avant: adresse,
  sections: [
    [
      'Pour un bug',
      `<p>Précise ton système (Windows ou Mac), la version de Capsule et ce que tu faisais quand le problème est arrivé. Tu peux aussi le signaler sur ${externe(config.tickets, 'GitHub')}.</p>`,
    ],
    [
      'Pour tes données',
      `<p>Pour exercer tes droits RGPD (accès, effacement, opposition…), écris à la même adresse. Tout est expliqué dans la <a href="${lien('confidentialite', 'fr')}">politique de confidentialité</a>.</p>`,
    ],
  ],
});

const en = article({
  titre: 'CONTACT',
  chapo: 'A question, a bug, an idea: write to me.',
  avant: adresse,
  sections: [
    [
      'For a bug',
      `<p>Tell me your system (Windows or Mac), your Capsule version and what you were doing when the problem happened. You can also report it on ${externe(config.tickets, 'GitHub')}.</p>`,
    ],
    [
      'For your data',
      `<p>To exercise your GDPR rights (access, deletion, objection…), write to the same address. Everything is explained in the <a href="${lien('confidentialite', 'en')}">privacy policy</a>.</p>`,
    ],
  ],
});

export default {
  cle: 'contact',
  fr: {
    titre: 'Contact — Capsule',
    description: 'Une question, un bug ou une idée pour Capsule : écris directement par e-mail.',
    corps: fr,
  },
  en: {
    titre: 'Contact — Capsule',
    description: 'A question, a bug or an idea for Capsule: write directly by email.',
    corps: en,
  },
};
