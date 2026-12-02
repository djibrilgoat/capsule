-- 009 — Grille : les feuilles de calcul de Capsule. Le contenu tient en JSON (cellules tapées, taille, largeurs).
CREATE TABLE IF NOT EXISTS grilles (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  nom TEXT NOT NULL,
  donnees TEXT NOT NULL DEFAULT '{}',
  ordre INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);
