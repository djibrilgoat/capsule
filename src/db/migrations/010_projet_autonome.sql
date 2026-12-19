-- 010 — Le projet autonome (cycle 2) : tout se rattache au projet.
-- On ajoute seulement : aucune table ni colonne n'est supprimée.

-- Fiche projet en quatre questions, et l'enveloppe du budget du projet.
ALTER TABLE projets ADD COLUMN probleme TEXT;
ALTER TABLE projets ADD COLUMN pour_qui TEXT;
ALTER TABLE projets ADD COLUMN resultat_vise TEXT;
ALTER TABLE projets ADD COLUMN prochaine_etape TEXT;
ALTER TABLE projets ADD COLUMN budget_prevu INTEGER;                 -- centimes ; vide = pas d'enveloppe
ALTER TABLE projets ADD COLUMN passages TEXT NOT NULL DEFAULT '{}';  -- JSON : { "indice d'étape": "question de passage" }

-- Tâches complètes : statut, responsable (une personne de l'Équipage ; vide = moi), début, description, cases.
ALTER TABLE taches ADD COLUMN statut TEXT NOT NULL DEFAULT 'a_faire';  -- a_faire | en_cours | bloquee | faite
ALTER TABLE taches ADD COLUMN responsable_id TEXT REFERENCES personnes(id);
ALTER TABLE taches ADD COLUMN debut TEXT;                               -- AAAA-MM-JJ
ALTER TABLE taches ADD COLUMN description TEXT;
ALTER TABLE taches ADD COLUMN cases TEXT NOT NULL DEFAULT '[]';         -- JSON : [{ "texte", "fait" }], un seul niveau
ALTER TABLE taches ADD COLUMN position DOUBLE PRECISION NOT NULL DEFAULT 0; -- rang fractionnaire dans sa colonne du Tableau
UPDATE taches SET statut = 'faite' WHERE fait = 1;
UPDATE taches SET position = ordre;

-- Les Objectifs rejoignent le projet : un objectif peut porter le « résultat visé » d'un projet.
ALTER TABLE objectifs ADD COLUMN projet_id TEXT REFERENCES projets(id);
UPDATE objectifs SET projet_id = (
  SELECT op.projet_id FROM objectif_projets op
  WHERE op.objectif_id = objectifs.id AND op.deleted_at IS NULL
  ORDER BY op.created_at LIMIT 1
) WHERE projet_id IS NULL;

-- Le budget se rattache au projet : une dépense ou une rentrée peut appartenir à un projet.
ALTER TABLE budget_operations ADD COLUMN projet_id TEXT REFERENCES projets(id);
ALTER TABLE budget_recurrences ADD COLUMN projet_id TEXT REFERENCES projets(id);
CREATE INDEX IF NOT EXISTS idx_budget_ops_projet ON budget_operations(projet_id);

-- Une grille peut appartenir à un projet (en plus du lien qui existe déjà).
ALTER TABLE grilles ADD COLUMN projet_id TEXT REFERENCES projets(id);

-- Notes du projet, en Markdown : une ou quelques pages.
CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  projet_id TEXT NOT NULL REFERENCES projets(id),
  titre TEXT NOT NULL,
  contenu TEXT NOT NULL DEFAULT '',
  ordre INTEGER NOT NULL DEFAULT 0,
  partage_de TEXT,
  partage_exclu INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_notes_projet ON notes(projet_id);

-- Journal : deux sortes d'entrées seulement, Décision et Appris, en une ligne.
CREATE TABLE IF NOT EXISTS journal (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  projet_id TEXT NOT NULL REFERENCES projets(id),
  type TEXT NOT NULL,                      -- decision | appris
  texte TEXT NOT NULL,
  raison TEXT,
  date TEXT NOT NULL,                      -- date ISO
  partage_de TEXT,
  partage_exclu INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_journal_projet ON journal(projet_id, date);

-- Fichiers joints à un projet ou à une tâche : copiés dans la base chiffrée s'ils sont petits,
-- sinon simplement référencés (chemin sur l'ordinateur ou adresse web).
CREATE TABLE IF NOT EXISTS fichiers (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  projet_id TEXT NOT NULL REFERENCES projets(id),
  tache_id TEXT REFERENCES taches(id),
  nom TEXT NOT NULL,
  type_mime TEXT,
  taille INTEGER NOT NULL DEFAULT 0,       -- octets
  contenu TEXT,                            -- base64 quand le fichier est copié
  reference TEXT,                          -- chemin ou adresse quand il n'est que référencé
  partage_de TEXT,
  partage_exclu INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_fichiers_projet ON fichiers(projet_id);
