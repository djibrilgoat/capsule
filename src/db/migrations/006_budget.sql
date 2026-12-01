-- 006 — Budget : comptes, opérations, soldes pointés, rentrées et charges qui reviennent.
-- Montants en centimes (entiers) : pas d'erreur d'arrondi. Dates d'opération en AAAA-MM-JJ.
-- Rien ne quitte l'ordinateur : les relevés sont lus dans l'app, seules les lignes utiles sont gardées.

CREATE TABLE IF NOT EXISTS budget_comptes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  nom TEXT NOT NULL,                         -- « BNP », « Bourso »
  banque TEXT NOT NULL DEFAULT 'autre',      -- bnp | bourso | autre
  numero TEXT,                               -- 4 derniers chiffres, pour reconnaître les relevés
  decouvert INTEGER NOT NULL DEFAULT 0,      -- découvert autorisé, en centimes (positif)
  quotidien INTEGER NOT NULL DEFAULT 0,      -- 1 = compte de la carte du quotidien (tickets)
  ordre INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS budget_operations (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  compte_id TEXT NOT NULL REFERENCES budget_comptes(id),
  date TEXT NOT NULL,                        -- AAAA-MM-JJ
  centimes INTEGER NOT NULL,                 -- négatif = dépense
  libelle TEXT NOT NULL,                     -- libellé nettoyé
  marchand TEXT NOT NULL,                    -- clé de regroupement (« CARREFOUR »)
  categorie TEXT NOT NULL DEFAULT 'autre',
  categorie_fixee INTEGER NOT NULL DEFAULT 0, -- 1 = choisie à la main
  source TEXT NOT NULL,                      -- releve | ticket | ecart
  externe_id TEXT,                           -- empreinte anti-doublon des relevés
  interne INTEGER NOT NULL DEFAULT 0,        -- 1 = virement entre mes comptes (ni gagné ni dépensé)
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_budget_ops_compte ON budget_operations(compte_id, date);
CREATE INDEX IF NOT EXISTS idx_budget_ops_externe ON budget_operations(compte_id, externe_id);

CREATE TABLE IF NOT EXISTS budget_soldes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  compte_id TEXT NOT NULL REFERENCES budget_comptes(id),
  date TEXT NOT NULL,                        -- AAAA-MM-JJ : solde en fin de journée (relevé) ou au moment du pointage
  centimes INTEGER NOT NULL,
  source TEXT NOT NULL,                      -- releve | pointage
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_budget_soldes_compte ON budget_soldes(compte_id, date);

CREATE TABLE IF NOT EXISTS budget_recurrences (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  nom TEXT NOT NULL,                         -- « Paie », « Loyer », « Free »
  centimes INTEGER NOT NULL,                 -- positif = rentrée, négatif = charge
  jour INTEGER NOT NULL,                     -- jour du mois (1-31)
  categorie TEXT NOT NULL,
  compte_id TEXT REFERENCES budget_comptes(id),
  marchand TEXT,                             -- pour reconnaître qu'elle est déjà passée
  paie INTEGER NOT NULL DEFAULT 0,           -- 1 = la rentrée qui ouvre un nouveau mois
  actif INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);
