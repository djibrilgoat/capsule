// Page Fonctions (/fonctions/) : tout ce que fait Capsule. C'est l'ancien contenu de l'accueil
// (piliers, profils, apps faites maison, partage, comparatif, installation), titres en phrase normale (DA V2).
// Aucun style en ligne (interdit par la CSP) : tout passe par site.css.
import config from '../../config.mjs';
import { icones } from '../icones.mjs';
import { lien } from '../gabarit.mjs';
import { T, T2, IC, icone } from '../fonctions-textes.mjs';

const { windows, mac } = config.telechargements;

// DA V2 : les titres de section ne sont plus en capitales. « TA JOURNÉE, / DÉJÀ ORGANISÉE. » devient
// « Ta journée, / déjà organisée. » (majuscule seulement en début de phrase).
function phrase(titre) {
  const lignes = Array.isArray(titre) ? titre : [titre];
  let debutPhrase = true;
  return lignes.map((ligne) => {
    let s = ligne.toLocaleLowerCase('fr');
    if (debutPhrase) s = s.charAt(0).toLocaleUpperCase('fr') + s.slice(1);
    s = s.replace(/([.?] )(\p{L})/gu, (m, a, b) => a + b.toLocaleUpperCase('fr'));
    debutPhrase = /[.?]$/.test(ligne.trim());
    return s;
  });
}

const ctas = (x) =>
  `<a class="cta seulement-windows" href="${windows}" data-cible="windows">${icones.telecharger()}<span class="cta__libelle">${x.ctaWindows}</span></a>
<a class="cta seulement-mac" href="${mac}" data-cible="mac">${icones.telecharger()}<span class="cta__libelle">${x.ctaMac}</span></a>`;

const entete = (surtitre, titre, id) =>
  `<p class="surtitre surtitre--vert">${surtitre}</p>
<h2 id="${id}" class="bloc__titre">${phrase(titre).join('<br>')}</h2>`;

function profils(x) {
  const p = x.pourQui;
  const onglets = x.profils
    .map((pr, i) => `<button type="button" role="tab" id="onglet-${pr.cle}" aria-controls="profil-${pr.cle}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-onglet>${pr.label}</button>`)
    .join('');
  const panneaux = x.profils
    .map((pr) => `<div class="profil" role="tabpanel" id="profil-${pr.cle}" aria-labelledby="onglet-${pr.cle}" tabindex="0" data-panneau>
<div class="profil__texte">
<h3>${pr.titre}</h3>
<p>${pr.texte}</p>
<p class="profil__apps-titre">${p.apps}</p>
<ul class="profil__apps">${pr.apps.map(([k, nom]) => `<li>${icone(k, 16)}${nom}</li>`).join('')}</ul>
</div>
<div class="profil__orbite">
<div class="profil__orbite-tete"><p>ORBITE</p><span>${p.semaine}</span></div>
<ul>${pr.items.map(([quand, quoi, alerte]) => `<li${alerte ? ' class="est-alerte"' : ''}><span>${quand}</span><span>${quoi}</span></li>`).join('')}</ul>
<p class="profil__brief"><strong>Contrôle · </strong>${pr.brief}</p>
</div>
</div>`)
    .join('\n');
  return `<div class="profils__onglets" role="tablist" aria-label="${p.onglets}">${onglets}</div>
${panneaux}`;
}

// Partage de Constellation : deux Capsule reliées par un lien chiffré.
function partageImage(pa) {
  const fenetre = (x, nom) => `<g transform="translate(${x} 40)">
<rect width="180" height="150" rx="18" fill="#151816" stroke="#3A3F3C" stroke-width="2"/>
<circle cx="22" cy="20" r="3.5" fill="#3A3F3C"/><circle cx="34" cy="20" r="3.5" fill="#3A3F3C"/>
<g stroke="#9BA19D" stroke-width="1.4" opacity=".7"><path d="M60 62 108 52M60 62 84 106M108 52 128 96M84 106 128 96"/></g>
<circle class="partage__etoile" cx="60" cy="62" r="7" fill="#B8FF3C"/><circle cx="108" cy="52" r="5" fill="#F4F4EF"/><circle cx="84" cy="106" r="5" fill="#F4F4EF"/><circle cx="128" cy="96" r="5" fill="#F4F4EF"/>
<text x="90" y="138" text-anchor="middle" fill="#B9BEBB" font-family="Inter, Arial, sans-serif" font-size="13">${nom}</text>
</g>`;
  return `<svg class="partage__image" viewBox="0 0 560 230" role="img" aria-label="${pa.image}">
${fenetre(10, pa.toi)}
${fenetre(370, pa.binome)}
<path class="partage__flux" d="M196 104H364" stroke="#B8FF3C" stroke-width="2" stroke-dasharray="4 8" stroke-linecap="round"/>
<path class="partage__flux partage__flux--retour" d="M364 128H196" stroke="#9BA19D" stroke-width="2" stroke-dasharray="4 8" stroke-linecap="round"/>
<circle cx="280" cy="116" r="30" fill="#1C2A10" stroke="#0B0D0C" stroke-width="6"/>
<g transform="translate(265 101) scale(1.25)" fill="none" stroke="#B8FF3C" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${IC.cadenas}</g>
</svg>`;
}

function partage(pa, l) {
  return `<section class="bloc" id="partage" aria-labelledby="pa-titre">
<div class="partage">
<div>
${entete(pa.surtitre, pa.titre, 'pa-titre')}
<p class="bloc__intro">${pa.texte}</p>
</div>
${partageImage(pa)}
</div>
<div class="partage__colonnes">
<div class="carte partage__liste">
<h3>${pa.partTitre}</h3>
<ul>${pa.part.map(([k, t]) => `<li>${icone(k, 18)}<span>${t}</span></li>`).join('')}</ul>
<p class="partage__note">${pa.noteLiens}</p>
</div>
<div class="carte partage__liste partage__liste--prive">
<h3>${pa.resteTitre}</h3>
<ul>${pa.reste.map((t) => `<li>${icone('oeilBarre', 18, '#9BA19D')}<span>${t}</span></li>`).join('')}</ul>
</div>
</div>
<ol class="trois">
${pa.etapes.map(([t, d], i) => `<li class="carte"><p class="trois__num">0${i + 1}</p><h3>${t}</h3><p>${d}</p></li>`).join('\n')}
</ol>
<ul class="partage__garanties">
${pa.garanties.map(([k, t, d]) => `<li>${icone(k, 20)}<h3>${t}</h3><p>${d}</p></li>`).join('\n')}
</ul>
<p class="local__lien"><a href="${lien('confidentialite', l)}">${pa.lien}</a></p>
</section>`;
}

const points = (liste) => `<ul class="pilier__points">${liste.map(([t, d]) => `<li><h3>${t}</h3><p>${d}</p></li>`).join('')}</ul>`;

// Petite note écrite à la main, avec sa flèche tracée au stylo.
const FLECHE = '<svg class="main__fleche" viewBox="0 0 48 40" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 6c14-2 30 4 36 24"/><path d="M32 26l8 6 3-10"/></svg>';
const main = (texte, sorte) => `<p class="main main--${sorte}">${texte}${FLECHE}</p>`;

function pilier(id, p, maquette, inverse = false) {
  return `<section class="bloc pilier${inverse ? ' pilier--inverse' : ''}" id="${id}" aria-labelledby="${id}-titre">
<div class="pilier__texte">
${entete(p.surtitre, p.titre, id + '-titre')}
<p class="bloc__intro">${p.texte}</p>
${points(p.points)}
</div>
<div class="pilier__visuel">${p.note ? main(p.note, 'maquette') : ''}${maquette}</div>
</section>`;
}

function maquettePlan(m) {
  return `<div class="maquette plan" role="img" aria-label="${m.alt}" data-anime>
<div class="maquette__tete"><span><b>ORBITE</b> · ${m.tete}</span><span>${m.jour}</span></div>
<ol class="plan__liste">
${m.lignes.map(([h, t, d, type]) => `<li class="plan__ligne plan__ligne--${type}"><span class="plan__heure">${h}</span><span class="plan__bloc"><strong>${t}</strong>${d ? `<span>${d}</span>` : ''}</span></li>`).join('\n')}
</ol>
<p class="plan__alerte">${m.alerte}</p>
</div>`;
}

function maquetteConstellation(m) {
  const cx = 250, cy = 165;
  const astres = m.astres.map((nom, i) => {
    const a = (-90 + (360 / m.astres.length) * i) * Math.PI / 180;
    const x = Math.round(cx + Math.cos(a) * 185), y = Math.round(cy + Math.sin(a) * 118);
    const r = i === 4 ? 9 : 6;
    return `<g class="astre"><line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#3A3F3C" stroke-width="1.4"/><circle cx="${x}" cy="${y}" r="${r}" fill="${i === 4 ? '#B8FF3C' : '#F4F4EF'}"/><text x="${x}" y="${y + (y < cy ? -14 : 24)}" text-anchor="middle" fill="#B9BEBB" font-family="Inter, Arial, sans-serif" font-size="13">${nom}</text></g>`;
  }).join('');
  return `<div class="maquette constel" role="img" aria-label="${m.alt}" data-anime>
<svg viewBox="0 0 500 330" aria-hidden="true" focusable="false">
<ellipse cx="${cx}" cy="${cy}" rx="185" ry="118" fill="none" stroke="#262A27" stroke-dasharray="3 7"/>
${astres}
<circle cx="${cx}" cy="${cy}" r="44" fill="#1C2A10"/><circle class="constel__coeur" cx="${cx}" cy="${cy}" r="14" fill="#B8FF3C"/>
<text x="${cx}" y="${cy + 66}" text-anchor="middle" fill="#F4F4EF" font-family="Inter, Arial, sans-serif" font-size="15" font-weight="600">${m.projet}</text>
</svg>
<ol class="constel__etapes">${m.etapes.map((e, i) => `<li class="${i < 2 ? 'est-fait' : i === 2 ? 'est-actif' : ''}">${e}</li>`).join('')}</ol>
</div>`;
}

function maquetteBriefing(m) {
  return `<div class="maquette brief" role="img" aria-label="${m.alt}" data-anime>
<div class="maquette__tete"><span><b>CONTRÔLE</b> · ${m.tete}</span></div>
<p class="brief__resume">${m.resume}</p>
<ul class="brief__points">${m.points.map(([t, src]) => `<li><span>${t}</span><em>${src}</em></li>`).join('')}</ul>
<p class="brief__question">${m.question}<span class="brief__curseur"></span></p>
</div>`;
}

function maison(m) {
  const b = m.budget, g = m.grille, t = m.minuteur;
  return `<section class="bloc" id="maison" aria-labelledby="maison-titre">
${entete(m.surtitre, m.titre, 'maison-titre')}
<p class="bloc__intro">${m.texte}</p>
<ul class="maison">
<li class="carte maison__carte">
<div class="maison__visuel budget" aria-hidden="true"><p>${b.chiffreTitre}</p><p class="budget__chiffre">${b.chiffre}</p><p>${b.chiffreNote}</p><span class="budget__courbe"></span></div>
<h3>${b.nom}</h3><p>${b.texte}</p>
</li>
<li class="carte maison__carte">
<div class="maison__visuel grille" aria-hidden="true">
<table><thead><tr>${g.entetes.map((e) => `<th>${e}</th>`).join('')}</tr></thead>
<tbody>${g.lignes.map(([c, mt, st, k]) => `<tr><td>${c}</td><td>${mt}</td><td><span class="pastille pastille--${k}">${st}</span></td></tr>`).join('')}</tbody></table>
<p class="grille__total">${g.total}</p>
</div>
<h3>${g.nom}</h3><p>${g.texte}</p>
</li>
<li class="carte maison__carte">
<div class="maison__visuel minuteur" aria-hidden="true"><p class="minuteur__temps">${t.temps}</p><span class="minuteur__jauge"><span></span></span><p>${t.objectif}</p></div>
<h3>${t.nom}</h3><p>${t.texte}</p>
</li>
</ul>
</section>`;
}

function aussi(a) {
  return `<section class="bloc" id="tout" aria-labelledby="tout-titre">
${entete(a.surtitre, a.titre, 'tout-titre')}
<ul class="aussi">
${a.liste.map(([k, t, d]) => `<li><span class="carte__pastille">${icone(k, 20)}</span><div><h3>${t}</h3><p>${d}</p></div></li>`).join('\n')}
</ul>
</section>`;
}

function comparatif(c) {
  return `<section class="bloc" id="comparatif" aria-labelledby="cmp-titre">
${entete(c.surtitre, c.titre, 'cmp-titre')}
<p class="bloc__intro">${c.texte}</p>
<table class="comparatif">
<thead><tr>${c.colonnes.map((t) => `<th scope="col">${t}</th>`).join('')}</tr></thead>
<tbody>
${c.lignes.map(([o, d, p]) => `<tr><th scope="row">${o}</th><td data-titre="${c.colonnes[1]}">${d}</td><td data-titre="${c.colonnes[2]}">${icone('coche', 18)}<span>${p}</span></td></tr>`).join('\n')}
</tbody>
</table>
<p class="comparatif__phrase">${c.phrase}</p>
</section>`;
}

const TETE = {
  fr: {
    titre: 'Fonctions — Capsule',
    description: 'Tout ce que fait Capsule : Aujourd’hui, Constellations, Contrôle, Budget, Grille, Minuteur, le partage chiffré et plus de 40 apps, pour Windows et Mac.',
    h1: 'Tout ce que fait Capsule.',
    intro: 'Les piliers de l’app, les profils, les outils faits maison et l’installation, en détail.',
  },
  en: {
    titre: 'Features — Capsule',
    description: 'Everything Capsule does: Aujourd’hui, Constellations, Contrôle, Budget, Grille, Minuteur, encrypted sharing and more than 40 apps, for Windows and Mac.',
    h1: 'Everything Capsule does.',
    intro: 'The pillars of the app, the profiles, the homemade tools and the setup, in detail.',
  },
};

function corps(l) {
  const x = T[l], y = T2[l], ins = x.installation, t = TETE[l];
  return `<section class="fonctions-tete" aria-labelledby="titre">
<h1 id="titre" class="fonctions-tete__titre">${t.h1}</h1>
<p class="bloc__intro">${t.intro}</p>
<div class="telecharger">${ctas(x)}</div>
</section>

${pilier('orbite', y.orbite, maquettePlan(y.orbite.maquette))}

${pilier('constellation', y.constellation, maquetteConstellation(y.constellation.maquette), true)}

${pilier('controle', y.controle, maquetteBriefing(y.controle.maquette))}

<section class="bloc" id="pour-qui" aria-labelledby="pq-titre">
${entete(x.pourQui.surtitre, x.pourQui.titre, 'pq-titre')}
<p class="bloc__intro">${x.pourQui.texte}</p>
${profils(x)}
</section>

${maison(y.maison)}

${aussi(y.aussi)}

${partage(x.partage, l)}

${comparatif(y.comparatif)}

<section class="bloc installation" id="installation" aria-labelledby="ins-titre">
<div>
${entete(ins.surtitre, ins.titre, 'ins-titre')}
<p class="bloc__intro">${ins.texte}</p>
</div>
<div>
<ol class="pas">
${ins.etapes.map(([tt, d], i) => `<li><span class="pas__num">${i + 1}</span><span><strong>${tt}</strong><span>${d}</span></span></li>`).join('\n')}
</ol>
<div class="signature" id="premier-lancement">
<h3>${ins.signeTitre}</h3>
<p>${ins.signeTexte} <a href="${config.depot}" rel="noopener">${ins.depot}${icones.externe()}</a></p>
<ul><li>${ins.windows}</li><li>${ins.mac}</li></ul>
</div>
</div>
</section>`;
}

export default {
  cle: 'fonctions',
  scripts: true,
  fr: { titre: TETE.fr.titre, description: TETE.fr.description, corps: corps('fr') },
  en: { titre: TETE.en.titre, description: TETE.en.description, corps: corps('en') },
};
