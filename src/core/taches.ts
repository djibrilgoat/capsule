/** Tâches : ajouter, cocher, régler la durée, la priorité et la date, reporter, ordonner. */
import type { Projet, Tache } from './models';
import { getReglage, insert, list, remove, setReglage, update } from './repo';
import { comparerTaches, jourLocal, limiteDe, PLAN_DEFAUT, type ReglagesPlan } from './plan';
import { nowIso } from '../lib/uuid';

/** Les durées proposées en un clic ; toute autre durée peut être tapée. */
export const DUREES = [15, 30, 60, 120] as const;
export const libelleDuree = (m: number) => (m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m / 60} h`);

/** « 45 », « 45 min », « 1h30 », « 1 h 30 », « 2h », « 1,5 h » → minutes (5 min à 12 h). */
export function lireDuree(texte: string): number | null {
  const s = texte.trim().toLowerCase().replace(/\s+/g, '').replace(',', '.');
  if (!s) return null;
  let m: number | null = null;
  const hm = s.match(/^(\d+(?:\.\d+)?)h(\d{1,2})?(?:min)?$/);
  if (hm) m = Math.round(parseFloat(hm[1]) * 60 + (hm[2] ? parseInt(hm[2], 10) : 0));
  else if (/^\d+(min|mn|m)?$/.test(s)) m = parseInt(s, 10);
  if (m === null || !Number.isFinite(m)) return null;
  return Math.min(12 * 60, Math.max(5, m));
}

/** Priorité : 1 basse, 2 moyenne, 3 haute. */
export const PRIORITES = [
  { n: 1, label: 'Basse' },
  { n: 2, label: 'Moyenne' },
  { n: 3, label: 'Haute' },
] as const;
export const libellePriorite = (p: number) => PRIORITES.find((x) => x.n === p)?.label ?? 'Moyenne';

export async function ajouterTache(titre: string, projetId: string | null, p: Partial<Pick<Tache, 'echeance' | 'duree' | 'priorite'>> = {}): Promise<Tache | null> {
  const t = titre.trim();
  if (!t) return null;
  const n = (await list('taches', projetId ? 'projet_id = ?' : 'projet_id IS NULL', projetId ? [projetId] : [])).length;
  return insert('taches', {
    titre: t,
    projet_id: projetId,
    fait: 0,
    fait_le: null,
    echeance: p.echeance ?? null,
    duree: p.duree ?? 60,
    priorite: p.priorite ?? 2,
    ordre: n,
    reporte_au: null,
  });
}

export async function cocher(t: Tache, fait = !t.fait): Promise<void> {
  await update('taches', t.id, { fait: fait ? 1 : 0, fait_le: fait ? nowIso() : null });
}

export async function changerDuree(t: Tache, minutes: number): Promise<void> {
  if (minutes > 0 && minutes !== t.duree) await update('taches', t.id, { duree: minutes });
}

export async function changerPriorite(t: Tache, priorite: number): Promise<void> {
  if (priorite !== t.priorite) await update('taches', t.id, { priorite });
}

/** « Ordonner » : range les tâches d'un projet comme le plan les choisirait (urgence, priorité, date, rapidité). */
export async function ordonner(projetId: string | null, projets: Projet[], maintenant = new Date()): Promise<void> {
  const aujourdhui = jourLocal(maintenant);
  const ouvertes = (await list('taches', projetId ? 'projet_id = ? AND fait = 0' : 'projet_id IS NULL AND fait = 0', projetId ? [projetId] : [])).map((t) => ({ t, l: limiteDe(t, projets) }));
  ouvertes.sort((a, b) => comparerTaches(a.t, a.l, b.t, b.l, aujourdhui));
  for (const [i, { t }] of ouvertes.entries()) if (t.ordre !== i) await update('taches', t.id, { ordre: i });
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
