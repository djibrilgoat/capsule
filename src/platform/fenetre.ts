import { isTauri } from './index';

/** Comportement d'app de bureau : fenêtre, réflexes de navigateur coupés, notifications, démarrage. */

export const isMac = typeof navigator !== 'undefined' && /Mac/.test(navigator.platform);

async function fenetre() {
  const { getCurrentWindow } = await import('@tauri-apps/api/window');
  return getCurrentWindow();
}

export const fenetreActions = {
  reduire: () => void fenetre().then((w) => w.minimize()),
  agrandir: () => void fenetre().then((w) => w.toggleMaximize()),
  fermer: () => void fenetre().then((w) => w.close()),
};

export async function reglerPleinEcran(on: boolean): Promise<void> {
  if (isTauri) {
    const w = await fenetre();
    await w.setFullscreen(on);
    return;
  }
  try {
    if (on && !document.fullscreenElement) await document.documentElement.requestFullscreen();
    if (!on && document.fullscreenElement) await document.exitFullscreen();
  } catch {
    // le navigateur peut refuser : l'interface passe quand même en mode plein écran
  }
}

/** La fenêtre part cachée : on l'affiche une fois l'interface dessinée (pas de flash blanc). */
export function afficherFenetre() {
  if (!isTauri) return;
  requestAnimationFrame(() => requestAnimationFrame(() => void fenetre().then((w) => w.show())));
}

const saisie = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || !!t.closest('input, textarea, select, [contenteditable="true"], .selectable'));

/**
 * Coupe les réflexes de navigateur qui trahissent une page web :
 * menu clic droit, rechargement, recherche, impression, zoom, glisser des images.
 */
export function installerComportementNatif() {
  if (!isTauri) return;
  const html = document.documentElement;
  html.classList.add('natif');
  if (isMac) html.classList.add('mac');

  document.addEventListener('contextmenu', (e) => {
    if (!saisie(e.target)) e.preventDefault();
  });
  document.addEventListener(
    'keydown',
    (e) => {
      const mod = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      const bloque =
        e.key === 'F5' ||
        e.key === 'F3' ||
        e.key === 'F7' ||
        (e.key === 'F12' && !import.meta.env.DEV) ||
        (mod && ['r', 'f', 'p', 'u', 'g', 's', 'o', 'n', 't', '+', '-', '=', '0'].includes(k)) ||
        (mod && e.shiftKey && ['i', 'j', 'c'].includes(k) && !import.meta.env.DEV);
      // ⌘/Ctrl + J, K, 1-5 restent à Capsule (gérés dans App.tsx).
      if (bloque && !(mod && k === 'f' && saisie(e.target))) e.preventDefault();
    },
    true,
  );
  document.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey) e.preventDefault();
    },
    { passive: false },
  );
  document.addEventListener('dragstart', (e) => {
    if (e.target instanceof HTMLImageElement || e.target instanceof HTMLAnchorElement) e.preventDefault();
  });
}

/* ——— Notifications du système ——— */

export async function notifier(titre: string, corps: string): Promise<void> {
  if (!isTauri) return;
  const n = await import('@tauri-apps/plugin-notification');
  let ok = await n.isPermissionGranted();
  if (!ok) ok = (await n.requestPermission()) === 'granted';
  if (ok) n.sendNotification({ title: titre, body: corps });
}

/* ——— Lancement au démarrage de l'ordinateur ——— */

export const demarrageAuto = {
  actif: async () => (isTauri ? (await import('@tauri-apps/plugin-autostart')).isEnabled() : false),
  regler: async (on: boolean) => {
    const a = await import('@tauri-apps/plugin-autostart');
    if (on) await a.enable();
    else await a.disable();
  },
};
