import { fmtJourCourt } from '../lib/dates';
import { fmtEuros, norm } from '../lib/format';
import type { App, Document, Echeance, EntreeJournal, Espace, Fichier, Lien, Note, Objectif, Personne, Projet, Tache } from './models';

/** Recherche du Menu : apps, projets, personnes, documents, échéances, objectifs, liens. */
export type Genre = 'vue' | 'app' | 'projet' | 'tache' | 'journal' | 'note' | 'fichier' | 'personne' | 'document' | 'echeance' | 'objectif' | 'lien';

export interface Resultat {
  genre: Genre;
  id: string;
  titre: string;
  sous: string;
  icone: string;
  score: number;
}

export const GROUPES: Record<Genre, string> = {
  vue: 'Aller à',
  app: 'Apps',
  projet: 'Projets',
  tache: 'Tâches',
  journal: 'Journal',
  note: 'Notes',
  fichier: 'Fichiers joints',
  personne: 'Personnes',
  document: 'Documents',
  echeance: 'Échéances',
  objectif: 'Objectifs',
  lien: 'Éléments reliés',
};

export interface Index {
  apps: App[];
  projets: Projet[];
  personnes: Personne[];
  documents: Document[];
  echeances: Echeance[];
  objectifs: Objectif[];
  liens: Lien[];
  espaces: Espace[];
  taches?: Tache[];
  notes?: Note[];
  journal?: EntreeJournal[];
  fichiers?: Fichier[];
}

const VUES = [
  { id: 'accueil', titre: 'Tes apps', icone: 'accueil' },
  { id: 'orbite', titre: 'Aujourd’hui', icone: 'orbite' },
  { id: 'constellation', titre: 'Constellations · tes projets', icone: 'constellation' },
  { id: 'calendrier', titre: 'Calendrier', icone: 'agenda' },
  { id: 'objectifs', titre: 'Objectifs', icone: 'objectifs' },
  { id: 'minuteur', titre: 'Minuteur', icone: 'minuteur' },
  { id: 'budget', titre: 'Budget', icone: 'budget' },
  { id: 'grilles', titre: 'Grille', icone: 'tableur' },
  { id: 'hublots', titre: 'Côte à côte', icone: 'hublots' },
  { id: 'catalogue', titre: 'Ajouter une app', icone: 'ajouter' },
  { id: 'reglages', titre: 'Réglages', icone: 'reglages' },
];

/** Score simple : début de mot > contient > sous-texte. */
export function score(q: string, titre: string, sous = ''): number {
  const nq = norm(q).trim();
  if (!nq) return 1;
  const t = norm(titre);
  const s = norm(sous);
  const mots = nq.split(/\s+/);
  let total = 0;
  for (const m of mots) {
    if (t.startsWith(m)) total += 6;
    else if (new RegExp(`\\b${m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(t)) total += 4;
    else if (t.includes(m)) total += 2;
    else if (s.includes(m)) total += 1;
    else return 0;
  }
  return total;
}

export function rechercher(q: string, ix: Index, limite = 30): Resultat[] {
  const esp = (id: string | null) => ix.espaces.find((e) => e.id === id)?.nom ?? '';
  const projet = (id: string | null) => ix.projets.find((p) => p.id === id)?.nom ?? '';
  const out: Resultat[] = [];
  const push = (r: Omit<Resultat, 'score'>) => {
    const s = score(q, r.titre, r.sous);
    if (s > 0) out.push({ ...r, sous: r.sous.length > 90 ? `${r.sous.slice(0, 88)}…` : r.sous, score: s });
  };
  for (const v of VUES) push({ genre: 'vue', id: v.id, titre: v.titre, sous: 'Capsule', icone: v.icone });
  if (!q.trim()) return out;
  for (const a of ix.apps) push({ genre: 'app', id: a.id, titre: a.nom, sous: a.type === 'connectee' ? 'App connectée' : 'App', icone: a.icone });
  for (const p of ix.projets)
    push({ genre: 'projet', id: p.id, titre: p.nom, sous: [esp(p.espace_id), p.etapes[p.etape_courante]].filter(Boolean).join(' · '), icone: 'constellation' });
  for (const t of ix.taches ?? []) push({ genre: 'tache', id: t.id, titre: t.titre, sous: [projet(t.projet_id) || 'Sans projet', t.fait ? 'faite' : '', t.description ?? '', ...(t.cases ?? []).map((c) => c.texte)].filter(Boolean).join(' · '), icone: 'taches' });
  for (const j of ix.journal ?? [])
    push({ genre: 'journal', id: j.id, titre: j.texte, sous: [j.type === 'appris' ? 'Appris' : 'Décision', projet(j.projet_id), j.raison ?? ''].filter(Boolean).join(' · '), icone: 'echeance' });
  for (const n of ix.notes ?? []) push({ genre: 'note', id: n.id, titre: n.titre, sous: [projet(n.projet_id), n.contenu.replace(/[#*_`>[\]()-]+/g, ' ').replace(/\s+/g, ' ').trim()].filter(Boolean).join(' · '), icone: 'notes' });
  for (const f of ix.fichiers ?? []) push({ genre: 'fichier', id: f.id, titre: f.nom, sous: projet(f.projet_id), icone: 'document' });
  for (const p of ix.personnes) push({ genre: 'personne', id: p.id, titre: p.nom, sous: p.role, icone: 'personne' });
  for (const d of ix.documents)
    push({
      genre: 'document',
      id: d.id,
      titre: d.titre,
      sous: [d.type, d.montant ? fmtEuros(d.montant) : '', projet(d.projet_id)].filter(Boolean).join(' · '),
      icone: d.type === 'facture' || d.type === 'devis' ? 'facture' : 'document',
    });
  for (const e of ix.echeances)
    push({ genre: 'echeance', id: e.id, titre: e.titre, sous: `${fmtJourCourt(e.debut)}${projet(e.projet_id) ? ` · ${projet(e.projet_id)}` : ''}`, icone: 'echeance' });
  for (const o of ix.objectifs) push({ genre: 'objectif', id: o.id, titre: o.nom, sous: esp(o.espace_id) || 'Objectif', icone: 'objectifs' });
  for (const l of ix.liens) push({ genre: 'lien', id: l.id, titre: l.titre, sous: `${l.app_source}${projet(l.projet_id) ? ` · ${projet(l.projet_id)}` : ''}`, icone: 'lien' });
  return out.sort((a, b) => b.score - a.score).slice(0, limite);
}
