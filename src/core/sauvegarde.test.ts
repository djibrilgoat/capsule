import { describe, expect, it, vi } from 'vitest';
vi.mock('../platform', () => ({ isTauri: false, invoke: vi.fn() }));
import { alerteSauvegarde, SAUVEGARDE_DEFAUT } from './sauvegarde';

const now = new Date('2026-12-19T10:00:00');

describe('alerte de sauvegarde', () => {
  it('se tait avant 14 jours', () => {
    const r = { ...SAUVEGARDE_DEFAUT, dossier: 'D:/Sauvegardes', derniere: '2026-12-10T09:00:00' };
    expect(alerteSauvegarde(r, '2026-01-01T00:00:00', now)).toBeNull();
  });
  it('alerte après 14 jours sans sauvegarde', () => {
    const r = { ...SAUVEGARDE_DEFAUT, dossier: 'D:/Sauvegardes', derniere: '2026-12-04T09:00:00' };
    const a = alerteSauvegarde(r, '2026-01-01T00:00:00', now);
    expect(a?.type).toBe('sauvegarde');
    expect(a?.titre).toMatch(/15 jours/);
  });
  it('compte depuis la création du compte si rien n’a jamais été sauvegardé', () => {
    expect(alerteSauvegarde(SAUVEGARDE_DEFAUT, '2026-12-15T00:00:00', now)).toBeNull();
    expect(alerteSauvegarde(SAUVEGARDE_DEFAUT, '2026-11-01T00:00:00', now)?.detail).toMatch(/Choisis un dossier/);
  });
});
