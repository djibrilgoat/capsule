/** Tâches : ajouter, cocher, régler la durée, la priorité et la date, reporter, ordonner. */
import type { CaseTache, Personne, Projet, StatutTache, Tache, Tete } from './models';
import { getReglage, insert, list, remove, setReglage, update } from './repo';
import { comparerTaches, jourLocal, limiteDe, PLAN_DEFAUT, type ReglagesPlan } from './plan';
import { nowIso } from '../lib/uuid';

/** Les durées proposées en un clic ; toute autre durée peut être tapée. */
/** Les durées proposées : les trois tailles S, M, L. Une autre durée se tape à la main. */
export const DUREES = [15, 60, 180] as const;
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

export async function ajouterTache(titre: string, projetId: string | null, p: Partial<Pick<Tache, 'echeance' | 'duree' | 'priorite' | 'statut' | 'responsable_id'>> = {}): Promise<Tache | null> {
  const t = titre.trim();
  if (!t) return null;
  const existantes = await list('taches', projetId ? 'projet_id = ?' : 'projet_id IS NULL', projetId ? [projetId] : []);
  const n = existantes.length;
  const derniere = existantes.reduce((m, x) => Math.max(m, x.position ?? 0), 0);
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
    statut: p.statut ?? 'a_faire',
    responsable_id: p.responsable_id ?? null,
    debut: null,
    description: null,
    cases: [],
    position: n ? derniere + 1 : 1,
  });
}

export async function cocher(t: Tache, fait = !t.fait): Promise<void> {
  await update('taches', t.id, { fait: fait ? 1 : 0, fait_le: fait ? nowIso() : null, statut: fait ? 'faite' : t.statut === 'faite' ? 'a_faire' : t.statut });
}

/** Les quatre colonnes fixes du Tableau. */
/** Les trois tailles du guide : il y a toujours une version S. La taille se lit dans la durée. */
export type Taille = 's' | 'm' | 'l';
export const TAILLES: { id: Taille; label: string; minutes: number; duree: string }[] = [
  { id: 's', label: 'S', minutes: 15, duree: '15 min' },
  { id: 'm', label: 'M', minutes: 60, duree: '1 h' },
  { id: 'l', label: 'L', minutes: 180, duree: '3 h' },
];
export const tailleDe = (minutes: number | null | undefined): Taille => (!minutes ? 'm' : minutes <= 30 ? 's' : minutes <= 90 ? 'm' : 'l');
export const TETES: { id: Tete; label: string; detail: string }[] = [
  { id: 'pleine', label: 'Tête pleine', detail: 'réfléchir, créer, décider' },
  { id: 'vide', label: 'Tête vide', detail: 'envoyer, ranger, publier' },
];

export const STATUTS: { id: StatutTache; label: string }[] = [
  { id: 'a_faire', label: 'À faire' },
  { id: 'en_cours', label: 'En cours' },
  { id: 'bloquee', label: 'Bloquée' },
  { id: 'faite', label: 'Faite' },
];
export const libelleStatut = (s: StatutTache | undefined) => STATUTS.find((x) => x.id === s)?.label ?? 'À faire';
/** Statut d'une tâche, même ancienne (avant le cycle 2, seule la case « fait » existait). */
export const statutDe = (t: Tache): StatutTache => (t.fait ? 'faite' : t.statut && t.statut !== 'faite' ? t.statut : 'a_faire');

/**
 * Position fractionnaire entre deux cartes : on range sans renuméroter les autres,
 * ce qui garde l'ordre quand plusieurs personnes déplacent des cartes à la fois.
 */
export function positionEntre(avant: number | null, apres: number | null): number {
  if (avant == null && apres == null) return 1;
  if (avant == null) return apres! - 1;
  if (apres == null) return avant + 1;
  return (avant + apres) / 2;
}

/** Déplace une carte dans une colonne, entre deux cartes (ou en bout de colonne). */
export async function deplacer(t: Tache, statut: StatutTache, avant: Tache | null, apres: Tache | null): Promise<void> {
  const position = positionEntre(avant?.position ?? null, apres?.position ?? null);
  const fait = statut === 'faite';
  await update('taches', t.id, {
    statut,
    position,
    fait: fait ? 1 : 0,
    fait_le: fait ? (t.fait_le ?? nowIso()) : null,
  });
}

export async function changerStatut(t: Tache, statut: StatutTache): Promise<void> {
  if (statut === statutDe(t)) return;
  const fait = statut === 'faite';
  await update('taches', t.id, { statut, fait: fait ? 1 : 0, fait_le: fait ? nowIso() : null });
}

export async function modifierTache(t: Tache, p: Partial<Pick<Tache, 'titre' | 'responsable_id' | 'debut' | 'echeance' | 'description' | 'duree' | 'priorite' | 'tete'>>): Promise<void> {
  await update('taches', t.id, p);
}

export async function changerCases(t: Tache, cases: CaseTache[]): Promise<void> {
  await update('taches', t.id, { cases: cases.filter((c) => c.texte.trim()).map((c) => ({ texte: c.texte.trim(), fait: !!c.fait })) });
}

/** Une prochaine action par personne : sa première tâche ouverte (en cours d'abord, puis la plus urgente). */
export interface ProchaineAction {
  /** null = moi. */
  personne: Personne | null;
  tache: Tache;
}
/**
 * Ce que je propose selon mon énergie du moment. Tête vide : une tâche tête vide, sinon la plus petite.
 * Tête pleine : une tâche tête pleine d'abord. Rien de dit : l'ordre habituel.
 */
function rangEnergie(t: Tache, energie: Tete | null): number {
  if (!energie) return 0;
  if (energie === 'vide') return t.tete === 'vide' ? 0 : t.tete === 'pleine' ? 2 + (tailleDe(t.duree) === 's' ? 0 : 1) : tailleDe(t.duree) === 's' ? 1 : 2;
  return t.tete === 'pleine' ? 0 : t.tete === 'vide' ? 2 : 1;
}

export function prochainesActions(taches: Tache[], projets: Projet[], personnes: Personne[], maintenant = new Date(), energie: Tete | null = null): ProchaineAction[] {
  const aujourdhui = jourLocal(maintenant);
  const actifs = new Set(projets.filter((p) => p.statut === 'actif').map((p) => p.id));
  const ouvertes = taches.filter((t) => {
    const s = statutDe(t);
    return s !== 'faite' && s !== 'bloquee' && !t.deleted_at && (!t.projet_id || actifs.has(t.projet_id)) && !(t.debut && t.debut > aujourdhui);
  });
  const parPersonne = new Map<string, Tache[]>();
  for (const t of ouvertes) {
    const k = t.responsable_id ?? '';
    parPersonne.set(k, [...(parPersonne.get(k) ?? []), t]);
  }
  const out: ProchaineAction[] = [];
  for (const [k, liste] of parPersonne) {
    const personne = k ? personnes.find((p) => p.id === k) ?? null : null;
    if (k && !personne) continue;
    liste.sort((a, b) => {
      // L'énergie ne compte que pour moi : je ne choisis pas à la place des autres.
      const ra = k ? 0 : rangEnergie(a, energie);
      const rb = k ? 0 : rangEnergie(b, energie);
      if (ra !== rb) return ra - rb;
      const ea = statutDe(a) === 'en_cours' ? 0 : 1;
      const eb = statutDe(b) === 'en_cours' ? 0 : 1;
      if (ea !== eb) return ea - eb;
      const c = comparerTaches(a, limiteDe(a, projets), b, limiteDe(b, projets), aujourdhui);
      return c || (a.position ?? 0) - (b.position ?? 0);
    });
    out.push({ personne, tache: liste[0] });
  }
  return out.sort((a, b) => (a.personne ? 1 : 0) - (b.personne ? 1 : 0) || (a.personne?.nom ?? '').localeCompare(b.personne?.nom ?? ''));
}

export async function changerDuree(t: Tache, minutes: number): Promise<void> {
  if (minutes > 0 && minutes !== t.duree) await update('taches', t.id, { duree: minutes });
}

export async function changerTete(t: Tache, tete: Tete | null): Promise<void> {
  if (tete !== (t.tete ?? null)) await update('taches', t.id, { tete });
}

export async function changerPriorite(t: Tache, priorite: number): Promise<void> {
  if (priorite !== t.priorite) await update('taches', t.id, { priorite });
}

/** « Ordonner » : range les tâches d'un projet comme le plan les choisirait (urgence, priorité, date, rapidité). */
export async function ordonner(projetId: string | null, projets: Projet[], maintenant = new Date()): Promise<void> {
  const aujourdhui = jourLocal(maintenant);
  const ouvertes = (await list('taches', projetId ? 'projet_id = ? AND fait = 0' : 'projet_id IS NULL AND fait = 0', projetId ? [projetId] : [])).map((t) => ({ t, l: limiteDe(t, projets) }));
  ouvertes.sort((a, b) => comparerTaches(a.t, a.l, b.t, b.l, aujourdhui));
  for (const [i, { t }] of ouvertes.entries()) if (t.ordre !== i || t.position !== i + 1) await update('taches', t.id, { ordre: i, position: i + 1 });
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
