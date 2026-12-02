/**
 * Pont vers la plateforme : app de bureau (Tauri + cœur Rust) ou navigateur (développement).
 * L'interface ne parle jamais directement aux services externes en dehors de ce module
 * et des connecteurs.
 */
import { invoke as tauriInvoke } from '@tauri-apps/api/core';

export const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

export function invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  if (!isTauri) return Promise.reject(new Error(`Commande « ${cmd} » disponible dans l'app de bureau uniquement.`));
  return tauriInvoke<T>(cmd, args);
}

/**
 * Requêtes réseau. Sur le bureau, elles passent par le cœur Rust (pas de CORS) :
 * agenda iCal, GitHub, Notion, Ollama en local…
 */
export async function httpFetch(url: string, init?: RequestInit): Promise<Response> {
  if (isTauri) {
    const { fetch } = await import('@tauri-apps/plugin-http');
    return fetch(url, init);
  }
  return fetch(url, init);
}

/** Ouvre une adresse dans le navigateur du système. */
export async function openExternal(url: string): Promise<void> {
  if (isTauri) {
    const { openUrl } = await import('@tauri-apps/plugin-opener');
    await openUrl(url);
    return;
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

/** Raccourci affiché : ⌘ sur macOS, Ctrl ailleurs. */
export const MOD = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl';

/* ——— Fenêtres d'apps (webviews intégrées, bureau uniquement) ——— */

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const appView = {
  show: (label: string, url: string, b: Bounds) => invoke<void>('appview_show', { label, url, ...b }),
  hide: (label: string) => invoke<void>('appview_hide', { label }),
  close: (label: string) => invoke<void>('appview_close', { label }),
  reload: (label: string, url: string) => invoke<void>('appview_navigate', { label, url }),
  /** Vide le cache et les données du navigateur intégré, puis recharge l'app. */
  reparer: (label: string) => invoke<void>('appview_reparer', { label }),
  /** Repli : fenêtre Capsule séparée quand un outil refuse l'affichage intégré. */
  window: (label: string, url: string, title: string) => invoke<void>('appwindow_open', { label, url, title }),
};
