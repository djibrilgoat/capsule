/**
 * Budget : lecture et écriture dans la base locale chiffrée.
 * Les calculs sont dans calcul.ts, la lecture des relevés dans releves.ts.
 */
import { db } from '../../db';
import { nowIso } from '../../lib/uuid';
import type { BudgetCompte, BudgetOperation, BudgetRecurrence } from '../models';
import { getReglage, insert, list, remove, setReglage, update, userId } from '../repo';
import { apparierInternes, jourDe, jourPlus, soldeCompte, virementVersSoi, type DonneesBudget, type Proposition, type Reglages } from './calcul';
import { categoriser, cleMarchand, labelCategorie, nettoyerLibelle, type Categorie } from './categories';
import type { ReleveLu } from './releves';

export interface ReglagesBudget extends Reglages {
  /** Marchand → catégorie, appris quand tu ranges une opération « pour toujours ». */
  regles: Record<string, string>;
  objectifId: string | null;
  /** Mots du nom du titulaire (lus sur les relevés) : repèrent les virements vers soi. */
  titulaire: string[];
  /** Assistant de départ terminé. */
  pret: boolean;
}
export const REGLAGES_DEFAUT: ReglagesBudget = { effort: 3000, vise: null, regles: {}, objectifId: null, pret: false, titulaire: [] };

export async function lireReglages(): Promise<ReglagesBudget> {
  return { ...REGLAGES_DEFAUT, ...(await getReglage<Partial<ReglagesBudget>>('budget', {})) };
}
export async function ecrireReglages(patch: Partial<ReglagesBudget>): Promise<ReglagesBudget> {
  const r = { ...(await lireReglages()), ...patch };
  await setReglage('budget', r);
  return r;
}

export async function chargerBudget(): Promise<DonneesBudget> {
  const [comptes, operations, soldes, recurrences] = await Promise.all([
    list('budget_comptes', '', [], 'ordre ASC, created_at ASC'),
    list('budget_operations', '', [], 'date ASC, created_at ASC'),
    list('budget_soldes', '', [], 'date ASC'),
    list('budget_recurrences', '', [], 'jour ASC'),
  ]);
  return { comptes, operations, soldes, recurrences };
}

export const aujourdhui = () => jourDe(new Date());

/* ——— Comptes ——— */

const NOMS_BANQUE: Record<BudgetCompte['banque'], string> = { bnp: 'BNP', bourso: 'Bourso', autre: 'Compte' };

export async function creerCompte(nom: string, banque: BudgetCompte['banque'] = 'autre', numero: string | null = null, decouvert = 0): Promise<BudgetCompte> {
  const existants = await list('budget_comptes');
  return insert('budget_comptes', { nom, banque, numero, decouvert, quotidien: existants.length ? 0 : 1, ordre: existants.length });
}

/** Le compte de la carte du quotidien : celui des tickets. */
export function compteQuotidien(comptes: BudgetCompte[]): BudgetCompte | null {
  return comptes.find((c) => c.quotidien) ?? comptes[0] ?? null;
}

/* ——— Import d'un relevé ——— */

export interface ResultatImport {
  compte: BudgetCompte;
  nouvelles: number;
  doublons: number;
  ecart: number | null;
  debut: string | null;
  fin: string | null;
  soldeFinal: number | null;
}

/** Empreintes anti-doublon des opérations d'un relevé. */
function empreintes(r: ReleveLu): { op: ReleveLu['operations'][number]; libelle: string; externe: string }[] {
  const vus = new Map<string, number>();
  return r.operations.map((op) => {
    const libelle = nettoyerLibelle(op.libelle);
    const base = `${op.date}|${op.centimes}|${libelle}`;
    const n = (vus.get(base) ?? 0) + 1;
    vus.set(base, n);
    return { op, libelle, externe: `${base}|${n}` };
  });
}

/** Sans numéro de compte (CSV), on reconnaît le compte qui a déjà la plupart de ces opérations. */
async function compteQuiConnait(r: ReleveLu): Promise<BudgetCompte | null> {
  const ids = empreintes(r).map((x) => x.externe);
  if (!ids.length) return null;
  const rows = await db().select<{ compte_id: string; n: number }>(
    `SELECT compte_id, COUNT(*) AS n FROM budget_operations WHERE user_id = ? AND deleted_at IS NULL AND externe_id IN (${ids.map(() => '?').join(', ')}) GROUP BY compte_id ORDER BY n DESC LIMIT 1`,
    [userId(), ...ids],
  );
  if (!rows[0] || rows[0].n < Math.min(ids.length, 3)) return null;
  return (await list('budget_comptes')).find((c) => c.id === rows[0].compte_id) ?? null;
}

async function trouverOuCreerCompte(r: ReleveLu, compteId?: string): Promise<BudgetCompte> {
  const comptes = await list('budget_comptes');
  if (compteId) {
    const c = comptes.find((x) => x.id === compteId);
    if (c) return c;
  }
  const meme =
    comptes.find((c) => r.numero && c.numero === r.numero) ??
    comptes.find((c) => !c.numero && c.banque === r.banque && r.banque !== 'autre') ??
    (await compteQuiConnait(r));
  if (meme) {
    const maj: Partial<BudgetCompte> = {};
    if (!meme.numero && r.numero) maj.numero = r.numero;
    if (r.decouvert != null && r.decouvert !== meme.decouvert) maj.decouvert = r.decouvert;
    if (Object.keys(maj).length) await update('budget_comptes', meme.id, maj);
    return { ...meme, ...maj };
  }
  const nom = r.nom ?? `${NOMS_BANQUE[r.banque]}${r.numero ? ` ••${r.numero}` : ''}`;
  return creerCompte(nom, r.banque, r.numero, r.decouvert ?? 0);
}

/** Range les opérations d'un relevé : sans doublon, catégories et virements internes compris. */
export async function importerReleve(r: ReleveLu, compteId?: string): Promise<ResultatImport> {
  const compte = await trouverOuCreerCompte(r, compteId);
  let reglages = await lireReglages();
  if (r.titulaire?.length) {
    const titulaire = [...new Set([...reglages.titulaire, ...r.titulaire])];
    if (titulaire.length !== reglages.titulaire.length) reglages = await ecrireReglages({ titulaire });
  }
  const existantes = await list('budget_operations', 'compte_id = ?', [compte.id]);
  const deja = new Set(existantes.map((o) => o.externe_id).filter(Boolean));
  let nouvelles = 0;
  let doublons = 0;

  for (const { op: o, libelle, externe } of empreintes(r)) {
    if (deja.has(externe)) {
      doublons++;
      continue;
    }
    const marchand = cleMarchand(libelle);
    await insert('budget_operations', {
      compte_id: compte.id,
      date: o.date,
      centimes: o.centimes,
      libelle,
      marchand,
      categorie: categoriser(o.libelle, o.centimes, reglages.regles, marchand),
      categorie_fixee: 0,
      source: 'releve',
      externe_id: externe,
      interne: 0,
    });
    nouvelles++;
  }

  if (r.debut && r.fin) {
    // Le relevé remplace les écarts de solde et les tickets qu'il explique.
    await db().execute(
      `DELETE FROM budget_operations WHERE user_id = ? AND compte_id = ? AND source = 'ecart' AND date >= ? AND date <= ?`,
      [userId(), compte.id, r.debut, r.fin],
    );
    const tickets = await list('budget_operations', "source = 'ticket' AND date >= ? AND date <= ?", [jourPlus(r.debut, -7), jourPlus(r.fin, 7)]);
    const lues = r.operations.map((o) => {
      const marchand = cleMarchand(nettoyerLibelle(o.libelle));
      return { ...o, marchand, categorie: categoriser(o.libelle, o.centimes, reglages.regles, marchand) };
    });
    const ecartJours = (a: string, b: string) => Math.abs(new Date(a).getTime() - new Date(b).getTime()) / 86_400_000;
    for (const t of tickets) {
      // Même montant à 3 jours près ; ou, pour une paie notée à la main, la vraie paie du même employeur à 7 jours près.
      const meme = lues.some(
        (o) =>
          (o.centimes === t.centimes && ecartJours(o.date, t.date) <= 3) ||
          (t.centimes > 0 && o.centimes > 0 && (o.marchand === t.marchand || o.categorie === t.categorie) && ecartJours(o.date, t.date) <= 7),
      );
      if (meme) {
        await db().execute('DELETE FROM budget_operations WHERE id = ?', [t.id]);
      }
    }
  }

  const soldes = await list('budget_soldes', 'compte_id = ?', [compte.id]);
  const ajouterSolde = async (date: string, centimes: number) => {
    if (soldes.some((s) => s.date === date && s.source === 'releve')) return;
    await insert('budget_soldes', { compte_id: compte.id, date, centimes, source: 'releve' });
  };
  if (r.soldeInitial !== null && r.debut) await ajouterSolde(jourPlus(r.debut, -1), r.soldeInitial);
  if (r.soldeFinal !== null && r.fin) await ajouterSolde(r.fin, r.soldeFinal);
  else if (r.soldeFinal !== null && r.operations.length) await ajouterSolde(r.operations[r.operations.length - 1].date, r.soldeFinal);

  await recalculerInternes();
  if (!reglages.pret) await choisirCompteQuotidien();
  return { compte, nouvelles, doublons, ecart: r.ecart, debut: r.debut, fin: r.fin, soldeFinal: r.soldeFinal };
}

/** Pendant la mise en place : la carte du quotidien est le compte qui paie le plus de courses, snacks et sorties. */
async function choisirCompteQuotidien(): Promise<void> {
  const rows = await db().select<{ compte_id: string; n: number }>(
    `SELECT compte_id, COUNT(*) AS n FROM budget_operations WHERE user_id = ? AND deleted_at IS NULL AND centimes < 0 AND interne = 0
     AND categorie IN ('courses', 'snacks', 'loisirs', 'shopping', 'transport') GROUP BY compte_id ORDER BY n DESC LIMIT 1`,
    [userId()],
  );
  if (!rows[0]) return;
  await db().execute('UPDATE budget_comptes SET quotidien = CASE WHEN id = ? THEN 1 ELSE 0 END WHERE user_id = ?', [rows[0].compte_id, userId()]);
}

/** Repère de nouveau les virements entre mes comptes (sauf ceux rangés à la main). */
export async function recalculerInternes(): Promise<void> {
  const ops = await list('budget_operations');
  const libres = ops.filter((o) => !o.categorie_fixee);
  const { titulaire } = await lireReglages();
  const internes = apparierInternes(libres, titulaire);
  for (const o of libres) if (virementVersSoi(o.libelle, titulaire)) internes.add(o.id);
  for (const o of libres) {
    const v = internes.has(o.id) ? 1 : 0;
    if (o.interne !== v) await db().execute('UPDATE budget_operations SET interne = ?, updated_at = ? WHERE id = ?', [v, nowIso(), o.id]);
  }
}

/* ——— Saisie rapide ——— */

/** « Mon solde » : un seul nombre. L'écart avec ce que Capsule attendait devient une dépense non détaillée. */
export async function pointerSolde(compteId: string, centimes: number): Promise<number> {
  const d = await chargerBudget();
  const jour = aujourdhui();
  const attendu = soldeCompte(compteId, d, jour);
  let ecart = 0;
  if (attendu !== null) {
    ecart = centimes - attendu;
    if (Math.abs(ecart) >= 100) {
      await insert('budget_operations', {
        compte_id: compteId,
        date: jour,
        centimes: ecart,
        libelle: ecart < 0 ? 'Dépenses non détaillées' : 'Rentrée non détaillée',
        marchand: 'ECART',
        categorie: ecart < 0 ? 'autre' : 'revenu',
        categorie_fixee: 0,
        source: 'ecart',
        externe_id: null,
        interne: 0,
      });
    }
  }
  await insert('budget_soldes', { compte_id: compteId, date: jour, centimes, source: 'pointage' });
  return ecart;
}

/** Un ticket : le total, une catégorie. Rien d'autre. */
export async function ajouterTicket(centimes: number, categorie: Categorie, compteId: string, note?: string, projetId: string | null = null): Promise<BudgetOperation> {
  const libelle = note?.trim() || labelCategorie(categorie);
  return insert('budget_operations', {
    compte_id: compteId,
    date: aujourdhui(),
    centimes: -Math.abs(centimes),
    libelle,
    marchand: note?.trim() ? cleMarchand(note) : `TICKET ${categorie.toUpperCase()}`,
    categorie,
    categorie_fixee: 1,
    source: 'ticket',
    externe_id: null,
    interne: 0,
    projet_id: projetId,
  });
}

/**
 * Une rentrée notée à la main (paie, aide, argent reçu). Si elle correspond à une rentrée attendue,
 * elle prend son commerçant : Capsule sait alors que la paie est arrivée, et le relevé la remplacera.
 */
export async function ajouterRentree(centimes: number, categorie: Categorie, compteId: string, projetId: string | null = null): Promise<BudgetOperation> {
  const attendue = (await list('budget_recurrences', 'actif = 1 AND centimes > 0 AND categorie = ?', [categorie])).sort((a, b) => b.paie - a.paie)[0];
  // Première paie notée : Capsule la retient pour les mois suivants (le 1er, modifiable dans « Rentrées et charges »).
  if (categorie === 'salaire' && !attendue && !(await list('budget_recurrences', 'actif = 1 AND paie = 1')).length) {
    await enregistrerRecurrence({ nom: 'Paie', centimes: Math.abs(centimes), jour: 1, categorie: 'salaire', compte_id: compteId, marchand: null, paie: 1 });
  }
  return insert('budget_operations', {
    compte_id: compteId,
    date: aujourdhui(),
    centimes: Math.abs(centimes),
    libelle: attendue?.nom ?? labelCategorie(categorie),
    marchand: attendue?.marchand ?? `TICKET ${categorie.toUpperCase()}`,
    categorie,
    categorie_fixee: 1,
    source: 'ticket',
    externe_id: null,
    interne: 0,
    projet_id: projetId,
  });
}

/** Rattache une dépense ou une rentrée à un projet (ou la détache). */
export async function rattacherAuProjet(opId: string, projetId: string | null): Promise<void> {
  await update('budget_operations', opId, { projet_id: projetId });
}

/** Range une opération. « Toujours » : la règle vaut pour ce marchand, maintenant et à l'avenir. */
export async function rangerOperation(op: Pick<BudgetOperation, 'id' | 'marchand'>, categorie: string, toujours: boolean): Promise<void> {
  await update('budget_operations', op.id, { categorie, categorie_fixee: 1 });
  if (toujours) await rangerMarchand(op.marchand, categorie);
}

export async function rangerMarchand(marchand: string, categorie: string): Promise<void> {
  const r = await lireReglages();
  await ecrireReglages({ regles: { ...r.regles, [marchand]: categorie } });
  await db().execute('UPDATE budget_operations SET categorie = ?, updated_at = ? WHERE user_id = ? AND marchand = ? AND categorie_fixee = 0', [
    categorie,
    nowIso(),
    userId(),
    marchand,
  ]);
}

export async function marquerInterne(id: string, interne: boolean): Promise<void> {
  await update('budget_operations', id, { interne: interne ? 1 : 0, categorie_fixee: 1 });
}

/* ——— Rentrées et charges ——— */

export async function enregistrerPropositions(props: Proposition[]): Promise<void> {
  const existantes = await list('budget_recurrences');
  for (const p of props) {
    if (existantes.some((r) => (p.marchand ? r.marchand === p.marchand : !r.marchand && r.categorie === p.categorie))) continue;
    await insert('budget_recurrences', { nom: p.nom, centimes: p.centimes, jour: p.jour, categorie: p.categorie, compte_id: p.compte_id, marchand: p.marchand, paie: p.paie ? 1 : 0, actif: 1 });
  }
}

export async function enregistrerRecurrence(r: Partial<BudgetRecurrence> & { id?: string }): Promise<void> {
  const data = {
    nom: r.nom ?? 'Sans nom',
    centimes: r.centimes ?? 0,
    jour: Math.min(31, Math.max(1, r.jour ?? 1)),
    categorie: r.categorie ?? 'autre',
    compte_id: r.compte_id ?? null,
    marchand: r.marchand ?? null,
    paie: r.paie ?? 0,
    actif: r.actif ?? 1,
  };
  if (data.paie) await db().execute('UPDATE budget_recurrences SET paie = 0 WHERE user_id = ? AND id != ?', [userId(), r.id ?? '']);
  if (r.id) await update('budget_recurrences', r.id, data);
  else await insert('budget_recurrences', data);
}

export const supprimerRecurrence = (id: string) => remove('budget_recurrences', id);

/** Supprime un compte et tout ce qui le concerne (opérations, soldes). */
export async function supprimerCompte(id: string): Promise<void> {
  const now = nowIso();
  for (const t of ['budget_operations', 'budget_soldes'] as const) {
    await db().execute(`UPDATE ${t} SET deleted_at = ?, updated_at = ? WHERE compte_id = ? AND deleted_at IS NULL`, [now, now, id]);
  }
  await db().execute('UPDATE budget_recurrences SET compte_id = NULL WHERE compte_id = ?', [id]);
  await remove('budget_comptes', id);
}

/** Efface toutes les données du budget (les réglages compris). */
export async function toutEffacer(): Promise<void> {
  for (const t of ['budget_operations', 'budget_soldes', 'budget_recurrences', 'budget_comptes'] as const) {
    await db().execute(`DELETE FROM ${t} WHERE user_id = ?`, [userId()]);
  }
  await setReglage('budget', REGLAGES_DEFAUT);
}
