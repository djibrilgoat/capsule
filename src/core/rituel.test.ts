import { describe, expect, it } from 'vitest';
import type { Activite, Echeance, EntreeJournal, Projet, Tache } from './models';
import { calculerAlertes } from './alertes';
import { calculerReprise, doitAfficherReprise, enPause, mesurerReprises, projetsSansBilan, semaineChargee } from './rituel';
import { genererPoint, pointEnHtml } from './pointEtape';
import { rappelsAEnvoyer } from './rappels';
import { MODELES } from './modeles';
import { lireMontant } from '../screens/projets/memoire';

const now = new Date('2026-12-21T10:00:00'); // un lundi
const commun = { user_id: 'u', created_at: '2026-11-01T08:00:00.000Z', updated_at: '2026-11-01T08:00:00.000Z', deleted_at: null };
const projet = (p: Partial<Projet> = {}): Projet => ({
  ...commun,
  id: 'p1',
  espace_id: null,
  nom: 'Covoit campus',
  type: 'entrepreneurial',
  etapes: ['Idée', 'Problème vérifié', 'Prototype'],
  etape_courante: 0,
  echeance: null,
  statut: 'actif',
  description: null,
  mots_cles: [],
  ...p,
});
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
const activite = (date: string, texte: string, p: Partial<Activite> = {}): Activite => ({ ...commun, id: `a${++n}`, date, type: 'note', texte, source: 'manuel', externe_id: null, url: null, projet_id: 'p1', lien_id: null, ...p });
const entree = (date: string, texte: string, type: 'decision' | 'appris' = 'decision'): EntreeJournal => ({ ...commun, id: `j${++n}`, projet_id: 'p1', type, texte, raison: null, date });
const echeance = (debut: string, type: Echeance['type'], p: Partial<Echeance> = {}): Echeance => ({ ...commun, id: `e${++n}`, titre: `${type} ${debut}`, debut, fin: null, journee: 0, type, source: 'manuel', externe_id: null, url: null, lieu: null, projet_id: null, espace_id: null, ...p });

describe('Reprise', () => {
  it('s’affiche après plus de sept jours d’absence, pas avant', () => {
    expect(doitAfficherReprise(projet(), '2026-12-10T10:00:00.000Z', 7, now)).toBe(true);
    expect(doitAfficherReprise(projet(), '2026-12-18T10:00:00.000Z', 7, now)).toBe(false);
    expect(doitAfficherReprise(projet(), null, 7, now)).toBe(false);
  });
  it('s’affiche le jour où la pause se termine, et se tait pendant la pause', () => {
    expect(doitAfficherReprise(projet({ pause: '2026-12-21' }), '2026-12-19T10:00:00.000Z', 7, now)).toBe(true);
    expect(doitAfficherReprise(projet({ pause: '2027-01-05' }), '2026-12-01T10:00:00.000Z', 7, now)).toBe(false);
    expect(enPause(projet({ pause: '2027-01-05' }), now)).toBe(true);
  });
  it('résume ce qui a changé, le Journal, ce qui attend et la prochaine action', () => {
    const r = calculerReprise(
      projet(),
      {
        activites: [activite('2026-12-15T10:00:00.000Z', '3 commits'), activite('2026-12-01T10:00:00.000Z', 'ancien')],
        journal: [entree('2026-12-16T10:00:00.000Z', 'Un seul campus'), entree('2026-11-20T10:00:00.000Z', 'Prix libre', 'appris')],
        taches: [tache('Vieille tâche'), tache('Tester', { priorite: 3, created_at: '2026-12-15T14:00:00.000Z' }), tache('Faite', { fait: 1, fait_le: '2026-12-17T10:00:00.000Z' })],
        notes: [],
        personnes: [],
      },
      '2026-12-10T10:00:00.000Z',
      now,
    );
    expect(r.jours).toBe(11);
    expect(r.changements.map((c) => c.texte)).toEqual(['Fait : Faite', 'Décision : Un seul campus', 'Nouvelle tâche : Tester', '3 commits']);
    expect(r.journal).toHaveLength(2);
    expect(r.enAttente.map((t) => t.titre)).toEqual(['Vieille tâche']);
    expect(r.prochaine?.titre).toBe('Tester');
  });
  it('mesure la part des projets repris après une pause', () => {
    const m = mesurerReprises([projet()], { activites: [activite('2026-11-02T10:00:00.000Z', 'a'), activite('2026-11-20T10:00:00.000Z', 'b'), activite('2026-12-20T10:00:00.000Z', 'c')], journal: [], taches: [] }, now);
    expect(m).toEqual({ avecPause: 1, repris: 1 });
  });
});

describe('Bilan du lundi', () => {
  it('attend tant qu’il n’est ni fait ni passé cette semaine, et jamais pour un projet en pause', () => {
    const p = projet();
    expect(projetsSansBilan([p], [], {}, now)).toHaveLength(1);
    expect(projetsSansBilan([p], [activite('2026-12-21T09:00:00.000Z', 'Bilan', { source: 'bilan' })], {}, now)).toHaveLength(0);
    expect(projetsSansBilan([p], [activite('2026-12-14T09:00:00.000Z', 'Bilan', { source: 'bilan' })], {}, now)).toHaveLength(1);
    expect(projetsSansBilan([p], [], { p1: '2026-12-21' }, now)).toHaveLength(0);
    expect(projetsSansBilan([projet({ pause: '2027-01-10' })], [], {}, now)).toHaveLength(0);
  });
});

describe('Alertes du rituel', () => {
  const base = { echeances: [], documents: [], objectifs: [], espaces: [], contexte: { documents: [], projets: [], sessions: [], objectifProjets: [] }, journal: [], projetPersonnes: [] };
  it('se taisent pour un projet en pause, même après 14 jours sans rien', () => {
    const vieux = projet({ updated_at: '2026-11-01T08:00:00.000Z' });
    expect(calculerAlertes({ ...base, projets: [vieux], activites: [], taches: [] }, now).some((a) => a.type === 'inactif')).toBe(true);
    const enPauseP = { ...vieux, pause: '2027-01-10' };
    expect(calculerAlertes({ ...base, projets: [enPauseP], activites: [], taches: [] }, now)).toEqual([]);
  });
  it('repèrent un projet sans prochaine action, et « Problème vérifié » sans rien d’appris', () => {
    const p = projet({ etape_courante: 1, updated_at: '2026-12-20T08:00:00.000Z' });
    const types = calculerAlertes({ ...base, projets: [p], activites: [], taches: [] }, now).map((a) => a.type);
    expect(types).toContain('sans_action');
    expect(types).toContain('appris');
  });
  it('proposent le point d’étape avant un rendez-vous, et signalent une semaine chargée', () => {
    const p = projet({ updated_at: '2026-12-20T08:00:00.000Z' });
    const ech = [echeance('2026-12-23T14:00:00', 'rdv', { projet_id: 'p1' }), echeance('2026-12-22T09:00:00', 'partiel'), echeance('2026-12-24T09:00:00', 'partiel')];
    const types = calculerAlertes({ ...base, echeances: ech, projets: [p], activites: [], taches: [tache('x')] }, now).map((a) => a.type);
    expect(types).toContain('point');
    expect(types).toContain('chargee');
    expect(semaineChargee(ech, now).chargee).toBe(true);
  });
});

describe('Point d’étape', () => {
  it('reprend la fiche, l’étape, le Journal depuis le dernier point, ce qui bloque et la suite', () => {
    const p = projet({ probleme: 'Trop de voitures vides', dernier_point: '2026-12-10T10:00:00.000Z', etape_courante: 1 });
    const s = genererPoint(p, { journal: [entree('2026-12-12T10:00:00.000Z', 'Un seul campus'), entree('2026-12-01T10:00:00.000Z', 'Ancien')], taches: [tache('Bloquée', { statut: 'bloquee' }), tache('Suite', { priorite: 3 })], personnes: [] }, now);
    expect(s.map((x) => x.cle)).toEqual(['projet', 'etape', 'journal', 'bloque', 'suite']);
    expect(s[0].texte).toContain('Trop de voitures vides');
    expect(s[1].texte).toContain('Étape 2 sur 3 : Problème vérifié');
    expect(s[2].texte).toContain('Un seul campus');
    expect(s[2].texte).not.toContain('Ancien');
    expect(s[3].texte).toContain('Bloquée');
    expect(s[4].texte).toContain('Suite');
    const html = pointEnHtml(p, s, now);
    expect(html).toContain('<li>Décidé : Un seul campus</li>');
    expect(html).toContain('Point d’étape du 21 décembre 2026');
  });
});

describe('Rappels', () => {
  it('une notification pour les tâches du jour, une avant un rendez-vous, aucune pour un projet en pause, jamais deux fois', () => {
    const taches = [tache('Pitch', { echeance: '2026-12-21' }), tache('Endormie', { echeance: '2026-12-21', projet_id: 'p2' })];
    const echs = [echeance('2026-12-21T10:30:00', 'rdv')];
    const projets = [projet(), projet({ id: 'p2', pause: '2027-01-10' })];
    const r = rappelsAEnvoyer({ taches, echeances: echs, projets }, new Set(), now);
    expect(r.map((x) => x.titre)).toEqual(['Une tâche pour aujourd’hui', 'À 10:30 : rdv 2026-12-21T10:30:00']);
    expect(rappelsAEnvoyer({ taches, echeances: echs, projets }, new Set(r.map((x) => x.cle)), now)).toEqual([]);
  });
});

describe('Modèles de projet et budget', () => {
  it('six modèles, chacun avec ses étapes et cinq premières tâches', () => {
    expect(MODELES).toHaveLength(6);
    for (const m of MODELES) {
      expect(m.etapes.length).toBeGreaterThanOrEqual(4);
      expect(m.taches.length).toBe(5);
      for (const k of Object.keys(m.passages)) expect(Number(k)).toBeLessThan(m.etapes.length);
    }
  });
  it('lit les montants tapés à la main', () => {
    expect(lireMontant('12,50')).toBe(1250);
    expect(lireMontant('1 200 €')).toBe(120000);
    expect(lireMontant('abc')).toBeNull();
    expect(lireMontant('0')).toBeNull();
  });
});

describe('Note de sortie', () => {
  it('ignore les cases vides, et une note toute vide ne compte pas', async () => {
    const { nettoyerNote } = await import('./rituel');
    expect(nettoyerNote({ ou: '  ', decide: '', bloque: '', action: '', previent: '' }, now)).toBeNull();
    const n = nettoyerNote({ ou: ' Prototype prêt ', decide: '', bloque: '', action: 'Relancer Inès', previent: 'Sami' }, now)!;
    expect(n).toMatchObject({ ou: 'Prototype prêt', action: 'Relancer Inès', previent: 'Sami', date: now.toISOString() });
  });
  it('se relit seulement pour la dernière pause', async () => {
    const { noteARelire } = await import('./rituel');
    const note = { ou: 'x', decide: '', bloque: '', action: 'y', previent: '', date: '2026-12-01T10:00:00.000Z' };
    expect(noteARelire(projet({ note_sortie: note, pause_debut: '2026-12-01' }))).toEqual(note);
    expect(noteARelire(projet({ note_sortie: note, pause_debut: '2026-12-15' }))).toBeNull();
    expect(noteARelire(projet({ note_sortie: null, pause_debut: '2026-12-01' }))).toBeNull();
  });
});

describe('Tailles et énergie', () => {
  it('lit la taille dans la durée', async () => {
    const { tailleDe } = await import('./taches');
    expect([tailleDe(15), tailleDe(30), tailleDe(45), tailleDe(60), tailleDe(120), tailleDe(180), tailleDe(0)]).toEqual(['s', 's', 'm', 'm', 'l', 'l', 'm']);
  });
  it('tête vide : propose une tâche tête vide, sinon la plus petite', async () => {
    const { prochainesActions } = await import('./taches');
    const lourde = tache('Écrire le plan', { tete: 'pleine', priorite: 3 });
    const petite = tache('Lister 10 personnes', { duree: 15 });
    const envoi = tache('Envoyer les messages', { tete: 'vide' });
    const moi = (e: 'pleine' | 'vide' | null, l: Tache[]) => prochainesActions(l, [projet()], [], now, e)[0].tache.titre;
    expect(moi(null, [lourde, petite, envoi])).toBe('Écrire le plan');
    expect(moi('vide', [lourde, petite, envoi])).toBe('Envoyer les messages');
    expect(moi('vide', [lourde, petite])).toBe('Lister 10 personnes');
    expect(moi('pleine', [envoi, petite, lourde])).toBe('Écrire le plan');
  });
});
