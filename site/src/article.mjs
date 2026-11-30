// Mise en page des pages de texte (confidentialité, CGU, contact, réseaux).
import config from '../config.mjs';
import { icones } from './icones.mjs';
import { lien } from './gabarit.mjs';

// Moyen de contact : l'adresse dédiée si config.email est rempli, sinon la page Contact. Jamais d'adresse perso.
export const contact = (l) =>
  config.email
    ? `<a href="mailto:${config.email}">${config.email}</a>`
    : `<a href="${lien('contact', l)}">${l === 'fr' ? 'la page Contact' : 'the Contact page'}</a>`;

export const externe = (href, texte) => `<a href="${href}" rel="noopener">${texte}${icones.externe()}</a>`;

/**
 * @param {object} p
 * @param {string} p.titre       titre affiché (Anton, capitales)
 * @param {string} [p.chapo]     phrase d'introduction
 * @param {Array<[string, string]>} [p.sections]  [titre h2, HTML]
 * @param {string} [p.maj]       mention de mise à jour
 * @param {string} [p.avant]     HTML placé avant les sections
 */
export function article({ titre, chapo = '', sections = [], maj = '', avant = '' }) {
  const ancre = (s) =>
    s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `<article class="article">
<h1 class="article__titre">${titre}</h1>
${chapo ? `<p class="article__chapo">${chapo}</p>` : ''}
${avant}
${sections.map(([h2, html]) => `<section aria-labelledby="${ancre(h2)}"><h2 id="${ancre(h2)}">${h2}</h2>\n${html}\n</section>`).join('\n')}
${maj ? `<p class="article__maj">${maj}</p>` : ''}
</article>`;
}
