import { describe, expect, it } from 'vitest';
import type { Echeance, Projet, Tache } from './models';
import { heure, lienGoogleAgenda, limiteDe, planifier, PLAN_DEFAUT } from './plan';

const commun = { user_id: 'u', created_at: '2026-12-01T08:00:00.000Z', updated_at: '2026-12-01T08:00:00.000Z', deleted_at: null };
let n = 0;
const tache = (titre: string, p: Partial<Tache> = {}): Tache => ({
  ...commun,
  id: `t${++n}`,
  titre,
  projet_id: null,
  fait: 0,
  fait_le: null,
  echeance: null,
  statut: 'a_faire',
  responsable_id: null,
  debut: null,
  description: null,
  cases: [],
  position: 0,
  duree: 60,
  ordre: n,
  reporte_au: null,
  priorite: 2,
  ...p,
});
const projet = (id: string, echeance: string | null): Projet => ({
  ...commun,
  id,
  espace_id: null,
  nom: `Projet ${id}`,
  type: 'client',
  etapes: [],
  etape_courante: 0,
  echeance,
  statut: 'actif',
  description: null,
  mots_cles: [],
});
const evt = (titre: string, debut: string, fin: string, type: Echeance['type'] = 'cours'): Echeance => ({
  ...commun,
  id: titre,
  titre,
  debut: new Date(debut).toISOString(),
  fin: new Date(fin).toISOString(),
  journee: 0,
  type,
  source: 'manuel',
  externe_id: null,
  url: null,
  lieu: null,
  projet_id: null,
  espace_id: null,
});

// Mercredi 2 décembre 2026, 8 h du matin (heure locale).
const MAINTENANT = new Date(2026, 11, 2, 8, 0);

describe('Plan du jour', () => {
  it('place les tâches dans les trous de l’agenda, la plus urgente d’abord', () => {
    const projets = [projet('boulangerie', new Date(2026, 11, 4, 18).toISOString())];
    const taches = [
      tache('Ranger le bureau'),
      tache('Avancer la maquette', { projet_id: 'boulangerie', duree: 120 }),
      tache('Appeler la CAF', { echeance: '2026-12-03', duree: 30 }),
    ];
    const agenda = [evt('Cours', '2026-12-02T09:00:00', '2026-12-02T12:00:00'), evt('Service', '2026-12-02T18:00:00', '2026-12-02T23:00:00', 'travail')];
    const plan = planifier(taches, projets, agenda, MAINTENANT);
    const auj = plan.jours[0];
    expect(auj.jour).toBe('2026-12-02');
    // Rien pendant le cours (9 h – 12 h) : la CAF (pour demain) passe en premier, à 12 h 15.
    expect(auj.blocs.map((b) => [b.tache.titre, heure(b.debut), heure(b.fin)])).toEqual([
      ['Appeler la CAF', '12 h 15', '12 h 45'],
      ['Avancer la maquette', '13 h', '15 h'],
      ['Ranger le bureau', '15 h 15', '16 h 15'],
    ]);
    // Rien ne chevauche le service du soir.
    expect(auj.blocs.every((b) => b.fin <= 17 * 60 + 45)).toBe(true);
  });

  it('ne dépasse jamais 3 blocs principaux par jour et continue le lendemain', () => {
    const taches = Array.from({ length: 6 }, (_, i) => tache(`Tâche ${i}`, { duree: 60 }));
    const plan = planifier(taches, [], [], MAINTENANT);
    expect(plan.jours[0].blocs).toHaveLength(PLAN_DEFAUT.maxBlocs);
    expect(plan.jours[1].blocs).toHaveLength(3);
  });

  it('glisse jusqu’à 2 petites tâches en plus des blocs principaux', () => {
    const taches = [...Array.from({ length: 3 }, (_, i) => tache(`Grosse ${i}`, { duree: 60 })), tache('Petite A', { duree: 15, priorite: 1 }), tache('Petite B', { duree: 15, priorite: 1 }), tache('Petite C', { duree: 15, priorite: 1 })];
    const auj = planifier(taches, [], [], MAINTENANT).jours[0];
    expect(auj.blocs.filter((b) => !b.petit).map((b) => b.tache.titre)).toEqual(['Grosse 0', 'Grosse 1', 'Grosse 2']);
    expect(auj.blocs.filter((b) => b.petit)).toHaveLength(2);
  });

  it('passe la priorité haute avant la basse, et l’urgent avant tout', () => {
    const taches = [
      tache('Basse', { priorite: 1 }),
      tache('Haute', { priorite: 3 }),
      tache('Moyenne mais pour demain', { priorite: 2, echeance: '2026-12-03' }),
    ];
    const plan = planifier(taches, [], [], MAINTENANT);
    expect(plan.jours[0].blocs.map((b) => b.tache.titre)).toEqual(['Moyenne mais pour demain', 'Haute', 'Basse']);
  });

  it('un jour chargé : la petite tâche facile se glisse entre deux cours', () => {
    const agenda = [
      evt('Cours 1', '2026-12-02T09:00:00', '2026-12-02T12:00:00'),
      evt('Cours 2', '2026-12-02T12:45:00', '2026-12-02T18:00:00'),
      evt('Service', '2026-12-02T18:30:00', '2026-12-02T23:00:00', 'travail'),
    ];
    const taches = [tache('Gros dossier', { priorite: 3, duree: 120 }), tache('Répondre au mail', { priorite: 1, duree: 15 })];
    const auj = planifier(taches, [], agenda, MAINTENANT).jours[0];
    // Pas de place pour 2 h ce jour-là, mais le mail de 15 min tient dans la pause de midi.
    expect(auj.blocs.map((b) => [b.tache.titre, heure(b.debut)])).toEqual([['Répondre au mail', '12 h 15']]);
  });

  it('respecte « pas aujourd’hui » et ignore ce qui est fait', () => {
    const taches = [tache('Reportée', { reporte_au: '2026-12-03' }), tache('Faite', { fait: 1 })];
    const plan = planifier(taches, [], [], MAINTENANT);
    expect(plan.jours[0].blocs).toEqual([]);
    expect(plan.jours[1].blocs.map((b) => b.tache.titre)).toEqual(['Reportée']);
  });

  it('signale le retard et ce qui ne rentre pas avant la date limite', () => {
    const agenda = [evt('Stage', '2026-12-02T00:00:00', '2026-12-03T23:59:00', 'travail')];
    const taches = [tache('En retard', { echeance: '2026-12-01' }), tache('Trop serrée', { echeance: '2026-12-02', duree: 120 })];
    const plan = planifier(taches, [], agenda, MAINTENANT);
    expect(plan.enRetard.map((t) => t.titre)).toEqual(['En retard']);
    expect(plan.neRentrePas.map((x) => x.tache.titre)).toEqual(['Trop serrée']);
    expect(plan.jours[0].sansCreneau.map((t) => t.titre)).toEqual(['Trop serrée']);
  });

  it('prend la date limite du projet quand la tâche n’en a pas', () => {
    const p = projet('x', new Date(2026, 11, 10, 18).toISOString());
    expect(limiteDe(tache('a', { projet_id: 'x' }), [p])).toBe('2026-12-10');
    expect(limiteDe(tache('b', { projet_id: 'x', echeance: '2026-12-05' }), [p])).toBe('2026-12-05');
  });

  it('prépare un lien Google Agenda déjà rempli', () => {
    const t = tache('Réviser maths');
    const url = lienGoogleAgenda({ tache: t, jour: '2026-12-02', debut: 14 * 60, fin: 14 * 60 + 45 });
    expect(url).toContain('action=TEMPLATE');
    expect(decodeURIComponent(url)).toContain('20261202T140000/20261202T144500');
  });
});

describe('Durée tapée à la main', () => {
  it('comprend les façons courantes d’écrire une durée', async () => {
    const { lireDuree, libelleDuree } = await import('./taches');
    expect(['45', '45 min', '1h30', '1 h 30', '2h', '1,5 h', '90'].map(lireDuree)).toEqual([45, 45, 90, 90, 120, 90, 90]);
    expect(lireDuree('demain')).toBeNull();
    expect([15, 60, 90, 150].map(libelleDuree)).toEqual(['15 min', '1 h', '1 h 30', '2 h 30']);
  });
});
