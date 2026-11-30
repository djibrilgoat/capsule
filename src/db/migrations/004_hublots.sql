-- 004 — Hublots : plusieurs apps côte à côte, dispositions enregistrées par nom.

CREATE TABLE IF NOT EXISTS hublots (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  nom TEXT NOT NULL,                         -- « Révisions », « Client Boulangerie »…
  modele TEXT NOT NULL,                      -- 2 | 3-grand | 3-colonnes | 4
  cadres TEXT NOT NULL DEFAULT '[]',         -- JSON : [{"appId","url"} | null]
  tailles TEXT NOT NULL DEFAULT '{}',        -- JSON : {"cols":[…],"rows":[[…]]} en pourcentages
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);
