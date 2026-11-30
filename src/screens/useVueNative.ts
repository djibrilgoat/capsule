import { useEffect, useLayoutEffect, type RefObject } from 'react';
import { appView, isTauri } from '../platform';

/**
 * Pose une webview native (bureau) sur la zone `host` et la suit quand elle bouge.
 * `cache` la sort de l'écran (panneau ouvert, glissement en cours) sans la détruire.
 */
export function useVueNative(host: RefObject<HTMLDivElement | null>, label: string, url: string | null, cache: boolean, recharger = 0) {
  useLayoutEffect(() => {
    if (!isTauri || !url || !host.current) return;
    const el = host.current;
    const place = () => {
      const r = el.getBoundingClientRect();
      if (cache || r.width < 4 || r.height < 4) void appView.hide(label).catch(() => undefined);
      else void appView.show(label, url, { x: r.left, y: r.top, width: r.width, height: r.height }).catch(() => undefined);
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    window.addEventListener('resize', place);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', place);
      void appView.hide(label).catch(() => undefined);
    };
  }, [host, label, url, cache]);

  useEffect(() => {
    if (isTauri && url && recharger > 0) void appView.reload(label, url);
  }, [recharger]); // eslint-disable-line react-hooks/exhaustive-deps
}
