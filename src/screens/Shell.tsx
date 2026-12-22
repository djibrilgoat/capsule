import { Calendrier } from './Calendrier';
import { Grilles } from './Grilles';
import { Budget } from './Budget';
import { useEffect, useState } from 'react';
import { Icon } from '../brand/icons';
import { Symbole } from '../brand/Logo';
import { initiales } from '../lib/format';
import { MOD } from '../platform';
import { useNoyau } from '../state/noyau';
import { useSession } from '../state/session';
import { useUi } from '../state/ui';
import { Menu, MenuItem } from '../ui/kit';
import { CapsuleDock, CapsulesDroite } from './Capsules';
import { AppView } from './AppView';
import { Hublots } from './Hublots';
import { Catalogue } from './Catalogue';
import { Constellation } from './Constellation';
import { Home, VUES_CAPSULE } from './Home';
import { Minuteur } from './Minuteur';
import { Objectifs } from './Objectifs';
import { Orbite } from './Orbite';
import { Reglages } from './Reglages';

/** Ouvrir une app fait apparaître le dock ; le logo gélule ramène à l'accueil.
 *  Plus de barre du haut : les options tiennent dans une capsule flottante.
 *  En plein écran, le dock devient lui aussi une capsule, en haut à gauche. */
export function Shell() {
  const { vue, projetId, pleinEcran, screen } = useUi();
  const menu = screen === 'home';
  const app = !menu && (vue === 'app' || vue === 'hublots');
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
          <div key={menu ? 'menu' : app ? vue : `${vue}-${projetId ?? ''}`} className={app ? 'vue-app' : 'vue-entree'}>
            {menu ? <Home /> : <>
            {vue === 'orbite' && <Orbite />}
            {vue === 'constellation' && <Constellation />}
            {vue === 'objectifs' && <Objectifs />}
            {vue === 'catalogue' && <Catalogue />}
            {vue === 'reglages' && <Reglages />}
            {vue === 'minuteur' && <Minuteur />}
            {vue === 'budget' && <Budget />}
            {vue === 'grilles' && <Grilles />}
            {vue === 'calendrier' && <Calendrier />}
            {vue === 'app' && <AppView />}
            {vue === 'hublots' && <Hublots />}
            </>}
          </div>
        </main>
      </div>
    </div>
  );
}

/**
 * Le dock : des entrées toutes de la même taille, une icône et un mot dessous, sans bordure.
 * Aujourd'hui, Menu (la grille de tout le reste) et Constellations ; Réglages et Verrouiller en bas.
 */
function Dock() {
  const { vue, aller, accueil, screen, controle, ouvrirControle, fermerControle } = useUi();
  const { signOut } = useSession();
  const [aujourdhui, constellations] = VUES_CAPSULE;
  const surMenu = screen === 'home';
  const entree = (p: { id: string; icone: string; nom: string; label: string; titre: string; actif: boolean; onClick: () => void; court?: string }) => (
    <button
      key={p.id}
      className="dock-item"
      data-visite={p.id}
      aria-label={p.label}
      title={p.titre}
      aria-current={p.actif ? 'page' : undefined}
      onClick={p.onClick}
    >
      <Icon name={p.icone} size={20} />
      <span className="dock-legende">{p.court ?? p.nom}</span>
    </button>
  );
  return (
    <nav className="dock" aria-label="Dock" data-tauri-drag-region>
      <button className="dock-logo" aria-label="Aujourd’hui" title="Aujourd’hui" onClick={() => aller('orbite')}>
        <Symbole size={30} ink="var(--ink)" />
      </button>
      <span className="dock-sep" />
      {entree({ id: 'aujourdhui', icone: aujourdhui.icone, nom: aujourdhui.nom, label: aujourdhui.label, titre: `${aujourdhui.nom} · ${aujourdhui.sens} (${MOD} 1)`, actif: !surMenu && vue === 'orbite', onClick: () => aller('orbite') })}
      {entree({ id: 'menu', icone: 'accueil', nom: 'Menu', label: 'Menu : toutes tes apps et tes outils', titre: 'Menu · toutes tes apps et tes outils', actif: surMenu, onClick: accueil })}
      {entree({ id: 'constellations', icone: constellations.icone, nom: constellations.nom, court: 'Projets', label: constellations.label, titre: `${constellations.nom} · ${constellations.sens} (${MOD} 2)`, actif: !surMenu && vue === 'constellation', onClick: () => aller('constellation') })}
      {entree({ id: 'controle', icone: 'controle', nom: 'Contrôle', label: 'Contrôle : parler à ton assistant', titre: `Contrôle · ton assistant (${MOD} I)`, actif: controle.ouvert, onClick: () => (controle.ouvert ? fermerControle() : ouvrirControle()) })}
      <span className="spacer" style={{ flex: 1 }} />
      <span className="dock-sep" />
      {entree({ id: 'reglages', icone: 'reglages', nom: 'Réglages', label: 'Réglages', titre: 'Réglages', actif: !surMenu && vue === 'reglages', onClick: () => aller('reglages') })}
      {entree({ id: 'verrouiller', icone: 'cadenas', nom: 'Verrouiller', label: 'Verrouiller Capsule', titre: 'Verrouiller Capsule', actif: false, onClick: () => void signOut() })}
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

