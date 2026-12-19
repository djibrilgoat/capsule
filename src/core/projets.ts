import type { Activite, Document, Echeance, Lien, Projet, ProjetType } from './models';

/** Étapes adaptées au type de projet (cahier des charges §3.6). */
export const ETAPES: Record<ProjetType, string[]> = {
  client: ['Prospect', 'Devis signé', 'En cours', 'Livré', 'Payé'],
  cours: ['Sujet', 'Recherches', 'Production', 'Soutenance', 'Note'],
  perso: ['Idée', 'En cours', 'En ligne', 'Terminé'],
  entrepreneurial: ['Idée', 'Problème vérifié', 'Prototype', 'Premiers utilisateurs', 'Lancement'],
};

/** Questions de passage proposées : facultatives, on peut les changer ou les effacer. Clé = indice de l'étape à atteindre. */
export const PASSAGES: Partial<Record<ProjetType, Record<string, string>>> = {
  entrepreneurial: {
    '1': 'As-tu parlé à au moins cinq personnes concernées par le problème ?',
    '2': 'Peux-tu montrer une première version, même à la main, en moins de cinq minutes ?',
    '3': 'Au moins trois personnes s’en servent-elles sans que tu sois à côté ?',
    '4': 'Sais-tu qui paie, combien, et comment le prochain utilisateur te trouve ?',
  },
};

/** Types proposés à la création. « client » reste lisible pour les anciens projets, mais n'est plus proposé. */
export const TYPES_PROJET: { id: ProjetType; label: string }[] = [
  { id: 'entrepreneurial', label: 'Projet entrepreneurial' },
  { id: 'cours', label: 'Projet de cours' },
  { id: 'perso', label: 'Perso ou asso' },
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
