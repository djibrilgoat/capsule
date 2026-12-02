-- 007 — Tâches : des cases à cocher dans chaque projet (ou sans projet),
-- et la matière du plan du jour.

CREATE TABLE IF NOT EXISTS taches (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  titre TEXT NOT NULL,
  projet_id TEXT REFERENCES projets(id),   -- vide = tâche sans projet (« Appeler la CAF »)
  fait INTEGER NOT NULL DEFAULT 0,
  fait_le TEXT,                            -- date ISO de la coche
  echeance TEXT,                           -- AAAA-MM-JJ : à finir avant (sinon l'échéance du projet)
  duree INTEGER NOT NULL DEFAULT 60,       -- minutes estimées : 30, 60, 120
  ordre INTEGER NOT NULL DEFAULT 0,
  reporte_au TEXT,                         -- AAAA-MM-JJ : « pas aujourd'hui », pas planifiée avant ce jour
  partage_de TEXT,
  partage_exclu INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_taches_projet ON taches(projet_id);
