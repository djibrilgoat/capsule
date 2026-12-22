import config from '../../config.mjs';
import { article, externe, contact } from '../article.mjs';
import { lien } from '../gabarit.mjs';


const fr = article({
  titre: 'CGU ET MENTIONS LÉGALES',
  chapo: 'Les règles du jeu pour utiliser le site et l’app Capsule, en clair.',
  sections: [
    [
      'Mentions légales',
      `<dl class="fiche">
<dt>Éditeur</dt>
<dd>Le site et l’app Capsule sont édités par un particulier, à titre non professionnel. Conformément à l’article 6, III, 2 de la loi pour la confiance dans l’économie numérique (LCEN), ses éléments d’identification ont été communiqués à l’hébergeur.</dd>
<dt>Contact</dt>
<dd>${contact('fr')}</dd>
<dt>Hébergement du site</dt>
<dd>Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, États-Unis. ${externe('https://www.cloudflare.com/fr-fr/', 'cloudflare.com')}</dd>
<dt>Hébergement des fichiers d’installation</dt>
<dd>GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis. ${externe('https://github.com/', 'github.com')}</dd>
</dl>`,
    ],
    [
      '1. Objet',
      `<p>Ces conditions générales d’utilisation (CGU) encadrent l’utilisation du site et de l’app Capsule. En téléchargeant ou en utilisant Capsule, tu les acceptes.</p>`,
    ],
    [
      '2. Accès',
      `<p>Le site et l’app sont gratuits. Capsule est réservée aux personnes de 15 ans et plus. Il te faut un ordinateur sous Windows 10 ou 11 (64 bits), ou un Mac à puce Apple Silicon sous macOS 11 ou plus récent.</p>`,
    ],
    [
      '3. Version bêta',
      `<p>Capsule est en bêta : elle est fournie en l’état, peut contenir des erreurs et évoluer sans préavis. Pense à exporter régulièrement tes données (Réglages, puis Données).</p>`,
    ],
    [
      '4. Utilisation de l’app',
      `<p>Tu peux installer et utiliser Capsule pour ton usage personnel ou professionnel. Tu t’engages à ne pas l’utiliser de façon illégale et à ne pas porter atteinte aux services que tu y relies.</p>
<p>Le code source est consultable sur ${externe(config.depot, 'GitHub')}. Il est lisible, pour que chacun puisse vérifier ce que fait l’app, mais Capsule reste un logiciel propriétaire : tous droits réservés.</p>`,
    ],
    [
      '5. Tes données et ton mot de passe',
      `<p>Tes données sont stockées sur ton ordinateur, chiffrées. L’éditeur n’y a pas accès. Le mot de passe est facultatif : si tu verrouilles ta capsule, garde ta clé de secours. Sans mot de passe ni clé de secours, tes données ne peuvent pas être récupérées : tu es responsable de ton mot de passe, de ta clé de secours et de tes sauvegardes. Le traitement des données est détaillé dans la <a href="${lien('confidentialite', 'fr')}">politique de confidentialité</a>.</p>`,
    ],
    [
      '6. Services tiers',
      `<p>Les connecteurs et les apps que tu ouvres dans Capsule (agenda, Notion, GitHub…) restent soumis à leurs propres conditions. Capsule n’est affiliée à aucun de ces services.</p>`,
    ],
    [
      '7. Contrôle, l’assistant',
      `<p>Contrôle te donne des conseils à partir de tes données. Il peut se tromper : vérifie avant de décider. Il n’agit jamais à ta place.</p>`,
    ],
    [
      '8. Propriété intellectuelle',
      `<p>Le nom Capsule, le logo, le design et les textes du site sont protégés. Tu ne peux pas les reproduire sans accord écrit de l’éditeur.</p>`,
    ],
    [
      '9. Responsabilité',
      `<p>Capsule est fournie gratuitement et en l’état. Dans les limites permises par la loi, l’éditeur ne peut être tenu responsable des dommages indirects ni des pertes de données liées à son utilisation. Rien dans ces conditions ne limite les droits que la loi te garantit.</p>`,
    ],
    [
      '10. Liens externes',
      `<p>Le site contient des liens vers d’autres sites (GitHub, réseaux sociaux). L’éditeur n’est pas responsable de leur contenu.</p>`,
    ],
    [
      '11. Modifications',
      `<p>Ces conditions peuvent évoluer. La version en ligne est celle qui s’applique. La date de mise à jour figure en bas de page.</p>`,
    ],
    [
      '12. Droit applicable',
      `<p>Ces conditions sont soumises au droit français. En cas de désaccord, contacte-moi d’abord via ${contact('fr')} pour trouver une solution amiable. À défaut, le litige sera porté devant les tribunaux français compétents.</p>`,
    ],
  ],
  maj: `Dernière mise à jour : ${config.majLegal.fr}.`,
});

const en = article({
  titre: 'TERMS AND LEGAL NOTICE',
  chapo: 'The rules for using the Capsule website and app, in plain words. This is a translation: the French version prevails.',
  sections: [
    [
      'Legal notice',
      `<dl class="fiche">
<dt>Publisher</dt>
<dd>The Capsule website and app are published by a private individual, on a non-professional basis. In accordance with Article 6, III, 2 of the French law on confidence in the digital economy (LCEN), their identification details have been provided to the host.</dd>
<dt>Contact</dt>
<dd>${contact('en')}</dd>
<dt>Website hosting</dt>
<dd>Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, United States. ${externe('https://www.cloudflare.com/', 'cloudflare.com')}</dd>
<dt>Installer hosting</dt>
<dd>GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, United States. ${externe('https://github.com/', 'github.com')}</dd>
</dl>`,
    ],
    [
      '1. Purpose',
      `<p>These terms of use govern the use of the Capsule website and app. By downloading or using Capsule, you accept them.</p>`,
    ],
    [
      '2. Access',
      `<p>The website and the app are free. Capsule is for people aged 15 and over. You need a computer running Windows 10 or 11 (64-bit), or a Mac with an Apple Silicon chip running macOS 11 or later.</p>`,
    ],
    [
      '3. Beta version',
      `<p>Capsule is in beta: it is provided as is, may contain errors and may change without notice. Remember to export your data regularly (Settings, then Data).</p>`,
    ],
    [
      '4. Using the app',
      `<p>You may install and use Capsule for personal or professional purposes. You agree not to use it unlawfully and not to harm the services you connect to it.</p>
<p>The source code is available on ${externe(config.depot, 'GitHub')}. It is readable, so anyone can check what the app does, but Capsule remains proprietary software: all rights reserved.</p>`,
    ],
    [
      '5. Your data and your password',
      `<p>Your data is stored on your computer, encrypted. The publisher has no access to it. A password is optional: if you lock your capsule, keep your recovery key. Without your password or recovery key, your data cannot be recovered: you are responsible for your password, your recovery key and your backups. Data processing is detailed in the <a href="${lien('confidentialite', 'en')}">privacy policy</a>.</p>`,
    ],
    [
      '6. Third-party services',
      `<p>The connectors and apps you open in Capsule (calendar, Notion, GitHub…) remain subject to their own terms. Capsule is not affiliated with any of these services.</p>`,
    ],
    [
      '7. Contrôle, the assistant',
      `<p>Contrôle gives you advice based on your data. It can be wrong: check before you decide. It never acts for you.</p>`,
    ],
    [
      '8. Intellectual property',
      `<p>The Capsule name, logo, design and website texts are protected. You may not reproduce them without the publisher’s written consent.</p>`,
    ],
    [
      '9. Liability',
      `<p>Capsule is provided free of charge and as is. To the extent permitted by law, the publisher cannot be held liable for indirect damage or data loss related to its use. Nothing in these terms limits the rights the law guarantees you.</p>`,
    ],
    [
      '10. External links',
      `<p>The website contains links to other sites (GitHub, social networks). The publisher is not responsible for their content.</p>`,
    ],
    [
      '11. Changes',
      `<p>These terms may change. The online version is the one that applies. The update date is shown at the bottom of the page.</p>`,
    ],
    [
      '12. Governing law',
      `<p>These terms are governed by French law. In case of disagreement, first contact me via ${contact('en')} to find an amicable solution. Failing that, the dispute will be brought before the competent French courts.</p>`,
    ],
  ],
  maj: `Last updated: ${config.majLegal.en}.`,
});

export default {
  cle: 'cgu',
  fr: {
    titre: 'CGU et mentions légales — Capsule',
    description:
      'Conditions générales d’utilisation et mentions légales du site et de l’app Capsule : accès, bêta, données, responsabilité, hébergeurs.',
    corps: fr,
  },
  en: {
    titre: 'Terms of use and legal notice — Capsule',
    description:
      'Terms of use and legal notice for the Capsule website and app: access, beta, data, liability, hosting providers.',
    corps: en,
  },
};
