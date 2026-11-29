import { addDays } from '../lib/dates';
import { nowIso, uuid } from '../lib/uuid';
import { CATEGORIES, PROFILS, categoriesPour, outil, type Categorie } from './catalogue';
import type { Espace, EspaceType, Objectif, ProfilId, Saisie } from './models';
import { insert, list } from './repo';

/** Chaque profil coché crée un Espace (cahier des charges §3.1). */
export async function creerEspaces(profils: ProfilId[]): Promise<Espace[]> {
  const existants = await list('espaces');
  const out: Espace[] = [...existants];
  let ordre = existants.length;
  for (const p of PROFILS) {
    if (!profils.includes(p.id)) continue;
    if (existants.some((e) => e.type === p.espace.type)) continue;
    out.push(await insert('espaces', { nom: p.espace.nom, type: p.espace.type, ordre: ordre++ }));
  }
  return out;
}

/** Espaces concernés par une catégorie : ceux des profils qui l'installent. */
export function espacesPourCategorie(c: Categorie, profils: ProfilId[], espaces: Espace[]): string[] {
  const types = PROFILS.filter((p) => profils.includes(p.id) && p.categories.includes(c)).map((p) => p.espace.type);
  return espaces.filter((e) => types.includes(e.type)).map((e) => e.id);
}

export interface ChoixOutil {
  categorie: Categorie;
  /** Identifiant d'outil, ou null pour « Passer ». */
  outilId: string | null;
  /** Adresse saisie pour les outils propres à l'établissement (Moodle, ENT). */
  url?: string;
}

/** Installe une app par catégorie choisie, sans doublon. */
export async function installerApps(choix: ChoixOutil[], profils: ProfilId[], espaces: Espace[]) {
  let ordre = (await list('apps')).length;
  for (const c of choix) {
    if (!c.outilId) continue;
    const o = outil(c.outilId);
    if (!o) continue;
    const url = o.urlADemander ? c.url?.trim() || null : o.url;
    const interne = o.url.startsWith('capsule://');
    await insert('apps', {
      nom: o.nom,
      categorie: c.categorie,
      type: interne ? 'interne' : 'simple',
      url,
      icone: CATEGORIES[c.categorie].icone,
      etat: 'active',
      espaces: espacesPourCategorie(c.categorie, profils, espaces),
      masquee_dans: [],
      ordre: ordre++,
      outil: o.id,
      connecteur: null,
      config: {},
    });
  }
}

/** Premier objectif proposé pour chaque Espace. */
export function objectifsProposes(espaces: Espace[]): (Saisie<Objectif> & { cle: string })[] {
  const dans = (t: EspaceType) => espaces.find((e) => e.type === t)?.id ?? null;
  const out: (Saisie<Objectif> & { cle: string })[] = [];
  const now = new Date();
  const finMois = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59);
  const finTrimestre = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3 + 3, 0, 23, 59);
  if (dans('etudes'))
    out.push({
      cle: 'etudes',
      nom: '20 h de révisions ce mois-ci',
      mode: 'minuteur',
      cible: 20,
      unite: 'h',
      echeance: finMois.toISOString(),
      espace_id: dans('etudes'),
      epingle: 1,
    });
  if (dans('freelance'))
    out.push({
      cle: 'freelance',
      nom: '3 000 € de factures payées ce trimestre',
      mode: 'auto',
      cible: 3000,
      unite: '€',
      regle: { source: 'factures_payees', depuis: new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1).toISOString() },
      echeance: finTrimestre.toISOString(),
      espace_id: dans('freelance'),
      epingle: 1,
    });
  if (dans('job'))
    out.push({
      cle: 'job',
      nom: 'Mettre 500 € de côté',
      mode: 'manuel',
      cible: 500,
      unite: '€',
      echeance: addDays(now, 90).toISOString(),
      espace_id: dans('job'),
      epingle: 1,
    });
  if (dans('perso'))
    out.push({
      cle: 'perso',
      nom: 'Lancer mon projet perso',
      mode: 'etapes',
      cible: 3,
      unite: 'étapes',
      jalons: [
        { id: uuid(), label: "Écrire l'idée en une phrase", fait: false },
        { id: uuid(), label: 'Faire une première version', fait: false },
        { id: uuid(), label: 'La montrer à trois personnes', fait: false },
      ],
      espace_id: dans('perso'),
      epingle: 1,
    });
  return out;
}

export async function creerObjectifs(choisis: Saisie<Objectif>[]) {
  for (const o of choisis.slice(0, 3)) {
    await insert('objectifs', { valeur: 0, regle: {}, jalons: [], debut: nowIso(), ...o });
  }
}

export { categoriesPour };
