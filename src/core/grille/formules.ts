/**
 * Moteur de calcul de Grille : cellules, plages, formules à la française ou à l'anglaise.
 * « =SOMME(A1:A5;B2) », « =SUM(A1:A5, B2) », « =SI(B2>100;"cher";"ok") », « =A1*12,5% ».
 * Erreurs lisibles : #DIV/0!, #REF!, #NOM?, #VALEUR!, #CYCLE!.
 */

export type Erreur = { erreur: '#DIV/0!' | '#REF!' | '#NOM?' | '#VALEUR!' | '#CYCLE!' | '#ERREUR!' };
export type Valeur = number | string | boolean | Erreur;
export const estErreur = (v: unknown): v is Erreur => typeof v === 'object' && v !== null && 'erreur' in v;
const err = (e: Erreur['erreur']): Erreur => ({ erreur: e });

/* ——— Adresses ——— */

export function lettre(col: number): string {
  let s = '';
  let n = col + 1;
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}
export function indexColonne(l: string): number {
  let n = 0;
  for (const c of l.toUpperCase()) n = n * 26 + (c.charCodeAt(0) - 64);
  return n - 1;
}
/** (colonne 0, ligne 0) → « A1 ». */
export const adresse = (col: number, ligne: number) => `${lettre(col)}${ligne + 1}`;
export function lireAdresse(a: string): { col: number; ligne: number } | null {
  const m = a.replace(/\$/g, '').toUpperCase().match(/^([A-Z]{1,3})(\d{1,6})$/);
  if (!m) return null;
  return { col: indexColonne(m[1]), ligne: parseInt(m[2], 10) - 1 };
}

/* ——— Nombres écrits comme on les tape ——— */

/** « 1 234,56 », « 12.5 », « 15 € », « -3 », « 12 % » → nombre ; sinon null. */
export function lireNombre(s: string): number | null {
  let t = s.trim().replace(/[  ]/g, ' ');
  if (!t) return null;
  let pourcent = false;
  if (/%$/.test(t)) {
    pourcent = true;
    t = t.slice(0, -1).trim();
  }
  t = t.replace(/\s?€$/, '').replace(/^€\s?/, '').replace(/\s/g, '');
  if (!/^[+-]?(\d+([.,]\d+)?|\d{1,3}(\.\d{3})+(,\d+)?|\d{1,3}(,\d{3})+(\.\d+)?|[.,]\d+)$/.test(t)) return null;
  // En France, la virgule est décimale : « 2,456 » = 2,456. Les séparateurs de milliers ne sont lus
  // comme tels que s'ils ne peuvent pas être autre chose (« 1.234,56 », « 1,234.56 », « 1.234.567 »).
  const sans = t.replace(/^[+-]/, '');
  let norm: string;
  if (/^\d{1,3}(\.\d{3})+,\d+$/.test(sans) || /^\d{1,3}(\.\d{3}){2,}$/.test(sans)) norm = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(,\d{3})+\.\d+$/.test(sans) || /^\d{1,3}(,\d{3}){2,}$/.test(sans)) norm = t.replace(/,/g, '');
  else norm = t.replace(',', '.');
  const n = parseFloat(norm);
  if (!Number.isFinite(n)) return null;
  return pourcent ? n / 100 : n;
}

/* ——— Analyse d'une formule ——— */

type Jeton =
  | { t: 'nb'; v: number }
  | { t: 'txt'; v: string }
  | { t: 'ref'; v: string }
  | { t: 'plage'; a: string; b: string }
  | { t: 'nom'; v: string }
  | { t: 'op'; v: string }
  | { t: '('; v?: undefined }
  | { t: ')'; v?: undefined }
  | { t: 'sep'; v?: undefined };

function decouper(f: string): Jeton[] {
  // Point-virgule présent : séparateur « ; » et virgule décimale. Sinon : séparateur « , » et point décimal.
  const francais = f.includes(';') || !f.includes('(');
  const out: Jeton[] = [];
  let i = 0;
  while (i < f.length) {
    const c = f[i];
    if (c === ' ') {
      i++;
      continue;
    }
    if (c === '"') {
      let j = i + 1;
      let s = '';
      while (j < f.length) {
        if (f[j] === '"' && f[j + 1] === '"') {
          s += '"';
          j += 2;
        } else if (f[j] === '"') break;
        else s += f[j++];
      }
      out.push({ t: 'txt', v: s });
      i = j + 1;
      continue;
    }
    const nb = f.slice(i).match(francais ? /^\d+(,\d+)?/ : /^\d+(\.\d+)?/);
    if (nb && !/^[A-Z]/i.test(f[i])) {
      out.push({ t: 'nb', v: parseFloat(nb[0].replace(',', '.')) });
      i += nb[0].length;
      continue;
    }
    const plage = f.slice(i).match(/^\$?[A-Za-z]{1,3}\$?\d+:\$?[A-Za-z]{1,3}\$?\d+/);
    if (plage) {
      const [a, b] = plage[0].split(':');
      out.push({ t: 'plage', a, b });
      i += plage[0].length;
      continue;
    }
    const mot = f.slice(i).match(/^[A-Za-zÀ-ÿ_$][A-Za-zÀ-ÿ0-9_.$]*/);
    if (mot) {
      const w = mot[0];
      if (lireAdresse(w) && f[i + w.length] !== '(') out.push({ t: 'ref', v: w });
      else out.push({ t: 'nom', v: w.toUpperCase() });
      i += w.length;
      continue;
    }
    const op2 = f.slice(i, i + 2);
    if (op2 === '<=' || op2 === '>=' || op2 === '<>') {
      out.push({ t: 'op', v: op2 });
      i += 2;
      continue;
    }
    if ('+-*/^&=<>%'.includes(c)) {
      out.push({ t: 'op', v: c });
      i++;
      continue;
    }
    if (c === '(' || c === ')') {
      out.push({ t: c });
      i++;
      continue;
    }
    if (c === (francais ? ';' : ',')) {
      out.push({ t: 'sep' });
      i++;
      continue;
    }
    throw new Error('#ERREUR!');
  }
  return out;
}

type Noeud =
  | { k: 'val'; v: Valeur }
  | { k: 'ref'; a: string }
  | { k: 'plage'; a: string; b: string }
  | { k: 'un'; op: string; x: Noeud }
  | { k: 'bin'; op: string; a: Noeud; b: Noeud }
  | { k: 'pct'; x: Noeud }
  | { k: 'fn'; nom: string; args: Noeud[] };

function analyser(jetons: Jeton[]): Noeud {
  let p = 0;
  const voir = () => jetons[p];
  const op = (...ops: string[]) => {
    const j = voir();
    return j?.t === 'op' && ops.includes(j.v);
  };
  const niveaux: string[][] = [['=', '<>', '<', '>', '<=', '>='], ['&'], ['+', '-'], ['*', '/'], ['^']];
  const binaire = (n: number): Noeud => {
    if (n >= niveaux.length) return unaire();
    let g = binaire(n + 1);
    while (op(...niveaux[n])) {
      const o = (jetons[p++] as { v: string }).v;
      g = { k: 'bin', op: o, a: g, b: binaire(n + 1) };
    }
    return g;
  };
  const unaire = (): Noeud => {
    if (op('-', '+')) {
      const o = (jetons[p++] as { v: string }).v;
      return { k: 'un', op: o, x: unaire() };
    }
    let x = primaire();
    while (op('%')) {
      p++;
      x = { k: 'pct', x };
    }
    return x;
  };
  const primaire = (): Noeud => {
    const j = jetons[p++];
    if (!j) throw new Error('#ERREUR!');
    if (j.t === 'nb') return { k: 'val', v: j.v };
    if (j.t === 'txt') return { k: 'val', v: j.v };
    if (j.t === 'ref') return { k: 'ref', a: j.v };
    if (j.t === 'plage') return { k: 'plage', a: j.a, b: j.b };
    if (j.t === '(') {
      const x = binaire(0);
      if (voir()?.t !== ')') throw new Error('#ERREUR!');
      p++;
      return x;
    }
    if (j.t === 'nom') {
      if (j.v === 'VRAI' || j.v === 'TRUE') return { k: 'val', v: true };
      if (j.v === 'FAUX' || j.v === 'FALSE') return { k: 'val', v: false };
      if (voir()?.t !== '(') return { k: 'val', v: err('#NOM?') };
      p++;
      const args: Noeud[] = [];
      if (voir()?.t !== ')') {
        args.push(binaire(0));
        while (voir()?.t === 'sep') {
          p++;
          args.push(binaire(0));
        }
      }
      if (voir()?.t !== ')') throw new Error('#ERREUR!');
      p++;
      return { k: 'fn', nom: j.v, args };
    }
    throw new Error('#ERREUR!');
  };
  const n = binaire(0);
  if (p < jetons.length) throw new Error('#ERREUR!');
  return n;
}

const cache = new Map<string, Noeud | Erreur>();
function compiler(formule: string): Noeud | Erreur {
  let n = cache.get(formule);
  if (!n) {
    try {
      n = analyser(decouper(formule));
    } catch {
      n = err('#ERREUR!');
    }
    if (cache.size > 2000) cache.clear();
    cache.set(formule, n);
  }
  return n;
}

/* ——— Évaluation ——— */

/** Valeur brute d'une cellule non formule : nombre si ça en a l'air, sinon le texte. */
export function valeurBrute(s: string): Valeur {
  if (!s) return '';
  const n = lireNombre(s);
  if (n !== null) return n;
  const u = s.trim().toUpperCase();
  if (u === 'VRAI' || u === 'TRUE') return true;
  if (u === 'FAUX' || u === 'FALSE') return false;
  return s;
}

const enNombre = (v: Valeur): number | Erreur => {
  if (estErreur(v)) return v;
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (v === '') return 0;
  const n = lireNombre(v);
  return n === null ? err('#VALEUR!') : n;
};
const enTexte = (v: Valeur): string => (typeof v === 'number' ? formaterNombre(v) : typeof v === 'boolean' ? (v ? 'VRAI' : 'FAUX') : estErreur(v) ? v.erreur : v);
const vrai = (v: Valeur): boolean | Erreur => {
  if (estErreur(v)) return v;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  return v !== '';
};

/** Critère de SOMME.SI / NB.SI : « >10 », « <>0 », « =Courses », « Courses ». */
function critere(c: Valeur): (v: Valeur) => boolean {
  const s = enTexte(c);
  const m = s.match(/^(<=|>=|<>|<|>|=)?(.*)$/)!;
  const o = m[1] ?? '=';
  const cible = m[2];
  const nb = lireNombre(cible);
  return (v) => {
    if (estErreur(v)) return false;
    if (nb !== null && (typeof v === 'number' || lireNombre(String(v)) !== null)) {
      const x = typeof v === 'number' ? v : lireNombre(String(v))!;
      return o === '=' ? x === nb : o === '<>' ? x !== nb : o === '<' ? x < nb : o === '>' ? x > nb : o === '<=' ? x <= nb : x >= nb;
    }
    const a = enTexte(v).toLowerCase();
    const b = cible.toLowerCase();
    return o === '<>' ? a !== b : o === '=' ? a === b : false;
  };
}

export class Calcul {
  private memo = new Map<string, Valeur>();
  private enCours = new Set<string>();
  constructor(private cellules: Record<string, string>, private lignes: number, private colonnes: number) {}

  valeur(a: string): Valeur {
    const k = a.replace(/\$/g, '').toUpperCase();
    const pos = lireAdresse(k);
    if (!pos || pos.col >= this.colonnes || pos.ligne >= this.lignes + 1000) return err('#REF!');
    const m = this.memo.get(k);
    if (m !== undefined) return m;
    const brut = this.cellules[k] ?? '';
    if (!brut.startsWith('=')) {
      const v = valeurBrute(brut);
      this.memo.set(k, v);
      return v;
    }
    if (this.enCours.has(k)) return err('#CYCLE!');
    this.enCours.add(k);
    const n = compiler(brut.slice(1));
    let v: Valeur = estErreur(n) ? n : this.eval(n);
    if (typeof v === 'number' && !Number.isFinite(v)) v = err('#DIV/0!');
    this.enCours.delete(k);
    this.memo.set(k, v);
    return v;
  }

  private plage(a: string, b: string): Valeur[] {
    const p1 = lireAdresse(a);
    const p2 = lireAdresse(b);
    if (!p1 || !p2) return [err('#REF!')];
    const out: Valeur[] = [];
    for (let l = Math.min(p1.ligne, p2.ligne); l <= Math.max(p1.ligne, p2.ligne); l++)
      for (let c = Math.min(p1.col, p2.col); c <= Math.max(p1.col, p2.col); c++) out.push(this.valeur(adresse(c, l)));
    return out;
  }

  /** Les valeurs d'un argument : une plage s'aplatit. */
  private liste(n: Noeud): Valeur[] {
    return n.k === 'plage' ? this.plage(n.a, n.b) : [this.eval(n)];
  }

  private eval(n: Noeud): Valeur {
    switch (n.k) {
      case 'val':
        return n.v;
      case 'ref':
        return this.valeur(n.a);
      case 'plage':
        return this.plage(n.a, n.b)[0] ?? '';
      case 'pct': {
        const x = enNombre(this.eval(n.x));
        return estErreur(x) ? x : x / 100;
      }
      case 'un': {
        const x = enNombre(this.eval(n.x));
        return estErreur(x) ? x : n.op === '-' ? -x : x;
      }
      case 'bin': {
        const a = this.eval(n.a);
        const b = this.eval(n.b);
        if (estErreur(a)) return a;
        if (estErreur(b)) return b;
        if (n.op === '&') return enTexte(a) + enTexte(b);
        if (['=', '<>', '<', '>', '<=', '>='].includes(n.op)) {
          const na = typeof a === 'number' ? a : null;
          const nb = typeof b === 'number' ? b : null;
          const x: number | string = na !== null && nb !== null ? na : enTexte(a).toLowerCase();
          const y: number | string = na !== null && nb !== null ? nb : enTexte(b).toLowerCase();
          return n.op === '=' ? x === y : n.op === '<>' ? x !== y : n.op === '<' ? x < y : n.op === '>' ? x > y : n.op === '<=' ? x <= y : x >= y;
        }
        const x = enNombre(a);
        const y = enNombre(b);
        if (estErreur(x)) return x;
        if (estErreur(y)) return y;
        if (n.op === '+') return x + y;
        if (n.op === '-') return x - y;
        if (n.op === '*') return x * y;
        if (n.op === '/') return y === 0 ? err('#DIV/0!') : x / y;
        if (n.op === '^') return x ** y;
        return err('#ERREUR!');
      }
      case 'fn':
        return this.fonction(n.nom, n.args);
    }
  }

  private nombres(args: Noeud[]): number[] | Erreur {
    const out: number[] = [];
    for (const a of args) {
      for (const v of this.liste(a)) {
        if (estErreur(v)) return v;
        // Dans une plage, le texte est ignoré (comme dans Excel) ; un nombre tapé en texte compte.
        if (typeof v === 'number') out.push(v);
        else if (typeof v === 'string' && v && a.k !== 'plage') {
          const x = lireNombre(v);
          if (x === null) return err('#VALEUR!');
          out.push(x);
        } else if (typeof v === 'boolean' && a.k !== 'plage') out.push(v ? 1 : 0);
      }
    }
    return out;
  }

  private fonction(nom: string, args: Noeud[]): Valeur {
    const f = ALIAS[nom] ?? nom;
    const nbs = () => this.nombres(args);
    switch (f) {
      case 'SOMME': {
        const l = nbs();
        return estErreur(l) ? l : l.reduce((s, x) => s + x, 0);
      }
      case 'MOYENNE': {
        const l = nbs();
        if (estErreur(l)) return l;
        return l.length ? l.reduce((s, x) => s + x, 0) / l.length : err('#DIV/0!');
      }
      case 'MIN':
      case 'MAX': {
        const l = nbs();
        if (estErreur(l)) return l;
        return l.length ? (f === 'MIN' ? Math.min(...l) : Math.max(...l)) : 0;
      }
      case 'NB': {
        const l = nbs();
        return estErreur(l) ? l : l.length;
      }
      case 'NBVAL':
        return args.flatMap((a) => this.liste(a)).filter((v) => v !== '').length;
      case 'SI': {
        if (args.length < 2) return err('#VALEUR!');
        const c = vrai(this.eval(args[0]));
        if (estErreur(c)) return c;
        return c ? this.eval(args[1]) : args[2] ? this.eval(args[2]) : false;
      }
      case 'ET':
      case 'OU': {
        const l = args.flatMap((a) => this.liste(a)).map(vrai);
        const e = l.find(estErreur);
        if (e) return e;
        return f === 'ET' ? l.every(Boolean) : l.some(Boolean);
      }
      case 'NON': {
        const c = vrai(this.eval(args[0]));
        return estErreur(c) ? c : !c;
      }
      case 'ARRONDI': {
        const x = enNombre(this.eval(args[0]));
        const d = args[1] ? enNombre(this.eval(args[1])) : 0;
        if (estErreur(x)) return x;
        if (estErreur(d)) return d;
        const k = 10 ** d;
        return Math.round(x * k) / k;
      }
      case 'ABS': {
        const x = enNombre(this.eval(args[0]));
        return estErreur(x) ? x : Math.abs(x);
      }
      case 'CONCAT':
        return args
          .flatMap((a) => this.liste(a))
          .map(enTexte)
          .join('');
      case 'SOMME.SI':
      case 'NB.SI': {
        if (args.length < 2 || args[0].k !== 'plage') return err('#VALEUR!');
        const zone = this.liste(args[0]);
        const test = critere(this.eval(args[1]));
        if (f === 'NB.SI') return zone.filter(test).length;
        const somme = args[2] && args[2].k === 'plage' ? this.liste(args[2]) : zone;
        return zone.reduce<number>((s, v, i) => (test(v) && typeof somme[i] === 'number' ? s + (somme[i] as number) : s), 0);
      }
      case 'AUJOURDHUI':
        return new Date().toLocaleDateString('fr-FR');
      default:
        return err('#NOM?');
    }
  }
}

const ALIAS: Record<string, string> = {
  SUM: 'SOMME',
  AVERAGE: 'MOYENNE',
  COUNT: 'NB',
  COUNTA: 'NBVAL',
  IF: 'SI',
  AND: 'ET',
  OR: 'OU',
  NOT: 'NON',
  ROUND: 'ARRONDI',
  CONCATENER: 'CONCAT',
  CONCATENATE: 'CONCAT',
  SUMIF: 'SOMME.SI',
  COUNTIF: 'NB.SI',
  TODAY: 'AUJOURDHUI',
  "AUJOURD'HUI": 'AUJOURDHUI',
};

/** Les fonctions proposées dans l'aide de la barre de formule. */
export const FONCTIONS = ['SOMME', 'MOYENNE', 'MIN', 'MAX', 'NB', 'NBVAL', 'SI', 'ET', 'OU', 'NON', 'ARRONDI', 'ABS', 'CONCAT', 'SOMME.SI', 'NB.SI', 'AUJOURDHUI'];

/* ——— Affichage ——— */

export function formaterNombre(n: number): string {
  const arrondi = Math.round(n * 1e9) / 1e9;
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 10 }).format(arrondi).replace(/[  ]/g, ' ');
}

/** Ce qu'affiche la cellule : le résultat d'une formule (mis en forme), sinon ce qu'on a tapé. */
export function affichage(brut: string, v: Valeur): string {
  if (!brut.startsWith('=')) return brut;
  if (estErreur(v)) return v.erreur;
  if (typeof v === 'number') return formaterNombre(v);
  if (typeof v === 'boolean') return v ? 'VRAI' : 'FAUX';
  return v;
}
