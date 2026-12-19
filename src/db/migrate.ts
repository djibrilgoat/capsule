import type { Db } from './types';
import m001 from './migrations/001_creation.sql?raw';
import m002 from './migrations/002_objectifs.sql?raw';
import m003 from './migrations/003_controle.sql?raw';
import m004 from './migrations/004_hublots.sql?raw';
import m005 from './migrations/005_partage.sql?raw';
import m006 from './migrations/006_budget.sql?raw';
import m007 from './migrations/007_taches.sql?raw';
import m008 from './migrations/008_priorites.sql?raw';
import m009 from './migrations/009_grilles.sql?raw';
import m010 from './migrations/010_projet_autonome.sql?raw';
import m011 from './migrations/011_rituel.sql?raw';
import m012 from './migrations/012_habitudes.sql?raw';

/** Migrations numérotées, appliquées dans l'ordre, en local comme en ligne. */
export const MIGRATIONS: { version: string; sql: string }[] = [
  { version: '001_creation', sql: m001 },
  { version: '002_objectifs', sql: m002 },
  { version: '003_controle', sql: m003 },
  { version: '004_hublots', sql: m004 },
  { version: '005_partage', sql: m005 },
  { version: '006_budget', sql: m006 },
  { version: '007_taches', sql: m007 },
  { version: '008_priorites', sql: m008 },
  { version: '009_grilles', sql: m009 },
  { version: '010_projet_autonome', sql: m010 },
  { version: '011_rituel', sql: m011 },
  { version: '012_habitudes', sql: m012 },
];

export async function migrate(db: Db): Promise<string[]> {
  await db.batch(
    'CREATE TABLE IF NOT EXISTS schema_migrations (version TEXT PRIMARY KEY, applied_at TEXT NOT NULL);',
  );
  const done = new Set(
    (await db.select<{ version: string }>('SELECT version FROM schema_migrations')).map((r) => r.version),
  );
  const applied: string[] = [];
  for (const m of MIGRATIONS) {
    if (done.has(m.version)) continue;
    await db.batch(m.sql);
    await db.execute('INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)', [
      m.version,
      new Date().toISOString(),
    ]);
    applied.push(m.version);
  }
  return applied;
}
