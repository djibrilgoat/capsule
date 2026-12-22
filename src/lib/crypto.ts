/**
 * Dérivation de clé et chiffrement local (WebCrypto).
 * La clé dérivée du mot de passe déverrouille la base SQLCipher (bureau)
 * ou chiffre l'instantané de la base en AES-GCM (mode navigateur).
 */
const ITERATIONS = 310_000;
const enc = new TextEncoder();

export function toHex(buf: ArrayBuffer | Uint8Array): string {
  const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
}
export function fromHex(hex: string): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(new ArrayBuffer(hex.length / 2));
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}
export function randomHex(bytes = 16): string {
  const b = new Uint8Array(bytes);
  crypto.getRandomValues(b);
  return toHex(b);
}

/** Clé brute de 256 bits, en hexadécimal. */
export async function deriveKeyHex(password: string, saltHex: string, iterations = ITERATIONS): Promise<string> {
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(saltHex), iterations },
    base,
    256,
  );
  return toHex(bits);
}

/** Empreinte de la clé, stockée pour vérifier un mot de passe sans ouvrir la base. */
export async function verifierFor(keyHex: string): Promise<string> {
  const data = new Uint8Array([...fromHex(keyHex), ...enc.encode('capsule-verif')]);
  return toHex(await crypto.subtle.digest('SHA-256', data));
}

async function aesKey(keyHex: string): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', fromHex(keyHex), 'AES-GCM', false, ['encrypt', 'decrypt']);
}

export async function encryptBytes(
  keyHex: string,
  data: Uint8Array<ArrayBuffer>,
): Promise<{ iv: string; data: ArrayBuffer }> {
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);
  const out = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(keyHex), data);
  return { iv: toHex(iv), data: out };
}

export async function decryptBytes(keyHex: string, ivHex: string, data: ArrayBuffer): Promise<Uint8Array> {
  const out = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromHex(ivHex) }, await aesKey(keyHex), data);
  return new Uint8Array(out);
}

/**
 * Enveloppe : la clé de la base, chiffrée par une autre clé (mot de passe ou clé de secours).
 * Changer ou retirer le mot de passe ne touche donc jamais à la base elle-même.
 */
export interface Enveloppe {
  salt: string;
  iv: string;
  data: string;
}

export async function envelopper(cleHex: string, secret: string): Promise<Enveloppe> {
  const salt = randomHex(16);
  const k = await deriveKeyHex(secret, salt);
  const { iv, data } = await encryptBytes(k, fromHex(cleHex));
  return { salt, iv, data: toHex(data) };
}

/** Renvoie la clé, ou null si le secret est faux. */
export async function ouvrirEnveloppe(e: Enveloppe, secret: string): Promise<string | null> {
  try {
    const k = await deriveKeyHex(secret, e.salt);
    return toHex(await decryptBytes(k, e.iv, fromHex(e.data).buffer));
  } catch {
    return null;
  }
}

/** Clé de secours lisible : 6 groupes de 4 caractères, sans 0/O ni 1/I. */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function codeSecours(): string {
  const b = new Uint8Array(24);
  crypto.getRandomValues(b);
  const c = [...b].map((x) => ALPHABET[x % 32]).join('');
  return c.match(/.{4}/g)!.join('-');
}
export const normaliserCode = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, '');
