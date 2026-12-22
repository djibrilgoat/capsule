import { describe, expect, it } from 'vitest';
import { codeSecours, envelopper, normaliserCode, ouvrirEnveloppe, randomHex } from './crypto';

describe('Verrouillage facultatif', () => {
  it('range la clé dans une enveloppe que seul le bon secret ouvre', async () => {
    const cle = randomHex(32);
    const e = await envelopper(cle, 'un mot de passe');
    expect(await ouvrirEnveloppe(e, 'un mot de passe')).toBe(cle);
    expect(await ouvrirEnveloppe(e, 'un autre')).toBeNull();
  });

  it('donne une clé de secours lisible, tolérante à la saisie', async () => {
    const code = codeSecours();
    expect(code).toMatch(/^([A-HJ-NP-Z2-9]{4}-){5}[A-HJ-NP-Z2-9]{4}$/);
    const cle = randomHex(32);
    const e = await envelopper(cle, normaliserCode(code));
    expect(await ouvrirEnveloppe(e, normaliserCode(` ${code.toLowerCase().replace(/-/g, ' ')} `))).toBe(cle);
  });
});
