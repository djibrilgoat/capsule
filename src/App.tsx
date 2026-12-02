import { jouer } from './lib/sons';
import { useCallback, useEffect, useState } from 'react';
import { listProfils, signOut } from './core/auth';
import type { ProfilId, User } from './core/models';
import { closeAllAppViews } from './platform/appviews';
import { chercherMiseAJour } from './platform/updates';
import { notifier } from './platform/fenetre';
import { isTauri } from './platform';
import { dayKey } from './lib/dates';
import { Login, Signup } from './screens/Auth';
import { Home } from './screens/Home';
import { Onboarding } from './screens/Onboarding';
import { Shell } from './screens/Shell';
import { NoyauProvider, useNoyau } from './state/noyau';
import { SessionCtx } from './state/session';
import { UiProvider, useUi } from './state/ui';
import { CommandPalette } from './ui/CommandPalette';
import { Toasts } from './ui/kit';

type Phase = { k: 'login' } | { k: 'signup' } | { k: 'onboarding'; user: User; profils: ProfilId[] } | { k: 'pret'; user: User };

export function App() {
  const [phase, setPhase] = useState<Phase>(() => (listProfils().length ? { k: 'login' } : { k: 'signup' }));

  useEffect(() => {
    // L'écran de connexion est toujours sombre.
    if (phase.k !== 'pret') document.documentElement.dataset.theme = 'nuit';
  }, [phase.k]);

  const verrouiller = useCallback(() => {
    void closeAllAppViews();
    jouer('fermer');
    void signOut().then(() => setPhase(listProfils().length ? { k: 'login' } : { k: 'signup' }));
  }, []);

  if (phase.k === 'login') return <Login onDone={(user) => setPhase({ k: 'pret', user })} toSignup={() => setPhase({ k: 'signup' })} />;
  if (phase.k === 'signup')
    return (
      <Signup
        onDone={(user, profils) => setPhase({ k: 'onboarding', user, profils })}
        toLogin={listProfils().length ? () => setPhase({ k: 'login' }) : null}
        onCapture={(user) => setPhase({ k: 'pret', user })}
      />
    );
  if (phase.k === 'onboarding') return <Onboarding user={phase.user} profils={phase.profils} onDone={() => setPhase({ k: 'pret', user: phase.user })} />;

  return (
    <SessionCtx.Provider value={{ signOut: verrouiller }}>
      <NoyauProvider user={phase.user}>
        <UiProvider>
          <Capsule />
        </UiProvider>
      </NoyauProvider>
    </SessionCtx.Provider>
  );
}

function Capsule() {
  const { screen, accueil, aller, setPalette, palette, theme, setTheme, toast, basculerPleinEcran } = useUi();
  const { briefings, alertes } = useNoyau();

  // Notifications du système : briefing du matin (une fois par jour) et alertes graves nouvelles.
  useEffect(() => {
    if (!isTauri) return;
    try {
      const jour = dayKey(new Date());
      const b = briefings.find((x) => x.type === 'jour' && x.date === jour);
      if (b && localStorage.getItem('capsule.notif.briefing') !== jour) {
        localStorage.setItem('capsule.notif.briefing', jour);
        void notifier('Ton briefing du jour', b.resume);
      }
      const deja = new Set<string>(JSON.parse(localStorage.getItem('capsule.notif.alertes') ?? '[]'));
      const nouvelles = alertes.filter((a) => a.gravite >= 3 && !deja.has(a.id));
      if (nouvelles.length) {
        localStorage.setItem('capsule.notif.alertes', JSON.stringify([...deja, ...nouvelles.map((a) => a.id)].slice(-200)));
        void notifier('À surveiller', nouvelles.length > 1 ? `${nouvelles[0].titre} Et ${nouvelles.length - 1} autre${nouvelles.length > 2 ? 's' : ''}.` : nouvelles[0].titre);
      }
    } catch {
      // stockage indisponible : pas de notification, rien de cassé
    }
  }, [briefings, alertes]);

  // Mise à jour : vérifiée une fois à l'ouverture, installée seulement si tu le demandes.
  useEffect(() => {
    let vivant = true;
    const t = setTimeout(() => {
      void chercherMiseAJour()
        .then((maj) => {
          if (!vivant || !maj) return;
          toast({
            message: `Capsule ${maj.version} est prête.`,
            duree: 60,
            action: {
              label: 'Installer',
              run: () => {
                toast({ message: 'Téléchargement de la mise à jour… Capsule redémarre ensuite.', duree: 120 });
                void maj.installer().catch((e) => toast({ message: `Mise à jour impossible : ${(e as Error).message ?? e}` }));
              },
            },
          });
        })
        .catch(() => undefined);
    }, 4000);
    return () => {
      vivant = false;
      clearTimeout(t);
    };
  }, [toast]);

  // Raccourcis clavier : accueil, Orbite, recherche…
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (e.key === 'F11') {
        e.preventDefault();
        basculerPleinEcran();
        return;
      }
      if (!mod || e.altKey) return;
      const k = e.key.toLowerCase();
      const actions: Record<string, () => void> = {
        k: () => setPalette(!palette),
        '1': accueil,
        '2': () => aller('orbite'),
        '3': () => aller('constellation'),
        '4': () => aller('objectifs'),
        '5': () => aller('controle'),
        j: () => setTheme(theme === 'nuit' ? 'jour' : 'nuit'),
      };
      if (actions[k]) {
        e.preventDefault();
        actions[k]();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [accueil, aller, setPalette, palette, theme, setTheme, basculerPleinEcran]);

  return (
    <>
      <a href="#contenu" className="sr-only">
        Aller au contenu
      </a>
      {screen === 'home' ? <Home /> : <Shell />}
      <CommandPalette />
      <Toasts />
    </>
  );
}
