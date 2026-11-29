import { dayKey, fmtJourLong, startOfWeek } from '../../lib/dates';
import type { Briefing, PointBriefing, Ref } from '../models';
import { getReglage, insert, list, remove, setReglage } from '../repo';
import { MODELE_DEFAUT, etatOllama, genererJson } from './ollama';
import { briefingJour, briefingSemaine, repondre, type Redaction } from './regles';
import { construireResume, libelleSources, refsDisponibles, type DonneesNoyau, type Ligne, type Resume } from './resume';

export { SUGGESTIONS } from './regles';
export { phraseSources } from './resume';

export interface ReglagesControle {
  /** auto : Ollama s'il répond, sinon les règles. regles : jamais de modèle. off : Contrôle désactivé. */
  moteur: 'auto' | 'regles' | 'off';
  modele: string;
}

export const reglagesControle = () =>
  getReglage<ReglagesControle>('controle', { moteur: 'auto', modele: MODELE_DEFAUT });
export const enregistrerReglagesControle = (r: ReglagesControle) => setReglage('controle', r);

const SYSTEM = [
  'Tu es Contrôle, l’assistant de Capsule.',
  'Tu écris en français, tu tutoies, tes phrases sont courtes.',
  'Pas d’emoji, pas de point d’exclamation.',
  'Tu conseilles, tu n’agis jamais à la place de la personne.',
  'Tu ne cites que des éléments de la liste fournie, par leur code entre crochets (ex. E1).',
  'Chaque point cite au moins un code.',
].join(' ');

const SCHEMA = {
  type: 'object',
  properties: {
    resume: { type: 'string' },
    points: {
      type: 'array',
      items: {
        type: 'object',
        properties: { texte: { type: 'string' }, refs: { type: 'array', items: { type: 'string' } } },
        required: ['texte', 'refs'],
      },
    },
  },
  required: ['resume', 'points'],
};

/** Codes courts pour le modèle : E1 (échéance), O1 (objectif), A1 (alerte), P1 (projet), X1 (activité). */
function codifier(r: Resume): { texte: string; codes: Map<string, Ref[]> } {
  const codes = new Map<string, Ref[]>();
  const lignes: string[] = [];
  const add = (prefix: string, items: Ligne[], titre: string, refsOf?: (l: Ligne) => Ref[]) => {
    if (!items.length) return;
    lignes.push(`${titre} :`);
    items.forEach((l, i) => {
      const code = `${prefix}${i + 1}`;
      codes.set(code, refsOf ? refsOf(l) : [l.ref]);
      lignes.push(`[${code}] ${l.texte}`);
    });
  };
  add('E', r.semaine, 'Agenda des 7 prochains jours');
  add('O', r.objectifs, 'Objectifs');
  add('A', r.alertes, 'Alertes calculées', (l) => (l as Resume['alertes'][number]).alerte.refs);
  add('P', r.projets, 'Projets en cours');
  add('X', r.activite, 'Activité récente');
  return { texte: lignes.join('\n'), codes };
}

/** Vérifie que chaque point cite un élément existant du Noyau ; sinon il est retiré. */
export function valider(
  brut: { resume?: string; points?: { texte?: string; refs?: string[] }[] },
  codes: Map<string, Ref[]>,
  dispo: Map<string, Ref>,
): Redaction | null {
  if (!brut.resume || !Array.isArray(brut.points)) return null;
  const points: PointBriefing[] = [];
  for (const p of brut.points) {
    if (!p.texte) continue;
    const refs = (p.refs ?? [])
      .flatMap((c) => codes.get(c.replace(/[[\]\s]/g, '')) ?? [])
      .filter((ref) => dispo.has(ref.id));
    if (refs.length === 0) continue;
    points.push({ texte: p.texte.replace(/\s*\[[A-Z]\d+\]/g, '').replace(/\s*!+/g, '.').trim(), refs });
  }
  return points.length ? { resume: brut.resume.replace(/\s*!+/g, '.').trim(), points } : null;
}

async function rediger(
  r: Resume,
  consigne: string,
  min: number,
  max: number,
  repli: () => Redaction,
): Promise<{ red: Redaction; moteur: string }> {
  const reg = await reglagesControle();
  if (reg.moteur === 'auto') {
    const etat = await etatOllama(reg.modele);
    if (etat.pret) {
      try {
        const { texte, codes } = codifier(r);
        const brut = await genererJson<{ resume: string; points: { texte: string; refs: string[] }[] }>(
          reg.modele,
          SYSTEM,
          `Nous sommes ${fmtJourLong(r.now)}.\n${consigne}\n\n${texte}`,
          SCHEMA,
        );
        const v = valider(brut, codes, refsDisponibles(r));
        if (v && v.points.length >= min) return { red: { ...v, points: v.points.slice(0, max) }, moteur: `ollama:${reg.modele}` };
      } catch {
        // Modèle trop lent ou réponse invalide : les règles prennent le relais.
      }
    }
  }
  return { red: repli(), moteur: 'regles' };
}

export async function genererBriefing(type: 'jour' | 'semaine', d: DonneesNoyau, now = new Date()): Promise<Briefing> {
  const r = construireResume(d, now);
  const { red, moteur } =
    type === 'jour'
      ? await rediger(r, 'Écris le briefing du jour : 1 phrase de résumé, puis 2 à 4 points concrets.', 2, 4, () => briefingJour(r))
      : await rediger(r, 'Écris le briefing de la semaine : 1 phrase, puis 3 à 5 points, avec l’avancement des objectifs.', 3, 5, () => briefingSemaine(r));
  const date = type === 'jour' ? dayKey(now) : dayKey(startOfWeek(now));
  for (const ancien of await list('briefings', 'type = ? AND date = ?', [type, date])) await remove('briefings', ancien.id);
  return insert('briefings', {
    date,
    type,
    resume: red.resume,
    points: red.points,
    sources: libelleSources(red.points.flatMap((p) => p.refs)),
    moteur,
  });
}

/** Chaque matin à la première ouverture, et le lundi pour la semaine. */
export async function briefingsDuJour(d: DonneesNoyau, now = new Date()): Promise<boolean> {
  const reg = await reglagesControle();
  if (reg.moteur === 'off') return false;
  let cree = false;
  const jour = await list('briefings', 'type = ? AND date = ?', ['jour', dayKey(now)]);
  if (!jour.length) {
    await genererBriefing('jour', d, now);
    cree = true;
  }
  const semaine = await list('briefings', 'type = ? AND date = ?', ['semaine', dayKey(startOfWeek(now))]);
  if (!semaine.length) {
    await genererBriefing('semaine', d, now);
    cree = true;
  }
  return cree;
}

export interface ReponseControle {
  question: string;
  intro: string;
  points: PointBriefing[];
  sources: string[];
  moteur: string;
}

export async function poserQuestion(question: string, d: DonneesNoyau, now = new Date()): Promise<ReponseControle> {
  const r = construireResume(d, now);
  const reg = await reglagesControle();
  if (reg.moteur === 'auto') {
    const etat = await etatOllama(reg.modele);
    if (etat.pret) {
      try {
        const { texte, codes } = codifier(r);
        const brut = await genererJson<{ resume: string; points: { texte: string; refs: string[] }[] }>(
          reg.modele,
          SYSTEM,
          `Nous sommes ${fmtJourLong(r.now)}.\nQuestion : « ${question} »\nRéponds en une phrase d’introduction (champ resume), puis 1 à 4 points courts.\n\n${texte}`,
          SCHEMA,
        );
        const v = valider(brut, codes, refsDisponibles(r));
        if (v) {
          return {
            question,
            intro: v.resume,
            points: v.points.slice(0, 4),
            sources: libelleSources(v.points.flatMap((p) => p.refs)),
            moteur: `ollama:${reg.modele}`,
          };
        }
      } catch {
        // repli sur les règles
      }
    }
  }
  const rep = repondre(question, r);
  return {
    question,
    intro: rep.intro,
    points: rep.points,
    sources: libelleSources(rep.points.flatMap((p) => p.refs)),
    moteur: 'regles',
  };
}
