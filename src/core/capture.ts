/**
 * Capture : toute ta Capsule dans un seul fichier chiffré, pour la recharger sur un autre ordinateur.
 * Le fichier est chiffré avec la clé de ta capsule. Si elle est verrouillée, il faut son mot de passe
 * (ou sa clé de secours) pour l'ouvrir. Sinon, il s'ouvre comme elle : sans rien demander.
 * Les accès aux apps connectées (jetons) ne sont jamais dedans : il faudra les reconnecter.
 */
import { db, type SqlValue } from '../db';
import { decryptBytes, deriveKeyHex, encryptBytes, envelopper, normaliserCode, ouvrirEnveloppe, verifierFor, type Enveloppe } from '../lib/crypto';
import { AuthError, cleDeSession, getCurrentUser, installerProfil, profilCourant } from './auth';
import { TABLES, type Table, type User } from './models';
import { columns } from './repo';

/** Les partages ne voyagent pas : rejoindre la Constellation de nouveau depuis l'autre ordinateur. */
const NON_COPIEES = new Set<Table>(['partages']);

interface Contenu {
  tables: Partial<Record<Table, Record<string, SqlValue>[]>>;
  reglages: { cle: string; valeur: string; updated_at: string }[];
}
export interface Capture {
  format: 'capsule-capture';
  version: 1 | 2;
  cree_le: string;
  prenom: string;
  user_id: string;
  iv: string;
  data: string;
  /** Version 2 : la clé en clair (capsule non verrouillée), ou ses enveloppes. */
  cle?: string;
  verrou?: Enveloppe;
  secours?: Enveloppe;
  /** Version 1 : clé = mot de passe dérivé. */
  email?: string;
  salt?: string;
  verifier?: string;
}

export const captureVerrouillee = (c: Capture) => !c.cle;

function versBase64(buf: ArrayBuffer): string {
  const b = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}
function depuisBase64(s: string): ArrayBuffer {
  const bin = atob(s);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}

/** Prépare la capture de la Capsule ouverte, avec sa clé. */
export async function creerCapture(): Promise<{ texte: string; nom: string; elements: number }> {
  const key = cleDeSession();
  if (!key) throw new AuthError('Aucune capsule ouverte.');
  return creerCaptureAvecCle(key);
}

/** Même capture, avec une clé donnée (la sauvegarde automatique passe par ici). */
export async function creerCaptureAvecCle(key: string): Promise<{ texte: string; nom: string; elements: number }> {
  const u = getCurrentUser();
  const profil = profilCourant();
  if (!u || !profil) throw new AuthError('Aucune capsule ouverte.');
  if (key !== cleDeSession()) throw new AuthError('Clé de session invalide.');

  const contenu: Contenu = { tables: {}, reglages: [] };
  let elements = 0;
  for (const t of Object.keys(TABLES) as Table[]) {
    if (NON_COPIEES.has(t)) continue;
    const rows = await db().select<Record<string, SqlValue>>(`SELECT * FROM ${t} WHERE user_id = ? AND deleted_at IS NULL`, [u.id]);
    contenu.tables[t] = rows;
    elements += rows.length;
  }
  contenu.reglages = await db().select('SELECT cle, valeur, updated_at FROM reglages');

  const { iv, data } = await encryptBytes(key, new TextEncoder().encode(JSON.stringify(contenu)) as Uint8Array<ArrayBuffer>);
  const capture: Capture = {
    format: 'capsule-capture',
    version: 2,
    cree_le: new Date().toISOString(),
    prenom: u.prenom,
    user_id: u.id,
    iv,
    data: versBase64(data),
    ...(profil.cle ? { cle: profil.cle } : { verrou: profil.verrou, secours: profil.secours }),
  };
  // Date locale : une sauvegarde par jour de l'utilisateur, pas par jour UTC.
  const d = new Date();
  const jour = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const prenom = u.prenom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
  return { texte: JSON.stringify(capture), nom: `capsule-${prenom}-${jour}.capsule`, elements };
}

/** Télécharge la capture (fichier .capsule). */
export async function telechargerCapture(): Promise<number> {
  const { texte, nom, elements } = await creerCapture();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([texte], { type: 'application/octet-stream' }));
  a.download = nom;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return elements;
}

/** Lit l'en-tête d'un fichier de capture (prénom, date) sans le déchiffrer. */
export function lireCapture(texte: string): Capture {
  let c: Capture;
  try {
    c = JSON.parse(texte) as Capture;
  } catch {
    throw new AuthError('Ce fichier n’est pas une capture Capsule.');
  }
  if (c?.format !== 'capsule-capture' || !c.data || !c.user_id) throw new AuthError('Ce fichier n’est pas une capture Capsule.');
  if (c.version !== 1 && c.version !== 2) throw new AuthError('Cette capture vient d’une version plus récente de Capsule : mets d’abord Capsule à jour.');
  return c;
}

/** Retrouve la clé d'une capture : rien à demander, son mot de passe, ou sa clé de secours. */
async function cleDeCapture(c: Capture, secret: string): Promise<string> {
  if (c.version === 1) {
    if (!c.salt || !c.verifier) throw new AuthError('Ce fichier n’est pas une capture Capsule.');
    const key = await deriveKeyHex(secret, c.salt);
    if ((await verifierFor(key)) !== c.verifier) throw new AuthError('Mot de passe incorrect pour cette capture.');
    return key;
  }
  if (c.cle) return c.cle;
  const key = (c.verrou && (await ouvrirEnveloppe(c.verrou, secret))) || (c.secours && (await ouvrirEnveloppe(c.secours, normaliserCode(secret))));
  if (!key) throw new AuthError('Mot de passe incorrect pour cette capture.');
  return key;
}

/** Recharge une capture sur cet ordinateur. Le mot de passe n'est demandé que si elle est verrouillée. */
export async function chargerCapture(texte: string, motDePasse = ''): Promise<User> {
  const c = lireCapture(texte);
  const key = await cleDeCapture(c, motDePasse);
  let contenu: Contenu;
  try {
    contenu = JSON.parse(new TextDecoder().decode(await decryptBytes(key, c.iv, depuisBase64(c.data)))) as Contenu;
  } catch {
    throw new AuthError('Cette capture est abîmée : refais-la sur l’autre ordinateur.');
  }
  // Une capture de l'ancien format devient une capsule verrouillée par le même mot de passe.
  const enveloppes =
    c.version === 1
      ? { verrou: await envelopper(key, motDePasse) }
      : c.cle
        ? { cle: c.cle }
        : { verrou: c.verrou, secours: c.secours };
  return installerProfil({ id: c.user_id, prenom: c.prenom, ...enveloppes }, key, () => remplir(contenu));
}

/** Recopie les données dans la base neuve, table par table, dans l'ordre des dépendances. */
async function remplir(contenu: Contenu): Promise<void> {
  // Un élément peut citer un élément supprimé (non copié) : on recopie d'abord, sans vérifier ces liens.
  await db().execute('PRAGMA foreign_keys = OFF');
  try {
    await recopier(contenu);
  } finally {
    await db().execute('PRAGMA foreign_keys = ON');
  }
}

async function recopier(contenu: Contenu): Promise<void> {
  for (const t of Object.keys(TABLES) as Table[]) {
    const rows = contenu.tables[t] ?? [];
    if (!rows.length) continue;
    const cols = await columns(t);
    for (const row of rows) {
      const keys = Object.keys(row).filter((k) => cols.has(k));
      await db().execute(`INSERT OR IGNORE INTO ${t} (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`, keys.map((k) => row[k]));
    }
  }
  for (const r of contenu.reglages ?? []) {
    await db().execute('INSERT OR REPLACE INTO reglages (cle, valeur, updated_at) VALUES (?, ?, ?)', [r.cle, r.valeur, r.updated_at]);
  }
}
