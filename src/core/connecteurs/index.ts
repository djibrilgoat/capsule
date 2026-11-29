import { httpFetch } from '../../platform';
import { nowIso } from '../../lib/uuid';
import type { App } from '../models';
import { insert, list, remove, update } from '../repo';
import { getSecret, secretKey } from '../secrets';
import { csvFactures } from './csvFactures';
import { github } from './github';
import { ical } from './ical';
import { notion } from './notion';
import { ConnecteurError, type Connecteur, type ContexteSynchro } from './types';

export type { Connecteur } from './types';

/** Registre des connecteurs. Un nouvel outil = un module de plus ici. */
export const CONNECTEURS: Connecteur[] = [ical, notion, github, csvFactures];
export const connecteur = (id: string | null | undefined) => CONNECTEURS.find((c) => c.id === id) ?? null;

/** Famille de source citée par Contrôle pour une app. */
export function familleSource(app: App | undefined): string {
  if (!app) return 'capsule';
  switch (app.connecteur ?? app.categorie) {
    case 'ical':
    case 'agenda':
      return 'agenda';
    case 'github':
    case 'code':
      return 'github';
    case 'notion':
    case 'notes':
      return 'notion';
    case 'csv-factures':
    case 'facturation':
      return 'factures';
    default:
      return app.nom.toLowerCase();
  }
}

export async function contexte(app: App): Promise<ContexteSynchro> {
  return {
    app,
    config: app.config ?? {},
    secret: (champ) => getSecret(secretKey(app.id, champ)),
    liens: await list('liens', 'app_id = ?', [app.id]),
    projets: await list('projets'),
    personnes: await list('personnes'),
    espaces: await list('espaces'),
    fetch: httpFetch,
    now: new Date(),
  };
}

export interface ResultatApp {
  appId: string;
  ok: boolean;
  message: string;
}

/** Synchronise une app connectée et range ses éléments dans le Noyau. */
export async function synchroniserApp(app: App): Promise<ResultatApp> {
  const c = connecteur(app.connecteur);
  if (!c || app.type !== 'connectee') return { appId: app.id, ok: false, message: 'App non connectée.' };
  const source = `app:${app.id}`;
  try {
    const ctx = await contexte(app);
    const r = await c.synchroniser(ctx);

    if (r.echeances) {
      const existantes = await list('echeances', 'source = ?', [source]);
      const parId = new Map(existantes.map((e) => [e.externe_id, e]));
      const vus = new Set<string>();
      for (const e of r.echeances) {
        vus.add(e.externe_id);
        const ex = parId.get(e.externe_id);
        const data = {
          titre: e.titre,
          debut: e.debut,
          fin: e.fin,
          journee: e.journee ? 1 : 0,
          url: e.url,
          lieu: e.lieu,
          espace_id: e.espace_id,
        };
        if (ex) await update('echeances', ex.id, { ...data, projet_id: ex.projet_id ?? e.projet_id });
        else await insert('echeances', { ...data, type: e.type, source, externe_id: e.externe_id, projet_id: e.projet_id });
      }
      if (r.fenetre) {
        const { debut, fin } = r.fenetre;
        for (const ex of existantes) {
          if (ex.externe_id && !vus.has(ex.externe_id) && ex.debut >= debut && ex.debut <= fin) await remove('echeances', ex.id);
        }
      }
    }

    if (r.activites) {
      const existantes = new Set((await list('activites', 'source = ?', [source])).map((a) => a.externe_id));
      for (const a of r.activites) {
        if (existantes.has(a.externe_id)) continue;
        await insert('activites', { ...a, source });
      }
    }

    if (r.documents) {
      const existants = await list('documents', 'source = ?', [source]);
      const parId = new Map(existants.map((d) => [d.externe_id, d]));
      for (const d of r.documents) {
        const ex = parId.get(d.externe_id);
        if (ex) {
          if (ex.statut !== 'paye' && d.statut === 'paye')
            await insert('activites', {
              date: nowIso(),
              type: 'paiement',
              texte: `Paiement reçu : ${d.titre}`,
              source,
              externe_id: `paiement:${d.externe_id}`,
              projet_id: ex.projet_id ?? d.projet_id,
            });
          await update('documents', ex.id, { ...d, projet_id: ex.projet_id ?? d.projet_id });
        } else await insert('documents', { ...d, source });
      }
    }

    for (const l of r.liens ?? []) await update('liens', l.id, { ...l, derniere_synchro: nowIso() });

    const message = r.message ?? 'À jour';
    await update('apps', app.id, { derniere_synchro: nowIso(), synchro_etat: 'ok', synchro_message: message });
    return { appId: app.id, ok: true, message };
  } catch (e) {
    // Un connecteur en panne affiche un état clair sans bloquer le reste.
    const message = e instanceof ConnecteurError ? e.message : `Synchro impossible : ${(e as Error).message ?? e}`;
    await update('apps', app.id, { synchro_etat: 'erreur', synchro_message: message });
    return { appId: app.id, ok: false, message };
  }
}

const derniere = new Map<string, number>();

/** Toutes les apps connectées, l'une après l'autre. */
export async function synchroniserTout(force = false): Promise<ResultatApp[]> {
  const apps = (await list('apps')).filter((a) => a.type === 'connectee' && a.etat !== 'deconnectee');
  const out: ResultatApp[] = [];
  for (const a of apps) {
    const t = derniere.get(a.id) ?? 0;
    if (!force && Date.now() - t < 2 * 60_000) continue;
    derniere.set(a.id, Date.now());
    out.push(await synchroniserApp(a));
  }
  return out;
}

/** À l'ouverture d'une fiche projet : les apps qui ont des liens vers ce projet. */
export async function synchroniserProjet(projetId: string): Promise<ResultatApp[]> {
  const liens = await list('liens', 'projet_id = ?', [projetId]);
  const ids = new Set(liens.map((l) => l.app_id).filter(Boolean));
  const apps = (await list('apps')).filter((a) => ids.has(a.id) && a.type === 'connectee');
  const out: ResultatApp[] = [];
  for (const a of apps) {
    const t = derniere.get(a.id) ?? 0;
    if (Date.now() - t < 2 * 60_000) continue;
    derniere.set(a.id, Date.now());
    out.push(await synchroniserApp(a));
  }
  return out;
}

/** Toutes les 15 minutes, jamais en continu. */
export const INTERVALLE_SYNCHRO = 15 * 60_000;
