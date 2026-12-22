import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from '../brand/icons';
import { Symbole } from '../brand/Logo';
import { initiales } from '../lib/format';
import { useNoyau } from '../state/noyau';
import { useSession } from '../state/session';
import { useOverlay, useUi } from '../state/ui';
import { AmbianceSwitch, ControlesFenetre, ThemeSwitch } from '../ui/kit';
import { VUES_CAPSULE, nomVue } from './Home';

/** Une capsule qui s'ouvre sur un panneau. Les apps intégrées passent en pause pendant qu'il est ouvert. */
function CapsuleOuvrante({
  label,
  cote,
  contenu,
  children,
}: {
  label: string;
  cote: 'gauche' | 'droite';
  contenu: (fermer: () => void) => ReactNode;
  children: ReactNode;
}) {
  const [ouvert, setOuvert] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useOverlay(ouvert);
  useEffect(() => {
    if (!ouvert) return;
    const clic = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOuvert(false);
    const echap = (e: KeyboardEvent) => e.key === 'Escape' && setOuvert(false);
    document.addEventListener('mousedown', clic);
    document.addEventListener('keydown', echap);
    return () => {
      document.removeEventListener('mousedown', clic);
      document.removeEventListener('keydown', echap);
    };
  }, [ouvert]);
  return (
    <div ref={ref} className="capsule-ouvrante">
      <button className={`capsule${ouvert ? ' ouverte' : ''}`} aria-label={label} aria-expanded={ouvert} aria-haspopup="dialog" onClick={() => setOuvert((o) => !o)}>
        {children}
      </button>
      {ouvert && (
        <div className={`capsule-panneau ${cote}`} role="dialog" aria-label={label}>
          {contenu(() => setOuvert(false))}
        </div>
      )}
    </div>
  );
}

/** Toutes les options de l'ancienne barre du haut, rangées dans une capsule. */
export function CapsuleOptions() {
  const { user } = useNoyau();
  const { aller, pleinEcran, basculerPleinEcran } = useUi();
  const { signOut } = useSession();
  return (
    <CapsuleOuvrante
      label="Options : affichage, profil"
      cote="droite"
      contenu={(fermer) => (
        <div className="stack-sm" style={{ gap: 14 }}>
          <div className="inline" style={{ justifyContent: 'space-between' }}>
            <span className="small strong">Ambiance et thème</span>
            <span className="inline" style={{ gap: 8 }}>
              <AmbianceSwitch />
              <ThemeSwitch />
            </span>
          </div>
          <button className="btn" style={{ justifyContent: 'flex-start' }} onClick={basculerPleinEcran}>
            <Icon name={pleinEcran ? 'reduireEcran' : 'pleinEcran'} size={16} />
            {pleinEcran ? 'Quitter le plein écran' : 'Plein écran'}
            <span className="spacer" />
            <span className="kbd muted">F11</span>
          </button>
          <div className="menu-sep" />
          <div className="inline" style={{ flexWrap: 'nowrap' }}>
            <span className="avatar">{initiales(user.prenom)}</span>
            <span className="grow">
              <span className="strong" style={{ display: 'block' }}>
                {user.prenom}
              </span>
            </span>
          </div>
          <div className="inline" style={{ gap: 8 }}>
            <button
              className="btn btn-sm"
              onClick={() => {
                fermer();
                aller('reglages');
              }}
            >
              <Icon name="reglages" size={14} />
              Réglages
            </button>
            <button className="btn btn-sm" onClick={signOut}>
              <Icon name="cadenas" size={14} />
              Verrouiller
            </button>
          </div>
        </div>
      )}
    >
      <span className="capsule-texte">{user.prenom}</span>
      <span className="capsule-avatar">{initiales(user.prenom)}</span>
    </CapsuleOuvrante>
  );
}

/** Le groupe de droite : minuteur en cours, options, plein écran, boutons de fenêtre. */
export function CapsulesDroite({ minuteur }: { minuteur: ReactNode }) {
  const { pleinEcran, basculerPleinEcran } = useUi();
  return (
    <div className="capsules-droite">
      {minuteur}
      <CapsuleOptions />
      <button
        className="capsule rond"
        aria-label={pleinEcran ? 'Quitter le plein écran' : 'Plein écran'}
        title={pleinEcran ? 'Quitter le plein écran (F11)' : 'Plein écran (F11)'}
        onClick={basculerPleinEcran}
      >
        <Icon name={pleinEcran ? 'reduireEcran' : 'pleinEcran'} size={16} />
      </button>
      {!pleinEcran && <ControlesFenetre />}
    </div>
  );
}

/** En plein écran, le dock devient une capsule flottante en haut à gauche. */
export function CapsuleDock({ compact = false }: { compact?: boolean }) {
  const { vue, appId, aller, ouvrirMenu, ouvrirControle, apps } = { ...useUi(), apps: useNoyau().apps };
  const { signOut } = useSession();
  const courant = vue === 'app' ? apps.find((a) => a.id === appId)?.nom : nomVue(vue, true);
  return (
    <CapsuleOuvrante
      label="Ouvrir le dock"
      cote="gauche"
      contenu={(fermer) => {
        const go = (f: () => void) => () => {
          fermer();
          f();
        };
        return (
          <div className="dock-grille" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
            {VUES_CAPSULE.map((v) => (
              <button key={v.vue} className="dock-tuile" aria-current={vue === v.vue ? 'page' : undefined} onClick={go(() => aller(v.vue))}>
                <Icon name={v.icone} />
                {v.nom}
              </button>
            ))}
            <button className="dock-tuile" onClick={go(() => ouvrirMenu())}>
              <Icon name="accueil" />
              Menu
            </button>
            <button className="dock-tuile" onClick={go(() => ouvrirControle())}>
              <Icon name="controle" />
              Contrôle
            </button>
            <button className="dock-tuile" onClick={go(() => aller('reglages'))}>
              <Icon name="reglages" />
              Réglages
            </button>
            <button className="dock-tuile" onClick={go(signOut)}>
              <Icon name="cadenas" />
              Verrouiller
            </button>
          </div>
        );
      }}
    >
      <Symbole size={22} ink="var(--ink)" />
      {courant && !compact && <span className="capsule-texte">{courant}</span>}
      <Icon name="chevron" size={14} stroke={2} />
    </CapsuleOuvrante>
  );
}
