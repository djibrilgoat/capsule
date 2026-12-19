# Site vitrine Capsule

Le site de téléchargement de Capsule, séparé du code de l'app. Pages statiques en français et en anglais, sans framework, sans cookie ni traceur, sans aucune ressource externe.

## Commandes

Node 18 ou plus, aucune dépendance à installer.

```bash
cd site
node build.mjs              # construit dist/ et vérifie les liens internes
node build.mjs --externes   # vérifie aussi que chaque lien externe répond
node serve.mjs              # aperçu sur http://localhost:8788 (avec les en-têtes de _headers)
```

Le build échoue s'il trouve une clé ou un jeton (API, GitHub, AWS…) ou une adresse e-mail autre que `config.email` dans les fichiers servis, un lien ou une ancre cassés, une image sans texte alternatif, une page sans `<title>`, sans meta description ou sans `<h1>` unique, un bouton vert qui mène ailleurs qu'au téléchargement, un point d'exclamation ou un emoji dans le texte.

## Ce qu'on modifie

Tout ce qui change se trouve dans `config.mjs` :

- `version` : à mettre à jour à chaque Release (affichée sous le bouton) ;
- `reseaux.instagram`, `reseaux.linkedin` : colle l'adresse du compte. Tant qu'elle est vide, la page Réseaux affiche « Bientôt », sans lien ;
- `siteUrl` : l'adresse publique du site (sitemap, canonical, hreflang). La variable d'environnement `SITE_URL` la remplace ;
- `email` : vide par défaut, le contact passe alors par le formulaire (voir plus bas). Pour afficher une adresse, prends-en une **dédiée** (jamais ta boîte perso) et adapte le paragraphe « Quand tu me contactes » de la page Confidentialité ;
- `majLegal` : date des pages légales.

Les liens de téléchargement ne changent jamais : le workflow `.github/workflows/release.yml` publie toujours `Capsule-Windows.exe` et `Capsule-macOS.dmg`.

## Structure

```
site/
  config.mjs          réglages
  build.mjs           générateur et contrôles
  serve.mjs           aperçu local, au plus près de Cloudflare Pages
  src/gabarit.mjs     <head>, en-tête, pied de page, adresses des pages
  src/accueil-donnees.mjs  textes FR/EN de l'accueil, profils, fenêtres de l'avant/après
  src/pages/          contenu FR et EN de chaque page
  assets/             CSS, JS, polices (Inter, Caveat, licence OFL), images WebP
  static/             copié tel quel : _headers, favicon, apple-touch-icon, og.png
```

| Page | Français | Anglais |
|---|---|---|
| Accueil | `/` | `/en/` |
| Confidentialité (RGPD) | `/confidentialite/` | `/en/privacy/` |
| CGU et mentions légales | `/cgu/` | `/en/terms/` |
| Contact | `/contact/` | `/en/contact/` |
| Réseaux | `/reseaux/` | `/en/social/` |
| 404 | `/404.html` | `/en/404.html` |

## Déploiement sur Cloudflare Pages

1. Sur dash.cloudflare.com : **Workers & Pages**, **Create**, onglet **Pages**, **Connect to Git**. Autorise GitHub et choisis le dépôt `djibrilgoat/capsule`.
2. Réglages du projet :
   - **Project name** : `capsule-desktop` (le site sera sur `capsule-desktop.pages.dev`) ;
   - **Production branch** : `main` ;
   - **Framework preset** : `None` ;
   - **Build command** : `node build.mjs` ;
   - **Build output directory** : `dist` ;
   - **Root directory** (dans *Advanced*) : `site`.
3. **Save and Deploy**. Le premier déploiement prend une minute.
4. Dans **Settings**, **Builds**, **Build watch paths** : *Include paths* `site/*`. Les commits sur l'app ne redéploient plus le site.
5. Si tu prends un autre nom de projet ou un domaine à toi : **Settings**, **Variables and Secrets**, ajoute `SITE_URL` (par exemple `https://capsule-app.fr`), puis redéploie.

HTTPS : une adresse `*.pages.dev` est toujours en HTTPS, et `_headers` envoie l'en-tête HSTS. Avec un domaine à toi (**Custom domains**), active aussi **SSL/TLS**, **Edge Certificates**, **Always Use HTTPS**.

Cookies : le site n'en dépose aucun et ne charge aucun traceur, donc pas de bandeau. Si tu ajoutes un jour un outil de mesure d'audience, il faudra revoir la page Confidentialité et, selon l'outil, ajouter un bandeau.

## Partage de Constellations

`functions/api/partage/[[chemin]].js` garde les Constellations partagées entre deux Capsule. L'app chiffre tout avant l'envoi : la base ne contient que des blocs illisibles, un par membre, sans nom ni e-mail. La clé n'est que dans le lien de partage, après le `#`. La page `/rejoindre/` est l'arrivée de ce lien : elle explique comment le coller dans Capsule.

Pour l'activer (une fois) :

1. Sur dash.cloudflare.com : **Storage & Databases**, **D1 SQL Database**, **Create**. Nom : `capsule-partage`, emplacement : Europe de l'Ouest si proposé.
2. Projet `capsule-desktop`, **Settings**, **Bindings**, **Add**, **D1 database** : *Variable name* `PARTAGE`, base `capsule-partage`. Fais-le en *Production*.
3. Redéploie (onglet **Deployments**, *Retry deployment*).

Les tables se créent toutes seules à la première requête. Sans la base, l'app affiche « Le serveur de partage n'est pas encore activé ». Un partage sans synchronisation depuis 12 mois est effacé.

## Formulaire de contact

Le formulaire de `/contact/` poste vers `functions/api/contact.js`, une fonction Cloudflare Pages qui t'envoie chaque message par e-mail via [Resend](https://resend.com). La clé et ton adresse restent côté serveur, jamais dans le site. Anti-spam : champ piège, envoi trop rapide ignoré, formulaires venant d'un autre site refusés.

Pour le brancher (une fois) :

1. Crée un compte gratuit sur resend.com **avec l'adresse qui doit recevoir les messages**, puis crée une clé API (*API Keys*, permission *Sending access*).
2. Dans Cloudflare : projet `capsule-desktop`, **Settings**, **Variables and Secrets**, ajoute deux variables de type **Secret** en *Production* :
   - `RESEND_API_KEY` : la clé Resend ;
   - `CONTACT_TO` : ton adresse (la même que le compte Resend).
3. Redéploie (onglet **Deployments**, *Retry deployment*) ou pousse un commit dans `site/`.

Sans domaine vérifié, Resend envoie depuis `onboarding@resend.dev` et seulement vers l'adresse du compte : c'est exactement ce qu'il faut ici. Pour répondre, clique simplement sur « Répondre » : le mail part vers la personne.

Test en local : `RESEND_API_KEY=... CONTACT_TO=... node serve.mjs`, puis envoie le formulaire sur http://localhost:8788/contact/.
