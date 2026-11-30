import { db, type SqlValue } from '../db';
import { nowIso, uuid } from '../lib/uuid';
import { TABLES, type Saisie, type Table, type TableMap } from './models';

/**
 * Accès générique au Noyau : chaque écriture remplit les champs communs
 * (id UUID, user_id, created_at, updated_at) et une suppression est « douce »
 * (deleted_at), pour que la synchronisation future n'ait rien à réécrire.
 */

let currentUserId: string | null = null;
export function setRepoUser(id: string | null) {
  currentUserId = id;
}
export function userId(): string {
  if (!currentUserId) throw new Error('Aucun profil ouvert.');
  return currentUserId;
}

const columnsCache = new Map<string, Set<string>>();
export async function columns(table: Table): Promise<Set<string>> {
  let c = columnsCache.get(table);
  if (!c) {
    const rows = await db().select<{ name: string }>(`PRAGMA table_info(${table})`);
    c = new Set(rows.map((r) => r.name));
    columnsCache.set(table, c);
  }
  return c;
}
export function resetColumnsCache() {
  columnsCache.clear();
}

export function toSql(table: Table, key: string, v: unknown): SqlValue {
  if (v === undefined || v === null) return null;
  if ((TABLES[table].json as readonly string[]).includes(key)) return JSON.stringify(v);
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (typeof v === 'number' || typeof v === 'string') return v;
  return JSON.stringify(v);
}

export function fromRow<T extends Table>(table: T, row: Record<string, unknown>): TableMap[T] {
  const out: Record<string, unknown> = { ...row };
  for (const k of TABLES[table].json as readonly string[]) {
    const raw = out[k];
    if (typeof raw === 'string') {
      try {
        out[k] = JSON.parse(raw);
      } catch {
        out[k] = null;
      }
    }
  }
  return out as unknown as TableMap[T];
}

export async function insert<T extends Table>(
  table: T,
  data: Saisie<TableMap[T]> & { id?: string },
): Promise<TableMap[T]> {
  const cols = await columns(table);
  const now = nowIso();
  const row: Record<string, unknown> = {
    ...data,
    id: data.id ?? uuid(),
    user_id: userId(),
    created_at: now,
    updated_at: now,
    deleted_at: null,
  };
  const keys = Object.keys(row).filter((k) => cols.has(k) && row[k] !== undefined);
  await db().execute(
    `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`,
    keys.map((k) => toSql(table, k, row[k])),
  );
  return (await get(table, row.id as string))!;
}

export async function update<T extends Table>(table: T, id: string, patch: Saisie<TableMap[T]>): Promise<void> {
  const cols = await columns(table);
  const keys = Object.keys(patch).filter(
    (k) => cols.has(k) && !['id', 'user_id', 'created_at'].includes(k) && (patch as Record<string, unknown>)[k] !== undefined,
  );
  const values = keys.map((k) => toSql(table, k, (patch as Record<string, unknown>)[k]));
  await db().execute(
    `UPDATE ${table} SET ${[...keys.map((k) => `${k} = ?`), 'updated_at = ?'].join(', ')} WHERE id = ?`,
    [...values, nowIso(), id],
  );
}

/** Suppression douce : l'objet est marqué, pas effacé. */
export async function remove(table: Table, id: string): Promise<void> {
  const now = nowIso();
  await db().execute(`UPDATE ${table} SET deleted_at = ?, updated_at = ? WHERE id = ?`, [now, now, id]);
}

export async function restore(table: Table, id: string): Promise<void> {
  await db().execute(`UPDATE ${table} SET deleted_at = NULL, updated_at = ? WHERE id = ?`, [nowIso(), id]);
}

export async function get<T extends Table>(table: T, id: string): Promise<TableMap[T] | null> {
  const rows = await db().select<Record<string, unknown>>(`SELECT * FROM ${table} WHERE id = ?`, [id]);
  return rows[0] ? fromRow(table, rows[0]) : null;
}

export async function list<T extends Table>(
  table: T,
  where = '',
  params: SqlValue[] = [],
  order = 'created_at ASC',
): Promise<TableMap[T][]> {
  const rows = await db().select<Record<string, unknown>>(
    `SELECT * FROM ${table} WHERE deleted_at IS NULL AND user_id = ?${where ? ` AND (${where})` : ''} ORDER BY ${order}`,
    [userId(), ...params],
  );
  return rows.map((r) => fromRow(table, r));
}

/* ——— Réglages locaux (clé / valeur) ——— */

export async function getReglage<T>(cle: string, defaut: T): Promise<T> {
  const rows = await db().select<{ valeur: string }>('SELECT valeur FROM reglages WHERE cle = ?', [cle]);
  if (!rows[0]) return defaut;
  try {
    return JSON.parse(rows[0].valeur) as T;
  } catch {
    return defaut;
  }
}

export async function setReglage(cle: string, valeur: unknown): Promise<void> {
  await db().execute(
    'INSERT INTO reglages (cle, valeur, updated_at) VALUES (?, ?, ?) ON CONFLICT(cle) DO UPDATE SET valeur = excluded.valeur, updated_at = excluded.updated_at',
    [cle, JSON.stringify(valeur), nowIso()],
  );
}
