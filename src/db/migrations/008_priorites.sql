-- 008 — Priorité des tâches : 1 basse, 2 moyenne (par défaut), 3 haute.
ALTER TABLE taches ADD COLUMN priorite INTEGER NOT NULL DEFAULT 2;
