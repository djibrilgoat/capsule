/** Grille : les feuilles de calcul dans la base locale. */
import type { DonneesGrille, Grille, Lien } from '../models';
import { insert, list, remove, restore, update } from '../repo';
import { grilleVide } from './fichiers';

export const chargerGrilles = () => list('grilles', '', [], 'ordre ASC, created_at ASC');

export async function creerGrille(nom: string, donnees: DonneesGrille = grilleVide()): Promise<Grille> {
  const n = (await list('grilles')).length;
  return insert('grilles', { nom: nom.trim() || 'Sans titre', donnees, ordre: n });
}

export const enregistrerGrille = (id: string, donnees: DonneesGrille) => update('grilles', id, { donnees });

/* ——— Lien entre une grille et un projet ———
 * Une grille reliée est un lien comme les autres (type « tableur »), avec une adresse interne
 * capsule://grilles/<id> : elle apparaît dans la Constellation et s'ouvre dans Grille. */
const PREFIXE = 'capsule://grilles/';
export const urlGrille = (id: string) => `${PREFIXE}${id}`;
export const grilleDuLien = (url: string | null | undefined): string | null => (url?.startsWith(PREFIXE) ? url.slice(PREFIXE.length) : null);
export const liensDeGrille = (id: string) => list('liens', 'url = ?', [urlGrille(id)]);

export async function relierGrille(g: Pick<Grille, 'id' | 'nom'>, projetId: string): Promise<Lien> {
  const deja = (await liensDeGrille(g.id)).find((l) => l.projet_id === projetId);
  if (deja) return deja;
  return insert('liens', {
    projet_id: projetId,
    app_id: null,
    app_source: 'Grille',
    titre: g.nom,
    url: urlGrille(g.id),
    externe_id: g.id,
    type: 'tableur',
    statut: 'actif',
  });
}
export async function delierGrille(id: string, projetId: string) {
  for (const l of await liensDeGrille(id)) if (l.projet_id === projetId) await remove('liens', l.id);
}

/** Grille demandée par un autre écran (Constellation) : elle s'ouvre à l'arrivée dans Grille. */
let demandee: string | null = null;
export const demanderGrille = (id: string) => {
  demandee = id;
};
export const prendreGrilleDemandee = () => {
  const x = demandee;
  demandee = null;
  return x;
};

export async function renommerGrille(id: string, nom: string) {
  const n = nom.trim() || 'Sans titre';
  await update('grilles', id, { nom: n });
  for (const l of await liensDeGrille(id)) await update('liens', l.id, { titre: n });
}

/** Supprime la grille et ses liens ; renvoie de quoi tout remettre (« Annuler »). */
export async function supprimerGrille(id: string): Promise<() => Promise<void>> {
  const liens = await liensDeGrille(id);
  await remove('grilles', id);
  for (const l of liens) await remove('liens', l.id);
  return async () => {
    await restore('grilles', id);
    for (const l of liens) await restore('liens', l.id);
  };
}
export async function dupliquerGrille(g: Grille): Promise<Grille> {
  return creerGrille(`${g.nom} (copie)`, { ...g.donnees, cellules: { ...g.donnees.cellules } });
}

/** Un nom libre : « Sans titre », « Sans titre 2 »… */
export function nomLibre(base: string, pris: string[]): string {
  if (!pris.includes(base)) return base;
  let i = 2;
  while (pris.includes(`${base} ${i}`)) i++;
  return `${base} ${i}`;
}
