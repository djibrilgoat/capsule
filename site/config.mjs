// Réglages du site vitrine. Tout ce qui change d'une version à l'autre est ici.

export default {
  // Adresse publique du site, sans barre finale. Cloudflare Pages peut la fournir via la variable SITE_URL.
  siteUrl: (process.env.SITE_URL || 'https://capsule-desktop.pages.dev').replace(/\/+$/, ''),

  // Version affichée à côté du bouton. À mettre à jour à chaque Release.
  version: '0.11.0',

  // Liens stables : le workflow release.yml publie toujours ces deux noms de fichiers.
  telechargements: {
    windows: 'https://github.com/djibrilgoat/capsule/releases/latest/download/Capsule-Windows.exe',
    mac: 'https://github.com/djibrilgoat/capsule/releases/latest/download/Capsule-macOS.dmg',
  },

  depot: 'https://github.com/djibrilgoat/capsule',
  tickets: 'https://github.com/djibrilgoat/capsule/issues', // plus affiché sur le site (remplacé par le formulaire)

  // Adresse de contact publique. Vide : le site renvoie vers les tickets GitHub et n'affiche aucune adresse.
  // Pour en ajouter une, prends une adresse dédiée (jamais ta boîte perso) : elle sera visible par tous.
  email: '',

  // Nom affiché dans « Conçu par ». Éditeur particulier : l'identité complète reste chez l'hébergeur (LCEN, art. 6).
  auteur: 'Djibril',

  // Laisse vide tant que le compte n'existe pas : la page Réseaux affiche alors « Bientôt », sans lien cassé.
  reseaux: {
    instagram: '',
    linkedin: '',
  },

  // Date affichée en bas des pages légales.
  majLegal: { fr: '30 novembre 2026', en: 'November 30, 2026' },
};
