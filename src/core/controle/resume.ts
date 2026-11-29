import { addDays, daysBetween, fmtHeure, fmtJourCourt, sameDay, startOfDay } from '../../lib/dates';
import { fmtEuros } from '../../lib/format';
import { calculerAlertes, type Alerte } from '../alertes';
import { familleSource } from '../connecteurs';
import type { Activite, App, Document, Echeance, Espace, Objectif, Projet, Ref } from '../models';
import { progression, type Contexte } from '../objectifs';
import { avancement, etapeLabel } from '../projets';

/**
 * Résumé court et structuré du Noyau, préparé avant d'appeler le modèle.
 * Chaque ligne porte une référence : Contrôle ne peut citer que ce qui existe.
 */
export interface Ligne {
  ref: Ref;
  texte: string;
  /** Pour le tri et les règles. */
  date?: string;
  type?: string;
  extra?: Record<string, unknown>;
}

export interface Resume {
  now: Date;
  aujourdhui: Ligne[];
  semaine: Ligne[];
  objectifs: Ligne[];
  alertes: (Ligne & { alerte: Alerte })[];
  projets: Ligne[];
  activite: Ligne[];
}

export interface DonneesNoyau {
  echeances: Echeance[];
  projets: Projet[];
  documents: Document[];
  activites: Activite[];
  objectifs: Objectif[];
  espaces: Espace[];
  apps: App[];
  contexte: Contexte;
}

export function sourceDe(s: string, apps: App[]): string {
  if (s.startsWith('app:')) return familleSource(apps.find((a) => `app:${a.id}` === s));
  if (s === 'demo' || s === 'manuel') return 'agenda';
  return s;
}

export function construireResume(d: DonneesNoyau, now = new Date()): Resume {
  const nomEspace = (id: string | null) => d.espaces.find((e) => e.id === id)?.nom ?? '';
  const projet = (id: string | null) => d.projets.find((p) => p.id === id);
  const lignesEcheance = (e: Echeance): Ligne => {
    const p = projet(e.projet_id);
    const esp = nomEspace(e.espace_id ?? p?.espace_id ?? null);
    return {
      ref: { type: 'echeance', id: e.id, label: e.titre, source: e.source.startsWith('app:') ? sourceDe(e.source, d.apps) : 'agenda' },
      texte: `${fmtJourCourt(e.debut)}${e.journee ? '' : ` ${fmtHeure(e.debut)}`} · ${e.titre} (${e.type}${esp ? `, ${esp}` : ''}${p ? `, projet ${p.nom}` : ''})`,
      date: e.debut,
      type: e.type,
      extra: { visio: !!e.url, projet: p?.nom },
    };
  };

  const debutJour = startOfDay(now);
  const aujourdhui = d.echeances
    .filter((e) => sameDay(e.debut, now))
    .sort((a, b) => a.debut.localeCompare(b.debut))
    .map(lignesEcheance);
  const semaine = d.echeances
    .filter((e) => new Date(e.debut) >= debutJour && new Date(e.debut) < addDays(debutJour, 7))
    .sort((a, b) => a.debut.localeCompare(b.debut))
    .map(lignesEcheance);

  const objectifs = d.objectifs.map((o): Ligne => {
    const pr = progression(o, d.contexte, now);
    return {
      ref: { type: 'objectif', id: o.id, label: o.nom, source: 'objectifs' },
      texte: `Objectif « ${o.nom} » : ${pr.valeurLabel} sur ${pr.cibleLabel} (${pr.pct} %). ${pr.projection.texte}`,
      extra: { pct: pr.pct, avance: pr.projection.avance, valeur: pr.valeurLabel, cible: pr.cibleLabel, projection: pr.projection.texte, epingle: o.epingle },
    };
  });

  const alertes = calculerAlertes(
    { echeances: d.echeances, projets: d.projets, documents: d.documents, activites: d.activites, objectifs: d.objectifs, espaces: d.espaces, contexte: d.contexte },
    now,
  ).map((a) => ({
    ref: a.refs[0],
    texte: `Alerte : ${a.titre} ${a.detail}`,
    alerte: a,
  }));

  const projets = d.projets
    .filter((p) => p.statut === 'actif')
    .map((p): Ligne => {
      const imp = d.documents.filter((x) => x.projet_id === p.id && x.type === 'facture' && x.statut === 'paye').reduce((s, x) => s + (x.montant ?? 0), 0);
      return {
        ref: { type: 'projet', id: p.id, label: p.nom, source: 'projets' },
        texte: `Projet « ${p.nom} » (${nomEspace(p.espace_id)}) : étape ${etapeLabel(p)}, ${avancement(p)} %${p.echeance ? `, échéance ${fmtJourCourt(p.echeance)}` : ''}${imp ? `, ${fmtEuros(imp)} encaissés` : ''}.`,
        date: p.echeance ?? undefined,
        extra: { echeanceDans: p.echeance ? daysBetween(now, p.echeance) : null, type: p.type },
      };
    });

  const activite = d.activites
    .filter((a) => daysBetween(a.date, now) <= 7)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 10)
    .map((a): Ligne => ({
      ref: { type: 'activite', id: a.id, label: a.texte, source: sourceDe(a.source, d.apps) },
      texte: `${fmtJourCourt(a.date)} · ${a.texte}${a.projet_id ? ` (projet ${projet(a.projet_id)?.nom ?? ''})` : ''}`,
      date: a.date,
      type: a.type,
    }));

  return { now, aujourdhui, semaine, objectifs, alertes, projets, activite };
}

/** Toutes les références citables du résumé. */
export function refsDisponibles(r: Resume): Map<string, Ref> {
  const m = new Map<string, Ref>();
  for (const l of [...r.aujourdhui, ...r.semaine, ...r.objectifs, ...r.alertes, ...r.projets, ...r.activite]) m.set(l.ref.id, l.ref);
  for (const a of r.alertes) for (const ref of a.alerte.refs) m.set(ref.id, ref);
  return m;
}

const LIBELLES_SOURCE: Record<string, string> = {
  agenda: 'ton agenda',
  github: 'GitHub',
  notion: 'Notion',
  factures: 'tes factures',
  objectifs: 'tes objectifs',
  projets: 'tes projets',
  capsule: 'Capsule',
};

export function libelleSources(refs: Ref[]): string[] {
  return [...new Set(refs.map((r) => LIBELLES_SOURCE[r.source] ?? r.source))];
}

export function phraseSources(sources: string[]): string {
  if (sources.length === 0) return 'Réponse générée en local';
  const liste = sources.length === 1 ? sources[0] : `${sources.slice(0, -1).join(', ')} et ${sources[sources.length - 1]}`;
  return `D’après ${liste} · réponse générée en local`;
}
