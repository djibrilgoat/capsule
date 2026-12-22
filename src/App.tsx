import { jouer } from './lib/sons';
import { useCallback, useEffect, useState } from 'react';
import { capsuleAOuvrir, estVerrouille, listProfils, ouvrir, profilCourant, signOut } from './core/auth';
import type { ProfilId, User } from './core/models';
import { closeAllAppViews } from './platform/appviews';
import { chercherMiseAJour } from './platform/updates';
import { notifier } from './platform/fenetre';
import { isTauri } from './platform';
import { dayKey } from './lib/dates';
import { Login, Signup } from './screens/Auth';
import { Onboarding } from './screens/Onboarding';
import { Shell } from './screens/Shell';
import { NoyauProvider, useNoyau } from './state/noyau';
import { SessionCtx } from './state/session';
import { UiProvider, useUi } from './state/ui';
import { MenuCapsule } from './ui/MenuCapsule';
import { Visite } from './ui/Visite';
import { Toasts } from './ui/kit';
import { ChoisirMotDePasse } from './ui/Verrou';
import { Controle } from './ui/Controle';

type Phase = { k: 'auto'; id: string } | { k: 'login' } | { k: 'signup' } | { k: 'onboarding'; user: User; profils: ProfilId[] } | { k: 'pret'; user: User };

export function App() {
  // Une capsule non verrouillée s'ouvre toute seule au lancement : rien à taper.
  const [phase, setPhase] = useState<Phase>(() => {
    const auto = capsuleAOuvrir();
    if (auto) return { k: 'auto', id: auto.id };
    return listProfils().length ? { k: 'login' } : { k: 'signup' };
  });
  const [demandeVerrou, setDemandeVerrou] = useState(false);

  useEffect(() => {
    if (phase.k !== 'auto') return;
    ouvrir(phase.id)
      .then((user) => setPhase({ k: 'pret', user }))
      .catch(() => setPhase({ k: 'login' }));
  }, [phase]);

  useEffect(() => {
    // L'écran de connexion est toujours sombre.
    if (phase.k !== 'pret') document.documentElement.dataset.theme = 'nuit';
  }, [phase.k]);

  const fermer = useCallback(() => {
    setDemandeVerrou(false);
    void closeAllAppViews();
    jouer('fermer');
    void signOut().then(() => setPhase(listProfils().length ? { k: 'login' } : { k: 'signup' }));
  }, []);

  // Pas encore de mot de passe : « Verrouiller » propose d'en choisir un.
  const verrouiller = useCallback(() => {
    const p = profilCourant();
    if (p && !estVerrouille(p)) setDemandeVerrou(true);
    else fermer();
  }, [fermer]);

  if (phase.k === 'auto') return <div className="auth" data-theme="nuit" aria-busy="true" />;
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
    <SessionCtx.Provider value={{ signOut: verrouiller, fermer }}>
      <NoyauProvider user={phase.user}>
        <UiProvider>
          <Capsule />
          {demandeVerrou && <ChoisirMotDePasse onClose={() => setDemandeVerrou(false)} onDone={fermer} />}
        </UiProvider>
      </NoyauProvider>
    </SessionCtx.Provider>
  );
}

function Capsule() {
  const { aller, setPalette, palette, theme, setTheme, toast, basculerPleinEcran, setSaisie, controle, ouvrirControle, fermerControle } = useUi();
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

  // Sur l'app de bureau, le raccourci global (Ctrl + Maj + Espace) ouvre la saisie rapide.
  useEffect(() => {
    if (!isTauri) return;
    let fin: (() => void) | undefined;
    let vivant = true;
    void import('@tauri-apps/api/event')
      .then(({ listen }) => listen('saisie-rapide', () => setSaisie(true)))
      .then((f) => (vivant ? (fin = f) : f()))
      .catch(() => undefined);
    return () => {
      vivant = false;
      fin?.();
    };
  }, [setSaisie]);

  // Raccourcis clavier : Aujourd'hui, Constellations, Menu, thème.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (e.key === 'F11') {
        e.preventDefault();
        basculerPleinEcran();
        return;
      }
      if (!mod || e.altKey) return;
      // Saisie rapide : Ctrl + Maj + Espace (aussi en dehors de Capsule, sur l'app de bureau).
      if (e.shiftKey && (e.code === 'Space' || e.key === ' ')) {
        e.preventDefault();
        setSaisie(true);
        return;
      }
      const k = e.key.toLowerCase();
      const actions: Record<string, () => void> = {
        k: () => setPalette(!palette),
        i: () => (controle.ouvert ? fermerControle() : ouvrirControle()),
        '1': () => aller('orbite'),
        '2': () => aller('constellation'),
        j: () => setTheme(theme === 'nuit' ? 'jour' : 'nuit'),
      };
      if (actions[k]) {
        e.preventDefault();
        actions[k]();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [aller, setPalette, palette, theme, setTheme, basculerPleinEcran, setSaisie, controle.ouvert, ouvrirControle, fermerControle]);

  return (
    <>
      <a href="#contenu" className="sr-only">
        Aller au contenu
      </a>
      <Shell />
      <MenuCapsule />
      <Controle />
      <NouveauMotDePasse />
      <Visite />
      <Toasts />
    </>
  );
}

/** Ouverte avec la clé de secours : on choisit tout de suite un nouveau mot de passe. */
function NouveauMotDePasse() {
  const [ouvert, setOuvert] = useState(() => sessionStorage.getItem('capsule.nouveauMotDePasse') === '1');
  if (!ouvert) return null;
  const fin = () => {
    sessionStorage.removeItem('capsule.nouveauMotDePasse');
    setOuvert(false);
  };
  return (
    <ChoisirMotDePasse
      titre="Choisis un nouveau mot de passe"
      kicker="Clé de secours utilisée"
      intro="Ta capsule est ouverte. Choisis un nouveau mot de passe : une nouvelle clé de secours remplacera l’ancienne."
      onClose={fin}
      onDone={fin}
    />
  );
}
