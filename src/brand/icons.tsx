import type { ReactNode } from 'react';

/**
 * Icônes Capsule : monochromes, trait 1,75 px, grille 24.
 * Les 16 premières viennent du brand kit (04_Icones) ; les suivantes
 * reprennent le même dessin pour les vues Capsule. Aucun logo tiers.
 */
const P: Record<string, ReactNode> = {
  // — Brand kit —
  agenda: (<><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>),
  ajouter: <path d="M12 5v14M5 12h14" />,
  cloud: <path d="M7.5 18.5h9a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 6.6 11.1 3.7 3.7 0 0 0 7.5 18.5Z" />,
  code: <path d="M8.5 8 4.5 12l4 4M15.5 8l4 4-4 4M13.5 5.5l-3 13" />,
  design: (<><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="3" /><path d="M12 3.5V9M12 15v5.5" /></>),
  dossier: <path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z" />,
  facture: (<><path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2Z" /><path d="M9 8.5h6M9 12h6" /></>),
  budget: (<><path d="M4 7.5A2.5 2.5 0 0 1 6.5 5h10A1.5 1.5 0 0 1 18 6.5V8" /><rect x="3.5" y="8" width="17" height="11.5" rx="2.5" /><path d="M16 13.75h1.5" /></>),
  jauge: (<><rect x="3" y="9" width="18" height="6" rx="3" /><path d="M6 12h7" /></>),
  mail: (<><rect x="3" y="5.5" width="18" height="13" rx="3" /><path d="m4 7.5 8 6 8-6" /></>),
  notes: (<><rect x="5" y="3.5" width="14" height="17" rx="3" /><path d="M9 8.5h6M9 12h6M9 15.5h3" /></>),
  orbite: (<><circle cx="12" cy="12" r="3" /><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-30 12 12)" /></>),
  profil: (<><circle cx="12" cy="9" r="3.5" /><path d="M5 19.5a7 7 0 0 1 14 0" /></>),
  recherche: (<><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>),
  reglages: (<><circle cx="12" cy="12" r="3" /><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8" /></>),
  tableur: (<><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M4 10h16M4 15h16M10 10v10" /></>),
  visio: (<><rect x="3" y="7" width="12.5" height="10" rx="3" /><path d="m15.5 11 5-3v8l-5-3" /></>),

  // — Vues Capsule —
  constellation: (<><circle cx="6" cy="7" r="2" /><circle cx="18" cy="6" r="2" /><circle cx="12" cy="17" r="2.5" /><path d="M7.7 8.3 10.6 15M16.6 7.5 13.3 15M8 7h8" /></>),
  objectifs: (<><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" /></>),
  controle: (<><path d="M12 12v9M8.5 21h7" /><circle cx="12" cy="10" r="2" /><path d="M8.2 6.2a5.4 5.4 0 0 0 0 7.6M15.8 6.2a5.4 5.4 0 0 1 0 7.6M5.4 3.4a9.4 9.4 0 0 0 0 13.2M18.6 3.4a9.4 9.4 0 0 1 0 13.2" /></>),
  etudes: (<><path d="M3 8.5 12 4l9 4.5-9 4.5Z" /><path d="M7 10.5v4.5c0 1.5 2.2 3 5 3s5-1.5 5-3v-4.5" /></>),
  minuteur: (<><circle cx="12" cy="13.5" r="7" /><path d="M12 10v3.5l2.5 1.5M9.5 3h5M12 3v3.5" /></>),
  taches: (<><rect x="4" y="4" width="16" height="16" rx="3" /><path d="m8 12 2.5 2.5L16 9" /></>),
  planning: (<><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.5 2" /></>),
  web: (<><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.5 2.5 3.5 5.5 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.5-3.5-8.5s1-6 3.5-8.5Z" /></>),
  messagerie: (<><path d="M4 6.5a2.5 2.5 0 0 1 2.5-2.5h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V17A2.5 2.5 0 0 1 4 14.5Z" /></>),
  lien: (<><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></>),
  personne: (<><circle cx="12" cy="9" r="3.5" /><path d="M5 19.5a7 7 0 0 1 14 0" /></>),
  document: (<><path d="M7 3.5h7l4 4v13H7a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 7 3.5Z" /><path d="M14 3.5v4h4" /></>),
  echeance: (<><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4M9 15h2" /></>),

  // — Interface —
  lune: <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" />,
  reduire: <path d="M6 12h12" />,
  hublots: (<><rect x="2.5" y="5.5" width="5.5" height="13" rx="2" /><rect x="9.25" y="5.5" width="5.5" height="13" rx="2" /><rect x="16" y="5.5" width="5.5" height="13" rx="2" /></>),
  pleinEcran: <path d="M4.5 9V4.5H9M15 4.5h4.5V9M19.5 15v4.5H15M9 19.5H4.5V15" />,
  reduireEcran: <path d="M9 4.5V9H4.5M19.5 9H15V4.5M15 19.5V15h4.5M4.5 15H9v4.5" />,
  agrandir: <rect x="6.5" y="6.5" width="11" height="11" rx="2" />,
  musique: (<><path d="M9 18V5.5l11-2V16" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="17.5" cy="16" r="2.5" /></>),
  soleil: (<><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></>),
  chevron: <path d="m6 9 6 6 6-6" />,
  chevronDroite: <path d="m9 6 6 6-6 6" />,
  fermer: <path d="M6 6l12 12M18 6 6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  moins: <path d="M5 12h14" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  sortir: <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M9 8l-4 4 4 4M5 12h11" />,
  cadenas: (<><rect x="5" y="10.5" width="14" height="10" rx="3" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></>),
  poubelle: (<><path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13" /></>),
  oeil: (<><path d="M3.5 12s3-6 8.5-6 8.5 6 8.5 6-3 6-8.5 6-8.5-6-8.5-6Z" /><circle cx="12" cy="12" r="2.5" /></>),
  partager: (<><circle cx="17.5" cy="5.5" r="2.5" /><circle cx="6.5" cy="12" r="2.5" /><circle cx="17.5" cy="18.5" r="2.5" /><path d="m8.7 10.7 6.6-3.9M8.7 13.3l6.6 3.9" /></>),
  masquer: (<><path d="M3.5 12s3-6 8.5-6c1.6 0 3 .5 4.2 1.2M20.5 12s-3 6-8.5 6c-1.6 0-3-.5-4.2-1.2" /><path d="M4 20 20 4" /></>),
  plus3: (<><circle cx="6" cy="12" r="1.2" /><circle cx="12" cy="12" r="1.2" /><circle cx="18" cy="12" r="1.2" /></>),
  externe: (<><path d="M13.5 4.5h6v6M19.5 4.5 11 13" /><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" /></>),
  recharger: (<><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" /><path d="M19.5 4.5v4h-4" /></>),
  lecture: <path d="M8 5.5v13l10.5-6.5Z" />,
  pause: <path d="M8.5 5.5v13M15.5 5.5v13" />,
  stop: <rect x="6.5" y="6.5" width="11" height="11" rx="2" />,
  glisser: (<><circle cx="9" cy="6" r="1.2" /><circle cx="15" cy="6" r="1.2" /><circle cx="9" cy="12" r="1.2" /><circle cx="15" cy="12" r="1.2" /><circle cx="9" cy="18" r="1.2" /><circle cx="15" cy="18" r="1.2" /></>),
  epingle: (<><path d="M9 3.5h6l-1 5 3 3v2H7v-2l3-3Z" /><path d="M12 13.5V20" /></>),
  synchro: (<><path d="M4.5 10a7.5 7.5 0 0 1 13.3-3.5L19.5 8" /><path d="M19.5 4v4h-4" /><path d="M19.5 14a7.5 7.5 0 0 1-13.3 3.5L4.5 16" /><path d="M4.5 20v-4h4" /></>),
  alerte: (<><path d="M12 4 2.5 20h19Z" /><path d="M12 10v4.5M12 17.5v.01" /></>),
  telecharger: (<><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5" /><path d="M5 19.5h14" /></>),
  accueil: (<><rect x="4" y="4" width="6.5" height="6.5" rx="2" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="2" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="2" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2" /></>),
};

export type IconName = keyof typeof P;
export const ICONES_APPS: IconName[] = [
  'web', 'agenda', 'notes', 'dossier', 'etudes', 'visio', 'facture', 'taches', 'planning', 'mail',
  'messagerie', 'code', 'cloud', 'design', 'tableur', 'minuteur', 'budget', 'jauge', 'profil',
];

export function Icon({
  name,
  size = 22,
  stroke = 1.75,
  className,
  label,
}: {
  name: string;
  size?: number;
  stroke?: number;
  className?: string;
  label?: string;
}) {
  const content = P[name] ?? P.web;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden={label ? undefined : true}
      role={label ? 'img' : undefined}
      aria-label={label}
      focusable="false"
    >
      {content}
    </svg>
  );
}
