/**
 * Partage d'une Constellation entre deux Capsule (ou plus).
 *
 * - Le lien de partage contient un code (l'adresse sur le serveur) et une clé AES-256.
 *   La clé est après le « # » : un navigateur ne l'envoie jamais au serveur.
 * - Chaque membre dépose sur le serveur un « emplacement » chiffré : la Constellation
 *   telle qu'il la voit. Personne n'écrit chez l'autre, donc rien ne s'écrase côté serveur.
 * - Chacun lit les emplacements des autres et fusionne élément par élément :
 *   la modification la plus récente gagne (updated_at), suppressions douces comprises.
 * - Un élément gardé privé (partage_exclu) part sous forme de « retrait » : sans contenu,
 *   il efface la copie qu'un autre membre aurait déjà reçue.
 */
import { db, type SqlValue } from '../db';
import { decryptBytes, encryptBytes, fromHex, randomHex, toHex } from '../lib/crypto';
import { nowIso, uuid } from '../lib/uuid';
import { httpFetch } from '../platform';
import type { MembrePartage, Partage, Table } from './models';
import { columns, fromRow, insert, list, remove, toSql, update, userId } from './repo';

export const SERVEUR_PARTAGE = 'https://capsule-desktop.pages.dev';
/** Les Constellations partagées se mettent à jour toutes les 30 secondes, app ouverte. */
export const INTERVALLE_PARTAGE = 30_000;

/** Ordre d'écriture : les éléments référencés passent avant ceux qui les citent. */
// Cycle 2 : notes, Journal et fichiers joints suivent le projet. Jusqu'au cycle 4, la version la plus récente gagne.
export const TABLES_PARTAGEES = ['projets', 'personnes', 'liens', 'projet_personnes', 'echeances', 'documents', 'activites', 'taches', 'notes', 'journal', 'fichiers'] as const;
export type TablePartagee = (typeof TABLES_PARTAGEES)[number];
/** Ce qu'on peut garder privé dans une Constellation partagée (le projet lui-même est toujours partagé). */
export const TABLES_EXCLUABLES: readonly TablePartagee[] = ['liens', 'projet_personnes', 'echeances', 'documents', 'activites', 'taches', 'notes', 'journal', 'fichiers'];
const ENFANTS: readonly TablePartagee[] = ['liens', 'projet_personnes', 'echeances', 'documents', 'activites', 'taches', 'notes', 'journal', 'fichiers'];

/** Colonnes propres à chaque ordinateur : jamais envoyées, jamais écrasées. */
const TOUJOURS_LOCAUX = ['user_id', 'partage_de', 'partage_exclu'];
const CHAMPS_LOCAUX: Partial<Record<TablePartagee, string[]>> = {
  projets: ['espace_id'],
  echeances: ['espace_id'],
  liens: ['app_id'],
};

export interface ElementPartage {
  t: TablePartagee;
  id: string;
  maj: string;
  /** Gardé privé par son auteur : à retirer chez les autres. */
  retire?: 1;
  d?: Record<string, unknown>;
}
export interface Emplacement {
  v: 1;
  membre: string;
  nom: string;
  projet: string;
  elements: ElementPartage[];
}

export class PartageError extends Error {
  constructor(
    message: string,
    readonly statut = 0,
  ) {
    super(message);
  }
}

/* ——— Lien, jeton, chiffrement ——— */

export function lienPartage(p: Pick<Partage, 'code' | 'cle'>): string {
  return `${SERVEUR_PARTAGE}/rejoindre/#${p.code}.${p.cle}`;
}

/** Accepte le lien complet ou juste « code.clé ». */
export function lireLien(texte: string): { code: string; cle: string } | null {
  const m = texte.trim().match(/([0-9a-f]{32})\.([0-9a-f]{64})/i);
  return m ? { code: m[1].toLowerCase(), cle: m[2].toLowerCase() } : null;
}

const enc = new TextEncoder();
const dec = new TextDecoder();

/** Jeton d'accès au serveur, dérivé de la clé : le serveur n'apprend jamais la clé. */
export async function jetonDe(cle: string): Promise<string> {
  const data = new Uint8Array([...fromHex(cle), ...enc.encode('capsule-partage-jeton')]);
  return toHex(await crypto.subtle.digest('SHA-256', data));
}

function versBase64(buf: ArrayBuffer): string {
  const b = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}
function depuisBase64(s: string): ArrayBuffer {
  const bin = atob(s);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}

export async function chiffrer(cle: string, em: Emplacement): Promise<string> {
  const { iv, data } = await encryptBytes(cle, enc.encode(JSON.stringify(em)) as Uint8Array<ArrayBuffer>);
  return JSON.stringify({ iv, data: versBase64(data) });
}
export async function dechiffrer(cle: string, texte: string): Promise<Emplacement> {
  const { iv, data } = JSON.parse(texte) as { iv: string; data: string };
  const em = JSON.parse(dec.decode(await decryptBytes(cle, iv, depuisBase64(data)))) as Emplacement;
  if (em.v !== 1 || !Array.isArray(em.elements)) throw new Error('Format inconnu.');
  return em;
}

async function empreinte(texte: string): Promise<string> {
  return toHex(await crypto.subtle.digest('SHA-256', enc.encode(texte)));
}

/* ——— Serveur ——— */

type Transport = (url: string, init?: RequestInit) => Promise<Response>;
let transport: Transport = httpFetch;
/** Pour les tests : remplace le réseau. */
export function setTransportPartage(t: Transport | null) {
  transport = t ?? httpFetch;
}

const RAISONS: Record<string, string> = {
  'non-configure': 'Le serveur de partage n’est pas encore activé.',
  introuvable: 'Ce partage n’existe plus.',
  jeton: 'Ce lien de partage n’est pas valide.',
  complet: 'Ce partage a atteint 20 membres.',
  'trop-gros': 'Cette Constellation est trop volumineuse pour être partagée.',
};

async function appel(methode: string, chemin: string, cle: string, corps?: string): Promise<Record<string, unknown>> {
  let r: Response;
  try {
    r = await transport(`${SERVEUR_PARTAGE}/api/partage/${chemin}`, {
      method: methode,
      headers: { Authorization: `Bearer ${await jetonDe(cle)}`, 'Content-Type': 'application/json' },
      body: corps,
    });
  } catch {
    throw new PartageError('Pas de connexion au serveur de partage.');
  }
  let j: Record<string, unknown> = {};
  try {
    j = (await r.json()) as Record<string, unknown>;
  } catch {
    /* réponse vide */
  }
  if (!r.ok) throw new PartageError(RAISONS[String(j.raison)] ?? `Le serveur de partage a répondu ${r.status}.`, r.status);
  return j;
}

async function lireEmplacements(code: string, cle: string): Promise<Emplacement[]> {
  const j = await appel('GET', code, cle);
  const bruts = (j.emplacements as { membre: string; donnees: string }[]) ?? [];
  const out: Emplacement[] = [];
  for (const b of bruts) {
    try {
      const em = await dechiffrer(cle, b.donnees);
      if (em.membre === b.membre) out.push(em);
    } catch {
      /* emplacement illisible : ignoré */
    }
  }
  return out;
}

/* ——— Lecture locale ——— */

type Ligne = Record<string, unknown> & { id: string; updated_at: string; deleted_at: string | null };

async function lignes(table: TablePartagee, where: string, params: SqlValue[]): Promise<Ligne[]> {
  const rows = await db().select<Record<string, unknown>>(`SELECT * FROM ${table} WHERE user_id = ? AND (${where})`, [userId(), ...params]);
  return rows.map((r) => fromRow(table, r) as unknown as Ligne);
}

function nettoyer(table: TablePartagee, row: Ligne): Record<string, unknown> {
  const out: Record<string, unknown> = { ...row };
  for (const k of [...TOUJOURS_LOCAUX, ...(CHAMPS_LOCAUX[table] ?? [])]) delete out[k];
  return out;
}

/** La Constellation telle que cet ordinateur la voit, prête à être chiffrée. */
export async function construireEmplacement(p: Pick<Partage, 'membre' | 'nom' | 'projet_id'>): Promise<Emplacement> {
  const elements: ElementPartage[] = [];
  const ajouter = (t: TablePartagee, row: Ligne) => {
    if (row.partage_exclu === 1 && !row.partage_de) elements.push({ t, id: row.id, maj: row.updated_at, retire: 1 });
    else elements.push({ t, id: row.id, maj: row.updated_at, d: nettoyer(t, row) });
  };
  for (const row of await lignes('projets', 'id = ?', [p.projet_id])) ajouter('projets', row);
  const personnes = new Set<string>();
  for (const t of ENFANTS) {
    for (const row of await lignes(t, 'projet_id = ?', [p.projet_id])) {
      ajouter(t, row);
      if (t === 'projet_personnes' && !row.deleted_at && (row.partage_exclu !== 1 || row.partage_de)) personnes.add(String(row.personne_id));
    }
  }
  if (personnes.size) {
    const ids = [...personnes];
    for (const row of await lignes('personnes', `id IN (${ids.map(() => '?').join(', ')})`, ids)) ajouter('personnes', row);
  }
  return { v: 1, membre: p.membre, nom: p.nom, projet: p.projet_id, elements };
}

/* ——— Fusion ——— */

async function ligneLocale(table: TablePartagee, id: string): Promise<Ligne | null> {
  const rows = await db().select<Record<string, unknown>>(`SELECT * FROM ${table} WHERE id = ?`, [id]);
  return rows[0] ? (fromRow(table, rows[0]) as unknown as Ligne) : null;
}
async function existe(table: Table, id: unknown): Promise<boolean> {
  if (typeof id !== 'string') return false;
  return (await db().select(`SELECT 1 AS x FROM ${table} WHERE id = ? AND user_id = ?`, [id, userId()])).length > 0;
}

/** Un élément reçu ne peut toucher que la Constellation partagée, jamais le reste de la base. */
async function dansLeProjet(e: ElementPartage, local: Ligne | null, projetId: string): Promise<boolean> {
  if (e.t === 'projets') return e.id === projetId;
  if (e.t === 'personnes') {
    if (!local) return true;
    const liens = await db().select('SELECT 1 AS x FROM projet_personnes WHERE personne_id = ? AND projet_id = ?', [e.id, projetId]);
    return liens.length > 0;
  }
  if (local && local.projet_id !== projetId) return false;
  return e.retire ? !!local : e.d?.projet_id === projetId;
}

async function ecrire(table: TablePartagee, id: string, data: Record<string, unknown>, nouveau: boolean) {
  const cols = await columns(table);
  const keys = Object.keys(data).filter((k) => cols.has(k) && k !== 'id' && data[k] !== undefined);
  const values = keys.map((k) => toSql(table, k, data[k]));
  if (nouveau) {
    const all = ['id', ...keys];
    await db().execute(`INSERT INTO ${table} (${all.join(', ')}) VALUES (${all.map(() => '?').join(', ')})`, [id, ...values]);
  } else {
    await db().execute(`UPDATE ${table} SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`, [...values, id]);
  }
}

async function effacer(table: TablePartagee, id: string) {
  if (table === 'liens') await db().execute('UPDATE activites SET lien_id = NULL WHERE lien_id = ?', [id]);
  await db().execute(`DELETE FROM ${table} WHERE id = ?`, [id]);
}

/**
 * Applique les emplacements des autres membres. Pour chaque élément, la version la plus
 * récente gagne ; une version locale plus récente ou gardée privée n'est jamais écrasée.
 * Renvoie le nombre d'éléments modifiés sur cet ordinateur.
 */
export async function fusionner(p: Pick<Partage, 'membre' | 'projet_id'>, emplacements: Emplacement[]): Promise<number> {
  const meilleurs = new Map<string, { e: ElementPartage; de: string }>();
  for (const em of emplacements) {
    if (em.membre === p.membre) continue;
    for (const e of em.elements) {
      if (!TABLES_PARTAGEES.includes(e.t) || typeof e.id !== 'string' || typeof e.maj !== 'string') continue;
      const k = `${e.t}:${e.id}`;
      const cur = meilleurs.get(k);
      if (!cur || e.maj > cur.e.maj || (e.maj === cur.e.maj && em.membre > cur.de)) meilleurs.set(k, { e, de: em.membre });
    }
  }
  const ordre = [...meilleurs.values()].sort((a, b) => TABLES_PARTAGEES.indexOf(a.e.t) - TABLES_PARTAGEES.indexOf(b.e.t));

  const moi = userId();
  let changements = 0;
  for (const { e, de } of ordre) {
    const local = await ligneLocale(e.t, e.id);
    if (local && local.user_id !== moi) continue;
    if (!(await dansLeProjet(e, local, p.projet_id))) continue;
    if (local && local.partage_exclu === 1 && !local.partage_de) continue;
    if (local && e.maj <= local.updated_at) continue;

    if (e.retire) {
      if (local?.partage_de) {
        await effacer(e.t, e.id);
        changements++;
      }
      continue;
    }
    if (!e.d || (!local && e.d.deleted_at)) continue;

    const data: Record<string, unknown> = { ...e.d, updated_at: e.maj };
    for (const k of [...TOUJOURS_LOCAUX, ...(CHAMPS_LOCAUX[e.t] ?? [])]) delete data[k];
    if (!local) {
      data.user_id = moi;
      data.partage_de = de;
      if (e.t === 'projets') {
        const esp = await db().select<{ id: string }>(
          'SELECT id FROM espaces WHERE user_id = ? AND deleted_at IS NULL ORDER BY ordre ASC, created_at ASC LIMIT 1',
          [moi],
        );
        data.espace_id = esp[0]?.id ?? null;
      }
    }
    // Références vers des éléments absents de cet ordinateur : on les détache.
    if (e.t === 'liens' && data.personne_id && !(await existe('personnes', data.personne_id))) data.personne_id = null;
    if (e.t === 'liens' && !data.projet_id && !data.personne_id) continue;
    if (e.t === 'activites' && data.lien_id && !(await existe('liens', data.lien_id))) data.lien_id = null;
    if (e.t === 'projet_personnes' && !(await existe('personnes', data.personne_id))) continue;
    if (e.t !== 'projets' && e.t !== 'personnes' && !(await existe('projets', data.projet_id))) continue;

    await ecrire(e.t, e.id, data, !local);
    changements++;
  }
  return changements;
}

/* ——— Cycle de vie d'un partage ——— */

export interface ResultatPartage {
  partage: Partage;
  changements: number;
  arrete?: boolean;
}

/** Lit les autres membres, fusionne, puis dépose notre emplacement s'il a changé. */
export async function synchroniserPartage(p: Partage): Promise<ResultatPartage> {
  let emplacements: Emplacement[] = [];
  try {
    emplacements = await lireEmplacements(p.code, p.cle);
  } catch (e) {
    if (e instanceof PartageError && e.statut === 404) {
      if (p.role === 'invite') {
        // Le propriétaire a arrêté le partage : la copie reste ici, en projet normal.
        await remove('partages', p.id);
        return { partage: p, changements: 0, arrete: true };
      }
    } else throw e;
  }

  const changements = await fusionner(p, emplacements);

  const em = await construireEmplacement(p);
  const somme = await empreinte(JSON.stringify(em));
  const present = emplacements.some((x) => x.membre === p.membre);
  if (somme !== p.empreinte || !present) {
    await appel('PUT', `${p.code}/${p.membre}`, p.cle, await chiffrer(p.cle, em));
  }

  const vu = new Map(p.membres.map((m) => [m.membre, m]));
  for (const x of emplacements) if (x.membre !== p.membre) vu.set(x.membre, { membre: x.membre, nom: x.nom, vu: nowIso() });
  const membres: MembrePartage[] = [...vu.values()].filter((m) => emplacements.some((x) => x.membre === m.membre));
  const maj = { membres, empreinte: somme, derniere_synchro: nowIso(), synchro_etat: 'ok' as const, synchro_message: null };
  await update('partages', p.id, maj);
  return { partage: { ...p, ...maj }, changements };
}

let enCours: Promise<{ changements: number; arretes: string[] }> | null = null;

/** Synchronise toutes les Constellations partagées, une seule fois à la fois. */
export function synchroniserPartages(): Promise<{ changements: number; arretes: string[] }> {
  if (enCours) return enCours;
  enCours = (async () => {
    let changements = 0;
    const arretes: string[] = [];
    for (const p of await list('partages')) {
      try {
        const r = await synchroniserPartage(p);
        changements += r.changements;
        if (r.arrete) arretes.push(p.projet_id);
      } catch (e) {
        await update('partages', p.id, { synchro_etat: 'erreur', synchro_message: (e as Error).message });
      }
    }
    return { changements, arretes };
  })().finally(() => {
    enCours = null;
  });
  return enCours;
}

/** Partage la Constellation d'un projet. Renvoie le lien à envoyer. */
export async function creerPartage(projetId: string, nom: string): Promise<Partage> {
  const deja = (await list('partages', 'projet_id = ?', [projetId]))[0];
  if (deja) return deja;
  const p = await insert('partages', {
    projet_id: projetId,
    code: randomHex(16),
    cle: randomHex(32),
    role: 'proprietaire',
    membre: randomHex(16),
    nom: nom.trim() || 'Moi',
    membres: [],
  });
  try {
    return (await synchroniserPartage(p)).partage;
  } catch (e) {
    await db().execute('DELETE FROM partages WHERE id = ?', [p.id]);
    throw e;
  }
}

/** Rejoint une Constellation à partir du lien reçu. Renvoie l'identifiant du projet. */
export async function rejoindrePartage(texte: string, nom: string): Promise<string> {
  const l = lireLien(texte);
  if (!l) throw new PartageError('Ce lien de partage est incomplet. Copie-le en entier.');
  const deja = (await list('partages', 'code = ?', [l.code]))[0];
  if (deja) return deja.projet_id;

  let emplacements: Emplacement[];
  try {
    emplacements = await lireEmplacements(l.code, l.cle);
  } catch (e) {
    if (e instanceof PartageError && e.statut === 404) throw new PartageError('Ce partage n’existe plus. Demande un nouveau lien.', 404);
    throw e;
  }
  const projetId = emplacements.find((x) => x.projet)?.projet;
  if (!projetId) throw new PartageError('Ce lien ne contient aucune Constellation lisible.');
  if (await existe('projets', projetId)) {
    const local = await ligneLocale('projets', projetId);
    if (!local?.partage_de) throw new PartageError('Cette Constellation est déjà la tienne.');
  }

  const membre = randomHex(16);
  await fusionner({ membre, projet_id: projetId }, emplacements);
  if (!(await existe('projets', projetId))) throw new PartageError('Ce partage ne contient plus de projet.');

  const p = await insert('partages', {
    id: uuid(),
    projet_id: projetId,
    code: l.code,
    cle: l.cle,
    role: 'invite',
    membre,
    nom: nom.trim() || 'Invité',
    membres: [],
  });
  await synchroniserPartage(p);
  return projetId;
}

/** Propriétaire : arrête le partage pour tout le monde. Invité : quitte le partage, la copie reste. */
export async function arreterPartage(p: Partage): Promise<void> {
  try {
    await appel('DELETE', p.role === 'proprietaire' ? p.code : `${p.code}/${p.membre}`, p.cle);
  } catch (e) {
    if (!(e instanceof PartageError && e.statut === 404)) throw e;
  }
  await remove('partages', p.id);
}

/** Garde un élément privé (ou le partage de nouveau). La date de modification avance : la décision gagne. */
export async function exclureDuPartage(table: TablePartagee, id: string, exclu: boolean): Promise<void> {
  if (!TABLES_EXCLUABLES.includes(table)) throw new Error('Cet élément ne peut pas être gardé privé.');
  await update(table, id, { partage_exclu: exclu ? 1 : 0 } as never);
}
