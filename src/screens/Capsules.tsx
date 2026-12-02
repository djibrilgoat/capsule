import { vueInterne } from '../core/catalogue';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from '../brand/icons';
import { Symbole } from '../brand/Logo';
import { initiales } from '../lib/format';
import { MOD } from '../platform';
import { useNoyau } from '../state/noyau';
import { useSession } from '../state/session';
import { useOverlay, useUi } from '../state/ui';
import { AmbianceSwitch, AppGlyph, ControlesFenetre, ThemeSwitch } from '../ui/kit';
import { VUES_CAPSULE } from './Home';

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
  const { user, espaces } = useNoyau();
  const { espace, setEspace, setPalette, aller, pleinEcran, basculerPleinEcran } = useUi();
  const { signOut } = useSession();
  const nomEspace = espace === 'tout' ? 'Tout' : espaces.find((e) => e.id === espace)?.nom ?? 'Tout';
  return (
    <CapsuleOuvrante
      label="Options : recherche, Espaces, affichage, profil"
      cote="droite"
      contenu={(fermer) => (
        <div className="stack-sm" style={{ gap: 14 }}>
          <button
            className="search"
            onClick={() => {
              fermer();
              setPalette(true);
            }}
          >
            <Icon name="recherche" size={18} />
            <span className="grow">Rechercher partout…</span>
            <span className="kbd">{MOD} K</span>
          </button>
          <div>
            <p className="kicker" style={{ marginBottom: 8 }}>
              Espace
            </p>
            <div className="inline" style={{ gap: 6 }} role="group" aria-label="Espaces">
              {[{ id: 'tout', nom: 'Tout' }, ...espaces].map((e) => (
                <button key={e.id} className="pill sm" aria-pressed={espace === e.id} onClick={() => setEspace(e.id)}>
                  {e.nom}
                </button>
              ))}
            </div>
          </div>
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
              <span className="tiny muted ellipsis" style={{ display: 'block' }}>
                {user.email}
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
      <Icon name="recherche" size={16} />
      <span className="capsule-texte">{nomEspace}</span>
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

/** Contenu du dock : vues Capsule, apps de l'Espace, ajout, réglages, verrou. */
export function useDockApps() {
  const { apps } = useNoyau();
  const { espace } = useUi();
  return apps.filter(
    (a) =>
      a.etat !== 'masquee' &&
      (espace === 'tout' || ((a.espaces.length === 0 || a.espaces.includes(espace)) && !a.masquee_dans.includes(espace))),
  );
}

/** En plein écran, le dock devient une capsule flottante en haut à gauche. */
export function CapsuleDock({ compact = false }: { compact?: boolean }) {
  const { vue, appId, aller, accueil, ouvrirApp, apps } = { ...useUi(), apps: useNoyau().apps };
  const dockApps = useDockApps();
  const { signOut } = useSession();
  const courant =
    vue === 'app' ? apps.find((a) => a.id === appId)?.nom : VUES_CAPSULE.find((v) => v.vue === vue)?.nom ?? (vue === 'reglages' ? 'Réglages' : vue === 'catalogue' ? 'Ajouter' : vue === 'minuteur' ? 'Minuteur' : vue === 'budget' ? 'Budget' : vue === 'grilles' ? 'Grille' : '');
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
          <div className="dock-grille">
            <button className="dock-tuile" onClick={go(accueil)}>
              <Icon name="accueil" />
              Accueil
            </button>
            {VUES_CAPSULE.map((v) => (
              <button key={v.vue} className="dock-tuile" aria-current={vue === v.vue ? 'page' : undefined} onClick={go(() => aller(v.vue))}>
                <Icon name={v.icone} />
                {v.nom}
              </button>
            ))}
            {dockApps.map((a) => (
              <button
                key={a.id}
                className="dock-tuile"
                aria-current={vue === 'app' && appId === a.id ? 'page' : undefined}
                onClick={go(() => { const v = vueInterne(a.url); if (v) aller(v); else ouvrirApp(a.id); })}
              >
                <AppGlyph app={a} />
                <span className="ellipsis" style={{ maxWidth: '100%' }}>
                  {a.nom}
                </span>
              </button>
            ))}
            <button className="dock-tuile" onClick={go(() => aller('catalogue'))}>
              <Icon name="ajouter" />
              Ajouter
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
