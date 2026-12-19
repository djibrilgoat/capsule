// Page d'accueil, v0.12 : trois piliers, apps maison, comparatif. Aucun style en ligne (interdit par la CSP) : tout passe par site.css.
import config from '../../config.mjs';
import { icones, symbole } from '../icones.mjs';
import { lien } from '../gabarit.mjs';
import { T, FENETRES, ONGLETS, IC, icone } from '../accueil-donnees.mjs';
import { T2 } from '../accueil-plus.mjs';

const { windows, mac } = config.telechargements;

// Scène du héros : étoiles, halo, orbite, capsule entrouverte. Animée par site.js.
const scene = (alt) => `<div class="scene" data-scene>
<svg class="scene__svg" role="img" aria-label="${alt}" viewBox="0 0 1200 560">
<defs>
<filter id="cp-flou" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="26"/></filter>
<filter id="cp-doux" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
<radialGradient id="cp-halo" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#B8FF3C" stop-opacity=".35"/><stop offset="100%" stop-color="#B8FF3C" stop-opacity="0"/></radialGradient>
</defs>
<g class="parallaxe" data-plan="etoiles" fill="#F4F4EF">
<circle cx="90" cy="70" r="1.4" opacity=".5"/><circle cx="210" cy="190" r="1" opacity=".4"/><circle cx="320" cy="60" r="1.6" opacity=".6"/><circle cx="140" cy="380" r="1.2" opacity=".35"/><circle cx="260" cy="470" r="1" opacity=".4"/><circle cx="470" cy="40" r="1.1" opacity=".45"/><circle cx="760" cy="50" r="1.4" opacity=".5"/><circle cx="900" cy="140" r="1" opacity=".4"/><circle cx="1060" cy="80" r="1.6" opacity=".55"/><circle cx="1120" cy="300" r="1.1" opacity=".4"/><circle cx="990" cy="460" r="1.3" opacity=".45"/><circle cx="820" cy="520" r="1" opacity=".35"/><circle cx="40" cy="250" r="1" opacity=".35"/><circle cx="560" cy="530" r="1.2" opacity=".3"/>
</g>
<circle class="respire" cx="600" cy="290" r="260" fill="url(#cp-halo)"/>
<g class="parallaxe" data-plan="orbite"><g data-orbite transform="rotate(0 600 290)"><g class="orbite">
<ellipse cx="600" cy="290" rx="540" ry="118" transform="rotate(-10 600 290)" fill="none" stroke="#262A27" stroke-width="1.2"/>
<ellipse cx="600" cy="290" rx="400" ry="84" transform="rotate(-10 600 290)" fill="none" stroke="#1C201E" stroke-width="1" stroke-dasharray="3 7"/>
<circle cx="1135" cy="196" r="5" fill="#B8FF3C"/>
<circle cx="208" cy="356" r="3.5" fill="#9BA19D"/>
</g></g></g>
<g class="parallaxe" data-plan="capsule"><g data-capsule transform="translate(600 290) rotate(-45) scale(3.1) translate(-60 -24)">
<rect class="respire" x="56" y="-6" width="8" height="60" rx="4" fill="#B8FF3C" filter="url(#cp-flou)"/>
<rect class="respire" x="58.5" y="2" width="3" height="44" rx="1.5" fill="#B8FF3C" filter="url(#cp-doux)"/>
<g class="moitie-a"><path d="M24 0H58V48H24A24 24 0 0 1 24 0Z" fill="#F4F4EF"/></g>
<g class="moitie-b"><path d="M62 0H96A24 24 0 0 1 96 48H62Z" fill="#B8FF3C"/></g>
</g></g>
</svg>
</div>`;

// Les deux boutons (Windows, Mac) : un seul est visible, choisi par os.js.
const ctas = (x) =>
  `<a class="cta seulement-windows" href="${windows}" data-cible="windows">${icones.telecharger()}<span class="cta__libelle">${x.ctaWindows}</span></a>
<a class="cta seulement-mac" href="${mac}" data-cible="mac">${icones.telecharger()}<span class="cta__libelle">${x.ctaMac}</span></a>`;

const entete = (surtitre, titre, id) =>
  `<p class="surtitre surtitre--vert">${surtitre}</p>
<h2 id="${id}" class="bloc__titre">${Array.isArray(titre) ? titre.join('<br>') : titre}</h2>`;

// Schéma « C'est quoi » : six apps séparées entrent dans Capsule et ressortent en une page.
function schema(q) {
  const apps = [['cours', 50, 50], ['mail', 20, 150], ['agenda', 100, 240], ['tableur', 10, 310], ['chat', 120, 100], ['facture', 70, 380]];
  const courbes = [[94, 70], [64, 170], [144, 260], [54, 330], [164, 120], [114, 400]]
    .map(([x, y]) => `<path class="flux" d="M${x} ${y} C ${x + 156} ${y}, 300 240, 420 240" fill="none" stroke="#262A27" stroke-width="1.5"/>`).join('');
  const tuiles = apps
    .map(([k, x, y]) => `<g transform="translate(${x} ${y})"><rect width="40" height="40" rx="12" fill="#151816" stroke="#262A27"/><g transform="translate(9 9)" fill="none" stroke="#9BA19D" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</g></g>`)
    .join('');
  return `<svg class="schema" viewBox="0 0 1000 480" role="img" aria-label="${q.schema}">
${courbes}${tuiles}
<g transform="translate(470 240) rotate(-45) scale(1.7) translate(-60 -24)"><path class="moitie-a" d="M24 0H58V48H24A24 24 0 0 1 24 0Z" fill="#F4F4EF"/><path class="moitie-b" d="M62 0H96A24 24 0 0 1 96 48H62Z" fill="#B8FF3C"/></g>
<path class="flux" d="M560 240 H 640" stroke="#B8FF3C" stroke-width="2"/>
<g transform="translate(650 92)">
<rect width="320" height="296" rx="20" fill="#151816" stroke="#262A27"/>
<text x="22" y="40" fill="#F4F4EF" font-family="Inter, Arial, sans-serif" font-weight="900" font-size="22">${q.semaine}</text>
<g font-family="Inter, Arial, sans-serif" font-size="13">
<rect x="22" y="62" width="276" height="46" rx="12" fill="#0B0D0C" stroke="#262A27"/><circle cx="42" cy="85" r="4" fill="#9BA19D"/><text x="56" y="89" fill="#F4F4EF">${q.lignes[0]}</text>
<rect x="22" y="118" width="276" height="46" rx="12" fill="#1C2A10" stroke="#B8FF3C" stroke-opacity=".5"/><circle cx="42" cy="141" r="4" fill="#B8FF3C"/><text x="56" y="145" fill="#F4F4EF">${q.lignes[1]}</text>
<rect x="22" y="174" width="276" height="46" rx="12" fill="#0B0D0C" stroke="#262A27"/><circle cx="42" cy="197" r="4" fill="#9BA19D"/><text x="56" y="201" fill="#F4F4EF">${q.lignes[2]}</text>
<rect x="22" y="236" width="276" height="8" rx="4" fill="#262A27"/><rect x="22" y="236" width="170" height="8" rx="4" fill="#B8FF3C"/>
<text x="22" y="272" fill="#9BA19D" font-size="12">${q.objectif}</text>
</g></g>
</svg>`;
}

// Avant / après : les fenêtres passent du désordre (« sans ») à une grille rangée (« avec »).
function avantApres(a, l) {
  const fenetres = FENETRES.map((f) => `<div class="fen">
<div class="fen__desordre"><div class="fen__barre"><span></span><span></span><span class="fen__titre">${f.t[l]}</span></div><div class="fen__lignes"><span></span><span></span><span></span><span></span></div>${f.b ? `<span class="fen__badge">${f.b}</span>` : ''}</div>
<div class="fen__range"><span class="fen__icone">${icone(f.k, 22)}</span><span>${f.t[l]}</span></div>
</div>`).join('\n');
  return `<div class="ap-scene" data-mode="sans" data-ap>
<div class="ap-sans" aria-hidden="true">
<div class="ap-onglets">${ONGLETS.map(() => '<span></span>').join('')}<em>${a.onglets}</em></div>
<svg class="ap-gribouillis" viewBox="0 0 100 100" preserveAspectRatio="none"><path class="flux" d="M12 30 C 40 10, 60 90, 88 40 S 30 60, 20 80 S 70 20, 66 70" fill="none" stroke="#6A706C" stroke-width="1" vector-effect="non-scaling-stroke"/><path class="flux" d="M30 85 C 50 40, 80 95, 92 20" fill="none" stroke="#FF7A66" stroke-opacity=".5" stroke-width="1" vector-effect="non-scaling-stroke"/></svg>
</div>
<div class="ap-cadre" aria-hidden="true">
<div class="ap-cadre__barre">${symbole(18)}<span class="ap-cadre__nom">CAPSULE</span><span class="ap-cadre__recherche">${icone('recherche', 12, 'currentColor')}${a.recherche}</span></div>
<div class="ap-cadre__corps"><p>${a.bonjour}</p><div class="ap-puces"><span>${a.puces[0]}</span><span>${a.puces[1]}</span><span class="ap-puce--vert">${a.puces[2]}</span></div></div>
</div>
<svg class="ap-liens" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><path class="flux" d="M19 52 L 39.5 77 M39.5 52 L 80.5 52 M60 77 L 80.5 77 M19 77 L 60 52" stroke="#B8FF3C" stroke-opacity=".55" stroke-width="1.2" vector-effect="non-scaling-stroke" fill="none"/></svg>
<div class="ap-fenetres" aria-hidden="true">
${fenetres}
</div>
<div class="ap-notes" aria-hidden="true">
<div class="ap-postit">${a.postit}</div>
<div class="ap-bulle">${a.bulle}</div>
<div class="ap-notifs">${a.notifs.map((n) => `<div><span></span>${n}</div>`).join('')}</div>
</div>
</div>`;
}

function profils(x, l) {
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

// --- Piliers : texte à gauche, maquette animée à droite (sens inversé un bloc sur deux) ---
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
  return `<section class="bloc" id="fonctions" aria-labelledby="fn-titre">
${entete(a.surtitre, a.titre, 'fn-titre')}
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

function corps(l) {
  const x = T[l], y = T2[l];
  const q = x.quoi, a = x.ap, f = x.fonctions, ins = x.installation, lo = x.local;
  return `<section class="heros" aria-labelledby="titre">
${scene(x.scene)}
<p class="surtitre">${x.surtitre}</p>
<h1 id="titre" class="heros__titre">${x.h1[0]}<br><span class="vert">${x.h1[1]}</span></h1>
${main(y.noteHeros, 'heros')}
<p class="heros__intro">${x.intro}</p>
<div class="telecharger" id="telecharger">
<p class="note-os seulement-mobile">${x.mobile}</p>
<p class="note-os seulement-linux">${x.linux}</p>
${ctas(x)}
<p class="statut" role="status" data-statut data-windows="${x.lanceWindows}" data-mac="${x.lanceMac}" data-lance="${x.lance}"></p>
<p class="note-os note-intel" data-intel hidden>${x.intel}</p>
<p class="telecharger__meta">${x.gratuit} · <span class="seulement-windows">${x.metaWindows}</span><span class="seulement-mac">${x.metaMac}</span></p>
<p class="telecharger__autre"><a class="seulement-windows" href="${mac}" data-cible="mac">${x.aussiMac}</a><a class="seulement-mac" href="${windows}" data-cible="windows">${x.aussiWindows}</a></p>
</div>
<a class="heros__suite" href="#avant-apres">${x.voirDiff}<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg></a>
</section>

<section class="bloc" id="quoi" aria-labelledby="quoi-titre">
${entete(q.surtitre, q.titre, 'quoi-titre')}
<p class="bloc__intro">${q.texte}</p>
<div class="schema-cadre">${schema(q)}</div>
<ol class="trois">
${q.etapes.map(([t, d], i) => `<li class="carte"><p class="trois__num">0${i + 1}</p><h3>${t}</h3><p>${d}</p></li>`).join('\n')}
</ol>
</section>

<section class="bloc bloc--large" id="avant-apres" aria-labelledby="ap-titre">
<div class="ap-tete">
<div>${entete(a.surtitre, a.titre, 'ap-titre')}</div>
<button type="button" class="interrupteur" role="switch" aria-checked="false" aria-label="${a.interrupteur}" data-interrupteur>
<span class="interrupteur__piste"><span class="interrupteur__bouton"></span></span>
<span class="interrupteur__sans">${a.sans}</span><span class="interrupteur__sep" aria-hidden="true">/</span><span class="interrupteur__avec">${a.avec}</span>
</button>
</div>
${avantApres(a, l)}
<p class="ap-legende" aria-live="polite" data-legende data-sans="${a.legendeSans}" data-avec="${a.legendeAvec}">${a.legendeSans}</p>
<ul class="ap-lignes" data-ap-lignes>
${a.lignes.map(([s, v]) => `<li><span class="ap-point"></span><span class="ap-txt-sans">${s}</span><span class="ap-txt-avec">${v}</span></li>`).join('\n')}
</ul>
</section>

${pilier('orbite', y.orbite, maquettePlan(y.orbite.maquette))}

${pilier('constellation', y.constellation, maquetteConstellation(y.constellation.maquette), true)}

${pilier('controle', y.controle, maquetteBriefing(y.controle.maquette))}

<section class="bloc" id="pour-qui" aria-labelledby="pq-titre">
${entete(x.pourQui.surtitre, x.pourQui.titre, 'pq-titre')}
<p class="bloc__intro">${x.pourQui.texte}</p>
${profils(x, l)}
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
${ins.etapes.map(([t, d], i) => `<li><span class="pas__num">${i + 1}</span><span><strong>${t}</strong><span>${d}</span></span></li>`).join('\n')}
</ol>
<div class="signature">
<h3>${ins.signeTitre}</h3>
<p>${ins.signeTexte} <a href="${config.depot}" rel="noopener">${ins.depot}${icones.externe()}</a></p>
<ul><li>${ins.windows}</li><li>${ins.mac}</li></ul>
</div>
</div>
</section>

<section class="bloc" id="local" aria-labelledby="local-titre">
<div class="local">
<div>
${entete(lo.surtitre, lo.titre, 'local-titre')}
<p class="bloc__intro">${lo.texte}</p>
<p class="local__lien"><a href="${lien('confidentialite', l)}">${lo.lien}</a></p>
</div>
<svg class="local__image" viewBox="0 0 420 300" role="img" aria-label="${lo.image}">
<rect x="60" y="30" width="300" height="190" rx="16" fill="#0B0D0C" stroke="#3A3F3C" stroke-width="2"/>
<path d="M20 236h380l-20 30H40Z" fill="#151816" stroke="#3A3F3C" stroke-width="2" stroke-linejoin="round"/>
<circle cx="210" cy="125" r="70" fill="#1C2A10"/>
<g transform="translate(174 89) scale(3)" fill="none" stroke="#B8FF3C" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${IC.cadenas}</g>
<text x="210" y="290" text-anchor="middle" fill="#9BA19D" font-family="Inter, Arial, sans-serif" font-size="13">${lo.legende}</text>
</svg>
</div>
</section>

<section class="bloc bloc--etroit" id="faq" aria-labelledby="faq-titre">
${entete('FAQ', x.faqTitre, 'faq-titre')}
<div class="faq">
${x.faq.map(([qq, r]) => `<details><summary>${qq}${icones.plus()}</summary><p>${r}</p></details>`).join('\n')}
</div>
</section>

<section class="final" aria-labelledby="final-titre">
${symbole(28)}
<h2 id="final-titre" class="final__titre">${y.pile.titre[0]}<br><span class="vert">${y.pile.titre[1]}</span></h2>
${main(y.pile.note, 'final')}
<p>${y.pile.texte}</p>
<ul class="pile">${y.pile.liste.map((t) => `<li>${icone('coche', 18)}<span>${t}</span></li>`).join('')}</ul>
<div class="final__cta">${ctas(x)}</div>
<p class="telecharger__meta">${x.finMeta}</p>
<p class="pile__garantie">${y.pile.garantie}</p>
</section>`;
}

function donnees(l) {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Capsule',
    description: T[l].description,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Windows 10, Windows 11, macOS 11+ (Apple Silicon)',
    softwareVersion: config.version,
    inLanguage: l,
    downloadUrl: [windows, mac],
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
    isAccessibleForFree: true,
    featureList: [
      ...T2[l].pile.liste,
    ],
    author: { '@type': 'Person', name: config.auteur },
    url: config.siteUrl + (l === 'fr' ? '/' : '/en/'),
  });
}

export default {
  cle: 'accueil',
  scripts: true,
  fr: { titre: T.fr.titre, description: T.fr.description, corps: corps('fr'), donnees: donnees('fr') },
  en: { titre: T.en.titre, description: T.en.description, corps: corps('en'), donnees: donnees('en') },
};
