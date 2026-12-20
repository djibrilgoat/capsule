// Gabarit commun : <head>, en-tête, pied de page. Chaque page ne fournit que son contenu.
import config from '../config.mjs';
import { symbole } from './icones.mjs';

// Une page = une clé, une adresse par langue. Les liens internes passent tous par ici.
export const routes = {
  accueil: { fr: '/', en: '/en/' },
  confidentialite: { fr: '/confidentialite/', en: '/en/privacy/' },
  cgu: { fr: '/cgu/', en: '/en/terms/' },
  contact: { fr: '/contact/', en: '/en/contact/' },
  reseaux: { fr: '/reseaux/', en: '/en/social/' },
  introuvable: { fr: '/404.html', en: '/en/404.html' },
  contactMerci: { fr: '/contact/merci/', en: '/en/contact/thanks/' },
  contactErreur: { fr: '/contact/erreur/', en: '/en/contact/error/' },
  rejoindre: { fr: '/rejoindre/', en: '/en/join/' },
  fonctions: { fr: '/fonctions/', en: '/en/features/' },
  guideMerci: { fr: '/guide/merci/', en: '/en/guide/thanks/' },
  guideErreur: { fr: '/guide/erreur/', en: '/en/guide/error/' },
};

// Pages techniques : hors sitemap, non indexées.
export const nonIndexables = new Set(['introuvable', 'contactMerci', 'contactErreur', 'rejoindre', 'guideMerci', 'guideErreur']);

export const lien = (cle, langue, ancre = '') => routes[cle][langue] + (ancre ? `#${ancre}` : '');

// Liens d'en-tête : les ancres de l'accueil, puis la page Fonctions.
const accueilAncre = (l, a) => lien('accueil', l, a);

const textes = {
  fr: {
    locale: 'fr_FR',
    evitement: 'Aller au contenu',
    accueil: 'Capsule, accueil',
    autreLangue: { code: 'en', libelle: 'English' },
    navSections: 'Sections',
    sections: [
      ['Comment ça marche', accueilAncre('fr', 'cycle')],
      ['Ce que tu reçois', accueilAncre('fr', 'pile')],
      ['Le guide offert', accueilAncre('fr', 'guide')],
      ['Questions', accueilAncre('fr', 'faq')],
      ['Fonctions', lien('fonctions', 'fr')],
    ],
    telecharger: 'Télécharger',
    navPied: 'Liens utiles',
    pied: [
      ['Fonctions', lien('fonctions', 'fr')],
      ['Confidentialité', lien('confidentialite', 'fr')],
      ['CGU et mentions légales', lien('cgu', 'fr')],
      ['Réseaux', lien('reseaux', 'fr')],
      ['Contact', lien('contact', 'fr')],
      ['Code sur GitHub', config.depot],
    ],
    concu: `Conçu par ${config.auteur}. Sans cookie ni traceur.`,
    ogAlt: 'Un projet à 100K : le guide offert avec Capsule, sur fond noir.',
  },
  en: {
    locale: 'en_US',
    evitement: 'Skip to content',
    accueil: 'Capsule, home',
    autreLangue: { code: 'fr', libelle: 'Français' },
    navSections: 'Sections',
    sections: [
      ['How it works', accueilAncre('en', 'cycle')],
      ['What you get', accueilAncre('en', 'pile')],
      ['The free guide', accueilAncre('en', 'guide')],
      ['Questions', accueilAncre('en', 'faq')],
      ['Features', lien('fonctions', 'en')],
    ],
    telecharger: 'Download',
    navPied: 'Useful links',
    pied: [
      ['Features', lien('fonctions', 'en')],
      ['Privacy', lien('confidentialite', 'en')],
      ['Terms and legal notice', lien('cgu', 'en')],
      ['Social', lien('reseaux', 'en')],
      ['Contact', lien('contact', 'en')],
      ['Code on GitHub', config.depot],
    ],
    concu: `Designed by ${config.auteur}. No cookies, no trackers.`,
    ogAlt: 'Un projet à 100K: the free guide that comes with Capsule, on a black background.',
  },
};

const echapper = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Typographie française : espace insécable avant : ; ? et à l'intérieur des guillemets.
// Les balises et leurs attributs sont laissés tels quels.
export function typographie(html) {
  return html.replace(/(>|^)([^<]+)/g, (m, avant, texte) =>
    avant +
    texte
      .replace(/ ([:;?»])/g, ' $1')
      .replace(/« /g, '« '),
  );
}

/**
 * @param {object} p
 * @param {'fr'|'en'} p.langue
 * @param {string} p.cle          clé de routes
 * @param {string} p.titre        balise <title>
 * @param {string} p.description  meta description
 * @param {string} p.corps        contenu de <main>
 * @param {object} p.fichiers     chemins des ressources (avec empreinte)
 * @param {boolean} [p.scripts]   charge les scripts de l'accueil
 * @param {string} [p.donnees]    JSON-LD
 */
export function page({ langue, cle, titre, description, corps, fichiers, scripts = false, donnees = '', bandeau = '' }) {
  const t = textes[langue];
  const autre = t.autreLangue.code;
  const indexable = !nonIndexables.has(cle);
  const url = (l) => config.siteUrl + routes[cle][l];
  // Sur une 404, le sélecteur de langue mène à l'accueil de l'autre langue.
  const versAutre = indexable ? routes[cle][autre] : routes.accueil[autre];

  const tetes = [
    `<meta charset="utf-8">`,
    `<meta name="viewport" content="width=device-width, initial-scale=1">`,
    `<title>${echapper(titre)}</title>`,
    `<meta name="description" content="${echapper(description)}">`,
    indexable
      ? [
          `<link rel="canonical" href="${url(langue)}">`,
          `<link rel="alternate" hreflang="fr" href="${url('fr')}">`,
          `<link rel="alternate" hreflang="en" href="${url('en')}">`,
          `<link rel="alternate" hreflang="x-default" href="${url('fr')}">`,
        ].join('\n')
      : `<meta name="robots" content="noindex">`,
    `<meta name="theme-color" content="#0B0D0C">`,
    `<meta name="color-scheme" content="dark">`,
    `<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48 64x64">`,
    `<link rel="apple-touch-icon" href="/apple-touch-icon.png">`,
    `<link rel="preload" href="${fichiers.titre}" as="font" type="font/woff2" crossorigin>`,
    `<link rel="stylesheet" href="${fichiers.css}">`,
    // Scripts sur toutes les pages : détection du système, animations d'apparition, formulaire.
    `<script src="${fichiers.os}"></script>\n<script src="${fichiers.js}" defer></script>`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="Capsule">`,
    `<meta property="og:title" content="${echapper(titre)}">`,
    `<meta property="og:description" content="${echapper(description)}">`,
    indexable ? `<meta property="og:url" content="${url(langue)}">` : '',
    `<meta property="og:image" content="${config.siteUrl}/og.png">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${echapper(t.ogAlt)}">`,
    `<meta property="og:locale" content="${t.locale}">`,
    `<meta property="og:locale:alternate" content="${textes[autre].locale}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    donnees ? `<script type="application/ld+json">${donnees}</script>` : '',
  ].filter(Boolean);

  const pied = t.pied.map(([texte, href]) => `<li><a href="${href}"${href.startsWith('http') ? ' rel="noopener"' : ''}>${texte}</a></li>`).join('');
  const contenu = typeof corps === 'function' ? corps(fichiers) : corps;
  const { windows, mac } = config.telechargements;

  const html = `<!doctype html>
<html lang="${langue}" data-os="windows">
<head>
${tetes.join('\n')}
</head>
<body>
<a class="evitement" href="#contenu">${t.evitement}</a>
${bandeau}
<header class="entete">
<a class="marque" href="${routes.accueil[langue]}" aria-label="${t.accueil}">${symbole(28)}<span class="marque__nom" aria-hidden="true">Capsule</span></a>
<nav class="entete__nav" aria-label="${t.navSections}"><ul>${t.sections.map(([texte, href]) => `<li><a href="${href}">${texte}</a></li>`).join('')}</ul></nav>
<div class="entete__actions">
<a class="langue" href="${versAutre}" hreflang="${autre}" lang="${autre}" aria-label="${t.autreLangue.code.toUpperCase()}, ${t.autreLangue.libelle}">${t.autreLangue.code.toUpperCase()}</a>
<a class="cta cta--entete seulement-windows" href="${windows}" data-cible="windows">${t.telecharger}</a>
<a class="cta cta--entete seulement-mac" href="${mac}" data-cible="mac">${t.telecharger}</a>
</div>
</header>
<main id="contenu" tabindex="-1">
${contenu}
</main>
<footer class="pied">
<p class="pied__marque">${symbole(22)}<span>© 2026 Capsule, version ${config.version}</span></p>
<nav aria-label="${t.navPied}"><ul>${pied}</ul></nav>
<p class="pied__concu">${t.concu}</p>
</footer>
</body>
</html>
`;
  return langue === 'fr' ? typographie(html) : html;
}
