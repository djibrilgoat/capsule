-- 005 — Partage d'une Constellation entre deux Capsule.
-- Le serveur ne reçoit que du chiffré ; la clé reste dans cette base et dans le lien de partage.

CREATE TABLE IF NOT EXISTS partages (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  projet_id TEXT NOT NULL REFERENCES projets(id),
  code TEXT NOT NULL,                        -- identifiant public du partage sur le serveur
  cle TEXT NOT NULL,                         -- clé AES-256 (hex) : ne sort que dans le lien
  role TEXT NOT NULL DEFAULT 'proprietaire', -- proprietaire | invite
  membre TEXT NOT NULL,                      -- mon emplacement sur le serveur
  nom TEXT NOT NULL,                         -- prénom montré aux autres membres
  membres TEXT NOT NULL DEFAULT '[]',        -- JSON : [{"membre","nom","vu"}] des autres membres
  empreinte TEXT,                            -- empreinte du dernier envoi (évite les envois inutiles)
  derniere_synchro TEXT,
  synchro_etat TEXT,                         -- ok | erreur
  synchro_message TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_partages_projet ON partages(projet_id);

-- partage_de : membre d'origine d'un élément reçu (vide = créé sur cet ordinateur).
-- partage_exclu : 1 = élément gardé privé, jamais envoyé.
ALTER TABLE projets ADD COLUMN partage_de TEXT;
ALTER TABLE personnes ADD COLUMN partage_de TEXT;
ALTER TABLE projet_personnes ADD COLUMN partage_de TEXT;
ALTER TABLE projet_personnes ADD COLUMN partage_exclu INTEGER NOT NULL DEFAULT 0;
ALTER TABLE liens ADD COLUMN partage_de TEXT;
ALTER TABLE liens ADD COLUMN partage_exclu INTEGER NOT NULL DEFAULT 0;
ALTER TABLE echeances ADD COLUMN partage_de TEXT;
ALTER TABLE echeances ADD COLUMN partage_exclu INTEGER NOT NULL DEFAULT 0;
ALTER TABLE documents ADD COLUMN partage_de TEXT;
ALTER TABLE documents ADD COLUMN partage_exclu INTEGER NOT NULL DEFAULT 0;
ALTER TABLE activites ADD COLUMN partage_de TEXT;
ALTER TABLE activites ADD COLUMN partage_exclu INTEGER NOT NULL DEFAULT 0;
