/**
 * Capture : toute ta Capsule dans un seul fichier chiffré, pour la recharger sur un autre ordinateur.
 * Le fichier est chiffré avec la clé de ton mot de passe : sans lui, il est illisible.
 * Les accès aux apps connectées (jetons) ne sont jamais dedans : il faudra les reconnecter.
 */
import { db, type SqlValue } from '../db';
import { decryptBytes, deriveKeyHex, encryptBytes, verifierFor } from '../lib/crypto';
import { AuthError, getCurrentUser, installerProfil, listProfils } from './auth';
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
  version: 1;
  cree_le: string;
  prenom: string;
  email: string;
  user_id: string;
  salt: string;
  verifier: string;
  iv: string;
  data: string;
}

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

/** Prépare la capture de la Capsule ouverte. Le mot de passe est redemandé : c'est lui qui la protège. */
export async function creerCapture(motDePasse: string): Promise<{ texte: string; nom: string; elements: number }> {
  const u = getCurrentUser();
  const profil = u && listProfils().find((p) => p.id === u.id);
  if (!u || !profil) throw new AuthError('Aucune capsule ouverte.');
  const key = await deriveKeyHex(motDePasse, profil.salt);
  if ((await verifierFor(key)) !== profil.verifier) throw new AuthError('Mot de passe incorrect.');
  return creerCaptureAvecCle(key);
}

/**
 * Même capture, avec la clé déjà dérivée (celle de la session ouverte).
 * Sert à la sauvegarde automatique : le fichier se recharge avec « Charger une capture ».
 */
export async function creerCaptureAvecCle(key: string): Promise<{ texte: string; nom: string; elements: number }> {
  const u = getCurrentUser();
  const profil = u && listProfils().find((p) => p.id === u.id);
  if (!u || !profil) throw new AuthError('Aucune capsule ouverte.');
  if ((await verifierFor(key)) !== profil.verifier) throw new AuthError('Clé de session invalide.');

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
    version: 1,
    cree_le: new Date().toISOString(),
    prenom: u.prenom,
    email: u.email,
    user_id: u.id,
    salt: profil.salt,
    verifier: profil.verifier,
    iv,
    data: versBase64(data),
  };
  // Date locale : une sauvegarde par jour de l'utilisateur, pas par jour UTC.
  const d = new Date();
  const jour = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const prenom = u.prenom.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
  return { texte: JSON.stringify(capture), nom: `capsule-${prenom}-${jour}.capsule`, elements };
}

/** Télécharge la capture (fichier .capsule). */
export async function telechargerCapture(motDePasse: string): Promise<number> {
  const { texte, nom, elements } = await creerCapture(motDePasse);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([texte], { type: 'application/octet-stream' }));
  a.download = nom;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return elements;
}

/** Lit l'en-tête d'un fichier de capture (prénom, e-mail, date) sans le déchiffrer. */
export function lireCapture(texte: string): Capture {
  let c: Capture;
  try {
    c = JSON.parse(texte) as Capture;
  } catch {
    throw new AuthError('Ce fichier n’est pas une capture Capsule.');
  }
  if (c?.format !== 'capsule-capture' || !c.data || !c.salt || !c.user_id) throw new AuthError('Ce fichier n’est pas une capture Capsule.');
  if (c.version !== 1) throw new AuthError('Cette capture vient d’une version plus récente de Capsule : mets d’abord Capsule à jour.');
  return c;
}

/** Recharge une capture sur cet ordinateur : la Capsule s'ouvre avec le même e-mail et le même mot de passe. */
export async function chargerCapture(texte: string, motDePasse: string): Promise<User> {
  const c = lireCapture(texte);
  const key = await deriveKeyHex(motDePasse, c.salt);
  if ((await verifierFor(key)) !== c.verifier) throw new AuthError('Mot de passe incorrect pour cette capture.');
  let contenu: Contenu;
  try {
    contenu = JSON.parse(new TextDecoder().decode(await decryptBytes(key, c.iv, depuisBase64(c.data)))) as Contenu;
  } catch {
    throw new AuthError('Cette capture est abîmée : refais-la sur l’autre ordinateur.');
  }
  return installerProfil({ id: c.user_id, prenom: c.prenom, email: c.email, salt: c.salt, verifier: c.verifier }, key, () => remplir(contenu));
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
