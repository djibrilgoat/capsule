/** Dates : tout est stocké en ISO 8601 ; l'affichage suit la langue (fr au lancement). */
export const LOCALE = 'fr-FR';
const DAY = 86_400_000;

export function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}
/** Lundi de la semaine de `d`. */
export function startOfWeek(d: Date): Date {
  const x = startOfDay(d);
  const day = (x.getDay() + 6) % 7;
  return addDays(x, -day);
}
/** Clé locale AAAA-MM-JJ (jour calendaire de l'utilisateur, pas UTC). */
export function dayKey(d: Date | string): string {
  const x = typeof d === 'string' ? new Date(d) : d;
  const m = String(x.getMonth() + 1).padStart(2, '0');
  const j = String(x.getDate()).padStart(2, '0');
  return `${x.getFullYear()}-${m}-${j}`;
}
export function sameDay(a: Date | string, b: Date | string): boolean {
  return dayKey(a) === dayKey(b);
}
export function daysBetween(a: Date | string, b: Date | string): number {
  return Math.round((startOfDay(new Date(b)).getTime() - startOfDay(new Date(a)).getTime()) / DAY);
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** « samedi 28 novembre » */
export function fmtJourLong(d: Date | string): string {
  return new Date(d).toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' });
}
/** « Samedi 28 nov. » */
export function fmtJourCourt(d: Date | string): string {
  return cap(new Date(d).toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'short' }));
}
/** « 28 nov. » */
export function fmtDate(d: Date | string): string {
  return new Date(d).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' });
}
/** « 12 février » */
export function fmtDateLongue(d: Date | string): string {
  return new Date(d).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long' });
}
export function fmtHeure(d: Date | string): string {
  return new Date(d).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });
}
/** « aujourd'hui », « hier », « il y a 3 jours », « dans 2 jours », sinon la date. */
export function fmtRelatif(d: Date | string, now = new Date()): string {
  const x = new Date(d);
  const diff = daysBetween(now, x);
  if (diff === 0) {
    const h = Math.round((now.getTime() - x.getTime()) / 3_600_000);
    if (h >= 1 && h < 12) return `il y a ${h} h`;
    if (h <= -1 && h > -12) return `dans ${-h} h`;
    return "aujourd'hui";
  }
  if (diff === -1) return 'hier';
  if (diff === 1) return 'demain';
  if (diff < 0 && diff > -7) return `il y a ${-diff} jours`;
  if (diff > 0 && diff < 7) return `dans ${diff} jours`;
  return fmtDate(x);
}
/** Les étiquettes ne sont plus en capitales : on garde le texte, avec sa première lettre en majuscule. */
export function upper(s: string): string {
  return s.charAt(0).toLocaleUpperCase(LOCALE) + s.slice(1);
}
/** Valeur pour <input type="date"> */
export function toInputDate(d: Date | string | null | undefined): string {
  if (!d) return '';
  return dayKey(d);
}
export function toInputTime(d: Date | string | null | undefined): string {
  if (!d) return '';
  const x = new Date(d);
  return `${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`;
}
/** Combine une date AAAA-MM-JJ et une heure HH:MM locales en ISO. */
export function fromInputs(date: string, time?: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = (time || '00:00').split(':').map(Number);
  return new Date(y, m - 1, d, hh || 0, mm || 0).toISOString();
}
