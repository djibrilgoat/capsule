import { norm } from '../../lib/format';
import type { DocumentStatut } from '../models';
import { ConnecteurError, trouverProjet, type Connecteur, type DocumentExterne } from './types';

/**
 * Facturation : le MVP lit un tableur publié en CSV (Google Sheets, export Abby, Indy, Freebe…).
 * Colonnes reconnues : numéro, client/projet, montant, statut, date, échéance.
 */

export function parseCsv(text: string): string[][] {
  const sep = (text.split('\n')[0].match(/;/g)?.length ?? 0) > (text.split('\n')[0].match(/,/g)?.length ?? 0) ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      if (row.some((x) => x.trim() !== '')) rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim() !== '')) rows.push(row);
  return rows;
}

export function parseMontant(s: string): number | null {
  const t = s.replace(/[^\d,.-]/g, '');
  if (!t) return null;
  // 1 800,50 / 1.800,50 / 1800.50
  const normalise = t.includes(',') && (!t.includes('.') || t.lastIndexOf(',') > t.lastIndexOf('.'))
    ? t.replace(/\./g, '').replace(',', '.')
    : t.replace(/,/g, '');
  const n = Number(normalise);
  return Number.isFinite(n) ? n : null;
}

export function parseDateFr(s: string): string | null {
  const t = s.trim();
  if (!t) return null;
  const fr = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/);
  if (fr) {
    const y = fr[3].length === 2 ? 2000 + Number(fr[3]) : Number(fr[3]);
    return new Date(y, Number(fr[2]) - 1, Number(fr[1]), 12).toISOString();
  }
  const d = new Date(t);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function statutDepuis(s: string): DocumentStatut {
  const t = norm(s);
  if (/impay|retard|relance/.test(t)) return 'impaye';
  if (/pay|regl|encaiss|paid/.test(t)) return 'paye';
  if (/envoy|attente|emis|sent|due/.test(t)) return 'envoye';
  if (/annul|avoir/.test(t)) return 'annule';
  return 'brouillon';
}

const COLONNES: Record<string, RegExp> = {
  numero: /^(n°|no|num|numero|facture|reference|ref)/,
  client: /^(client|projet|societe|destinataire|customer)/,
  montant: /(montant|total|ttc|ht|amount|prix)/,
  statut: /^(statut|etat|status|paiement)/,
  date: /^(date|emise|emission|cree)/,
  echeance: /(echeance|due|limite)/,
};

export const csvFactures: Connecteur = {
  id: 'csv-factures',
  nom: 'Factures (tableur CSV)',
  categorie: 'facturation',
  description: 'Lis tes factures depuis un tableur publié en CSV : Google Sheets, export Abby, Indy ou Freebe.',
  apporte: "Devis, factures, objectifs de chiffre d'affaires",
  champs: [
    {
      id: 'url',
      label: 'Adresse du CSV publié',
      type: 'secret',
      placeholder: 'https://docs.google.com/spreadsheets/d/e/…/pub?output=csv',
      aide: 'Google Sheets : Fichier → Partager → Publier sur le Web → format CSV. Colonnes attendues : numéro, client, montant, statut, date.',
      requis: true,
    },
  ],
  async synchroniser(ctx) {
    const url = (await ctx.secret('url'))?.trim();
    if (!url) throw new ConnecteurError('Adresse du tableur manquante.');
    const res = await ctx.fetch(url);
    if (!res.ok) throw new ConnecteurError(`Le tableur a répondu ${res.status}.`);
    const rows = parseCsv(await res.text());
    if (rows.length < 2) throw new ConnecteurError('Le tableur est vide.');
    const head = rows[0].map((h) => norm(h).trim());
    const col: Record<string, number> = {};
    for (const [k, re] of Object.entries(COLONNES)) {
      const i = head.findIndex((h, idx) => re.test(h) && !Object.values(col).includes(idx));
      if (i >= 0) col[k] = i;
    }
    if (col.montant === undefined) throw new ConnecteurError('Colonne « montant » introuvable dans le tableur.');
    const documents: DocumentExterne[] = [];
    rows.slice(1).forEach((r, i) => {
      const montant = parseMontant(r[col.montant] ?? '');
      if (montant === null) return;
      const numero = col.numero !== undefined ? r[col.numero]?.trim() || null : null;
      const client = col.client !== undefined ? r[col.client]?.trim() ?? '' : '';
      const projet = trouverProjet(`${client} ${numero ?? ''}`, ctx.projets);
      documents.push({
        externe_id: numero ?? `ligne-${i + 2}`,
        titre: numero ? `Facture ${numero}${client ? ` · ${client}` : ''}` : `Facture${client ? ` · ${client}` : ''}`,
        type: 'facture',
        numero,
        montant,
        statut: col.statut !== undefined ? statutDepuis(r[col.statut] ?? '') : 'envoye',
        date: col.date !== undefined ? parseDateFr(r[col.date] ?? '') : null,
        echeance: col.echeance !== undefined ? parseDateFr(r[col.echeance] ?? '') : null,
        url: null,
        projet_id: projet?.id ?? null,
      });
    });
    return { documents, message: `${documents.length} facture${documents.length > 1 ? 's' : ''}` };
  },
};
