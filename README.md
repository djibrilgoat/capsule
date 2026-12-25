# CAPSULE

Tous tes outils dans un seul espace, reliés entre eux. Une app de bureau pour les étudiants, les freelances et les profils hybrides : les apps s'ouvrent dans Capsule, leurs données rejoignent un **Noyau** commun (projets, personnes, échéances, documents, objectifs), et **Contrôle**, une IA locale, fait le point chaque matin. Rien ne quitte l'ordinateur, sauf un projet que tu choisis de partager, et seulement chiffré.

> Version 0.17.0. Le code est public pour être lu et vérifié, mais Capsule reste un logiciel propriétaire : tous droits réservés (voir la fin de ce fichier).

## Navigation

Le dock n'a que deux entrées et un bouton :

- **Aujourd'hui** (l'ancien Orbite) : le briefing de Contrôle en haut, le plan du jour, l'agenda, les projets en cours.
- **Contrôle**, dans le dock sur tous les écrans (⌘I) : un panneau de conversation avec l'assistant.
- **Menu**, au centre : toutes les apps, la recherche, les outils (Objectifs, Budget, Grille, Côte à côte, Minuteur) et les actions rapides (noter une décision, créer un projet, visite guidée). Raccourci ⌘K.
- **Constellations** : tes projets, avec en haut le filtre qui remplace les Espaces.

Raccourcis : ⌘1 Aujourd'hui, ⌘2 Constellations, ⌘K Menu, ⌘J thème.

## Ce qui est livré

| Bloc du MVP | État dans le code |
|---|---|
| **Comptes** | Profil local sans e-mail ni mot de passe : un prénom, les profils, 15 ans et plus et consentement en une case. Chaque capsule a sa propre clé ; elle s'ouvre seule au lancement, sauf si on la verrouille (mot de passe facultatif + clé de secours, à ajouter, changer ou retirer dans Réglages). Le module `src/core/auth.ts` est la seule porte (`signUp`, `ouvrir`, `definirMotDePasse`, `signOut`). |
| **Accueil** | Grille d'apps façon Odoo, salutation, date, recherche, interrupteur Nuit/Jour, profil. Tuile « Ajouter ». Glisser-déposer pour réordonner, clic droit pour gérer. |
| **Apps** | Ajout par adresse, catalogue par catégorie, ouverture dans Capsule (webview native sur le bureau, iframe en mode navigateur), repli « fenêtre séparée ». Déconnecter, supprimer (archive ou effacement, annulable 10 s, jetons effacés), masquer par Espace, réordonner. Aucun logo tiers : icônes Capsule ou monogrammes. |
| **Espaces** | Un par profil coché, filtre global (Tout, Études, Freelance…) appliqué à Orbite, aux Objectifs, aux projets et au dock. |
| **Noyau** | SQLite chiffrée, 14 tables, UUID, `user_id`, `created_at` / `updated_at` / `deleted_at` partout (suppression douce), JSON en texte, migrations numérotées `001_creation.sql`, `002_objectifs.sql`, `003_controle.sql`, même schéma en SQLite et Postgres. Un lien appartient toujours à un projet ou à une personne (contrainte `CHECK`). |
| **Orbite** | Briefing Contrôle (Jour / Semaine), agenda du jour ou des 7 jours avec « Rejoindre » pour les visios, 1 à 3 objectifs épinglés, alertes « À surveiller », projets en cours. |
| **Constellation** | « Choisir le projet », étapes adaptées au type (Prospect → Payé, Sujet → Note…), compteurs cliquables (réunions, commits, sites, pages, montant), schéma en orbite des éléments reliés, fil d'activité daté, objectif lié, création de projet qui propose de créer et relier une page, un dossier, un dépôt (dépôt privé créé pour de vrai si GitHub est connecté avec un jeton). |
| **Objectifs** | Automatiques (factures payées, devis signés, projets livrés), manuels, par étapes, au minuteur. Projection de la date d'atteinte au rythme actuel. Minuteur de révisions intégré. |
| **Contrôle** | Briefing journalier à la première ouverture, hebdomadaire le lundi, historique trié et filtré, conversation libre dans un panneau ouvert depuis le dock (réponse en direct, contexte : écran ouvert, projets, tâches, agenda, objectifs, alertes). Les points des briefings citent leurs sources et sont vérifiés contre le Noyau. Moteur : Ollama en local, avec le meilleur modèle installé ; sinon un mode simple qui comprend les échanges du quotidien et les questions sur les projets. Il conseille, il n'agit pas. |
| **Connecteurs** | Toutes les apps s'ouvrent dans Capsule ; quatre sont aussi reliées au projet (leurs données remontent dans le Noyau). Contrat commun (`src/core/connecteurs/types.ts`) + 4 connecteurs : **Agenda iCal** (Google Agenda, Outlook, Apple, récurrences), **Notion** (pages reliées, recherche), **GitHub** (commits, création de dépôt), **Factures CSV** (Google Sheets publié, export Abby/Indy/Freebe). Synchro toutes les 15 min et à l'ouverture d'une fiche projet, état « en panne » clair sans rien bloquer. |
| **Recherche (Menu, ⌘K)** | Apps, vues, projets, personnes, documents, échéances, objectifs, éléments reliés, sans accents ni casse. |
| **Confiance** | Base chiffrée (SQLCipher sur le bureau, AES-GCM en mode navigateur), jetons dans le trousseau du système, export complet JSON, suppression du compte, politique de confidentialité, navigation au clavier, libellés pour lecteurs d'écran, contrastes ≥ 4,5:1 dans les deux thèmes. |

Un **exemple** (profil hybride du prototype : Boulangerie Martin, projet tutoré, mémoire, portfolio) se charge et se retire d'un clic, pour découvrir l'app ou faire une démo.

## Démarrer

Prérequis : Node.js 20.19+ (22 ou 24 conseillé).

```bash
npm install
npm run dev        # mode navigateur sur http://localhost:1420
```

Le mode navigateur sert au développement de l'interface : la base est sql.js (SQLite en WebAssembly) chiffrée dans IndexedDB. Beaucoup de sites refusent l'affichage en iframe ; l'app de bureau n'a pas cette limite.

### App de bureau (Tauri 2)

Prérequis supplémentaires : [Rust](https://rustup.rs) stable et les [dépendances Tauri](https://tauri.app/start/prerequisites/) de ta plateforme (sur Windows : Microsoft C++ Build Tools et WebView2 ; Perl est nécessaire à la compilation de SQLCipher/OpenSSL, celui de Strawberry Perl convient).

```bash
npm run tauri dev     # app de bureau avec rechargement à chaud
npm run tauri build   # installateurs dans src-tauri/target/release/bundle
```

La CI GitHub Actions compile l'app pour Windows et macOS à chaque push et publie les installateurs en artefacts du run.

Pour publier une version : aligne `version` dans `src-tauri/tauri.conf.json` et `package.json`, puis pousse un tag `vX.Y.Z`. Le workflow `release.yml` construit l'app et crée la Release avec des noms fixes (`Capsule-Windows.exe`, `Capsule-macOS.dmg` pour Apple Silicon), toujours accessibles via `releases/latest/download/…`.

### Contrôle avec un modèle local (facultatif)

Installe [Ollama](https://ollama.com), puis dans Capsule : Réglages → Contrôle, et télécharge un modèle : « Équilibré » (`gemma3:4b`, 3,3 Go, 8 Go de mémoire) ou « Plus malin » (`qwen2.5:7b`, 4,7 Go, 16 Go de mémoire). Capsule prend le meilleur modèle déjà installé. Sans modèle, Contrôle rédige avec des règles, et les alertes restent toujours actives.

## Tests

```bash
npm test                                         # Vitest : Noyau, alertes, objectifs, Contrôle, connecteurs, chiffrement
npm run typecheck
cargo test --manifest-path src-tauri/Cargo.toml  # cœur Rust : SQLCipher (refus d'une mauvaise clé, fichier illisible en clair)
```

## Architecture

```
Interface (React + TypeScript + Vite)        Fenêtres d'apps (webviews natives)
  Accueil · Orbite · Constellation · Objectifs · Contrôle · Catalogue · Réglages
        │ lit le Noyau, ne parle jamais aux services externes
        ▼
Noyau (src/core)  ◄── Connecteurs (src/core/connecteurs) ◄── services externes
  repo · auth · alertes · objectifs · Contrôle (résumé → modèle → vérification)
        │
Base locale : SQLCipher via le cœur Rust (src-tauri)  |  sql.js + AES-GCM (navigateur)
Trousseau système : jetons d'accès (Keychain, gestionnaire d'identifiants Windows)
```

```
src/
  brand/        logo gélule, icônes Capsule (trait 1,75 px, grille 24)
  core/         Noyau : modèles, accès aux données, auth, alertes, objectifs,
                catalogue, recherche, exemple, export
    connecteurs/  contrat commun + iCal, Notion, GitHub, factures CSV + moteur de synchro
    controle/     résumé du Noyau, rédacteur à règles, client Ollama, vérification des sources
  db/           interface Db, adaptateurs SQLCipher (Tauri) et sql.js, migrations SQL
  platform/     pont bureau / navigateur (commandes Rust, HTTP sans CORS, webviews)
  screens/      écrans
  state/        état du Noyau et de l'interface
  styles/       design system CAPSULE (variables CSS, thèmes Nuit et Jour)
  ui/           composants (modale, toasts, palette ⌘K…)
src-tauri/      cœur Rust : db.rs (SQLCipher), secrets.rs (trousseau), appview.rs (webviews)
brand/          ressources du brand kit utilisées par l'app
docs/           connecteurs, confidentialité
```

Ajouter un outil : voir [docs/CONNECTEURS.md](docs/CONNECTEURS.md).

## Direction artistique

Brand book CAPSULE v1.0 : noir `#0B0D0C`, blanc `#F4F4EF`, vert `#B8FF3C` (85 % noir et blanc, 15 % de vert maximum, le vert est un aplat, texte vert sur fond clair en `#3D7A00`). Anton en capitales pour les titres et gros chiffres, Inter pour le reste. Tout ce qu'on clique est une gélule, les cartes ont des coins de 20 px. Thème Nuit par défaut, écran de connexion toujours sombre ; la gélule respire (4 s) puis s'ouvre (400 ms). Tutoiement, phrases courtes, verbe d'abord, ni emoji ni point d'exclamation.

## Raccourcis

| Raccourci | Action |
|---|---|
| ⌘/Ctrl K | Recherche globale |
| ⌘/Ctrl 1 à 5 | Accueil, Orbite, Constellation, Objectifs, Contrôle |
| ⌘/Ctrl J | Nuit / Jour |
| Échap | Fermer un panneau |

## Ce qui reste à faire

- **Touch ID / Windows Hello** au déverrouillage (le mot de passe fonctionne).
- **llama.cpp embarqué** : Contrôle passe aujourd'hui par Ollama s'il est installé.
- **Sessions séparées par app** dans les webviews : les connexions sont conservées dans Capsule mais partagées entre apps.
- **Connecteurs OAuth** (Google Drive, Google Agenda en direct, Outlook…) : demandent des identifiants d'application enregistrés chez chaque éditeur. Le cadre est prêt ; l'agenda passe par iCal en attendant.
- **Interface en anglais** : les dates et nombres passent par `Intl`, les textes restent à extraire.
- **Mises à jour signées** et comptes en ligne (Supabase) : prévus pour la bêta.

Les points ouverts du cahier des charges (nom de domaine, INPI, choix final du modèle, prix Pro, liste des testeurs) ne relèvent pas du code.

---

Capsule · propriétaire, tous droits réservés. Polices Anton et Inter sous licence SIL OFL.
