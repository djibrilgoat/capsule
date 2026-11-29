import { isTauri } from './index';

/**
 * Mises à jour de l'app de bureau : Capsule lit latest.json sur la dernière Release GitHub,
 * vérifie la signature avec la clé publique embarquée, installe puis redémarre.
 */
export interface MiseAJour {
  version: string;
  installer: (onProgress?: (pct: number | null) => void) => Promise<void>;
}

export async function chercherMiseAJour(): Promise<MiseAJour | null> {
  if (!isTauri) return null;
  const { check } = await import('@tauri-apps/plugin-updater');
  const maj = await check();
  if (!maj) return null;
  return {
    version: maj.version,
    async installer(onProgress) {
      let total = 0;
      let recu = 0;
      await maj.downloadAndInstall((ev) => {
        if (ev.event === 'Started') total = ev.data.contentLength ?? 0;
        if (ev.event === 'Progress') {
          recu += ev.data.chunkLength;
          onProgress?.(total ? Math.round((recu / total) * 100) : null);
        }
      });
      const { relaunch } = await import('@tauri-apps/plugin-process');
      await relaunch();
    },
  };
}
