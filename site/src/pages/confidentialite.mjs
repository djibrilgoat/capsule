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
<li><strong>Aucun service tiers au chargement.</strong> Les polices sont hébergées sur le site : ta visite ne contacte ni Google ni aucun autre service.</li>
<li><strong>Données techniques.</strong> Pour afficher les pages et protéger le site contre les attaques, l’hébergeur Cloudflare traite des données de connexion (adresse IP, navigateur, page demandée). Base légale : l’intérêt légitime à fournir un site sûr et disponible (article 6.1.f du RGPD). Cloudflare les conserve pour une durée limitée, selon sa ${externe('https://www.cloudflare.com/fr-fr/privacypolicy/', 'politique de confidentialité')}.</li>
<li><strong>Détection du système.</strong> La page d’accueil lit dans ton navigateur si tu es sur Windows ou sur Mac, pour te proposer le bon fichier. Cette information reste dans ton navigateur : elle n’est ni enregistrée ni envoyée.</li>
</ul>`,
    ],
    [
      'Quand tu télécharges l’app',
      `<p>Les fichiers d’installation sont hébergés sur GitHub. Quand tu cliques sur Télécharger, ton navigateur se connecte à GitHub, qui traite ton adresse IP pour te servir le fichier, selon sa ${externe('https://docs.github.com/fr/site-policy/privacy-policies/github-general-privacy-statement', 'déclaration de confidentialité')}.</p>`,
    ],
    [
      'Le guide offert',
      `<p>Quand tu demandes le guide, ton adresse e-mail sert à t’envoyer le guide, une seule fois. Elle n’est gardée que si tu coches la case des prochains tomes : elle est alors enregistrée chez Resend, notre service d’envoi, et tu reçois un e-mail par nouveau tome, avec un lien de désinscription. Tu peux demander sa suppression à tout moment depuis la page ${contact('fr')}. Le site ne compte que le nombre de demandes par semaine, sans garder aucune adresse.</p>`,
    ],
    [
      'Quand tu me contactes',
      `<p>Le formulaire de contact recueille ton e-mail, ton message et, si tu le donnes, ton prénom. Ils me sont transmis par e-mail via Resend, un service d’envoi d’e-mails, puis arrivent dans ma messagerie. Je les utilise seulement pour te répondre et suivre ta demande (base légale : intérêt légitime). Je les garde au plus 3 ans après notre dernier échange. Ton adresse n’est jamais publiée ni ajoutée à une liste. Resend traite ces données selon sa ${externe('https://resend.com/legal/privacy-policy', 'politique de confidentialité')}.</p>`,
    ],
    [
      'Quand tu donnes ton avis dans l’app',
      `<p>« Donner mon avis » envoie seulement le texte que tu écris, la version de Capsule et ton système (Windows, macOS). Ni nom, ni e-mail, ni donnée de ta capsule. Le message m’est transmis par e-mail via Resend, et je le garde au plus 3 ans. Comme il est anonyme, je ne peux pas te répondre : pour un échange, passe par ${contact('fr')}.</p>`,
    ],
    [
      'Dans l’app Capsule',
      `<ul>
<li><strong>Tes données restent sur ton ordinateur.</strong> Le Noyau (projets, personnes, échéances, documents, objectifs) est stocké dans une base locale chiffrée. Pas d’e-mail ni de compte en ligne pour l’utiliser. Si tu verrouilles ta capsule, il faut ton mot de passe pour l’ouvrir. Capsule n’a aucun serveur qui la reçoit, sauf pour un projet que tu choisis de partager (voir plus bas), et seulement sous forme chiffrée.</li>
<li><strong>Ton budget ne sort pas.</strong> Les relevés bancaires que tu importes dans l’app Budget sont lus sur ton ordinateur ; seules les opérations utiles sont gardées, dans ta base chiffrée. Capsule ne se connecte à aucune banque et n’envoie aucun relevé.</li>
<li><strong>L’IA est locale.</strong> Contrôle tourne sur ta machine. Aucune question, aucun briefing n’est envoyé en ligne.</li>
<li><strong>Tu choisis ce que Capsule voit.</strong> Un connecteur (agenda, Notion, GitHub, factures) ne lit que ce que tu relies, directement entre ton ordinateur et le service concerné. Les jetons d’accès sont rangés dans le trousseau du système et effacés quand tu déconnectes l’app.</li>
<li><strong>Les apps que tu ouvres dans Capsule</strong> (ton agenda en ligne, ta messagerie…) restent soumises à leurs propres règles de confidentialité.</li>
<li><strong>Tu gardes la main.</strong> Dans Réglages, puis Données : export complet en un fichier, suppression du compte et de toute la base.</li>
<li>Si une fonction en ligne arrive un jour (des comptes synchronisés, par exemple), elle demandera ton accord avant d’envoyer quoi que ce soit, et cette page sera mise à jour.</li>
<li>Capsule est réservée aux personnes de 15 ans et plus.</li>
</ul>`,
    ],
    [
      'Quand tu partages un projet',
      `<ul>
<li><strong>Rien ne part sans ton geste.</strong> Seule la Constellation d’un projet sur lequel tu cliques sur Partager est envoyée, moins les éléments que tu gardes privés.</li>
<li><strong>Chiffrée de bout en bout.</strong> L’app chiffre la Constellation avant l’envoi. La clé n’existe que dans ta Capsule et dans le lien que tu envoies : le serveur, hébergé chez Cloudflare, ne garde qu’un bloc illisible, sans nom, sans e-mail, sans contenu lisible. Je ne peux pas le lire. En clair : le serveur transporte ton projet chiffré sans pouvoir le lire. Sans le lien, personne ne peut l’ouvrir. Si tu perds le lien, on ne peut pas le retrouver pour toi.</li>
<li><strong>Base légale :</strong> l’exécution du service que tu demandes (article 6.1.b du RGPD). Si la Constellation contient des informations sur d’autres personnes (un client, un professeur), c’est toi qui choisis de les partager avec ton binôme.</li>
<li><strong>Durée :</strong> le bloc chiffré est effacé dès que tu arrêtes le partage, et automatiquement après 12 mois sans aucune synchronisation. Ce que ton binôme a déjà reçu reste dans sa Capsule.</li>
</ul>`,
    ],
    [
      'Transferts hors de l’Union européenne',
      `<p>Cloudflare, GitHub et Resend sont établis aux États-Unis. Ces transferts sont encadrés par les garanties prévues par le RGPD : le cadre de protection des données UE–États-Unis (Data Privacy Framework) ou les clauses contractuelles types de la Commission européenne.</p>`,
    ],
    [
      'Tes droits',
      `<p>Tu peux demander l’accès à tes données, leur rectification, leur effacement, leur portabilité ou la limitation de leur traitement, et tu peux t’opposer à leur traitement. Passe par ${contact('fr')} en choisissant le sujet « Mes données (RGPD) » : je réponds sous un mois au plus.</p>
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
<li><strong>No third-party services on load.</strong> Fonts are hosted on the site: your visit does not contact Google or any other service.</li>
<li><strong>Technical data.</strong> To serve the pages and protect the site from attacks, the host Cloudflare processes connection data (IP address, browser, requested page). Legal basis: the legitimate interest in running a safe and available site (Article 6(1)(f) GDPR). Cloudflare keeps it for a limited time, according to its ${externe('https://www.cloudflare.com/privacypolicy/', 'privacy policy')}.</li>
<li><strong>System detection.</strong> The home page reads in your browser whether you use Windows or Mac, to offer you the right file. This information stays in your browser: it is neither stored nor sent.</li>
</ul>`,
    ],
    [
      'When you download the app',
      `<p>The installers are hosted on GitHub. When you click Download, your browser connects to GitHub, which processes your IP address to serve the file, according to its ${externe('https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement', 'privacy statement')}.</p>`,
    ],
    [
      'The free guide',
      `<p>When you ask for the guide, your email address is used to send you the guide, once. It is kept only if you tick the box for the next volumes: it is then stored at Resend, our email service, and you get one email per new volume, with an unsubscribe link. You can ask for it to be deleted at any time from the ${contact('en')} page. The site only counts the number of requests per week, without keeping any address.</p>`,
    ],
    [
      'When you contact me',
      `<p>The contact form collects your email, your message and, if you give it, your first name. They are sent to me by email through Resend, an email delivery service, then land in my mailbox. I only use them to answer you and follow up on your request (legal basis: legitimate interest). I keep them for at most 3 years after our last exchange. Your address is never published or added to a list. Resend processes this data according to its ${externe('https://resend.com/legal/privacy-policy', 'privacy policy')}.</p>`,
    ],
    [
      'When you give feedback in the app',
      `<p>“Donner mon avis” (give feedback) only sends the text you write, the Capsule version and your system (Windows, macOS). No name, no email, no data from your capsule. The message is sent to me by email through Resend, and I keep it for at most 3 years. As it is anonymous, I cannot reply: to talk, use ${contact('en')}.</p>`,
    ],
    [
      'In the Capsule app',
      `<ul>
<li><strong>Your data stays on your computer.</strong> The Core (projects, people, deadlines, documents, goals) is stored in a local encrypted database. No email or online account is needed to use it. If you lock your capsule, your password is needed to open it. Capsule has no server that receives it, except for a project you choose to share (see below), and only in encrypted form.</li>
<li><strong>Your budget stays put.</strong> The bank statements you import into the Budget app are read on your computer; only the useful transactions are kept, in your encrypted database. Capsule connects to no bank and sends no statement.</li>
<li><strong>The AI is local.</strong> Contrôle runs on your machine. No question and no briefing is sent online.</li>
<li><strong>You choose what Capsule sees.</strong> A connector (calendar, Notion, GitHub, invoices) only reads what you link, directly between your computer and the service. Access tokens are stored in your system keychain and erased when you disconnect the app.</li>
<li><strong>The apps you open in Capsule</strong> (your online calendar, your mailbox…) remain subject to their own privacy rules.</li>
<li><strong>You stay in control.</strong> In Settings, then Data: full export to a single file, deletion of the account and of the whole database.</li>
<li>If an online feature comes one day (synced accounts, for example), it will ask for your consent before sending anything, and this page will be updated.</li>
<li>Capsule is for people aged 15 and over.</li>
</ul>`,
    ],
    [
      'When you share a project',
      `<ul>
<li><strong>Nothing leaves without your action.</strong> Only the Constellation of a project where you click Share is sent, minus the items you keep private.</li>
<li><strong>End-to-end encrypted.</strong> The app encrypts the Constellation before sending it. The key only exists in your Capsule and in the link you send: the server, hosted by Cloudflare, only keeps an unreadable block, with no name, no email and no readable content. I cannot read it. Put simply: the server carries your encrypted project without being able to read it. Without the link, nobody can open it. If you lose the link, we can’t recover it for you.</li>
<li><strong>Legal basis:</strong> performance of the service you ask for (Article 6(1)(b) GDPR). If the Constellation contains information about other people (a client, a teacher), you are the one choosing to share it with your teammate.</li>
<li><strong>Retention:</strong> the encrypted block is deleted as soon as you stop sharing, and automatically after 12 months without any sync. What your teammate already received stays in their Capsule.</li>
</ul>`,
    ],
    [
      'Transfers outside the European Union',
      `<p>Cloudflare, GitHub and Resend are based in the United States. These transfers rely on the safeguards provided by the GDPR: the EU–US Data Privacy Framework or the European Commission’s standard contractual clauses.</p>`,
    ],
    [
      'Your rights',
      `<p>You can request access to your data, its correction, deletion or portability, or the restriction of its processing, and you can object to its processing. Use ${contact('en')} and choose the subject “My data (GDPR)”: I answer within one month at most.</p>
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
