import type { EspaceType, ProfilId } from './models';

/** Catégories d'apps (cahier des charges §5). Les outils cités ne sont que des propositions. */
export type Categorie =
  | 'agenda'
  | 'notes'
  | 'fichiers'
  | 'etudes'
  | 'visio'
  | 'minuteur'
  | 'budget'
  | 'grilles'
  | 'facturation'
  | 'taches'
  | 'planning'
  | 'messagerie'
  | 'code'
  | 'web'
  | 'design'
  | 'tableur';

export const CATEGORIES: Record<Categorie, { label: string; icone: string; noyau: string }> = {
  agenda: { label: 'Agenda', icone: 'agenda', noyau: 'Échéances, réunions' },
  notes: { label: 'Notes', icone: 'notes', noyau: 'Documents, pages de projet' },
  fichiers: { label: 'Fichiers', icone: 'dossier', noyau: 'Dossiers de projet' },
  etudes: { label: 'Études', icone: 'etudes', noyau: 'Cours, rendus, notes' },
  visio: { label: 'Visio', icone: 'visio', noyau: 'Réunions, activité' },
  minuteur: { label: 'Minuteur de révisions', icone: 'minuteur', noyau: 'Heures de révision' },
  budget: { label: 'Budget', icone: 'budget', noyau: 'Dépenses, solde, fin de mois' },
  grilles: { label: 'Grille', icone: 'tableur', noyau: 'Feuilles de calcul, import et export Excel' },
  facturation: { label: 'Facturation', icone: 'facture', noyau: "Devis, factures, objectifs de chiffre d'affaires" },
  taches: { label: 'Tâches', icone: 'taches', noyau: 'Tâches, avancement' },
  planning: { label: 'Planning des horaires', icone: 'planning', noyau: 'Horaires, missions' },
  messagerie: { label: 'Messagerie', icone: 'mail', noyau: 'Messages, activité' },
  code: { label: 'Code et web', icone: 'code', noyau: 'Dépôts, commits, sites en ligne' },
  web: { label: 'Site', icone: 'web', noyau: '—' },
  design: { label: 'Création', icone: 'design', noyau: 'Fichiers de design' },
  tableur: { label: 'Tableur', icone: 'tableur', noyau: 'Suivi, chiffres' },
};

export interface Outil {
  id: string;
  nom: string;
  categorie: Categorie;
  url: string;
  /** Connecteur disponible pour en faire une app connectée. */
  connecteur?: string;
  /** L'adresse dépend de l'établissement : on la demande. */
  urlADemander?: boolean;
}

/**
 * Deux niveaux, à ne pas confondre :
 * - « s'ouvre dans Capsule » : toutes les apps. Capsule affiche le site, sans lire ses données.
 * - « relié au projet » : seulement les outils qui ont un connecteur (iCal, Notion, GitHub, factures CSV).
 *   Leurs données remontent dans le Noyau et se rattachent aux projets.
 */
export type Integration = 'ouvre' | 'relie';
export const INTEGRATIONS: Record<Integration, { label: string; detail: string }> = {
  ouvre: { label: 'S’ouvre dans Capsule', detail: 'Le site s’affiche dans Capsule. Ses données restent chez lui.' },
  relie: { label: 'Relié au projet', detail: 'Ses données remontent dans Capsule et se rattachent à tes projets.' },
};
export const integration = (o: Pick<Outil, 'connecteur'>): Integration => (o.connecteur ? 'relie' : 'ouvre');

export const OUTILS: Outil[] = [
  { id: 'google-agenda', nom: 'Google Agenda', categorie: 'agenda', url: 'https://calendar.google.com', connecteur: 'ical' },
  { id: 'outlook-agenda', nom: 'Outlook', categorie: 'agenda', url: 'https://outlook.office.com/calendar', connecteur: 'ical' },
  { id: 'apple-calendrier', nom: 'Apple Calendrier', categorie: 'agenda', url: 'https://www.icloud.com/calendar', connecteur: 'ical' },
  { id: 'notion', nom: 'Notion', categorie: 'notes', url: 'https://www.notion.so', connecteur: 'notion' },
  { id: 'google-docs', nom: 'Google Docs', categorie: 'notes', url: 'https://docs.google.com' },
  { id: 'onenote', nom: 'OneNote', categorie: 'notes', url: 'https://www.onenote.com/notebooks' },
  { id: 'evernote', nom: 'Evernote', categorie: 'notes', url: 'https://www.evernote.com/client/web' },
  { id: 'google-drive', nom: 'Drive', categorie: 'fichiers', url: 'https://drive.google.com' },
  { id: 'onedrive', nom: 'OneDrive', categorie: 'fichiers', url: 'https://onedrive.live.com' },
  { id: 'dropbox', nom: 'Dropbox', categorie: 'fichiers', url: 'https://www.dropbox.com/home' },
  { id: 'moodle', nom: 'Moodle', categorie: 'etudes', url: 'https://', urlADemander: true },
  { id: 'ent', nom: "ENT de l'établissement", categorie: 'etudes', url: 'https://', urlADemander: true },
  { id: 'classroom', nom: 'Google Classroom', categorie: 'etudes', url: 'https://classroom.google.com' },
  { id: 'meet', nom: 'Meet', categorie: 'visio', url: 'https://meet.google.com' },
  { id: 'zoom', nom: 'Zoom', categorie: 'visio', url: 'https://app.zoom.us/wc' },
  { id: 'teams', nom: 'Teams', categorie: 'visio', url: 'https://teams.microsoft.com' },
  { id: 'capsule-minuteur', nom: 'Minuteur', categorie: 'minuteur', url: 'capsule://minuteur' },
  { id: 'capsule-budget', nom: 'Budget', categorie: 'budget', url: 'capsule://budget' },
  { id: 'capsule-grilles', nom: 'Grille', categorie: 'grilles', url: 'capsule://grilles' },
  { id: 'abby', nom: 'Abby', categorie: 'facturation', url: 'https://app.abby.fr', connecteur: 'csv-factures' },
  { id: 'indy', nom: 'Indy', categorie: 'facturation', url: 'https://app.indy.fr', connecteur: 'csv-factures' },
  { id: 'freebe', nom: 'Freebe', categorie: 'facturation', url: 'https://app.freebe.me', connecteur: 'csv-factures' },
  { id: 'sheets-factures', nom: 'Google Sheets', categorie: 'facturation', url: 'https://sheets.google.com', connecteur: 'csv-factures' },
  { id: 'trello', nom: 'Trello', categorie: 'taches', url: 'https://trello.com' },
  { id: 'todoist', nom: 'Todoist', categorie: 'taches', url: 'https://app.todoist.com' },
  { id: 'asana', nom: 'Asana', categorie: 'taches', url: 'https://app.asana.com' },
  { id: 'ticktick', nom: 'TickTick', categorie: 'taches', url: 'https://ticktick.com/webapp' },
  { id: 'skello', nom: 'Skello', categorie: 'planning', url: 'https://app.skello.io' },
  { id: 'combo', nom: 'Combo', categorie: 'planning', url: 'https://app.combohr.com' },
  { id: 'outlook-mail', nom: 'Outlook', categorie: 'messagerie', url: 'https://outlook.office.com/mail' },
  { id: 'gmail', nom: 'Gmail', categorie: 'messagerie', url: 'https://mail.google.com' },
  { id: 'teams-chat', nom: 'Teams', categorie: 'messagerie', url: 'https://teams.microsoft.com' },
  { id: 'slack', nom: 'Slack', categorie: 'messagerie', url: 'https://app.slack.com/client' },
  { id: 'github', nom: 'GitHub', categorie: 'code', url: 'https://github.com', connecteur: 'github' },
  { id: 'gitlab', nom: 'GitLab', categorie: 'code', url: 'https://gitlab.com' },
  { id: 'cloudflare', nom: 'Cloudflare', categorie: 'code', url: 'https://dash.cloudflare.com' },
  { id: 'vercel', nom: 'Vercel', categorie: 'code', url: 'https://vercel.com/dashboard' },
  { id: 'netlify', nom: 'Netlify', categorie: 'code', url: 'https://app.netlify.com' },
  { id: 'figma', nom: 'Figma', categorie: 'design', url: 'https://www.figma.com/files' },
  { id: 'canva', nom: 'Canva', categorie: 'design', url: 'https://www.canva.com' },
  { id: 'google-sheets', nom: 'Sheets', categorie: 'tableur', url: 'https://sheets.google.com' },
];

export const outil = (id: string | null | undefined) => OUTILS.find((o) => o.id === id);
export const outilsDe = (c: Categorie) => OUTILS.filter((o) => o.categorie === c);

export interface ProfilDef {
  id: ProfilId;
  label: string;
  desc: string;
  espace: { nom: string; type: EspaceType };
  categories: Categorie[];
}

/** Apps par défaut selon le profil (cahier des charges §3.1). */
export const PROFILS: ProfilDef[] = [
  {
    id: 'etudiant',
    label: 'Étudiant·e',
    desc: 'Cours, partiels, mémoire',
    espace: { nom: 'Études', type: 'etudes' },
    categories: ['agenda', 'notes', 'fichiers', 'etudes', 'visio', 'minuteur'],
  },
  {
    id: 'freelance',
    label: 'Freelance',
    desc: 'Clients, projets, factures',
    espace: { nom: 'Freelance', type: 'freelance' },
    categories: ['agenda', 'notes', 'fichiers', 'facturation', 'taches', 'visio'],
  },
  {
    id: 'job',
    label: 'Salarié·e / job',
    desc: 'Horaires, missions, paie',
    espace: { nom: 'Job', type: 'job' },
    categories: ['agenda', 'planning', 'messagerie', 'notes'],
  },
  {
    id: 'autre',
    label: 'Autre',
    desc: 'Un projet perso, une asso…',
    espace: { nom: 'Perso', type: 'perso' },
    categories: ['agenda', 'notes', 'fichiers'],
  },
];

/** Plusieurs profils cochés : leurs catégories sont réunies sans doublon. */
export function categoriesPour(profils: ProfilId[]): Categorie[] {
  const out: Categorie[] = [];
  for (const p of PROFILS) {
    if (!profils.includes(p.id)) continue;
    for (const c of p.categories) if (!out.includes(c)) out.push(c);
  }
  return out;
}

/** Outil proposé en premier dans chaque catégorie. */
export const OUTIL_PAR_DEFAUT: Partial<Record<Categorie, string>> = {
  agenda: 'google-agenda',
  notes: 'notion',
  fichiers: 'google-drive',
  etudes: 'moodle',
  visio: 'meet',
  minuteur: 'capsule-minuteur',
  budget: 'capsule-budget',
  facturation: 'abby',
  taches: 'trello',
  planning: 'skello',
  messagerie: 'outlook-mail',
};

/** Reconnaît une adresse de visio pour le bouton « Rejoindre ». */
export function estVisio(url: string | null | undefined): boolean {
  return !!url && /(meet\.google\.com|zoom\.us\/|teams\.microsoft\.com|teams\.live\.com|whereby\.com|jitsi)/i.test(url);
}

export function nomDepuisUrl(url: string): string {
  try {
    const h = new URL(url).hostname.replace(/^www\.|^app\./, '');
    const base = h.split('.')[0];
    return base.charAt(0).toUpperCase() + base.slice(1);
  } catch {
    return 'App';
  }
}

export function normaliserUrl(input: string): string | null {
  const s = input.trim();
  if (!s) return null;
  const withProto = /^https?:\/\//i.test(s) ? s : `https://${s}`;
  try {
    const u = new URL(withProto);
    if (!u.hostname.includes('.') && u.hostname !== 'localhost') return null;
    return u.toString();
  } catch {
    return null;
  }
}

/** Vue de Capsule ouverte par une app interne (« capsule://minuteur », « capsule://budget »). */
export function vueInterne(url: string | null | undefined): 'minuteur' | 'budget' | 'grilles' | null {
  if (url === 'capsule://minuteur') return 'minuteur';
  if (url === 'capsule://budget') return 'budget';
  if (url === 'capsule://grilles') return 'grilles';
  return null;
}

/** Les apps faites par Capsule (pas des sites externes) : regroupées dans le catalogue. */
export const APPS_CAPSULE = OUTILS.filter((o) => o.url.startsWith('capsule://'));
export const DESCRIPTIONS_CAPSULE: Record<string, string> = {
  'capsule-budget': 'Un chiffre par jour pour finir le mois, tes relevés lus sur ton ordinateur.',
  'capsule-minuteur': 'Des séances de travail chronométrées, comptées dans tes objectifs.',
  'capsule-grilles': 'Tes feuilles de calcul, avec formules, import et export Excel.',
};
