// Réglages du site vitrine. Tout ce qui change d'une version à l'autre est ici.

export default {
  // Adresse publique du site, sans barre finale. Cloudflare Pages peut la fournir via la variable SITE_URL.
  siteUrl: (process.env.SITE_URL || 'https://capsule-desktop.pages.dev').replace(/\/+$/, ''),

  // Version affichée à côté du bouton. À mettre à jour à chaque Release.
  version: '0.17.0',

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
  majLegal: { fr: '22 décembre 2026', en: 'December 22, 2026' },

  // Équipage fondateur : les cent premiers ont leur nom dans les crédits.
  // Mets à jour « restantes » à la main. 0 : la section affiche « Complet ». actif: false la masque.
  // Masquée pour l'instant : il n'existe pas encore d'endroit où afficher les noms.
  fondateurs: { actif: false, total: 100, restantes: 100 },

  // Phrase de saison, vraie, sans nommer les examens. Vide : la ligne disparaît. À changer en septembre, janvier et mai.
  saison: {
    fr: 'Janvier arrive vite. Installe Capsule avant, écris ta note de sortie, et ton projet t’attendra.',
    en: 'January comes fast. Install Capsule before, write your exit note, and your project will wait for you.',
  },

  // Le guide offert. Les fichiers sont dans static/guide/.
  guide: {
    titre: 'Un projet à 100K',
    pages: 62,
    telephone: '/guide/un-projet-a-100k-telephone.pdf',
    a5: '/guide/un-projet-a-100k-a5.pdf',
    valeur: 1000,
  },
};
