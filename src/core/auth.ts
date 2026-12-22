import { closeDb, deleteDb, openDb } from '../db';
import { codeSecours, deriveKeyHex, envelopper, normaliserCode, ouvrirEnveloppe, randomHex, verifierFor, type Enveloppe } from '../lib/crypto';
import { nowIso, uuid } from '../lib/uuid';
import type { ProfilId, User } from './models';
import { get, insert, resetColumnsCache, setRepoUser } from './repo';

/**
 * Une seule porte pour les comptes. Profil local, sans serveur, sans e-mail.
 *
 * Chaque capsule a sa propre clé, tirée au hasard à la création.
 * - Non verrouillée : la clé est gardée sur l'ordinateur, Capsule s'ouvre directement.
 * - Verrouillée : la clé est chiffrée par le mot de passe (et par une clé de secours).
 * Ajouter, changer ou retirer le mot de passe ne touche jamais à la base.
 */

export interface ProfilLocal {
  id: string;
  prenom: string;
  dbName: string;
  created_at: string;
  /** Capsule non verrouillée : la clé, en clair sur cet ordinateur. */
  cle?: string;
  /** Capsule verrouillée : la clé chiffrée par le mot de passe. */
  verrou?: Enveloppe;
  /** La même clé, chiffrée par la clé de secours. */
  secours?: Enveloppe;
  /** Ancien format (avant la 0.16) : la clé était le mot de passe dérivé. */
  email?: string;
  salt?: string;
  verifier?: string;
}

const KEY = 'capsule.profils';
const DERNIER = 'capsule.dernierProfil';
let currentUser: User | null = null;
/**
 * Clé de la Capsule ouverte, gardée en mémoire seulement :
 * elle sert à la sauvegarde automatique et au verrouillage. Oubliée à la fermeture.
 */
let cleSession: string | null = null;
export const cleDeSession = () => cleSession;

function readProfils(): ProfilLocal[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as ProfilLocal[];
  } catch {
    return [];
  }
}
function writeProfils(p: ProfilLocal[]) {
  localStorage.setItem(KEY, JSON.stringify(p));
}
function majProfil(id: string, f: (p: ProfilLocal) => ProfilLocal) {
  writeProfils(readProfils().map((p) => (p.id === id ? f(p) : p)));
}

export const listProfils = readProfils;
export const getCurrentUser = () => currentUser;
export function setCurrentUser(u: User) {
  currentUser = u;
}
export const estVerrouille = (p: ProfilLocal) => !p.cle;
export const profilCourant = () => (currentUser ? readProfils().find((p) => p.id === currentUser!.id) ?? null : null);
export const dernierProfil = () => localStorage.getItem(DERNIER) ?? '';

/** Ancien format, gardé pour les vérifications d'adresses dans les formulaires. */
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class AuthError extends Error {}

export interface SignUpInput {
  prenom: string;
  profils: ProfilId[];
  autre?: string;
}

async function entrer(profil: ProfilLocal, key: string): Promise<User> {
  resetColumnsCache();
  await openDb(profil.dbName, key);
  setRepoUser(profil.id);
  const user = await get('users', profil.id);
  if (!user) throw new AuthError('Profil introuvable dans la base.');
  localStorage.setItem(DERNIER, profil.id);
  currentUser = user;
  cleSession = key;
  return user;
}

export async function signUp(input: SignUpInput): Promise<User> {
  const prenom = input.prenom.trim();
  if (!prenom) throw new AuthError('Indique ton prénom.');
  if (input.profils.length === 0) throw new AuthError('Choisis au moins un profil.');

  const id = uuid();
  const key = randomHex(32);
  const profil: ProfilLocal = { id, prenom, cle: key, dbName: `capsule-${id.slice(0, 8)}`, created_at: nowIso() };
  resetColumnsCache();
  await openDb(profil.dbName, key);
  setRepoUser(id);
  const user = await insert('users', {
    id,
    prenom,
    email: '',
    profils: input.profils,
    profil_autre: input.autre?.trim() || null,
    theme: 'nuit',
    langue: 'fr',
  });
  writeProfils([...readProfils(), profil]);
  localStorage.setItem(DERNIER, id);
  currentUser = user;
  cleSession = key;
  return user;
}

/** Ouvre une capsule. Le mot de passe n'est demandé que si elle est verrouillée. */
export async function ouvrir(id: string, motDePasse = ''): Promise<User> {
  const profil = readProfils().find((p) => p.id === id);
  if (!profil) throw new AuthError('Cette capsule n’est plus sur cet ordinateur.');
  if (profil.cle) return entrer(profil, profil.cle);
  if (profil.verrou) {
    const key = await ouvrirEnveloppe(profil.verrou, motDePasse);
    if (!key) throw new AuthError('Mot de passe incorrect.');
    return entrer(profil, key);
  }
  // Ancien format : la clé est le mot de passe dérivé. On la range dans une enveloppe pour la suite.
  if (!profil.salt || !profil.verifier) throw new AuthError('Cette capsule est abîmée.');
  const key = await deriveKeyHex(motDePasse, profil.salt);
  if ((await verifierFor(key)) !== profil.verifier) throw new AuthError('Mot de passe incorrect.');
  const user = await entrer(profil, key);
  const verrou = await envelopper(key, motDePasse);
  majProfil(id, ({ salt: _s, verifier: _v, ...p }) => ({ ...p, verrou }));
  return user;
}

/** Mot de passe oublié : la clé de secours ouvre la capsule, puis on choisit un nouveau mot de passe. */
export async function ouvrirAvecSecours(id: string, code: string): Promise<User> {
  const profil = readProfils().find((p) => p.id === id);
  if (!profil?.secours) throw new AuthError('Cette capsule n’a pas de clé de secours.');
  const key = await ouvrirEnveloppe(profil.secours, normaliserCode(code));
  if (!key) throw new AuthError('Clé de secours incorrecte.');
  return entrer(profil, key);
}

/**
 * Verrouille la capsule ouverte avec un mot de passe (ou le change).
 * Renvoie la nouvelle clé de secours, à montrer une seule fois.
 */
export async function definirMotDePasse(motDePasse: string): Promise<string> {
  if (motDePasse.length < 8) throw new AuthError('Le mot de passe doit faire 8 caractères minimum.');
  const p = profilCourant();
  if (!p || !cleSession) throw new AuthError('Aucune capsule ouverte.');
  const code = codeSecours();
  const verrou = await envelopper(cleSession, motDePasse);
  const secours = await envelopper(cleSession, normaliserCode(code));
  majProfil(p.id, ({ cle: _c, salt: _s, verifier: _v, ...reste }) => ({ ...reste, verrou, secours }));
  return code;
}

/** Retire le mot de passe : la capsule s'ouvrira sans rien demander. */
export function retirerMotDePasse() {
  const p = profilCourant();
  if (!p || !cleSession) throw new AuthError('Aucune capsule ouverte.');
  const cle = cleSession;
  majProfil(p.id, ({ verrou: _v, secours: _s, salt: _a, verifier: _b, ...reste }) => ({ ...reste, cle }));
}

/** Installe sur cet ordinateur une capsule venue d'ailleurs (une capture). « remplir » recopie ses données. */
export async function installerProfil(
  profil: Pick<ProfilLocal, 'id' | 'prenom' | 'cle' | 'verrou' | 'secours'>,
  key: string,
  remplir: () => Promise<void>,
): Promise<User> {
  const profils = readProfils();
  if (profils.some((p) => p.id === profil.id)) {
    throw new AuthError('Cette capsule est déjà sur cet ordinateur : ouvre-la depuis l’écran d’accueil.');
  }
  const complet: ProfilLocal = { ...profil, dbName: `capsule-${profil.id.slice(0, 8)}`, created_at: nowIso() };
  resetColumnsCache();
  await openDb(complet.dbName, key);
  setRepoUser(complet.id);
  try {
    await remplir();
    const user = await get('users', complet.id);
    if (!user) throw new AuthError('Cette capture ne contient pas de profil.');
    writeProfils([...profils, complet]);
    localStorage.setItem(DERNIER, complet.id);
    currentUser = user;
    cleSession = key;
    return user;
  } catch (e) {
    setRepoUser(null);
    await deleteDb(complet.dbName).catch(() => undefined);
    throw e;
  }
}

/** Ferme Capsule : la base est refermée, la clé oubliée. */
export async function signOut(): Promise<void> {
  currentUser = null;
  cleSession = null;
  setRepoUser(null);
  await closeDb();
}

/** RGPD : suppression du compte et de toutes ses données locales. */
export async function deleteAccount(): Promise<void> {
  const u = currentUser;
  if (!u) return;
  const profil = readProfils().find((p) => p.id === u.id);
  currentUser = null;
  cleSession = null;
  setRepoUser(null);
  if (profil) await deleteDb(profil.dbName);
  writeProfils(readProfils().filter((p) => p.id !== u.id));
  if (localStorage.getItem(DERNIER) === u.id) localStorage.removeItem(DERNIER);
}

/** La capsule à ouvrir sans rien demander au lancement : la seule, ou la dernière ouverte, si elle n'est pas verrouillée. */
export function capsuleAOuvrir(): ProfilLocal | null {
  const ps = readProfils();
  const p = ps.length === 1 ? ps[0] : ps.find((x) => x.id === dernierProfil());
  return p && !estVerrouille(p) ? p : null;
}
