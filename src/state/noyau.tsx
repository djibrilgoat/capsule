import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { calculerAlertes, type Alerte } from '../core/alertes';
import { chargerBudget, lireReglages, REGLAGES_DEFAUT, type ReglagesBudget } from '../core/budget';
import { alertesPrelevements, jourDe, type DonneesBudget } from '../core/budget/calcul';
import { fmtEuros } from '../lib/format';
import { setCurrentUser } from '../core/auth';
import { alerteSauvegarde, lireSauvegarde, SAUVEGARDE_DEFAUT, sauvegardeDuJour, type ReglageSauvegarde } from '../core/sauvegarde';
import { INTERVALLE_SYNCHRO, synchroniserTout } from '../core/connecteurs';
import { briefingsDuJour } from '../core/controle';
import { INTERVALLE_PARTAGE, synchroniserPartages } from '../core/partage';
import type { DonneesNoyau } from '../core/controle/resume';
import type {
  Activite,
  App,
  Briefing,
  Document,
  Echeance,
  Espace,
  Lien,
  MinuteurSession,
  Objectif,
  Partage,
  Tache,
  Note,
  EntreeJournal,
  Fichier,
  LigneBudget,
  ObjectifProjet,
  Personne,
  Projet,
  ProjetPersonne,
  User,
} from '../core/models';
import type { Contexte } from '../core/objectifs';
import { get, list } from '../core/repo';
import { dayKey, startOfWeek } from '../lib/dates';
import { lireEnvoyes, noterEnvoyes, rappelsAEnvoyer } from '../core/rappels';
import { lireRituel } from '../core/rituel';
import { notifier } from '../platform/fenetre';

export interface Donnees {
  user: User;
  espaces: Espace[];
  projets: Projet[];
  personnes: Personne[];
  projetPersonnes: ProjetPersonne[];
  apps: App[];
  liens: Lien[];
  echeances: Echeance[];
  documents: Document[];
  activites: Activite[];
  objectifs: Objectif[];
  objectifProjets: ObjectifProjet[];
  sessions: MinuteurSession[];
  briefings: Briefing[];
  partages: Partage[];
  budget: DonneesBudget;
  taches: Tache[];
  notes: Note[];
  journal: EntreeJournal[];
  fichiers: Fichier[];
  budgetLignes: LigneBudget[];
  budgetReglages: ReglagesBudget;
  sauvegarde: ReglageSauvegarde;
}

interface NoyauValue extends Donnees {
  recharger: () => Promise<void>;
  contexte: Contexte;
  noyau: DonneesNoyau;
  alertes: Alerte[];
  synchro: { enCours: boolean; lancer: (force?: boolean) => Promise<void> };
}

const Ctx = createContext<NoyauValue | null>(null);

async function charger(userId: string): Promise<Donnees> {
  const [user, espaces, projets, personnes, projetPersonnes, apps, liens, echeances, documents, activites, objectifs, objectifProjets, sessions, briefings, partages, budget, budgetReglages, taches, sauvegarde, notes, journal, fichiers, budgetLignes] =
    await Promise.all([
      get('users', userId),
      list('espaces', '', [], 'ordre ASC, created_at ASC'),
      list('projets'),
      list('personnes', '', [], 'nom ASC'),
      list('projet_personnes'),
      list('apps', '', [], 'ordre ASC, created_at ASC'),
      list('liens'),
      list('echeances', '', [], 'debut ASC'),
      list('documents', '', [], 'date DESC'),
      list('activites', '', [], 'date DESC'),
      list('objectifs'),
      list('objectif_projets'),
      list('minuteur_sessions', '', [], 'debut DESC'),
      list('briefings', '', [], 'date DESC'),
      list('partages'),
      chargerBudget(),
      lireReglages().catch(() => REGLAGES_DEFAUT),
      list('taches', '', [], 'fait ASC, position ASC, ordre ASC, created_at ASC'),
      lireSauvegarde().catch(() => SAUVEGARDE_DEFAUT),
      list('notes', '', [], 'ordre ASC, created_at ASC'),
      list('journal', '', [], 'date DESC'),
      list('fichiers', '', [], 'created_at DESC'),
      list('budget_lignes', '', [], 'date ASC, created_at ASC'),
    ]);
  if (!user) throw new Error('Profil introuvable.');
  return { user, espaces, projets, personnes, projetPersonnes, apps, liens, echeances, documents, activites, objectifs, objectifProjets, sessions, briefings, partages, budget, budgetReglages, taches, sauvegarde, notes, journal, fichiers, budgetLignes };
}

export function NoyauProvider({ user, children }: { user: User; children: ReactNode }) {
  const [d, setD] = useState<Donnees | null>(null);
  const [enCours, setEnCours] = useState(false);
  const montee = useRef(true);

  const recharger = useCallback(async () => {
    const next = await charger(user.id);
    setCurrentUser(next.user);
    if (montee.current) setD(next);
  }, [user.id]);

  const lancer = useCallback(
    async (force = false) => {
      setEnCours(true);
      try {
        const r = await synchroniserTout(force);
        if (r.length) await recharger();
      } finally {
        if (montee.current) setEnCours(false);
      }
    },
    [recharger],
  );

  useEffect(() => {
    montee.current = true;
    void recharger();
    return () => {
      montee.current = false;
    };
  }, [recharger]);

  // Synchronisation à l'ouverture puis toutes les 15 minutes, jamais en continu.
  useEffect(() => {
    const first = setTimeout(() => void lancer(), 2500);
    const t = setInterval(() => void lancer(), INTERVALLE_SYNCHRO);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [lancer]);

  // Constellations partagées : toutes les 30 secondes, seulement s'il y en a.
  const aDesPartages = (d?.partages.length ?? 0) > 0;
  useEffect(() => {
    if (!aDesPartages) return;
    const tour = () =>
      void synchroniserPartages()
        .then((r) => (r.changements || r.arretes.length ? recharger() : undefined))
        .catch(() => undefined);
    const first = setTimeout(tour, 1500);
    const t = setInterval(tour, INTERVALLE_PARTAGE);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [aDesPartages, recharger]);

  const contexte = useMemo<Contexte | null>(
    () => (d ? { documents: d.documents, projets: d.projets, sessions: d.sessions, objectifProjets: d.objectifProjets } : null),
    [d],
  );
  const noyau = useMemo<DonneesNoyau | null>(
    () =>
      d && contexte
        ? { echeances: d.echeances, projets: d.projets, documents: d.documents, activites: d.activites, objectifs: d.objectifs, espaces: d.espaces, apps: d.apps, contexte }
        : null,
    [d, contexte],
  );

  // Sauvegarde automatique : une fois par jour, peu après l'ouverture.
  useEffect(() => {
    const t = setTimeout(() => void sauvegardeDuJour().then((faite) => (faite ? recharger() : undefined)), 6000);
    return () => clearTimeout(t);
  }, [recharger]);

  // Briefings : chaque matin à la première ouverture, et le lundi pour la semaine.
  const enGeneration = useRef(false);
  useEffect(() => {
    if (!noyau || !d || enGeneration.current) return;
    const now = new Date();
    const jourOk = d.briefings.some((b) => b.type === 'jour' && b.date === dayKey(now));
    const semaineOk = d.briefings.some((b) => b.type === 'semaine' && b.date === dayKey(startOfWeek(now)));
    if (jourOk && semaineOk) return;
    enGeneration.current = true;
    void briefingsDuJour(noyau)
      .then((cree) => (cree ? recharger() : undefined))
      .finally(() => {
        enGeneration.current = false;
      });
  }, [noyau, d, recharger]);

  // Rappels : notifications locales, vérifiées toutes les cinq minutes.
  const dRef = useRef(d);
  dRef.current = d;
  useEffect(() => {
    const tour = async () => {
      const x = dRef.current;
      if (!x || !(await lireRituel()).rappels) return;
      const envoyes = lireEnvoyes();
      for (const rp of rappelsAEnvoyer(x, new Set(envoyes.keys())).slice(0, 3)) {
        envoyes.set(rp.cle, Date.now());
        await notifier(rp.titre, rp.corps).catch(() => undefined);
      }
      noterEnvoyes(envoyes);
    };
    const first = setTimeout(() => void tour(), 8000);
    const t = setInterval(() => void tour(), 5 * 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, []);

  const alertes = useMemo(
    () =>
      d && contexte
        ? [...alertesBudget(d.budget), ...[alerteSauvegarde(d.sauvegarde, d.user.created_at)].filter((a): a is Alerte => !!a), ...calculerAlertes({ echeances: d.echeances, projets: d.projets, documents: d.documents, activites: d.activites, objectifs: d.objectifs, espaces: d.espaces, contexte, taches: d.taches, journal: d.journal, projetPersonnes: d.projetPersonnes })]
        : [],
    [d, contexte],
  );

  if (!d || !contexte || !noyau) return <Chargement />;

  return (
    <Ctx.Provider value={{ ...d, recharger, contexte, noyau, alertes, synchro: { enCours, lancer } }}>{children}</Ctx.Provider>
  );
}

/** Un prélèvement qui ferait dépasser le découvert autorisé : 8 € de frais évitables. */
function alertesBudget(b: DonneesBudget): Alerte[] {
  if (!b.comptes.length) return [];
  const jour = jourDe(new Date());
  return alertesPrelevements(b, jour).map((a) => ({
    id: `budget-${a.recurrence.id}-${a.date}`,
    type: 'budget' as const,
    gravite: 3 as const,
    titre: `${a.recurrence.nom} prélève ${fmtEuros(-a.recurrence.centimes / 100)} ${a.date === jour ? "aujourd'hui" : `le ${new Date(`${a.date}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`} : il manque ${fmtEuros(a.manque / 100)} sur ${a.compte.nom}.`,
    detail: a.depuis
      ? `Vire ${fmtEuros(Math.ceil(a.manque / 100))} depuis ${a.depuis.nom} avant, pour éviter les frais d'incident.`
      : 'Le prélèvement risque d’être rejeté ou facturé : un petit virement avant suffit à l’éviter.',
    date: a.date,
    projetId: null,
    espaceIds: [],
    refs: [],
  }));
}

function Chargement() {
  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }} aria-busy="true">
      <div className="spin" role="status" aria-label="Ouverture de ta capsule" />
    </div>
  );
}

export function useNoyau(): NoyauValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useNoyau hors de NoyauProvider');
  return v;
}
