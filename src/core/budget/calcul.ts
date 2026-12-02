/**
 * Les calculs du budget, sans base de données : tout part des comptes, des opérations,
 * des soldes connus et des rentrées et charges qui reviennent chaque mois.
 *
 * Le chiffre central : ce que tu peux dépenser aujourd'hui pour finir le mois (la veille de la paie)
 * au niveau visé, une fois payé tout ce qui doit encore tomber.
 */
import type { BudgetCompte, BudgetOperation, BudgetRecurrence, BudgetSolde } from '../models';
import { familleDe, type Famille } from './categories';

/* ——— Jours au format AAAA-MM-JJ ——— */

const pad = (n: number) => String(n).padStart(2, '0');
export const jourDe = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const versDate = (j: string) => new Date(`${j}T12:00:00`);
export const jourPlus = (j: string, n: number) => {
  const d = versDate(j);
  d.setDate(d.getDate() + n);
  return jourDe(d);
};
export const joursEntre = (a: string, b: string) => Math.round((versDate(b).getTime() - versDate(a).getTime()) / 86_400_000);
const joursDansMois = (a: number, m: number) => new Date(a, m, 0).getDate();
const occurrence = (a: number, m: number, jour: number) => `${a}-${pad(m)}-${pad(Math.min(jour, joursDansMois(a, m)))}`;
export const moisDe = (j: string) => j.slice(0, 7);

/* ——— Soldes ——— */

export interface DonneesBudget {
  comptes: BudgetCompte[];
  operations: BudgetOperation[];
  soldes: BudgetSolde[];
  recurrences: BudgetRecurrence[];
}

function pointDeReference(compteId: string, soldes: BudgetSolde[]): BudgetSolde | null {
  let best: BudgetSolde | null = null;
  for (const s of soldes) {
    if (s.compte_id !== compteId) continue;
    if (!best || s.date > best.date || (s.date === best.date && s.created_at > best.created_at)) best = s;
  }
  return best;
}

/** Une opération comptée après le point de référence (et donc ajoutée à son solde). */
function apresLePoint(o: BudgetOperation, p: BudgetSolde): boolean {
  if (o.date > p.date) return true;
  return o.date === p.date && p.source === 'pointage' && o.source === 'ticket' && o.created_at > p.created_at;
}

/** Solde d'un compte en fin de journée. null si aucun solde n'est connu. */
export function soldeCompte(compteId: string, d: DonneesBudget, jour: string): number | null {
  const p = pointDeReference(compteId, d.soldes);
  if (!p) return null;
  let v = p.centimes;
  for (const o of d.operations) {
    if (o.compte_id !== compteId) continue;
    const apres = apresLePoint(o, p);
    if (jour >= p.date) {
      if (apres && o.date <= jour) v += o.centimes;
    } else if (!apres && o.date > jour) v -= o.centimes;
  }
  return v;
}

/** Premier jour où le solde de tous les comptes est connu. */
export function premierJourConnu(d: DonneesBudget): string | null {
  let debut: string | null = null;
  for (const c of d.comptes) {
    // Le solde se recalcule à rebours depuis un solde connu : il est connu dès la veille de la première opération.
    const dates = [...d.soldes.filter((s) => s.compte_id === c.id).map((s) => s.date), ...d.operations.filter((o) => o.compte_id === c.id).map((o) => jourPlus(o.date, -1))];
    if (!d.soldes.some((s) => s.compte_id === c.id)) return null;
    if (!dates.length) return null;
    const min = dates.sort()[0];
    if (!debut || min > debut) debut = min;
  }
  return debut;
}

export function soldeTotal(d: DonneesBudget, jour: string): number | null {
  if (!d.comptes.length) return null;
  let t = 0;
  for (const c of d.comptes) {
    const v = soldeCompte(c.id, d, jour);
    if (v === null) return null;
    t += v;
  }
  return t;
}

export const decouvertTotal = (d: DonneesBudget) => d.comptes.reduce((s, c) => s + c.decouvert, 0);

/* ——— Rentrées et charges qui reviennent ——— */

/** Enveloppe : une charge sans marchand (ex. « Envois à la famille ») réserve un montant par mois pour une catégorie. */
export const estEnveloppe = (r: BudgetRecurrence) => !r.marchand && !r.paie && r.centimes < 0;

/** La rentrée qui ouvre un nouveau mois : la paie (sinon la plus grosse rentrée). */
export function recurrencePaie(d: DonneesBudget): BudgetRecurrence | null {
  const actives = d.recurrences.filter((r) => r.actif && r.centimes > 0);
  return actives.find((r) => r.paie) ?? actives.sort((a, b) => b.centimes - a.centimes)[0] ?? null;
}

/** Cette occurrence est-elle déjà tombée sur un compte ? */
export function dejaPassee(r: BudgetRecurrence, date: string, d: DonneesBudget, aujourdhui: string): boolean {
  // Sans commerçant, seule une rentrée se reconnaît : par sa catégorie (paie, aides…).
  if (!r.marchand && r.centimes <= 0) return false;
  const de = jourPlus(date, -7);
  const a = jourPlus(date, 7) < aujourdhui ? jourPlus(date, 7) : aujourdhui;
  const pareille = (o: BudgetOperation) => (r.marchand ? o.marchand === r.marchand : o.categorie === r.categorie && !o.interne);
  return d.operations.some((o) => pareille(o) && Math.sign(o.centimes) === Math.sign(r.centimes) && o.date >= de && o.date <= a);
}

/** Dates de paie : la dernière tombée et la prochaine attendue. Sans paie connue, le mois calendaire. */
export function cyclePaie(d: DonneesBudget, aujourdhui: string): { derniere: string; prochaine: string; paie: BudgetRecurrence | null } {
  const r = recurrencePaie(d);
  const [a, m] = aujourdhui.split('-').map(Number);
  const suivant = (an: number, mo: number) => (mo === 12 ? [an + 1, 1] : [an, mo + 1]);
  const precedent = (an: number, mo: number) => (mo === 1 ? [an - 1, 12] : [an, mo - 1]);
  // Le mois commence le jour de paie (le 1er par défaut), que la paie soit déjà notée ou non.
  const jour = r?.jour ?? 1;
  const ceMois = occurrence(a, m, jour);
  if (aujourdhui >= ceMois) {
    const [as, ms] = suivant(a, m);
    return { derniere: ceMois, prochaine: occurrence(as, ms, jour), paie: r };
  }
  const [ap, mp] = precedent(a, m);
  return { derniere: occurrence(ap, mp, jour), prochaine: ceMois, paie: r };
}

/**
 * Le mois a commencé mais aucune paie n'est encore notée : Capsule demande si l'argent est arrivé.
 * Renvoie la paie attendue (ou null sans paie connue) et sa date, ou null s'il n'y a rien à demander.
 */
export function paieADemander(d: DonneesBudget, aujourdhui: string): { paie: BudgetRecurrence | null; date: string } | null {
  if (!d.comptes.length) return null;
  const { derniere, paie } = cyclePaie(d, aujourdhui);
  if (joursEntre(derniere, aujourdhui) > 10) return null;
  const recue = paie
    ? dejaPassee(paie, derniere, d, aujourdhui)
    : d.operations.some((o) => o.centimes > 0 && !o.interne && (o.categorie === 'salaire' || o.categorie === 'aides') && o.date >= jourPlus(derniere, -7));
  return recue ? null : { paie, date: derniere };
}

export interface AVenir {
  recurrence: BudgetRecurrence;
  date: string;
  centimes: number;
}

/** Ce qui doit encore tomber entre aujourd'hui et la veille de la prochaine paie. */
export function aVenir(d: DonneesBudget, aujourdhui: string): AVenir[] {
  const { derniere, prochaine, paie } = cyclePaie(d, aujourdhui);
  const out: AVenir[] = [];
  for (const r of d.recurrences) {
    if (!r.actif || r === paie) continue;
    if (estEnveloppe(r)) {
      const depense = d.operations
        .filter((o) => !o.interne && o.centimes < 0 && o.categorie === r.categorie && o.date >= derniere && o.date <= aujourdhui)
        .reduce((s, o) => s - o.centimes, 0);
      const reste = Math.max(0, -r.centimes - depense);
      if (reste > 0) out.push({ recurrence: r, date: jourPlus(prochaine, -1), centimes: -reste });
      continue;
    }
    // Occurrences possibles dans la fenêtre [aujourd'hui, prochaine paie[.
    for (let j = aujourdhui; j < prochaine; j = jourPlus(j, 1)) {
      const [a, m, jj] = j.split('-').map(Number);
      if (jj !== Math.min(r.jour, joursDansMois(a, m))) continue;
      if (!dejaPassee(r, j, d, aujourdhui)) out.push({ recurrence: r, date: j, centimes: r.centimes });
    }
  }
  return out.sort((x, y) => x.date.localeCompare(y.date));
}

/** Une dépense « du quotidien » : ni virement interne, ni charge prévue, ni enveloppe. */
export function depenseVariable(o: BudgetOperation, d: DonneesBudget): boolean {
  if (o.interne || o.centimes >= 0) return false;
  for (const r of d.recurrences) {
    if (!r.actif) continue;
    if (r.marchand && r.marchand === o.marchand) return false;
    if (estEnveloppe(r) && r.categorie === o.categorie) return false;
  }
  return true;
}

/* ——— Le chiffre du jour ——— */

export interface Reglages {
  /** Effort par mois : de combien finir mieux que le mois précédent (centimes). */
  effort: number;
  /** Fin de mois visée choisie à la main (centimes), sinon calculée. */
  vise: number | null;
}

export interface Resume {
  aujourdhui: string;
  pret: boolean;
  soldeTotal: number | null;
  decouvert: number;
  derniere: string;
  prochaine: string;
  jours: number;
  aVenir: AVenir[];
  /** Le mois dernier, la veille de la paie. */
  finPrecedente: number | null;
  vise: number;
  parJour: number;
  /** Par jour pour ne jamais dépasser le découvert autorisé (le filet de sécurité). */
  parJourSecurite: number;
  /** Ce qui manque pour atteindre la fin de mois visée (0 si ça passe). */
  manque: number;
  depenseAujourdhui: number;
  resteAujourdhui: number;
  etat: 'ok' | 'serre' | 'rouge';
  /** Dépenses du quotidien par jour, sur les 28 derniers jours. */
  rythme: number;
  /** À ce rythme : solde la veille de la paie, et premier jour sous le découvert autorisé. */
  finProjetee: number | null;
  jourDecouvert: string | null;
  jourZero: string | null;
}

export function resumer(d: DonneesBudget, reglages: Reglages, aujourdhui: string): Resume {
  const total = soldeTotal(d, aujourdhui);
  const decouvert = decouvertTotal(d);
  const { derniere, prochaine } = cyclePaie(d, aujourdhui);
  const jours = Math.max(1, joursEntre(aujourdhui, prochaine));
  const venir = aVenir(d, aujourdhui);

  const veilleDerniere = jourPlus(derniere, -1);
  const premier = premierJourConnu(d);
  const finPrecedente = premier && veilleDerniere >= premier ? soldeTotal(d, veilleDerniere) : null;
  const base = finPrecedente ?? Math.min(0, total ?? 0);
  let vise = reglages.vise ?? base + reglages.effort;
  if (reglages.vise === null && base < 0) vise = Math.min(vise, 0);
  vise = Math.max(vise, -decouvert);

  const variables = d.operations.filter((o) => depenseVariable(o, d));
  const depenseAujourdhui = variables.filter((o) => o.date === aujourdhui).reduce((s, o) => s - o.centimes, 0);
  const depuis = jourPlus(aujourdhui, -28);
  const sur28 = variables.filter((o) => o.date > depuis && o.date <= aujourdhui).reduce((s, o) => s - o.centimes, 0);
  const debutDonnees = premier ? Math.max(1, Math.min(28, joursEntre(premier, aujourdhui))) : 28;
  const rythme = Math.round(sur28 / debutDonnees);

  const futur = venir.reduce((s, v) => s + v.centimes, 0);
  let parJour = 0;
  let parJourSecurite = 0;
  let manque = 0;
  if (total !== null) {
    const disponible = total + depenseAujourdhui + futur;
    parJour = Math.floor((disponible - vise) / jours / 10) * 10;
    parJourSecurite = Math.max(0, Math.floor((disponible + decouvert) / jours / 10) * 10);
    manque = Math.max(0, vise - disponible);
  }
  const resteAujourdhui = parJour - depenseAujourdhui;
  const etat = parJour <= 0 ? 'rouge' : parJour < 500 ? 'serre' : 'ok';

  // Projection au rythme actuel, jour par jour, jusqu'à la veille de la paie.
  let finProjetee: number | null = null;
  let jourDecouvert: string | null = null;
  let jourZero: string | null = null;
  if (total !== null) {
    const p = projeter(total, venir, rythme, aujourdhui, prochaine);
    for (const x of p) {
      if (!jourDecouvert && x.centimes < -decouvert) jourDecouvert = x.jour;
      if (!jourZero && total >= 0 && x.centimes < 0) jourZero = x.jour;
    }
    finProjetee = p.length ? p[p.length - 1].centimes : total + venir.reduce((s, x) => s + x.centimes, 0);
  }

  return {
    aujourdhui,
    pret: total !== null,
    soldeTotal: total,
    decouvert,
    derniere,
    prochaine,
    jours,
    aVenir: venir,
    finPrecedente,
    vise,
    parJour,
    parJourSecurite,
    manque,
    depenseAujourdhui,
    resteAujourdhui,
    etat,
    rythme,
    finProjetee,
    jourDecouvert,
    jourZero,
  };
}

/* ——— Courbe ——— */

export interface PointCourbe {
  jour: string;
  centimes: number;
  projete: boolean;
}

/** Solde total des derniers jours, puis la trajectoire au rythme actuel jusqu'à la paie. */
export function courbe(d: DonneesBudget, r: Resume, joursPasses = 60): PointCourbe[] {
  const premier = premierJourConnu(d);
  if (!premier || r.soldeTotal === null) return [];
  const debut = jourPlus(r.aujourdhui, -joursPasses) > premier ? jourPlus(r.aujourdhui, -joursPasses) : premier;
  const out: PointCourbe[] = [];
  for (let j = debut; j <= r.aujourdhui; j = jourPlus(j, 1)) out.push({ jour: j, centimes: soldeTotal(d, j) ?? 0, projete: false });
  for (const x of projeter(r.soldeTotal, r.aVenir, r.rythme, r.aujourdhui, r.prochaine)) out.push({ ...x, projete: true });
  return out;
}

/**
 * Trajectoire au rythme actuel, de demain à la veille de la paie : dépenses du quotidien chaque jour,
 * charges à leur date, enveloppes (famille…) étalées sur les jours restants.
 */
function projeter(total: number, venir: AVenir[], rythme: number, aujourdhui: string, prochaine: string): { jour: string; centimes: number }[] {
  const jours: string[] = [];
  for (let j = jourPlus(aujourdhui, 1); j < prochaine; j = jourPlus(j, 1)) jours.push(j);
  const enveloppes = venir.filter((x) => estEnveloppe(x.recurrence)).reduce((s, x) => s + x.centimes, 0);
  // Ce qui tombe encore aujourd'hui compte dès maintenant.
  let v = total + venir.filter((x) => x.date === aujourdhui && !estEnveloppe(x.recurrence)).reduce((s, x) => s + x.centimes, 0);
  if (!jours.length) return [];
  const parJourEnveloppe = enveloppes / jours.length;
  return jours.map((j) => {
    v += parJourEnveloppe - rythme;
    for (const x of venir) if (x.date === j && !estEnveloppe(x.recurrence)) v += x.centimes;
    return { jour: j, centimes: Math.round(v) };
  });
}

/* ——— Statistiques ——— */

export function parFamille(d: DonneesBudget, debut: string, fin: string): { famille: Famille; centimes: number }[] {
  const t = new Map<Famille, number>();
  for (const o of d.operations) {
    if (o.interne || o.centimes >= 0 || o.date < debut || o.date > fin) continue;
    const f = familleDe(o.categorie);
    t.set(f, (t.get(f) ?? 0) - o.centimes);
  }
  return [...t.entries()].map(([famille, centimes]) => ({ famille, centimes })).sort((a, b) => b.centimes - a.centimes);
}

export interface Fuite {
  marchand: string;
  nb: number;
  centimes: number;
}
/** Les petites dépenses répétées qui pèsent lourd : au moins 4 fois en 30 jours. */
export function fuites(d: DonneesBudget, aujourdhui: string): Fuite[] {
  const depuis = jourPlus(aujourdhui, -30);
  const g = new Map<string, Fuite>();
  for (const o of d.operations) {
    if (!depenseVariable(o, d) || o.date <= depuis || o.date > aujourdhui) continue;
    // Les fuites, ce sont les petits plaisirs et l'inconnu ; pas les courses ni le loyer.
    if (familleDe(o.categorie) !== 'plaisirs' && familleDe(o.categorie) !== 'autre') continue;
    const f = g.get(o.marchand) ?? { marchand: o.marchand, nb: 0, centimes: 0 };
    f.nb++;
    f.centimes -= o.centimes;
    g.set(o.marchand, f);
  }
  return [...g.values()].filter((f) => f.nb >= 4).sort((a, b) => b.centimes - a.centimes).slice(0, 4);
}

export interface Mois {
  mois: string;
  entrees: number;
  recu: number;
  sorties: number;
  frais: number;
}
/** Mois par mois : ce qui rentre (dont l'argent demandé à des proches), ce qui sort, les frais bancaires. */
export function parMois(d: DonneesBudget, nb = 6): Mois[] {
  const m = new Map<string, Mois>();
  for (const o of d.operations) {
    if (o.interne) continue;
    const k = moisDe(o.date);
    const x = m.get(k) ?? { mois: k, entrees: 0, recu: 0, sorties: 0, frais: 0 };
    if (o.centimes > 0) {
      if (o.categorie === 'recu') x.recu += o.centimes;
      else x.entrees += o.centimes;
    } else {
      x.sorties -= o.centimes;
      if (o.categorie === 'frais') x.frais -= o.centimes;
    }
    m.set(k, x);
  }
  return [...m.values()].sort((a, b) => a.mois.localeCompare(b.mois)).slice(-nb);
}

/* ——— Alertes : prélèvement qui ferait passer un compte sous son découvert ——— */

export interface AlerteBudget {
  recurrence: BudgetRecurrence;
  date: string;
  compte: BudgetCompte;
  manque: number;
  depuis: BudgetCompte | null;
}

export function alertesPrelevements(d: DonneesBudget, aujourdhui: string, horizon = 4): AlerteBudget[] {
  const out: AlerteBudget[] = [];
  const limite = jourPlus(aujourdhui, horizon);
  const parCompte = new Map<string, number>();
  for (const c of d.comptes) parCompte.set(c.id, soldeCompte(c.id, d, aujourdhui) ?? 0);
  for (const x of aVenir(d, aujourdhui)) {
    if (x.date > limite || x.centimes >= 0 || !x.recurrence.compte_id || estEnveloppe(x.recurrence)) continue;
    const compte = d.comptes.find((c) => c.id === x.recurrence.compte_id);
    if (!compte) continue;
    const apres = (parCompte.get(compte.id) ?? 0) + x.centimes;
    parCompte.set(compte.id, apres);
    if (apres < -compte.decouvert) {
      const manque = -compte.decouvert - apres;
      const depuis = d.comptes.find((c) => c.id !== compte.id && (parCompte.get(c.id) ?? 0) >= manque) ?? null;
      out.push({ recurrence: x.recurrence, date: x.date, compte, manque, depuis });
    }
  }
  return out;
}

/* ——— Virements entre mes comptes ——— */

/** Repère les virements entre mes comptes : même montant, sens opposé, comptes différents, à 3 jours près. */
export function apparierInternes(ops: BudgetOperation[], titulaire: string[] = []): Set<string> {
  // Avec le nom du titulaire connu, l'un des deux libellés doit le citer : sinon c'est peut-être un échange avec un proche.
  const plausible = (a: BudgetOperation, b: BudgetOperation) => titulaire.length < 2 || virementVersSoi(a.libelle, titulaire) || virementVersSoi(b.libelle, titulaire);
  const internes = new Set<string>();
  const debits = ops.filter((o) => o.centimes < 0).sort((a, b) => a.date.localeCompare(b.date));
  const credits = ops.filter((o) => o.centimes > 0);
  const pris = new Set<string>();
  for (const dbt of debits) {
    const c = credits.find(
      (x) => !pris.has(x.id) && x.compte_id !== dbt.compte_id && x.centimes === -dbt.centimes && Math.abs(joursEntre(dbt.date, x.date)) <= 3 && plausible(dbt, x),
    );
    if (!c) continue;
    pris.add(c.id);
    internes.add(c.id).add(dbt.id);
  }
  return internes;
}

const BANQUES = /\b(BOURSO\w*|BNP|REVOLUT|N26|LCL|CIC|SG|SOCIETE GENERALE|CREDIT AGRICOLE|CA|LA BANQUE POSTALE|LBP|FORTUNEO|HELLO BANK|MONABANQ|NICKEL|LYDIA|SUMERIA|LIVRET|EPARGNE)\b/;

/** Un virement vers (ou depuis) un autre de mes comptes : mon nom deux fois, ou mon nom et une banque. */
export function virementVersSoi(libelle: string, titulaire: string[]): boolean {
  if (titulaire.length < 2) return false;
  const s = libelle.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
  if (!/\bVIR|VIREMENT/.test(s)) return false;
  const mots = s.split(/[^A-Z0-9]+/).filter((m) => m.length >= 4);
  let n = titulaire.filter((t) => mots.some((m) => m === t || (m.length >= 5 && t.startsWith(m)) || (t.length >= 5 && m.startsWith(t)))).length;
  if (BANQUES.test(s)) n++;
  return n >= 2;
}

/* ——— Repérage des rentrées et charges qui reviennent ——— */

function median(v: number[]): number {
  const t = [...v].sort((a, b) => a - b);
  const m = Math.floor(t.length / 2);
  return t.length % 2 ? t[m] : (t[m - 1] + t[m]) / 2;
}

/** Une paie versée en deux fois (acompte puis solde) compte pour une : on regroupe ce qui tombe à 10 jours près. */
function paiesRegroupees(l: BudgetOperation[]): { total: number; date: string; compte_id: string }[] {
  const tri = [...l].sort((a, b) => a.date.localeCompare(b.date));
  const out: { total: number; date: string; compte_id: string; max: number }[] = [];
  for (const o of tri) {
    const g = out[out.length - 1];
    if (g && joursEntre(g.date, o.date) <= 10) {
      g.total += o.centimes;
      if (o.centimes > g.max) {
        g.max = o.centimes;
        g.date = o.date;
        g.compte_id = o.compte_id;
      }
    } else out.push({ total: o.centimes, date: o.date, compte_id: o.compte_id, max: o.centimes });
  }
  return out;
}

export interface Proposition {
  nom: string;
  centimes: number;
  jour: number;
  categorie: string;
  compte_id: string | null;
  marchand: string | null;
  paie: boolean;
}

export function detecterRecurrences(d: DonneesBudget, nomMarchand: (m: string) => string): Proposition[] {
  const ops = d.operations.filter((o) => !o.interne);
  const groupes = new Map<string, BudgetOperation[]>();
  for (const o of ops) {
    const k = `${o.marchand}|${o.centimes > 0 ? '+' : '-'}`;
    groupes.set(k, [...(groupes.get(k) ?? []), o]);
  }
  const props: Proposition[] = [];
  for (const [, l] of groupes) {
    const o0 = l[0];
    const parMoisG = new Map<string, BudgetOperation[]>();
    for (const o of l) parMoisG.set(moisDe(o.date), [...(parMoisG.get(moisDe(o.date)) ?? []), o]);
    const mois = [...parMoisG.keys()].sort();
    const dernier = parMoisG.get(mois[mois.length - 1])!;
    const plusGros = [...dernier].sort((a, b) => Math.abs(b.centimes) - Math.abs(a.centimes))[0];
    const totalMois = (k: string) => parMoisG.get(k)!.reduce((s, o) => s + o.centimes, 0);

    if (o0.centimes > 0) {
      if (o0.categorie !== 'salaire' && o0.categorie !== 'aides') continue;
      const versements = paiesRegroupees(l);
      const mediane = Math.round(median(versements.map((v) => v.total)));
      if (mediane < 5000) continue;
      const recent = versements[versements.length - 1];
      props.push({ nom: o0.categorie === 'salaire' ? 'Paie' : nomMarchand(o0.marchand), centimes: mediane, jour: Number(recent.date.slice(8)), categorie: o0.categorie, compte_id: recent.compte_id, marchand: o0.marchand, paie: false });
      continue;
    }
    const prelevement = l.some((o) => /^Prélèvement/.test(o.libelle));
    const montants = mois.map((k) => -totalMois(k));
    const stable = mois.length >= 2 && Math.max(...montants) <= Math.min(...montants) * 1.2;
    const fixe = ['abonnements', 'logement', 'frais'].includes(o0.categorie);
    if (!(prelevement || (stable && fixe) || (o0.categorie === 'logement' && -plusGros.centimes >= 5000))) continue;
    if (o0.categorie === 'frais' && !l.every((o) => /COTISATION/i.test(o.libelle))) continue;
    props.push({ nom: nomMarchand(o0.marchand), centimes: plusGros.centimes, jour: Number(plusGros.date.slice(8)), categorie: o0.categorie, compte_id: plusGros.compte_id, marchand: o0.marchand, paie: false });
  }
  // La plus grosse paie ouvre le mois.
  const paies = props.filter((p) => p.categorie === 'salaire').sort((a, b) => b.centimes - a.centimes);
  if (paies[0]) paies[0].paie = true;
  else {
    const aide = props.filter((p) => p.centimes > 0).sort((a, b) => b.centimes - a.centimes)[0];
    if (aide) aide.paie = true;
  }
  // Envois à la famille : une enveloppe à la hauteur d'un mois habituel (médiane, pas un mois exceptionnel).
  const parMoisFamille = new Map<string, number>();
  for (const o of ops) if (o.centimes < 0 && o.categorie === 'famille') parMoisFamille.set(moisDe(o.date), (parMoisFamille.get(moisDe(o.date)) ?? 0) - o.centimes);
  if (parMoisFamille.size) {
    const moyenne = median([...parMoisFamille.values()]);
    if (moyenne >= 2000) {
      props.push({ nom: 'Envois à la famille', centimes: -Math.round(moyenne / 1000) * 1000, jour: 1, categorie: 'famille', compte_id: null, marchand: null, paie: false });
    }
  }
  return props.sort((a, b) => b.centimes - a.centimes);
}

/** Marchands encore « Autre » qui reviennent souvent : à ranger une fois pour toutes. */
export function aRanger(d: DonneesBudget): { marchand: string; nb: number; centimes: number }[] {
  const g = new Map<string, { marchand: string; nb: number; centimes: number }>();
  for (const o of d.operations) {
    if (o.interne || o.centimes >= 0 || o.categorie !== 'autre' || o.categorie_fixee || o.source !== 'releve') continue;
    const x = g.get(o.marchand) ?? { marchand: o.marchand, nb: 0, centimes: 0 };
    x.nb++;
    x.centimes -= o.centimes;
    g.set(o.marchand, x);
  }
  return [...g.values()].filter((x) => x.nb >= 2).sort((a, b) => b.centimes - a.centimes).slice(0, 6);
}
