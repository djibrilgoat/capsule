import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import initSqlJs, { type Database } from 'sql.js';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
// @ts-expect-error fonction Cloudflare en JavaScript, sans types
import * as serveur from '../../site/functions/api/partage/[[chemin]].js';
import { setDb } from '../db';
import { migrate } from '../db/migrate';
import { SqlJsDb } from '../db/sqljs';
import {
  arreterPartage,
  creerPartage,
  exclureDuPartage,
  lireLien,
  lienPartage,
  rejoindrePartage,
  SERVEUR_PARTAGE,
  setTransportPartage,
  synchroniserPartages,
} from './partage';
import { get, insert, list, resetColumnsCache, setRepoUser, update } from './repo';

const require = createRequire(import.meta.url);
const wasm = readFileSync(require.resolve('sql.js/dist/sql-wasm.wasm'));
const SQL = await initSqlJs({ wasmBinary: wasm.buffer.slice(wasm.byteOffset, wasm.byteOffset + wasm.byteLength) as ArrayBuffer });

/* ——— Une base D1 imitée avec sql.js, pour faire tourner la vraie fonction du serveur ——— */
function faussD1(base: Database) {
  const stmt = (sql: string, params: unknown[] = []) => ({
    bind: (...p: unknown[]) => stmt(sql, p),
    async first() {
      const s = base.prepare(sql);
      s.bind(params as never);
      const r = s.step() ? s.getAsObject() : null;
      s.free();
      return r;
    },
    async all() {
      const s = base.prepare(sql);
      s.bind(params as never);
      const results = [];
      while (s.step()) results.push(s.getAsObject());
      s.free();
      return { results };
    },
    async run() {
      base.run(sql, params as never);
      return { success: true };
    },
  });
  return { prepare: (sql: string) => stmt(sql), batch: async (l: { run: () => Promise<unknown> }[]) => Promise.all(l.map((s) => s.run())) };
}

const baseServeur = new SQL.Database();
const env = { PARTAGE: faussD1(baseServeur) };
async function transport(url: string, init?: RequestInit) {
  const request = new Request(url, init);
  const chemin = new URL(url).pathname.replace('/api/partage/', '').split('/').filter(Boolean);
  if (request.method === 'OPTIONS') return serveur.onRequestOptions();
  return serveur.onRequest({ request, env, params: { chemin } }) as Promise<Response>;
}

/* ——— Deux ordinateurs : Alice partage, Bob rejoint ——— */
interface Poste {
  db: SqlJsDb;
  user: string;
}
async function poste(user: string, prenom: string): Promise<Poste> {
  const d = await SqlJsDb.create(SQL);
  setDb(d);
  resetColumnsCache();
  await migrate(d);
  setRepoUser(user);
  await insert('users', { id: user, prenom, email: `${prenom}@test.fr`, profils: ['freelance'], theme: 'nuit', langue: 'fr' });
  await insert('espaces', { nom: 'Freelance', type: 'freelance', ordre: 0 });
  return { db: d, user };
}
function sur(p: Poste) {
  setDb(p.db);
  resetColumnsCache();
  setRepoUser(p.user);
}

let alice: Poste;
let bob: Poste;
let projetId: string;
let lienId: string;
let factureId: string;
let rdvId: string;

beforeEach(async () => {
  baseServeur.run('DROP TABLE IF EXISTS emplacements; DROP TABLE IF EXISTS partages;');
  setTransportPartage(transport);
  bob = await poste('00000000-0000-4000-8000-00000000000b', 'Bob');
  alice = await poste('00000000-0000-4000-8000-00000000000a', 'Alice');
  const p = await insert('projets', { nom: 'Site Boulangerie', type: 'client', etapes: ['Maquette', 'Dev'], etape_courante: 0, statut: 'actif', mots_cles: [] });
  projetId = p.id;
  const personne = await insert('personnes', { nom: 'Mme Martin', role: 'client', contact: null });
  await insert('projet_personnes', { projet_id: projetId, personne_id: personne.id });
  lienId = (await insert('liens', { app_source: 'Notion', titre: 'Cahier des charges', type: 'page', statut: 'actif', projet_id: projetId, url: 'https://notion.so/x' })).id;
  rdvId = (await insert('echeances', { titre: 'Rendu maquette', debut: '2026-12-10T10:00:00.000Z', journee: 0, type: 'livraison', source: 'manuel', projet_id: projetId })).id;
  factureId = (await insert('documents', { titre: 'Facture 12', type: 'facture', montant: 900, statut: 'envoye', source: 'manuel', projet_id: projetId })).id;
  await exclureDuPartage('documents', factureId, true);
});

afterAll(() => setTransportPartage(null));

describe('Partage d’une Constellation', () => {
  it('fabrique un lien dont la clé reste après le #', async () => {
    const p = await creerPartage(projetId, 'Alice');
    const lien = lienPartage(p);
    expect(lien.startsWith(`${SERVEUR_PARTAGE}/rejoindre/#`)).toBe(true);
    expect(lireLien(`Rejoins : ${lien} !`)).toEqual({ code: p.code, cle: p.cle });
    expect(lireLien('https://capsule-desktop.pages.dev/rejoindre/#abc')).toBeNull();
  });

  it('envoie la Constellation sans les éléments privés, et seulement chiffrée', async () => {
    const p = await creerPartage(projetId, 'Alice');
    sur(bob);
    expect(await rejoindrePartage(lienPartage(p), 'Bob')).toBe(projetId);
    const projet = await get('projets', projetId);
    expect(projet?.nom).toBe('Site Boulangerie');
    expect(projet?.espace_id).toBeTruthy(); // rangé dans un Espace de Bob
    expect((await list('echeances')).map((e) => e.titre)).toEqual(['Rendu maquette']);
    expect((await list('liens')).map((l) => l.titre)).toEqual(['Cahier des charges']);
    expect((await list('personnes')).map((x) => x.nom)).toEqual(['Mme Martin']);
    expect(await list('documents')).toEqual([]); // la facture est restée privée

    const stocke = JSON.stringify(baseServeur.exec('SELECT * FROM emplacements'));
    expect(stocke).not.toContain('Boulangerie');
    expect(stocke).not.toContain('Martin');
    expect(stocke).not.toContain(p.cle);
  });

  it('fait circuler les modifications dans les deux sens', async () => {
    const p = await creerPartage(projetId, 'Alice');
    sur(bob);
    await rejoindrePartage(lienPartage(p), 'Bob');
    await new Promise((r) => setTimeout(r, 5));
    await update('echeances', rdvId, { titre: 'Rendu maquette v2' });
    await insert('activites', { date: '2026-12-01T09:00:00.000Z', type: 'note', texte: 'Logo validé', source: 'manuel', projet_id: projetId });
    await synchroniserPartages();

    sur(alice);
    const r = await synchroniserPartages();
    expect(r.changements).toBe(2);
    expect((await get('echeances', rdvId))?.titre).toBe('Rendu maquette v2');
    expect((await list('activites')).map((a) => a.texte)).toEqual(['Logo validé']);
    const partage = (await list('partages'))[0];
    expect(partage.membres.map((m) => m.nom)).toEqual(['Bob']);

    // Rien de nouveau : aucun changement de plus.
    expect((await synchroniserPartages()).changements).toBe(0);
  });

  it('retire chez l’autre un élément gardé privé après coup, puis le rend', async () => {
    const p = await creerPartage(projetId, 'Alice');
    sur(bob);
    await rejoindrePartage(lienPartage(p), 'Bob');
    expect(await list('liens')).toHaveLength(1);

    sur(alice);
    await new Promise((r) => setTimeout(r, 5));
    await exclureDuPartage('liens', lienId, true);
    await synchroniserPartages();
    sur(bob);
    await synchroniserPartages();
    expect(await list('liens')).toHaveLength(0);

    sur(alice);
    await new Promise((r) => setTimeout(r, 5));
    await exclureDuPartage('liens', lienId, false);
    await synchroniserPartages();
    sur(bob);
    await synchroniserPartages();
    expect(await list('liens')).toHaveLength(1);
    expect((await list('liens'))[0].partage_de).toBeTruthy();
  });

  it('propage une suppression', async () => {
    const p = await creerPartage(projetId, 'Alice');
    sur(bob);
    await rejoindrePartage(lienPartage(p), 'Bob');
    await new Promise((r) => setTimeout(r, 5));
    await update('echeances', rdvId, { deleted_at: new Date().toISOString() } as never);
    await synchroniserPartages();
    sur(alice);
    await synchroniserPartages();
    expect(await list('echeances')).toEqual([]);
  });

  it('refuse un lien dont la clé est fausse', async () => {
    const p = await creerPartage(projetId, 'Alice');
    sur(bob);
    const faux = `${p.code}.${'0'.repeat(64)}`;
    await expect(rejoindrePartage(faux, 'Bob')).rejects.toThrow('pas valide');
  });

  it('ignore un élément qui viserait un autre projet', async () => {
    const autre = await insert('projets', { nom: 'Projet perso', type: 'perso', etapes: [], etape_courante: 0, statut: 'actif', mots_cles: [] });
    const p = await creerPartage(projetId, 'Alice');
    sur(bob);
    await rejoindrePartage(lienPartage(p), 'Bob');
    // Bob trafique son emplacement pour renommer un projet d'Alice hors partage.
    const { chiffrer } = await import('./partage');
    const piege = await chiffrer(p.cle, {
      v: 1,
      membre: 'f'.repeat(32),
      nom: 'Pirate',
      projet: projetId,
      elements: [{ t: 'projets', id: autre.id, maj: '2099-01-01T00:00:00.000Z', d: { nom: 'Piraté' } }],
    });
    const { jetonDe } = await import('./partage');
    await transport(`${SERVEUR_PARTAGE}/api/partage/${p.code}/${'f'.repeat(32)}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${await jetonDe(p.cle)}` },
      body: piege,
    });
    sur(alice);
    await synchroniserPartages();
    expect((await get('projets', autre.id))?.nom).toBe('Projet perso');
  });

  it('arrête le partage : l’invité garde sa copie', async () => {
    const p = await creerPartage(projetId, 'Alice');
    sur(bob);
    await rejoindrePartage(lienPartage(p), 'Bob');
    sur(alice);
    await arreterPartage((await list('partages'))[0]);
    expect(await list('partages')).toEqual([]);
    sur(bob);
    const r = await synchroniserPartages();
    expect(r.arretes).toEqual([projetId]);
    expect(await list('partages')).toEqual([]);
    expect((await get('projets', projetId))?.nom).toBe('Site Boulangerie');
  });
});
