import config from '../../config.mjs';
import { icones } from '../icones.mjs';
import { lien } from '../gabarit.mjs';

const { windows, mac } = config.telechargements;

const t = {
  fr: {
    titre: 'Capsule — Tout ton travail, au même endroit',
    description:
      "Tes cours, ton job et tes clients dans une seule app de bureau. Capsule relie tes outils, te prévient avant que ça coince et garde tes données sur ton ordinateur. Gratuit, pour Windows et Mac.",
    scene: 'Une capsule blanche et verte qui s’ouvre, en orbite dans un ciel étoilé.',
    surtitre: 'ÉTUDES · JOB · FREELANCE',
    h1: ['TOUT TON TRAVAIL.', 'AU MÊME ENDROIT.'],
    intro:
      'Tes cours, ton job et tes clients dans une seule app. Capsule relie tes outils, te prévient avant que ça coince, et garde tes données sur ton ordinateur.',
    ctaWindows: 'Télécharger pour Windows',
    ctaMac: 'Télécharger pour Mac',
    metaWindows: 'Windows 10 et 11, 64 bits',
    metaMac: 'macOS 11 et plus, puces Apple Silicon (M1 et suivantes)',
    gratuit: `Gratuit · Version bêta ${config.version}`,
    aussiMac: 'Aussi sur Mac (Apple Silicon)',
    aussiWindows: 'Aussi sur Windows',
    mobile: 'Capsule s’installe sur ordinateur. Ouvre cette page depuis ton Windows ou ton Mac.',
    linux: 'Pas encore de version Linux. Capsule existe pour Windows et pour Mac.',
    intel:
      'Ton Mac semble équipé d’une puce Intel. Cette version ne fonctionne que sur les puces Apple Silicon (M1 et suivantes).',
    aide: 'L’app n’est pas encore signée : ton système affiche un avertissement au premier lancement.',
    aideLien: 'Voir comment l’ouvrir',
    lanceWindows: 'Téléchargement lancé. Ouvre Capsule-Windows.exe et laisse-toi guider.',
    lanceMac: 'Téléchargement lancé. Ouvre Capsule-macOS.dmg, puis glisse Capsule dans Applications.',
    lance: 'Téléchargement lancé',

    fonctionsTitre: 'CE QUE FAIT CAPSULE',
    fonctions: [
      ['orbite', 'Relie tes outils', 'Agenda, Notion, GitHub, factures : tes apps s’ouvrent dans Capsule et leurs infos se retrouvent au même endroit, rangées par projet.'],
      ['agenda', 'Te prévient à temps', 'Chaque matin, Contrôle fait le point sur tes échéances, tes retards et tes objectifs. Il conseille, il n’agit jamais à ta place.'],
      ['dossier', 'Garde tout chez toi', 'Tes données restent sur ton ordinateur, dans une base chiffrée par ton mot de passe. L’IA tourne en local. Rien ne part sur un serveur.'],
    ],

    installerTitre: 'INSTALLER CAPSULE',
    installerIntro:
      'Capsule n’a pas encore de certificat de signature. Ton système ne la connaît pas, alors il te demande une confirmation la première fois. Le code est public sur GitHub.',
    depot: 'Voir le code sur GitHub',
    windowsTitre: 'Windows',
    windowsEtapes: [
      'Ouvre <strong>Capsule-Windows.exe</strong>.',
      'Si Windows affiche « Windows a protégé votre ordinateur », clique sur <strong>Informations complémentaires</strong>, puis sur <strong>Exécuter quand même</strong>.',
      'Suis l’installation, puis lance Capsule depuis le menu Démarrer.',
    ],
    macTitre: 'Mac (Apple Silicon)',
    macEtapes: [
      'Ouvre <strong>Capsule-macOS.dmg</strong> et glisse Capsule dans <strong>Applications</strong>.',
      'Dans Applications, fais un <strong>clic droit</strong> sur Capsule, choisis <strong>Ouvrir</strong>, puis confirme.',
      'Sur macOS 15 et après, si Capsule ne s’ouvre pas : va dans <strong>Réglages Système</strong>, <strong>Confidentialité et sécurité</strong>, et clique sur <strong>Ouvrir quand même</strong>.',
    ],

    faqTitre: 'QUESTIONS FRÉQUENTES',
    faq: [
      ['C’est gratuit ?', 'Oui. Capsule est en bêta et gratuite.'],
      ['Où vont mes données ?', `Nulle part. Elles restent sur ton ordinateur, chiffrées par ton mot de passe. Capsule n’a aucun serveur qui les reçoit. Le détail est dans la <a href="${lien('confidentialite', 'fr')}">politique de confidentialité</a>.`],
      ['Ça marche sur un Mac Intel ?', 'Pas encore. La version Mac vise les puces Apple Silicon (M1 et suivantes), sur macOS 11 ou plus récent.'],
      ['Et sur Linux ou sur mobile ?', 'Pas pour l’instant. Capsule tourne sur Windows 10 et 11, et sur Mac.'],
      ['J’ai trouvé un bug. Je fais quoi ?', `Écris-moi depuis la page <a href="${lien('contact', 'fr')}">Contact</a> en précisant ton système et la version de Capsule.`],
    ],
  },
  en: {
    titre: 'Capsule — All your work, in one place',
    description:
      'Your classes, your job and your clients in one desktop app. Capsule connects your tools, warns you before things slip and keeps your data on your computer. Free, for Windows and Mac.',
    scene: 'A white and green capsule opening, orbiting in a starry sky.',
    surtitre: 'STUDIES · JOB · FREELANCE',
    h1: ['ALL YOUR WORK.', 'IN ONE PLACE.'],
    intro:
      'Your classes, your job and your clients in one app. Capsule connects your tools, warns you before things slip, and keeps your data on your computer.',
    ctaWindows: 'Download for Windows',
    ctaMac: 'Download for Mac',
    metaWindows: 'Windows 10 and 11, 64-bit',
    metaMac: 'macOS 11 and later, Apple Silicon chips (M1 and newer)',
    gratuit: `Free · Beta ${config.version}`,
    aussiMac: 'Also on Mac (Apple Silicon)',
    aussiWindows: 'Also on Windows',
    mobile: 'Capsule installs on a computer. Open this page on your Windows PC or your Mac.',
    linux: 'No Linux version yet. Capsule is available for Windows and Mac.',
    intel:
      'Your Mac seems to have an Intel chip. This version only runs on Apple Silicon chips (M1 and newer).',
    aide: 'The app is not signed yet: your system shows a warning the first time you open it.',
    aideLien: 'See how to open it',
    lanceWindows: 'Download started. Open Capsule-Windows.exe and follow the steps.',
    lanceMac: 'Download started. Open Capsule-macOS.dmg, then drag Capsule into Applications.',
    lance: 'Download started',

    fonctionsTitre: 'WHAT CAPSULE DOES',
    fonctions: [
      ['orbite', 'Connects your tools', 'Calendar, Notion, GitHub, invoices: your apps open inside Capsule and their info comes together in one place, sorted by project.'],
      ['agenda', 'Warns you in time', 'Every morning, Contrôle reviews your deadlines, delays and goals. It advises, it never acts for you.'],
      ['dossier', 'Keeps everything with you', 'Your data stays on your computer, in a database encrypted with your password. The AI runs locally. Nothing goes to a server.'],
    ],

    installerTitre: 'INSTALL CAPSULE',
    installerIntro:
      'Capsule does not have a code signing certificate yet. Your system does not know it, so it asks you to confirm the first time. The code is public on GitHub.',
    depot: 'See the code on GitHub',
    windowsTitre: 'Windows',
    windowsEtapes: [
      'Open <strong>Capsule-Windows.exe</strong>.',
      'If Windows shows “Windows protected your PC”, click <strong>More info</strong>, then <strong>Run anyway</strong>.',
      'Follow the installer, then launch Capsule from the Start menu.',
    ],
    macTitre: 'Mac (Apple Silicon)',
    macEtapes: [
      'Open <strong>Capsule-macOS.dmg</strong> and drag Capsule into <strong>Applications</strong>.',
      'In Applications, <strong>right-click</strong> Capsule, choose <strong>Open</strong>, then confirm.',
      'On macOS 15 and later, if Capsule does not open: go to <strong>System Settings</strong>, <strong>Privacy &amp; Security</strong>, and click <strong>Open Anyway</strong>.',
    ],

    faqTitre: 'FREQUENT QUESTIONS',
    faq: [
      ['Is it free?', 'Yes. Capsule is in beta and free.'],
      ['Where does my data go?', `Nowhere. It stays on your computer, encrypted with your password. Capsule has no server that receives it. Details are in the <a href="${lien('confidentialite', 'en')}">privacy policy</a>.`],
      ['Does it work on an Intel Mac?', 'Not yet. The Mac version targets Apple Silicon chips (M1 and newer), on macOS 11 or later.'],
      ['What about Linux or mobile?', 'Not for now. Capsule runs on Windows 10 and 11, and on Mac.'],
      ['I found a bug. What do I do?', `Write to me from the <a href="${lien('contact', 'en')}">Contact</a> page, with your system and your Capsule version.`],
    ],
  },
};

// Scène du design d'origine : étoiles, halo, orbite, capsule entrouverte. L'animation est pilotée par site.js.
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

function corps(l) {
  const x = t[l];
  // Le texte de chaque étape tient dans un seul <span> : sinon chaque <strong> devient une cellule de la grille.
  const etapes = (liste) => `<ol class="etapes">${liste.map((e) => `<li><span>${e}</span></li>`).join('')}</ol>`;
  return `<section class="heros" aria-labelledby="titre">
${scene(x.scene)}
<p class="surtitre">${x.surtitre}</p>
<h1 id="titre" class="heros__titre">${x.h1[0]}<br><span class="vert">${x.h1[1]}</span></h1>
<p class="heros__intro">${x.intro}</p>
<div class="telecharger" id="telecharger">
<p class="note-os seulement-mobile">${x.mobile}</p>
<p class="note-os seulement-linux">${x.linux}</p>
<a class="cta seulement-windows" href="${windows}" data-cible="windows">${icones.telecharger()}<span class="cta__libelle">${x.ctaWindows}</span></a>
<a class="cta seulement-mac" href="${mac}" data-cible="mac">${icones.telecharger()}<span class="cta__libelle">${x.ctaMac}</span></a>
<p class="statut" role="status" data-statut data-windows="${x.lanceWindows}" data-mac="${x.lanceMac}" data-lance="${x.lance}"></p>
<p class="note-os note-intel" data-intel hidden>${x.intel}</p>
<p class="telecharger__meta"><span class="seulement-windows">${x.metaWindows}</span><span class="seulement-mac">${x.metaMac}</span> · ${x.gratuit}</p>
<p class="telecharger__autre"><a class="seulement-windows" href="${mac}" data-cible="mac">${x.aussiMac}</a><a class="seulement-mac" href="${windows}" data-cible="windows">${x.aussiWindows}</a></p>
<p class="telecharger__aide">${x.aide} <a href="#installer">${x.aideLien}</a></p>
</div>
</section>

<section class="bloc" aria-labelledby="fonctions">
<h2 id="fonctions" class="bloc__titre">${x.fonctionsTitre}</h2>
<ul class="fonctions">
${x.fonctions.map(([ic, titre, texte]) => `<li class="carte"><span class="carte__icone">${icones[ic]()}</span><h3>${titre}</h3><p>${texte}</p></li>`).join('\n')}
</ul>
</section>

<section class="bloc" id="installer" aria-labelledby="installer-titre">
<h2 id="installer-titre" class="bloc__titre">${x.installerTitre}</h2>
<p class="bloc__intro">${x.installerIntro} <a href="${config.depot}" rel="noopener">${x.depot}${icones.externe()}</a></p>
<div class="systemes">
<div class="carte"><h3>${x.windowsTitre}</h3>${etapes(x.windowsEtapes)}</div>
<div class="carte"><h3>${x.macTitre}</h3>${etapes(x.macEtapes)}</div>
</div>
</section>

<section class="bloc" id="faq" aria-labelledby="faq-titre">
<h2 id="faq-titre" class="bloc__titre">${x.faqTitre}</h2>
<div class="faq">
${x.faq.map(([q, r]) => `<details><summary>${q}${icones.plus()}</summary><p>${r}</p></details>`).join('\n')}
</div>
</section>`;
}

function donnees(l) {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Capsule',
    description: t[l].description,
    applicationCategory: 'ProductivityApplication',
    operatingSystem: 'Windows 10, Windows 11, macOS 11+ (Apple Silicon)',
    softwareVersion: config.version,
    inLanguage: ['fr', 'en'],
    downloadUrl: [config.telechargements.windows, config.telechargements.mac],
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
    url: config.siteUrl + (l === 'fr' ? '/' : '/en/'),
  });
}

export default {
  cle: 'accueil',
  scripts: true,
  fr: { titre: t.fr.titre, description: t.fr.description, corps: corps('fr'), donnees: donnees('fr') },
  en: { titre: t.en.titre, description: t.en.description, corps: corps('en'), donnees: donnees('en') },
};
