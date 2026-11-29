-- 002 — Objectifs : automatiques, manuels, par étapes ou au minuteur.

CREATE TABLE IF NOT EXISTS objectifs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  espace_id TEXT REFERENCES espaces(id),
  nom TEXT NOT NULL,
  cible DOUBLE PRECISION NOT NULL DEFAULT 1,
  unite TEXT NOT NULL DEFAULT '',            -- €, h, vidéos, UE…
  echeance TEXT,
  mode TEXT NOT NULL DEFAULT 'manuel',       -- auto | manuel | etapes | minuteur
  valeur DOUBLE PRECISION NOT NULL DEFAULT 0,
  regle TEXT NOT NULL DEFAULT '{}',          -- JSON (mode auto) : {"source":"factures_payees","depuis":"…"}
  jalons TEXT NOT NULL DEFAULT '[]',         -- JSON (mode étapes) : [{"id","label","fait"}]
  epingle INTEGER NOT NULL DEFAULT 0,        -- 1 = affiché dans Orbite (3 maximum)
  debut TEXT,                                -- départ du rythme pour la projection
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS objectif_projets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  objectif_id TEXT NOT NULL REFERENCES objectifs(id),
  projet_id TEXT NOT NULL REFERENCES projets(id),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS minuteur_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  objectif_id TEXT REFERENCES objectifs(id),
  projet_id TEXT REFERENCES projets(id),
  debut TEXT NOT NULL,
  fin TEXT NOT NULL,
  minutes DOUBLE PRECISION NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_objectifs_espace ON objectifs(espace_id);
CREATE INDEX IF NOT EXISTS idx_minuteur_objectif ON minuteur_sessions(objectif_id);
