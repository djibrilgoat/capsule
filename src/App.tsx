import { useCallback, useEffect, useState } from 'react';
import { listProfils, signOut } from './core/auth';
import type { ProfilId, User } from './core/models';
import { closeAllAppViews } from './platform/appviews';
import { Login, Signup } from './screens/Auth';
import { Home } from './screens/Home';
import { Onboarding } from './screens/Onboarding';
import { Shell } from './screens/Shell';
import { NoyauProvider } from './state/noyau';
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
    void signOut().then(() => setPhase(listProfils().length ? { k: 'login' } : { k: 'signup' }));
  }, []);

  if (phase.k === 'login') return <Login onDone={(user) => setPhase({ k: 'pret', user })} toSignup={() => setPhase({ k: 'signup' })} />;
  if (phase.k === 'signup')
    return (
      <Signup
        onDone={(user, profils) => setPhase({ k: 'onboarding', user, profils })}
        toLogin={listProfils().length ? () => setPhase({ k: 'login' }) : null}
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
  const { screen, accueil, aller, setPalette, palette, theme, setTheme } = useUi();

  // Raccourcis clavier : accueil, Orbite, recherche…
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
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
  }, [accueil, aller, setPalette, palette, theme, setTheme]);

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
