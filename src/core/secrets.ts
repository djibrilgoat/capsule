import { db } from '../db';
import { invoke, isTauri } from '../platform';
import { nowIso } from '../lib/uuid';

/**
 * Jetons d'accès des connecteurs.
 * Bureau : trousseau du système (Keychain, gestionnaire d'identifiants Windows), via le cœur Rust.
 * Navigateur : table de la base chiffrée (pas de trousseau disponible).
 */
export const secretKey = (appId: string, champ: string) => `app:${appId}:${champ}`;

export async function setSecret(key: string, value: string): Promise<void> {
  if (isTauri) return invoke('secret_set', { key, value });
  await db().execute(
    'INSERT INTO secrets_locaux (cle, valeur, updated_at) VALUES (?, ?, ?) ON CONFLICT(cle) DO UPDATE SET valeur = excluded.valeur, updated_at = excluded.updated_at',
    [key, value, nowIso()],
  );
}

export async function getSecret(key: string): Promise<string | null> {
  if (isTauri) return invoke<string | null>('secret_get', { key });
  const rows = await db().select<{ valeur: string }>('SELECT valeur FROM secrets_locaux WHERE cle = ?', [key]);
  return rows[0]?.valeur ?? null;
}

export async function deleteSecret(key: string): Promise<void> {
  if (isTauri) return invoke('secret_delete', { key });
  await db().execute('DELETE FROM secrets_locaux WHERE cle = ?', [key]);
}

/** Efface tous les jetons d'une app : aucun ne doit rester sur la machine. */
export async function deleteAppSecrets(appId: string, champs: string[]): Promise<void> {
  for (const c of champs) await deleteSecret(secretKey(appId, c));
  if (!isTauri) {
    await db().execute('DELETE FROM secrets_locaux WHERE cle LIKE ?', [`app:${appId}:%`]);
  }
}

export const lieuSecrets = () =>
  isTauri ? 'le trousseau du système' : 'la base locale chiffrée (mode navigateur)';
