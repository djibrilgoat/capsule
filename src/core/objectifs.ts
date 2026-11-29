import { addDays, daysBetween, fmtDateLongue } from '../lib/dates';
import { fmtEuros, fmtNombre, pct } from '../lib/format';
import type { Document, MinuteurSession, Objectif, ObjectifMode, ObjectifProjet, Projet, RegleSource } from './models';
import { estLivre } from './projets';

export const MODES: { id: ObjectifMode; label: string; desc: string; exemple: string }[] = [
  { id: 'auto', label: 'Automatique', desc: 'Calculé depuis le Noyau', exemple: '9 000 € de factures payées avant mars' },
  { id: 'manuel', label: 'Manuel', desc: 'Tu fais avancer la jauge', exemple: '20 vidéos publiées' },
  { id: 'etapes', label: 'Étapes', desc: 'Des jalons à cocher', exemple: 'Valider 6 UE' },
  { id: 'minuteur', label: 'Minuteur', desc: 'Heures comptées par le minuteur intégré', exemple: '40 h de révisions' },
];

export const REGLES: { id: RegleSource; label: string; unite: string }[] = [
  { id: 'factures_payees', label: 'Factures payées', unite: '€' },
  { id: 'devis_signes', label: 'Devis signés', unite: '€' },
  { id: 'projets_livres', label: 'Projets livrés', unite: 'projets' },
];

export interface Contexte {
  documents: Document[];
  projets: Projet[];
  sessions: MinuteurSession[];
  objectifProjets: ObjectifProjet[];
}

/** Valeur actuelle d'un objectif, selon son mode. */
export function valeurObjectif(o: Objectif, ctx: Contexte): number {
  switch (o.mode) {
    case 'manuel':
      return o.valeur;
    case 'etapes':
      return o.jalons.filter((j) => j.fait).length;
    case 'minuteur':
      return (
        ctx.sessions.filter((s) => s.objectif_id === o.id).reduce((t, s) => t + s.minutes, 0) / 60
      );
    case 'auto': {
      // Périmètre : l'Espace de l'objectif (les documents sans projet comptent aussi).
      const depuis = o.regle.depuis ? new Date(o.regle.depuis) : null;
      const espaceDe = (projetId: string | null) => ctx.projets.find((p) => p.id === projetId)?.espace_id ?? null;
      const dansPerimetre = (projetId: string | null) =>
        !o.espace_id || projetId === null || espaceDe(projetId) === o.espace_id;
      const apres = (d: string | null) => !depuis || (d !== null && new Date(d) >= depuis);
      switch (o.regle.source) {
        case 'factures_payees':
          return ctx.documents
            .filter((d) => d.type === 'facture' && d.statut === 'paye' && dansPerimetre(d.projet_id) && apres(d.date))
            .reduce((t, d) => t + (d.montant ?? 0), 0);
        case 'devis_signes':
          return ctx.documents
            .filter(
              (d) => d.type === 'devis' && (d.statut === 'signe' || d.statut === 'paye') && dansPerimetre(d.projet_id) && apres(d.date),
            )
            .reduce((t, d) => t + (d.montant ?? 0), 0);
        case 'projets_livres':
          return ctx.projets.filter((p) => estLivre(p) && (!o.espace_id || p.espace_id === o.espace_id)).length;
        default:
          return o.valeur;
      }
    }
  }
}

export function cibleObjectif(o: Objectif): number {
  return o.mode === 'etapes' ? Math.max(1, o.jalons.length) : o.cible;
}

export function formatValeur(o: Objectif, v: number): string {
  const u = o.unite.trim();
  if (o.mode === 'etapes') return `${v} / ${cibleObjectif(o)}${u ? ` ${u}` : ''}`;
  if (u === '€') return fmtEuros(Math.round(v));
  if (u === 'h') return `${fmtNombre(v, 1)} h`;
  return `${fmtNombre(v, 1)}${u ? ` ${u}` : ''}`;
}

export function formatCible(o: Objectif): string {
  return formatValeur({ ...o, mode: o.mode === 'etapes' ? 'manuel' : o.mode }, cibleObjectif(o));
}

export interface Projection {
  /** Date estimée d'atteinte au rythme actuel. */
  date: Date | null;
  /** Jours d'avance (positif) ou de retard (négatif) sur l'échéance. */
  avance: number | null;
  texte: string;
}

/** Projection : date d'atteinte au rythme actuel. */
export function projection(o: Objectif, valeur: number, now = new Date()): Projection {
  const cible = cibleObjectif(o);
  if (valeur >= cible) return { date: now, avance: null, texte: 'Objectif atteint.' };
  if (o.mode === 'etapes') {
    const suivant = o.jalons.find((j) => !j.fait);
    const base = suivant ? `Prochaine étape : ${suivant.label}.` : 'Ajoute des étapes à cocher.';
    return { date: null, avance: null, texte: base };
  }
  const debut = new Date(o.debut ?? o.created_at);
  const jours = Math.max(1, daysBetween(debut, now));
  const rythme = valeur / jours;
  const reste = cible - valeur;
  if (rythme <= 0) {
    const r = formatValeur({ ...o, mode: 'manuel' }, reste);
    return { date: null, avance: null, texte: `Pas encore de rythme : ${r} à faire.` };
  }
  const date = addDays(now, Math.ceil(reste / rythme));
  let avance: number | null = null;
  let texte = `À ce rythme : atteint le ${fmtDateLongue(date)}.`;
  if (o.echeance) {
    avance = daysBetween(date, o.echeance);
    if (avance < 0) texte = `À ce rythme : atteint le ${fmtDateLongue(date)}, après l'échéance du ${fmtDateLongue(o.echeance)}.`;
  }
  return { date, avance, texte };
}

export function progression(o: Objectif, ctx: Contexte, now = new Date()) {
  const valeur = valeurObjectif(o, ctx);
  const cible = cibleObjectif(o);
  return {
    valeur,
    cible,
    pct: pct(valeur, cible),
    valeurLabel: formatValeur(o, valeur),
    cibleLabel: formatCible(o),
    projection: projection(o, valeur, now),
  };
}
