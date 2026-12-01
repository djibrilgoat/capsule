/**
 * Lecture des relevés bancaires (PDF BNP Paribas, Boursobank, et CSV de n'importe quelle banque).
 * Tout se passe dans l'app : le fichier n'est envoyé nulle part.
 *
 * Le PDF arrive ici déjà découpé en lignes de « morceaux » positionnés (voir pdf.ts) :
 * la colonne d'un montant (Débit ou Crédit) se lit à sa position sous l'en-tête.
 */

export interface Morceau {
  x: number;
  w: number;
  s: string;
}
export interface LignePdf {
  y: number;
  m: Morceau[];
}

export interface OperationLue {
  date: string; // AAAA-MM-JJ
  libelle: string; // libellé brut, lignes de suite comprises
  centimes: number; // négatif = débit
}
export interface ReleveLu {
  banque: 'bnp' | 'bourso' | 'autre';
  numero: string | null;
  debut: string | null;
  fin: string | null;
  soldeInitial: number | null;
  soldeFinal: number | null;
  operations: OperationLue[];
  /** Solde final lu moins (solde initial + opérations) : 0 = relevé lu sans erreur. */
  ecart: number | null;
  /** Découvert autorisé indiqué sur le relevé (centimes), s'il y figure. */
  decouvert?: number | null;
  /** Mots du nom du titulaire, pour reconnaître les virements vers soi-même. */
  titulaire?: string[];
  /** Nom proposé pour un nouveau compte (ex. nom du fichier CSV). */
  nom?: string;
}

function titulaireDe(lignes: LignePdf[]): string[] {
  for (const l of lignes) {
    const t = sansAccents(texteLigne(l)).toUpperCase().trim();
    const m = t.match(/^(MONSIEUR|MADAME|MADEMOISELLE|MLLE|MME|MR|M\.?)\s+([A-Z' -]{5,})$/);
    if (m) return m[2].split(/[\s'-]+/).filter((x) => x.length >= 3);
  }
  return [];
}

function decouvertAutorise(texte: string): number | null {
  const m = sansAccents(texte).match(/autorisation de (?:debit|decouvert)[^\n]*?: ?(\d{1,3}(?:[  .]\d{3})*,\d{2}) ?euros/i);
  return m ? centimesDe(m[1]) : null;
}

const MOIS: Record<string, number> = {
  janvier: 1, fevrier: 2, mars: 3, avril: 4, mai: 5, juin: 6, juillet: 7, aout: 8, septembre: 9, octobre: 10, novembre: 11, decembre: 12,
};
const sansAccents = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
const pad = (n: number) => String(n).padStart(2, '0');
const iso = (a: number, m: number, j: number) => `${a}-${pad(m)}-${pad(j)}`;

const MONTANT = /^-?\d{1,3}(?:[  .]\d{3})*,\d{2}$/;
/** « 1 234,56 » → 123456 centimes. */
export function centimesDe(s: string): number {
  const propre = s.replace(/[  .]/g, '').replace(',', '.');
  return Math.round(parseFloat(propre) * 100);
}

const texteLigne = (l: LignePdf) => l.m.map((x) => x.s).join(' ');
const centre = (m: Morceau) => m.x + m.w / 2;

function periode(texte: string): { debut: string; fin: string } | null {
  const t = sansAccents(texte).toLowerCase();
  const num = t.match(/du (\d{2})\/(\d{2})\/(\d{4}) au (\d{2})\/(\d{2})\/(\d{4})/);
  if (num) return { debut: iso(+num[3], +num[2], +num[1]), fin: iso(+num[6], +num[5], +num[4]) };
  const lettres = t.match(/du (\d{1,2}) ([a-z]+) (\d{4}) au (\d{1,2}) ([a-z]+) (\d{4})/);
  if (lettres && MOIS[lettres[2]] && MOIS[lettres[5]]) {
    return { debut: iso(+lettres[3], MOIS[lettres[2]], +lettres[1]), fin: iso(+lettres[6], MOIS[lettres[5]], +lettres[4]) };
  }
  return null;
}

function numeroDeCompte(texte: string): string | null {
  const iban = texte.replace(/I\.B\.A\.N\./g, 'IBAN').match(/FR\d{2}(?:\s?[0-9A-Z]{4}){5}\s?[0-9A-Z]{3}/);
  if (!iban) return null;
  const compact = iban[0].replace(/\s/g, '');
  return compact.slice(14, 25).slice(-4);
}

/** Lit un relevé PDF déjà découpé en lignes, page par page. */
export function lireReleve(pages: LignePdf[][]): ReleveLu {
  const toutes = pages.flat();
  const texte = toutes.map(texteLigne).join('\n');
  const banque = /BNP PARIBAS/i.test(texte) ? 'bnp' : /BOURSO/i.test(texte) ? 'bourso' : 'autre';
  const per = periode(texte);
  const operations: OperationLue[] = [];
  let soldeInitial: number | null = null;
  let soldeFinal: number | null = null;

  const dateCourte = /^\d{2}\.\d{2}$/;
  const dateLongue = /^\d{2}\/\d{2}\/\d{4}$/;
  const annee = (mois: number) => {
    if (!per) return new Date().getFullYear();
    const [ad, md] = per.debut.split('-').map(Number);
    const af = Number(per.fin.slice(0, 4));
    return mois >= md || ad === af ? ad : af;
  };

  for (const lignes of pages) {
    const tri = [...lignes].sort((a, b) => b.y - a.y);
    const entete = tri.find((l) => l.m.some((x) => /^D[ée]bit$/i.test(x.s)) && l.m.some((x) => /^Cr[ée]dit$/i.test(x.s)));
    if (!entete) continue;
    const debit = entete.m.find((x) => /^D[ée]bit$/i.test(x.s))!;
    const credit = entete.m.find((x) => /^Cr[ée]dit$/i.test(x.s))!;
    const valeur = entete.m.find((x) => /^Valeur$/i.test(x.s));
    const limiteLibelle = (valeur?.x ?? debit.x - 60) - 8;
    const debutMontants = (valeur ? valeur.x + valeur.w : debit.x - 40) + 10;
    const signe = (m: Morceau) => (Math.abs(centre(m) - centre(debit)) < Math.abs(centre(m) - centre(credit)) ? -1 : 1);
    const montants = (l: LignePdf) => l.m.filter((x) => x.x >= debutMontants && MONTANT.test(x.s.trim()));

    let derniere: OperationLue | null = null;
    let colLibelle: number | null = null;
    for (const l of tri) {
      if (l.y >= entete.y) continue;
      const t = texteLigne(l);
      if (/SOLDE/i.test(t)) {
        const ms = montants(l);
        if (ms.length) {
          // Le premier solde (avant toute opération) ouvre le relevé, le dernier le ferme.
          const v = ms.reduce((s, m) => s + signe(m) * centimesDe(m.s), 0);
          if (soldeInitial === null && operations.length === 0) soldeInitial = v;
          else soldeFinal = v;
        }
        derniere = null;
        continue;
      }
      if (/^TOTAL DES OP/i.test(t)) {
        derniere = null;
        continue;
      }
      const premier = l.m[0];
      const estDate = dateCourte.test(premier.s) || dateLongue.test(premier.s);
      if (estDate && premier.x < limiteLibelle - 100) {
        const ms = montants(l);
        if (!ms.length) continue;
        let date: string;
        if (dateLongue.test(premier.s)) {
          const [j, m, a] = premier.s.split('/').map(Number);
          date = iso(a, m, j);
        } else {
          const [j, m] = premier.s.split('.').map(Number);
          date = iso(annee(m), m, j);
        }
        const libelle = l.m
          .filter((x) => x !== premier && x.x < limiteLibelle)
          .map((x) => x.s)
          .join(' ')
          .trim();
        colLibelle = l.m.find((x) => x !== premier)?.x ?? null;
        derniere = { date, libelle, centimes: signe(ms[ms.length - 1]) * centimesDe(ms[ms.length - 1].s) };
        operations.push(derniere);
        continue;
      }
      // Ligne de suite (BNP) : même colonne que le libellé, sans date ni montant.
      if (derniere && colLibelle !== null && Math.abs(premier.x - colLibelle) <= 12 && !montants(l).length) {
        derniere.libelle += ` ${l.m.filter((x) => x.x < limiteLibelle).map((x) => x.s).join(' ')}`;
      } else {
        derniere = null;
      }
    }
  }

  const somme = operations.reduce((s, o) => s + o.centimes, 0);
  const ecart = soldeInitial !== null && soldeFinal !== null ? soldeFinal - (soldeInitial + somme) : null;
  return {
    banque,
    numero: numeroDeCompte(texte),
    debut: per?.debut ?? operations[0]?.date ?? null,
    fin: per?.fin ?? operations[operations.length - 1]?.date ?? null,
    soldeInitial,
    soldeFinal,
    operations,
    ecart,
    decouvert: decouvertAutorise(texte),
    titulaire: titulaireDe(toutes),
  };
}

/* ——— CSV (export de l'app bancaire) ——— */

function decouper(ligne: string, sep: string): string[] {
  const out: string[] = [];
  let cur = '';
  let guillemets = false;
  for (let i = 0; i < ligne.length; i++) {
    const c = ligne[i];
    if (c === '"') {
      if (guillemets && ligne[i + 1] === '"') {
        cur += '"';
        i++;
      } else guillemets = !guillemets;
    } else if (c === sep && !guillemets) {
      out.push(cur);
      cur = '';
    } else cur += c;
  }
  out.push(cur);
  return out.map((x) => x.trim());
}

function dateCsv(s: string): string | null {
  const t = s.trim();
  let m = t.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = t.match(/^(\d{2})[/.-](\d{2})[/.-](\d{2,4})$/);
  if (m) return iso(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2], +m[1]);
  return null;
}
function montantCsv(s: string): number | null {
  const t = s.replace(/[€\s  ]/g, '').replace(/^\+/, '');
  if (!t) return null;
  const v = /,\d{1,2}$/.test(t) ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  const n = parseFloat(v);
  return Number.isFinite(n) ? Math.round(n * 100) : null;
}

/** Lit un export CSV : repère seul les colonnes date, libellé, montant (ou débit et crédit). */
export function lireCsv(texte: string): ReleveLu {
  const lignes = texte.replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim());
  const vide: ReleveLu = { banque: 'autre', numero: null, debut: null, fin: null, soldeInitial: null, soldeFinal: null, operations: [], ecart: null };
  if (lignes.length < 2) return vide;
  const sep = [';', '\t', ','].sort((a, b) => lignes[0].split(b).length - lignes[0].split(a).length)[0];
  const iEntete = lignes.findIndex((l) => /date/i.test(l) && /(montant|amount|d[ée]bit|cr[ée]dit)/i.test(l));
  if (iEntete < 0) return vide;
  const cols = decouper(lignes[iEntete], sep).map((c) => sansAccents(c).toLowerCase().replace(/^"|"$/g, ''));
  const trouve = (re: RegExp) => cols.findIndex((c) => re.test(c));
  const cDate = trouve(/^date ?(op|de l.?op|operation)?/);
  const cLib = [trouve(/libelle (operation|complet)/), trouve(/^(label|libelle|description|intitule)/), trouve(/libelle/)].find((i) => i >= 0) ?? -1;
  const cMontant = trouve(/^(montant|amount)/);
  const cDebit = trouve(/^debit/);
  const cCredit = trouve(/^credit/);
  const cSolde = trouve(/(accountbalance|solde)/);
  const operations: OperationLue[] = [];
  let soldeFinal: number | null = null;
  for (const l of lignes.slice(iEntete + 1)) {
    const v = decouper(l, sep);
    const date = dateCsv(v[cDate] ?? '');
    if (!date) continue;
    let c: number | null = null;
    if (cMontant >= 0) c = montantCsv(v[cMontant] ?? '');
    else {
      const d = montantCsv(v[cDebit] ?? '');
      const cr = montantCsv(v[cCredit] ?? '');
      c = (cr ?? 0) - Math.abs(d ?? 0);
    }
    if (c === null || c === 0) continue;
    operations.push({ date, libelle: (v[cLib] ?? '').replace(/\s+/g, ' ').trim() || 'Opération', centimes: c });
    if (cSolde >= 0 && soldeFinal === null) soldeFinal = montantCsv(v[cSolde] ?? '');
  }
  operations.sort((a, b) => a.date.localeCompare(b.date));
  const banque = /bourso/i.test(texte) ? 'bourso' : /bnp/i.test(texte) ? 'bnp' : 'autre';
  return {
    banque,
    numero: null,
    debut: operations[0]?.date ?? null,
    fin: operations[operations.length - 1]?.date ?? null,
    soldeInitial: null,
    soldeFinal,
    operations,
    ecart: null,
  };
}
