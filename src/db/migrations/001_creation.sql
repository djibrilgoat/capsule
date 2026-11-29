-- 001 — Création du Noyau.
-- Règles : UUID partout, user_id partout, created_at / updated_at / deleted_at
-- sur chaque objet, types simples (texte, nombres, dates ISO 8601, JSON en texte)
-- pour que le même schéma serve en SQLite (local) et en Postgres (Supabase).

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  prenom TEXT NOT NULL,
  email TEXT NOT NULL,
  profils TEXT NOT NULL DEFAULT '[]',      -- JSON : ["etudiant","freelance",...]
  profil_autre TEXT,                        -- champ « Précise »
  theme TEXT NOT NULL DEFAULT 'nuit',       -- nuit | jour
  langue TEXT NOT NULL DEFAULT 'fr',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS espaces (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  nom TEXT NOT NULL,                        -- Études, Freelance, Job, Perso
  type TEXT NOT NULL,                       -- etudes | freelance | job | perso
  ordre INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS projets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  espace_id TEXT REFERENCES espaces(id),
  nom TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'perso',       -- client | cours | perso
  etapes TEXT NOT NULL DEFAULT '[]',        -- JSON : libellés des étapes
  etape_courante INTEGER NOT NULL DEFAULT 0,
  echeance TEXT,                            -- date ISO
  statut TEXT NOT NULL DEFAULT 'actif',     -- actif | termine | archive
  description TEXT,
  mots_cles TEXT NOT NULL DEFAULT '[]',     -- JSON : pour rattacher les éléments externes
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS personnes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  nom TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'autre',       -- client | prof | camarade | collegue | autre
  contact TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS projet_personnes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  projet_id TEXT NOT NULL REFERENCES projets(id),
  personne_id TEXT NOT NULL REFERENCES personnes(id),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS apps (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  nom TEXT NOT NULL,
  categorie TEXT NOT NULL DEFAULT 'web',
  type TEXT NOT NULL DEFAULT 'simple',      -- simple | connectee | interne
  url TEXT,
  icone TEXT NOT NULL DEFAULT 'web',
  etat TEXT NOT NULL DEFAULT 'active',      -- active | deconnectee | masquee
  espaces TEXT NOT NULL DEFAULT '[]',       -- JSON : Espaces où elle apparaît
  masquee_dans TEXT NOT NULL DEFAULT '[]',  -- JSON : Espaces dont le dock la masque
  ordre INTEGER NOT NULL DEFAULT 0,
  outil TEXT,                               -- identifiant du catalogue (google-agenda, notion…)
  connecteur TEXT,                          -- ical | github | notion | csv-factures
  config TEXT NOT NULL DEFAULT '{}',        -- JSON : réglages non secrets du connecteur
  derniere_synchro TEXT,
  synchro_etat TEXT,                        -- ok | erreur
  synchro_message TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS liens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  app_id TEXT REFERENCES apps(id),
  app_source TEXT NOT NULL,                 -- nom de l'outil d'origine
  externe_id TEXT,
  url TEXT,
  titre TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'page',        -- page | depot | site | dossier | tableur | reunion | fichier | autre
  statut TEXT NOT NULL DEFAULT 'actif',     -- actif | deconnecte | archive
  derniere_synchro TEXT,
  projet_id TEXT REFERENCES projets(id),
  personne_id TEXT REFERENCES personnes(id),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  CHECK (projet_id IS NOT NULL OR personne_id IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS echeances (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  titre TEXT NOT NULL,
  debut TEXT NOT NULL,                      -- date et heure ISO
  fin TEXT,
  journee INTEGER NOT NULL DEFAULT 0,       -- 1 = toute la journée
  type TEXT NOT NULL DEFAULT 'rdv',         -- rendu | partiel | livraison | rdv | reunion | cours | travail | revision | autre
  source TEXT NOT NULL DEFAULT 'manuel',    -- manuel | app:<id> | demo
  externe_id TEXT,
  url TEXT,                                 -- lien de visio éventuel
  lieu TEXT,
  projet_id TEXT REFERENCES projets(id),
  espace_id TEXT REFERENCES espaces(id),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  titre TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'facture',     -- devis | facture | cours | fiche
  numero TEXT,
  montant DOUBLE PRECISION,
  statut TEXT NOT NULL DEFAULT 'brouillon', -- brouillon | envoye | signe | paye | impaye | annule
  date TEXT,                                -- date d'émission
  echeance TEXT,                            -- date de paiement attendue
  url TEXT,
  source TEXT NOT NULL DEFAULT 'manuel',
  externe_id TEXT,
  projet_id TEXT REFERENCES projets(id),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS activites (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  date TEXT NOT NULL,
  type TEXT NOT NULL,                       -- commit | reunion | paiement | document | note | site | etape | autre
  texte TEXT NOT NULL,
  source TEXT NOT NULL,                     -- toujours renseignée : on remonte à l'origine
  externe_id TEXT,
  url TEXT,
  projet_id TEXT REFERENCES projets(id),
  lien_id TEXT REFERENCES liens(id),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

-- Réglages locaux (clé / valeur) : moteur d'IA, données d'exemple…
CREATE TABLE IF NOT EXISTS reglages (
  cle TEXT PRIMARY KEY,
  valeur TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_projets_espace ON projets(espace_id);
CREATE INDEX IF NOT EXISTS idx_echeances_debut ON echeances(debut);
CREATE INDEX IF NOT EXISTS idx_echeances_externe ON echeances(source, externe_id);
CREATE INDEX IF NOT EXISTS idx_liens_projet ON liens(projet_id);
CREATE INDEX IF NOT EXISTS idx_activites_projet ON activites(projet_id, date);
CREATE INDEX IF NOT EXISTS idx_activites_externe ON activites(source, externe_id);
CREATE INDEX IF NOT EXISTS idx_documents_projet ON documents(projet_id);
