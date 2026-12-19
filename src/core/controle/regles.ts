import { daysBetween, fmtHeure, fmtJourLong } from '../../lib/dates';
import { norm } from '../../lib/format';
import type { PointBriefing, Ref } from '../models';
import type { Ligne, Resume } from './resume';

/**
 * Rédacteur à règles : utilisé quand aucun modèle local n'est disponible,
 * et comme filet de sécurité si le modèle répond mal. Ton : tutoiement,
 * phrases courtes, pas d'emoji ni de point d'exclamation.
 */

export interface Redaction {
  resume: string;
  points: PointBriefing[];
}

const NOMS: Record<string, [string, string]> = {
  partiel: ['un partiel', 'partiels'],
  rendu: ['un rendu', 'rendus'],
  livraison: ['une livraison', 'livraisons'],
  reunion: ['une réunion', 'réunions'],
  rdv: ['un rendez-vous', 'rendez-vous'],
  cours: ['un cours', 'cours'],
  travail: ['ton service', 'services'],
  revision: ['des révisions', 'sessions de révision'],
  autre: ['un événement', 'événements'],
};

function liste(items: string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} et ${items[items.length - 1]}`;
}

const nombre = (n: number) => ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six'][n] ?? String(n);

function groupe(lignes: Ligne[]): string[] {
  const c = new Map<string, number>();
  for (const l of lignes) c.set(l.type ?? 'autre', (c.get(l.type ?? 'autre') ?? 0) + 1);
  return [...c.entries()].map(([t, n]) => {
    const [un, plusieurs] = NOMS[t] ?? NOMS.autre;
    if (n === 1) {
      if (t === 'travail') {
        const l = lignes.find((x) => x.type === 'travail');
        if (l?.date && new Date(l.date).getHours() >= 17) return 'ton service ce soir';
      }
      return un;
    }
    return `${nombre(n)} ${plusieurs}`;
  });
}

const CONSEILS: Record<string, string> = {
  partiel: 'garde 30 minutes pour relire tes fiches avant.',
  rendu: 'vérifie le dépôt bien avant l’heure.',
  livraison: 'fais une dernière relecture avec le client.',
  reunion: 'prépare tes deux questions principales.',
  rdv: 'note ce que tu veux en retirer.',
  travail: 'place tes révisions avant de partir.',
  cours: 'relis les notes du dernier cours.',
  revision: 'coupe les notifications pendant la session.',
};

const TYPE_LABEL: Record<string, string> = {
  partiel: 'Partiel',
  rendu: 'Rendu',
  livraison: 'Livraison',
  reunion: 'Réunion',
  rdv: 'Rendez-vous',
  cours: 'Cours',
  travail: 'Service',
  revision: 'Révisions',
  autre: 'Événement',
};

const point = (texte: string, ...refs: Ref[]): PointBriefing => ({ texte, refs });

function pointsAlertes(r: Resume, gravites: number[]): PointBriefing[] {
  return r.alertes
    .filter((a) => gravites.includes(a.alerte.gravite))
    .map((a) => {
      const suite =
        a.alerte.type === 'conflit'
          ? ' Préviens tôt pour décaler l’une des deux.'
          : a.alerte.type === 'impayee'
            ? ' Une relance est conseillée.'
            : a.alerte.type === 'retard'
              ? ' Fais le point sur ce qui reste.'
              : a.alerte.type === 'inactif'
                ? ' Décide s’il faut le relancer ou le mettre en pause.'
                : '';
      return point(`${a.alerte.titre}${suite}`, ...a.alerte.refs);
    });
}

export function briefingJour(r: Resume): Redaction {
  const evts = r.aujourdhui;
  const critiques = evts.filter((e) => ['partiel', 'rendu', 'livraison'].includes(e.type ?? ''));
  let resume: string;
  if (evts.length === 0) {
    resume = r.alertes.length
      ? `Journée libre à l’agenda, mais ${r.alertes.length === 1 ? 'un point' : `${nombre(r.alertes.length)} points`} à surveiller.`
      : 'Journée libre : rien à l’agenda, bon moment pour avancer un projet.';
  } else if (evts.length >= 3 || critiques.length) {
    resume = `Journée chargée : ${liste(groupe(evts))}.`;
  } else {
    resume = `Journée tranquille : ${liste(groupe(evts))}.`;
  }

  const points: PointBriefing[] = [...pointsAlertes(r, [3])];
  for (const e of evts) {
    if (points.length >= 4) break;
    const t = e.type ?? 'autre';
    const heure = e.date ? fmtHeure(e.date) : '';
    const conseil = e.extra?.visio ? 'le lien de visio est prêt dans Aujourd’hui.' : CONSEILS[t] ?? '';
    const titre = new RegExp(TYPE_LABEL[t] ?? '^$', 'i').test(e.ref.label) ? e.ref.label : `${TYPE_LABEL[t] ?? 'Événement'} « ${e.ref.label} »`;
    points.push(point(`${heure} · ${titre} : ${conseil}`.trim(), e.ref));
  }
  for (const p of pointsAlertes(r, [2, 1])) {
    if (points.length >= 4) break;
    points.push(p);
  }
  if (points.length < 2) {
    const prochaine = r.semaine.find((s) => !r.aujourdhui.includes(s));
    if (prochaine?.date) points.push(point(`Prochaine échéance : ${prochaine.ref.label}, ${fmtJourLong(prochaine.date)}.`, prochaine.ref));
  }
  for (const o of r.objectifs.filter((x) => (x.extra?.pct as number) < 100)) {
    if (points.length >= 2) break;
    points.push(point(`${o.ref.label} : ${o.extra?.valeur} sur ${o.extra?.cible}. ${o.extra?.projection}`, o.ref));
  }
  if (points.length < 2 && r.projets.length === 0)
    points.push(point('Crée ton premier projet dans Constellation pour que Capsule relie tes outils.', { type: 'projet', id: 'capsule:nouveau-projet', label: 'Nouveau projet', source: 'capsule' }));
  return { resume, points: points.slice(0, 4) };
}

export function briefingSemaine(r: Resume): Redaction {
  const critiques = r.semaine.filter((e) => ['partiel', 'rendu', 'livraison'].includes(e.type ?? ''));
  const conflits = r.alertes.filter((a) => a.alerte.type === 'conflit');
  let resume: string;
  if (critiques.length === 0) resume = r.semaine.length ? `Semaine calme : ${r.semaine.length} événements, aucune échéance critique.` : 'Semaine calme : rien à l’agenda pour l’instant.';
  else if (conflits.length)
    resume = `Semaine décisive : ${liste(groupe(critiques))} approchent, dont deux le même jour.`;
  else resume = `Semaine chargée : ${liste(groupe(critiques))} à tenir.`;

  const points: PointBriefing[] = [];
  const objs = [...r.objectifs].sort((a, b) => Number(b.extra?.epingle ?? 0) - Number(a.extra?.epingle ?? 0));
  for (const o of objs.slice(0, 2)) {
    const avance = o.extra?.avance as number | null;
    const rythme =
      avance === null || avance === undefined
        ? String(o.extra?.projection ?? '')
        : avance >= 0
          ? `en avance de ${avance} jour${avance > 1 ? 's' : ''} sur le rythme.`
          : `en retard de ${-avance} jour${avance < -1 ? 's' : ''} sur le rythme.`;
    points.push(point(`Objectif ${o.ref.label} : ${o.extra?.valeur} (${o.extra?.pct} %), ${rythme}`, o.ref));
  }
  for (const e of critiques.slice(0, 2)) {
    if (e.date) points.push(point(`${TYPE_LABEL[e.type ?? 'autre']} « ${e.ref.label} » ${fmtJourLong(e.date)}.`, e.ref));
  }
  points.push(...pointsAlertes(r, [3, 2]).slice(0, 2));
  if (points.length < 3) {
    for (const p of r.projets.slice(0, 3 - points.length)) points.push(point(p.texte, p.ref));
  }
  if (points.length < 3) points.push(...pointsAlertes(r, [1]).slice(0, 3 - points.length));
  return { resume, points: dedupe(points).slice(0, 5) };
}

function dedupe(points: PointBriefing[]): PointBriefing[] {
  const vus = new Set<string>();
  return points.filter((p) => {
    const k = p.refs.map((r) => r.id).join('|') + p.texte.slice(0, 20);
    if (vus.has(k)) return false;
    vus.add(k);
    return true;
  });
}

/* ——— Questions libres ——— */

export type Intention = 'focus' | 'retard' | 'objectif' | 'agenda' | 'autre';

export function intention(q: string): Intention {
  const t = norm(q);
  if (/retard|oubli|depass|impaye|relanc/.test(t)) return 'retard';
  if (/objectif|dans les temps|rythme|atteindre|chiffre|ca\b|9 ?000/.test(t)) return 'objectif';
  if (/aujourd|demain|semaine|agenda|prevu|planning|quand/.test(t)) return 'agenda';
  if (/concentr|priorit|focus|important|commencer|quoi faire|urgent/.test(t)) return 'focus';
  return 'autre';
}

export interface Reponse {
  intro: string;
  points: PointBriefing[];
}

export function repondre(q: string, r: Resume): Reponse {
  switch (intention(q)) {
    case 'focus': {
      const proches = r.projets
        .filter((p) => typeof p.extra?.echeanceDans === 'number' && (p.extra.echeanceDans as number) >= 0)
        .sort((a, b) => (a.extra!.echeanceDans as number) - (b.extra!.echeanceDans as number));
      const points: PointBriefing[] = proches.slice(0, 2).map((p) => {
        const j = p.extra!.echeanceDans as number;
        return point(`${p.ref.label} : échéance ${j === 0 ? "aujourd'hui" : j === 1 ? 'demain' : `dans ${j} jours`}. ${p.texte.split(':').slice(1).join(':').trim()}`, p.ref);
      });
      const attendre = r.projets.filter((p) => p.extra?.echeanceDans === null || (p.extra?.echeanceDans as number) > 30);
      if (attendre.length) points.push(point(`Ce qui peut attendre : ${attendre.map((p) => p.ref.label).slice(0, 2).join(', ')}, aucune échéance avant un mois.`, ...attendre.slice(0, 2).map((p) => p.ref)));
      points.push(...pointsAlertes(r, [3]).slice(0, 1).map((p) => ({ ...p, texte: `Attention : ${p.texte}` })));
      if (points.length === 0) {
        const e = r.semaine[0];
        if (e) points.push(point(`Ta prochaine échéance : ${e.texte}.`, e.ref));
      }
      return {
        intro: points.length ? `Cette semaine, concentre-toi sur ${proches.length >= 2 ? 'deux choses' : 'l’essentiel'} :` : 'Rien d’urgent dans ton Noyau pour l’instant.',
        points,
      };
    }
    case 'retard': {
      const points = r.alertes
        .filter((a) => ['retard', 'impayee', 'rythme', 'inactif'].includes(a.alerte.type))
        .map((a) => point(a.alerte.titre + (a.alerte.type === 'impayee' ? ' Une relance est conseillée.' : ''), ...a.alerte.refs));
      return {
        intro: points.length ? `${points.length === 1 ? 'Un point est' : `${nombre(points.length).replace(/^./, (c) => c.toUpperCase())} points sont`} en retard :` : 'Rien n’est en retard. Continue comme ça.',
        points: points.slice(0, 4),
      };
    }
    case 'objectif': {
      const points = r.objectifs.map((o) => point(`${o.ref.label} : ${o.extra?.valeur} sur ${o.extra?.cible} (${o.extra?.pct} %). ${o.extra?.projection}`, o.ref));
      const enRetard = r.objectifs.filter((o) => typeof o.extra?.avance === 'number' && (o.extra.avance as number) < 0).length;
      return {
        intro: points.length === 0 ? 'Tu n’as pas encore d’objectif. Crée-en un dans Objectifs.' : enRetard ? `${enRetard === 1 ? 'Un objectif est' : `${nombre(enRetard)} objectifs sont`} en retard sur le rythme :` : 'Oui, tu es dans les temps :',
        points: points.slice(0, 4),
      };
    }
    case 'agenda': {
      const t = norm(q);
      const lignes = /demain/.test(t)
        ? r.semaine.filter((e) => e.date && daysBetween(r.now, e.date) === 1)
        : /aujourd/.test(t)
          ? r.aujourdhui
          : r.semaine;
      return {
        intro: lignes.length ? `Voici ce qui est prévu (${lignes.length}) :` : 'Rien de prévu sur cette période.',
        points: lignes.slice(0, 5).map((l) => point(l.texte, l.ref)),
      };
    }
    default:
      return {
        intro: 'Je réponds sur tes échéances, tes retards, tes objectifs et ton agenda. Essaie une des suggestions.',
        points: [],
      };
  }
}

export const SUGGESTIONS = [
  'Sur quoi devrais-je me concentrer ?',
  'Qu’est-ce qui est en retard ?',
  'Suis-je dans les temps pour mes objectifs ?',
  'Qu’est-ce qui est prévu cette semaine ?',
];
