const FICHIERS = import.meta.glob('../../assets/illustrations/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

export const DESSINS = [
  'annonce', 'carrefour', 'chrono', 'dimanche', 'equipage', 'hibernation', 'mauvais', 'meteo', 'parking',
  'peremption', 'porte', 'preuves', 'reprise', 'route', 'semaine', 'tailles', 'tete', 'voyants',
] as const;
export type NomDessin = (typeof DESSINS)[number];

export function urlDessin(nom: NomDessin): string {
  return FICHIERS[`../../assets/illustrations/${nom}.png`];
}

/** Un dessin au trait du kit. Décoratif : le sens est toujours porté par le texte à côté. */
export function Dessin({ nom, hauteur = 120, className }: { nom: NomDessin; hauteur?: number; className?: string }) {
  return (
    <img
      className={`cp-dessin${className ? ` ${className}` : ''}`}
      src={urlDessin(nom)}
      alt=""
      aria-hidden="true"
      loading="lazy"
      style={{ maxHeight: hauteur }}
    />
  );
}
