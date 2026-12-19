import { addDays } from '../../lib/dates';
import { estVisio } from '../catalogue';
import type { EcheanceType } from '../models';
import { ConnecteurError, trouverProjet, type Connecteur, type EcheanceExterne } from './types';

/**
 * Agenda par flux iCal : Google Agenda, Outlook, Apple Calendrier.
 * Un standard ouvert, donc un seul connecteur pour beaucoup d'outils.
 */

export interface VEvent {
  uid: string;
  summary: string;
  start: Date;
  end: Date | null;
  allDay: boolean;
  location: string | null;
  description: string | null;
  url: string | null;
  rrule: string | null;
  exdates: number[];
  status: string | null;
}

function unfold(text: string): string[] {
  return text.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '').split('\n');
}

function unescape(v: string): string {
  return v.replace(/\\n/gi, '\n').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\');
}

/** Lit une date iCal : 20261128T090000Z, 20261128T090000 (heure locale), 20261128 (journée). */
export function parseIcalDate(value: string, params: string): { date: Date; allDay: boolean } {
  const v = value.trim();
  if (/VALUE=DATE(?!-)/i.test(params) || /^\d{8}$/.test(v)) {
    const y = +v.slice(0, 4), m = +v.slice(4, 6), d = +v.slice(6, 8);
    return { date: new Date(y, m - 1, d), allDay: true };
  }
  const y = +v.slice(0, 4), mo = +v.slice(4, 6), d = +v.slice(6, 8);
  const h = +v.slice(9, 11), mi = +v.slice(11, 13), s = +v.slice(13, 15) || 0;
  if (v.endsWith('Z')) return { date: new Date(Date.UTC(y, mo - 1, d, h, mi, s)), allDay: false };
  // TZID : on suppose le fuseau de l'utilisateur (cas de loin le plus courant).
  return { date: new Date(y, mo - 1, d, h, mi, s), allDay: false };
}

export function parseIcal(text: string): VEvent[] {
  const lines = unfold(text);
  const events: VEvent[] = [];
  let cur: Partial<VEvent> | null = null;
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') {
      cur = { exdates: [], location: null, description: null, url: null, rrule: null, end: null, status: null };
      continue;
    }
    if (line === 'END:VEVENT') {
      if (cur?.uid && cur.start) events.push(cur as VEvent);
      cur = null;
      continue;
    }
    if (!cur) continue;
    const idx = line.indexOf(':');
    if (idx < 0) continue;
    const left = line.slice(0, idx);
    const value = line.slice(idx + 1);
    const [name, ...rest] = left.split(';');
    const params = rest.join(';');
    switch (name.toUpperCase()) {
      case 'UID':
        cur.uid = value.trim();
        break;
      case 'SUMMARY':
        cur.summary = unescape(value).trim();
        break;
      case 'DTSTART': {
        const r = parseIcalDate(value, params);
        cur.start = r.date;
        cur.allDay = r.allDay;
        break;
      }
      case 'DTEND':
        cur.end = parseIcalDate(value, params).date;
        break;
      case 'LOCATION':
        cur.location = unescape(value).trim() || null;
        break;
      case 'DESCRIPTION':
        cur.description = unescape(value);
        break;
      case 'URL':
        cur.url = value.trim();
        break;
      case 'RRULE':
        cur.rrule = value.trim();
        break;
      case 'STATUS':
        cur.status = value.trim().toUpperCase();
        break;
      case 'EXDATE':
        for (const part of value.split(',')) cur.exdates!.push(parseIcalDate(part, params).date.getTime());
        break;
    }
  }
  return events.map((e) => ({ ...e, summary: e.summary ?? '(sans titre)' }));
}

const JOURS: Record<string, number> = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };

/** Déplie les récurrences simples (quotidiennes, hebdomadaires) dans une fenêtre. */
export function expand(ev: VEvent, from: Date, to: Date): { start: Date; end: Date | null }[] {
  const dur = ev.end ? ev.end.getTime() - ev.start.getTime() : null;
  const mk = (s: Date) => ({ start: s, end: dur !== null ? new Date(s.getTime() + dur) : null });
  if (!ev.rrule) return ev.start >= from && ev.start <= to ? [mk(ev.start)] : [];
  const r = Object.fromEntries(ev.rrule.split(';').map((kv) => kv.split('=') as [string, string]));
  const freq = r.FREQ;
  const interval = Math.max(1, Number(r.INTERVAL ?? 1));
  const count = r.COUNT ? Number(r.COUNT) : Infinity;
  const until = r.UNTIL ? parseIcalDate(r.UNTIL, '').date : null;
  const out: { start: Date; end: Date | null }[] = [];
  if (freq !== 'DAILY' && freq !== 'WEEKLY') return ev.start >= from && ev.start <= to ? [mk(ev.start)] : [];
  const byDay = r.BYDAY ? r.BYDAY.split(',').map((d: string) => JOURS[d.slice(-2)]).filter((x: number | undefined) => x !== undefined) : null;
  let n = 0;
  const limit = until && until < to ? until : to;
  for (let d = new Date(ev.start), guard = 0; d <= limit && n < count && guard < 2000; guard++) {
    const candidates: Date[] = [];
    if (freq === 'WEEKLY' && byDay && byDay.length) {
      const monday = addDays(d, -((d.getDay() + 6) % 7));
      for (const wd of byDay) {
        const c = addDays(monday, (wd + 6) % 7);
        c.setHours(ev.start.getHours(), ev.start.getMinutes(), ev.start.getSeconds(), 0);
        if (c >= ev.start) candidates.push(c);
      }
      candidates.sort((a, b) => a.getTime() - b.getTime());
      d = addDays(monday, 7 * interval);
      d.setHours(ev.start.getHours(), ev.start.getMinutes(), ev.start.getSeconds(), 0);
    } else {
      candidates.push(new Date(d));
      d = addDays(d, freq === 'DAILY' ? interval : 7 * interval);
    }
    for (const c of candidates) {
      if (n >= count || c > limit) break;
      n++;
      if (c >= from && !ev.exdates.includes(c.getTime())) out.push(mk(c));
    }
  }
  return out;
}

export function deviner(titre: string): EcheanceType {
  const t = titre.toLowerCase();
  if (/partiel|examen|exam\b|contr[ôo]le continu|\bcc\b|\bqcm\b/.test(t)) return 'partiel';
  if (/rendu|à rendre|a rendre|deadline|date limite|remise/.test(t)) return 'rendu';
  if (/livraison|mise en ligne|lancement/.test(t)) return 'livraison';
  if (/r[ée]union|meeting|call|appel|visio|point |stand-?up|daily/.test(t)) return 'reunion';
  if (/\bcours\b|\btd\b|\btp\b|\bcm\b|amphi/.test(t)) return 'cours';
  if (/service|shift|boulot|travail|poste/.test(t)) return 'travail';
  if (/r[ée]vision|pomodoro|bachotage/.test(t)) return 'revision';
  return 'rdv';
}

export function trouverVisio(ev: VEvent): string | null {
  for (const s of [ev.url, ev.location, ev.description]) {
    if (!s) continue;
    const m = s.match(/https?:\/\/[^\s<>"]+/g);
    const v = m?.find((u) => estVisio(u));
    if (v) return v;
  }
  return null;
}

export const ical: Connecteur = {
  id: 'ical',
  nom: 'Agenda (iCal)',
  categorie: 'agenda',
  description: 'Google Agenda, Outlook, Apple Calendrier : colle l’adresse iCal secrète de ton agenda.',
  apporte: 'Échéances, réunions',
  champs: [
    {
      id: 'url',
      label: 'Adresse iCal secrète',
      type: 'secret',
      placeholder: 'https://calendar.google.com/calendar/ical/…/basic.ics',
      aide: 'Google Agenda : Paramètres de l’agenda → Adresse secrète au format iCal. Outlook : Paramètres → Calendriers partagés → Publier.',
      requis: true,
    },
    {
      id: 'autres',
      label: 'Autres agendas (facultatif)',
      type: 'secret',
      placeholder: 'https://…/cours.ics  https://…/job.ics',
      aide: 'Un agenda ajouté dans Google Agenda « à partir d’une URL » (cours, planning du job) n’est pas dans ton adresse iCal secrète : colle ici son adresse d’origine. Plusieurs adresses : sépare-les par un espace.',
    },
    {
      id: 'espace',
      label: 'Espace de cet agenda',
      type: 'espace',
      aide: 'Les événements non reliés à un projet rejoignent cet Espace.',
    },
  ],
  async synchroniser(ctx) {
    const principale = (await ctx.secret('url'))?.trim();
    if (!principale) throw new ConnecteurError('Adresse iCal manquante.');
    const adresses = adressesIcal(principale, (await ctx.secret('autres')) ?? '');
    const textes: string[] = [];
    for (const [i, url] of adresses.entries()) textes.push(await lireAgenda(ctx, url, adresses.length > 1 ? i + 1 : 0));
    const from = addDays(ctx.now, -14);
    const to = addDays(ctx.now, 90);
    const echeances: EcheanceExterne[] = [];
    const vus = new Set<string>();
    for (const ev of textes.flatMap(parseIcal)) {
      if (ev.status === 'CANCELLED') continue;
      const projet = trouverProjet(`${ev.summary} ${ev.description ?? ''}`, ctx.projets);
      for (const occ of expand(ev, from, to)) {
        const externe_id = `${ev.uid}@${occ.start.getTime()}`;
        if (vus.has(externe_id)) continue; // le même événement dans deux agendas
        vus.add(externe_id);
        echeances.push({
          externe_id,
          titre: ev.summary,
          debut: occ.start.toISOString(),
          fin: occ.end?.toISOString() ?? null,
          journee: ev.allDay,
          type: deviner(ev.summary),
          url: trouverVisio(ev),
          lieu: ev.location,
          projet_id: projet?.id ?? null,
          espace_id: projet?.espace_id ?? (ctx.config.espace || null),
        });
      }
    }
    return {
      fenetre: { debut: from.toISOString(), fin: to.toISOString() },
      echeances,
      message: `${echeances.length} événement${echeances.length > 1 ? 's' : ''} sur 3 mois${adresses.length > 1 ? `, ${adresses.length} agendas` : ''}`,
    };
  },
};

/** L'adresse principale puis les autres (séparées par des espaces, virgules ou retours à la ligne), sans doublon. */
export function adressesIcal(principale: string, autres: string): string[] {
  const toutes = [principale, ...autres.split(/[\s,;]+/)]
    .map((u) => u.trim().replace(/^webcal:\/\//i, 'https://'))
    .filter((u) => /^https?:\/\//i.test(u));
  return [...new Set(toutes)];
}

async function lireAgenda(ctx: { fetch: (url: string, init?: RequestInit) => Promise<Response> }, url: string, n: number): Promise<string> {
  const qui = n ? `L’agenda n°${n}` : 'L’agenda';
  let res: Response;
  try {
    res = await ctx.fetch(url, { method: 'GET' });
  } catch {
    throw new ConnecteurError(`${qui} est injoignable. Vérifie la connexion ou l’adresse.`);
  }
  if (!res.ok) throw new ConnecteurError(`${qui} a répondu ${res.status}. L’adresse est peut-être expirée.`);
  const text = await res.text();
  if (!text.includes('BEGIN:VCALENDAR')) throw new ConnecteurError(`${qui} : cette adresse ne renvoie pas un agenda iCal.`);
  return text;
}
