import { useState, type FormEvent } from 'react';
import { Icon } from '../brand/icons';
import { APPS_CAPSULE, CATEGORIES, DESCRIPTIONS_CAPSULE, OUTILS, nomDepuisUrl, normaliserUrl, vueInterne, type Categorie, type Outil, INTEGRATIONS, integration } from '../core/catalogue';
import { CONNECTEURS, synchroniserApp } from '../core/connecteurs';
import type { App } from '../core/models';
import { insert } from '../core/repo';
import { fmtRelatif } from '../lib/dates';
import { useNoyau } from '../state/noyau';
import { useUi } from '../state/ui';
import { PageHead } from '../ui/kit';
import { ConnecterApp, useAppActions } from './apps/gestion';

function categorieDepuisUrl(url: string): Categorie {
  try {
    const h = new URL(url).hostname;
    const o = OUTILS.find((x) => x.url.startsWith('http') && new URL(x.url).hostname === h);
    return o?.categorie ?? 'web';
  } catch {
    return 'web';
  }
}

export function Catalogue() {
  const { apps, espaces, recharger } = useNoyau();
  const { espace, toast, ouvrirApp, aller } = useUi();
  const { deconnecter } = useAppActions();
  const [url, setUrl] = useState('');
  const [nom, setNom] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [connexion, setConnexion] = useState<{ app: App; connecteurId: string } | null>(null);

  const espacesCibles = espace === 'tout' ? espaces.map((e) => e.id) : [espace];

  async function creer(o: Pick<Outil, 'nom' | 'categorie' | 'url'> & { id?: string }, nomPerso?: string): Promise<App> {
    const app = await insert('apps', {
      nom: nomPerso || o.nom,
      categorie: o.categorie,
      type: o.url.startsWith('capsule://') ? 'interne' : 'simple',
      url: o.url,
      icone: CATEGORIES[o.categorie].icone,
      etat: 'active',
      espaces: espacesCibles,
      masquee_dans: [],
      ordre: apps.length,
      outil: o.id ?? null,
      config: {},
    });
    await recharger();
    return app;
  }

  async function ajouterUrl(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    const u = normaliserUrl(url);
    if (!u) return setErreur('Colle une adresse valide, par exemple https://trello.com.');
    const app = await creer({ nom: nom.trim() || nomDepuisUrl(u), categorie: categorieDepuisUrl(u), url: u });
    setUrl('');
    setNom('');
    toast({ message: `${app.nom} ajoutée à ton accueil.`, action: { label: 'Ouvrir', run: () => ouvrirApp(app.id) }, duree: 6 });
  }

  return (
    <div className="page stack">
      <PageHead kicker="Catalogue" titre="Ajouter une app" />
      <form className="card" style={{ display: 'flex', flexWrap: 'wrap', gap: 12, padding: 20 }} onSubmit={ajouterUrl}>
        <label className="field" style={{ flex: '1 1 320px' }}>
          N’importe quel site, par son adresse
          <input className="input" placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} />
          {erreur && <span className="field-error">{erreur}</span>}
        </label>
        <label className="field" style={{ flex: '0 1 220px' }}>
          Nom (facultatif)
          <input className="input" value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Trouvé tout seul" />
        </label>
        <button className="btn btn-primary" style={{ alignSelf: 'flex-end', height: 44, padding: '0 24px' }}>
          Ajouter
        </button>
      </form>

      <h2 className="kicker" style={{ marginTop: 8 }}>
        {INTEGRATIONS.relie.label} · iCal, Notion, GitHub, factures CSV
      </h2>
      <p className="small muted" style={{ marginTop: -8 }}>
        {INTEGRATIONS.relie.detail} Toutes les autres apps s’ouvrent dans Capsule, sans que Capsule lise leurs données.
      </p>
      <div className="grid-fill">
        {CONNECTEURS.map((c) => {
          const outilsC = OUTILS.filter((o) => o.connecteur === c.id);
          const connectees = apps.filter((a) => a.connecteur === c.id && a.type === 'connectee');
          const candidate = apps.find((a) => a.type !== 'connectee' && a.type !== 'interne' && outilsC.some((o) => o.id === a.outil));
          return (
            <div key={c.id} className="card card-col" style={{ padding: 18, gap: 10 }}>
              <div className="inline" style={{ flexWrap: 'nowrap', gap: 14 }}>
                <span className="icon-btn" style={{ width: 48, height: 48, flex: '0 0 48px', background: 'var(--sunken)' }}>
                  <Icon name={CATEGORIES[c.categorie].icone} />
                </span>
                <div className="grow">
                  <p className="strong">{c.nom}</p>
                  <p className="small muted">{c.apporte}</p>
                </div>
              </div>
              <p className="small muted">{c.description}</p>
              {connectees.map((a) => (
                <div key={a.id} className="inline" style={{ justifyContent: 'space-between' }}>
                  <span className={`tag${a.synchro_etat === 'erreur' ? ' alerte' : ' soft'}`}>
                    {a.nom} · {a.synchro_etat === 'erreur' ? 'en panne' : a.derniere_synchro ? `synchro ${fmtRelatif(a.derniere_synchro)}` : 'connectée'}
                  </span>
                  <span className="inline" style={{ gap: 6 }}>
                    <button className="btn btn-sm" onClick={() => void synchroniserApp(a).then(recharger)}>
                      Synchroniser
                    </button>
                    <button className="btn btn-sm btn-ghost" onClick={() => void deconnecter(a)}>
                      Déconnecter
                    </button>
                  </span>
                </div>
              ))}
              {connectees.some((a) => a.synchro_etat === 'erreur') && (
                <p className="small alerte-text">{connectees.find((a) => a.synchro_etat === 'erreur')?.synchro_message}</p>
              )}
              <button
                className="btn"
                style={{ alignSelf: 'flex-start' }}
                onClick={async () => {
                  const app = candidate ?? (await creer(outilsC[0] ?? { nom: c.nom, categorie: c.categorie, url: 'https://' }));
                  setConnexion({ app, connecteurId: c.id });
                }}
              >
                {connectees.length ? 'Connecter un autre compte' : candidate ? `Connecter ${candidate.nom}` : 'Connecter'}
              </button>
            </div>
          );
        })}
      </div>

      <h2 className="kicker" style={{ marginTop: 8 }}>
        Capsule · des apps faites maison, qui marchent sans connexion
      </h2>
      <div className="grid-fill">
        {APPS_CAPSULE.map((o) => {
          const app = apps.find((a) => a.outil === o.id);
          return (
            <div key={o.id} className="card card-col" style={{ padding: 18, gap: 10 }}>
              <div className="inline" style={{ flexWrap: 'nowrap', gap: 14 }}>
                <span className="icon-btn" style={{ width: 48, height: 48, flex: '0 0 48px', background: 'var(--soft)', color: 'var(--vt)' }}>
                  <Icon name={CATEGORIES[o.categorie].icone} />
                </span>
                <div className="grow">
                  <p className="strong">{o.nom}</p>
                  <p className="small muted">{DESCRIPTIONS_CAPSULE[o.id] ?? CATEGORIES[o.categorie].noyau}</p>
                </div>
              </div>
              {app ? (
                <button className="btn" style={{ alignSelf: 'flex-start' }} onClick={() => aller(vueInterne(o.url)!)}>
                  Ouvrir
                </button>
              ) : (
                <button
                  className="btn btn-primary"
                  style={{ alignSelf: 'flex-start' }}
                  onClick={async () => {
                    const a = await creer(o);
                    toast({ message: `${a.nom} ajoutée à ton accueil.`, action: { label: 'Ouvrir', run: () => aller(vueInterne(o.url)!) }, duree: 6 });
                  }}
                >
                  Ajouter
                </button>
              )}
            </div>
          );
        })}
      </div>

      <h2 className="kicker" style={{ marginTop: 8 }}>
        {INTEGRATIONS.ouvre.label} · par catégorie
      </h2>
      <p className="small muted" style={{ marginTop: -8 }}>
        {INTEGRATIONS.ouvre.detail} La pastille « relié » signale celles qu’on peut aussi relier à un projet.
      </p>
      <div className="stack-sm">
        {(Object.keys(CATEGORIES) as Categorie[])
          .filter((cat) => cat !== 'web' && OUTILS.some((o) => o.categorie === cat && !o.url.startsWith('capsule://')))
          .map((cat) => (
            <div key={cat} className="card tight inline" style={{ alignItems: 'center' }}>
              <span className="muted" style={{ display: 'flex' }}>
                <Icon name={CATEGORIES[cat].icone} />
              </span>
              <div style={{ flex: '0 0 200px' }}>
                <p className="strong">{CATEGORIES[cat].label}</p>
                <p className="tiny muted">{CATEGORIES[cat].noyau}</p>
              </div>
              <div className="inline grow" style={{ gap: 6 }}>
                {OUTILS.filter((o) => o.categorie === cat && !o.url.startsWith('capsule://')).map((o) => {
                  const installee = apps.some((a) => a.outil === o.id);
                  return (
                    <button
                      key={o.id}
                      className="pill sm"
                      aria-pressed={installee}
                      disabled={installee}
                      style={installee ? { opacity: 1, cursor: 'default' } : undefined}
                      onClick={async () => {
                        if (o.urlADemander) {
                          setUrl('');
                          setNom(o.nom);
                          document.querySelector<HTMLInputElement>('input[placeholder="https://"]')?.focus();
                          toast({ message: `Colle l’adresse de ton ${o.nom} dans le champ du haut.` });
                          return;
                        }
                        const app = await creer(o);
                        toast({ message: `${app.nom} ajoutée.`, action: { label: 'Ouvrir', run: () => ouvrirApp(app.id) }, duree: 6 });
                      }}
                    >
                      {installee ? `${o.nom} · installée` : `+ ${o.nom}`}
                      {integration(o) === 'relie' && <span className="tiny" style={{ marginLeft: 6, color: 'var(--vt)' }}>relié</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
      </div>
      <p className="muted">Pas de logos tiers : chaque app prend une icône Capsule ou un monogramme, pour garder une seule direction artistique.</p>
      {connexion && <ConnecterApp app={connexion.app} connecteurId={connexion.connecteurId} onClose={() => setConnexion(null)} />}
    </div>
  );
}
