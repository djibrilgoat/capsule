// Page d'accueil, DA V2 : une promesse en deux temps, une pile de valeur, le guide offert.
// Sections noires (le cockpit) et papier (la main). Aucun style en ligne (CSP) : tout passe par site.css.
import config from '../../config.mjs';
import { icones, symbole, cadre, fleche } from '../icones.mjs';
import { lien } from '../gabarit.mjs';
import { T, totalPile } from '../accueil-textes.mjs';
import { icone } from '../fonctions-textes.mjs';

const { windows, mac } = config.telechargements;

// Dimensions des images converties (assets/img), pour éviter les sauts de mise en page.
export const IMAGES = {
  'ill-reprise': [900, 472],
  'ill-semaine': [600, 241],
  'ill-tailles': [600, 260],
  'ill-hibernation': [600, 219],
  'ill-porte': [600, 247],
  'guide-couverture': [668, 935],
  'guide-page-9': [486, 680],
  'guide-page-20': [486, 680],
};

const euros = (n, l) => (l === 'fr' ? `${n.toLocaleString('fr-FR').replace(/\s/g, ' ')} €` : `€${n.toLocaleString('en-US')}`);

const img = (f, nom, alt = '', classe = '', paresseux = true) => {
  const [w, h] = IMAGES[nom];
  return `<img${classe ? ` class="${classe}"` : ''} src="${f.img[nom]}" width="${w}" height="${h}" alt="${alt}"${paresseux ? ' loading="lazy"' : ''} decoding="async">`;
};

// Note écrite à la main (Caveat). Une ou deux par section au plus, jamais sur un bouton ou un champ.
const note = (texte, classe = '') => `<p class="note${classe ? ' ' + classe : ''}">${texte}</p>`;

// Le bouton vert mène toujours au téléchargement : un seul est visible, choisi par os.js.
const ctas = (t, libelle) =>
  `<a class="cta seulement-windows" href="${windows}" data-cible="windows">${icones.telecharger()}<span class="cta__libelle">${libelle || t.ctaWindows}</span></a>
<a class="cta seulement-mac" href="${mac}" data-cible="mac">${icones.telecharger()}<span class="cta__libelle">${libelle || t.ctaMac}</span></a>`;

const surtitre = (texte, classe = '') => `<p class="kick${classe ? ' ' + classe : ''}">${texte}</p>`;

function heros(x, l) {
  const h = x.heros, f = h.fenetre, t = x.telechargement;
  return `<section class="s sombre heros-v2" id="heros" aria-labelledby="titre">
<div class="heros-v2__texte">
<h1 id="titre" class="heros-v2__titre">${h.h1[0]} <br>${h.h1[1]} <br><span class="v">${h.h1[2]}</span></h1>
<p class="h2s">${h.h2s}</p>
<p class="lead">${h.lead}</p>
<div class="telecharger" id="telecharger">
<div class="ctas pour-ordi">
${ctas(t)}
<a class="btn-contour" href="#guide">${h.guide}</a>
</div>
<div class="seulement-mobile"><p class="mob-t">${h.mobile}</p><a class="btn-blanc" href="#guide">${h.mobileBtn}</a></div>
<div class="seulement-linux"><p class="mob-t">${h.linux}</p><a class="btn-blanc" href="#guide">${h.linuxBtn}</a></div>
<p class="statut" role="status" data-statut data-windows="${t.lanceWindows}" data-mac="${t.lanceMac}" data-lance="${t.lance}"></p>
<p class="note-os note-intel" data-intel hidden>${t.intel}</p>
<p class="meta">${h.meta}</p>
</div>
</div>
<div class="heros-v2__visuel">
<p class="note note--heros">${h.note}${fleche('fleche')}</p>
<div class="app" role="img" aria-label="${f.alt}">
<div class="app__barre" aria-hidden="true"><span></span><span></span><span></span><b>Capsule</b></div>
<div class="app__corps" aria-hidden="true">
<div class="projet">
<p class="projet__k">${f.surtitre}</p>
<p class="projet__t">${f.projet}</p>
<ol class="projet__etapes">${f.etapes.map(([e, k]) => `<li${k ? ` class="est-${k}"` : ''}>${e}</li>`).join('')}</ol>
<div class="projet__arrivee"><span>${f.arrivee}</span><b>${f.compte} <i>${f.compteTexte}</i></b></div>
<div class="projet__jauge"><span></span></div>
<div class="projet__cartes"><div><span>${f.semaine}</span><b>${f.action}</b><em>${f.taille}</em></div><div><span>${f.bilan}</span><b>${f.bilanEtat}</b><em>${f.bilanQui}</em></div></div>
</div>
</div>
</div>
</div>
</section>`;
}

function probleme(x, f) {
  const p = x.probleme;
  return `<section class="s papier" id="probleme" aria-labelledby="probleme-titre">
<div class="deux">
<div>
${surtitre(p.surtitre, 'kick--fonce')}
<h2 id="probleme-titre">${p.titre[0]} <mark class="hl">${p.titre[1]}</mark></h2>
${p.textes.map((t) => `<p class="corps">${t}</p>`).join('\n')}
<ul class="bulles">${p.bulles.map((b) => `<li>${b}</li>`).join('')}</ul>
${note(p.note)}
</div>
<figure class="dessin-grand">${img(f, 'ill-reprise')}<figcaption><b>${p.legendeTitre}</b>${p.legende}</figcaption></figure>
</div>
</section>`;
}

function cycle(x, f) {
  const c = x.cycle;
  const dessin = { semaine: 'ill-semaine', tailles: 'ill-tailles', hibernation: 'ill-hibernation', porte: 'ill-porte' };
  return `<section class="s papier" id="cycle" aria-labelledby="cycle-titre">
${surtitre(c.surtitre, 'kick--fonce c')}
<h2 id="cycle-titre" class="c">${c.titre[0]}<br>${c.titre[1]}</h2>
<p class="corps c">${c.texte}</p>
<ol class="cycle">
${c.cartes.map(([etiquette, d, titre, texte]) => `<li class="cadre carte-dessin">${cadre()}<span class="etiquette">${etiquette}</span>${img(f, dessin[d])}<h3>${titre}</h3><p>${texte}</p></li>`).join('\n')}
</ol>
${note(c.note, 'c')}
</section>`;
}

function dansApp(x) {
  const a = x.app;
  const ligne = ([lab, val, hl]) => `<div class="ecran__ligne${hl ? ' ecran__ligne--hl' : ''}"><span>${lab}</span><i>${val}</i></div>`;
  return `<section class="s sombre" id="avant-apres" aria-labelledby="app-titre">
${surtitre(a.surtitre, 'c')}
<h2 id="app-titre" class="c">${a.titre[0]}<br>${a.titre[1]}</h2>
<div class="duo" role="img" aria-label="${a.alt}">
<div class="ecran" aria-hidden="true"><p class="ecran__lab">${a.avant.etiquette}</p>
<div class="ecran__carte"><p class="ecran__titre">${a.avant.titre}</p>${a.avant.lignes.map(ligne).join('')}</div></div>
<div class="duo__fleche" aria-hidden="true">${fleche('fleche')}</div>
<div class="ecran" aria-hidden="true"><p class="ecran__lab">${a.apres.etiquette}</p>
<div class="ecran__carte"><p class="ecran__titre">${a.apres.titre}</p>${a.apres.lignes.map(ligne).join('')}<p class="ecran__absence">${a.apres.absence}</p></div></div>
</div>
</section>`;
}

// Le guide mis en avant, à la manière d'une fenêtre d'offre, mais posé dans la page : aucune fenêtre qui s'ouvre.
function offre(x, f) {
  const o = x.offre;
  const fil = o.fil.map((m, i) => (i === o.fil.length - 1 ? `<b class="v">${m}</b>` : `<span>${m}</span>`)).join('<span class="offre__sep" aria-hidden="true">→</span>');
  return `<section class="s papier offre-s" id="offre" aria-labelledby="offre-titre">
<div class="offre">
<div class="offre__texte">
<p class="offre__tag">${o.tag}</p>
<h2 id="offre-titre" class="offre__titre">${o.titre[0]}<br>${o.titre[1]}</h2>
<p class="offre__fil">${fil}</p>
<ul class="offre__liste">${o.liste.map((li) => `<li>${li}</li>`).join('')}</ul>
<a class="btn-blanc offre__bouton" href="#guide">${o.bouton}</a>
<p class="offre__passer"><a href="#avant-apres">${o.passer}</a></p>
</div>
<div class="offre__visuel" role="img" aria-label="${o.alt}">
${img(f, 'guide-page-9', '', 'offre__page offre__page--1')}${img(f, 'guide-page-20', '', 'offre__page offre__page--2')}${img(f, 'guide-couverture', '', 'offre__couverture')}
<ul class="offre__badges" aria-hidden="true">${o.badges.map(([k, v]) => `<li><span>${k}</span><b>${v}</b></li>`).join('')}</ul>
</div>
</div>
</section>`;
}

function pile(x, l) {
  const p = x.pile, t = x.telechargement;
  const total = totalPile(l);
  const lignes = p.lignes.map(([nom, sous, desc, montant, pourquoi, sorte], i) => {
    const id = `pile-pourquoi-${i + 1}`;
    return `<li class="pile-v2__ligne${sorte === 'guide' ? ' pile-v2__ligne--guide' : ''}">
<div class="pile-v2__nom"><b>${nom}</b><span>${sous}</span></div>
<p class="pile-v2__desc">${desc}</p>
<div class="pile-v2__valeur"><span class="pile-v2__montant">${euros(montant, l)}</span><button class="pile-v2__q" type="button" aria-expanded="false" aria-controls="${id}" aria-label="${p.pourquoi}" data-pourquoi>?</button></div>
<p class="pile-v2__pop" id="${id}">${pourquoi}</p>
</li>`;
  });
  return `<section class="s papier" id="pile" aria-labelledby="pile-titre">
${surtitre(p.surtitre, 'kick--fonce c')}
<h2 id="pile-titre" class="c">${p.titre}</h2>
<p class="corps c">${p.texte}</p>
<ul class="pile-v2" data-pile>
${lignes.join('\n')}
</ul>
<div class="total"><span>${p.totalLibelle}</span><s data-total="${total}">${euros(total, l)}</s><span class="zero">${euros(0, l)}</span></div>
<div class="ctas c">${ctas(t, p.cta)}</div>
<p class="meta c">${p.echange}</p>
</section>`;
}

function guide(x, l, f) {
  const g = x.guide;
  return `<section class="s sombre guide-v2" id="guide" aria-labelledby="guide-titre">
<div class="guide-v2__visuel">${img(f, 'guide-page-9', '', 'guide-v2__page guide-v2__page--1')}${img(f, 'guide-page-20', '', 'guide-v2__page guide-v2__page--2')}${img(f, 'guide-couverture', g.couverture, 'guide-v2__couverture')}</div>
<div class="guide-v2__texte">
${surtitre(g.surtitre)}
<h2 id="guide-titre" class="guide-v2__titre">${g.titre[0]}<br>${g.titre[1]}<span class="v">${g.titre[2]}</span></h2>
<p class="guide-v2__phrase">${g.phrase}</p>
<ul class="gelules">${g.liste.map((t) => `<li>${t}</li>`).join('')}</ul>
${g.langueGuide ? `<p class="meta">${g.langueGuide}</p>` : ''}
<form class="guide-form" method="post" action="/api/guide" data-guide data-envoi="${g.envoi}" data-erreur="${g.erreur}">
<input type="hidden" name="langue" value="${l}">
<input type="hidden" name="debut" value="" data-debut>
<div class="champ--piege" aria-hidden="true"><label for="guide-site">${g.piege}</label><input id="guide-site" name="site_web" type="text" tabindex="-1" autocomplete="off"></div>
<label class="guide-form__champ" for="guide-prenom"><span>${g.prenom} <i>${g.prenomAide}</i></span><input id="guide-prenom" name="prenom" type="text" maxlength="60" autocomplete="given-name"></label>
<label class="guide-form__champ" for="guide-email"><span>${g.email}</span><input id="guide-email" name="email" type="email" maxlength="200" autocomplete="email" required></label>
<label class="guide-form__case" for="guide-tomes"><input id="guide-tomes" name="tomes" type="checkbox" value="oui"><span>${g.tomes}</span></label>
<button class="btn-blanc" type="submit" data-guide-bouton>${g.bouton}</button>
<p class="guide-form__statut" role="status" data-guide-statut></p>
</form>
<p class="meta">${g.apres} <a href="${lien('confidentialite', l)}">${g.lienConf}</a></p>
${note(g.note)}
</div>
</section>`;
}

function garanties(x, l) {
  const g = x.garanties;
  return `<section class="s papier" id="garanties" aria-labelledby="garanties-titre">
${surtitre(g.surtitre, 'kick--fonce c')}
<h2 id="garanties-titre" class="c">${g.titre[0]}<br>${g.titre[1]}</h2>
<ul class="garanties">
${g.cartes.map(([t, d], i) => `<li class="cadre">${cadre()}<span class="etiquette">${g.etiquette}</span><h3>${t}</h3><p>${d}${i === 2 ? ` <a href="${lien('confidentialite', l)}">${g.lienConf}</a>` : ''}</p></li>`).join('\n')}
</ul>
<p class="phrase c">${g.phrase[0]} <mark class="hl">${g.phrase[1]}</mark></p>
</section>`;
}

function equipage(x, l) {
  const fo = config.fondateurs;
  if (!fo || !fo.actif) return '';
  const e = x.equipage, t = x.telechargement;
  const saison = config.saison?.[l];
  const pris = Math.round(((fo.total - fo.restantes) / fo.total) * 100);
  const carte = fo.restantes > 0
    ? `<div class="equipage__n"><b>${fo.restantes}</b><span>${e.restantes} ${fo.total}</span></div><div class="jauge jauge--${Math.min(100, Math.max(0, Math.round(pris / 5) * 5))}"><span></span></div>`
    : `<p class="equipage__complet">${e.complet}</p>`;
  return `<section class="s sombre" id="equipage" aria-labelledby="equipage-titre">
<div class="equipage">
<div>${surtitre(e.surtitre)}<h2 id="equipage-titre">${e.titre}</h2><p class="corps">${e.texte}</p></div>
<div class="equipage__carte">${carte}
${saison ? `<p class="equipage__saison"><span class="voyant">${e.saison}</span> ${saison}</p>` : ''}
<div class="ctas">${ctas(t)}</div>
</div>
</div>
</section>`;
}

function pourQui(x) {
  const p = x.pourQui;
  return `<section class="s papier" id="pour-qui" aria-labelledby="pq-titre">
${surtitre(p.surtitre, 'kick--fonce c')}
<h2 id="pq-titre" class="c">${p.titre}</h2>
<div class="pq">
<div class="cadre">${cadre()}<span class="etiquette">${p.oui}</span><ul class="pq__oui">${p.ouiListe.map((t) => `<li>${t}</li>`).join('')}</ul></div>
<div class="cadre cadre--pointilles">${cadre(true)}<span class="etiquette etiquette--contour">${p.non}</span><ul class="pq__non">${p.nonListe.map((t) => `<li>${t}</li>`).join('')}</ul></div>
</div>
${note(p.note, 'c')}
</section>`;
}

function aussi(x, l) {
  const a = x.aussi;
  return `<section class="s papier papier--fonce" id="aussi" aria-labelledby="aussi-titre">
${surtitre(a.surtitre, 'kick--fonce c')}
<h2 id="aussi-titre" class="c">${a.titre}</h2>
<ul class="vehicules">${a.liste.map(([k, t, d]) => `<li><span class="vehicules__icone">${icone(k, 22)}</span><h3>${t}</h3><p>${d}</p></li>`).join('')}</ul>
<div class="ctas c"><a class="btn-blanc" href="${lien('fonctions', l)}">${a.lien}<span aria-hidden="true">→</span></a></div>
</section>`;
}

function faq(x, l) {
  const q = x.faq;
  const fonctions = lien('fonctions', l, 'premier-lancement');
  return `<section class="s papier" id="faq" aria-labelledby="faq-titre">
${surtitre(q.surtitre, 'kick--fonce c')}
<h2 id="faq-titre" class="c">${q.titre}</h2>
<div class="faq-v2">
${q.liste.map(([question, reponse], i) => `<details${i === 0 ? ' open' : ''}><summary>${question}${icones.plus()}</summary><p>${typeof reponse === 'function' ? reponse(fonctions) : reponse}</p></details>`).join('\n')}
</div>
</section>`;
}

function fin(x) {
  const fi = x.final, t = x.telechargement;
  return `<section class="s sombre fin" id="final" aria-labelledby="final-titre">
${symbole(44)}
<h2 id="final-titre" class="fin__titre">${fi.titre[0]}<br>${fi.titre[1]}<br><span class="v">${fi.titre[2]}</span></h2>
${note(fi.note, 'c')}
<p class="corps c">${fi.texte}</p>
<div class="ctas c">${ctas(t)}<a class="btn-contour" href="#guide">${fi.guide}</a></div>
<p class="meta c">${fi.meta(config.version)}</p>
</section>`;
}

function corps(l, f) {
  const x = T[l];
  return [
    heros(x, l),
    probleme(x, f),
    cycle(x, f),
    offre(x, f),
    dansApp(x),
    aussi(x, l),
    pile(x, l),
    guide(x, l, f),
    garanties(x, l),
    equipage(x, l),
    pourQui(x),
    faq(x, l),
    fin(x),
  ].filter(Boolean).join('\n\n');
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
    featureList: T[l].pile.lignes.filter((ligne) => ligne[5] !== 'guide').map(([nom, sous]) => `${nom} : ${sous}`),
    author: { '@type': 'Person', name: config.auteur },
    url: config.siteUrl + (l === 'fr' ? '/' : '/en/'),
  });
}

// Bandeau vert du haut, sur l'accueil seulement.
export const bandeau = (l) => {
  const b = T[l].bandeau;
  return `<div class="bandeau"><span class="bandeau__tag">${b.tag}</span><span class="bandeau__texte">${b.texte(config.guide.titre)}</span><a href="#guide">${b.lien}</a></div>`;
};

export default {
  cle: 'accueil',
  scripts: true,
  fr: { titre: T.fr.titre, description: T.fr.description, corps: (f) => corps('fr', f), donnees: donnees('fr'), bandeau: bandeau('fr') },
  en: { titre: T.en.titre, description: T.en.description, corps: (f) => corps('en', f), donnees: donnees('en'), bandeau: bandeau('en') },
};
