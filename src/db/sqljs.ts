import type { Database, SqlJsStatic } from 'sql.js';
import type { Db, SqlValue } from './types';

/**
 * Base du mode navigateur : SQLite compilé en WebAssembly (sql.js).
 * Le même SQL et les mêmes migrations que l'app de bureau.
 * `persist` reçoit l'instantané binaire après chaque écriture (chiffré par l'appelant).
 */
export class SqlJsDb implements Db {
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private db: Database,
    private persist?: (bytes: Uint8Array) => Promise<void>,
  ) {}

  static async create(SQL: SqlJsStatic, bytes?: Uint8Array | null, persist?: (b: Uint8Array) => Promise<void>) {
    const db = bytes ? new SQL.Database(bytes) : new SQL.Database();
    db.run('PRAGMA foreign_keys = ON;');
    return new SqlJsDb(db, persist);
  }

  private schedule() {
    if (!this.persist) return;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), 250);
  }

  async flush() {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.persist) await this.persist(this.db.export());
  }

  async execute(sql: string, params: SqlValue[] = []): Promise<number> {
    this.db.run(sql, params);
    const n = this.db.getRowsModified();
    this.schedule();
    return n;
  }

  async select<T>(sql: string, params: SqlValue[] = []): Promise<T[]> {
    const stmt = this.db.prepare(sql);
    try {
      stmt.bind(params);
      const rows: T[] = [];
      while (stmt.step()) rows.push(stmt.getAsObject() as T);
      return rows;
    } finally {
      stmt.free();
    }
  }

  async batch(sql: string): Promise<void> {
    this.db.exec(sql);
    this.schedule();
  }

  async close(): Promise<void> {
    await this.flush();
    this.db.close();
  }
}

let sqlPromise: Promise<SqlJsStatic> | null = null;

/** Charge le moteur WebAssembly une seule fois (navigateur). */
export function loadSqlJs(): Promise<SqlJsStatic> {
  if (!sqlPromise) {
    sqlPromise = (async () => {
      const [{ default: init }, { default: wasmUrl }] = await Promise.all([
        import('sql.js'),
        import('sql.js/dist/sql-wasm.wasm?url'),
      ]);
      return init({ locateFile: () => wasmUrl });
    })();
  }
  return sqlPromise;
}
