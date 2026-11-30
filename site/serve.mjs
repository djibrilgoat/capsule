// Aperçu local de dist/, au plus près de Cloudflare Pages :
// index de dossier, 404.html la plus proche, en-têtes de _headers (dont la CSP).
//   node build.mjs && node serve.mjs   puis http://localhost:8788
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = join(dirname(fileURLToPath(import.meta.url)), 'dist');
const port = Number(process.env.PORT) || 8788;
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.ico': 'image/x-icon',
  '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
};

// _headers : un motif par ligne non indentée, puis ses en-têtes indentés.
const regles = [];
if (existsSync(join(dist, '_headers'))) {
  for (const ligne of readFileSync(join(dist, '_headers'), 'utf8').split(/\r?\n/)) {
    if (!ligne.trim() || ligne.trim().startsWith('#')) continue;
    if (!/^\s/.test(ligne)) regles.push({ motif: new RegExp('^' + ligne.trim().replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$'), entetes: [] });
    else regles.at(-1)?.entetes.push(ligne.trim().split(/:\s*(.*)/s).slice(0, 2));
  }
}

const fichier = async (chemin) => (await stat(chemin).catch(() => null))?.isFile() ? chemin : null;

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');

  // Fonction /api/contact, comme sur Cloudflare. Les variables RESEND_API_KEY et CONTACT_TO
  // viennent de l'environnement ; sans elles, la fonction répond « non configuré ».
  if (url.pathname === '/api/contact') {
    const morceaux = [];
    for await (const m of req) morceaux.push(m);
    const requete = new Request(`http://${req.headers.host}${req.url}`, {
      method: req.method,
      headers: req.headers,
      body: req.method === 'POST' ? Buffer.concat(morceaux) : undefined,
    });
    const fonction = await import('./functions/api/contact.js');
    const reponse = req.method === 'POST' ? await fonction.onRequestPost({ request: requete, env: process.env }) : fonction.onRequest();
    res.writeHead(reponse.status, Object.fromEntries(reponse.headers)).end(Buffer.from(await reponse.arrayBuffer()));
    return;
  }

  const brut = decodeURIComponent(url.pathname);
  const chemin = normalize(brut).replace(/^(\.\.[/\\])+/, '');
  let statut = 200;
  let cible = brut.endsWith('/') ? await fichier(join(dist, chemin, 'index.html')) : await fichier(join(dist, chemin));
  if (!cible && !brut.endsWith('/') && (await fichier(join(dist, chemin, 'index.html')))) {
    res.writeHead(308, { Location: url.pathname + '/' + url.search }).end();
    return;
  }
  if (!cible) {
    statut = 404;
    for (let d = dirname(join(dist, chemin)); d.startsWith(dist); d = dirname(d)) {
      if ((cible = await fichier(join(d, '404.html')))) break;
      if (d === dist) break;
    }
  }
  const entetes = { 'Content-Type': types[extname(cible || '')] || 'application/octet-stream' };
  for (const r of regles) if (r.motif.test(url.pathname)) for (const [k, v] of r.entetes) entetes[k] = v;
  delete entetes['Strict-Transport-Security']; // inutile en HTTP local
  res.writeHead(statut, entetes).end(cible ? await readFile(cible) : 'Introuvable');
}).listen(port, () => console.log(`Aperçu sur http://localhost:${port}`));
