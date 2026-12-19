-- 012 — Deux habitudes du guide : « tête pleine, tête vide » pour les tâches, et la note de sortie de la Pause.
-- On ajoute seulement : aucune table ni colonne n'est supprimée.
-- La taille S, M, L d'une tâche se lit dans sa durée (15 min, 1 h, 3 h) : pas de nouvelle colonne.

ALTER TABLE taches ADD COLUMN tete TEXT;           -- 'pleine' (réfléchir, créer, décider) ou 'vide' (envoyer, ranger, publier) ; vide = pas dit
ALTER TABLE projets ADD COLUMN note_sortie TEXT;   -- JSON : où j'en suis, décidé, bloque, première action, prévenu, date
