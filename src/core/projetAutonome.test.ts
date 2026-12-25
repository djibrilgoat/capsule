import { describe, expect, it } from 'vitest';
import type { Note, Personne, Projet, Tache } from './models';
import { casesDepuis, dateDepuis, decoderTexte, depuisCsv, depuisMarkdown, depuisTrello, lireCsvBrut, modeleCsv, notesVersMarkdown, separerDoublons, statutDepuis, tachesVersCsv } from './importProjet';
import { lireSaisie } from './memoire';
import { positionEntre, prochainesActions, statutDe } from './taches';
import { planifier } from './plan';
import { basculerCase } from '../ui/Markdown';

const commun = { user_id: 'u', created_at: '2026-12-01T08:00:00.000Z', updated_at: '2026-12-01T08:00:00.000Z', deleted_at: null };
let n = 0;
const tache = (titre: string, p: Partial<Tache> = {}): Tache => ({
  ...commun,
  id: `t${++n}`,
  titre,
  projet_id: 'p1',
  fait: 0,
  fait_le: null,
  echeance: null,
  duree: 60,
  ordre: n,
  reporte_au: null,
  priorite: 2,
  statut: 'a_faire',
  responsable_id: null,
  debut: null,
  description: null,
  cases: [],
  position: n,
  ...p,
});
const projet: Projet = { ...commun, id: 'p1', espace_id: null, nom: 'Covoit campus', type: 'entrepreneurial', etapes: ['Idée'], etape_courante: 0, echeance: null, statut: 'actif', description: null, mots_cles: [] };
const lea: Personne = { ...commun, id: 'lea', nom: 'Léa Martin', role: 'camarade', contact: null };

describe('Tableau : position fractionnaire', () => {
  it('range entre deux cartes sans renuméroter', () => {
    expect(positionEntre(1, 2)).toBe(1.5);
    expect(positionEntre(null, 1)).toBe(0);
    expect(positionEntre(3, null)).toBe(4);
    expect(positionEntre(null, null)).toBe(1);
    // Dix glissements au même endroit restent bien rangés.
    let a = 1;
    const b = 2;
    for (let i = 0; i < 10; i++) a = positionEntre(a, b);
    expect(a).toBeGreaterThan(1);
    expect(a).toBeLessThan(2);
  });
  it('lit le statut des anciennes tâches (seule la case « fait » existait)', () => {
    expect(statutDe(tache('a', { fait: 1, statut: 'a_faire' }))).toBe('faite');
    expect(statutDe(tache('b', { statut: 'en_cours' }))).toBe('en_cours');
  });
});

describe('Prochaine action par personne', () => {
  it('une par personne : en cours d’abord, jamais une tâche bloquée ni à venir', () => {
    const now = new Date('2026-12-19T10:00:00');
    const liste = [
      tache('Écrire le questionnaire'),
      tache('Appeler la mairie', { statut: 'en_cours' }),
      tache('Attendre la réponse', { statut: 'bloquee', responsable_id: 'lea' }),
      tache('Maquette', { responsable_id: 'lea', debut: '2027-01-05' }),
      tache('Tester avec 5 étudiants', { responsable_id: 'lea', priorite: 3 }),
    ];
    const r = prochainesActions(liste, [projet], [lea], now);
    expect(r).toHaveLength(2);
    expect(r[0].personne).toBeNull();
    expect(r[0].tache.titre).toBe('Appeler la mairie');
    expect(r[1].personne?.nom).toBe('Léa Martin');
    expect(r[1].tache.titre).toBe('Tester avec 5 étudiants');
  });
});

describe('Plan du jour', () => {
  it('ne place que mes tâches : ni celles de l’Équipage, ni les bloquées, ni celles qui commencent plus tard', () => {
    const now = new Date('2026-12-19T08:00:00');
    const liste = [tache('La mienne'), tache('Celle de Léa', { responsable_id: 'lea' }), tache('Bloquée', { statut: 'bloquee' }), tache('Plus tard', { debut: '2026-12-21' })];
    const plan = planifier(liste, [projet], [], now);
    const jour1 = plan.jours[0].blocs.map((b) => b.tache.titre);
    expect(jour1).toContain('La mienne');
    expect(jour1).not.toContain('Celle de Léa');
    expect(plan.jours.flatMap((j) => j.blocs).map((b) => b.tache.titre)).not.toContain('Bloquée');
    const plusTard = plan.jours.flatMap((j) => j.blocs).find((b) => b.tache.titre === 'Plus tard');
    if (plusTard) expect(plusTard.jour >= '2026-12-21').toBe(true);
  });
});

describe('Journal : saisie depuis le Menu', () => {
  it('reconnaît décision, appris, tâche et idée, avec une raison facultative', () => {
    expect(lireSaisie('décision : un seul campus parce que c’est plus simple à tester')).toEqual({ genre: 'decision', texte: 'un seul campus', raison: 'c’est plus simple à tester' });
    expect(lireSaisie('Appris: les étudiants ouvrent l’app le soir')).toEqual({ genre: 'appris', texte: 'les étudiants ouvrent l’app le soir', raison: null });
    expect(lireSaisie('idée : mode hors ligne')?.genre).toBe('idee');
    expect(lireSaisie('tâche : appeler Sami')?.genre).toBe('tache');
    expect(lireSaisie('bonjour')).toBeNull();
  });
});

describe('Import ponctuel', () => {
  it('lit un CSV Notion : guillemets, retours à la ligne, statut, personne, période', () => {
    const csv = '﻿Name,Status,Assign,Date,Tags\r\n"Interviews, vague 1",In progress,Léa Martin,"December 19, 2026 → December 23, 2026",Recherche\r\nMaquette,Done,,"January 5, 2027",\r\n"Pitch\nfinal",Not started,Sami,,\r\n';
    const r = depuisCsv(csv, 'Covoit campus 1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d.csv');
    expect(r.source).toBe('notion-csv');
    expect(r.nomProjet).toBe('Covoit campus');
    expect(r.taches).toHaveLength(3);
    expect(r.taches[0]).toMatchObject({ titre: 'Interviews, vague 1', statut: 'en_cours', responsable: 'Léa Martin', debut: '2026-12-19', echeance: '2026-12-23' });
    expect(r.taches[0].description).toBe('Tags : Recherche');
    expect(r.taches[1]).toMatchObject({ statut: 'faite', echeance: '2027-01-05' });
    expect(r.taches[2].titre).toBe('Pitch\nfinal');
    expect(r.personnes).toEqual(['Léa Martin', 'Sami']);
  });
  it('lit un export Trello : listes, cartes archivées ignorées, cases, membres', () => {
    const json = JSON.stringify({
      name: 'Hackathon',
      lists: [{ id: 'l1', name: 'À faire' }, { id: 'l2', name: 'En cours' }, { id: 'l3', name: 'Terminé' }, { id: 'l4', name: 'Vieux', closed: true }],
      members: [{ id: 'm1', fullName: 'Sami Diallo' }],
      cards: [
        { id: 'c1', name: 'Logo', idList: 'l2', idMembers: ['m1'], due: '2026-12-20T17:00:00.000Z', pos: 2 },
        { id: 'c2', name: 'Salle', idList: 'l1', pos: 1, desc: 'Amphi B' },
        { id: 'c3', name: 'Archivée', idList: 'l1', closed: true },
        { id: 'c4', name: 'Liste fermée', idList: 'l4' },
        { id: 'c5', name: 'Inscriptions', idList: 'l3' },
      ],
      checklists: [{ id: 'k1', idCard: 'c1', checkItems: [{ name: 'Croquis', state: 'complete', pos: 1 }, { name: 'Couleurs', state: 'incomplete', pos: 2 }] }],
    });
    const r = depuisTrello(json);
    expect(r.nomProjet).toBe('Hackathon');
    expect(r.taches.map((t) => t.titre)).toEqual(['Salle', 'Logo', 'Inscriptions']);
    expect(r.taches[1]).toMatchObject({ statut: 'en_cours', responsable: 'Sami Diallo', echeance: '2026-12-20', cases: [{ texte: 'Croquis', fait: true }, { texte: 'Couleurs', fait: false }] });
    expect(r.taches[2].statut).toBe('faite');
    expect(r.taches[0].description).toBe('Amphi B');
  });
  it('lit une page Notion en Markdown : le titre devient le nom de la page', () => {
    const r = depuisMarkdown('# Compte rendu\n\nOn garde **un seul campus**.\n', 'Compte rendu 0123456789abcdef0123456789abcdef.md');
    expect(r.notes).toEqual([{ titre: 'Compte rendu', contenu: 'On garde **un seul campus**.\n' }]);
  });
  it('lit un CSV d’Excel en français : point-virgule, accents Windows, durée', () => {
    const octets = Uint8Array.from('sep=;\r\nTâche;Échéance;Priorité;Durée\r\nRéviser;15/01/2027;Haute;1 h 30\r\nRelire;bientôt;Basse;2 jours\r\n', (c) => c.charCodeAt(0));
    const r = depuisCsv(decoderTexte(octets.buffer), 'taches.csv');
    expect(r.taches[0]).toMatchObject({ titre: 'Réviser', echeance: '2027-01-15', priorite: 3, duree: 90, description: null });
    expect(r.taches[1]).toMatchObject({ echeance: null, duree: null, priorite: 1, description: 'Échéance : bientôt\nDurée : 2 jours' });
  });
  it('lit une simple liste sans ligne de titres, sans perdre la première tâche', () => {
    expect(depuisCsv('Appeler Sami\nAcheter pain, lait\n').taches.map((t) => t.titre)).toEqual(['Appeler Sami', 'Acheter pain, lait']);
    const r = depuisCsv('Appeler Sami,15/01/2027,À faire\nMaquette,,En cours\n');
    expect(r.taches).toHaveLength(2);
    expect(r.taches[0]).toMatchObject({ titre: 'Appeler Sami', echeance: '2027-01-15', statut: 'a_faire' });
    expect(r.taches[1].statut).toBe('en_cours');
  });
  it('relit le modèle à remplir, et accepte un fichier vide', () => {
    const r = depuisCsv(modeleCsv());
    expect(r.ignores).toEqual([]);
    expect(r.taches.map((t) => t.duree)).toEqual([15, 90]);
    expect(depuisCsv('').taches).toEqual([]);
  });
  it('n’ajoute pas deux fois la même tâche', () => {
    const { taches } = depuisCsv('Titre,Échéance\nMaquette,2027-01-05\nPitch,\n');
    expect(separerDoublons(taches, [{ titre: 'maquette ', echeance: '2027-01-05' }])).toMatchObject({ doublons: 1, nouvelles: [{ titre: 'Pitch' }] });
  });
  it('comprend les dates et statuts courants', () => {
    expect(dateDepuis('12/25/2026')).toBe('2026-12-25');
    expect(dateDepuis('45/45/2026')).toBeNull();
    expect(dateDepuis('19/12/2026')).toBe('2026-12-19');
    expect(dateDepuis('19 déc. 2026')).toBe('2026-12-19');
    expect(dateDepuis('2026-12-19T10:00')).toBe('2026-12-19');
    expect(dateDepuis('demain')).toBeNull();
    expect(statutDepuis('Bloqué')).toBe('bloquee');
    expect(statutDepuis('Not started')).toBe('a_faire');
    expect(casesDepuis('[x] A | [ ] B')).toEqual([{ texte: 'A', fait: true }, { texte: 'B', fait: false }]);
  });
});

describe('Export puis import : rien ne se perd', () => {
  it('les tâches ressortent en CSV et reviennent à l’identique', () => {
    const t = [
      tache('Interviews, vague 1', { duree: 90, tete: 'pleine', statut: 'en_cours', responsable_id: 'lea', debut: '2026-12-19', echeance: '2026-12-23', priorite: 3, description: 'Ligne 1\nLigne "2"', cases: [{ texte: 'Lycée', fait: true }, { texte: 'IUT', fait: false }] }),
      tache('Maquette', { fait: 1, statut: 'faite' }),
      tache('Attendre la mairie', { statut: 'bloquee', priorite: 1 }),
    ];
    const csv = tachesVersCsv(t, [projet], [lea]);
    expect(lireCsvBrut(csv)[0][0]).toBe('Titre');
    const r = depuisCsv(csv, 'export.csv');
    expect(r.nomProjet).toBe('Covoit campus');
    expect(r.ignores).toEqual([]);
    expect(r.taches).toEqual([
      { titre: 'Interviews, vague 1', statut: 'en_cours', responsable: 'Léa Martin', debut: '2026-12-19', echeance: '2026-12-23', description: 'Ligne 1\nLigne "2"', priorite: 3, cases: [{ texte: 'Lycée', fait: true }, { texte: 'IUT', fait: false }], duree: 90, tete: 'pleine' },
      { titre: 'Maquette', statut: 'faite', responsable: null, debut: null, echeance: null, description: null, priorite: 2, cases: [], duree: 60, tete: null },
      { titre: 'Attendre la mairie', statut: 'bloquee', responsable: null, debut: null, echeance: null, description: null, priorite: 1, cases: [], duree: 60, tete: null },
    ]);
  });
  it('les notes ressortent en Markdown et reviennent page par page', () => {
    const note = (titre: string, contenu: string, i: number): Note => ({ ...commun, id: `n${i}`, projet_id: 'p1', titre, contenu, ordre: i });
    const pages = [note('Sujet', '## Le problème\n\n- [ ] interroger 5 étudiants\n', 0), note('Idées', '- mode hors ligne\n', 1)];
    expect(depuisMarkdown(notesVersMarkdown(pages), 'notes.md').notes).toEqual(pages.map((p) => ({ titre: p.titre, contenu: p.contenu })));
    expect(depuisMarkdown(notesVersMarkdown([pages[0]]), 'notes.md').notes).toEqual([{ titre: 'Sujet', contenu: pages[0].contenu }]);
  });
});

describe('Notes en Markdown', () => {
  it('coche une case dans le texte', () => {
    expect(basculerCase('- [ ] a\n- [x] b', 0)).toBe('- [x] a\n- [x] b');
    expect(basculerCase('- [ ] a\n- [x] b', 1)).toBe('- [ ] a\n- [ ] b');
  });
});
