/**
 * Grille ↔ fichiers : CSV et Excel (.xlsx), sans service en ligne.
 * Un .xlsx est un dossier compressé de fichiers XML : on le lit et on l'écrit nous-mêmes (fflate).
 */
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import type { DonneesGrille } from '../models';
import { adresse, affichage, Calcul, estErreur, lireAdresse, lireNombre } from './formules';

export const grilleVide = (lignes = 50, colonnes = 10): DonneesGrille => ({ cellules: {}, lignes, colonnes, entete: 1 });

function ajuster(d: DonneesGrille): DonneesGrille {
  let l = 0;
  let c = 0;
  for (const k of Object.keys(d.cellules)) {
    const p = lireAdresse(k);
    if (!p) continue;
    l = Math.max(l, p.ligne + 1);
    c = Math.max(c, p.col + 1);
  }
  return { ...d, lignes: Math.max(d.lignes, l + 20), colonnes: Math.max(d.colonnes, c + 2) };
}

/* ——— CSV ——— */

function decouperLigne(ligne: string, sep: string): string[] {
  const out: string[] = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < ligne.length; i++) {
    const ch = ligne[i];
    if (ch === '"') {
      if (q && ligne[i + 1] === '"') {
        cur += '"';
        i++;
      } else q = !q;
    } else if (ch === sep && !q) {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

/** Lit un CSV (séparateur ; , ou tabulation, repéré tout seul). */
export function lireCsv(texte: string): DonneesGrille {
  const lignes = texte.replace(/^﻿/, '').split(/\r?\n/);
  while (lignes.length && !lignes[lignes.length - 1].trim()) lignes.pop();
  const premiere = lignes[0] ?? '';
  const sep = [';', '\t', ','].sort((a, b) => premiere.split(b).length - premiere.split(a).length)[0];
  const cellules: Record<string, string> = {};
  lignes.forEach((l, i) =>
    decouperLigne(l, sep).forEach((v, j) => {
      if (v.trim()) cellules[adresse(j, i)] = v.trim();
    }),
  );
  return ajuster({ ...grilleVide(0, 0), cellules });
}

/** CSV pour Excel en français : point-virgule, virgule décimale, accents conservés. Les formules donnent leur résultat. */
export function ecrireCsv(d: DonneesGrille): string {
  const calc = new Calcul(d.cellules, d.lignes, d.colonnes);
  const { l, c } = etendue(d);
  const lignes: string[] = [];
  for (let i = 0; i < l; i++) {
    const vals: string[] = [];
    for (let j = 0; j < c; j++) {
      const a = adresse(j, i);
      const brut = d.cellules[a] ?? '';
      let s = brut.startsWith('=') ? affichage(brut, calc.valeur(a)).replace(/ /g, '') : brut;
      if (/[;"\n]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
      vals.push(s);
    }
    lignes.push(vals.join(';'));
  }
  return `﻿${lignes.join('\r\n')}`;
}

function etendue(d: DonneesGrille): { l: number; c: number } {
  let l = 0;
  let c = 0;
  for (const k of Object.keys(d.cellules)) {
    if (!d.cellules[k]) continue;
    const p = lireAdresse(k);
    if (!p) continue;
    l = Math.max(l, p.ligne + 1);
    c = Math.max(c, p.col + 1);
  }
  return { l, c };
}

/* ——— Excel (.xlsx) ——— */

const decoder = (s: string) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&amp;/g, '&');
const echapper = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const textes = (xml: string) => [...xml.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((m) => decoder(m[1])).join('');

/** Fonctions que Grille sait calculer : une formule Excel qui n'utilise qu'elles est gardée, sinon on garde son résultat. */
const CONNUES = new Set(['SUM', 'AVERAGE', 'MIN', 'MAX', 'COUNT', 'COUNTA', 'IF', 'AND', 'OR', 'NOT', 'ROUND', 'ABS', 'CONCAT', 'CONCATENATE', 'SUMIF', 'COUNTIF', 'TODAY']);

/** Lit un .xlsx : une grille par feuille. */
export function lireXlsx(octets: Uint8Array): { nom: string; donnees: DonneesGrille }[] {
  const z = unzipSync(octets);
  const lire = (chemin: string) => (z[chemin] ? strFromU8(z[chemin]) : '');
  const partages = [...lire('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textes(m[1]));
  const rels = new Map([...lire('xl/_rels/workbook.xml.rels').matchAll(/<Relationship\b[^>]*>/g)].map((m) => [m[0].match(/Id="([^"]+)"/)?.[1], m[0].match(/Target="([^"]+)"/)?.[1]]));
  const feuilles = [...lire('xl/workbook.xml').matchAll(/<sheet\b[^>]*>/g)].map((m) => ({
    nom: decoder(m[0].match(/name="([^"]*)"/)?.[1] ?? 'Feuille'),
    cible: rels.get(m[0].match(/r:id="([^"]+)"/)?.[1]) ?? '',
  }));
  const out: { nom: string; donnees: DonneesGrille }[] = [];
  for (const f of feuilles) {
    const chemin = f.cible.startsWith('/') ? f.cible.slice(1) : `xl/${f.cible.replace(/^\.\.\//, '')}`;
    const xml = lire(chemin);
    if (!xml) continue;
    const cellules: Record<string, string> = {};
    for (const m of xml.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = m[1];
      const corps = m[2] ?? '';
      const r = attrs.match(/\br="([A-Z]+\d+)"/)?.[1];
      if (!r) continue;
      const t = attrs.match(/\bt="([^"]+)"/)?.[1];
      const formule = corps.match(/<f[^>]*>([\s\S]*?)<\/f>/)?.[1];
      const v = corps.match(/<v>([\s\S]*?)<\/v>/)?.[1];
      if (formule) {
        const f2 = decoder(formule);
        const fonctions = [...f2.matchAll(/([A-Z][A-Z.]*)\(/g)].map((x) => x[1]);
        if (fonctions.every((fn) => CONNUES.has(fn))) {
          cellules[r] = `=${versGrille(f2)}`;
          continue;
        }
      }
      let valeur = '';
      if (t === 's' && v !== undefined) valeur = partages[Number(v)] ?? '';
      else if (t === 'inlineStr') valeur = textes(corps);
      else if (t === 'b') valeur = v === '1' ? 'VRAI' : 'FAUX';
      else if (t === 'str' || t === 'e') valeur = v ? decoder(v) : '';
      else if (v !== undefined) {
        const n = Number(v);
        valeur = Number.isFinite(n) ? String(Math.round(n * 1e10) / 1e10).replace('.', ',') : v;
      }
      if (valeur) cellules[r] = valeur;
    }
    out.push({ nom: f.nom, donnees: ajuster({ ...grilleVide(0, 0), cellules, listes: listesDe(xml) }) });
  }
  return out;
}

/** Formule Grille → formule Excel : noms anglais, virgules entre arguments, point décimal. */
const VERS_EXCEL: Record<string, string> = {
  SOMME: 'SUM',
  MOYENNE: 'AVERAGE',
  NB: 'COUNT',
  NBVAL: 'COUNTA',
  SI: 'IF',
  ET: 'AND',
  OU: 'OR',
  NON: 'NOT',
  ARRONDI: 'ROUND',
  'SOMME.SI': 'SUMIF',
  'NB.SI': 'COUNTIF',
  AUJOURDHUI: 'TODAY',
};
export function versExcel(f: string): string {
  const francais = f.includes(';') || !f.includes('(');
  let s = '';
  let texte = false;
  for (let i = 0; i < f.length; i++) {
    const ch = f[i];
    if (ch === '"') texte = !texte;
    if (!texte && francais && ch === ',' && /\d/.test(f[i - 1] ?? '') && /\d/.test(f[i + 1] ?? '')) s += '.';
    else if (!texte && ch === ';') s += ',';
    else s += ch;
  }
  return s.replace(/\b([A-Z][A-Z.]*)\(/g, (m, nom: string) => (VERS_EXCEL[nom] ? `${VERS_EXCEL[nom]}(` : m));
}

/** Formule Excel → formule Grille, à la française : SUM(A1:A3,2.5) → SOMME(A1:A3;2,5). */
export function versGrille(f: string): string {
  const inverse = Object.fromEntries(Object.entries(VERS_EXCEL).map(([fr, en]) => [en, fr]));
  let s = '';
  let texte = false;
  for (let i = 0; i < f.length; i++) {
    const ch = f[i];
    if (ch === '"') texte = !texte;
    if (!texte && ch === '.' && /\d/.test(f[i - 1] ?? '') && /\d/.test(f[i + 1] ?? '')) s += ',';
    else if (!texte && ch === ',') s += ';';
    else s += ch;
  }
  return s.replace(/\b([A-Z][A-Z.]*)\(/g, (m, nom: string) => (inverse[nom] ? `${inverse[nom]}(` : m));
}

/** Écrit un .xlsx (une feuille par grille). Les formules restent des formules, avec leur dernier résultat. */
export function ecrireXlsx(grilles: { nom: string; donnees: DonneesGrille }[]): Uint8Array {
  const fichiers: Record<string, Uint8Array> = {};
  const noms = grilles.map((g, i) => (g.nom.replace(/[[\]*?/\\:]/g, ' ').trim().slice(0, 31) || `Feuille ${i + 1}`));
  fichiers['[Content_Types].xml'] = strToU8(
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${grilles
      .map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`)
      .join('')}</Types>`,
  );
  fichiers['_rels/.rels'] = strToU8(
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
  );
  fichiers['xl/workbook.xml'] = strToU8(
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${noms
      .map((n, i) => `<sheet name="${echapper(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
      .join('')}</sheets></workbook>`,
  );
  fichiers['xl/_rels/workbook.xml.rels'] = strToU8(
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${grilles
      .map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`)
      .join('')}<Relationship Id="rId${grilles.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
  );
  // Deux styles : normal, et gras pour la ligne d'en-tête.
  fichiers['xl/styles.xml'] = strToU8(
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf fontId="0"/><xf fontId="1" applyFont="1"/></cellXfs></styleSheet>`,
  );
  grilles.forEach((g, i) => {
    const d = g.donnees;
    const calc = new Calcul(d.cellules, d.lignes, d.colonnes);
    const { l, c } = etendue(d);
    const rows: string[] = [];
    for (let li = 0; li < l; li++) {
      const cells: string[] = [];
      const style = d.entete && li === 0 ? ' s="1"' : '';
      for (let co = 0; co < c; co++) {
        const a = adresse(co, li);
        const brut = d.cellules[a];
        if (!brut) continue;
        if (brut.startsWith('=')) {
          const v = calc.valeur(a);
          const f = `<f>${echapper(versExcel(brut.slice(1)))}</f>`;
          if (typeof v === 'number') cells.push(`<c r="${a}"${style}>${f}<v>${v}</v></c>`);
          else if (typeof v === 'boolean') cells.push(`<c r="${a}"${style} t="b">${f}<v>${v ? 1 : 0}</v></c>`);
          else if (estErreur(v)) cells.push(`<c r="${a}"${style} t="str">${f}<v></v></c>`);
          else cells.push(`<c r="${a}"${style} t="str">${f}<v>${echapper(v)}</v></c>`);
          continue;
        }
        const n = lireNombre(brut);
        if (n !== null) cells.push(`<c r="${a}"${style}><v>${n}</v></c>`);
        else cells.push(`<c r="${a}"${style} t="inlineStr"><is><t xml:space="preserve">${echapper(brut)}</t></is></c>`);
      }
      if (cells.length) rows.push(`<row r="${li + 1}">${cells.join('')}</row>`);
    }
    fichiers[`xl/worksheets/sheet${i + 1}.xml`] = strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows.join('')}</sheetData>${validations(d)}</worksheet>`,
    );
  });
  return zipSync(fichiers);
}

/* ——— Menus déroulants ↔ « validations de données » d'Excel ——— */

/** Les menus d'une grille, regroupés par liste identique (une règle Excel par liste). */
function validations(d: DonneesGrille): string {
  const parListe = new Map<string, string[]>();
  for (const [a, choix] of Object.entries(d.listes ?? {})) {
    const cle = choix.map((c) => c.replace(/[,"]/g, ' ').trim()).join(',');
    if (!cle || cle.length > 250) continue;
    parListe.set(cle, [...(parListe.get(cle) ?? []), a]);
  }
  if (!parListe.size) return '';
  const regles = [...parListe.entries()].map(
    ([cle, cases]) => `<dataValidation type="list" allowBlank="1" showDropDown="0" sqref="${cases.join(' ')}"><formula1>"${echapper(cle)}"</formula1></dataValidation>`,
  );
  return `<dataValidations count="${regles.length}">${regles.join('')}</dataValidations>`;
}

/** Relit les listes de choix d'une feuille Excel (« Liste » dans Données > Validation). */
function listesDe(xml: string): Record<string, string[]> | undefined {
  const listes: Record<string, string[]> = {};
  for (const m of xml.matchAll(/<dataValidation\b([^>]*)>([\s\S]*?)<\/dataValidation>/g)) {
    if (!/type="list"/.test(m[1])) continue;
    const f = decoder(m[2].match(/<formula1>([\s\S]*?)<\/formula1>/)?.[1] ?? '');
    const lit = f.match(/^"(.*)"$/);
    if (!lit) continue; // une liste qui renvoie à une plage d'une autre feuille n'est pas reprise
    const choix = lit[1].split(',').map((x) => x.trim()).filter(Boolean);
    const sqref = m[1].match(/sqref="([^"]+)"/)?.[1] ?? '';
    let n = 0;
    for (const zone of sqref.split(/\s+/)) {
      const [a, b] = zone.split(':');
      const p1 = lireAdresse(a);
      const p2 = lireAdresse(b ?? a);
      if (!p1 || !p2) continue;
      for (let l = p1.ligne; l <= p2.ligne && n < 5000; l++) for (let c = p1.col; c <= p2.col && n < 5000; c++, n++) listes[adresse(c, l)] = choix;
    }
  }
  return Object.keys(listes).length ? listes : undefined;
}
