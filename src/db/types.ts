export type SqlValue = string | number | null;

/** Une seule interface pour la base locale, que ce soit SQLCipher (bureau) ou sql.js (navigateur). */
export interface Db {
  /** Exécute une instruction ; renvoie le nombre de lignes touchées. */
  execute(sql: string, params?: SqlValue[]): Promise<number>;
  select<T = Record<string, unknown>>(sql: string, params?: SqlValue[]): Promise<T[]>;
  /** Plusieurs instructions sans paramètres (migrations). */
  batch(sql: string): Promise<void>;
  close(): Promise<void>;
}
