// Construit le site dans dist/. Aucune dépendance : Node 18 ou plus suffit.
//   node build.mjs              construit et vérifie les liens internes
//   node build.mjs --externes   vérifie aussi que chaque lien externe répond
import { copyFile, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import config from './config.mjs';
import { page, routes, nonIndexables } from './src/gabarit.mjs';
import accueil from './src/pages/accueil.mjs';
import confidentialite from './src/pages/confidentialite.mjs';
import cgu from './src/pages/cgu.mjs';
import contact from './src/pages/contact.mjs';
import reseaux from './src/pages/reseaux.mjs';
import introuvable from './src/pages/introuvable.mjs';
import rejoindre from './src/pages/rejoindre.mjs';
import { merci, erreur } from './src/pages/contact.mjs';
import { cssAvantApres } from './src/accueil-donnees.mjs';

const ici = dirname(fileURLToPath(import.meta.url));
const dist = join(ici, 'dist');
const langues = ['fr', 'en'];
const pages = [accueil, confidentialite, cgu, contact, reseaux, introuvable, merci, erreur, rejoindre];

const empreinte = (contenu) => createHash('sha256').update(contenu).digest('hex').slice(0, 10);

async function ecrire(chemin, contenu) {
  await mkdir(dirname(chemin), { recursive: true });
  await writeFile(chemin, contenu);
}

// Publie une ressource sous /assets/<dossier>/<nom>.<empreinte>.<ext> et renvoie son URL.
async function publier(dossier, fichier, contenu) {
  const [nom, ext] = [fichier.replace(/\.[^.]+$/, ''), fichier.split('.').pop()];
  const url = `/assets/${dossier}/${nom}.${empreinte(contenu)}.${ext}`;
  await ecrire(join(dist, url), contenu);
  return url;
}

const minifierCss = (css) =>
  css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();

async function construire() {
  await rm(dist, { recursive: true, force: true });
  await mkdir(dist, { recursive: true });

  // Ressources avec empreinte
  const fichiers = {};
  const polices = {};
  for (const police of ['inter-900-latin.woff2', 'inter-latin.woff2', 'caveat-latin.woff2']) {
    polices[police] = await publier('fonts', police, await readFile(join(ici, 'assets/fonts', police)));
  }
  fichiers.titre = polices['inter-900-latin.woff2'];
  await copyFile(join(ici, 'assets/fonts/OFL.txt'), join(dist, 'assets/fonts/OFL.txt'));

  let css = await readFile(join(ici, 'assets/css/site.css'), 'utf8');
  for (const [police, url] of Object.entries(polices)) css = css.replaceAll(`../fonts/${police}`, url);
  css += '\n' + cssAvantApres();
  fichiers.css = await publier('css', 'site.css', minifierCss(css));
  fichiers.os = await publier('js', 'os.js', await readFile(join(ici, 'assets/js/os.js')));
  fichiers.js = await publier('js', 'site.js', await readFile(join(ici, 'assets/js/site.js')));
  fichiers.avatar = await publier('img', 'avatar-capsule.webp', await readFile(join(ici, 'assets/img/avatar-capsule.webp')));

  // Fichiers servis tels quels à la racine (_headers, favicon, image de partage)
  for (const f of await readdir(join(ici, 'static'))) await copyFile(join(ici, 'static', f), join(dist, f));

  // Pages
  for (const p of pages) {
    for (const langue of langues) {
      const v = p[langue];
      const html = page({
        langue,
        cle: p.cle,
        titre: v.titre,
        description: v.description,
        corps: typeof v.corps === 'function' ? v.corps(fichiers) : v.corps,
        donnees: v.donnees,
        scripts: Boolean(p.scripts),
        fichiers,
      });
      const route = routes[p.cle][langue];
      await ecrire(join(dist, route.endsWith('/') ? route + 'index.html' : route), html);
    }
  }

  // sitemap.xml et robots.txt
  const jour = new Date().toISOString().slice(0, 10);
  const indexables = pages.filter((p) => !nonIndexables.has(p.cle));
  const urls = indexables.flatMap((p) =>
    langues.map(
      (langue) => `  <url>
    <loc>${config.siteUrl}${routes[p.cle][langue]}</loc>
    <lastmod>${jour}</lastmod>
${langues.map((l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${config.siteUrl}${routes[p.cle][l]}"/>`).join('\n')}
    <xhtml:link rel="alternate" hreflang="x-default" href="${config.siteUrl}${routes[p.cle].fr}"/>
  </url>`,
    ),
  );
  await ecrire(
    join(dist, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`,
  );
  await ecrire(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${config.siteUrl}/sitemap.xml\n`);
}

// ---------- Contrôles avant livraison ----------

async function lister(dossier) {
  const sortie = [];
  for (const e of await readdir(dossier, { withFileTypes: true })) {
    const chemin = join(dossier, e.name);
    if (e.isDirectory()) sortie.push(...(await lister(chemin)));
    else sortie.push(chemin);
  }
  return sortie;
}

const versUrl = (chemin) => '/' + relative(dist, chemin).split(sep).join('/');

function fichierPour(url) {
  const chemin = decodeURI(url.split('#')[0].split('?')[0]);
  const candidat = join(dist, chemin.endsWith('/') ? chemin + 'index.html' : chemin);
  return existsSync(candidat) ? candidat : null;
}

async function verifier({ externes }) {
  const erreurs = [];
  const liensExternes = new Set();
  const html = (await lister(dist)).filter((f) => f.endsWith('.html'));
  const contenus = new Map();
  for (const f of html) contenus.set(f, await readFile(f, 'utf8'));

  for (const [f, source] of contenus) {
    const ici = versUrl(f);
    const signaler = (m) => erreurs.push(`${ici} : ${m}`);

    if ((source.match(/<title>/g) || []).length !== 1) signaler('il faut exactement un <title>');
    if (!/<meta name="description" content="[^"]{50,}">/.test(source)) signaler('meta description absente ou trop courte');
    if ((source.match(/<h1[ >]/g) || []).length !== 1) signaler('il faut exactement un <h1>');
    for (const img of source.match(/<img\b[^>]*>/g) || []) if (!/\salt="[^"]+"/.test(img)) signaler(`image sans texte alternatif : ${img}`);
    // Un seul CTA : tous les boutons verts mènent au téléchargement de l'app, rien d'autre.
    const cibles = new Set(Object.values(config.telechargements));
    for (const [, href] of source.matchAll(/<a class="cta[ "][^>]*href="([^"]+)"/g)) if (!cibles.has(href)) signaler(`CTA vers autre chose que le téléchargement : ${href}`);

    // Ton de marque : ni point d'exclamation ni emoji dans le texte visible.
    const texte = source
      .replace(/<script[\s\S]*?<\/script>/g, '')
      .replace(/<!doctype[^>]*>/i, '')
      .replace(/<[^>]+>/g, ' ');
    if (texte.includes('!')) signaler('point d’exclamation dans le texte');
    if (/\p{Extended_Pictographic}/u.test(texte.replace(/[©®™]/g, ''))) signaler('emoji dans le texte');

    for (const [, attr, url] of source.matchAll(/\s(href|src|content)="([^"]+)"/g)) {
      if (attr === 'content' && !url.startsWith(config.siteUrl)) continue;
      if (/^(mailto|tel):/.test(url)) continue;
      let interne = url;
      if (url.startsWith(config.siteUrl)) interne = url.slice(config.siteUrl.length) || '/';
      else if (/^https?:\/\//.test(url)) {
        liensExternes.add(url);
        continue;
      }
      if (interne.startsWith('#')) interne = ici.replace(/index\.html$/, '') + interne;
      if (!interne.startsWith('/')) {
        signaler(`lien relatif non géré : ${url}`);
        continue;
      }
      const cible = fichierPour(interne);
      if (!cible) {
        signaler(`lien cassé : ${url}`);
        continue;
      }
      const ancre = interne.split('#')[1];
      if (ancre && !contenus.get(cible)?.includes(`id="${ancre}"`)) signaler(`ancre introuvable : ${url}`);
    }
  }

  // Aucune clé, aucun jeton, aucune adresse e-mail (sauf l'adresse dédiée de config.mjs) dans ce qui est servi.
  const secrets = /(AIza[0-9A-Za-z_-]{20,}|sk-(?:ant-|proj-)?[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|xox[abpr]-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY|api[_-]?key\s*[:=]|bearer\s+[A-Za-z0-9._-]{20,})/i;
  const courriel = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
  for (const f of await lister(dist)) {
    if (!/\.(html|js|css|txt|xml|json)$|_headers$/.test(f) || f.endsWith('OFL.txt')) continue;
    const texte = await readFile(f, 'utf8');
    const s = texte.match(secrets);
    if (s) erreurs.push(`${versUrl(f)} : clé ou jeton dans le front (${s[0].slice(0, 12)}…)`);
    for (const m of texte.match(courriel) || []) if (m !== config.email) erreurs.push(`${versUrl(f)} : adresse e-mail publiée (${m})`);
  }

  for (const f of ['sitemap.xml', 'robots.txt', 'favicon.ico', '404.html', 'en/404.html', '_headers', 'og.png']) {
    if (!existsSync(join(dist, f))) erreurs.push(`fichier manquant : ${f}`);
  }

  if (externes) {
    for (const url of liensExternes) {
      try {
        const r = await fetch(url, { method: 'HEAD', redirect: 'follow' });
        const ok = r.ok || (r.status === 405 && (await fetch(url, { redirect: 'follow' })).ok);
        console.log(`${ok ? 'ok  ' : 'KO  '} ${r.status}  ${url}`);
        if (!ok) erreurs.push(`lien externe en erreur (${r.status}) : ${url}`);
      } catch (e) {
        erreurs.push(`lien externe injoignable : ${url} (${e.message})`);
      }
    }
  }

  return { erreurs, pages: html.length, externes: liensExternes.size };
}

await construire();
const { erreurs, pages: total, externes } = await verifier({ externes: process.argv.includes('--externes') });
if (erreurs.length) {
  console.error(`\n${erreurs.length} problème(s) :\n- ` + erreurs.join('\n- '));
  process.exit(1);
}
console.log(`Site construit dans dist/ : ${total} pages, liens internes vérifiés, ${externes} liens externes${process.argv.includes('--externes') ? ' vérifiés' : ''}.`);
