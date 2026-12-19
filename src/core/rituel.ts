/**
 * Le rituel (cycle 3) : la Reprise, le bilan du lundi et la pause.
 * Tout se calcule avec les données déjà là (fil d'activité, Journal, tâches), sans IA.
 */
import type { Activite, EntreeJournal, Note, NoteSortie, Personne, Projet, Tache, TypeJournal } from './models';
import { getReglage, insert, setReglage, update } from './repo';
import { ajouterTache } from './taches';
import { noterJournal } from './memoire';
import { addDays, dayKey, daysBetween, startOfWeek } from '../lib/dates';
import { nowIso } from '../lib/uuid';

/* ---------- Réglages du rituel ---------- */

export interface ReglagesRituel {
  /** Nombre de jours d'absence au-delà duquel la Reprise s'affiche. */
  seuil: number;
  /** Rappels par notifications locales. */
  rappels: boolean;
}
export const RITUEL_DEFAUT: ReglagesRituel = { seuil: 7, rappels: true };
export const lireRituel = async (): Promise<ReglagesRituel> => ({ ...RITUEL_DEFAUT, ...(await getReglage<Partial<ReglagesRituel>>('rituel', {})) });
export const ecrireRituel = (r: ReglagesRituel) => setReglage('rituel', r);

/* ---------- Pause ---------- */

/** Un projet est en pause tant que sa date de réveil n'est pas atteinte. */
export const enPause = (p: Pick<Projet, 'pause'>, now = new Date()) => !!p.pause && p.pause > dayKey(now);

/** Une note de sortie compte si au moins une case est remplie. Les cases vides sont ignorées. */
export function nettoyerNote(n: Omit<NoteSortie, 'date'>, now = new Date()): NoteSortie | null {
  const propre = { ou: n.ou.trim(), decide: n.decide.trim(), bloque: n.bloque.trim(), action: n.action.trim(), previent: n.previent.trim() };
  return Object.values(propre).some(Boolean) ? { ...propre, date: now.toISOString() } : null;
}

/** La note de sortie à relire : celle écrite pour la dernière pause, pas une plus ancienne. */
export function noteARelire(p: Pick<Projet, 'note_sortie' | 'pause_debut'>): NoteSortie | null {
  const n = p.note_sortie;
  if (!n || !p.pause_debut) return null;
  return dayKey(new Date(n.date)) >= p.pause_debut ? n : null;
}

export async function mettreEnPause(p: Projet, jusquau: string, now = new Date(), note: NoteSortie | null = null): Promise<void> {
  await update('projets', p.id, { pause: jusquau, pause_debut: dayKey(now), note_sortie: note });
  await insert('activites', {
    date: nowIso(),
    type: 'autre',
    texte: `En pause jusqu’au ${new Date(`${jusquau}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`,
    source: 'rituel',
    externe_id: null,
    url: null,
    projet_id: p.id,
    lien_id: null,
  });
}

/** Reprise avant la date : la pause s'arrête aujourd'hui, la Frise la garde. */
export async function reveiller(p: Projet, now = new Date()): Promise<void> {
  await update('projets', p.id, { pause: dayKey(now) });
}

/** Partiels ou rendus en série dans les sept jours : Capsule peut proposer une pause. */
export function semaineChargee(echeances: { type: string; debut: string }[], now = new Date()): { chargee: boolean; n: number } {
  const fin = addDays(now, 7);
  const proches = echeances.filter((e) => new Date(e.debut) >= now && new Date(e.debut) < fin);
  const partiels = proches.filter((e) => e.type === 'partiel').length;
  const critiques = proches.filter((e) => e.type === 'partiel' || e.type === 'rendu' || e.type === 'livraison').length;
  return { chargee: partiels >= 2 || critiques >= 3, n: critiques };
}

/* ---------- Dernière visite d'un projet ---------- */

export const lireVisites = () => getReglage<Record<string, string>>('visites', {});
export async function noterVisite(projetId: string, quand = nowIso()): Promise<void> {
  const v = await lireVisites();
  await setReglage('visites', { ...v, [projetId]: quand });
}

/* ---------- La Reprise ---------- */

/**
 * La Reprise s'affiche toute seule après plus de `seuil` jours d'absence,
 * ou à la fin d'une pause.
 */
export function doitAfficherReprise(p: Projet, visite: string | null, seuil: number, now = new Date()): boolean {
  if (p.statut !== 'actif' || enPause(p, now)) return false;
  if (p.pause && (!visite || dayKey(visite) < p.pause)) return true;
  if (!visite) return false;
  return daysBetween(visite, now) > seuil;
}

export interface Changement {
  date: string;
  texte: string;
}
export interface VueReprise {
  jours: number;
  reveil: boolean;
  changements: Changement[];
  journal: EntreeJournal[];
  enAttente: Tache[];
  prochaine: Tache | null;
  prochaineEtape: string | null;
}

export interface DonneesProjet {
  activites: Activite[];
  journal: EntreeJournal[];
  taches: Tache[];
  notes: Note[];
  personnes: Personne[];
}

export function calculerReprise(p: Projet, d: DonneesProjet, visite: string | null, now = new Date()): VueReprise {
  const depuis = visite ?? p.pause_debut ?? p.created_at;
  const apres = (x: string | null | undefined) => !!x && x > depuis;
  const nom = (id: string | null) => d.personnes.find((x) => x.id === id)?.nom;
  const changements: Changement[] = [];
  const nouvelles = d.activites.filter((a) => a.projet_id === p.id && apres(a.date) && a.source !== 'rituel');
  // Les commits se regroupent en une ligne : on veut l'essentiel, pas le détail.
  const commits = nouvelles.filter((a) => a.type === 'commit');
  if (commits.length > 1) changements.push({ date: commits[0].date > commits[commits.length - 1].date ? commits[0].date : commits[commits.length - 1].date, texte: `${commits.length} commits sur le dépôt` });
  for (const a of nouvelles) if (a.type !== 'commit' || commits.length === 1) changements.push({ date: a.date, texte: a.texte });
  for (const t of d.taches) {
    if (t.projet_id !== p.id) continue;
    if (t.fait && apres(t.fait_le)) changements.push({ date: t.fait_le!, texte: `Fait${nom(t.responsable_id) ? ` par ${nom(t.responsable_id)}` : ''} : ${t.titre}` });
    else if (!t.fait && apres(t.created_at)) changements.push({ date: t.created_at, texte: `Nouvelle tâche : ${t.titre}` });
  }
  for (const n of d.notes) if (n.projet_id === p.id && apres(n.updated_at)) changements.push({ date: n.updated_at, texte: `Page « ${n.titre} » modifiée` });
  for (const j of d.journal) if (j.projet_id === p.id && apres(j.date)) changements.push({ date: j.date, texte: `${j.type === 'appris' ? 'Appris' : 'Décision'} : ${j.texte}` });
  changements.sort((a, b) => b.date.localeCompare(a.date));

  const ouvertes = d.taches.filter((t) => t.projet_id === p.id && !t.fait);
  // Ce qui attend depuis longtemps : bloqué, ou créé il y a plus de deux semaines.
  const enAttente = ouvertes
    .filter((t) => t.statut === 'bloquee' || daysBetween(t.created_at, now) >= 14 || (t.echeance && t.echeance < dayKey(now)))
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .slice(0, 3);
  const prochaine =
    [...ouvertes].sort((a, b) => (a.statut === 'en_cours' ? -1 : 0) - (b.statut === 'en_cours' ? -1 : 0) || b.priorite - a.priorite || (a.echeance ?? '9').localeCompare(b.echeance ?? '9'))[0] ?? null;

  return {
    jours: Math.max(0, daysBetween(depuis, now)),
    reveil: !!p.pause && (!visite || dayKey(visite) < p.pause),
    changements: changements.slice(0, 5),
    journal: d.journal.filter((j) => j.projet_id === p.id).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3),
    enAttente,
    prochaine,
    prochaineEtape: prochaine ? null : p.prochaine_etape ?? null,
  };
}

/** Chronomètre de reprise : le temps entre l'ouverture de la Reprise et « C'est reparti ». */
export interface Reprise {
  projet_id: string;
  date: string;
  pause: number;
  secondes: number;
}
export const lireReprises = () => getReglage<Reprise[]>('rituel.reprises', []);
export async function noterReprise(r: Reprise): Promise<void> {
  const l = await lireReprises();
  await setReglage('rituel.reprises', [...l, r].slice(-100));
}

/**
 * L'indicateur du cycle : la part des projets repris au moins une fois après une pause de sept jours ou plus.
 * Une pause = sept jours ou plus sans rien entre deux traces du projet ; « repris » = une trace après la pause.
 */
export function mesurerReprises(projets: Projet[], d: Pick<DonneesProjet, 'activites' | 'journal' | 'taches'>, now = new Date()): { avecPause: number; repris: number } {
  let avecPause = 0;
  let repris = 0;
  for (const p of projets) {
    const dates = [
      p.created_at,
      ...d.activites.filter((a) => a.projet_id === p.id && a.source !== 'rituel').map((a) => a.date),
      ...d.journal.filter((j) => j.projet_id === p.id).map((j) => j.date),
      ...d.taches.filter((t) => t.projet_id === p.id).flatMap((t) => [t.created_at, t.fait_le].filter((x): x is string => !!x)),
    ]
      .map((x) => new Date(x).getTime())
      .filter((x) => x <= now.getTime())
      .sort((a, b) => a - b);
    let pause = false;
    let reprise = false;
    for (let i = 1; i < dates.length; i++) {
      if (dates[i] - dates[i - 1] >= 7 * 86_400_000) {
        pause = true;
        reprise = true;
      }
    }
    if (dates.length && now.getTime() - dates[dates.length - 1] >= 7 * 86_400_000) pause = true;
    if (pause) avecPause++;
    if (reprise) repris++;
  }
  return { avecPause, repris };
}

/* ---------- Le Bilan du lundi ---------- */

export const debutSemaine = (now = new Date()) => dayKey(startOfWeek(now));

/** Le bilan est fait pour la semaine dès qu'une trace « bilan » existe depuis lundi. */
export const bilanFait = (projetId: string, activites: Activite[], now = new Date()) =>
  activites.some((a) => a.projet_id === projetId && a.source === 'bilan' && dayKey(a.date) >= debutSemaine(now));

export const lireBilansPasses = () => getReglage<Record<string, string>>('bilan.passe', {});
export async function passerBilan(projetId: string, now = new Date()): Promise<void> {
  const v = await lireBilansPasses();
  await setReglage('bilan.passe', { ...v, [projetId]: debutSemaine(now) });
}

/** Les projets qui attendent leur bilan cette semaine : actifs, réveillés, ni faits ni passés. */
export function projetsSansBilan(projets: Projet[], activites: Activite[], passes: Record<string, string>, now = new Date()): Projet[] {
  return projets.filter((p) => p.statut === 'actif' && !p.partage_de && !enPause(p, now) && !bilanFait(p.id, activites, now) && passes[p.id] !== debutSemaine(now));
}

export interface SaisieBilan {
  fait: string;
  note: { type: TypeJournal; texte: string } | null;
  actions: { responsable_id: string | null; titre: string }[];
}

export async function enregistrerBilan(p: Projet, s: SaisieBilan): Promise<void> {
  const fait = s.fait.trim();
  await insert('activites', {
    date: nowIso(),
    type: 'note',
    texte: fait ? `Bilan : ${fait}` : 'Bilan de la semaine',
    source: 'bilan',
    externe_id: null,
    url: null,
    projet_id: p.id,
    lien_id: null,
  });
  if (s.note?.texte.trim()) await noterJournal(p.id, s.note.type, s.note.texte);
  for (const a of s.actions) if (a.titre.trim()) await ajouterTache(a.titre, p.id, { priorite: 3, responsable_id: a.responsable_id });
}
