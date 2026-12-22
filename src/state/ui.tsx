import { jouer, type Son } from '../lib/sons';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Theme } from '../core/models';
import { insert, update } from '../core/repo';
import { nowIso } from '../lib/uuid';
import { ambianceActive, arreterAmbiance, demarrerAmbiance, volumeAmbiance } from '../lib/ambiance';
import { isTauri } from '../platform';
import { reglerPleinEcran } from '../platform/fenetre';
import { useNoyau } from './noyau';

export type Vue = 'orbite' | 'constellation' | 'objectifs' | 'controle' | 'catalogue' | 'reglages' | 'minuteur' | 'budget' | 'grilles' | 'hublots' | 'calendrier' | 'app';

export interface Toast {
  id: number;
  message: string;
  action?: { label: string; run: () => void };
  /** Compte à rebours affiché (secondes), pour l'annulation. */
  duree?: number;
  onExpire?: () => void;
  /** Son joué à l'apparition (pop par défaut, null = silence). */
  son?: Son | null;
}

interface Minuteur {
  /** Démarrage en ms (null = à l'arrêt). */
  depuis: number | null;
  objectifId: string | null;
  /** Durée de la séance en minutes (Pomodoro) ou null pour un chrono libre. */
  cible: number | null;
}

interface UiValue {
  screen: 'home' | 'app';
  vue: Vue;
  appId: string | null;
  appUrl: string | null;
  projetId: string | null;
  espace: string;
  theme: Theme;
  question: string | null;
  setEspace: (e: string) => void;
  setTheme: (t: Theme) => void;
  aller: (v: Vue, opts?: { projetId?: string | null; question?: string | null }) => void;
  accueil: () => void;
  ouvrirApp: (appId: string, url?: string | null) => void;
  /** Le Menu, au centre du dock : apps, recherche, outils, actions. */
  palette: boolean;
  setPalette: (o: boolean) => void;
  /** Ouvre le Menu, avec une question pour Contrôle si besoin. */
  ouvrirMenu: (question?: string) => void;
  menuQuestion: string | null;
  /** Contrôle, l'assistant : un panneau de conversation, ouvert depuis n'importe quel écran. */
  controle: { ouvert: boolean; question: string | null; n: number };
  ouvrirControle: (question?: string) => void;
  fermerControle: () => void;
  /** Saisie rapide : une tâche, une décision, un appris ou une idée, sans ouvrir le projet. */
  saisie: boolean;
  setSaisie: (o: boolean) => void;
  /** Visite guidée : null = fermée, sinon le parcours affiché. */
  visite: 'ancien' | 'nouveau' | null;
  lancerVisite: (qui?: 'ancien' | 'nouveau') => void;
  fermerVisite: () => void;
  toasts: Toast[];
  toast: (t: Omit<Toast, 'id'>) => number;
  fermerToast: (id: number, expire?: boolean) => void;
  overlays: number;
  overlay: (delta: 1 | -1) => void;
  minuteur: Minuteur;
  demarrerMinuteur: (objectifId: string | null, cible: number | null) => void;
  arreterMinuteur: () => Promise<number>;
  ambiance: boolean;
  basculerAmbiance: () => void;
  pleinEcran: boolean;
  basculerPleinEcran: () => void;
  volume: number;
  setVolume: (v: number) => void;
}

const lireVolume = () => {
  try {
    const v = Number(localStorage.getItem('capsule.ambiance.volume'));
    return Number.isFinite(v) && v > 0 && v <= 1 ? v : 0.35;
  } catch {
    return 0.35;
  }
};

const Ctx = createContext<UiValue | null>(null);

export function UiProvider({ children }: { children: ReactNode }) {
  const { user, recharger } = useNoyau();
  // Capsule s'ouvre sur Aujourd'hui ; la grille de toutes les apps reste dans le Menu.
  const [screen, setScreen] = useState<'home' | 'app'>('app');
  const [vue, setVue] = useState<Vue>('orbite');
  const [appId, setAppId] = useState<string | null>(null);
  const [appUrl, setAppUrl] = useState<string | null>(null);
  const [projetId, setProjetId] = useState<string | null>(null);
  const [question, setQuestion] = useState<string | null>(null);
  const [espace, setEspace] = useState('tout');
  const [theme, setThemeState] = useState<Theme>(user.theme ?? 'nuit');
  const [palette, setPaletteState] = useState(false);
  const [menuQuestion, setMenuQuestion] = useState<string | null>(null);
  const [controle, setControle] = useState<{ ouvert: boolean; question: string | null; n: number }>({ ouvert: false, question: null, n: 0 });
  const ouvrirControle = useCallback((q?: string) => {
    setPaletteState(false);
    setControle((c) => ({ ouvert: true, question: q?.trim() || null, n: c.n + 1 }));
  }, []);
  const fermerControle = useCallback(() => setControle((c) => ({ ...c, ouvert: false, question: null })), []);
  const [visite, setVisite] = useState<'ancien' | 'nouveau' | null>(null);
  const [saisie, setSaisie] = useState(false);
  const setPalette = useCallback((o: boolean) => {
    setPaletteState(o);
    if (!o) setMenuQuestion(null);
  }, []);
  const ouvrirMenu = useCallback((q?: string) => {
    setMenuQuestion(q ?? null);
    setPaletteState(true);
  }, []);
  const lancerVisite = useCallback((qui: 'ancien' | 'nouveau' = 'ancien') => {
    setPaletteState(false);
    setVisite(qui);
  }, []);
  const fermerVisite = useCallback(() => setVisite(null), []);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [overlays, setOverlays] = useState(0);
  const [minuteur, setMinuteur] = useState<Minuteur>(() => {
    try {
      return JSON.parse(sessionStorage.getItem('capsule.minuteur') ?? '') as Minuteur;
    } catch {
      return { depuis: null, objectifId: null, cible: 25 };
    }
  });
  const idRef = useRef(1);
  const [ambiance, setAmbiance] = useState(false);
  const [volume, setVolumeState] = useState(lireVolume);

  const basculerAmbiance = useCallback(() => {
    if (ambianceActive()) {
      arreterAmbiance();
      setAmbiance(false);
    } else {
      void demarrerAmbiance(volume);
      setAmbiance(true);
    }
  }, [volume]);

  const setVolume = useCallback((v: number) => {
    setVolumeState(v);
    volumeAmbiance(v);
    try {
      localStorage.setItem('capsule.ambiance.volume', String(v));
    } catch {
      // préférence non enregistrée, sans conséquence
    }
  }, []);

  // Plein écran : la fenêtre occupe tout l'écran, le dock devient une capsule flottante.
  const [pleinEcran, setPleinEcran] = useState(false);
  const basculerPleinEcran = useCallback(() => {
    setPleinEcran((p) => {
      void reglerPleinEcran(!p);
      return !p;
    });
  }, []);
  useEffect(() => {
    // Sortie par le système (Échap du navigateur) : on suit.
    const sync = () => {
      if (!document.fullscreenElement && !isTauri) setPleinEcran(false);
    };
    document.addEventListener('fullscreenchange', sync);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      void reglerPleinEcran(false);
    };
  }, []);

  // La musique s'arrête quand Capsule se verrouille.
  useEffect(() => () => arreterAmbiance(), []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    for (const el of document.querySelectorAll('#contenu, .home')) el.scrollTop = 0;
  }, [screen, vue, projetId, appId]);

  useEffect(() => {
    sessionStorage.setItem('capsule.minuteur', JSON.stringify(minuteur));
  }, [minuteur]);

  const setTheme = useCallback(
    (t: Theme) => {
      setThemeState(t);
      void update('users', user.id, { theme: t });
    },
    [user.id],
  );

  const aller = useCallback((v: Vue, opts?: { projetId?: string | null; question?: string | null }) => {
    // Contrôle n'a pas de page : c'est un panneau de conversation, par-dessus l'écran en cours.
    if (v === 'controle') {
      setPaletteState(false);
      setControle((c) => ({ ouvert: true, question: opts?.question?.trim() || null, n: c.n + 1 }));
      return;
    }
    setScreen('app');
    setVue(v);
    if (opts?.projetId !== undefined) setProjetId(opts.projetId);
    if (opts?.question !== undefined) setQuestion(opts.question);
  }, []);

  const ouvrirApp = useCallback((id: string, url?: string | null) => {
    setScreen('app');
    setVue('app');
    setAppId(id);
    setAppUrl(url ?? null);
  }, []);

  const accueil = useCallback(() => setScreen('home'), []);

  const toastsRef = useRef<Toast[]>([]);
  toastsRef.current = toasts;
  const fermerToast = useCallback((id: number, expire = false) => {
    const t = toastsRef.current.find((x) => x.id === id);
    if (!t) return;
    toastsRef.current = toastsRef.current.filter((x) => x.id !== id);
    setToasts((ts) => ts.filter((x) => x.id !== id));
    if (expire) t.onExpire?.();
  }, []);

  const toast = useCallback(
    (t: Omit<Toast, 'id'>) => {
      const id = idRef.current++;
      setToasts((ts) => [...ts, { ...t, id }]);
      if (t.son !== null) jouer(t.son ?? 'pop');
      const ms = (t.duree ?? 4) * 1000;
      setTimeout(() => fermerToast(id, true), ms);
      return id;
    },
    [fermerToast],
  );

  const overlay = useCallback((delta: 1 | -1) => setOverlays((n) => Math.max(0, n + delta)), []);

  const demarrerMinuteur = useCallback((objectifId: string | null, cible: number | null) => {
    setMinuteur({ depuis: Date.now(), objectifId, cible });
  }, []);

  const arreterMinuteur = useCallback(async () => {
    const m = minuteur;
    setMinuteur({ ...m, depuis: null });
    if (!m.depuis) return 0;
    const minutes = Math.round(((Date.now() - m.depuis) / 60_000) * 10) / 10;
    if (minutes >= 1) {
      await insert('minuteur_sessions', {
        objectif_id: m.objectifId,
        debut: new Date(m.depuis).toISOString(),
        fin: nowIso(),
        minutes,
        projet_id: null,
      });
      await recharger();
    }
    return minutes;
  }, [minuteur, recharger]);

  return (
    <Ctx.Provider
      value={{
        screen,
        vue,
        appId,
        appUrl,
        projetId,
        espace,
        theme,
        question,
        setEspace,
        setTheme,
        aller,
        accueil,
        ouvrirApp,
        palette,
        setPalette,
        ouvrirMenu,
        menuQuestion,
        controle,
        ouvrirControle,
        fermerControle,
        saisie,
        setSaisie,
        visite,
        lancerVisite,
        fermerVisite,
        toasts,
        toast,
        fermerToast,
        overlays,
        overlay,
        minuteur,
        demarrerMinuteur,
        arreterMinuteur,
        ambiance,
        basculerAmbiance,
        pleinEcran,
        basculerPleinEcran,
        volume,
        setVolume,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

/** Ouvre Réglages directement sur une section (« donnees », « outils »…). */
/** Ouvre un projet sur un onglet précis (tâches, notes, journal, fichiers, budget). */
export function demanderOngletProjet(onglet: string) {
  sessionStorage.setItem('capsule.projet.onglet', onglet);
}

export function ouvrirSectionReglages(section: string) {
  sessionStorage.setItem('capsule.reglages.section', section);
}

export function useUi(): UiValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useUi hors de UiProvider');
  return v;
}

/** Les fenêtres d'apps natives passent au-dessus du HTML : on les masque quand une couche s'ouvre. */
export function useOverlay(open: boolean) {
  const { overlay } = useUi();
  useEffect(() => {
    if (!open) return;
    overlay(1);
    return () => overlay(-1);
  }, [open, overlay]);
}

/** Filtre d'Espace : « Tout » affiche toutes les vies ensemble. */
export function useFiltreEspace() {
  const { espace } = useUi();
  const { projets } = useNoyau();
  return useCallback(
    (x: { espace_id?: string | null; projet_id?: string | null }) => {
      if (espace === 'tout') return true;
      if (x.espace_id) return x.espace_id === espace;
      if (x.projet_id) return projets.find((p) => p.id === x.projet_id)?.espace_id === espace;
      return false;
    },
    [espace, projets],
  );
}
