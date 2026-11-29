// Mise en page des pages de texte (confidentialité, CGU, contact, réseaux).
import { icones } from './icones.mjs';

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
