# CAPSULE V2

**Un cockpit calme, annoté à la main.**

Capsule garde le fil des projets étudiants : l'app de bureau, le site, les guides, les réseaux. La V2 garde tout ce qui fait la marque depuis novembre 2026 (la gélule, le noir, le blanc cassé, le vert phosphore) et y ajoute une deuxième voix : celle de la main. Le cockpit reste précis. Par-dessus, quelqu'un a pris un crayon, surligné une phrase, dessiné un schéma dans la marge.

Ce brand book remplace la V1. Il fixe le logo, les couleurs, les deux polices, les gestes faits main, la mise en page, le ton et les noms.

---

## 1. L'idée

La V1 disait : contenu, précis, calme. C'est toujours vrai pour l'interface. Mais Capsule aide des étudiants à finir des projets qui s'arrêtent sans arrêt, et un outil purement technique ne leur parle pas. Le guide « Finis ton projet avant l'été » a montré l'autre moitié de la marque : un carnet qu'on annote, un ami qui t'explique un truc au tableau.

D'où deux registres, qui ne se mélangent pas au hasard :

| | Le cockpit | La main |
| --- | --- | --- |
| Ce que c'est | L'interface, les données, les boutons | Les explications, les rituels, les moments importants |
| Police | Inter | Caveat, plus le trait et le surligneur |
| Formes | Gélules et cartes nettes | Cadres tracés, hachures, flèches |
| Exemples | Dock, Aujourd'hui, Constellations, champs, jauges | Visite guidée, états vides, Rentrée, Décollage, guides, site |

Quatre mots pour trancher en cas de doute : **précis, calme, humain, utile.** Si un dessin n'aide pas à comprendre, on l'enlève.

## 2. Ce qui change depuis la V1

| V1 | V2 |
| --- | --- |
| Anton pour les titres et le wordmark | Inter Black partout : titres en capitales pour les grands moments, en phrase normale ailleurs |
| Une seule police de texte | Inter pour lire, Caveat pour annoter |
| Le vert en aplat seulement | Le vert devient aussi un surligneur et une hachure de dessin |
| Pas d'illustration | Des schémas faits main, un par idée |
| Cartes aux bords nets | Cartes nettes dans l'app, cadres tracés dans les explications |
| Écrans signature : connexion seulement | Pages d'ouverture sombres avec grand numéro vert |
| Orbite, Hublots, Espaces | Le lexique de la partie 11 : Aujourd'hui, Constellations, Sas… |

La palette, la gélule, les rayons, les espacements, la règle des 85/15 et le ton ne changent pas.

## 3. Le logo

### Le symbole

Inchangé. Une gélule inclinée à −45°, coupée en deux, moitié verte en haut à droite, l'autre moitié en noir (ou en blanc sur fond sombre). Proportion 5:2, espace central de 1/30 de la longueur. Fichiers dans Assets › Logos : `capsule-mark.svg` (fond clair), `capsule-mark-inverse.svg` (fond sombre), `capsule-mark-noir.svg` et `capsule-mark-blanc.svg` (une couleur).

### Le wordmark

**CAPSULE en Inter Black**, capitales, approche +0,04em. Il remplace le wordmark Anton. Il est vectorisé dans les fichiers, aucune police n'est nécessaire.

- `capsule_lockup-h_v2-noir.svg` et `-blanc.svg` : lockup horizontal, symbole à gauche, à une distance égale à la moitié de sa hauteur. Le symbole fait 1,3 fois la hauteur des capitales.
- `capsule_lockup-v_v2-noir.svg` : lockup vertical, symbole au-dessus.
- `capsule_wordmark_v2-noir.svg` et `-blanc.svg` : le mot seul.

Dans l'app, l'en-tête du dock montre le symbole seul. Le wordmark sert pour le site, les documents, les couvertures et l'écran de connexion.

### À ne pas faire

- Mettre le vert des deux côtés, redresser la gélule, supprimer l'espace central.
- Écrire le wordmark à la main en Caveat. Le logo ne se dessine pas, il se pose.
- Entourer le logo d'un cadre tracé ou le surligner.
- Ajouter un dégradé, un reflet ou une ombre.

## 4. Les couleurs

Toujours trois couleurs : **noir** `#0B0D0C`, **blanc** `#F4F4EF`, **vert** `#B8FF3C`. Une couleur fonctionnelle, **alerte**, réservée aux erreurs.

### La règle 85/15

Un écran ou une page, c'est 85 % de noir et de blanc et 15 % de vert au plus. En V2, le surligneur et les hachures vertes comptent dans ces 15 %. Si une page a déjà un bouton vert et une jauge, elle n'a pas besoin de surligneur.

### Les nouveaux tokens

- `surligneur` : le feutre fluo, avec `on-vert` dessus.
- `hachure` : le gris des zones secondaires dans les dessins (pauses, cours, éléments non actifs).
- `crayon` : la couleur de l'écriture manuscrite. Vert foncé `#3D7A00` sur fond clair, vert vif sur fond sombre.
- `ink-soft` : un texte plus doux que `ink`, pour les sous-titres de pages d'ouverture.

### Les règles d'usage

- Le vert vif ne s'écrit jamais en texte sur fond clair : `vert-texte` ou `crayon`.
- Un seul bouton vert par écran.
- Les moments signature (couverture, page d'ouverture, connexion, Rentrée) se jouent sur `stage`, toujours sombre.
- `alerte` n'entre jamais dans un dessin. Un schéma ne montre pas d'erreur en rouge : il montre une zone en `hachure`.

## 5. La typographie

Deux familles gratuites (licence SIL OFL), toutes deux hébergées dans l'app, jamais chargées depuis Google : Capsule fonctionne hors ligne.

**Inter** pour tout ce qu'on lit. **Caveat** pour tout ce qu'on annote.

| Style | Police | Taille | Usage |
| --- | --- | --- | --- |
| `display-xl` | Inter 900, CAPITALES, −0,04em | 120 px | Couvertures, numéros de partie, connexion |
| `display` | Inter 900, CAPITALES, −0,03em | 64 px | Titres de page d'ouverture |
| `headline` | Inter 900, −0,02em | 32 px | Titres de section |
| `statement` | Inter 900 | 24 px | La phrase à retenir |
| `title` | Inter 800 | 22 px | Titres d'écran, de carte, d'encadré |
| `lead` | Inter 500 | 18 px | Chapeau |
| `body` | Inter 400 | 15 px | Texte courant |
| `small` | Inter 400 | 13 px | Aide, légendes |
| `label` | Inter 700, CAPITALES, +0,16em | 11 px | `PARTIE 1 · HABITUDE 06` |
| `data` | Inter 500, chiffres tabulaires | 14 px | `20:43 · 3 h · S12` |
| `hand-lg` | Caveat 600 | 28 px | Annotation principale |
| `hand` | Caveat 600 | 20 px | Notes en marge, légendes de dessin |

### Les capitales

Les capitales sont réservées aux grands moments : couverture, page d'ouverture, écran de connexion, numéro de partie, et aux petites étiquettes `label`. Les titres de l'interface et des sections restent en phrase normale, en Inter Black serré. Un écran n'a jamais deux titres en capitales.

### L'écriture manuscrite

Caveat n'est pas une police de texte. C'est quelqu'un qui écrit dans la marge.

- Une ou deux annotations par écran ou par page, pas plus.
- Toujours en `crayon`, penchée de −1,5° à −4° (`penche-note`).
- 16 px minimum. Une phrase courte, sans point final si elle est seule.
- Jamais sur un bouton, un champ, une donnée, un message d'erreur ou un menu.
- Elle commente, elle ne remplace pas l'information : tout ce qui est dit à la main doit pouvoir être compris sans elle.

## 6. Les gestes faits main

Ce sont les quatre gestes de la V2. Ils viennent du papier, et ils servent à expliquer.

### Le surligneur

Un trait de feutre `surligneur` derrière une phrase, aux bords légèrement irréguliers (`.cp-hl`). Il marque la phrase qu'il faut retenir.

- Une phrase par section au plus, jamais un paragraphe entier.
- Texte en `on-vert` dessus.
- Variante soulignée (`.cp-ul`) : un trait épais sous quelques mots, pour une expression à repérer.

### Le cadre tracé

Un rectangle dessiné à la main autour d'un bloc.

- **Trait plein noir** (`.cp-frame`) : un concept, une habitude, une carte « à savoir ». Fond `surface-raised`.
- **Pointillés en `crayon`** (`.cp-frame-dash`) : ce que la personne remplit elle-même (exercice, fiche, note de sortie).
- Les cadres tracés restent dans les explications. Les cartes de données de l'app gardent leurs bords nets et leur `radius-lg`.

### Le dessin

Un schéma au trait, avec rough.js : noir pour le trait, hachures `surligneur` pour ce qui compte, hachures `hachure` pour le reste, légendes en Caveat.

- Un dessin par idée. Il montre une logique (avant/après, une route, une comparaison de tailles), pas une ambiance.
- Pas de personnages, pas de visages, pas de mascotte. Des objets simples : une porte, un chronomètre, une gélule, un panneau, une batterie, des cases.
- Réglages communs : épaisseur `trait-epaisseur`, rugosité `trait-rugosite`, courbure `trait-courbure`, écart de hachure `hachure-ecart`. Toujours la même graine (seed) pour qu'un dessin ne bouge pas entre deux affichages.
- Les dessins actuels sont dans Assets › Illustrations. Ils sont faits pour un fond clair.

### La flèche et la note

Une flèche tracée qui part d'une note en Caveat et pointe vers ce qu'elle commente. Une seule par dessin.

## 7. La mise en page

### La page d'ouverture

Le moment fort d'un document ou d'un rituel, sur `stage` :

- un grand numéro en `display-xl` vert (`00`, `01`…) ;
- le titre en `display`, capitales, blanc ;
- un sous-titre en `lead`, `ink-soft` ;
- en bas, une étiquette en gélule bordée de vert (`voyant : cap`) et une note manuscrite en vert.

Dans l'app : l'écran de Rentrée, le Décollage du lundi, la première étape de la visite guidée.

### La carte habitude

Un cadre tracé plein, une étiquette en gélule noire au texte vert (`HABITUDE 06`), un titre en `title`, puis deux blocs aux libellés `label` : **La logique** et **Au quotidien**. C'est la forme de toute règle que Capsule propose.

### L'encadré à remplir

Un cadre en pointillés `crayon`, un titre en Caveat (« Écris-la »), des lignes à remplir. Dans l'app, il devient un formulaire court qui garde la même allure.

### La bulle

Un message prêt à envoyer, dans une bulle `radius-lg` (coin bas gauche à 4 px). Noire avec les champs à remplir en vert, ou claire avec les champs en `vert-texte`.

### Les listes

Les étapes numérotées ont une pastille ronde noire au chiffre vert. Les listes à puces ont une petite gélule verte à la place du point.

## 8. La forme

La gélule reste la forme signature. **On clique sur des gélules, on lit dans des cartes, on apprend dans des cadres tracés.** Boutons, champs, badges, étiquettes et jauges en `radius-pill`. Cartes et panneaux en `radius-lg`. Espacements sur une base de 4 px.

## 9. Les icônes

Inchangées : monochromes, trait de 1,75 px, coins arrondis, grille de 24 px, en `ink-muted`, en `on-vert` sur la pastille verte de l'élément actif. Les icônes ne passent jamais en style fait main : elles appartiennent au cockpit.

## 10. Le ton

Capsule parle comme un ami qui s'y connaît : en tutoyant, peu, clairement.

- Phrases courtes. Pas de point d'exclamation, pas d'emoji.
- Verbe d'abord sur les boutons : « Reprendre ici », « Décoller », « Choisir un dossier ».
- Les chiffres parlent seuls : « 23 jours sans activité », pas « Ça fait longtemps ».
- Un concept a un nom et une logique : « La porte entrouverte : on reprend en deux minutes ce qu'on a déjà commencé. »
- On ne culpabilise jamais. Pas de série de jours consécutifs, pas de « tu es en retard ». Un projet en pause « dort », il n'est pas abandonné.

| Oui | Non |
| --- | --- |
| Bon retour. Voilà ce qui a bougé. | Bienvenue sur votre tableau de bord ! 🚀 |
| Une semaine chargée, c'est une heure. Jamais zéro. | N'oubliez pas de rester productif ! |
| Ce projet dort depuis 23 jours. Réveil prévu le 12 janv. | Projet inactif. |

## 11. Les noms

Un nom de l'univers spatial tient en un seul mot et s'affiche toujours avec son sens à côté : « Rentrée · ce qui a changé ». Le reste reste en français courant (tâche, journal, point d'étape).

| Nom | Ce que c'est |
| --- | --- |
| Aujourd'hui | L'écran d'accueil |
| Constellations | Les projets |
| Sas | Le bouton au centre du dock qui ouvre toutes les apps, les outils et les actions |
| Équipage | Les membres d'un projet |
| Décollage | Le rendez-vous de trois minutes du lundi |
| Rentrée | L'écran qui montre ce qui a changé au retour |
| Trajectoire | La vue planning d'un projet |
| Hibernation | La pause d'un projet, avec une date de réveil |
| Débriefing | Le bilan de fin de semestre |
| Contrôle | L'assistant |

## 12. Le mouvement

- La respiration du halo `glow` sur l'écran de connexion (4 s), l'ouverture de la gélule (400 ms) : inchangées.
- Nouveau : un dessin peut se tracer à son arrivée (le trait se dessine en 600 ms) et un surligneur peut se poser de gauche à droite (300 ms). Une fois par écran, jamais en boucle.
- Avec « réduire les animations », tout apparaît directement à sa place.

## 13. Où appliquer la V2

| Support | Le cockpit | La main |
| --- | --- | --- |
| App : Aujourd'hui, Constellations, Sas, réglages | Partout | Une note au plus, dans les états vides |
| App : visite guidée, Rentrée, Décollage, Hibernation | Les données et les boutons | Page d'ouverture, dessin, surligneur, note |
| Site | Navigation, captures | Titres, sections, illustrations |
| Guides et PDF | Tableaux, chiffres | Pages d'ouverture, cartes habitude, encadrés à remplir, dessins |
| Réseaux sociaux | Le logo | Une phrase, un surligneur, un dessin |
