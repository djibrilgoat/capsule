import { jouer } from '../lib/sons';
import { Aide } from './Aide';
import { cloneElement, isValidElement, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Icon } from '../brand/icons';
import { initiales } from '../lib/format';
import type { App } from '../core/models';
import { useOverlay, useUi } from '../state/ui';
import { isTauri } from '../platform';
import { fenetreActions, isMac } from '../platform/fenetre';

/* ——— Modale ——— */
export function Modal({
  titre,
  kicker,
  onClose,
  children,
  actions,
  wide,
  aide,
}: {
  titre: string;
  kicker?: string;
  /** L’explication, cachée derrière un point d’interrogation à côté du titre. */
  aide?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  actions?: ReactNode;
  wide?: boolean;
}) {
  useOverlay(true);
  useEffect(() => jouer('ouvrir'), []);
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const first = ref.current?.querySelector<HTMLElement>('input, select, textarea, button:not([data-close])');
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
      if (e.key === 'Tab' && ref.current) {
        const f = [...ref.current.querySelectorAll<HTMLElement>('button, input, select, textarea, a[href], [tabindex]:not([tabindex="-1"])')].filter(
          (x) => !x.hasAttribute('disabled'),
        );
        if (!f.length) return;
        const a = f[0];
        const z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault();
          z.focus();
        } else if (!e.shiftKey && document.activeElement === z) {
          e.preventDefault();
          a.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      prev?.focus?.();
    };
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className={`modal${wide ? ' wide' : ''}`} role="dialog" aria-modal="true" aria-labelledby={id}>
        <div className="modal-head">
          <div>
            {kicker && <p className="kicker">{kicker}</p>}
            <h2 id={id} className="display display-md titre-aide" style={{ marginTop: kicker ? 6 : 0 }}>
              {titre}
              {aide && <Aide>{aide}</Aide>}
            </h2>
          </div>
          <button className="icon-btn sm" data-close aria-label="Fermer" onClick={onClose}>
            <Icon name="fermer" size={16} />
          </button>
        </div>
        {children}
        {actions && <div className="modal-actions">{actions}</div>}
      </div>
    </div>
  );
}

/* ——— Toasts (dont l'annulation de 10 secondes) ——— */
export function Toasts() {
  const { toasts, fermerToast } = useUi();
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <ToastItem key={t.id} t={t} onClose={(expire) => fermerToast(t.id, expire)} />
      ))}
    </div>
  );
}

function ToastItem({ t, onClose }: { t: ReturnType<typeof useUi>['toasts'][number]; onClose: (expire: boolean) => void }) {
  const [reste, setReste] = useState(t.duree ?? 4);
  useEffect(() => {
    if (!t.action) return;
    const i = setInterval(() => setReste((r) => Math.max(0, r - 1)), 1000);
    return () => clearInterval(i);
  }, [t.action]);
  return (
    <div className="toast">
      <span className="grow">{t.message}</span>
      {t.action && (
        <button
          className="btn btn-sm"
          onClick={() => {
            t.action!.run();
            onClose(false);
          }}
        >
          {t.action.label} ({reste})
        </button>
      )}
    </div>
  );
}

/* ——— Interrupteur Nuit / Jour ——— */
export function ThemeSwitch() {
  const { theme, setTheme } = useUi();
  const jour = theme === 'jour';
  return (
    <button
      className="theme-switch"
      role="switch"
      aria-checked={jour}
      aria-label="Thème Jour"
      title={jour ? 'Passer en Nuit' : 'Passer en Jour'}
      onClick={() => setTheme(jour ? 'nuit' : 'jour')}
    >
      <span className="knob" />
      <span className="moon">
        <Icon name="lune" size={18} />
      </span>
      <span className="sun">
        <Icon name="soleil" size={18} />
      </span>
    </button>
  );
}

/* ——— Boutons de fenêtre (Windows) : réduire, agrandir, fermer ——— */
export function ControlesFenetre() {
  if (!isTauri || isMac) return null;
  return (
    <div className="ctrl-fenetre" role="group" aria-label="Fenêtre">
      <button aria-label="Réduire" title="Réduire" onClick={fenetreActions.reduire}>
        <Icon name="reduire" size={16} />
      </button>
      <button aria-label="Agrandir ou restaurer" title="Agrandir" onClick={fenetreActions.agrandir}>
        <Icon name="agrandir" size={14} />
      </button>
      <button className="fermer" aria-label="Fermer Capsule" title="Fermer" onClick={fenetreActions.fermer}>
        <Icon name="fermer" size={16} />
      </button>
    </div>
  );
}

/** Bande du haut pour déplacer la fenêtre sur les écrans sans barre (connexion, inscription). */
export function BarreFenetre() {
  if (!isTauri) return null;
  return (
    <div className="barre-fenetre" data-tauri-drag-region>
      <ControlesFenetre />
    </div>
  );
}

/* ——— Musique d'ambiance ——— */
export function AmbianceSwitch() {
  const { ambiance, basculerAmbiance } = useUi();
  return (
    <button
      className="icon-btn"
      aria-pressed={ambiance}
      aria-label={ambiance ? 'Couper la musique d’ambiance' : 'Lancer la musique d’ambiance'}
      title={ambiance ? 'Couper l’ambiance' : 'Musique d’ambiance'}
      onClick={basculerAmbiance}
      style={ambiance ? { background: 'var(--vert)', color: 'var(--on-vert)', borderColor: 'var(--vert)' } : undefined}
    >
      <Icon name="musique" size={18} />
    </button>
  );
}

/* ——— Jauge ——— */
export function Gauge({ pct, size, label }: { pct: number; size?: 'sm' | 'lg'; label?: string }) {
  return (
    <div
      className={`gauge${size ? ` ${size}` : ''}`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      aria-label={label}
    >
      <span style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
    </div>
  );
}

/* ——— Menu contextuel ——— */
export function Menu({
  label,
  children,
  trigger,
  align = 'right',
}: {
  label: string;
  children: (close: () => void) => ReactNode;
  trigger?: ReactNode;
  align?: 'left' | 'right';
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useOverlay(open);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    ref.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <div ref={ref} style={{ position: 'relative', display: 'inline-flex' }}>
      <button
        className={trigger ? 'avatar' : 'icon-btn sm'}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
      >
        {trigger ?? <Icon name="plus3" size={18} />}
      </button>
      {open && (
        <div className="menu" role="menu" style={{ top: 'calc(100% + 8px)', [align]: 0 }}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

export function MenuItem({ onClick, children, danger, icon }: { onClick: () => void; children: ReactNode; danger?: boolean; icon?: string }) {
  return (
    <button role="menuitem" className={`menu-item${danger ? ' danger' : ''}`} onClick={onClick}>
      {icon && <Icon name={icon} size={18} />}
      {children}
    </button>
  );
}

/* ——— Icône d'app : monochrome, jamais de logo tiers ——— */
export function AppGlyph({ app, size = 22 }: { app: Pick<App, 'icone' | 'nom'>; size?: number }) {
  if (app.icone === 'monogramme')
    return (
      <span className="display" style={{ fontSize: size * 0.8, lineHeight: 1 }}>
        {initiales(app.nom)}
      </span>
    );
  return <Icon name={app.icone} size={size} />;
}

/* ——— En-tête de vue ——— */
export function PageHead({ kicker, titre, children, aide }: { kicker: string; titre: string; children?: ReactNode; aide?: ReactNode }) {
  return (
    <div className="page-head">
      <div style={{ minWidth: 0, flex: '1 1 420px' }}>
        <p className="kicker">{kicker}</p>
        <h1 className="display display-xl titre-aide" style={{ marginTop: 6 }}>
          {titre}
          {aide && <Aide>{aide}</Aide>}
        </h1>
      </div>
      {children}
    </div>
  );
}

export function Field({ label, children, hint, error }: { label: string; children: ReactNode; hint?: ReactNode; error?: string | null }) {
  useEffect(() => {
    if (error) jouer('erreur');
  }, [error]);
  // Avec un « ? » dans l'étiquette, le nom du champ se brouille : on le redonne au champ lui-même.
  const champ =
    hint && isValidElement<{ 'aria-label'?: string }>(children) && typeof children.type === 'string' && ['input', 'select', 'textarea'].includes(children.type) && !children.props['aria-label']
      ? cloneElement(children, { 'aria-label': label })
      : children;
  return (
    <label className="field">
      {hint ? (
        <span className="field-label">
          {label}
          <Aide label={`En savoir plus sur « ${label} »`}>{hint}</Aide>
        </span>
      ) : (
        label
      )}
      {champ}
      {error && <span className="field-error">{error}</span>}
    </label>
  );
}
