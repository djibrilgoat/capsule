/** Tâches : ajouter, cocher, régler la durée et la date, reporter. */
import type { Tache } from './models';
import { getReglage, insert, list, remove, setReglage, update } from './repo';
import { jourLocal, PLAN_DEFAUT, type ReglagesPlan } from './plan';
import { nowIso } from '../lib/uuid';

export const DUREES = [30, 60, 120] as const;
export const libelleDuree = (m: number) => (m < 60 ? `${m} min` : `${m / 60} h`);

export async function ajouterTache(titre: string, projetId: string | null, p: Partial<Pick<Tache, 'echeance' | 'duree'>> = {}): Promise<Tache | null> {
  const t = titre.trim();
  if (!t) return null;
  const n = (await list('taches', projetId ? 'projet_id = ?' : 'projet_id IS NULL', projetId ? [projetId] : [])).length;
  return insert('taches', { titre: t, projet_id: projetId, fait: 0, fait_le: null, echeance: p.echeance ?? null, duree: p.duree ?? 60, ordre: n, reporte_au: null });
}

export async function cocher(t: Tache, fait = !t.fait): Promise<void> {
  await update('taches', t.id, { fait: fait ? 1 : 0, fait_le: fait ? nowIso() : null });
}

/** 30 min → 1 h → 2 h → 30 min. */
export async function changerDuree(t: Tache): Promise<void> {
  const i = DUREES.indexOf(t.duree as (typeof DUREES)[number]);
  await update('taches', t.id, { duree: DUREES[(i + 1) % DUREES.length] });
}

export async function changerEcheance(t: Tache, jour: string | null): Promise<void> {
  await update('taches', t.id, { echeance: jour || null });
}

export async function renommer(t: Tache, titre: string): Promise<void> {
  if (titre.trim() && titre.trim() !== t.titre) await update('taches', t.id, { titre: titre.trim() });
}

/** « Pas aujourd'hui » : la tâche attend demain. */
export async function reporter(t: Tache, maintenant = new Date()): Promise<void> {
  const d = new Date(maintenant);
  d.setDate(d.getDate() + 1);
  await update('taches', t.id, { reporte_au: jourLocal(d) });
}

export const supprimerTache = (t: Tache) => remove('taches', t.id);

export const lireReglagesPlan = async (): Promise<ReglagesPlan> => ({ ...PLAN_DEFAUT, ...(await getReglage<Partial<ReglagesPlan>>('plan', {})) });
export const ecrireReglagesPlan = (r: ReglagesPlan) => setReglage('plan', r);
