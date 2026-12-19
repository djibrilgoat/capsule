// Données de la page d'accueil (maquette v0.5.2) : icônes, fenêtres de l'avant/après, profils, textes FR et EN.
import config from '../config.mjs';

const v = config.version;

// Tracés des icônes (grille 24, trait 1,8). « design » vient du brand kit.
export const IC = {
  cours: '<path d="M2.5 9 12 4.5 21.5 9 12 13.5ZM6.5 11v4.5c0 1.5 2.5 3 5.5 3s5.5-1.5 5.5-3V11"/>',
  mail: '<path d="M6 5.5h12a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-7a3 3 0 0 1 3-3ZM4 7.5l8 6 8-6"/>',
  agenda: '<path d="M6.5 5h11a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3ZM3.5 10h17M8 3v4M16 3v4"/>',
  notes: '<path d="M8 3.5h8a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-11a3 3 0 0 1 3-3ZM9 8.5h6M9 12h6M9 15.5h3"/>',
  tableur: '<path d="M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3ZM4 10h16M4 15h16M10 10v10"/>',
  chat: '<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-9l-4 3.5V17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"/>',
  facture: '<path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2ZM9 8.5h6M9 12h6"/>',
  visio: '<path d="M6 7h6.5a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-4a3 3 0 0 1 3-3Zm9.5 4 5-3v8l-5-3"/>',
  design: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3"/><path d="M12 3.5V9M12 15v5.5"/>',
  recherche: '<path d="M4.5 11a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0ZM16 16l4.5 4.5"/>',
  orbite: '<path d="M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0ZM2.5 15.5c1.5 2.6 8 1.6 13.5-1.6s8.6-8.4 7.1-11"/>',
  constel: '<path d="M5 6.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0ZM16 5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0ZM10.5 17.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0ZM7.7 7.5l3.6 8.6M16.5 6.4l-3.8 9.8M8 6.3l8-1"/>',
  jauge: '<path d="M6 9h12a3 3 0 0 1 0 6H6a3 3 0 0 1 0-6ZM6 12h7"/>',
  controle: '<path d="M12 3.5l1.9 4.6 4.6 1.9-4.6 1.9L12 16.5l-1.9-4.6L5.5 10l4.6-1.9ZM18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8Z"/>',
  accueil: '<path d="M5 4h5v5H5ZM14 4h5v5h-5ZM5 15h5v5H5ZM14 15h5v5h-5Z"/>',
  hublots: '<path d="M6 4.5h4a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2ZM15 4.5h3a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-3"/>',
  lien: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
  oeil: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM9.5 12a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0Z"/>',
  sync: '<path d="M4 11a8 8 0 0 1 14-4.5L20 8.5M20 4v4.5h-4.5M20 13a8 8 0 0 1-14 4.5L4 15.5M4 20v-4.5h4.5"/>',
  personne: '<path d="M8.5 8a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0ZM5 20c.8-3.5 3.6-5.5 7-5.5s6.2 2 7 5.5"/>',
  oeilBarre: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM9.5 12a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0ZM4 4l16 16"/>',
  coche: '<path d="M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3ZM8.5 12.5l2.5 2.5 4.5-5"/>',
  espaces: '<path d="M4 6.5h16M4 12h16M4 17.5h10"/>',
  outil: '<path d="M14.5 6.5a4 4 0 0 0 4.9 4.9L20.5 10l-6.8 6.8a2.5 2.5 0 0 1-3.5-3.5L17 6.5l-1.4-1.1a4 4 0 0 0-1.1 1.1ZM5 19l4.2-4.2"/>',
  fichier: '<path d="M7 3.5h7l5 5v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2ZM14 3.5V8.5h5M9.5 14.5h5"/>',
  lune: '<path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10Z"/>',
  cadenas: '<path d="M7 10.5h10a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-5.5a2 2 0 0 1 2-2ZM8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
};

export const icone = (cle, taille = 22, couleur = '#B8FF3C') =>
  `<svg class="icone" width="${taille}" height="${taille}" viewBox="0 0 24 24" fill="none" stroke="${couleur}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${IC[cle]}</svg>`;

// Avant/après : position « sans » [x, y, largeur, hauteur, rotation] en %, et nombre de notifications.
export const FENETRES = [
  { k: 'notes', t: { fr: 'Docs du projet', en: 'Project docs' }, c: [3, 9, 30, 40, -6], b: 3 },
  { k: 'mail', t: { fr: 'Mails', en: 'Mail' }, c: [24, 18, 34, 44, 4], b: 12 },
  { k: 'agenda', t: { fr: 'Agenda', en: 'Calendar' }, c: [60, 7, 28, 38, 7], b: 2 },
  { k: 'cours', t: { fr: 'Cours en ligne', en: 'Online classes' }, c: [70, 46, 26, 40, -5], b: 0 },
  { k: 'tableur', t: { fr: 'Tableur', en: 'Spreadsheet' }, c: [6, 52, 30, 38, 3], b: 0 },
  { k: 'chat', t: { fr: 'Messagerie', en: 'Messaging' }, c: [38, 54, 26, 36, -8], b: 27 },
  { k: 'facture', t: { fr: 'Factures', en: 'Invoices' }, c: [52, 28, 24, 30, 10], b: 1 },
  { k: 'visio', t: { fr: 'Visio', en: 'Video calls' }, c: [84, 14, 15, 26, -12], b: 0 },
];
export const ONGLETS = [64, 48, 72, 56, 40, 66, 52, 44, 70, 38, 58, 62, 46, 54, 68, 42, 50, 60];

// CSS généré : positions des fenêtres (sans / avec) et largeur des onglets.
// Les styles en ligne sont interdits par la CSP, d'où ces règles dans la feuille de style.
export function cssAvantApres() {
  const regles = FENETRES.map((f, i) => {
    const n = i + 1;
    const col = i % 4, ligne = Math.floor(i / 4);
    const avec = [10 + col * 20.5, 42 + ligne * 25, 18, 21, 0];
    const p = (c) => `--x:${c[0]}%;--y:${c[1]}%;--w:${c[2]}%;--h:${c[3]}%;--r:${c[4]}deg`;
    return `.ap-fenetres>.fen:nth-child(${n}){${p(f.c)};--d:${((7 - i) * 0.05).toFixed(2)}s}` +
      `[data-mode=avec] .ap-fenetres>.fen:nth-child(${n}){${p(avec)};--d:${(i * 0.05).toFixed(2)}s}`;
  });
  const onglets = ONGLETS.map((w, i) => `.ap-onglets>span:nth-child(${i + 1}){width:${w}px}`);
  return [...regles, ...onglets].join('');
}

export const T = {
  fr: {
    titre: 'Capsule : tes apps de travail réunies, ta journée planifiée',
    description:
      'App gratuite pour Windows et Mac : tes apps de travail dans une fenêtre, tes tâches placées dans ton agenda, un briefing chaque matin. Tout reste chez toi.',
    scene: 'Le logo Capsule, une gélule qui s’ouvre, en orbite.',
    surtitre: 'PROJETS · CLIENTS · JOB · ÉTUDES',
    h1: ['TOUT TON TRAVAIL.', 'AU MÊME ENDROIT.'],
    intro:
      'Tu ouvres Capsule, ta journée est déjà rangée. Tes apps de travail dans une seule fenêtre, tes tâches posées dans les trous de ton agenda, et un briefing chaque matin par une IA qui ne quitte pas ton ordinateur.',
    ctaWindows: 'Télécharger pour Windows',
    ctaMac: 'Télécharger pour Mac',
    metaWindows: 'Windows 10 et 11, 64 bits',
    metaMac: 'macOS 11 et plus, puces Apple Silicon (M1 et suivantes)',
    gratuit: `Gratuit · Version ${v}`,
    finMeta: `Gratuit · Version ${v} · Windows et Mac`,
    aussiMac: 'Aussi sur Mac (Apple Silicon)',
    aussiWindows: 'Aussi sur Windows',
    mobile: 'Capsule s’installe sur ordinateur. Ouvre cette page depuis ton Windows ou ton Mac.',
    linux: 'Pas encore de version Linux. Capsule existe pour Windows et pour Mac.',
    intel: 'Ton Mac semble équipé d’une puce Intel. Cette version ne fonctionne que sur les puces Apple Silicon (M1 et suivantes).',
    lanceWindows: 'Téléchargement lancé. Ouvre Capsule-Windows.exe et laisse-toi guider.',
    lanceMac: 'Téléchargement lancé. Ouvre Capsule-macOS.dmg, puis glisse Capsule dans Applications.',
    lance: 'Téléchargement lancé',
    voirDiff: 'Voir la différence',

    quoi: {
      surtitre: 'CE QUE C’EST',
      titre: 'CAPSULE, C’EST QUOI ?',
      texte: 'Une app de bureau qui réunit tes apps de travail dans une seule fenêtre et relie leurs infos entre elles. Tu gardes tes outils. Capsule t’évite de courir de l’un à l’autre.',
      schema: 'Tes apps séparées entrent dans Capsule et ressortent en un seul écran : ta semaine.',
      semaine: 'TA SEMAINE',
      lignes: ['Lun · Appel client 14h', 'Mar · Livrable + rendez-vous le même jour', 'Jeu · Facture n°12 à relancer'],
      objectif: 'Objectif du lancement · 3 sur 5',
      etapes: [
        ['Tu gardes tes apps', 'Tes mails, ton agenda, tes docs, tes outils clients ou de cours. Tu ne changes rien à ce que tu utilises déjà.'],
        ['Capsule les ouvre et les relie', 'Chaque app s’ouvre dans Capsule, dans la même fenêtre. Un mail, un fichier et une échéance qui parlent du même projet se retrouvent ensemble.'],
        ['Tu vois ce qui compte', 'Une page te montre ta semaine, tes priorités et ce qui risque de coincer. Tu sais par quoi commencer.'],
      ],
    },

    ap: {
      surtitre: 'AVANT / APRÈS',
      titre: ['TA SEMAINE, SANS', 'ET AVEC CAPSULE.'],
      interrupteur: 'Afficher la semaine avec Capsule',
      sans: 'Sans',
      avec: 'Avec Capsule',
      onglets: '+19 onglets',
      recherche: 'Rechercher partout',
      bonjour: 'Bonjour. Mardi, trois choses comptent aujourd’hui.',
      puces: ['10:00 · Point avec ton associé', '14:00 · Appel client Boulangerie', '18:00 · Dossier de financement à déposer, à finir ce matin'],
      postit: 'Le devis du client, je l’ai envoyé ou pas ?',
      bulle: 'Il est où, le brief du client ?',
      notifs: ['Relance : facture n°12 toujours impayée', '27 messages non lus dans le groupe du projet', 'Rendez-vous à la banque dans 1 h'],
      legendeSans: 'Sans Capsule, l’info existe, mais elle est éparpillée. Tu passes tes journées à la chercher.',
      legendeAvec: 'Avec Capsule, tes apps sont au même endroit et leurs infos sont reliées. Tu ouvres une page, tu sais quoi faire.',
      lignes: [
        ['Le brief du projet traîne entre tes mails et une conversation de groupe.', 'Le brief est rangé dans l’espace du projet, avec sa date limite.'],
        ['Tu découvres la veille que ta deadline tombe le jour d’un rendez-vous important.', 'Aujourd’hui te montre le conflit dès le lundi matin.'],
        ['Avant chaque appel client, tu fouilles trois apps.', 'Tu ouvres le projet : le dernier mail, la maquette et la facture sont sur la même page.'],
        ['Ta liste de choses à faire vit dans ta tête.', 'Contrôle te fait un briefing chaque matin, et le point sur la semaine le lundi.'],
      ],
    },

    pourQui: {
      surtitre: 'POUR QUI',
      titre: ['UNE APP POUR TOUS CEUX', 'QUI PORTENT UN PROJET.'],
      texte: 'Une boîte à lancer, des clients, un poste, des études, ou tout ça à la fois. À l’inscription, tu coches ce que tu fais et Capsule installe les apps qui vont avec.',
      onglets: 'Profils',
      apps: 'APPS PRÊTES DÈS LE DÉPART',
      semaine: 'Semaine 48',
    },
    profils: [
      { cle: 'projet', label: 'Porteur de projet',
        titre: 'Ton projet, tes partenaires et ce qui reste à faire, sur une seule page.',
        texte: 'Que tu lances une boîte, une asso ou un projet perso, Capsule rassemble les mails, les fichiers, les tâches et les échéances du projet. Constellation montre tout ce qui s’y rattache, Objectifs te dit où tu en es.',
        apps: [['mail', 'Mails'], ['notes', 'Docs'], ['tableur', 'Tableur'], ['agenda', 'Agenda'], ['chat', 'Messagerie']],
        items: [['Lun 10h', 'Point avec ton associé', 0], ['Mar', 'Dossier de financement à compléter', 0], ['Jeu 17h', 'Dépôt du dossier et rendez-vous banque le même jour', 1], ['Ven', 'Objectif du lancement · 2 étapes sur 4', 0]],
        brief: 'Termine le dossier mercredi soir. Jeudi, garde ta journée pour préparer le rendez-vous.' },
      { cle: 'etudiant', label: 'Étudiant',
        titre: 'Tes cours, tes rendus et ton job étudiant dans la même semaine.',
        texte: 'Capsule réunit ta plateforme de cours, tes notes et ton planning de boulot. Aujourd’hui place les rendus à côté de tes heures de travail et te prévient quand deux choses tombent le même soir.',
        apps: [['cours', 'Cours en ligne'], ['notes', 'Notes'], ['agenda', 'Agenda'], ['mail', 'Mails'], ['chat', 'Messagerie']],
        items: [['Lun 9h', 'TD de stats publié sur la plateforme', 0], ['Mar 18h', 'Shift de 18h à 22h', 0], ['Mar 23h59', 'Rendu du TD de stats, même soir que le shift', 1], ['Ven 10h', 'Partiel blanc d’économie', 0]],
        brief: 'Commence le TD de stats lundi soir. Mardi, tu n’auras que la pause du midi.' },
      { cle: 'freelance', label: 'Freelance',
        titre: 'Chaque client a son espace, avec ses mails, ses fichiers et ses factures.',
        texte: 'Tu ouvres le projet et tu vois le dernier échange, la maquette en cours et ce qui reste à facturer. Avant un appel, tout tient sur une page.',
        apps: [['mail', 'Mails'], ['design', 'Design'], ['facture', 'Factures'], ['visio', 'Visio'], ['agenda', 'Agenda']],
        items: [['Lun', 'Boulangerie · maquette v2 envoyée', 0], ['Mer 14h', 'Appel de validation avec la Boulangerie', 0], ['Jeu', 'Facture n°12 en attente depuis 9 jours', 1], ['Ven', 'Devis à envoyer au nouveau client', 0]],
        brief: 'Relance la facture n°12 avant l’appel de mercredi. Le client sera en ligne, autant en parler.' },
      { cle: 'salarie', label: 'Salarié',
        titre: 'Tes réunions, tes dossiers et tes objectifs, sans jongler entre les outils de la boîte.',
        texte: 'Chaque matin, Contrôle te dit ce qui t’attend et ce qui a bougé depuis la veille. Le lundi, le point sur la semaine est prêt pour ta réunion d’équipe.',
        apps: [['mail', 'Mails'], ['agenda', 'Agenda'], ['tableur', 'Tableur'], ['chat', 'Messagerie'], ['visio', 'Visio']],
        items: [['Lun 9h30', 'Point d’équipe hebdo', 0], ['Mar', 'Dossier fournisseur à relire', 0], ['Mer 11h', 'Deux réunions au même créneau', 1], ['Ven', 'Objectif du trimestre · 3 sur 5', 0]],
        brief: 'Mercredi 11h, deux réunions se chevauchent. Décale celle qui n’a pas encore d’ordre du jour.' },
      { cle: 'hybride', label: 'Un peu tout ça',
        titre: 'Salarié la journée, ton projet le soir ? Capsule mélange les profils.',
        texte: 'Tu coches plusieurs profils à l’inscription et tu récupères les apps de chacun. Tes espaces restent séparés, ta semaine tient sur une seule page.',
        apps: [['cours', 'Cours en ligne'], ['mail', 'Mails'], ['design', 'Design'], ['facture', 'Factures'], ['agenda', 'Agenda']],
        items: [['Lun 8h', 'Amphi de droit des affaires', 0], ['Lun 19h', 'Retours du client sur le logo', 0], ['Mer', 'Partiel et livraison client le même jour', 1], ['Sam', 'Facture du mois à envoyer', 0]],
        brief: 'Livre le client mardi soir. Mercredi, garde ta journée pour le partiel.' },
    ],

    fonctions: {
      surtitre: `DANS LA VERSION ${v}`,
      titre: 'CE QUE FAIT CAPSULE.',
      liste: [
        ['accueil', 'Accueil', 'Toutes tes apps sur un écran. Tu cliques, l’app s’ouvre dans Capsule, au lieu d’un énième onglet.'],
        ['orbite', 'Aujourd’hui · ta journée', 'Le briefing de Contrôle, tes prochaines actions et ton agenda. Tout ce qui a une date, sur une page.'],
        ['constel', 'Constellations · tes projets', 'Choisis un projet. Capsule affiche les mails, fichiers, tâches et personnes qui s’y rattachent. Et tu peux le partager.'],
        ['jauge', 'Objectifs', 'Lancer ton projet, signer 3 clients, valider ton année. Tu fixes le cap, Capsule suit où tu en es.'],
        ['controle', 'Contrôle · ton assistant', 'Une IA qui tourne sur ton ordinateur. Briefing le matin, bilan le vendredi, et une réponse à « sur quoi je me concentre ? ».'],
        ['recherche', 'Le Menu', 'Le bouton au centre du dock : toutes tes apps, la recherche et une question à Contrôle.'],
        ['hublots', 'Côte à côte', 'Deux à quatre apps dans la même fenêtre, et tes dispositions enregistrées.'],
      ],
    },

    partage: {
      surtitre: 'NOUVEAU · PARTAGE DE CONSTELLATION',
      titre: ['UN PROJET,', 'À DEUX.'],
      texte: 'Une Constellation, c’est un projet et tout ce qui y est relié : le dépôt GitHub, la page Notion, le dossier Drive, les échéances, les devis. Partage-la avec ton binôme : chacun l’a dans sa propre Capsule, et les modifications passent de l’un à l’autre.',
      image: 'Deux Capsule reliées par un lien chiffré, un cadenas au milieu.',
      toi: 'Toi',
      binome: 'Ton binôme',
      partTitre: 'Ce qui est partagé',
      part: [
        ['agenda', 'Les échéances : rendus, rendez-vous, livraisons'],
        ['lien', 'Les liens vers les apps : page Notion, dépôt GitHub, dossier Drive'],
        ['facture', 'Les documents : devis et factures, avec leurs montants'],
        ['personne', 'Les personnes liées au projet : client, prof'],
        ['notes', 'L’activité : notes, commits, changements d’étape'],
      ],
      noteLiens: 'Ton binôme voit le raccourci. Pour ouvrir la page ou le dépôt, il doit y avoir accès lui-même.',
      resteTitre: 'Ce qui reste chez toi',
      reste: ['Tes autres projets', 'Tes objectifs', 'Ton agenda perso', 'Tes connexions aux apps', 'Tes briefings', 'Tout élément que tu gardes privé'],
      etapes: [
        ['Partager', 'Dans la Constellation du projet, clique sur Partager. La fenêtre liste tout ce qui y est relié.'],
        ['Garder privé', 'Clique sur l’œil d’un élément : il apparaît barré et reste chez toi.'],
        ['Envoyer le lien', 'Crée le lien, copie-le, envoie-le par WhatsApp ou par mail. Ton binôme le colle dans Rejoindre un projet partagé.'],
      ],
      garanties: [
        ['cadenas', 'Chiffré de bout en bout', 'Le serveur transporte ton projet chiffré sans pouvoir le lire. Sans le lien, personne ne peut l’ouvrir. Si tu perds le lien, on ne peut pas le retrouver pour toi.'],
        ['personne', 'Pas de compte', 'Ni nom, ni e-mail. C’est le lien qui donne l’accès : traite-le comme un mot de passe.'],
        ['sync', 'Synchro toutes les 30 secondes', 'Dans les deux sens, sans être connectés en même temps. Ce que l’un fait arrive chez l’autre à sa prochaine ouverture.'],
        ['oeil', 'Tu gardes la main', 'Arrête le partage quand tu veux : le serveur efface tout. Sans synchro pendant 12 mois, il efface aussi.'],
      ],
      lien: 'Comment le partage protège tes données',
    },

    installation: {
      surtitre: 'INSTALLATION',
      titre: ['TA SEMAINE', 'EN 10 MINUTES.'],
      texte: 'Tu ne ressaisis rien. Capsule lit ce qui est déjà dans tes apps et le range au bon endroit.',
      etapes: [
        ['Télécharge Capsule', 'Pour Windows ou pour Mac. L’installation se lance toute seule.'],
        ['Coche ton profil', 'Porteur de projet, freelance, salarié, étudiant, ou plusieurs. Capsule ajoute les apps qui vont avec.'],
        ['Connecte tes comptes', 'Ta semaine apparaît dans Aujourd’hui. Tu sais quoi faire.'],
      ],
      signeTitre: 'Premier lancement',
      signeTexte: 'Capsule n’a pas encore de certificat de signature : ton système demande une confirmation la première fois. Le code est public sur GitHub.',
      depot: 'Voir le code',
      windows: 'Windows : clique sur <strong>Informations complémentaires</strong>, puis sur <strong>Exécuter quand même</strong>.',
      mac: 'Mac : fais un <strong>clic droit</strong> sur Capsule dans Applications, puis <strong>Ouvrir</strong>. Sur macOS 15 et après, va dans <strong>Réglages Système</strong>, <strong>Confidentialité et sécurité</strong>, puis <strong>Ouvrir quand même</strong>.',
    },

    local: {
      surtitre: 'LOCAL D’ABORD',
      titre: ['TON TRAVAIL NE PART SUR AUCUN SERVEUR.', 'MÊME PAS LE NÔTRE.'],
      texte: 'Capsule range tout sur ton ordinateur, dans une base chiffrée par ton mot de passe. Contrôle tourne sur ta machine, Budget lit tes relevés sans banque connectée. Seule exception, si tu la choisis : un projet que tu partages, chiffré avant de partir. Et le code est public sur GitHub, chacun peut vérifier ce qu’il fait.',
      image: 'Un ordinateur portable avec un cadenas : les données restent sur la machine.',
      legende: 'Chiffré sur cet ordinateur',
      lien: 'Lire la politique de confidentialité',
    },

    faqTitre: 'QUESTIONS FRÉQUENTES',
    faq: [
      ['Capsule est gratuit ?', 'Oui. Capsule est gratuit pendant toute la bêta, sans carte bancaire. Tu télécharges, tu installes, c’est tout.'],
      ['Ça marche sur Windows et sur Mac ?', 'Oui. Capsule est une app de bureau pour Windows 10 et 11, et pour macOS 11 ou plus récent. Sur Mac, il faut une puce Apple Silicon (M1 et suivantes). Le bouton de téléchargement te propose la bonne version.'],
      ['Où vont mes données ?', 'Elles restent sur ton ordinateur. Capsule les range en local, et son IA tourne aussi en local. Tes projets, tes clients et tes mails ne sont envoyés sur aucun serveur de Capsule. Si tu partages un projet, il est chiffré sur ton ordinateur avant d’être envoyé : le serveur ne peut pas le lire.'],
      ['Je peux travailler à plusieurs sur un projet ?', 'Oui, depuis la version 0.6.0. Dans la Constellation du projet, clique sur Partager, crée le lien et envoie-le. Ton binôme le colle dans Capsule et le projet apparaît chez lui. Il peut aussi ajouter ses propres éléments, qui arrivent chez toi avec son nom.'],
      ['Mon binôme a accès à tout ?', 'Non. Il reçoit ce projet et ce qui y est relié, sauf les éléments que tu gardes privés avec l’œil. Tes autres projets, tes objectifs, ton agenda perso et tes connexions aux apps ne partent jamais. Pour ouvrir une page Notion ou un dépôt GitHub du projet, il doit y avoir accès lui-même.'],
      ['Contrôle a besoin d’internet ou d’un abonnement à une IA ?', 'Non. Contrôle tourne sur ton ordinateur. Si Ollama est installé, il s’en sert pour rédiger. Sinon, le mode simple écrit par règles, sans modèle. Tu peux aussi le couper : les alertes d’Orbite restent actives.'],
      ['Budget se connecte à ma banque ?', 'Non. Tu importes toi-même tes relevés : en PDF pour BNP Paribas et Boursobank, en CSV pour toutes les banques. Capsule les lit sur ton ordinateur et n’envoie rien.'],
      ['Je peux ouvrir mes fichiers Excel ?', 'Oui, dans Grille. Elle importe et exporte en .xlsx et en CSV, menus déroulants compris, et le copier-coller marche avec Excel et Google Sheets.'],
      ['Quelles apps je peux connecter ?', 'Plus de 40 sont prêtes à ajouter : Google Agenda, Outlook, Notion, Drive, Gmail, Moodle, Classroom, Meet, Zoom, Teams, Slack, Abby, Trello, GitHub, Figma, Canva… Toutes s’ouvrent dans Capsule. Quatre sont aussi reliées à tes projets, leurs données remontent dans Capsule : ton agenda (fichier iCal), Notion, GitHub et tes factures (CSV). Et si un outil s’ouvre dans un navigateur, il peut s’ouvrir dans Capsule.'],
      ['Quelle différence avec Notion ou Odoo ?', 'Notion te demande de tout ranger dans Notion. Odoo est pensé pour gérer une entreprise. Capsule part de tes apps actuelles et les réunit pour une seule personne : toi.'],
      ['J’abandonne toujours mes outils d’organisation. Pourquoi celui-là tiendrait ?', 'Parce qu’il ne te demande rien de plus. Tu ne ressaisis rien : Capsule lit ce qui est déjà dans tes apps et te le montre au même endroit. Le jour où tu arrêtes de l’ouvrir, tes apps sont toujours là, intactes.'],
    ],

    final: {
      titre: ['TA SEMAINE TIENT', 'SUR UNE PAGE.'],
      texte: 'Télécharge Capsule, coche ton profil, et regarde ta semaine se ranger.',
    },
  },

  en: {
    titre: 'Capsule: your work apps in one place, your day planned',
    description:
      'Free app for Windows and Mac: your work apps in one window, your tasks placed in your calendar, a briefing every morning. Everything stays on your computer.',
    scene: 'The Capsule logo, a capsule opening, in orbit.',
    surtitre: 'PROJECTS · CLIENTS · JOB · STUDIES',
    h1: ['ALL YOUR WORK.', 'IN ONE PLACE.'],
    intro:
      'You open Capsule and your day is already in order. Your work apps in one window, your tasks placed in the gaps of your calendar, and a briefing every morning from an AI that never leaves your computer.',
    ctaWindows: 'Download for Windows',
    ctaMac: 'Download for Mac',
    metaWindows: 'Windows 10 and 11, 64-bit',
    metaMac: 'macOS 11 and later, Apple Silicon chips (M1 and newer)',
    gratuit: `Free · Version ${v}`,
    finMeta: `Free · Version ${v} · Windows and Mac`,
    aussiMac: 'Also on Mac (Apple Silicon)',
    aussiWindows: 'Also on Windows',
    mobile: 'Capsule installs on a computer. Open this page on your Windows PC or your Mac.',
    linux: 'No Linux version yet. Capsule is available for Windows and Mac.',
    intel: 'Your Mac seems to have an Intel chip. This version only runs on Apple Silicon chips (M1 and newer).',
    lanceWindows: 'Download started. Open Capsule-Windows.exe and follow the steps.',
    lanceMac: 'Download started. Open Capsule-macOS.dmg, then drag Capsule into Applications.',
    lance: 'Download started',
    voirDiff: 'See the difference',

    quoi: {
      surtitre: 'WHAT IT IS',
      titre: 'SO, WHAT IS CAPSULE?',
      texte: 'A desktop app that brings your work apps into one window and links their information together. You keep your tools. Capsule saves you from running between them.',
      schema: 'Your separate apps go into Capsule and come out as one screen: your week.',
      semaine: 'YOUR WEEK',
      lignes: ['Mon · Client call 2pm', 'Tue · Deliverable + meeting the same day', 'Thu · Invoice #12 to chase'],
      objectif: 'Launch goal · 3 of 5',
      etapes: [
        ['You keep your apps', 'Your mail, calendar, docs, client or class tools. You change nothing about what you already use.'],
        ['Capsule opens and links them', 'Each app opens inside Capsule, in the same window. An email, a file and a deadline about the same project end up together.'],
        ['You see what matters', 'One page shows your week, your priorities and what might slip. You know where to start.'],
      ],
    },

    ap: {
      surtitre: 'BEFORE / AFTER',
      titre: ['YOUR WEEK, WITHOUT', 'AND WITH CAPSULE.'],
      interrupteur: 'Show the week with Capsule',
      sans: 'Without',
      avec: 'With Capsule',
      onglets: '+19 tabs',
      recherche: 'Search everywhere',
      bonjour: 'Good morning. Tuesday, three things matter today.',
      puces: ['10:00 · Check-in with your partner', '14:00 · Bakery client call', '18:00 · Funding application due, finish it this morning'],
      postit: 'The client quote, did I send it or not?',
      bulle: 'Where is the client brief?',
      notifs: ['Reminder: invoice #12 still unpaid', '27 unread messages in the project group', 'Bank meeting in 1 hour'],
      legendeSans: 'Without Capsule, the information exists, but it is scattered. You spend your days looking for it.',
      legendeAvec: 'With Capsule, your apps are in one place and their information is linked. You open one page, you know what to do.',
      lignes: [
        ['The project brief is lost between your mail and a group chat.', 'The brief sits in the project space, with its deadline.'],
        ['The day before, you find out your deadline falls on the day of an important meeting.', 'Aujourd’hui shows you the conflict on Monday morning.'],
        ['Before every client call, you dig through three apps.', 'You open the project: the last email, the mockup and the invoice are on the same page.'],
        ['Your to-do list lives in your head.', 'Contrôle gives you a briefing every morning, and a weekly review on Monday.'],
      ],
    },

    pourQui: {
      surtitre: 'WHO IT IS FOR',
      titre: ['AN APP FOR ANYONE', 'CARRYING A PROJECT.'],
      texte: 'A company to launch, clients, a job, studies, or all of it at once. When you sign up, you tick what you do and Capsule installs the apps that go with it.',
      onglets: 'Profiles',
      apps: 'APPS READY FROM THE START',
      semaine: 'Week 48',
    },
    profils: [
      { cle: 'projet', label: 'Project founder',
        titre: 'Your project, your partners and what is left to do, on one page.',
        texte: 'Whether you are launching a company, a non-profit or a side project, Capsule gathers the project’s emails, files, tasks and deadlines. Constellation shows everything linked to it, Objectifs tells you where you stand.',
        apps: [['mail', 'Mail'], ['notes', 'Docs'], ['tableur', 'Spreadsheet'], ['agenda', 'Calendar'], ['chat', 'Messaging']],
        items: [['Mon 10am', 'Check-in with your partner', 0], ['Tue', 'Funding application to complete', 0], ['Thu 5pm', 'Application due and bank meeting the same day', 1], ['Fri', 'Launch goal · 2 of 4 steps', 0]],
        brief: 'Finish the application Wednesday evening. Keep Thursday free to prepare the meeting.' },
      { cle: 'etudiant', label: 'Student',
        titre: 'Your classes, your assignments and your student job in the same week.',
        texte: 'Capsule brings together your class platform, your notes and your work schedule. Aujourd’hui puts assignments next to your work hours and warns you when two things land on the same evening.',
        apps: [['cours', 'Online classes'], ['notes', 'Notes'], ['agenda', 'Calendar'], ['mail', 'Mail'], ['chat', 'Messaging']],
        items: [['Mon 9am', 'Stats assignment posted on the platform', 0], ['Tue 6pm', 'Shift from 6pm to 10pm', 0], ['Tue 11:59pm', 'Stats assignment due, same evening as the shift', 1], ['Fri 10am', 'Economics mock exam', 0]],
        brief: 'Start the stats assignment Monday evening. On Tuesday, you will only have your lunch break.' },
      { cle: 'freelance', label: 'Freelancer',
        titre: 'Each client has its own space, with its emails, files and invoices.',
        texte: 'You open the project and see the last exchange, the current mockup and what is left to invoice. Before a call, everything fits on one page.',
        apps: [['mail', 'Mail'], ['design', 'Design'], ['facture', 'Invoices'], ['visio', 'Video calls'], ['agenda', 'Calendar']],
        items: [['Mon', 'Bakery · mockup v2 sent', 0], ['Wed 2pm', 'Sign-off call with the Bakery', 0], ['Thu', 'Invoice #12 pending for 9 days', 1], ['Fri', 'Quote to send to the new client', 0]],
        brief: 'Chase invoice #12 before Wednesday’s call. The client will be on the line, you might as well bring it up.' },
      { cle: 'salarie', label: 'Employee',
        titre: 'Your meetings, your files and your goals, without juggling the company’s tools.',
        texte: 'Every morning, Contrôle tells you what is ahead and what changed since yesterday. On Monday, the weekly review is ready for your team meeting.',
        apps: [['mail', 'Mail'], ['agenda', 'Calendar'], ['tableur', 'Spreadsheet'], ['chat', 'Messaging'], ['visio', 'Video calls']],
        items: [['Mon 9:30am', 'Weekly team meeting', 0], ['Tue', 'Supplier file to review', 0], ['Wed 11am', 'Two meetings in the same slot', 1], ['Fri', 'Quarter goal · 3 of 5', 0]],
        brief: 'Wednesday 11am, two meetings overlap. Move the one that has no agenda yet.' },
      { cle: 'hybride', label: 'A bit of everything',
        titre: 'Employee by day, your project at night? Capsule mixes profiles.',
        texte: 'You tick several profiles when you sign up and get the apps of each. Your spaces stay separate, your week fits on one page.',
        apps: [['cours', 'Online classes'], ['mail', 'Mail'], ['design', 'Design'], ['facture', 'Invoices'], ['agenda', 'Calendar']],
        items: [['Mon 8am', 'Business law lecture', 0], ['Mon 7pm', 'Client feedback on the logo', 0], ['Wed', 'Exam and client delivery the same day', 1], ['Sat', 'Monthly invoice to send', 0]],
        brief: 'Deliver the client Tuesday evening. Keep Wednesday free for the exam.' },
    ],

    fonctions: {
      surtitre: `IN VERSION ${v}`,
      titre: 'WHAT CAPSULE DOES.',
      liste: [
        ['accueil', 'Home', 'All your apps on one screen. You click, the app opens inside Capsule, instead of yet another tab.'],
        ['orbite', 'Aujourd’hui · your day', 'Contrôle’s briefing, your next actions and your calendar. Everything that has a date, on one page.'],
        ['constel', 'Constellations · your projects', 'Pick a project. Capsule shows the emails, files, tasks and people linked to it. And you can share it.'],
        ['jauge', 'Objectifs', 'Launch your project, sign 3 clients, pass your year. You set the course, Capsule tracks where you stand.'],
        ['controle', 'Contrôle · your assistant', 'An AI that runs on your computer. Morning briefing, Friday review, and an answer to “what should I focus on?”.'],
        ['recherche', 'The Menu', 'The button in the middle of the dock: all your apps, search, and a question for Contrôle.'],
        ['hublots', 'Côte à côte', 'Two to four apps side by side in the same window, with your layouts saved.'],
      ],
    },

    partage: {
      surtitre: 'NEW · CONSTELLATION SHARING',
      titre: ['ONE PROJECT,', 'TWO PEOPLE.'],
      texte: 'A Constellation is a project and everything linked to it: the GitHub repo, the Notion page, the Drive folder, the deadlines, the quotes. Share it with your teammate: each of you has it in your own Capsule, and changes travel from one to the other.',
      image: 'Two Capsule apps joined by an encrypted link, a padlock in the middle.',
      toi: 'You',
      binome: 'Your teammate',
      partTitre: 'What is shared',
      part: [
        ['agenda', 'Deadlines: hand-ins, meetings, deliveries'],
        ['lien', 'Links to apps: Notion page, GitHub repo, Drive folder'],
        ['facture', 'Documents: quotes and invoices, with their amounts'],
        ['personne', 'People linked to the project: client, teacher'],
        ['notes', 'Activity: notes, commits, stage changes'],
      ],
      noteLiens: 'Your teammate sees the shortcut. To open the page or the repo, they need their own access to it.',
      resteTitre: 'What stays with you',
      reste: ['Your other projects', 'Your goals', 'Your personal calendar', 'Your app connections', 'Your briefings', 'Anything you keep private'],
      etapes: [
        ['Share', 'In the project Constellation, click Share. The window lists everything linked to it.'],
        ['Keep private', 'Click the eye on an item: it shows crossed out and stays with you.'],
        ['Send the link', 'Create the link, copy it, send it on WhatsApp or by email. Your teammate pastes it in Join a shared project.'],
      ],
      garanties: [
        ['cadenas', 'End-to-end encrypted', 'The server carries your encrypted project without being able to read it. Without the link, nobody can open it. If you lose the link, we can’t recover it for you.'],
        ['personne', 'No account', 'No name, no email. The link grants access: treat it like a password.'],
        ['sync', 'Sync every 30 seconds', 'Both ways, without being online at the same time. What one does reaches the other next time they open Capsule.'],
        ['oeil', 'You stay in control', 'Stop sharing whenever you want: the server erases everything. After 12 months without sync, it erases it too.'],
      ],
      lien: 'How sharing protects your data',
    },

    installation: {
      surtitre: 'SETUP',
      titre: ['YOUR WEEK', 'IN 10 MINUTES.'],
      texte: 'You retype nothing. Capsule reads what is already in your apps and puts it in the right place.',
      etapes: [
        ['Download Capsule', 'For Windows or Mac. The installer starts on its own.'],
        ['Tick your profile', 'Project founder, freelancer, employee, student, or several. Capsule adds the apps that go with it.'],
        ['Connect your accounts', 'Your week shows up in Aujourd’hui. You know what to do today.'],
      ],
      signeTitre: 'First launch',
      signeTexte: 'Capsule does not have a code signing certificate yet: your system asks you to confirm the first time. The code is public on GitHub.',
      depot: 'See the code',
      windows: 'Windows: click <strong>More info</strong>, then <strong>Run anyway</strong>.',
      mac: 'Mac: <strong>right-click</strong> Capsule in Applications, then <strong>Open</strong>. On macOS 15 and later, go to <strong>System Settings</strong>, <strong>Privacy &amp; Security</strong>, then <strong>Open Anyway</strong>.',
    },

    local: {
      surtitre: 'LOCAL FIRST',
      titre: ['YOUR WORK GOES TO NO SERVER.', 'NOT EVEN OURS.'],
      texte: 'Capsule stores everything on your computer, in a database encrypted with your password. Contrôle runs on your machine, Budget reads your statements with no bank connected. One exception, if you choose it: a project you share, encrypted before it leaves. And the code is public on GitHub, anyone can check what it does.',
      image: 'A laptop with a padlock: the data stays on the machine.',
      legende: 'Encrypted on this computer',
      lien: 'Read the privacy policy',
    },

    faqTitre: 'FREQUENT QUESTIONS',
    faq: [
      ['Is Capsule free?', 'Yes. Capsule is free for the whole beta, no credit card. You download, you install, that is it.'],
      ['Does it work on Windows and Mac?', 'Yes. Capsule is a desktop app for Windows 10 and 11, and for macOS 11 or later. On Mac, you need an Apple Silicon chip (M1 and newer). The download button offers you the right version.'],
      ['Where does my data go?', 'It stays on your computer. Capsule stores it locally, and its AI runs locally too. Your projects, clients and emails are sent to no Capsule server. If you share a project, it is encrypted on your computer before it is sent: the server cannot read it.'],
      ['Can I work on a project with someone?', 'Yes, since version 0.6.0. In the project Constellation, click Share, create the link and send it. Your teammate pastes it in Capsule and the project shows up on their side. They can add their own items too, which reach you with their name.'],
      ['Does my teammate get access to everything?', 'No. They receive this project and what is linked to it, except the items you keep private with the eye. Your other projects, goals, personal calendar and app connections never leave. To open a Notion page or GitHub repo of the project, they need their own access to it.'],
      ['Does Contrôle need internet or an AI subscription?', 'No. Contrôle runs on your computer. If Ollama is installed, it uses it to write. Otherwise, simple mode writes by rules, with no model. You can also turn it off: Orbite alerts stay on.'],
      ['Does Budget connect to my bank?', 'No. You import your statements yourself: PDF for BNP Paribas and Boursobank, CSV for any bank. Capsule reads them on your computer and sends nothing.'],
      ['Can I open my Excel files?', 'Yes, in Grille. It imports and exports .xlsx and CSV, dropdowns included, and copy and paste works with Excel and Google Sheets.'],
      ['Which apps can I connect?', 'Over 40 are ready to add: Google Calendar, Outlook, Notion, Drive, Gmail, Moodle, Classroom, Meet, Zoom, Teams, Slack, Trello, GitHub, Figma, Canva… They all open inside Capsule. Four are also linked to your projects, their data flows into Capsule: your calendar (iCal file), Notion, GitHub and your invoices (CSV). And if a tool opens in a browser, it can open in Capsule.'],
      ['How is it different from Notion or Odoo?', 'Notion asks you to put everything in Notion. Odoo is built to run a company. Capsule starts from your current apps and brings them together for one person: you.'],
      ['I always give up on productivity tools. Why would this one stick?', 'Because it asks nothing more of you. You retype nothing: Capsule reads what is already in your apps and shows it in one place. The day you stop opening it, your apps are still there, untouched.'],
    ],

    final: {
      titre: ['YOUR WEEK FITS', 'ON ONE PAGE.'],
      texte: 'Download Capsule, tick your profile, and watch your week fall into place.',
    },
  },
};
