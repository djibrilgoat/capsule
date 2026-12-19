/**
 * Import d'un fichier .ics (emploi du temps de l'ENT, export d'un agenda) : les événements
 * deviennent des échéances, une seule fois. Rien n'est synchronisé ensuite ; réimporter le même
 * fichier n'ajoute pas de doublon.
 */
import { addDays } from '../lib/dates';
import { deviner, expand, parseIcal, trouverVisio } from './connecteurs/ical';
import { trouverProjet } from './connecteurs/types';
import type { Echeance, Projet } from './models';
import { insert } from './repo';

export const SOURCE_IMPORT = 'import-ics';

export interface ResultatImport {
  ajoutees: number;
  dejaLa: number;
}

/** Ce que le fichier ajouterait, sans rien écrire : utile aux tests et à l'aperçu. */
export function preparerImport(texte: string, existantes: Pick<Echeance, 'externe_id' | 'source'>[], projets: Projet[], now = new Date()) {
  const evs = parseIcal(texte);
  if (!evs.length) throw new Error('Ce fichier ne contient aucun événement. Vérifie que c’est bien un fichier .ics.');
  const from = addDays(now, -7);
  const to = addDays(now, 180);
  const deja = new Set(existantes.filter((e) => e.source === SOURCE_IMPORT && e.externe_id).map((e) => e.externe_id));
  const vus = new Set<string>();
  const nouvelles: Record<string, unknown>[] = [];
  let dejaLa = 0;
  for (const ev of evs) {
    if (ev.status === 'CANCELLED') continue;
    const projet = trouverProjet(`${ev.summary} ${ev.description ?? ''}`, projets);
    for (const occ of expand(ev, from, to)) {
      const externe_id = `${ev.uid}@${occ.start.getTime()}`;
      if (vus.has(externe_id)) continue;
      vus.add(externe_id);
      if (deja.has(externe_id)) {
        dejaLa++;
        continue;
      }
      nouvelles.push({
        titre: ev.summary,
        debut: occ.start.toISOString(),
        fin: occ.end?.toISOString() ?? null,
        journee: ev.allDay ? 1 : 0,
        url: trouverVisio(ev),
        lieu: ev.location,
        espace_id: projet?.espace_id ?? null,
        type: deviner(ev.summary),
        source: SOURCE_IMPORT,
        externe_id,
        projet_id: projet?.id ?? null,
      });
    }
  }
  return { nouvelles, dejaLa };
}

export async function importerIcs(texte: string, existantes: Echeance[], projets: Projet[], now = new Date()): Promise<ResultatImport> {
  const { nouvelles, dejaLa } = preparerImport(texte, existantes, projets, now);
  for (const e of nouvelles) await insert('echeances', e as never);
  return { ajoutees: nouvelles.length, dejaLa };
}
