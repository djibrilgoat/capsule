import { daysBetween, dayKey, fmtJourLong } from '../lib/dates';
import { fmtEuros } from '../lib/format';
import type { Activite, Document, Echeance, Espace, Objectif, Projet, Ref } from './models';
import { derniereActivite } from './projets';
import { progression, type Contexte } from './objectifs';

/**
 * Alertes « À surveiller », calculées avec du code classique : fiables et instantanées.
 * Contrôle les lit et les cite ; il ne les invente jamais.
 */
export type AlerteType = 'conflit' | 'inactif' | 'impayee' | 'retard' | 'rythme' | 'budget' | 'sauvegarde';

export interface Alerte {
  id: string;
  type: AlerteType;
  gravite: 1 | 2 | 3;
  titre: string;
  detail: string;
  date: string | null;
  projetId: string | null;
  espaceIds: string[];
  refs: Ref[];
}

export const TYPES_ECHEANCE_CRITIQUES = ['rendu', 'partiel', 'livraison'] as const;

export interface DonneesAlertes {
  echeances: Echeance[];
  projets: Projet[];
  documents: Document[];
  activites: Activite[];
  objectifs: Objectif[];
  espaces: Espace[];
  contexte: Contexte;
}

const espaceDe = (e: Echeance, projets: Projet[]) =>
  e.espace_id ?? projets.find((p) => p.id === e.projet_id)?.espace_id ?? null;

export function calculerAlertes(d: DonneesAlertes, now = new Date()): Alerte[] {
  const out: Alerte[] = [];
  const nomEspace = (id: string | null) => d.espaces.find((e) => e.id === id)?.nom;

  // 1. Deux échéances importantes le même jour (30 prochains jours).
  const critiques = d.echeances.filter(
    (e) =>
      (TYPES_ECHEANCE_CRITIQUES as readonly string[]).includes(e.type) &&
      daysBetween(now, e.debut) >= 0 &&
      daysBetween(now, e.debut) <= 30,
  );
  const parJour = new Map<string, Echeance[]>();
  for (const e of critiques) {
    const k = dayKey(e.debut);
    parJour.set(k, [...(parJour.get(k) ?? []), e]);
  }
  for (const [jour, liste] of parJour) {
    if (liste.length < 2) continue;
    const [a, b] = liste;
    const esp = [...new Set(liste.map((e) => espaceDe(e, d.projets)).filter((x): x is string => !!x))];
    const noms = esp.map(nomEspace).filter(Boolean).join(' + ');
    const jourTxt = fmtJourLong(a.debut);
    out.push({
      id: `conflit:${jour}`,
      type: 'conflit',
      gravite: 3,
      titre:
        liste.length === 2
          ? `${a.titre} et ${b.titre} tombent le même jour.`
          : `${liste.length} échéances tombent le même jour.`,
      detail: `${jourTxt.charAt(0).toUpperCase() + jourTxt.slice(1)}${noms ? ` · ${noms}` : ''}`,
      date: a.debut,
      projetId: a.projet_id ?? b.projet_id,
      espaceIds: esp,
      refs: liste.map((e) => ({ type: 'echeance', id: e.id, label: e.titre, source: sourceEcheance(e) })),
    });
  }

  // 2. Facture envoyée et toujours impayée.
  for (const doc of d.documents) {
    if (doc.type !== 'facture' || !(doc.statut === 'envoye' || doc.statut === 'impaye')) continue;
    const emise = doc.date ? daysBetween(doc.date, now) : 0;
    const depassee = doc.echeance ? daysBetween(doc.echeance, now) > 0 : emise > 21;
    if (!depassee) continue;
    const projet = d.projets.find((p) => p.id === doc.projet_id);
    out.push({
      id: `impayee:${doc.id}`,
      type: 'impayee',
      gravite: 2,
      titre: `Facture ${doc.numero ?? doc.titre} envoyée il y a ${emise} jours, toujours impayée.`,
      detail: `${doc.montant ? fmtEuros(doc.montant) : 'Montant inconnu'}${projet ? ` · ${projet.nom}` : ''}`,
      date: doc.date,
      projetId: doc.projet_id,
      espaceIds: projet?.espace_id ? [projet.espace_id] : [],
      refs: [{ type: 'document', id: doc.id, label: doc.numero ?? doc.titre, source: 'factures' }],
    });
  }

  // 3. Projet actif sans activité depuis 14 jours.
  for (const p of d.projets) {
    if (p.statut !== 'actif') continue;
    const derniere = derniereActivite(p, d.activites, d.documents, d.echeances, now);
    const jours = daysBetween(derniere, now);
    if (jours < 14) continue;
    out.push({
      id: `inactif:${p.id}`,
      type: 'inactif',
      gravite: 1,
      titre: `Aucune activité sur « ${p.nom} » depuis ${jours} jours.`,
      detail: nomEspace(p.espace_id) ?? 'Projet',
      date: null,
      projetId: p.id,
      espaceIds: p.espace_id ? [p.espace_id] : [],
      refs: [{ type: 'projet', id: p.id, label: p.nom, source: 'projets' }],
    });
  }

  // 4. Projet dont l'échéance est passée sans être terminé.
  for (const p of d.projets) {
    if (p.statut !== 'actif' || !p.echeance) continue;
    const retard = daysBetween(p.echeance, now);
    if (retard <= 0) continue;
    out.push({
      id: `retard:${p.id}`,
      type: 'retard',
      gravite: 3,
      titre: `« ${p.nom} » devait être fini il y a ${retard} jour${retard > 1 ? 's' : ''}.`,
      detail: `Étape en cours : ${p.etapes[p.etape_courante] ?? '—'}`,
      date: p.echeance,
      projetId: p.id,
      espaceIds: p.espace_id ? [p.espace_id] : [],
      refs: [{ type: 'projet', id: p.id, label: p.nom, source: 'projets' }],
    });
  }

  // 5. Objectif en retard sur son rythme.
  for (const o of d.objectifs) {
    if (!o.echeance) continue;
    const pr = progression(o, d.contexte, now);
    if (pr.pct >= 100 || pr.projection.avance === null || pr.projection.avance >= 0) continue;
    out.push({
      id: `rythme:${o.id}`,
      type: 'rythme',
      gravite: 1,
      titre: `Objectif « ${o.nom} » en retard sur le rythme.`,
      detail: pr.projection.texte,
      date: o.echeance,
      projetId: null,
      espaceIds: o.espace_id ? [o.espace_id] : [],
      refs: [{ type: 'objectif', id: o.id, label: o.nom, source: 'objectifs' }],
    });
  }

  return out.sort((a, b) => b.gravite - a.gravite);
}

export function sourceEcheance(e: Echeance): string {
  if (e.source.startsWith('app:')) return 'agenda';
  if (e.source === 'demo') return 'agenda';
  return 'agenda';
}
