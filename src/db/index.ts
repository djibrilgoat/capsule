import { isTauri } from '../platform';
import { decryptBytes, encryptBytes } from '../lib/crypto';
import { idbDel, idbGet, idbSet } from '../lib/idb';
import { migrate } from './migrate';
import { SqlJsDb, loadSqlJs } from './sqljs';
import { TauriDb, deleteTauriDb } from './tauri';
import type { Db } from './types';

export type { Db, SqlValue } from './types';

let current: Db | null = null;

export function db(): Db {
  if (!current) throw new Error('Capsule est verrouillée : aucune base ouverte.');
  return current;
}
export const hasDb = () => current !== null;

/** Pour les tests : injecte une base déjà ouverte. */
export function setDb(d: Db | null) {
  current = d;
}

interface Snapshot {
  iv: string;
  data: ArrayBuffer;
}

/**
 * Ouvre (ou crée) la base chiffrée d'un profil local et applique les migrations.
 * Une mauvaise clé échoue ici : c'est ce qui vérifie le mot de passe.
 */
export async function openDb(name: string, keyHex: string): Promise<Db> {
  if (current) await current.close().catch(() => undefined);
  if (isTauri) {
    current = await TauriDb.open(name, keyHex);
  } else {
    const SQL = await loadSqlJs();
    const snap = await idbGet<Snapshot>(`db:${name}`);
    const bytes = snap ? await decryptBytes(keyHex, snap.iv, snap.data) : null;
    current = await SqlJsDb.create(SQL, bytes, async (b) => {
      const copy = new Uint8Array(new ArrayBuffer(b.byteLength));
      copy.set(b);
      await idbSet(`db:${name}`, await encryptBytes(keyHex, copy));
    });
  }
  await migrate(current);
  if (current instanceof SqlJsDb) await current.flush();
  return current;
}

export async function closeDb() {
  if (!current) return;
  const d = current;
  current = null;
  await d.close();
}

export async function deleteDb(name: string) {
  await closeDb();
  if (isTauri) await deleteTauriDb(name);
  else await idbDel(`db:${name}`);
}
