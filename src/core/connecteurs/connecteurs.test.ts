import { describe, expect, it } from 'vitest';
import { parseCsv, parseDateFr, parseMontant, statutDepuis } from './csvFactures';
import { repoDepuis } from './github';
import { adressesIcal, deviner, expand, ical, parseIcal } from './ical';
import type { ContexteSynchro } from './types';
import { pageDepuis } from './notion';
import { trouverProjet } from './types';
import type { Projet } from '../models';

const ICS = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'BEGIN:VEVENT',
  'UID:abc@google.com',
  'DTSTART:20261128T080000Z',
  'DTEND:20261128T100000Z',
  'SUMMARY:Partiel — Comptabilité',
  'LOCATION:Amphi B\\, bâtiment 2',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:rec@google.com',
  'DTSTART;TZID=Europe/Paris:20261102T090000',
  'DTEND;TZID=Europe/Paris:20261102T120000',
  'RRULE:FREQ=WEEKLY;BYDAY=MO,WE;COUNT=6',
  'SUMMARY:Cours de marketing',
  'DESCRIPTION:Lien : https://meet.google.com/abc-defg-hij',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:jour@google.com',
  'DTSTART;VALUE=DATE:20261212',
  'SUMMARY:Rendu projet tutoré',
  'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');

describe('Connecteur iCal', () => {
  it('lit les événements, échappements et journées entières', () => {
    const ev = parseIcal(ICS);
    expect(ev).toHaveLength(3);
    expect(ev[0].location).toBe('Amphi B, bâtiment 2');
    expect(ev[0].start.toISOString()).toBe('2026-11-28T08:00:00.000Z');
    expect(ev[2].allDay).toBe(true);
  });

  it('déplie une récurrence hebdomadaire', () => {
    const ev = parseIcal(ICS)[1];
    const occ = expand(ev, new Date(2026, 10, 1), new Date(2026, 11, 31));
    expect(occ).toHaveLength(6);
    expect(occ.map((o) => o.start.getDay())).toEqual([1, 3, 1, 3, 1, 3]);
  });

  it('devine le type d’échéance', () => {
    expect(deviner('Partiel de compta')).toBe('partiel');
    expect(deviner('Rendu projet tutoré')).toBe('rendu');
    expect(deviner('Appel client')).toBe('reunion');
    expect(deviner('TD de stats')).toBe('cours');
  });
});

describe('Connecteur factures', () => {
  it('lit un CSV français', () => {
    const rows = parseCsv('Numéro;Client;Montant TTC;Statut;Date\nF-011;"Studio Nord";"1 800,50 €";Envoyée;03/11/2026\n');
    expect(rows).toHaveLength(2);
    expect(rows[1][1]).toBe('Studio Nord');
    expect(parseMontant(rows[1][2])).toBe(1800.5);
    expect(parseMontant('1,234.56')).toBe(1234.56);
    expect(statutDepuis('Payée')).toBe('paye');
    expect(statutDepuis('Impayée')).toBe('impaye');
    expect(statutDepuis('En attente')).toBe('envoye');
    expect(new Date(parseDateFr('03/11/2026')!).getMonth()).toBe(10);
  });
});

describe('Identifiants externes', () => {
  it('reconnaît dépôts GitHub et pages Notion', () => {
    expect(repoDepuis('https://github.com/toi/mon-projet.git')).toBe('toi/mon-projet');
    expect(repoDepuis('toi/mon-projet')).toBe('toi/mon-projet');
    expect(repoDepuis('pas un dépôt')).toBeNull();
    expect(pageDepuis('https://www.notion.so/Brief-client-0123456789abcdef0123456789abcdef')).toBe('01234567-89ab-cdef-0123-456789abcdef');
  });

  it('rattache un titre au bon projet par ses mots-clés', () => {
    const p = (nom: string, mots_cles: string[]) => ({ id: nom, nom, mots_cles, statut: 'actif' }) as unknown as Projet;
    const projets = [p('Site Boulangerie Martin', ['boulangerie']), p('Mémoire', ['memoire'])];
    expect(trouverProjet('Appel client — Boulangerie Martin', projets)?.id).toBe('Site Boulangerie Martin');
    expect(trouverProjet('RDV directeur de mémoire', projets)?.id).toBe('Mémoire');
    expect(trouverProjet('Dentiste', projets)).toBeNull();
  });
});

describe('Agenda iCal : plusieurs agendas', () => {
  const agenda = (uid: string, titre: string) =>
    ['BEGIN:VCALENDAR', 'BEGIN:VEVENT', `UID:${uid}`, `SUMMARY:${titre}`, 'DTSTART;TZID=Europe/Paris:20261204T080000', 'DTEND;TZID=Europe/Paris:20261204T100000', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');

  it('lit les adresses, sans doublon ni texte parasite', () => {
    expect(adressesIcal('webcal://a.fr/x.ics', ' https://b.fr/cours.ics, https://a.fr/x.ics\nrien')).toEqual(['https://a.fr/x.ics', 'https://b.fr/cours.ics']);
  });

  it('réunit l’agenda principal et l’agenda de cours', async () => {
    const pages: Record<string, string> = { 'https://a.fr/perso.ics': agenda('p1', 'Dentiste'), 'https://b.fr/cours.ics': agenda('c1', 'TD de droit') };
    const ctx = {
      config: {},
      secret: async (c: string) => (c === 'url' ? 'https://a.fr/perso.ics' : c === 'autres' ? 'https://b.fr/cours.ics' : null),
      projets: [],
      fetch: async (u: string) => (pages[u] ? new Response(pages[u]) : new Response('', { status: 404 })),
      now: new Date(2026, 11, 3, 12),
    } as unknown as ContexteSynchro;
    const r = await ical.synchroniser(ctx);
    expect(r.echeances?.map((e) => e.titre).sort()).toEqual(['Dentiste', 'TD de droit']);
    expect(r.echeances?.find((e) => e.titre === 'TD de droit')?.type).toBe('cours');
    expect(r.message).toContain('2 agendas');
  });

  it('dit quel agenda ne répond pas', async () => {
    const ctx = {
      config: {},
      secret: async (c: string) => (c === 'url' ? 'https://a.fr/perso.ics' : 'https://b.fr/perdu.ics'),
      projets: [],
      fetch: async (u: string) => (u.includes('perso') ? new Response(agenda('p1', 'Dentiste')) : new Response('', { status: 404 })),
      now: new Date(2026, 11, 3, 12),
    } as unknown as ContexteSynchro;
    await expect(ical.synchroniser(ctx)).rejects.toThrow('L’agenda n°2 a répondu 404');
  });
});
