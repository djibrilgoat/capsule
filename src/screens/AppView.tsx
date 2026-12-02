import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Icon } from '../brand/icons';
import { Symbole } from '../brand/Logo';
import { appView, isTauri, openExternal } from '../platform';
import { useNoyau } from '../state/noyau';
import { useUi } from '../state/ui';
import { AppGlyph, Modal } from '../ui/kit';
import { CapsuleDock, CapsulesDroite } from './Capsules';
import { MinuteurChip } from './Shell';

/**
 * Les apps s'ouvrent dans une fenêtre intégrée, jamais dans un nouvel onglet.
 * Bureau : webview native posée sur cette zone (pas de restriction d'affichage).
 * Navigateur : iframe, que beaucoup de sites refusent ; on propose alors une fenêtre séparée.
 */
export function AppView() {
  const { apps, liens, projets } = useNoyau();
  const { appId, appUrl, aller, overlays, palette, pleinEcran } = useUi();
  const app = apps.find((a) => a.id === appId);
  const url = appUrl ?? app?.url ?? null;
  const host = useRef<HTMLDivElement>(null);
  const [cle, setCle] = useState(0);
  const [reparer, setReparer] = useState(false);
  const [enReparation, setEnReparation] = useState(false);
  const { toast } = useUi();
  const label = app ? `app-${app.id.slice(0, 8)}` : '';

  // Projets reliés à cette app (par ses liens).
  const lies = app
    ? [...new Set(liens.filter((l) => l.app_id === app.id && l.projet_id).map((l) => l.projet_id!))].map((id) => projets.find((p) => p.id === id)).filter(Boolean)
    : [];
  const lienCourant = appUrl ? liens.find((l) => l.url === appUrl && l.app_id === app?.id) : undefined;
  const projetCourant = lienCourant?.projet_id ? projets.find((p) => p.id === lienCourant.projet_id) : lies[0];

  const cache = overlays > 0 || palette;

  // Webview native : on suit la taille et la position de la zone.
  useLayoutEffect(() => {
    if (!isTauri || !app || !url || !host.current) return;
    const el = host.current;
    const place = () => {
      const r = el.getBoundingClientRect();
      if (cache) void appView.hide(label);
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
  }, [app, url, label, cache]);

  useEffect(() => {
    if (isTauri && app && url && cle > 0) void appView.reload(label, url);
  }, [cle]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!app) {
    return (
      <div className="page empty">
        <p>Cette app n’existe plus.</p>
        <button className="btn" onClick={() => aller('catalogue')}>
          Ajouter une app
        </button>
      </div>
    );
  }

  return (
    <div className="appframe">
      {/* Barre fine, façon barre de titre : elle sert aussi à déplacer la fenêtre. */}
      <div className="appframe-bar" data-tauri-drag-region>
        {pleinEcran && <CapsuleDock compact />}
        <span className="app-pastille">
          <AppGlyph app={app} size={14} />
        </span>
        <b className="ellipsis" style={{ fontSize: 14 }}>
          {app.nom}
        </b>
        <button
          className="app-lien ellipsis"
          title="Voir dans la constellation"
          onClick={() => aller('constellation', { projetId: projetCourant?.id ?? null })}
        >
          {projetCourant ? `relié à ${projetCourant.nom}` : 'aucun projet relié'}
          {app.etat === 'deconnectee' ? ' · déconnectée' : ''}
        </button>
        <span className="spacer" data-tauri-drag-region />
        <button className="icon-btn sm nu" aria-label="Recharger" title="Recharger" onClick={() => setCle((k) => k + 1)}>
          <Icon name="recharger" size={15} />
        </button>
        {isTauri && url && (
          <button className="icon-btn sm nu" aria-label="Réparer cette app" title="Réparer cette app (si elle ne se charge plus)" onClick={() => setReparer(true)}>
            <Icon name="reglages" size={15} />
          </button>
        )}
        {url && (
          <button
            className="icon-btn sm nu"
            aria-label="Ouvrir dans une fenêtre séparée"
            title="Ouvrir dans une fenêtre séparée"
            onClick={() => (isTauri ? void appView.window(`${label}-w`, url, app.nom) : void openExternal(url))}
          >
            <Icon name="externe" size={15} />
          </button>
        )}
        <CapsulesDroite minuteur={<MinuteurChip />} />
      </div>
      {reparer && (
        <Modal
          titre={`Réparer ${app.nom}`}
          kicker="Si l’app ne se charge plus ou affiche une erreur"
          onClose={() => setReparer(false)}
          actions={
            <>
              <button className="btn" onClick={() => setReparer(false)}>
                Annuler
              </button>
              <button
                className="btn btn-primary"
                disabled={enReparation}
                onClick={async () => {
                  setEnReparation(true);
                  try {
                    await appView.reparer(label);
                    toast({ message: `${app.nom} est réparée. Reconnecte-toi si elle te le demande.`, son: 'succes' });
                    setReparer(false);
                  } catch (e) {
                    toast({ message: `Réparation impossible : ${(e as Error).message ?? e}`, son: 'erreur' });
                  } finally {
                    setEnReparation(false);
                  }
                }}
              >
                {enReparation ? 'Réparation…' : 'Réparer'}
              </button>
            </>
          }
        >
          <p>Capsule vide la mémoire de son navigateur intégré (les fichiers gardés en cache et les données enregistrées par les sites), puis recharge l’app.</p>
          <p className="small muted">
            Cette mémoire est commune à toutes les apps ouvertes dans Capsule : il faudra te reconnecter une fois à tes comptes (Google, Notion…). Tes projets, tâches, budget et
            grilles ne sont pas touchés.
          </p>
        </Modal>
      )}
      <div className="appframe-host" ref={host}>
        {!url && (
          <Vide titre={`${app.nom} n’a pas d’adresse`} texte="Ajoute son adresse dans Réglages → Apps pour l’ouvrir ici." />
        )}
        {url && !isTauri && <iframe key={`${url}-${cle}`} src={url} title={app.nom} sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-downloads" referrerPolicy="no-referrer" />}
        {url && !isTauri && (
          <div style={{ position: 'absolute', left: 16, right: 16, bottom: 16, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
            <div className="toast" style={{ pointerEvents: 'auto', maxWidth: 640, background: 'var(--raised)', color: 'var(--ink)', border: '1px solid var(--line)' }}>
              <span className="grow small">Page vide ? En mode navigateur, beaucoup de sites refusent l’affichage intégré. L’app de bureau n’a pas cette limite.</span>
              <button className="btn btn-sm" style={{ borderColor: 'var(--line-strong)', color: 'var(--ink)' }} onClick={() => void openExternal(url)}>
                Ouvrir à part
              </button>
            </div>
          </div>
        )}
        {url && isTauri && cache && <Vide titre={`${app.nom.toUpperCase()} EN PAUSE`} texte="La fenêtre revient dès que tu fermes ce panneau." />}
      </div>
    </div>
  );
}

function Vide({ titre, texte }: { titre: string; texte: string }) {
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24, textAlign: 'center' }}>
      <Symbole size={72} ink="var(--ink)" />
      <p className="display display-md">{titre}</p>
      <p className="muted" style={{ maxWidth: 460 }}>
        {texte}
      </p>
    </div>
  );
}
