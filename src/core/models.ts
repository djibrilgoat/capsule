/** Modèle de données du Noyau (cahier des charges §4). */

export interface Commun {
  id: string;
  user_id: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

/**
 * Éléments d'une Constellation partageable.
 * partage_de : membre d'origine d'un élément reçu (vide = créé ici).
 * partage_exclu : 1 = gardé privé, jamais envoyé.
 */
export interface Partageable {
  partage_de?: string | null;
  partage_exclu?: number;
}

export type ProfilId ='etudiant' | 'freelance' | 'job' | 'autre';
export type EspaceType = 'etudes' | 'freelance' | 'job' | 'perso';
export type Theme = 'nuit' | 'jour';

export interface User extends Commun {
  prenom: string;
  email: string;
  profils: ProfilId[];
  profil_autre: string | null;
  theme: Theme;
  langue: string;
}

export interface Espace extends Commun {
  nom: string;
  type: EspaceType;
  ordre: number;
}

export type ProjetType = 'client' | 'cours' | 'perso' | 'entrepreneurial';
export type ProjetStatut = 'actif' | 'termine' | 'archive';

export interface Projet extends Commun, Partageable {
  espace_id: string | null;
  nom: string;
  type: ProjetType;
  etapes: string[];
  etape_courante: number;
  echeance: string | null;
  statut: ProjetStatut;
  description: string | null;
  mots_cles: string[];
  /** Fiche projet (cycle 2) : les quatre questions de la création. */
  probleme?: string | null;
  pour_qui?: string | null;
  resultat_vise?: string | null;
  prochaine_etape?: string | null;
  /** Enveloppe du budget du projet, en centimes. */
  budget_prevu?: number | null;
  /** Question de passage facultative de chaque étape, par indice. */
  passages?: Record<string, string>;
  /** Cycle 3 : Pause jusqu'à une date (AAAA-MM-JJ), son début, et le dernier point d'étape (ISO). */
  pause?: string | null;
  pause_debut?: string | null;
  dernier_point?: string | null;
  /** La note écrite avant la dernière pause, relue à la Reprise. */
  note_sortie?: NoteSortie | null;
}

/** La note de sortie : dix minutes avant une pause, pour ne rien avoir à reconstituer au retour. */
export interface NoteSortie {
  /** Où j'en suis, en une phrase. */
  ou: string;
  /** Ce qu'on a décidé récemment, et pourquoi. */
  decide: string;
  bloque: string;
  /** La première action au retour, de taille S. */
  action: string;
  /** Le témoin ou l'équipe prévenus. */
  previent: string;
  /** Écrite le (ISO). */
  date: string;
}

export type PersonneRole = 'client' | 'prof' | 'camarade' | 'collegue' | 'autre';
export interface Personne extends Commun, Partageable {
  nom: string;
  role: PersonneRole;
  contact: string | null;
}
export interface ProjetPersonne extends Commun, Partageable {
  projet_id: string;
  personne_id: string;
}

export type AppType = 'simple' | 'connectee' | 'interne';
export type AppEtat = 'active' | 'deconnectee' | 'masquee';
export interface App extends Commun {
  nom: string;
  categorie: string;
  type: AppType;
  url: string | null;
  icone: string;
  etat: AppEtat;
  espaces: string[];
  masquee_dans: string[];
  ordre: number;
  outil: string | null;
  connecteur: string | null;
  config: Record<string, string>;
  derniere_synchro: string | null;
  synchro_etat: 'ok' | 'erreur' | null;
  synchro_message: string | null;
}

export type LienType = 'page' | 'depot' | 'site' | 'dossier' | 'tableur' | 'reunion' | 'fichier' | 'autre';
export interface Lien extends Commun, Partageable {
  app_id: string | null;
  app_source: string;
  externe_id: string | null;
  url: string | null;
  titre: string;
  type: LienType;
  statut: 'actif' | 'deconnecte' | 'archive';
  derniere_synchro: string | null;
  projet_id: string | null;
  personne_id: string | null;
}

export type EcheanceType =
  | 'rendu'
  | 'partiel'
  | 'livraison'
  | 'rdv'
  | 'reunion'
  | 'cours'
  | 'travail'
  | 'revision'
  | 'autre';
export interface Echeance extends Commun, Partageable {
  titre: string;
  debut: string;
  fin: string | null;
  journee: number;
  type: EcheanceType;
  source: string;
  externe_id: string | null;
  url: string | null;
  lieu: string | null;
  projet_id: string | null;
  espace_id: string | null;
}

export type DocumentType = 'devis' | 'facture' | 'cours' | 'fiche';
export type DocumentStatut = 'brouillon' | 'envoye' | 'signe' | 'paye' | 'impaye' | 'annule';
export interface Document extends Commun, Partageable {
  titre: string;
  type: DocumentType;
  numero: string | null;
  montant: number | null;
  statut: DocumentStatut;
  date: string | null;
  echeance: string | null;
  url: string | null;
  source: string;
  externe_id: string | null;
  projet_id: string | null;
}

export type ActiviteType = 'commit' | 'reunion' | 'paiement' | 'document' | 'note' | 'site' | 'etape' | 'autre';
export interface Activite extends Commun, Partageable {
  date: string;
  type: ActiviteType;
  texte: string;
  source: string;
  externe_id: string | null;
  url: string | null;
  projet_id: string | null;
  lien_id: string | null;
}

export type ObjectifMode = 'auto' | 'manuel' | 'etapes' | 'minuteur';
export type RegleSource = 'factures_payees' | 'devis_signes' | 'projets_livres';
export interface Jalon {
  id: string;
  label: string;
  fait: boolean;
}
export interface Objectif extends Commun {
  espace_id: string | null;
  nom: string;
  cible: number;
  unite: string;
  echeance: string | null;
  mode: ObjectifMode;
  valeur: number;
  regle: { source?: RegleSource; depuis?: string };
  jalons: Jalon[];
  epingle: number;
  debut: string | null;
  /** Projet dont cet objectif porte le résultat visé. */
  projet_id?: string | null;
}
export interface ObjectifProjet extends Commun {
  objectif_id: string;
  projet_id: string;
}
export interface MinuteurSession extends Commun {
  objectif_id: string | null;
  projet_id: string | null;
  debut: string;
  fin: string;
  minutes: number;
}

export interface Ref {
  type: 'echeance' | 'projet' | 'objectif' | 'document' | 'activite' | 'lien';
  id: string;
  label: string;
  /** Famille de source citée : agenda, github, notion, factures, objectifs, projets… */
  source: string;
}
export interface PointBriefing {
  texte: string;
  refs: Ref[];
}
export interface Briefing extends Commun {
  date: string;
  type: 'jour' | 'semaine';
  resume: string;
  points: PointBriefing[];
  sources: string[];
  moteur: string;
}

/** Hublots : une disposition d'apps enregistrée. */
export type ModeleHublots = '2' | '3-grand' | '3-colonnes' | '4';
export interface CadreHublot {
  appId: string;
  url: string | null;
}
export interface Hublot extends Commun {
  nom: string;
  modele: ModeleHublots;
  cadres: (CadreHublot | null)[];
  tailles: { cols?: number[]; rows?: number[][] };
}

/** Partage d'une Constellation : un lien chiffré, un emplacement par membre sur le serveur. */
export interface MembrePartage {
  membre: string;
  nom: string;
  vu: string;
}
export interface Partage extends Commun {
  projet_id: string;
  code: string;
  cle: string;
  role: 'proprietaire' | 'invite';
  membre: string;
  nom: string;
  membres: MembrePartage[];
  empreinte: string | null;
  derniere_synchro: string | null;
  synchro_etat: 'ok' | 'erreur' | null;
  synchro_message: string | null;
}

/** Budget : montants en centimes, dates d'opération en AAAA-MM-JJ. */
export interface BudgetCompte extends Commun {
  nom: string;
  banque: 'bnp' | 'bourso' | 'autre';
  numero: string | null;
  decouvert: number;
  quotidien: number;
  ordre: number;
}
export interface BudgetOperation extends Commun {
  compte_id: string;
  date: string;
  centimes: number;
  libelle: string;
  marchand: string;
  categorie: string;
  categorie_fixee: number;
  source: 'releve' | 'ticket' | 'ecart';
  externe_id: string | null;
  interne: number;
  /** Projet auquel appartient cette dépense ou cette rentrée. */
  projet_id?: string | null;
}
export interface BudgetSolde extends Commun {
  compte_id: string;
  date: string;
  centimes: number;
  source: 'releve' | 'pointage';
}
export interface BudgetRecurrence extends Commun {
  nom: string;
  centimes: number;
  jour: number;
  categorie: string;
  compte_id: string | null;
  marchand: string | null;
  paie: number;
  actif: number;
  projet_id?: string | null;
}

/** Une tâche : une case à cocher, dans un projet ou toute seule. Dates en AAAA-MM-JJ, durée en minutes. */
export interface Tache extends Commun, Partageable {
  titre: string;
  projet_id: string | null;
  fait: number;
  fait_le: string | null;
  echeance: string | null;
  duree: number;
  ordre: number;
  reporte_au: string | null;
  /** 1 basse, 2 moyenne, 3 haute. */
  priorite: number;
  /** Cycle 2 : statut, responsable (personne de l'Équipage, vide = moi), début, description, cases. */
  statut: StatutTache;
  responsable_id: string | null;
  debut: string | null;
  description: string | null;
  cases: CaseTache[];
  /** Rang fractionnaire dans sa colonne du Tableau. */
  position: number;
  /** Tête pleine (réfléchir, créer, décider) ou tête vide (envoyer, ranger, publier). */
  tete?: Tete | null;
}
export type Tete = 'pleine' | 'vide';
export type StatutTache = 'a_faire' | 'en_cours' | 'bloquee' | 'faite';
export interface CaseTache {
  texte: string;
  fait: boolean;
}

/** Une page de notes d'un projet, en Markdown. */
export interface Note extends Commun, Partageable {
  projet_id: string;
  titre: string;
  contenu: string;
  ordre: number;
}

/** Journal du projet : une Décision ou un Appris, en une ligne. */
export type TypeJournal = 'decision' | 'appris';
export interface EntreeJournal extends Commun, Partageable {
  projet_id: string;
  type: TypeJournal;
  texte: string;
  raison: string | null;
  date: string;
}

/** Fichier joint à un projet ou à une tâche : copié (contenu en base64) ou référencé. */
export interface Fichier extends Commun, Partageable {
  projet_id: string;
  tache_id: string | null;
  nom: string;
  type_mime: string | null;
  taille: number;
  contenu: string | null;
  reference: string | null;
}

/** Budget de projet : une ligne saisie à la main. Négatif = dépense, positif = recette. */
export interface LigneBudget extends Commun, Partageable {
  projet_id: string;
  date: string;
  libelle: string;
  centimes: number;
}

/** Grille : une feuille de calcul. Les cellules gardent ce qu'on a tapé (« 12 », « =SOMME(A1:A3) »). */
export interface DonneesGrille {
  cellules: Record<string, string>;
  lignes: number;
  colonnes: number;
  largeurs?: Record<string, number>;
  /** 1 = la première ligne est un en-tête (en gras, figée, jamais triée). */
  entete?: number;
  /** Menus déroulants : pour une cellule, la liste des choix possibles. */
  listes?: Record<string, string[]>;
}
export interface Grille extends Commun {
  nom: string;
  donnees: DonneesGrille;
  ordre: number;
  projet_id?: string | null;
}

/** Tables du Noyau et leurs colonnes JSON / booléennes. */
export const TABLES = {
  users: { json: ['profils'] },
  espaces: { json: [] },
  projets: { json: ['etapes', 'mots_cles', 'passages', 'note_sortie'] },
  personnes: { json: [] },
  projet_personnes: { json: [] },
  apps: { json: ['espaces', 'masquee_dans', 'config'] },
  liens: { json: [] },
  echeances: { json: [] },
  documents: { json: [] },
  activites: { json: [] },
  objectifs: { json: ['regle', 'jalons'] },
  objectif_projets: { json: [] },
  minuteur_sessions: { json: [] },
  briefings: { json: ['points', 'sources'] },
  hublots: { json: ['cadres', 'tailles'] },
  partages: { json: ['membres'] },
  budget_comptes: { json: [] },
  budget_operations: { json: [] },
  budget_soldes: { json: [] },
  budget_recurrences: { json: [] },
  taches: { json: ['cases'] },
  grilles: { json: ['donnees'] },
  notes: { json: [] },
  journal: { json: [] },
  fichiers: { json: [] },
  budget_lignes: { json: [] },
} as const;

export type Table = keyof typeof TABLES;

export interface TableMap {
  users: User;
  espaces: Espace;
  projets: Projet;
  personnes: Personne;
  projet_personnes: ProjetPersonne;
  apps: App;
  liens: Lien;
  echeances: Echeance;
  documents: Document;
  activites: Activite;
  objectifs: Objectif;
  objectif_projets: ObjectifProjet;
  minuteur_sessions: MinuteurSession;
  briefings: Briefing;
  hublots: Hublot;
  partages: Partage;
  budget_comptes: BudgetCompte;
  budget_operations: BudgetOperation;
  budget_soldes: BudgetSolde;
  budget_recurrences: BudgetRecurrence;
  taches: Tache;
  grilles: Grille;
  notes: Note;
  journal: EntreeJournal;
  fichiers: Fichier;
  budget_lignes: LigneBudget;
}

/** Champs saisissables : tout sauf les champs communs. */
export type Saisie<T> = Partial<Omit<T, keyof Commun>>;
