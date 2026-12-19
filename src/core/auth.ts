import { closeDb, deleteDb, openDb } from '../db';
import { deriveKeyHex, randomHex, verifierFor } from '../lib/crypto';
import { nowIso, uuid } from '../lib/uuid';
import type { ProfilId, User } from './models';
import { get, insert, resetColumnsCache, setRepoUser } from './repo';

/**
 * Une seule porte pour les comptes.
 * Au MVP : profil local, sans serveur, verrouillé par mot de passe.
 * À la bêta : ces fonctions appelleront Supabase, sans que le reste de l'app change.
 */

export interface ProfilLocal {
  id: string;
  prenom: string;
  email: string;
  salt: string;
  verifier: string;
  dbName: string;
  created_at: string;
}

const KEY = 'capsule.profils';
let currentUser: User | null = null;
/**
 * Clé de la Capsule ouverte, gardée en mémoire seulement (jamais écrite) :
 * elle sert à chiffrer la sauvegarde automatique sans redemander le mot de passe.
 * Elle est oubliée au verrouillage.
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

export const listProfils = readProfils;
export const getCurrentUser = () => currentUser;
export function setCurrentUser(u: User) {
  currentUser = u;
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class AuthError extends Error {}

export interface SignUpInput {
  prenom: string;
  email: string;
  password: string;
  profils: ProfilId[];
  autre?: string;
}

export async function signUp(input: SignUpInput): Promise<User> {
  const prenom = input.prenom.trim();
  const email = input.email.trim().toLowerCase();
  if (!prenom) throw new AuthError('Indique ton prénom.');
  if (!EMAIL_RE.test(email)) throw new AuthError('Vérifie ton adresse e-mail.');
  if (input.password.length < 8) throw new AuthError('Le mot de passe doit faire 8 caractères minimum.');
  if (input.profils.length === 0) throw new AuthError('Choisis au moins un profil.');
  const profils = readProfils();
  if (profils.some((p) => p.email === email)) throw new AuthError('Une capsule existe déjà avec cet e-mail. Connecte-toi.');

  const id = uuid();
  const salt = randomHex(16);
  const key = await deriveKeyHex(input.password, salt);
  const profil: ProfilLocal = {
    id,
    prenom,
    email,
    salt,
    verifier: await verifierFor(key),
    dbName: `capsule-${id.slice(0, 8)}`,
    created_at: nowIso(),
  };
  resetColumnsCache();
  await openDb(profil.dbName, key);
  setRepoUser(id);
  const user = await insert('users', {
    id,
    prenom,
    email,
    profils: input.profils,
    profil_autre: input.autre?.trim() || null,
    theme: 'nuit',
    langue: 'fr',
  });
  writeProfils([...profils, profil]);
  localStorage.setItem('capsule.dernierEmail', email);
  currentUser = user;
  cleSession = key;
  return user;
}

export async function signIn(email: string, password: string): Promise<User> {
  const e = email.trim().toLowerCase();
  const profil = readProfils().find((p) => p.email === e);
  if (!profil) throw new AuthError('Aucune capsule avec cet e-mail sur cet ordinateur.');
  const key = await deriveKeyHex(password, profil.salt);
  if ((await verifierFor(key)) !== profil.verifier) throw new AuthError('Mot de passe incorrect.');
  resetColumnsCache();
  await openDb(profil.dbName, key);
  setRepoUser(profil.id);
  const user = await get('users', profil.id);
  if (!user) throw new AuthError('Profil introuvable dans la base.');
  localStorage.setItem('capsule.dernierEmail', e);
  currentUser = user;
  cleSession = key;
  return user;
}

/**
 * Installe sur cet ordinateur un profil venu d'ailleurs (une capture) : même identifiant,
 * même mot de passe. « remplir » recopie ses données dans la base neuve.
 */
export async function installerProfil(profil: Omit<ProfilLocal, 'dbName' | 'created_at'>, key: string, remplir: () => Promise<void>): Promise<User> {
  const profils = readProfils();
  if (profils.some((p) => p.email === profil.email || p.id === profil.id)) {
    throw new AuthError('Cette capsule est déjà sur cet ordinateur : connecte-toi avec ton e-mail et ton mot de passe.');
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
    localStorage.setItem('capsule.dernierEmail', complet.email);
    currentUser = user;
    cleSession = key;
    return user;
  } catch (e) {
    setRepoUser(null);
    await deleteDb(complet.dbName).catch(() => undefined);
    throw e;
  }
}

/** Verrouille Capsule : la base est refermée, la clé oubliée. */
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
  setRepoUser(null);
  if (profil) await deleteDb(profil.dbName);
  writeProfils(readProfils().filter((p) => p.id !== u.id));
  if (localStorage.getItem('capsule.dernierEmail') === u.email) localStorage.removeItem('capsule.dernierEmail');
}

export const dernierEmail = () => localStorage.getItem('capsule.dernierEmail') ?? '';
