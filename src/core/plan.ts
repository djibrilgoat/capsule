/**
 * Plan du jour : Capsule place tes tâches dans les trous de ton agenda.
 * Règles simples, sans intelligence artificielle :
 * - d'abord ce qui a la date limite la plus proche (celle de la tâche, sinon celle du projet) ;
 * - jamais par-dessus un cours, une réunion ou une heure de travail ;
 * - 3 blocs par jour au plus, une courte pause entre deux ;
 * - une tâche « pas aujourd'hui » attend le jour suivant.
 */
import type { Echeance, Projet, Tache } from './models';

export interface ReglagesPlan {
  /** Heures possibles, en minutes depuis minuit. */
  debut: number;
  fin: number;
  maxBlocs: number;
  /** Pause entre deux blocs (minutes). */
  pause: number;
}
export const PLAN_DEFAUT: ReglagesPlan = { debut: 9 * 60, fin: 21 * 60, maxBlocs: 3, pause: 15 };

export interface Bloc {
  tache: Tache;
  jour: string;
  /** Minutes depuis minuit. */
  debut: number;
  fin: number;
  /** Petite tâche glissée dans un trou, en plus des blocs principaux. */
  petit?: boolean;
}
export interface JourPlan {
  jour: string;
  blocs: Bloc[];
  /** À rendre ce jour-là mais sans créneau libre. */
  sansCreneau: Tache[];
}
export interface Plan {
  jours: JourPlan[];
  /** Date limite déjà passée. */
  enRetard: Tache[];
  /** Ne rentre pas avant sa date limite. */
  neRentrePas: { tache: Tache; limite: string }[];
}

const pad = (n: number) => String(n).padStart(2, '0');
export const jourLocal = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const plusJours = (j: string, n: number) => {
  const d = new Date(`${j}T12:00:00`);
  d.setDate(d.getDate() + n);
  return jourLocal(d);
};
export const heure = (m: number) => `${Math.floor(m / 60)} h${m % 60 ? ` ${pad(m % 60)}` : ''}`;

/** Les échéances qui sont des moments où l'on n'est pas libre (les rendus ne prennent pas de temps). */
const BLOQUANTES = new Set(['partiel', 'rdv', 'reunion', 'cours', 'travail', 'revision', 'autre']);

/** Date limite d'une tâche : la sienne, sinon celle de son projet. */
export function limiteDe(t: Tache, projets: Projet[]): string | null {
  if (t.echeance) return t.echeance.slice(0, 10);
  const p = projets.find((x) => x.id === t.projet_id);
  return p?.echeance ? jourLocal(new Date(p.echeance)) : null;
}

/** Créneaux libres d'un jour : [début, fin] en minutes. */
function creneaux(jour: string, echeances: Echeance[], reglages: ReglagesPlan, maintenant: Date): [number, number][] {
  let depart = reglages.debut;
  if (jour === jourLocal(maintenant)) {
    const m = maintenant.getHours() * 60 + maintenant.getMinutes();
    depart = Math.max(depart, Math.ceil((m + 5) / 15) * 15);
  }
  const occupes: [number, number][] = [];
  for (const e of echeances) {
    if (e.journee || !BLOQUANTES.has(e.type)) continue;
    // Un événement sur plusieurs jours (stage, voyage) bloque chacun des jours qu'il couvre.
    const d = new Date(e.debut);
    const f = e.fin ? new Date(e.fin) : new Date(d.getTime() + 60 * 60_000);
    const jd = jourLocal(d);
    const jf = jourLocal(f);
    if (jour < jd || jour > jf) continue;
    const a = jour === jd ? d.getHours() * 60 + d.getMinutes() : 0;
    const b = jour === jf ? f.getHours() * 60 + f.getMinutes() : 24 * 60;
    occupes.push([a - reglages.pause, b + reglages.pause]);
  }
  occupes.sort((x, y) => x[0] - y[0]);
  const libres: [number, number][] = [];
  let c = depart;
  for (const [a, b] of occupes) {
    if (a > c) libres.push([c, Math.min(a, reglages.fin)]);
    c = Math.max(c, b);
  }
  if (c < reglages.fin) libres.push([c, reglages.fin]);
  return libres.filter(([a, b]) => b > a);
}

/** Une tâche « petite » : 30 minutes ou moins. Jusqu'à 2 par jour en plus des blocs principaux. */
const PETITE = 30;
const PETITES_PAR_JOUR = 2;

/**
 * L'ordre des tâches, dans le plan comme avec le bouton « Ordonner » :
 * 1. ce qui est à rendre dans les 2 jours (ou en retard) ;
 * 2. la priorité (haute, moyenne, basse) ;
 * 3. la date limite la plus proche (sans date : après) ;
 * 4. à égalité, la plus rapide d'abord, puis l'ordre de la liste.
 */
export function comparerTaches(a: Tache, la: string | null, b: Tache, lb: string | null, aujourdhui: string): number {
  const urgente = (l: string | null) => (l && l <= plusJours(aujourdhui, 2) ? 0 : 1);
  return (
    urgente(la) - urgente(lb) ||
    (b.priorite ?? 2) - (a.priorite ?? 2) ||
    (la ?? '9999').localeCompare(lb ?? '9999') ||
    (a.duree || 60) - (b.duree || 60) ||
    a.ordre - b.ordre ||
    a.created_at.localeCompare(b.created_at)
  );
}

export function planifier(taches: Tache[], projets: Projet[], echeances: Echeance[], maintenant: Date, reglages: ReglagesPlan = PLAN_DEFAUT, nbJours = 7): Plan {
  const aujourdhui = jourLocal(maintenant);
  // Une tâche bloquée n'est pas planifiée ; une tâche qui commence plus tard attend son jour de début.
  // Le plan est le mien : une tâche confiée à quelqu'un de l'Équipage n'y entre pas.
  const ouvertes = taches.filter((t) => !t.fait && !t.deleted_at && t.statut !== 'bloquee' && !t.responsable_id);
  const enRetard: Tache[] = [];
  const candidates: { t: Tache; limite: string | null }[] = [];
  for (const t of ouvertes) {
    const limite = limiteDe(t, projets);
    if (limite && limite < aujourdhui) enRetard.push(t);
    candidates.push({ t, limite });
  }
  candidates.sort((a, b) => comparerTaches(a.t, a.limite, b.t, b.limite, aujourdhui));

  const placees = new Set<string>();
  const jours: JourPlan[] = [];
  /** Un créneau pour une durée : le plus petit qui suffit pour une tâche courte (on garde les grands trous), le premier sinon. */
  const choisir = (libres: [number, number][], duree: number) => {
    const ok = libres.map((s, k) => [s, k] as const).filter(([[a, b]]) => b - a >= duree);
    if (!ok.length) return -1;
    if (duree > PETITE) return ok[0][1];
    return ok.sort((x, y) => x[0][1] - x[0][0] - (y[0][1] - y[0][0]))[0][1];
  };
  for (let i = 0; i < nbJours; i++) {
    const jour = plusJours(aujourdhui, i);
    const libres = creneaux(jour, echeances, reglages, maintenant);
    const blocs: Bloc[] = [];
    const placer = (t: Tache, petit: boolean) => {
      const duree = Math.max(15, t.duree || 60);
      const k = choisir(libres, duree);
      if (k < 0) return false;
      const debut = libres[k][0];
      blocs.push({ tache: t, jour, debut, fin: debut + duree, petit });
      libres[k][0] = debut + duree + reglages.pause;
      placees.add(t.id);
      return true;
    };
    const libre = (t: Tache) => !placees.has(t.id) && !(t.reporte_au && t.reporte_au > jour) && !(t.debut && t.debut > jour);
    // 1. Les blocs principaux : les plus importants d'abord, au plus maxBlocs.
    let principaux = 0;
    for (const { t } of candidates) {
      if (principaux >= reglages.maxBlocs) break;
      if (libre(t) && placer(t, false)) principaux++;
    }
    // 2. Les petites tâches (30 min ou moins) se glissent dans les trous qui restent, même un jour chargé.
    let petites = 0;
    for (const { t } of candidates) {
      if (petites >= PETITES_PAR_JOUR) break;
      if ((t.duree || 60) <= PETITE && libre(t) && placer(t, true)) petites++;
    }
    const sansCreneau = candidates.filter(({ t, limite }) => limite === jour && !placees.has(t.id)).map(({ t }) => t);
    jours.push({ jour, blocs: blocs.sort((a, b) => a.debut - b.debut), sansCreneau });
  }
  const horizon = plusJours(aujourdhui, nbJours - 1);
  // Placée après sa date limite (pour rattraper) ou pas placée du tout : ça ne rentre pas à temps.
  const jourPlace = new Map(jours.flatMap((j) => j.blocs.map((b) => [b.tache.id, b.jour] as const)));
  const neRentrePas = candidates
    .filter(({ t, limite }) => limite && limite >= aujourdhui && limite <= horizon && (!jourPlace.has(t.id) || jourPlace.get(t.id)! > limite))
    .map(({ t, limite }) => ({ tache: t, limite: limite! }));
  return { jours, enRetard, neRentrePas };
}

/** Lien « Ajouter à Google Agenda », déjà rempli (aucune autorisation nécessaire). */
export function lienGoogleAgenda(b: Bloc, projet?: Projet): string {
  const fmt = (m: number) => `${b.jour.replace(/-/g, '')}T${pad(Math.floor(m / 60))}${pad(m % 60)}00`;
  const p = new URLSearchParams({
    action: 'TEMPLATE',
    text: b.tache.titre,
    dates: `${fmt(b.debut)}/${fmt(b.fin)}`,
    details: projet ? `Projet : ${projet.nom}. Planifié par Capsule.` : 'Planifié par Capsule.',
    ctz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Paris',
  });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}
