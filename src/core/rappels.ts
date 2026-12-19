/** Rappels par notifications locales : peu nombreux, jamais deux fois le même. */
import type { Echeance, Projet, Tache } from './models';
import { enPause } from './rituel';
import { addDays, dayKey, fmtHeure } from '../lib/dates';

export interface Rappel {
  cle: string;
  titre: string;
  corps: string;
}

export function rappelsAEnvoyer(d: { taches: Tache[]; echeances: Echeance[]; projets: Projet[] }, deja: Set<string>, now = new Date()): Rappel[] {
  const out: Rappel[] = [];
  const auj = dayKey(now);
  const enPauses = new Set(d.projets.filter((p) => enPause(p, now)).map((p) => p.id));
  const libre = (id: string | null) => !id || !enPauses.has(id);
  const nom = (id: string | null) => d.projets.find((p) => p.id === id)?.nom;

  // Le matin : les tâches du jour, en une seule notification.
  if (now.getHours() >= 8) {
    const jour = d.taches.filter((t) => !t.fait && t.echeance?.slice(0, 10) === auj && libre(t.projet_id));
    if (jour.length)
      out.push({
        cle: `jour:${auj}`,
        titre: jour.length === 1 ? 'Une tâche pour aujourd’hui' : `${jour.length} tâches pour aujourd’hui`,
        corps: jour.slice(0, 3).map((t) => t.titre).join(' · '),
      });
  }

  for (const e of d.echeances) {
    if (e.type === 'cours' || !libre(e.projet_id)) continue;
    const t = new Date(e.debut).getTime() - now.getTime();
    // Une heure avant un rendez-vous ou une réunion.
    if (!e.journee && t > 0 && t <= 60 * 60_000)
      out.push({ cle: `evt:${e.id}`, titre: `À ${fmtHeure(e.debut)} : ${e.titre}`, corps: nom(e.projet_id) ?? 'Dans moins d’une heure' });
    // La veille d'un rendu ou d'un partiel, à partir de 18 h.
    if ((e.type === 'rendu' || e.type === 'partiel' || e.type === 'livraison') && dayKey(e.debut) === dayKey(addDays(now, 1)) && now.getHours() >= 18)
      out.push({ cle: `veille:${e.id}`, titre: `Demain : ${e.titre}`, corps: nom(e.projet_id) ?? 'Prépare-toi ce soir.' });
  }

  // Le jour de la fin d'une pause.
  for (const p of d.projets)
    if (p.statut === 'actif' && p.pause === auj && now.getHours() >= 8)
      out.push({ cle: `reprise:${p.id}:${auj}`, titre: `On reprend ${p.nom}`, corps: 'Ouvre le projet : Capsule te montre ce qui a changé.' });

  return out.filter((r) => !deja.has(r.cle));
}

const CLE = 'capsule.rappels';

/** Les rappels déjà envoyés (gardés trois jours). */
export function lireEnvoyes(now = new Date()): Map<string, number> {
  try {
    const m = new Map<string, number>(Object.entries(JSON.parse(localStorage.getItem(CLE) ?? '{}')));
    for (const [k, t] of m) if (now.getTime() - t > 3 * 86_400_000) m.delete(k);
    return m;
  } catch {
    return new Map();
  }
}
export function noterEnvoyes(m: Map<string, number>): void {
  localStorage.setItem(CLE, JSON.stringify(Object.fromEntries(m)));
}
