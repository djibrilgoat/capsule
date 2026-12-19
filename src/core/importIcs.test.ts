import { describe, expect, it } from 'vitest';
import { preparerImport, SOURCE_IMPORT } from './importIcs';

const ICS = `BEGIN:VCALENDAR
VERSION:2.0
BEGIN:VEVENT
UID:cours-1
SUMMARY:TD Statistiques
DTSTART:20261221T080000Z
DTEND:20261221T100000Z
RRULE:FREQ=WEEKLY;COUNT=3
LOCATION:Salle B204
END:VEVENT
BEGIN:VEVENT
UID:partiel-1
SUMMARY:Partiel de droit
DTSTART;VALUE=DATE:20270112
END:VEVENT
BEGIN:VEVENT
UID:annule
SUMMARY:Cours annulé
STATUS:CANCELLED
DTSTART:20261222T080000Z
END:VEVENT
END:VCALENDAR`;

const now = new Date('2026-12-19T10:00:00Z');

describe('import .ics', () => {
  it('crée une échéance par occurrence, sans les annulés', () => {
    const { nouvelles, dejaLa } = preparerImport(ICS, [], [], now);
    expect(nouvelles).toHaveLength(4);
    expect(dejaLa).toBe(0);
    expect(nouvelles.every((e) => e.source === SOURCE_IMPORT)).toBe(true);
    const partiel = nouvelles.find((e) => e.titre === 'Partiel de droit');
    expect(partiel?.journee).toBe(1);
    expect(partiel?.type).toBe('partiel');
  });

  it('ne recrée pas ce qui a déjà été importé', () => {
    const premier = preparerImport(ICS, [], [], now).nouvelles;
    const existantes = premier.map((e) => ({ externe_id: e.externe_id as string, source: SOURCE_IMPORT }));
    const second = preparerImport(ICS, existantes, [], now);
    expect(second.nouvelles).toHaveLength(0);
    expect(second.dejaLa).toBe(4);
  });

  it('refuse un fichier sans événement', () => {
    expect(() => preparerImport('pas un agenda', [], [], now)).toThrow(/aucun événement/);
  });
});
