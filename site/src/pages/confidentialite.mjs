import config from '../../config.mjs';
import { article, externe, contact } from '../article.mjs';


const fr = article({
  titre: 'CONFIDENTIALITÉ',
  chapo:
    'Capsule ne te suit pas. Ce site n’utilise ni cookie, ni traceur, ni mesure d’audience. L’app garde tes données sur ton ordinateur.',
  sections: [
    [
      'Qui est responsable',
      `<p>Le site et l’app Capsule sont édités par un particulier, responsable des traitements décrits sur cette page. Pour toute question ou pour exercer tes droits, passe par ${contact('fr')}.</p>`,
    ],
    [
      'Sur ce site',
      `<ul>
<li><strong>Aucun cookie, aucun traceur, aucune mesure d’audience.</strong> C’est pour ça qu’il n’y a pas de bandeau cookies.</li>
<li><strong>Aucun formulaire, aucun service tiers.</strong> Les polices sont hébergées sur le site : ta visite ne contacte ni Google ni aucun autre service.</li>
<li><strong>Données techniques.</strong> Pour afficher les pages et protéger le site contre les attaques, l’hébergeur Cloudflare traite des données de connexion (adresse IP, navigateur, page demandée). Base légale : l’intérêt légitime à fournir un site sûr et disponible (article 6.1.f du RGPD). Cloudflare les conserve pour une durée limitée, selon sa ${externe('https://www.cloudflare.com/fr-fr/privacypolicy/', 'politique de confidentialité')}.</li>
<li><strong>Détection du système.</strong> La page d’accueil lit dans ton navigateur si tu es sur Windows ou sur Mac, pour te proposer le bon fichier. Cette information reste dans ton navigateur : elle n’est ni enregistrée ni envoyée.</li>
</ul>`,
    ],
    [
      'Quand tu télécharges l’app',
      `<p>Les fichiers d’installation sont hébergés sur GitHub. Quand tu cliques sur Télécharger, ton navigateur se connecte à GitHub, qui traite ton adresse IP pour te servir le fichier, selon sa ${externe('https://docs.github.com/fr/site-policy/privacy-policies/github-general-privacy-statement', 'déclaration de confidentialité')}.</p>`,
    ],
    [
      'Quand tu me contactes',
      `<p>Le contact passe par les tickets GitHub du projet. Ils sont publics : n’y écris aucune donnée personnelle (adresse, téléphone, contenu de ta base). GitHub traite ton compte et tes messages selon sa ${externe('https://docs.github.com/fr/site-policy/privacy-policies/github-general-privacy-statement', 'déclaration de confidentialité')}. J’utilise tes messages seulement pour te répondre et suivre ta demande (base légale : intérêt légitime). Tu peux me demander de supprimer ton ticket à tout moment.</p>`,
    ],
    [
      'Dans l’app Capsule',
      `<ul>
<li><strong>Tes données restent sur ton ordinateur.</strong> Le Noyau (projets, personnes, échéances, documents, objectifs) est stocké dans une base locale chiffrée par ton mot de passe. Capsule n’a aucun serveur qui la reçoit.</li>
<li><strong>L’IA est locale.</strong> Contrôle tourne sur ta machine. Aucune question, aucun briefing n’est envoyé en ligne.</li>
<li><strong>Tu choisis ce que Capsule voit.</strong> Un connecteur (agenda, Notion, GitHub, factures) ne lit que ce que tu relies, directement entre ton ordinateur et le service concerné. Les jetons d’accès sont rangés dans le trousseau du système et effacés quand tu déconnectes l’app.</li>
<li><strong>Les apps que tu ouvres dans Capsule</strong> (ton agenda en ligne, ta messagerie…) restent soumises à leurs propres règles de confidentialité.</li>
<li><strong>Tu gardes la main.</strong> Dans Réglages, puis Données : export complet en un fichier, suppression du compte et de toute la base.</li>
<li>Si une fonction en ligne arrive un jour (des comptes synchronisés, par exemple), elle demandera ton accord avant d’envoyer quoi que ce soit, et cette page sera mise à jour.</li>
<li>Capsule est réservée aux personnes de 15 ans et plus.</li>
</ul>`,
    ],
    [
      'Transferts hors de l’Union européenne',
      `<p>Cloudflare et GitHub sont établis aux États-Unis. Ces transferts sont encadrés par les garanties prévues par le RGPD : le cadre de protection des données UE–États-Unis (Data Privacy Framework) ou les clauses contractuelles types de la Commission européenne.</p>`,
    ],
    [
      'Tes droits',
      `<p>Tu peux demander l’accès à tes données, leur rectification, leur effacement, leur portabilité ou la limitation de leur traitement, et tu peux t’opposer à leur traitement. Passe par ${contact('fr')}, en indiquant « Demande RGPD » sans y écrire de donnée personnelle : je réponds sous un mois au plus et on convient d’un échange privé si besoin.</p>
<p>Si tu estimes que tes droits ne sont pas respectés, tu peux adresser une réclamation à la ${externe('https://www.cnil.fr/fr/plaintes', 'CNIL')}.</p>`,
    ],
  ],
  maj: `Dernière mise à jour : ${config.majLegal.fr}.`,
});

const en = article({
  titre: 'PRIVACY',
  chapo:
    'Capsule does not track you. This site uses no cookies, no trackers and no analytics. The app keeps your data on your computer.',
  sections: [
    [
      'Who is responsible',
      `<p>The Capsule website and app are published by a private individual, who is the data controller for the processing described on this page. For any question or to exercise your rights, use ${contact('en')}.</p>`,
    ],
    [
      'On this site',
      `<ul>
<li><strong>No cookies, no trackers, no analytics.</strong> That is why there is no cookie banner.</li>
<li><strong>No forms, no third-party services.</strong> Fonts are hosted on the site: your visit does not contact Google or any other service.</li>
<li><strong>Technical data.</strong> To serve the pages and protect the site from attacks, the host Cloudflare processes connection data (IP address, browser, requested page). Legal basis: the legitimate interest in running a safe and available site (Article 6(1)(f) GDPR). Cloudflare keeps it for a limited time, according to its ${externe('https://www.cloudflare.com/privacypolicy/', 'privacy policy')}.</li>
<li><strong>System detection.</strong> The home page reads in your browser whether you use Windows or Mac, to offer you the right file. This information stays in your browser: it is neither stored nor sent.</li>
</ul>`,
    ],
    [
      'When you download the app',
      `<p>The installers are hosted on GitHub. When you click Download, your browser connects to GitHub, which processes your IP address to serve the file, according to its ${externe('https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement', 'privacy statement')}.</p>`,
    ],
    [
      'When you contact me',
      `<p>Contact goes through the project’s GitHub issues. They are public: do not write any personal data in them (address, phone number, content of your database). GitHub processes your account and messages according to its ${externe('https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement', 'privacy statement')}. I only use your messages to answer you and follow up on your request (legal basis: legitimate interest). You can ask me to delete your issue at any time.</p>`,
    ],
    [
      'In the Capsule app',
      `<ul>
<li><strong>Your data stays on your computer.</strong> The Core (projects, people, deadlines, documents, goals) is stored in a local database encrypted with your password. Capsule has no server that receives it.</li>
<li><strong>The AI is local.</strong> Contrôle runs on your machine. No question and no briefing is sent online.</li>
<li><strong>You choose what Capsule sees.</strong> A connector (calendar, Notion, GitHub, invoices) only reads what you link, directly between your computer and the service. Access tokens are stored in your system keychain and erased when you disconnect the app.</li>
<li><strong>The apps you open in Capsule</strong> (your online calendar, your mailbox…) remain subject to their own privacy rules.</li>
<li><strong>You stay in control.</strong> In Settings, then Data: full export to a single file, deletion of the account and of the whole database.</li>
<li>If an online feature comes one day (synced accounts, for example), it will ask for your consent before sending anything, and this page will be updated.</li>
<li>Capsule is for people aged 15 and over.</li>
</ul>`,
    ],
    [
      'Transfers outside the European Union',
      `<p>Cloudflare and GitHub are based in the United States. These transfers rely on the safeguards provided by the GDPR: the EU–US Data Privacy Framework or the European Commission’s standard contractual clauses.</p>`,
    ],
    [
      'Your rights',
      `<p>You can request access to your data, its correction, deletion or portability, or the restriction of its processing, and you can object to its processing. Use ${contact('en')}, marking it “GDPR request” without writing any personal data: I answer within one month at most and we agree on a private exchange if needed.</p>
<p>If you believe your rights are not respected, you can file a complaint with the French data protection authority, the ${externe('https://www.cnil.fr/en/', 'CNIL')}, or with the authority of your country.</p>`,
    ],
  ],
  maj: `Last updated: ${config.majLegal.en}.`,
});

export default {
  cle: 'confidentialite',
  fr: {
    titre: 'Confidentialité et RGPD — Capsule',
    description:
      'Aucun cookie, aucun traceur : ce que le site et l’app Capsule font de tes données, et comment exercer tes droits RGPD.',
    corps: fr,
  },
  en: {
    titre: 'Privacy and GDPR — Capsule',
    description:
      'No cookies, no trackers: what the Capsule website and app do with your data, and how to exercise your GDPR rights.',
    corps: en,
  },
};
