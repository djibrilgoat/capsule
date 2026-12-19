/**
 * Sauvegarde automatique : une fois par jour, à l'ouverture, Capsule écrit une Capture chiffrée
 * dans le dossier que tu as choisi, et ne garde que les dernières copies.
 * Le fichier se recharge sur un autre ordinateur avec « Charger une capture ».
 * Rien ne part en ligne, sauf si le dossier choisi est lui-même synchronisé (OneDrive, Dropbox…).
 */
import { invoke, isTauri } from '../platform';
import type { Alerte } from './alertes';
import { cleDeSession } from './auth';
import { creerCaptureAvecCle } from './capture';
import { getReglage, setReglage } from './repo';

export interface ReglageSauvegarde {
  dossier: string | null;
  /** Date ISO de la dernière sauvegarde réussie. */
  derniere: string | null;
  /** Nombre de copies gardées dans le dossier. */
  garder: number;
  /** Dernière erreur, pour l'afficher dans Réglages. */
  erreur?: string | null;
}

export const SAUVEGARDE_DEFAUT: ReglageSauvegarde = { dossier: null, derniere: null, garder: 7, erreur: null };
/** Au-delà, Aujourd'hui affiche une alerte. */
export const JOURS_ALERTE = 14;

export const disponible = isTauri;
export const lireSauvegarde = () => getReglage<ReglageSauvegarde>('sauvegarde', SAUVEGARDE_DEFAUT).then((r) => ({ ...SAUVEGARDE_DEFAUT, ...r }));
const ecrire = (r: ReglageSauvegarde) => setReglage('sauvegarde', r);

const jourLocal = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

/** Ouvre la fenêtre du système pour choisir un dossier. null si on annule. */
export async function choisirDossier(): Promise<string | null> {
  if (!isTauri) return null;
  const r = await invoke<string | string[] | null>('plugin:dialog|open', {
    options: { directory: true, multiple: false, title: 'Où ranger la sauvegarde de Capsule ?' },
  });
  return Array.isArray(r) ? (r[0] ?? null) : r;
}

/** Choisit le dossier puis fait tout de suite une première sauvegarde. */
export async function configurerSauvegarde(): Promise<ReglageSauvegarde | null> {
  const dossier = await choisirDossier();
  if (!dossier) return null;
  const r = await lireSauvegarde();
  await ecrire({ ...r, dossier });
  return sauvegarderMaintenant();
}

/** Écrit une copie dans le dossier choisi. Renvoie le réglage mis à jour. */
export async function sauvegarderMaintenant(): Promise<ReglageSauvegarde> {
  const r = await lireSauvegarde();
  if (!r.dossier) throw new Error('Choisis d’abord un dossier.');
  const cle = cleDeSession();
  if (!cle) throw new Error('Capsule est verrouillée.');
  try {
    const { texte, nom } = await creerCaptureAvecCle(cle);
    await invoke<string>('sauvegarde_ecrire', { dossier: r.dossier, nom, texte, garder: r.garder });
    const ok = { ...r, derniere: new Date().toISOString(), erreur: null };
    await ecrire(ok);
    return ok;
  } catch (e) {
    const ko = { ...r, erreur: e instanceof Error ? e.message : String(e) };
    await ecrire(ko);
    throw new Error(ko.erreur ?? 'Sauvegarde impossible.');
  }
}

/** À l'ouverture : une sauvegarde par jour au plus, si un dossier est choisi. Ne lève jamais d'erreur. */
export async function sauvegardeDuJour(now = new Date()): Promise<boolean> {
  if (!isTauri) return false;
  const r = await lireSauvegarde();
  if (!r.dossier) return false;
  if (r.derniere && jourLocal(new Date(r.derniere)) === jourLocal(now)) return false;
  try {
    await sauvegarderMaintenant();
    return true;
  } catch {
    return false;
  }
}

/** Alerte « À surveiller » après 14 jours sans sauvegarde (ou sans dossier, 14 jours après la création du compte). */
export function alerteSauvegarde(r: ReglageSauvegarde | null, creeLe: string, now = new Date()): Alerte | null {
  if (!r) return null;
  const depuis = new Date(r.derniere ?? creeLe);
  const jours = Math.floor((now.getTime() - depuis.getTime()) / 86_400_000);
  if (jours < JOURS_ALERTE) return null;
  return {
    id: 'sauvegarde',
    type: 'sauvegarde',
    gravite: 2,
    titre: r.derniere ? `Aucune sauvegarde depuis ${jours} jours.` : 'Ta Capsule n’a encore jamais été sauvegardée.',
    detail: r.dossier
      ? r.erreur
        ? `La dernière tentative a échoué : ${r.erreur}`
        : 'Vérifie que le dossier de sauvegarde est toujours là, dans Réglages.'
      : 'Choisis un dossier dans Réglages : Capsule y range une copie chiffrée chaque jour.',
    date: null,
    projetId: null,
    espaceIds: [],
    refs: [],
  };
}
