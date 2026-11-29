import type { Activite, Document, Echeance, Lien, Projet, ProjetType } from './models';

/** Étapes adaptées au type de projet (cahier des charges §3.6). */
export const ETAPES: Record<ProjetType, string[]> = {
  client: ['Prospect', 'Devis signé', 'En cours', 'Livré', 'Payé'],
  cours: ['Sujet', 'Recherches', 'Production', 'Soutenance', 'Note'],
  perso: ['Idée', 'En cours', 'En ligne', 'Terminé'],
};

export const TYPES_PROJET: { id: ProjetType; label: string }[] = [
  { id: 'client', label: 'Client' },
  { id: 'cours', label: 'Cours ou projet scolaire' },
  { id: 'perso', label: 'Perso' },
];

export function avancement(p: Projet): number {
  const n = p.etapes.length;
  if (n === 0) return 0;
  if (p.statut === 'termine') return 100;
  return Math.round(((Math.min(p.etape_courante, n - 1) + 1) / n) * 100);
}

export function etapeLabel(p: Projet): string {
  return p.etapes[p.etape_courante] ?? '—';
}

/** Un projet client est « livré » à l'avant-dernière étape (Livré) ou au-delà. */
export function estLivre(p: Projet): boolean {
  if (p.statut === 'termine') return true;
  const i = p.etapes.findIndex((e) => /livr|termin|en ligne|soutenance/i.test(e));
  return i >= 0 && p.etape_courante >= i;
}

export interface Compteurs {
  reunions: number;
  commits: number;
  sites: number;
  pages: number;
  montant: number;
  montantLabel: string;
}

export function compteurs(
  projet: Projet,
  liens: Lien[],
  activites: Activite[],
  echeances: Echeance[],
  documents: Document[],
): Compteurs {
  const L = liens.filter((l) => l.projet_id === projet.id);
  const A = activites.filter((a) => a.projet_id === projet.id);
  const E = echeances.filter((e) => e.projet_id === projet.id);
  const D = documents.filter((d) => d.projet_id === projet.id && d.statut !== 'annule');
  const reunions = E.filter((e) => e.type === 'reunion' || e.type === 'rdv').length + A.filter((a) => a.type === 'reunion').length;
  const devis = D.filter((d) => d.type === 'devis' && (d.statut === 'signe' || d.statut === 'paye'));
  const factures = D.filter((d) => d.type === 'facture');
  const payees = factures.filter((d) => d.statut === 'paye');
  let montant = 0;
  let montantLabel = 'aucun montant';
  if (payees.length) {
    montant = payees.reduce((s, d) => s + (d.montant ?? 0), 0);
    montantLabel = 'encaissés';
  } else if (factures.length) {
    montant = factures.reduce((s, d) => s + (d.montant ?? 0), 0);
    montantLabel = 'facturés';
  } else if (devis.length) {
    montant = devis.reduce((s, d) => s + (d.montant ?? 0), 0);
    montantLabel = 'devis signé';
  }
  return {
    reunions,
    commits: A.filter((a) => a.type === 'commit').length,
    sites: L.filter((l) => l.type === 'site').length,
    pages: L.filter((l) => l.type === 'page').length,
    montant,
    montantLabel,
  };
}

/** Dernière activité connue d'un projet (activité, document ou échéance passée). */
export function derniereActivite(
  projet: Projet,
  activites: Activite[],
  documents: Document[],
  echeances: Echeance[],
  now = new Date(),
): Date {
  const dates: number[] = [new Date(projet.updated_at).getTime()];
  for (const a of activites) if (a.projet_id === projet.id) dates.push(new Date(a.date).getTime());
  for (const d of documents) if (d.projet_id === projet.id) dates.push(new Date(d.updated_at).getTime());
  for (const e of echeances)
    if (e.projet_id === projet.id && new Date(e.debut) <= now) dates.push(new Date(e.debut).getTime());
  return new Date(Math.max(...dates));
}
