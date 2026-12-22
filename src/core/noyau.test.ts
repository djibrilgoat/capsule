import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import initSqlJs from 'sql.js';
import { beforeEach, describe, expect, it } from 'vitest';
import { setDb } from '../db';
import { migrate } from '../db/migrate';
import { SqlJsDb } from '../db/sqljs';
import { decryptBytes, deriveKeyHex, encryptBytes, verifierFor } from '../lib/crypto';
import { calculerAlertes } from './alertes';
import { briefingsDuJour, enregistrerReglagesControle, genererBriefing, repondreControle, valider } from './controle';
import { choisirModele } from './controle/ollama';
import { nettoyer } from './controle/conversation';
import { briefingJour, briefingSemaine, intention } from './controle/regles';
import { construireResume, refsDisponibles, type DonneesNoyau } from './controle/resume';
import { chargerExemple, retirerExemple } from './demo';
import { creerEspaces } from './onboarding';
import { progression } from './objectifs';
import { rechercher } from './recherche';
import { creerGrille, delierGrille, grilleDuLien, relierGrille, renommerGrille, supprimerGrille } from './grille';
import { get, insert, list, remove, resetColumnsCache, setRepoUser, update } from './repo';

const require = createRequire(import.meta.url);
const wasm = readFileSync(require.resolve('sql.js/dist/sql-wasm.wasm'));
const SQL = await initSqlJs({ wasmBinary: wasm.buffer.slice(wasm.byteOffset, wasm.byteOffset + wasm.byteLength) as ArrayBuffer });

const USER = '00000000-0000-4000-8000-000000000001';

async function fresh() {
  const d = await SqlJsDb.create(SQL);
  setDb(d);
  resetColumnsCache();
  await migrate(d);
  setRepoUser(USER);
  await insert('users', { id: USER, prenom: 'Djibril', email: 'test@capsule.app', profils: ['etudiant', 'freelance', 'job'], theme: 'nuit', langue: 'fr' });
  return d;
}

async function donnees(): Promise<DonneesNoyau> {
  const [echeances, projets, documents, activites, objectifs, espaces, apps, sessions, objectifProjets] = await Promise.all([
    list('echeances'),
    list('projets'),
    list('documents'),
    list('activites'),
    list('objectifs'),
    list('espaces'),
    list('apps'),
    list('minuteur_sessions'),
    list('objectif_projets'),
  ]);
  return { echeances, projets, documents, activites, objectifs, espaces, apps, contexte: { documents, projets, sessions, objectifProjets } };
}

beforeEach(async () => {
  await fresh();
  await enregistrerReglagesControle({ moteur: 'regles', modele: 'aucun' });
});

describe('Noyau', () => {
  it('applique les migrations une seule fois', async () => {
    const d = await SqlJsDb.create(SQL);
    expect(await migrate(d)).toEqual(['001_creation', '002_objectifs', '003_controle', '004_hublots', '005_partage', '006_budget', '007_taches', '008_priorites', '009_grilles', '010_projet_autonome', '011_rituel', '012_habitudes']);
    expect(await migrate(d)).toEqual([]);
  });

  it('remplit les champs communs et supprime en douceur', async () => {
    const e = await insert('espaces', { nom: 'Études', type: 'etudes', ordre: 0 });
    expect(e.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(e.user_id).toBe(USER);
    expect(e.created_at).toBe(e.updated_at);
    expect(e.deleted_at).toBeNull();
    await update('espaces', e.id, { nom: 'Fac' });
    expect((await get('espaces', e.id))!.nom).toBe('Fac');
    await remove('espaces', e.id);
    expect(await list('espaces')).toHaveLength(0);
    expect((await get('espaces', e.id))!.deleted_at).not.toBeNull();
  });

  it('sérialise les colonnes JSON', async () => {
    const p = await insert('projets', { nom: 'Test', type: 'client', etapes: ['A', 'B'], mots_cles: ['x'], etape_courante: 0, statut: 'actif' });
    expect(p.etapes).toEqual(['A', 'B']);
    expect(p.mots_cles).toEqual(['x']);
  });

  it('refuse un lien sans projet ni personne', async () => {
    await expect(insert('liens', { app_source: 'Notion', titre: 'Page', type: 'page', statut: 'actif' })).rejects.toThrow();
  });

  it('crée un Espace par profil, sans doublon', async () => {
    await creerEspaces(['etudiant']);
    await creerEspaces(['etudiant', 'job']);
    expect((await list('espaces')).map((e) => e.nom)).toEqual(['Études', 'Job']);
  });
});

describe('Exemple, alertes et objectifs', () => {
  it('charge puis retire l’exemple', async () => {
    await chargerExemple();
    expect((await list('projets')).length).toBe(4);
    await retirerExemple();
    expect((await list('projets')).length).toBe(0);
    expect((await list('echeances')).length).toBe(0);
  });

  it('détecte le conflit d’échéances', async () => {
    await chargerExemple();
    const d = await donnees();
    const alertes = calculerAlertes(d);
    expect(alertes.some((a) => a.type === 'conflit')).toBe(true);
  });

  it('calcule les objectifs automatiques, par étapes et au minuteur', async () => {
    await chargerExemple();
    const d = await donnees();
    const by = (n: string) => d.objectifs.find((o) => o.nom === n)!;
    expect(progression(by('30 trajets partagés par semaine'), d.contexte).valeur).toBe(8);
    expect(progression(by('Valider mon semestre'), d.contexte).valeurLabel).toBe('4 / 6 UE');
    expect(progression(by('40 h de révisions'), d.contexte).valeur).toBe(18);
    expect(by('30 trajets partagés par semaine').projet_id).toBe(d.projets.find((x) => x.nom === 'Covoit campus')!.id);
  });
});

describe('Contrôle', () => {
  it('rédige des briefings qui citent des éléments existants', async () => {
    await chargerExemple();
    const d = await donnees();
    const r = construireResume(d);
    const dispo = refsDisponibles(r);
    const jour = briefingJour(r);
    expect(jour.points.length).toBeGreaterThanOrEqual(2);
    expect(jour.points.length).toBeLessThanOrEqual(4);
    expect(jour.resume).not.toMatch(/!/);
    for (const p of jour.points) for (const ref of p.refs) expect(dispo.has(ref.id)).toBe(true);
    const sem = briefingSemaine(r);
    expect(sem.points.length).toBeGreaterThanOrEqual(3);
    expect(sem.points.length).toBeLessThanOrEqual(5);
  });

  it('écarte les points du modèle qui ne citent rien de réel', () => {
    const codes = new Map([['E1', [{ type: 'echeance' as const, id: 'a', label: 'A', source: 'agenda' }]]]);
    const dispo = new Map([['a', codes.get('E1')![0]]]);
    const v = valider({ resume: 'Journée calme !', points: [{ texte: 'Vrai [E1]', refs: ['E1'] }, { texte: 'Inventé', refs: ['Z9'] }] }, codes, dispo);
    expect(v!.points).toHaveLength(1);
    expect(v!.points[0].texte).toBe('Vrai');
    expect(v!.resume).toBe('Journée calme.');
  });

  it('génère et range les briefings du jour et de la semaine', async () => {
    await chargerExemple();
    const d = await donnees();
    expect(await briefingsDuJour(d)).toBe(true);
    expect(await briefingsDuJour(d)).toBe(false);
    const b = await genererBriefing('jour', d);
    expect(b.moteur).toBe('regles');
    expect((await list('briefings', 'type = ?', ['jour'])).filter((x) => x.date === b.date)).toHaveLength(1);
  });

  it('converse en mode simple : salut, retards, priorités, et dit ce qu’il ne sait pas', async () => {
    await chargerExemple();
    await enregistrerReglagesControle({ moteur: 'regles', modele: 'gemma3:4b' });
    const c = { prenom: 'Djibril', noyau: await donnees(), taches: await list('taches'), ecran: { nom: 'Aujourd’hui' } };
    const dire = (texte: string) => repondreControle([{ role: 'moi', texte }], c, () => undefined);
    expect(intention('Qu’est-ce qui est en retard ?')).toBe('retard');
    expect((await dire('Salut')).texte).toMatch(/^Salut Djibril\./);
    expect((await dire('coucou !')).texte).toMatch(/^Salut Djibril/);
    expect((await dire('merci')).texte).toBe('Avec plaisir.');
    expect((await dire('Qui es-tu ?')).texte).toMatch(/Contrôle/);
    const r = await dire('Qu’est-ce qui est en retard ?');
    expect(r.refs!.length).toBeGreaterThan(0);
    expect(r.moteur).toBe('regles');
    expect((await dire('Sur quoi devrais-je me concentrer ?')).texte).toMatch(/\n- /);
    expect((await dire('Quel temps fait-il à Lyon ?')).texte).toMatch(/mode simple/);
    for (const q of ['Salut', 'Qui es-tu ?', 'Quel temps fait-il ?']) expect((await dire(q)).texte).not.toMatch(/!/);
  });

  it('choisit le meilleur modèle installé et garde le ton de Capsule', () => {
    expect(choisirModele('gemma3:4b', ['llama3.2:3b', 'gemma3:4b'])).toBe('gemma3:4b');
    expect(choisirModele('gemma3:4b', ['llama3.2:3b', 'qwen2.5:7b'])).toBe('qwen2.5:7b');
    expect(choisirModele('gemma3:4b', ['llama3.2:3b'])).toBe('llama3.2:3b');
    expect(choisirModele('gemma3:4b', ['nomic-embed-text:latest'])).toBeNull();
    expect(choisirModele('mistral', ['mistral:latest'])).toBe('mistral:latest');
    expect(nettoyer('Salut ! 😊 Ton projet avance bien !!')).toBe('Salut. Ton projet avance bien.');
  });
});

describe('Recherche', () => {
  it('trouve projets et échéances sans accents', async () => {
    await chargerExemple();
    const [apps, projets, personnes, documents, echeances, objectifs, liens, espaces] = await Promise.all([
      list('apps'), list('projets'), list('personnes'), list('documents'), list('echeances'), list('objectifs'), list('liens'), list('espaces'),
    ]);
    const r = rechercher('memoire', { apps, projets, personnes, documents, echeances, objectifs, liens, espaces });
    expect(r[0].genre).toBe('projet');
    expect(rechercher('covoit', { apps, projets, personnes, documents, echeances, objectifs, liens, espaces }).length).toBeGreaterThan(2);
  });
});

describe('Chiffrement local', () => {
  it('dérive une clé et chiffre un instantané', async () => {
    const k = await deriveKeyHex('motdepasse', '00112233445566778899aabbccddeeff', 1000);
    expect(k).toHaveLength(64);
    expect(await verifierFor(k)).toHaveLength(64);
    const data = new Uint8Array(new ArrayBuffer(4));
    data.set([1, 2, 3, 4]);
    const e = await encryptBytes(k, data);
    expect([...(await decryptBytes(k, e.iv, e.data))]).toEqual([1, 2, 3, 4]);
    const autre = await deriveKeyHex('mauvais', '00112233445566778899aabbccddeeff', 1000);
    await expect(decryptBytes(autre, e.iv, e.data)).rejects.toThrow();
  });
});

describe('Grille reliée à un projet', () => {
  it('relie, renomme, supprime puis remet la grille et son lien', async () => {
    const p = await insert('projets', { nom: 'Site Léa', type: 'client', statut: 'actif', espace_id: null, description: null, echeance: null, etapes: ['A', 'B'], etape_courante: 0, couleur: null } as never);
    const g = await creerGrille('Devis');
    const l = await relierGrille(g, p.id);
    expect(grilleDuLien(l.url)).toBe(g.id);
    expect((await relierGrille(g, p.id)).id).toBe(l.id); // pas de doublon
    await renommerGrille(g.id, 'Devis 2027');
    expect((await get('liens', l.id))?.titre).toBe('Devis 2027');
    const annuler = await supprimerGrille(g.id);
    expect(await list('liens', 'projet_id = ?', [p.id])).toHaveLength(0);
    await annuler();
    expect(await list('liens', 'projet_id = ?', [p.id])).toHaveLength(1);
    await delierGrille(g.id, p.id);
    expect(await list('liens', 'projet_id = ?', [p.id])).toHaveLength(0);
    expect(grilleDuLien('https://exemple.fr')).toBeNull();
  });
});
