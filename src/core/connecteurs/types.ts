import type { App, Document, EcheanceType, Espace, Lien, LienType, Personne, Projet } from '../models';
import type { Categorie } from '../catalogue';

/**
 * Contrat commun à tous les connecteurs : s'authentifier, lister les éléments,
 * les traduire en objets du Noyau, proposer des actions.
 * Ajouter un outil revient à écrire un module, sans toucher au reste de Capsule.
 */

export interface Champ {
  id: string;
  label: string;
  type: 'texte' | 'url' | 'secret' | 'espace';
  placeholder?: string;
  aide?: string;
  requis?: boolean;
}

export interface ContexteSynchro {
  app: App;
  config: Record<string, string>;
  secret(champ: string): Promise<string | null>;
  liens: Lien[];
  projets: Projet[];
  personnes: Personne[];
  espaces: Espace[];
  fetch: (url: string, init?: RequestInit) => Promise<Response>;
  now: Date;
}

export interface EcheanceExterne {
  externe_id: string;
  titre: string;
  debut: string;
  fin: string | null;
  journee: boolean;
  type: EcheanceType;
  url: string | null;
  lieu: string | null;
  projet_id: string | null;
  espace_id: string | null;
}

export interface ActiviteExterne {
  externe_id: string;
  date: string;
  type: 'commit' | 'reunion' | 'paiement' | 'document' | 'note' | 'site' | 'autre';
  texte: string;
  url: string | null;
  projet_id: string;
  lien_id: string | null;
}

export interface DocumentExterne {
  externe_id: string;
  titre: string;
  type: Document['type'];
  numero: string | null;
  montant: number | null;
  statut: Document['statut'];
  date: string | null;
  echeance: string | null;
  url: string | null;
  projet_id: string | null;
}

export interface MajLien {
  id: string;
  titre?: string;
  url?: string;
}

export interface ResultatSynchro {
  /** Fenêtre couverte : les éléments absents du flux dans cette fenêtre sont retirés. */
  fenetre?: { debut: string; fin: string };
  echeances?: EcheanceExterne[];
  activites?: ActiviteExterne[];
  documents?: DocumentExterne[];
  liens?: MajLien[];
  message?: string;
}

export interface TypeLienPropose {
  type: LienType;
  label: string;
  placeholder: string;
  aide?: string;
  /** Extrait l'identifiant externe d'une adresse collée. */
  externeId?: (saisie: string) => string | null;
}

export interface ActionConnecteur {
  id: string;
  label: string;
  executer(ctx: ContexteSynchro, args: Record<string, string>): Promise<{ url: string; titre: string; externe_id: string }>;
}

export interface Connecteur {
  id: string;
  nom: string;
  categorie: Categorie;
  description: string;
  /** Ce qui arrive dans le Noyau. */
  apporte: string;
  champs: Champ[];
  lien?: TypeLienPropose;
  actions?: ActionConnecteur[];
  synchroniser(ctx: ContexteSynchro): Promise<ResultatSynchro>;
}

export class ConnecteurError extends Error {}

/** Rattache un titre à un projet par ses mots-clés ou son nom. */
export function trouverProjet(texte: string, projets: Projet[]): Projet | null {
  const t = texte
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
  let best: Projet | null = null;
  let bestLen = 0;
  for (const p of projets) {
    if (p.statut === 'archive') continue;
    const cles = [...p.mots_cles, p.nom];
    for (const c of cles) {
      const k = c
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .trim();
      if (k.length >= 3 && t.includes(k) && k.length > bestLen) {
        best = p;
        bestLen = k.length;
      }
    }
  }
  return best;
}
