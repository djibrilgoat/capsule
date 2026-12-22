import { TABLES, type Table } from './models';
import { getCurrentUser } from './auth';
import { list } from './repo';

/** RGPD : export complet du Noyau en un fichier JSON (sans aucun jeton d'accès). */
export async function exporterDonnees(): Promise<number> {
  const data: Record<string, unknown[]> = {};
  let n = 0;
  for (const t of Object.keys(TABLES) as Table[]) {
    const rows = await list(t);
    data[t] = rows;
    n += rows.length;
  }
  const blob = new Blob(
    [JSON.stringify({ format: 'capsule-export', version: 1, exporte_le: new Date().toISOString(), utilisateur: getCurrentUser()?.prenom, donnees: data }, null, 2)],
    { type: 'application/json' },
  );
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `capsule-export-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return n;
}
