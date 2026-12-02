import { useCallback, useState } from 'react';
import { Icon, ICONES_APPS } from '../../brand/icons';
import { CATEGORIES, normaliserUrl } from '../../core/catalogue';
import { connecteur, synchroniserApp } from '../../core/connecteurs';
import type { App } from '../../core/models';
import { list, remove, restore, update } from '../../core/repo';
import { deleteAppSecrets, lieuSecrets, secretKey, setSecret } from '../../core/secrets';
import { useNoyau } from '../../state/noyau';
import { useUi } from '../../state/ui';
import { Field, Modal } from '../../ui/kit';

/** Gérer ses apps : déconnecter, supprimer, masquer, réordonner (cahier des charges §3.3). */
export function useAppActions() {
  const { recharger } = useNoyau();
  const { toast } = useUi();

  /** Capsule retire son accès : le jeton est révoqué et effacé ; l'app reste comme app simple. */
  const deconnecter = useCallback(
    async (app: App) => {
      const c = connecteur(app.connecteur);
      await deleteAppSecrets(app.id, c?.champs.map((x) => x.id) ?? []);
      await update('apps', app.id, { type: 'simple', etat: 'deconnectee', synchro_etat: null, synchro_message: 'Déconnectée' });
      for (const l of await list('liens', 'app_id = ?', [app.id])) await update('liens', l.id, { statut: 'deconnecte' });
      await recharger();
      toast({ message: `${app.nom} déconnectée. Les liens restent visibles, sans nouvelles données.` });
    },
    [recharger, toast],
  );

  /** Suppression confirmée, annulable pendant 10 secondes. */
  const supprimer = useCallback(
    async (app: App, mode: 'archive' | 'effacer') => {
      await remove('apps', app.id);
      await recharger();
      toast({
        message: `${app.nom} supprimée${mode === 'archive' ? ', données gardées en archive' : ''}.`,
        duree: 10,
        action: {
          label: 'Annuler',
          run: () => void restore('apps', app.id).then(recharger),
        },
        onExpire: () =>
          void (async () => {
            const c = connecteur(app.connecteur);
            // Aucun jeton d'accès ne reste sur la machine.
            await deleteAppSecrets(app.id, c?.champs.map((x) => x.id) ?? []);
            const source = `app:${app.id}`;
            const liens = await list('liens', 'app_id = ?', [app.id]);
            if (mode === 'effacer') {
              for (const l of liens) await remove('liens', l.id);
              for (const t of ['activites', 'echeances', 'documents'] as const)
                for (const x of await list(t, 'source = ?', [source])) await remove(t, x.id);
            } else {
              for (const l of liens) await update('liens', l.id, { statut: 'archive' });
            }
            await recharger();
          })(),
      });
    },
    [recharger, toast],
  );

  const masquer = useCallback(
    async (app: App, espaceId: string, masque: boolean) => {
      const set = new Set(app.masquee_dans);
      if (masque) set.add(espaceId);
      else set.delete(espaceId);
      await update('apps', app.id, { masquee_dans: [...set] });
      await recharger();
    },
    [recharger],
  );

  const reordonner = useCallback(
    async (ids: string[]) => {
      for (let i = 0; i < ids.length; i++) await update('apps', ids[i], { ordre: i });
      await recharger();
    },
    [recharger],
  );

  return { deconnecter, supprimer, masquer, reordonner };
}

/** Déplace `from` à la place de `to` dans la liste. */
export function deplacer(ids: string[], from: string, to: string): string[] {
  const out = ids.filter((x) => x !== from);
  const i = out.indexOf(to);
  out.splice(i < 0 ? out.length : i + (ids.indexOf(from) < ids.indexOf(to) ? 1 : 0), 0, from);
  return out;
}

export function SupprimerApp({ app, onClose }: { app: App; onClose: () => void }) {
  const { supprimer } = useAppActions();
  const [mode, setMode] = useState<'archive' | 'effacer'>('archive');
  return (
    <Modal
      titre={`Supprimer ${app.nom}`}
      kicker="Gérer ses apps"
      onClose={onClose}
      actions={
        <>
          <button className="btn" onClick={onClose}>
            Garder l’app
          </button>
          <button
            className="btn btn-danger"
            onClick={() => {
              void supprimer(app, mode);
              onClose();
            }}
          >
            Supprimer
          </button>
        </>
      }
    >
      <p className="muted">L’app disparaît de l’accueil et du dock. Rien n’est effacé dans l’outil d’origine.</p>
      <div className="stack-sm" role="radiogroup" aria-label="Données reliées">
        <label className="choix" style={{ borderRadius: 20 }}>
          <input type="radio" name="mode" checked={mode === 'archive'} onChange={() => setMode('archive')} />
          <span>
            <span className="choix-label">Garder les données reliées en archive</span>
            <span className="tiny muted">Les liens restent visibles en lecture seule.</span>
          </span>
        </label>
        <label className="choix" style={{ borderRadius: 20 }}>
          <input type="radio" name="mode" checked={mode === 'effacer'} onChange={() => setMode('effacer')} />
          <span>
            <span className="choix-label">Les effacer du Noyau</span>
            <span className="tiny muted">Liens, activités, échéances et documents venus de cette app.</span>
          </span>
        </label>
      </div>
      <p className="small muted">Tu pourras annuler pendant 10 secondes.</p>
    </Modal>
  );
}

export function ModifierApp({ app, onClose }: { app: App; onClose: () => void }) {
  const { espaces, recharger } = useNoyau();
  const [nom, setNom] = useState(app.nom);
  const [url, setUrl] = useState(app.url ?? '');
  const [icone, setIcone] = useState(app.icone);
  const [esp, setEsp] = useState<string[]>(app.espaces);
  const [masq, setMasq] = useState<string[]>(app.masquee_dans);
  const [erreur, setErreur] = useState<string | null>(null);

  async function enregistrer() {
    const u = app.type === 'interne' ? app.url : normaliserUrl(url);
    if (app.type !== 'interne' && !u) return setErreur('Adresse invalide.');
    await update('apps', app.id, { nom: nom.trim() || app.nom, url: u, icone, espaces: esp, masquee_dans: masq });
    await recharger();
    onClose();
  }

  return (
    <Modal
      titre={app.nom}
      kicker="Modifier l’app"
      onClose={onClose}
      wide
      actions={
        <>
          <button className="btn" onClick={onClose}>
            Annuler
          </button>
          <button className="btn btn-primary" onClick={enregistrer}>
            Enregistrer
          </button>
        </>
      }
    >
      <div className="form-grid">
        <Field label="Nom">
          <input className="input" value={nom} onChange={(e) => setNom(e.target.value)} />
        </Field>
        {app.type !== 'interne' && (
          <Field label="Adresse" error={erreur}>
            <input className="input" value={url} onChange={(e) => setUrl(e.target.value)} />
          </Field>
        )}
      </div>
      <div className="field">
        Icône Capsule
        <div className="inline" style={{ gap: 8 }} role="radiogroup" aria-label="Icône">
          {[...ICONES_APPS, 'monogramme'].map((i) => (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={icone === i}
              aria-label={i}
              className="icon-btn"
              style={icone === i ? { background: 'var(--vert)', color: 'var(--on-vert)', borderColor: 'var(--vert)' } : undefined}
              onClick={() => setIcone(i)}
            >
              {i === 'monogramme' ? <span className="display">{nom.slice(0, 2)}</span> : <Icon name={i} size={18} />}
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        Espaces
        <div className="stack-sm" style={{ textTransform: 'none', letterSpacing: 0 }}>
          {espaces.map((e) => (
            <div key={e.id} className="inline" style={{ justifyContent: 'space-between' }}>
              <label className="check">
                <input
                  type="checkbox"
                  checked={esp.includes(e.id)}
                  onChange={(ev) => setEsp((s) => (ev.target.checked ? [...s, e.id] : s.filter((x) => x !== e.id)))}
                />
                <span style={{ fontWeight: 500, color: 'var(--ink)' }}>{e.nom}</span>
              </label>
              <label className="check small muted">
                <input
                  type="checkbox"
                  checked={masq.includes(e.id)}
                  onChange={(ev) => setMasq((s) => (ev.target.checked ? [...s, e.id] : s.filter((x) => x !== e.id)))}
                />
                Masquer du dock
              </label>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}

/** Connecter une app : Capsule lit ses données et les rattache au Noyau. */
export function ConnecterApp({ app, connecteurId, onClose }: { app: App; connecteurId: string; onClose: () => void }) {
  const c = connecteur(connecteurId)!;
  const { espaces, recharger } = useNoyau();
  const { toast } = useUi();
  const [vals, setVals] = useState<Record<string, string>>({ ...app.config });
  const [busy, setBusy] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  async function connecter() {
    setErreur(null);
    // Déjà connectée : un secret laissé vide garde sa valeur actuelle.
    for (const ch of c.champs) if (ch.requis && !vals[ch.id]?.trim() && !(ch.type === 'secret' && app.type === 'connectee')) return setErreur(`Renseigne « ${ch.label} ».`);
    setBusy(true);
    const config: Record<string, string> = {};
    for (const ch of c.champs) {
      const v = vals[ch.id]?.trim() ?? '';
      if (ch.type === 'secret') {
        if (v) await setSecret(secretKey(app.id, ch.id), v);
      } else config[ch.id] = v;
    }
    await update('apps', app.id, { type: 'connectee', connecteur: c.id, etat: 'active', config });
    const fresh = (await list('apps', 'id = ?', [app.id]))[0];
    const r = await synchroniserApp(fresh);
    await recharger();
    setBusy(false);
    if (!r.ok) {
      setErreur(r.message);
      return;
    }
    toast({ message: `${app.nom} connectée · ${r.message}.` });
    onClose();
  }

  return (
    <Modal
      titre={`Connecter ${app.nom}`}
      kicker={`${CATEGORIES[c.categorie].label} · ${c.apporte}`}
      onClose={onClose}
      actions={
        <>
          <button className="btn" onClick={onClose}>
            Plus tard
          </button>
          <button className="btn btn-primary" onClick={connecter} disabled={busy}>
            {busy ? 'Connexion…' : 'Connecter'}
          </button>
        </>
      }
    >
      <p className="muted">{c.description}</p>
      {c.champs.map((ch) => (
        <Field key={ch.id} label={ch.label} hint={ch.aide}>
          {ch.type === 'espace' ? (
            <select className="select" value={vals[ch.id] ?? ''} onChange={(e) => setVals((v) => ({ ...v, [ch.id]: e.target.value }))}>
              <option value="">Aucun</option>
              {espaces.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nom}
                </option>
              ))}
            </select>
          ) : (
            <input
              className="input"
              type={ch.type === 'secret' ? 'password' : 'text'}
              autoComplete="off"
              placeholder={ch.type === 'secret' && app.type === 'connectee' ? 'Laisse vide pour garder la valeur actuelle' : ch.placeholder}
              value={vals[ch.id] ?? ''}
              onChange={(e) => setVals((v) => ({ ...v, [ch.id]: e.target.value }))}
            />
          )}
        </Field>
      ))}
      <p className="small muted">Les jetons et adresses secrètes sont rangés dans {lieuSecrets()}, jamais en clair.</p>
      {erreur && (
        <p className="field-error" role="alert">
          {erreur}
        </p>
      )}
    </Modal>
  );
}
