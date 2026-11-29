# Écrire un connecteur

Un connecteur suit toujours le même contrat (`src/core/connecteurs/types.ts`) : s'authentifier, lister les éléments, les traduire en objets du Noyau, proposer des actions. Ajouter un outil revient à écrire un module, sans toucher au reste de Capsule.

## Le contrat

```ts
export interface Connecteur {
  id: string;                 // 'ical', 'notion'…
  nom: string;
  categorie: Categorie;       // agenda, notes, fichiers, code, facturation…
  description: string;
  apporte: string;            // ce qui arrive dans le Noyau
  champs: Champ[];            // réglages ; type 'secret' => trousseau du système
  lien?: TypeLienPropose;     // ce qu'on peut relier à un projet (page, dépôt…)
  actions?: ActionConnecteur[]; // ex. créer un dépôt
  synchroniser(ctx: ContexteSynchro): Promise<ResultatSynchro>;
}
```

`synchroniser` reçoit l'app, ses réglages, un accès aux secrets, les liens de l'app, les projets et un `fetch` qui passe par le cœur Rust sur le bureau (pas de CORS). Il renvoie des échéances, activités, documents ou mises à jour de liens, chacun avec un `externe_id` stable : le moteur (`src/core/connecteurs/index.ts`) s'occupe de l'insertion, de la mise à jour et du retrait des éléments disparus.

## Règles

- **L'utilisateur choisit ce que Capsule voit** : on lit ce qui est relié (une page, un dépôt, un agenda), jamais tout par défaut.
- **On ne copie pas tout** : un titre, une date, un statut et l'URL. Le reste se va chercher à la demande.
- **Toute activité garde sa source** (`source = app:<id>`), pour que Contrôle et l'utilisateur remontent à l'origine.
- **Un connecteur en panne lève une `ConnecteurError`** avec un message court et clair (« Agenda injoignable. Vérifie l'adresse. ») ; l'app passe en état « en panne » sans bloquer les autres.
- **Jamais de jeton en clair** : un champ `type: 'secret'` est rangé dans le trousseau du système et effacé à la déconnexion ou à la suppression de l'app.
- **Standards ouverts d'abord** (iCal, CSV, WebDAV, OAuth) : un connecteur couvre alors beaucoup d'outils.

## Brancher le module

1. Créer `src/core/connecteurs/monoutil.ts` qui exporte un `Connecteur`.
2. L'ajouter au tableau `CONNECTEURS` dans `src/core/connecteurs/index.ts`.
3. Dans `src/core/catalogue.ts`, renseigner `connecteur: 'monoutil'` sur l'outil concerné.
4. Ajouter des tests de traduction dans `src/core/connecteurs/connecteurs.test.ts`, et un compte de test par connecteur pour repérer vite une API qui change.
