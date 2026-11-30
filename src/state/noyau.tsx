import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { calculerAlertes, type Alerte } from '../core/alertes';
import { setCurrentUser } from '../core/auth';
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
  ObjectifProjet,
  Personne,
  Projet,
  ProjetPersonne,
  User,
} from '../core/models';
import type { Contexte } from '../core/objectifs';
import { get, list } from '../core/repo';
import { dayKey, startOfWeek } from '../lib/dates';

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
  const [user, espaces, projets, personnes, projetPersonnes, apps, liens, echeances, documents, activites, objectifs, objectifProjets, sessions, briefings, partages] =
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
    ]);
  if (!user) throw new Error('Profil introuvable.');
  return { user, espaces, projets, personnes, projetPersonnes, apps, liens, echeances, documents, activites, objectifs, objectifProjets, sessions, briefings, partages };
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

  const alertes = useMemo(
    () =>
      d && contexte
        ? calculerAlertes({ echeances: d.echeances, projets: d.projets, documents: d.documents, activites: d.activites, objectifs: d.objectifs, espaces: d.espaces, contexte })
        : [],
    [d, contexte],
  );

  if (!d || !contexte || !noyau) return <Chargement />;

  return (
    <Ctx.Provider value={{ ...d, recharger, contexte, noyau, alertes, synchro: { enCours, lancer } }}>{children}</Ctx.Provider>
  );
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
