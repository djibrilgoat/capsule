import { invoke } from '../platform';
import type { Db, SqlValue } from './types';

/** Base de l'app de bureau : SQLite chiffrée (SQLCipher) tenue par le cœur Rust. */
export class TauriDb implements Db {
  static async open(name: string, keyHex: string): Promise<TauriDb> {
    await invoke('db_open', { name, keyHex });
    return new TauriDb();
  }
  execute(sql: string, params: SqlValue[] = []) {
    return invoke<number>('db_execute', { sql, params });
  }
  select<T>(sql: string, params: SqlValue[] = []) {
    return invoke<T[]>('db_select', { sql, params });
  }
  batch(sql: string) {
    return invoke<void>('db_batch', { sql });
  }
  close() {
    return invoke<void>('db_close');
  }
}

export const deleteTauriDb = (name: string) => invoke<void>('db_delete', { name });
