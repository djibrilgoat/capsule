-- 003 — Contrôle : historique des briefings et secrets du mode navigateur.

CREATE TABLE IF NOT EXISTS briefings (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  date TEXT NOT NULL,                        -- jour (AAAA-MM-JJ) ou lundi de la semaine
  type TEXT NOT NULL,                        -- jour | semaine
  resume TEXT NOT NULL,
  points TEXT NOT NULL DEFAULT '[]',         -- JSON : [{"texte","refs":[{"type","id","label","source"}]}]
  sources TEXT NOT NULL DEFAULT '[]',        -- JSON : libellés des sources citées
  moteur TEXT NOT NULL DEFAULT 'regles',     -- regles | ollama:<modèle>
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_briefings_date ON briefings(type, date);

-- Mode navigateur uniquement : il n'y a pas de trousseau système, les jetons
-- restent dans la base chiffrée. L'app de bureau utilise le trousseau (Keychain,
-- gestionnaire d'identifiants Windows) et n'écrit rien ici.
CREATE TABLE IF NOT EXISTS secrets_locaux (
  cle TEXT PRIMARY KEY,
  valeur TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
