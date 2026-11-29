import { invoke, isTauri } from './index';

/** Au verrouillage, aucune fenêtre d'app ne doit rester affichée. */
export async function closeAllAppViews(): Promise<void> {
  if (!isTauri) return;
  try {
    await invoke('appview_close_all');
  } catch {
    // rien à fermer
  }
}
