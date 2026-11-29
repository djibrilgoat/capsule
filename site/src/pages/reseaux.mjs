import config from '../../config.mjs';
import { article } from '../article.mjs';
import { icones } from '../icones.mjs';

// Un réseau sans adresse dans config.mjs s'affiche « Bientôt », sans lien : aucun lien cassé.
const carte = (nom, url, suivre, bientot) =>
  url
    ? `<li><a class="reseau" href="${url}" rel="noopener me">${icones[nom.toLowerCase()]()}<span><span class="reseau__nom">${nom}</span><span class="reseau__etat">${suivre}</span></span></a></li>`
    : `<li><div class="reseau reseau--bientot">${icones[nom.toLowerCase()]()}<span><span class="reseau__nom">${nom}</span><span class="reseau__etat">${bientot}</span></span></div></li>`;

const liste = (suivre, bientot) => `<ul class="reseaux">
${carte('Instagram', config.reseaux.instagram, suivre, bientot)}
${carte('LinkedIn', config.reseaux.linkedin, suivre, bientot)}
</ul>`;

const avatar = (alt, legende, fichiers) => `<figure class="avatar">
<img src="${fichiers.avatar}" width="160" height="160" alt="${alt}" loading="lazy" decoding="async">
<figcaption>${legende}</figcaption>
</figure>`;

export default {
  cle: 'reseaux',
  fr: {
    titre: 'Réseaux sociaux — Capsule',
    description: 'Suis Capsule sur Instagram et LinkedIn pour voir les nouveautés en premier.',
    corps: (fichiers) =>
      article({
        titre: 'RÉSEAUX',
        chapo: 'Suis Capsule pour voir les nouveautés en premier.',
        avant:
          liste('Suivre Capsule', 'Bientôt') +
          avatar(
            'Avatar Capsule : la gélule blanche et verte sur fond noir.',
            'Tu reconnaîtras nos comptes à cet avatar.',
            fichiers,
          ),
      }),
  },
  en: {
    titre: 'Social media — Capsule',
    description: 'Follow Capsule on Instagram and LinkedIn to see what is new first.',
    corps: (fichiers) =>
      article({
        titre: 'SOCIAL',
        chapo: 'Follow Capsule to see what is new first.',
        avant:
          liste('Follow Capsule', 'Coming soon') +
          avatar(
            'Capsule avatar: the white and green capsule on a black background.',
            'You will recognise our accounts by this avatar.',
            fichiers,
          ),
      }),
  },
};
