import { afterEach, describe, expect, it, vi } from 'vitest';
// @ts-expect-error fonction du site, en JavaScript
import * as avis from '../../site/functions/api/avis.js';

const requete = (corps: unknown) => new Request('https://capsule.test/api/avis', { method: 'POST', body: JSON.stringify(corps), headers: { 'Content-Type': 'application/json' } });

describe('Donner mon avis (serveur)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('envoie le texte par e-mail, sans rien d’autre', async () => {
    const envoi = vi.fn(async () => new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', envoi);
    const r = await avis.onRequestPost({ request: requete({ message: 'Il manque un mode sombre plus doux.', version: '0.16.0', systeme: 'Windows' }), env: { RESEND_API_KEY: 'k', CONTACT_TO: 'moi@capsule.test' } });
    expect(r.status).toBe(200);
    expect(r.headers.get('Access-Control-Allow-Origin')).toBe('*');
    const corps = JSON.parse((envoi.mock.calls[0] as unknown as [string, { body: string }])[1].body);
    expect(corps.subject).toContain('0.16.0');
    expect(corps.text).toContain('mode sombre');
    expect(corps.reply_to).toBeUndefined();
  });

  it('refuse un avis vide et prévient si rien n’est configuré', async () => {
    expect((await avis.onRequestPost({ request: requete({ message: ' ' }), env: {} })).status).toBe(422);
    expect((await avis.onRequestPost({ request: requete({ message: 'Bien' }), env: {} })).status).toBe(503);
  });
});
