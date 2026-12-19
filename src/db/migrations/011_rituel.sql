-- 011 — Le rituel (cycle 3) : Pause, point d'étape et budget de projet saisi à la main.
-- On ajoute seulement : aucune table ni colonne n'est supprimée.

-- Pause : le projet se met en pause jusqu'à une date (AAAA-MM-JJ). La Reprise s'affiche ce jour-là.
ALTER TABLE projets ADD COLUMN pause TEXT;          -- date de réveil ; vide = pas en pause
ALTER TABLE projets ADD COLUMN pause_debut TEXT;    -- début de la pause, pour la Frise
-- Point d'étape : date du dernier point préparé pour le tuteur ou le jury.
ALTER TABLE projets ADD COLUMN dernier_point TEXT;

-- Budget de projet : des lignes de dépenses et de recettes, saisies à la main. Montants en centimes, signés.
CREATE TABLE IF NOT EXISTS budget_lignes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  projet_id TEXT NOT NULL REFERENCES projets(id),
  date TEXT NOT NULL,                      -- AAAA-MM-JJ
  libelle TEXT NOT NULL,
  centimes INTEGER NOT NULL,               -- négatif = dépense, positif = recette
  partage_de TEXT,
  partage_exclu INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_budget_lignes_projet ON budget_lignes(projet_id);
