/** Mémoire du projet : notes en Markdown, Journal (Décision, Appris) et fichiers joints. */
import type { EntreeJournal, Fichier, Note, TypeJournal } from './models';
import { insert, list, remove, update } from './repo';
import { nowIso } from '../lib/uuid';

/* ---------- Journal ---------- */

export const TYPES_JOURNAL: { id: TypeJournal; label: string; exemple: string }[] = [
  { id: 'decision', label: 'Décision', exemple: 'On lance d’abord sur un seul campus' },
  { id: 'appris', label: 'Appris', exemple: 'Les étudiants ouvrent l’app surtout le soir' },
];
export const libelleJournal = (t: TypeJournal) => (t === 'appris' ? 'Appris' : 'Décision');

/**
 * « décision : X parce que Y », « appris : X », « idée : X » : ce qu'on tape dans le Menu.
 * La raison est facultative : « parce que », « car » ou « — » la séparent.
 */
export function lireSaisie(texte: string): { genre: TypeJournal | 'tache' | 'idee'; texte: string; raison: string | null } | null {
  const m = texte.trim().match(/^(d[ée]cision|appris|j['’]ai appris|t[âa]che|id[ée]e)\s*:\s*(.+)$/is);
  if (!m) return null;
  const mot = m[1].toLowerCase();
  const genre = mot.startsWith('d') ? 'decision' : mot.startsWith('t') ? 'tache' : mot.startsWith('i') ? 'idee' : 'appris';
  let corps = m[2].trim();
  let raison: string | null = null;
  if (genre === 'decision' || genre === 'appris') {
    const r = corps.match(/^(.+?)\s*(?:,?\s+parce qu['’]|,?\s+parce que\s+|,?\s+car\s+|\s+—\s+)(.+)$/i);
    if (r) {
      corps = r[1].trim();
      raison = r[2].trim();
    }
  }
  return corps ? { genre, texte: corps, raison } : null;
}

export async function noterJournal(projetId: string, type: TypeJournal, texte: string, raison?: string | null): Promise<EntreeJournal | null> {
  const t = texte.trim().replace(/\s+/g, ' ');
  if (!t) return null;
  return insert('journal', { projet_id: projetId, type, texte: t, raison: raison?.trim() || null, date: nowIso() });
}
export const supprimerJournal = (e: EntreeJournal) => remove('journal', e.id);

/* ---------- Notes ---------- */

export async function creerNote(projetId: string, titre = 'Notes', contenu = ''): Promise<Note> {
  const n = (await list('notes', 'projet_id = ?', [projetId])).length;
  return insert('notes', { projet_id: projetId, titre: titre.trim() || 'Notes', contenu, ordre: n });
}
export const enregistrerNote = (n: Note, contenu: string) => (contenu === n.contenu ? Promise.resolve() : update('notes', n.id, { contenu }));
export const renommerNote = (n: Note, titre: string) => (titre.trim() && titre.trim() !== n.titre ? update('notes', n.id, { titre: titre.trim() }) : Promise.resolve());
export const supprimerNote = (n: Note) => remove('notes', n.id);

/** Une idée notée en passant rejoint la page « Idées » du projet (créée au besoin). */
export async function noterIdee(projetId: string, texte: string): Promise<Note> {
  const pages = await list('notes', 'projet_id = ?', [projetId]);
  const page = pages.find((p) => /^id[ée]es$/i.test(p.titre)) ?? (await creerNote(projetId, 'Idées', ''));
  const contenu = `${page.contenu.trimEnd()}${page.contenu.trim() ? '\n' : ''}- ${texte.trim()}\n`;
  await update('notes', page.id, { contenu });
  return { ...page, contenu };
}

/* ---------- Fichiers joints ---------- */

/** Au-delà, le fichier n'est pas copié dans la base chiffrée : on garde seulement sa référence. */
export const TAILLE_COPIE = 2 * 1024 * 1024;

export function tailleLisible(o: number): string {
  if (o < 1024) return `${o} o`;
  if (o < 1024 * 1024) return `${Math.round(o / 1024)} Ko`;
  return `${(o / 1024 / 1024).toFixed(1).replace('.', ',')} Mo`;
}

function enBase64(octets: Uint8Array): string {
  let s = '';
  for (let i = 0; i < octets.length; i += 0x8000) s += String.fromCharCode(...octets.subarray(i, i + 0x8000));
  return btoa(s);
}

/** Joint un fichier de l'ordinateur : copié s'il est petit, référencé (par son nom) s'il est gros. */
export async function joindreFichier(projetId: string, tacheId: string | null, f: File): Promise<{ fichier: Fichier; copie: boolean }> {
  const copie = f.size <= TAILLE_COPIE;
  const fichier = await insert('fichiers', {
    projet_id: projetId,
    tache_id: tacheId,
    nom: f.name,
    type_mime: f.type || null,
    taille: f.size,
    contenu: copie ? enBase64(new Uint8Array(await f.arrayBuffer())) : null,
    reference: copie ? null : f.name,
  });
  return { fichier, copie };
}

/** Joint un lien (Drive, Figma, une page web) : rien n'est copié. */
export async function joindreLien(projetId: string, tacheId: string | null, adresse: string, nom?: string): Promise<Fichier | null> {
  const url = adresse.trim();
  if (!/^https?:\/\/\S+$/i.test(url)) return null;
  let titre = nom?.trim();
  if (!titre) {
    try {
      const u = new URL(url);
      titre = `${u.hostname.replace(/^www\./, '')}${u.pathname.length > 1 ? u.pathname : ''}`.slice(0, 80);
    } catch {
      titre = url;
    }
  }
  return insert('fichiers', { projet_id: projetId, tache_id: tacheId, nom: titre, type_mime: null, taille: 0, contenu: null, reference: url });
}

export const estLien = (f: Fichier) => !f.contenu && !!f.reference && /^https?:\/\//i.test(f.reference);

/** Un fichier copié redevient un Blob, pour l'ouvrir ou l'enregistrer. */
export function blobDe(f: Fichier): Blob | null {
  if (!f.contenu) return null;
  const bin = atob(f.contenu);
  const octets = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) octets[i] = bin.charCodeAt(i);
  return new Blob([octets], { type: f.type_mime ?? 'application/octet-stream' });
}

export const supprimerFichier = (f: Fichier) => remove('fichiers', f.id);
