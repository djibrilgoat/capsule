import { LOCALE } from './dates';

/** Espace fine insécable (U+202F) → espace insécable (U+00A0), mieux rendue par Inter. */
const espaces = (s: string) => s.replace(/ /g, ' ');

export function fmtEuros(n: number): string {
  return espaces(
    new Intl.NumberFormat(LOCALE, {
      style: 'currency',
      currency: 'EUR',
      maximumFractionDigits: n % 1 === 0 ? 0 : 2,
    }).format(n),
  );
}
export function fmtNombre(n: number, max = 1): string {
  return espaces(new Intl.NumberFormat(LOCALE, { maximumFractionDigits: max }).format(n));
}
export function pct(valeur: number, cible: number): number {
  if (!cible || cible <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((valeur / cible) * 100)));
}
export function initiales(nom: string): string {
  const parts = nom.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2);
  return (parts[0][0] + parts[1][0]).toUpperCase();
}
export function slug(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
}
/** Comparaison insensible aux accents et à la casse. */
export function norm(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}
export function plural(n: number, un: string, plusieurs: string): string {
  return `${fmtNombre(n, 0)} ${n > 1 ? plusieurs : un}`;
}
