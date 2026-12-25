/**
 * Import ponctuel d'un projet : un export Notion (CSV ou Markdown), Trello (JSON) ou un CSV.
 * On importe une fois, sans connexion permanente. Rien ne quitte l'ordinateur.
 * Export : les tâches en CSV et les notes en Markdown, lisibles par l'import (aller-retour sans perte).
 */
import type { CaseTache, Note, Personne, Projet, StatutTache, Tache, Tete } from './models';
import { insert, list } from './repo';
import { ETAPES } from './projets';
import { lireDuree } from './taches';

export interface TacheImport {
  titre: string;
  statut: StatutTache;
  responsable: string | null;
  debut: string | null;
  echeance: string | null;
  description: string | null;
  priorite: number;
  cases: CaseTache[];
  /** En minutes ; absente : une heure, comme une tâche ajoutée à la main. */
  duree?: number | null;
  tete?: Tete | null;
}
export interface ImportPrepare {
  source: 'notion-csv' | 'notion-md' | 'trello' | 'csv' | 'markdown';
  nomProjet: string;
  taches: TacheImport[];
  notes: { titre: string; contenu: string }[];
  personnes: string[];
  /** Colonnes ou champs lus mais sans place dans Capsule : on les garde dans la description. */
  ignores: string[];
}

/* ---------- CSV ---------- */

/** Le texte d'un fichier, accents compris : Excel enregistre souvent ses CSV en Windows-1252 et non en UTF-8. */
export function decoderTexte(octets: ArrayBuffer): string {
  const b = new Uint8Array(octets);
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(b);
  } catch {
    return new TextDecoder('windows-1252').decode(b);
  }
}

/** CSV complet : guillemets, guillemets doublés, retours à la ligne dans une cellule, séparateur repéré tout seul. */
export function lireCsvBrut(texte: string): string[][] {
  const t = texte.replace(/^﻿/, '');
  const premiere = t.split(/\r?\n/, 1)[0] ?? '';
  const sep = [',', ';', '\t'].sort((a, b) => premiere.split(b).length - premiere.split(a).length)[0];
  const lignes: string[][] = [];
  let ligne: string[] = [];
  let cell = '';
  let guillemets = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (guillemets) {
      if (c === '"' && t[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') guillemets = false;
      else cell += c;
    } else if (c === '"' && cell === '') guillemets = true;
    else if (c === sep) {
      ligne.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      ligne.push(cell);
      lignes.push(ligne);
      ligne = [];
      cell = '';
    } else cell += c;
  }
  if (cell !== '' || ligne.length) {
    ligne.push(cell);
    lignes.push(ligne);
  }
  return lignes.filter((l) => l.some((x) => x.trim()));
}

export function ecrireCsvBrut(lignes: string[][]): string {
  const echapper = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  return `﻿${lignes.map((l) => l.map(echapper).join(',')).join('\r\n')}\r\n`;
}

const sansAccent = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

const COLONNES: Record<keyof TacheImport | 'projet', RegExp> = {
  titre: /^(name|nom|title|titre|taches?|tasks?|mes taches|nom de la tache|task name|card name|carte|intitule|action|actions)$/,
  statut: /^(status|statut|etat|state|list|liste|colonne|stage)$/,
  responsable: /^(assign|assignee|assignees|assigned to|responsable|person|personne|owner|members|membres|qui)$/,
  debut: /^(start|start date|debut|date de debut|commence le)$/,
  echeance: /^(due|due date|date|deadline|echeance|date d['’]echeance|date limite|date de fin|fin|a finir avant le|pour le|end date)$/,
  description: /^(description|desc|notes|details|contenu|content)$/,
  priorite: /^(priority|priorite|importance)$/,
  cases: /^(checklist|cases|sous-taches|subtasks|cases a cocher)$/,
  projet: /^(projet|project|board)$/,
  duree: /^(duree|duree estimee|temps|temps estime|estimation|duration|estimate|taille|size)$/,
  tete: /^(tete|energie|energy)$/,
};

/** « 45 min », « 1 h 30 », « 90 », ou une taille S, M, L. */
export function dureeDepuis(texte: string | null | undefined): number | null {
  const s = (texte ?? '').trim();
  const taille = { s: 15, m: 60, l: 180 }[s.toLowerCase()];
  return taille ?? lireDuree(s);
}

/**
 * Une liste sans ligne de titres : la première ligne est déjà une tâche.
 * On devine alors les colonnes d'après ce qu'elles contiennent.
 */
function enteteDevinee(lignes: string[][]): string[] | null {
  const premiere = lignes[0] ?? [];
  if (premiere.some((h) => Object.values(COLONNES).some((r) => r.test(sansAccent(h))))) return null;
  const largeur = Math.max(...lignes.map((l) => l.length));
  const estStatut = (x: string) => /^(a faire|en cours|bloquee?|faite?|termine|to ?do|doing|in progress|done|not started)$/.test(sansAccent(x));
  const estPriorite = (x: string) => /^(haute|moyenne|basse|high|medium|low|urgent)$/.test(sansAccent(x));
  // Plusieurs colonnes au nom inconnu : c'est une ligne de titres, sauf si elle contient déjà une date ou un statut.
  if (largeur > 1 && !premiere.some((x) => dateDepuis(x) || estStatut(x) || estPriorite(x))) return null;
  const pris = new Set<string>();
  return Array.from({ length: largeur }, (_, i) => {
    const valeurs = lignes.map((l) => (l[i] ?? '').trim()).filter(Boolean);
    const tous = (f: (x: string) => unknown) => valeurs.length > 0 && valeurs.every((x) => !!f(x));
    const genre = tous(dateDepuis) ? 'echeance' : tous(estStatut) ? 'statut' : tous(estPriorite) ? 'priorite' : pris.has('titre') ? 'description' : 'titre';
    if (pris.has(genre)) return `colonne ${i + 1}`;
    pris.add(genre);
    return genre;
  });
}

export function statutDepuis(texte: string | null | undefined): StatutTache {
  const s = sansAccent(texte ?? '');
  if (/not started|pas commence|non commence|^a faire|to ?do|backlog/.test(s)) return 'a_faire';
  if (/^(done|fait|faite|termine|terminee|complete|completed|fini|finie|livre|ok|x|true|oui|yes)$/.test(s) || /\b(done|termin|complet|fini)/.test(s)) return 'faite';
  if (/bloqu|block|attente|waiting|on hold/.test(s)) return 'bloquee';
  if (/en cours|in progress|doing|progress|wip|commence|started|review|relecture/.test(s)) return 'en_cours';
  return 'a_faire';
}

export function prioriteDepuis(texte: string | null | undefined): number {
  const s = sansAccent(texte ?? '');
  if (/haute|high|urgent|elevee|p1|critique|3/.test(s)) return 3;
  if (/basse|low|faible|p3|1/.test(s)) return 1;
  return 2;
}

const MOIS: Record<string, number> = {
  january: 1, jan: 1, janvier: 1, janv: 1, february: 2, feb: 2, fevrier: 2, fevr: 2, fev: 2, march: 3, mar: 3, mars: 3,
  april: 4, apr: 4, avril: 4, avr: 4, may: 5, mai: 5, june: 6, jun: 6, juin: 6, july: 7, jul: 7, juillet: 7, juil: 7,
  august: 8, aug: 8, aout: 8, september: 9, sep: 9, sept: 9, septembre: 9, october: 10, oct: 10, octobre: 10,
  november: 11, nov: 11, novembre: 11, december: 12, dec: 12, decembre: 12,
};
const pad = (n: number) => String(n).padStart(2, '0');

/** Une date d'export (« 2026-12-19 », « 19/12/2026 », « December 19, 2026 », « 19 déc. 2026 ») → AAAA-MM-JJ. */
export function dateDepuis(texte: string | null | undefined): string | null {
  // Notion écrit les périodes « début → fin » : on garde le début ici.
  const s = sansAccent((texte ?? '').split(/→|->/)[0]).replace(/\(.*?\)/g, '').trim();
  if (!s) return null;
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${pad(+m[2])}-${pad(+m[3])}`;
  m = s.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{2,4})/);
  if (m) {
    // Jour d'abord, sauf quand c'est impossible : « 12/25/2026 » est une date américaine.
    const [jour, mois] = +m[2] > 12 ? [+m[2], +m[1]] : [+m[1], +m[2]];
    if (jour < 1 || jour > 31 || mois < 1 || mois > 12) return null;
    return `${m[3].length === 2 ? `20${m[3]}` : m[3]}-${pad(mois)}-${pad(jour)}`;
  }
  m = s.match(/^([a-z]+)\.?\s+(\d{1,2}),?\s+(\d{4})/);
  if (m && MOIS[m[1]]) return `${m[3]}-${pad(MOIS[m[1]])}-${pad(+m[2])}`;
  m = s.match(/^(\d{1,2})(?:er)?\s+([a-z]+)\.?\s+(\d{4})/);
  if (m && MOIS[m[2]]) return `${m[3]}-${pad(MOIS[m[2]])}-${pad(+m[1])}`;
  return null;
}

/** « [x] Maquette | [ ] Tests » : les cases d'une tâche dans une seule cellule. */
export function casesDepuis(texte: string | null | undefined): CaseTache[] {
  return (texte ?? '')
    .split(/\s*\|\s*|\n/)
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => {
      const m = x.match(/^[-*]?\s*\[( |x|X)\]\s*(.+)$/);
      return m ? { texte: m[2].trim(), fait: m[1] !== ' ' } : { texte: x, fait: false };
    });
}
export const casesVersTexte = (c: CaseTache[]) => c.map((x) => `[${x.fait ? 'x' : ' '}] ${x.texte}`).join(' | ');

export function depuisCsv(texte: string, nomFichier = 'Projet importé'): ImportPrepare {
  // Excel ajoute parfois une ligne « sep=; » tout en haut.
  let lignes = lireCsvBrut(texte.replace(/^\uFEFF?sep=.\r?\n/i, ''));
  // Une simple liste, une tâche par ligne : une virgule dans une phrase n'est pas une colonne.
  if (lignes[0]?.length === 1) lignes = lignes.map((l) => [l.join(',')]);
  const devinee = lignes.length ? enteteDevinee(lignes) : null;
  if (devinee) lignes.unshift(devinee);
  const entete = (lignes[0] ?? []).map((h) => sansAccent(h.replace(/^﻿/, '')));
  const col = (k: keyof typeof COLONNES) => entete.findIndex((h) => COLONNES[k].test(h));
  const ix = {
    titre: col('titre') >= 0 ? col('titre') : 0,
    statut: col('statut'),
    responsable: col('responsable'),
    debut: col('debut'),
    echeance: col('echeance'),
    description: col('description'),
    priorite: col('priorite'),
    cases: col('cases'),
    projet: col('projet'),
    duree: col('duree'),
    tete: col('tete'),
  };
  // Aucune colonne « Titre » reconnue : la première colonne inconnue porte le nom de la tâche.
  if (col('titre') < 0) {
    const prises = new Set(Object.entries(ix).filter(([k]) => k !== 'titre').map(([, i]) => i));
    ix.titre = Math.max(0, entete.findIndex((_, i) => !prises.has(i)));
  }
  const connus = new Set(Object.values(ix).filter((i) => i >= 0));
  const autres = entete.map((h, i) => ({ h: (lignes[0] ?? [])[i]?.trim() ?? h, i })).filter((x) => !connus.has(x.i) && x.h);
  const v = (l: string[], i: number) => (i >= 0 ? (l[i] ?? '').trim() : '');
  const personnes = new Set<string>();
  const taches: TacheImport[] = [];
  let nomProjet = '';
  for (const l of lignes.slice(1)) {
    const titre = v(l, ix.titre);
    if (!titre) continue;
    // Plusieurs responsables (« Léa, Sami ») : le premier porte la tâche.
    const resp = v(l, ix.responsable).split(/\s*,\s*/)[0] || null;
    if (resp) personnes.add(resp);
    if (!nomProjet && v(l, ix.projet)) nomProjet = v(l, ix.projet);
    const plus = autres.map((a) => (v(l, a.i) ? `${a.h} : ${v(l, a.i)}` : '')).filter(Boolean);
    const echeanceBrute = v(l, ix.echeance);
    const echeance = dateDepuis(/→|->/.test(echeanceBrute) ? echeanceBrute.split(/→|->/)[1] : echeanceBrute);
    const dureeBrute = v(l, ix.duree);
    const duree = dureeDepuis(dureeBrute);
    // Une date ou une durée illisible reste écrite dans la description : rien ne se perd en silence.
    if (echeanceBrute && !echeance) plus.push(`Échéance : ${echeanceBrute}`);
    if (dureeBrute && !duree) plus.push(`Durée : ${dureeBrute}`);
    const desc = [v(l, ix.description), ...plus].filter(Boolean).join('\n');
    taches.push({
      titre,
      statut: statutDepuis(v(l, ix.statut)),
      responsable: resp,
      debut: dateDepuis(v(l, ix.debut)) ?? (ix.debut < 0 && /→|->/.test(echeanceBrute) ? dateDepuis(echeanceBrute) : null),
      echeance,
      description: desc || null,
      priorite: prioriteDepuis(v(l, ix.priorite)),
      cases: casesDepuis(v(l, ix.cases)),
      duree,
      tete: /pleine|full/i.test(v(l, ix.tete)) ? 'pleine' : /vide|empty/i.test(v(l, ix.tete)) ? 'vide' : null,
    });
  }
  const notion = entete.some((h) => /^(assign|status|tags|created time|last edited time)$/.test(h));
  return {
    source: notion ? 'notion-csv' : 'csv',
    nomProjet: nomProjet || nomDepuisFichier(nomFichier),
    taches,
    notes: [],
    personnes: [...personnes],
    ignores: autres.map((a) => a.h),
  };
}

/** Notion ajoute un identifiant au nom des fichiers exportés : « Mon projet 1a2b3c….csv ». */
export function nomDepuisFichier(nom: string): string {
  return (
    nom
      .replace(/\.[a-z0-9]+$/i, '')
      .replace(/\s+[0-9a-f]{32}$/i, '')
      .replace(/[_-]+/g, ' ')
      .trim() || 'Projet importé'
  );
}

/* ---------- Markdown (page Notion) ---------- */

/** Marque posée par l'export de Capsule entre deux pages : l'import les sépare de nouveau. */
const MARQUE_PAGE = '<!-- page Capsule -->';

export function depuisMarkdown(texte: string, nomFichier = 'Notes'): ImportPrepare {
  if (texte.includes(MARQUE_PAGE)) {
    const pages = texte
      .split(MARQUE_PAGE)
      .map((x) => x.trim())
      .filter(Boolean)
      .map((x) => depuisMarkdown(x, nomFichier).notes[0]);
    return { source: 'markdown', nomProjet: nomDepuisFichier(nomFichier), taches: [], notes: pages, personnes: [], ignores: [] };
  }
  const t = texte.replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  const h1 = t.match(/^#\s+(.+)$/m);
  const titre = h1?.[1].trim() || nomDepuisFichier(nomFichier);
  // Notion met le titre en « # » tout en haut : il devient le titre de la page, pas son contenu.
  const contenu = h1 && t.trimStart().startsWith(h1[0]) ? t.trimStart().slice(h1[0].length).replace(/^\n+/, '') : t;
  const notion = /^[A-Za-zÀ-ÿ ]+:\s.+$/m.test(contenu.split('\n\n')[0] ?? '') || /\s[0-9a-f]{32}\.md$/i.test(nomFichier);
  return { source: notion ? 'notion-md' : 'markdown', nomProjet: titre, taches: [], notes: [{ titre, contenu: contenu.trimEnd() + '\n' }], personnes: [], ignores: [] };
}

/* ---------- Trello (JSON) ---------- */

interface TrelloExport {
  name?: string;
  lists?: { id: string; name: string; closed?: boolean }[];
  cards?: { id: string; name: string; desc?: string; idList: string; due?: string | null; start?: string | null; dueComplete?: boolean; closed?: boolean; idMembers?: string[]; pos?: number; labels?: { name?: string; color?: string }[] }[];
  checklists?: { id: string; idCard: string; name?: string; checkItems?: { name: string; state: string; pos?: number }[] }[];
  members?: { id: string; fullName?: string; username?: string }[];
}

export function depuisTrello(texte: string): ImportPrepare {
  const j = JSON.parse(texte) as TrelloExport;
  if (!Array.isArray(j.cards) || !Array.isArray(j.lists)) throw new Error('Ce fichier JSON n’est pas un export de tableau Trello.');
  const listes = new Map(j.lists.map((l) => [l.id, l]));
  const membres = new Map((j.members ?? []).map((m) => [m.id, m.fullName || m.username || 'Membre']));
  const personnes = new Set<string>();
  // Dans l'ordre du tableau : colonne par colonne, puis de haut en bas.
  const rang = new Map(j.lists.map((l, i) => [l.id, i]));
  const cartes = j.cards
    .map((c, i) => ({ c, i }))
    .filter(({ c }) => !c.closed && !listes.get(c.idList)?.closed)
    .sort((a, b) => (rang.get(a.c.idList) ?? 0) - (rang.get(b.c.idList) ?? 0) || (a.c.pos ?? a.i) - (b.c.pos ?? b.i))
    .map(({ c }) => c);
  const taches: TacheImport[] = cartes.map((c) => {
    const liste = listes.get(c.idList)?.name ?? '';
    const resp = c.idMembers?.length ? membres.get(c.idMembers[0]) ?? null : null;
    if (resp) personnes.add(resp);
    const cases = (j.checklists ?? [])
      .filter((k) => k.idCard === c.id)
      .flatMap((k) => [...(k.checkItems ?? [])].sort((a, b) => (a.pos ?? 0) - (b.pos ?? 0)).map((i) => ({ texte: i.name, fait: i.state === 'complete' })));
    const etiquettes = (c.labels ?? []).map((l) => l.name).filter(Boolean);
    const statut = c.dueComplete ? 'faite' : statutDepuis(liste);
    return {
      titre: c.name.trim(),
      statut,
      responsable: resp,
      debut: c.start ? c.start.slice(0, 10) : null,
      echeance: c.due ? c.due.slice(0, 10) : null,
      description: [c.desc?.trim(), statut === 'a_faire' && liste && !/a faire|to ?do|backlog|idees?/i.test(sansAccent(liste)) ? `Liste Trello : ${liste}` : '', etiquettes.length ? `Étiquettes : ${etiquettes.join(', ')}` : '']
        .filter(Boolean)
        .join('\n') || null,
      priorite: etiquettes.some((e) => /urgent|haute|high|important/i.test(e!)) ? 3 : 2,
      cases,
    };
  });
  return { source: 'trello', nomProjet: j.name?.trim() || 'Tableau Trello', taches, notes: [], personnes: [...personnes], ignores: [] };
}

/** Lit un fichier d'export, quel qu'il soit. */
export function preparerImport(nomFichier: string, texte: string): ImportPrepare {
  const ext = nomFichier.toLowerCase().split('.').pop();
  if (ext === 'json') return depuisTrello(texte);
  if (ext === 'md' || ext === 'markdown' || ext === 'txt') return depuisMarkdown(texte, nomFichier);
  if (ext === 'csv' || ext === 'tsv') return depuisCsv(texte, nomFichier);
  if (/^(xlsx?|ods|numbers)$/.test(ext ?? '')) throw new Error('Enregistre d’abord ce tableau en CSV (Fichier, Enregistrer sous, CSV), puis dépose-le ici.');
  throw new Error('Capsule lit les exports CSV, Markdown (.md) et Trello (.json).');
}

/** Plusieurs fichiers (un export Notion contient le CSV de la base et les pages en .md) : on les réunit. */
export function fusionnerImports(liste: ImportPrepare[]): ImportPrepare {
  const avecTaches = liste.find((x) => x.taches.length);
  return {
    source: avecTaches?.source ?? liste[0]?.source ?? 'csv',
    nomProjet: avecTaches?.nomProjet ?? liste[0]?.nomProjet ?? 'Projet importé',
    taches: liste.flatMap((x) => x.taches),
    notes: liste.flatMap((x) => x.notes),
    personnes: [...new Set(liste.flatMap((x) => x.personnes))],
    ignores: [...new Set(liste.flatMap((x) => x.ignores))],
  };
}

/** Les tâches du fichier déjà dans le projet : même titre et même échéance. Réimporter un fichier ne crée pas de doublon. */
export function separerDoublons(taches: TacheImport[], existantes: Pick<Tache, 'titre' | 'echeance'>[]): { nouvelles: TacheImport[]; doublons: number } {
  const cle = (t: { titre: string; echeance: string | null }) => `${sansAccent(t.titre)}|${t.echeance ?? ''}`;
  const deja = new Set(existantes.map(cle));
  const nouvelles = taches.filter((t) => !deja.has(cle(t)));
  return { nouvelles, doublons: taches.length - nouvelles.length };
}

/** Écrit l'import dans un projet (nouveau ou existant). Les personnes rejoignent l'Équipage du projet. */
export async function importer(prep: ImportPrepare, projetId: string | null): Promise<{ projet: Projet; taches: number; notes: number; personnes: number; doublons: number }> {
  const projet =
    (projetId ? (await list('projets', 'id = ?', [projetId]))[0] : null) ??
    (await insert('projets', {
      nom: prep.nomProjet,
      type: 'perso',
      espace_id: null,
      etapes: ETAPES.perso,
      etape_courante: 0,
      echeance: null,
      statut: 'actif',
      mots_cles: [],
      description: null,
      passages: {},
    }));
  const personnes = await list('personnes');
  const liens = await list('projet_personnes', 'projet_id = ?', [projet.id]);
  const parNom = new Map<string, Personne>();
  let nouvelles = 0;
  for (const nom of prep.personnes) {
    let p = personnes.find((x) => sansAccent(x.nom) === sansAccent(nom));
    if (!p) {
      p = await insert('personnes', { nom, role: 'camarade', contact: null });
      nouvelles++;
    }
    if (!liens.some((l) => l.personne_id === p!.id)) await insert('projet_personnes', { projet_id: projet.id, personne_id: p.id });
    parNom.set(nom, p);
  }
  const existantes = await list('taches', 'projet_id = ?', [projet.id]);
  let position = existantes.reduce((m, t) => Math.max(m, t.position ?? 0), 0);
  const { nouvelles: aCreer, doublons } = separerDoublons(prep.taches, existantes);
  for (const [i, t] of aCreer.entries()) {
    const fait = t.statut === 'faite';
    await insert('taches', {
      titre: t.titre,
      projet_id: projet.id,
      fait: fait ? 1 : 0,
      // Une tâche déjà faite avant l'import ne compte pas comme faite aujourd'hui.
      fait_le: null,
      echeance: t.echeance,
      duree: t.duree ?? 60,
      tete: t.tete ?? null,
      ordre: existantes.length + i,
      reporte_au: null,
      priorite: t.priorite,
      statut: t.statut,
      responsable_id: t.responsable ? parNom.get(t.responsable)?.id ?? null : null,
      debut: t.debut,
      description: t.description,
      cases: t.cases,
      position: ++position,
    });
  }
  const pages = await list('notes', 'projet_id = ?', [projet.id]);
  for (const [i, n] of prep.notes.entries()) await insert('notes', { projet_id: projet.id, titre: n.titre, contenu: n.contenu, ordre: pages.length + i });
  return { projet, taches: aCreer.length, notes: prep.notes.length, personnes: nouvelles, doublons };
}

/* ---------- Export ---------- */

export const ENTETE_EXPORT = ['Titre', 'Statut', 'Responsable', 'Début', 'Échéance', 'Priorité', 'Description', 'Cases', 'Projet', 'Durée', 'Tête'];

/** Un fichier d'exemple à remplir dans Excel ou Google Sheets. */
export function modeleCsv(): string {
  return ecrireCsvBrut([
    ['Titre', 'Statut', 'Échéance', 'Priorité', 'Durée', 'Responsable', 'Description'],
    ['Écrire à 5 étudiants', 'À faire', '15/01/2027', 'Haute', '15 min', '', 'Leur demander un quart d’heure d’appel'],
    ['Préparer la maquette', 'En cours', '20/01/2027', 'Moyenne', '1 h 30', '', ''],
  ]);
}
const LIBELLE_STATUT: Record<StatutTache, string> = { a_faire: 'À faire', en_cours: 'En cours', bloquee: 'Bloquée', faite: 'Faite' };
const LIBELLE_PRIO: Record<number, string> = { 1: 'Basse', 2: 'Moyenne', 3: 'Haute' };

export function tachesVersCsv(taches: Tache[], projets: Projet[], personnes: Personne[]): string {
  const lignes = taches.map((t) => [
    t.titre,
    LIBELLE_STATUT[t.fait ? 'faite' : t.statut ?? 'a_faire'],
    personnes.find((p) => p.id === t.responsable_id)?.nom ?? '',
    t.debut ?? '',
    t.echeance ?? '',
    LIBELLE_PRIO[t.priorite ?? 2] ?? 'Moyenne',
    t.description ?? '',
    casesVersTexte(t.cases ?? []),
    projets.find((p) => p.id === t.projet_id)?.nom ?? '',
    t.duree ? `${t.duree} min` : '',
    t.tete ?? '',
  ]);
  return ecrireCsvBrut([ENTETE_EXPORT, ...lignes]);
}

/** Une page seule ressort telle quelle ; plusieurs pages ressortent l'une après l'autre, chacune sous son titre. */
export function notesVersMarkdown(notes: Note[]): string {
  if (notes.length === 1) return `# ${notes[0].titre}\n\n${notes[0].contenu.trim()}\n`;
  return notes.map((n) => `${MARQUE_PAGE}\n# ${n.titre}\n\n${n.contenu.trim()}\n`).join('\n');
}

export function telecharger(nom: string, contenu: string, type: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([contenu], { type }));
  a.download = nom;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

export const nomDeFichier = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 _-]+/gi, '')
    .trim()
    .replace(/\s+/g, '-')
    .toLowerCase() || 'projet';
