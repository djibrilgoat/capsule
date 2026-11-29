import { useEffect, useState } from 'react';
import { Icon } from '../brand/icons';
import { Symbole } from '../brand/Logo';
import { initiales } from '../lib/format';
import { MOD } from '../platform';
import { useNoyau } from '../state/noyau';
import { useSession } from '../state/session';
import { useUi } from '../state/ui';
import { AmbianceSwitch, AppGlyph, ControlesFenetre, Menu, MenuItem, ThemeSwitch } from '../ui/kit';
import { AppView } from './AppView';
import { Catalogue } from './Catalogue';
import { Constellation } from './Constellation';
import { Controle } from './Controle';
import { VUES_CAPSULE } from './Home';
import { Minuteur } from './Minuteur';
import { Objectifs } from './Objectifs';
import { Orbite } from './Orbite';
import { Reglages } from './Reglages';

/** Ouvrir une app fait apparaître la barre latérale (dock) ; le logo gélule ramène à l'accueil. */
export function Shell() {
  const { vue, projetId } = useUi();
  return (
    <div className="shell">
      <Dock />
      <div className="main">
        <TopBar />
        <main className={`main-body${vue === 'app' ? ' flush' : ''}`} id="contenu">
          <div key={vue === 'app' ? 'app' : `${vue}-${projetId ?? ''}`} className={vue === 'app' ? undefined : 'vue-entree'}>
            {vue === 'orbite' && <Orbite />}
            {vue === 'constellation' && <Constellation />}
            {vue === 'objectifs' && <Objectifs />}
            {vue === 'controle' && <Controle />}
            {vue === 'catalogue' && <Catalogue />}
            {vue === 'reglages' && <Reglages />}
            {vue === 'minuteur' && <Minuteur />}
            {vue === 'app' && <AppView />}
          </div>
        </main>
      </div>
    </div>
  );
}

function Dock() {
  const { apps } = useNoyau();
  const { vue, appId, aller, accueil, ouvrirApp, espace } = useUi();
  const { signOut } = useSession();
  const dockApps = apps.filter(
    (a) =>
      a.etat !== 'masquee' &&
      (espace === 'tout' || ((a.espaces.length === 0 || a.espaces.includes(espace)) && !a.masquee_dans.includes(espace))),
  );
  return (
    <nav className="dock" aria-label="Dock" data-tauri-drag-region>
      <button className="dock-logo" aria-label="Accueil, toutes les apps" title={`Accueil (${MOD} 1)`} onClick={accueil}>
        <Symbole size={36} ink="var(--ink)" />
      </button>
      {VUES_CAPSULE.map((v) => (
        <button key={v.vue} className="dock-btn" aria-label={v.label} title={v.nom} aria-current={vue === v.vue ? 'page' : undefined} onClick={() => aller(v.vue)}>
          <Icon name={v.icone} />
        </button>
      ))}
      <div className="dock-sep" />
      <div className="dock-apps">
        {dockApps.map((a) => {
          const actif = (vue === 'app' && appId === a.id) || (vue === 'minuteur' && a.url === 'capsule://minuteur');
          return (
            <button
              key={a.id}
              className="dock-btn"
              aria-label={`${a.nom}${a.synchro_etat === 'erreur' ? ', connecteur en panne' : ''}`}
              title={a.nom}
              aria-current={actif ? 'page' : undefined}
              onClick={() => (a.url === 'capsule://minuteur' ? aller('minuteur') : ouvrirApp(a.id))}
            >
              <AppGlyph app={a} />
              {a.synchro_etat === 'erreur' && <span className="etat" />}
            </button>
          );
        })}
      </div>
      <div className="dock-sep" />
      <button className="dock-btn add" aria-label="Ajouter une app" title="Ajouter une app" aria-current={vue === 'catalogue' ? 'page' : undefined} onClick={() => aller('catalogue')}>
        <Icon name="ajouter" />
      </button>
      <button className="dock-btn" aria-label="Réglages" title="Réglages" aria-current={vue === 'reglages' ? 'page' : undefined} onClick={() => aller('reglages')}>
        <Icon name="reglages" />
      </button>
      <button className="dock-btn" aria-label="Verrouiller Capsule" title="Verrouiller" onClick={signOut}>
        <Icon name="cadenas" />
      </button>
    </nav>
  );
}

function TopBar() {
  const { espaces } = useNoyau();
  const { espace, setEspace, setPalette } = useUi();
  return (
    <header className="main-top" data-tauri-drag-region>
      <div role="group" aria-label="Espaces" className="inline" style={{ gap: 6 }}>
        {[{ id: 'tout', nom: 'Tout' }, ...espaces].map((e) => (
          <button key={e.id} className="pill" aria-pressed={espace === e.id} onClick={() => setEspace(e.id)}>
            {e.nom}
          </button>
        ))}
      </div>
      <button className="search" style={{ flex: '1 1 240px' }} onClick={() => setPalette(true)} aria-label="Rechercher partout">
        <Icon name="recherche" size={18} />
        <span className="grow">Rechercher partout…</span>
        <span className="kbd">{MOD} K</span>
      </button>
      <MinuteurChip />
      <AmbianceSwitch />
      <ThemeSwitch />
      <MenuProfil />
      <ControlesFenetre />
    </header>
  );
}

export function MinuteurChip() {
  const { minuteur, aller } = useUi();
  const [, tick] = useState(0);
  useEffect(() => {
    if (!minuteur.depuis) return;
    const t = setInterval(() => tick((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [minuteur.depuis]);
  if (!minuteur.depuis) return null;
  const s = Math.floor((Date.now() - minuteur.depuis) / 1000);
  const aff = minuteur.cible ? Math.max(0, minuteur.cible * 60 - s) : s;
  const txt = `${String(Math.floor(aff / 60)).padStart(2, '0')}:${String(aff % 60).padStart(2, '0')}`;
  return (
    <button className="timer-chip" onClick={() => aller('minuteur')} aria-label={`Minuteur en cours, ${txt}`}>
      <Icon name="minuteur" size={18} />
      {txt}
    </button>
  );
}

export function MenuProfil() {
  const { user } = useNoyau();
  const { aller } = useUi();
  const { signOut } = useSession();
  return (
    <Menu label={`Profil de ${user.prenom}`} trigger={initiales(user.prenom)}>
      {(close) => (
        <>
          <div style={{ padding: '8px 14px 10px' }}>
            <p className="strong">{user.prenom}</p>
            <p className="small muted">{user.email}</p>
          </div>
          <div className="menu-sep" />
          <MenuItem icon="reglages" onClick={() => { close(); aller('reglages'); }}>
            Réglages
          </MenuItem>
          <MenuItem icon="cadenas" onClick={() => { close(); signOut(); }}>
            Verrouiller
          </MenuItem>
        </>
      )}
    </Menu>
  );
}

