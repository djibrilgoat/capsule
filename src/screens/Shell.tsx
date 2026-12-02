import { Grilles } from './Grilles';
import { Budget } from './Budget';
import { vueInterne } from '../core/catalogue';
import { useEffect, useState } from 'react';
import { Icon } from '../brand/icons';
import { Symbole } from '../brand/Logo';
import { initiales } from '../lib/format';
import { MOD } from '../platform';
import { useNoyau } from '../state/noyau';
import { useSession } from '../state/session';
import { useUi } from '../state/ui';
import { AppGlyph, Menu, MenuItem } from '../ui/kit';
import { CapsuleDock, CapsulesDroite, useDockApps } from './Capsules';
import { AppView } from './AppView';
import { Hublots } from './Hublots';
import { Catalogue } from './Catalogue';
import { Constellation } from './Constellation';
import { Controle } from './Controle';
import { VUES_CAPSULE } from './Home';
import { Minuteur } from './Minuteur';
import { Objectifs } from './Objectifs';
import { Orbite } from './Orbite';
import { Reglages } from './Reglages';

/** Ouvrir une app fait apparaître le dock ; le logo gélule ramène à l'accueil.
 *  Plus de barre du haut : les options tiennent dans une capsule flottante.
 *  En plein écran, le dock devient lui aussi une capsule, en haut à gauche. */
export function Shell() {
  const { vue, projetId, pleinEcran } = useUi();
  const app = vue === 'app' || vue === 'hublots';
  return (
    <div className={`shell${pleinEcran ? ' plein-ecran' : ''}`}>
      {!pleinEcran && <Dock />}
      <div className="main">
        {!app && (
          <>
            <div className="zone-drag" data-tauri-drag-region />
            {pleinEcran && (
              <div className="flottant-gauche">
                <CapsuleDock />
              </div>
            )}
            <div className="flottant-droite">
              <CapsulesDroite minuteur={<MinuteurChip />} />
            </div>
          </>
        )}
        <main className={`main-body${app ? ' app' : ''}`} id="contenu">
          <div key={app ? vue : `${vue}-${projetId ?? ''}`} className={app ? 'vue-app' : 'vue-entree'}>
            {vue === 'orbite' && <Orbite />}
            {vue === 'constellation' && <Constellation />}
            {vue === 'objectifs' && <Objectifs />}
            {vue === 'controle' && <Controle />}
            {vue === 'catalogue' && <Catalogue />}
            {vue === 'reglages' && <Reglages />}
            {vue === 'minuteur' && <Minuteur />}
            {vue === 'budget' && <Budget />}
            {vue === 'grilles' && <Grilles />}
            {vue === 'app' && <AppView />}
            {vue === 'hublots' && <Hublots />}
          </div>
        </main>
      </div>
    </div>
  );
}

function Dock() {
  const { vue, appId, aller, accueil, ouvrirApp } = useUi();
  const { signOut } = useSession();
  const dockApps = useDockApps();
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
          const actif = (vue === 'app' && appId === a.id) || (vue !== 'app' && vue === vueInterne(a.url));
          return (
            <button
              key={a.id}
              className="dock-btn"
              aria-label={`${a.nom}${a.synchro_etat === 'erreur' ? ', connecteur en panne' : ''}`}
              title={a.nom}
              aria-current={actif ? 'page' : undefined}
              onClick={() => { const v = vueInterne(a.url); if (v) aller(v); else ouvrirApp(a.id); }}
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

