/** Grille : les feuilles de calcul dans la base locale. */
import type { DonneesGrille, Grille } from '../models';
import { insert, list, remove, update } from '../repo';
import { grilleVide } from './fichiers';

export const chargerGrilles = () => list('grilles', '', [], 'ordre ASC, created_at ASC');

export async function creerGrille(nom: string, donnees: DonneesGrille = grilleVide()): Promise<Grille> {
  const n = (await list('grilles')).length;
  return insert('grilles', { nom: nom.trim() || 'Sans titre', donnees, ordre: n });
}

export const enregistrerGrille = (id: string, donnees: DonneesGrille) => update('grilles', id, { donnees });
export const renommerGrille = (id: string, nom: string) => update('grilles', id, { nom: nom.trim() || 'Sans titre' });
export const supprimerGrille = (id: string) => remove('grilles', id);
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
