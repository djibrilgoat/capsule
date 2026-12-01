/**
 * Catégories du budget et rangement automatique des opérations.
 * Cinq familles seulement à l'écran ; les catégories servent à ranger, pas à remplir des cases.
 */

export type Famille = 'fixe' | 'courant' | 'plaisirs' | 'proches' | 'autre';
export type Categorie =
  | 'logement'
  | 'abonnements'
  | 'frais'
  | 'courses'
  | 'transport'
  | 'sante'
  | 'especes'
  | 'snacks'
  | 'loisirs'
  | 'shopping'
  | 'famille'
  | 'autre'
  | 'salaire'
  | 'aides'
  | 'recu'
  | 'revenu';

export const FAMILLES: Record<Famille, { label: string; couleur: string }> = {
  fixe: { label: 'Fixe', couleur: 'var(--b-fixe)' },
  courant: { label: 'Vie courante', couleur: 'var(--b-courant)' },
  plaisirs: { label: 'Petits plaisirs', couleur: 'var(--b-plaisirs)' },
  proches: { label: 'Famille et proches', couleur: 'var(--b-proches)' },
  autre: { label: 'Autre', couleur: 'var(--b-autre)' },
};

export const CATEGORIES: Record<Categorie, { label: string; famille: Famille | null; icone: string }> = {
  logement: { label: 'Logement', famille: 'fixe', icone: 'accueil' },
  abonnements: { label: 'Abonnements', famille: 'fixe', icone: 'synchro' },
  frais: { label: 'Frais bancaires', famille: 'fixe', icone: 'alerte' },
  courses: { label: 'Courses', famille: 'courant', icone: 'taches' },
  transport: { label: 'Transport', famille: 'courant', icone: 'planning' },
  sante: { label: 'Santé', famille: 'courant', icone: 'plus' },
  especes: { label: 'Espèces', famille: 'courant', icone: 'facture' },
  snacks: { label: 'Snacks et resto', famille: 'plaisirs', icone: 'minuteur' },
  loisirs: { label: 'Sorties et loisirs', famille: 'plaisirs', icone: 'musique' },
  shopping: { label: 'Shopping', famille: 'plaisirs', icone: 'document' },
  famille: { label: 'Envois à la famille', famille: 'proches', icone: 'personne' },
  autre: { label: 'Autre', famille: 'autre', icone: 'web' },
  salaire: { label: 'Paie', famille: null, icone: 'objectifs' },
  aides: { label: 'Aides', famille: null, icone: 'objectifs' },
  recu: { label: 'Reçu de proches', famille: null, icone: 'personne' },
  revenu: { label: 'Autre rentrée', famille: null, icone: 'objectifs' },
};

export const DEPENSES = (Object.keys(CATEGORIES) as Categorie[]).filter((c) => CATEGORIES[c].famille);
export const RENTREES: Categorie[] = ['salaire', 'aides', 'recu', 'revenu'];

/** Les six boutons du ticket rapide. */
export const TICKET: Categorie[] = ['courses', 'snacks', 'transport', 'loisirs', 'famille', 'autre'];

export const familleDe = (c: string): Famille => CATEGORIES[c as Categorie]?.famille ?? 'autre';
export const labelCategorie = (c: string) => CATEGORIES[c as Categorie]?.label ?? 'Autre';

const MOTS: [Categorie, RegExp][] = [
  ['frais', /^ *(COMMISSIONS?|AGIOS|INTERETS DEBITEURS|FRAIS|COTISATION|LETTRE D ?INFORMATION|INCIDENT)\b/],
  ['salaire', /\b(PAYE|SALAIRE|AVANCE PAYE|ACOMPTE SALAIRE|REMUNERATION)\b/],
  ['aides', /\b(CAF|APL|ALS|CROUS|BOURSE|PRIME D ?ACTIVITE|FRANCE TRAVAIL|POLE EMPLOI|CPAM|ALLOCATION)\b/],
  ['logement', /\b(LOYER|IDEIS|FONCIA|NEXITY|STUDEA|STUDELITES|ESTUDINES|SERGIC|HLM)\b/],
  ['famille', /\b(TAPTAP|LIBON|WESTERN UNION|MONEYGRAM|WORLDREMIT|REMITLY|WAVE|ORANGE MONEY|SENDWAVE|LEMFI|SCOLARITE)\b/],
  ['abonnements', /\b(FREE MOBILE|FREE TELECOM|SFR|ORANGE|BOUYGUES|SOSH|RED BY|SPOTIFY|NETFLIX|DEEZER|DISNEY|CANAL|PRIME VIDEO|AMAZON PRIME|BASIC FIT|FITNESS PARK|ITUNESw*|APPLE COM|ICLOUD|GOOGLE ONE|YOUTUBE|CARDIF|ASSURANCE|MAIF|MACIF|MATMUT|AXA|MMA|LMDE|HEYME|ESPRIT LIBRE)\b/],
  ['courses', /\b(CARREFOUR|LIDL|ALDI|AUCHAN|LECLERC|INTERMARCHE|MONOP|MONOPRIX|FRANPRIX|CASINO|SPAR|ACTION|PICARD|NETTO|GRAND FRAIS|SUPER U|HYPER U|BIOCOOP|NORMAL)\b/],
  ['snacks', /\b(TACOS|MC ?DONALD|MCDO|BURGER|KFC|SUBWAY|DOMINO|PIZZA|UBER EATS|DELIVEROO|BOULANGERIE|STARBUCKS|DALLMAYR\w*|SELECTA|DISTRIBUTEUR|KEBAB|CROUS|CAFET|SUSHI|RESTAURANT|REST|BRASSERIE|CAFE|BAR|IZLY|CROUS RESTO|O TACOS|FIVE GUYS|POPEYES)\b/],
  ['transport', /\b(SNCF|OUIGO|TRAINLINE|FLIXBUS|BLABLACAR|UBER|BOLT|SIBRA|RATP|TCL|LIME|TIER|DOTT|TOTAL|ESSO|SHELL|AVIA)\b/],
  ['sante', /\b(PHARMACIE|PHIE|MEDECIN|DOCTOLIB|MUTUELLE|DENTISTE|LABO|OPTIC)\b/],
  ['loisirs', /\b(PHOTOMATON|CINEMA|PATHE|UGC|FNAC|STEAM|PLAYSTATION|NINTENDO|BOWLING|BILLETWEB|TICKETMASTER)\b/],
  ['shopping', /\b(AMAZON|ZARA|H M|SHEIN|DECATHLON|PRIMARK|KIABI|ZALANDO|CELIO|JD SPORTS|FOOT LOCKER|NIKE)\b/],
  ['especes', /\b(RETRAIT|DAB)\b/],
];

const PREFIXES_PAIEMENT = new Set(['SUMUP', 'PAYPAL', 'LMW', 'NYX', 'SQ', 'ZETTLE', 'IZ', 'STRIPE', 'PAYPLUG']);

const sansAccents = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Libellé lisible : sans numéro de carte, sans référence, sans date de paiement. */
export function nettoyerLibelle(brut: string): string {
  let s = sansAccents(brut).replace(/\s+/g, ' ').trim();
  // BNP : « VIR SEPA … /DE X /REF … » et « … /BEN X /REFDO … ».
  const de = s.match(/\/DE (.+?) \/(REF|MOTIF)\b/);
  const ben = s.match(/\/BEN (.+?) \/REF/);
  const motif = s.match(/\/MOTIF (.+?)(?: \/|$)/);
  if (/VIR SEPA/.test(s) && (de || ben)) {
    const qui = (de ?? ben)![1];
    const m = motif?.[1] && !/^VIREMENT DE\b/.test(motif[1]) ? ` (${motif[1].replace(/ [0-9A-F]{20,}.*$/, '')})` : '';
    return `${de ? 'Virement de' : 'Virement à'} ${qui}${m}`.trim();
  }
  s = s
    .replace(/^FACTURE\(S\) CARTE \S+ /, '')
    .replace(/^DU \d{6} /, '')
    .replace(/^(CARTE|CB)\*?( \d{2}\/\d{2}(\/\d{2,4})?)? /, '')
    .replace(/ CB\*\d{4}.*$/, '')
    .replace(/^PRLV SEPA /, 'Prélèvement ')
    .replace(/ ECH\/\d+.*$/, '')
    .replace(/ (ID )?EMETTEUR\/.*$/, '')
    .replace(/^VIR( VIREMENT)?( VIR)?( SEPA)?( INST(ANT)?)? /, 'Virement ')
    .replace(/ \d{2}\/\d{2}\/\d{4}$/, '')
    .replace(/ FRA \d+,\d{2}EUR$/, '')
    .replace(/^\*/, '');
  return s.trim();
}

/** Clé de regroupement : « CARREFOUR » pour Carrefour Annecy et Carrefour City. */
export function cleMarchand(libelle: string): string {
  const s = sansAccents(libelle)
    .toUpperCase()
    .replace(/^((PRELEVEMENT|VIREMENT)( DE| A)?\s+)+/, '')
    .replace(/\(.*\)/, '')
    .replace(/[^A-Z0-9* ]/g, ' ')
    .trim();
  let mots = s.split(/[\s*]+/).filter(Boolean);
  while (mots.length > 1 && PREFIXES_PAIEMENT.has(mots[0])) mots = mots.slice(1);
  if (!mots.length) return 'INCONNU';
  while (mots.length > 1 && /^(M|MME|MLLE|MONSIEUR|MADAME|MR|DE)$/.test(mots[0])) mots = mots.slice(1);
  if (/^DALLMAYR/.test(mots[0])) return 'DALLMAYR';
  // Frais bancaires : « Commissions cotisation » et « Commissions d'intervention » sont deux choses.
  if (/^(COMMISSIONS?|FRAIS|INTERETS)$/.test(mots[0])) return mots.filter((m) => !/^(D|DE|DU|A|SUR)$/.test(m)).slice(0, 2).join(' ');
  const court = mots[0].length <= 3 || /^(CHEZ|AUX|CAFE|BAR|RESTO|REST|SARL|SAS|EURL)$/.test(mots[0]);
  return court && mots[1] && !/\d/.test(mots[1]) ? `${mots[0]} ${mots[1]}` : mots[0];
}

const ALIAS: Record<string, string> = {
  DALLMAYRDAFRR: 'Distributeur café',
  DALLMAYR: 'Distributeur café',
  TAPTAP: 'Taptap Send',
  LIBON: 'Libon',
  SNCF: 'SNCF',
  ITUNESA: 'Apple (iTunes)',
  'FREE MOBILE': 'Free Mobile',
  'BASIC FIT': 'Basic Fit',
  BASIC: 'Basic Fit',
  'COMMISSIONS COTISATION': 'Cotisation bancaire',
  'COMMISSIONS INTERVENTION': 'Frais d’incident',
  'INTERETS DEBITEURS': 'Agios',
  IZLY: 'Izly (Crous)',
};

/** Nom affiché d'un marchand. */
export function nomMarchand(cle: string): string {
  if (ALIAS[cle]) return ALIAS[cle];
  return cle
    .toLowerCase()
    .split(' ')
    .map((m) => m.charAt(0).toUpperCase() + m.slice(1))
    .join(' ');
}

/** Range une opération : règle apprise d'abord, puis mots-clés, puis le sens du montant. */
export function categoriser(libelleBrut: string, centimes: number, regles: Record<string, string> = {}, marchand = cleMarchand(nettoyerLibelle(libelleBrut))): Categorie {
  const appris = regles[marchand];
  if (appris && CATEGORIES[appris as Categorie]) return appris as Categorie;
  const s = ` ${sansAccents(libelleBrut).toUpperCase().replace(/[^A-Z0-9 ]/g, ' ')} `;
  for (const [c, re] of MOTS) {
    if (!re.test(s)) continue;
    const rentree = !CATEGORIES[c].famille;
    // Un mot de rentrée sur une dépense (ou l'inverse) ne compte pas, sauf pour les frais.
    if (c === 'frais' && centimes < 0) return c;
    if (rentree === centimes > 0) return c;
  }
  if (centimes > 0) return /\bVIR/.test(s) ? 'recu' : 'revenu';
  if (/\bVIR\b|\bVIREMENT\b/.test(s)) return 'famille';
  return 'autre';
}
