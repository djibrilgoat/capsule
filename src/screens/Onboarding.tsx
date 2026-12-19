import { useEffect, useMemo, useState } from 'react';
import { Icon } from '../brand/icons';
import { Symbole } from '../brand/Logo';
import { BarreFenetre } from '../ui/kit';
import { CATEGORIES, OUTIL_PAR_DEFAUT, categoriesPour, outilsDe, type Categorie } from '../core/catalogue';
import type { Espace, ProfilId, User } from '../core/models';
import { creerObjectifs, installerApps, objectifsProposes, type ChoixOutil } from '../core/onboarding';
import { list } from '../core/repo';

/**
 * Capsule installe des catégories d'apps ; tu choisis ton outil dans chacune, ou tu passes.
 * Critère : arriver sur l'accueil en moins de 2 minutes, Espaces déjà créés.
 */
export function Onboarding({ user, profils, onDone }: { user: User; profils: ProfilId[]; onDone: () => void }) {
  const [espaces, setEspaces] = useState<Espace[]>([]);
  const categories = useMemo(() => categoriesPour(profils), [profils]);
  const [choix, setChoix] = useState<Record<string, string | null>>(() =>
    Object.fromEntries(categories.map((c) => [c, OUTIL_PAR_DEFAUT[c] ?? outilsDe(c)[0]?.id ?? null])),
  );
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [objChoisis, setObjChoisis] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void list('espaces', '', [], 'ordre ASC').then((e) => {
      setEspaces(e);
      setObjChoisis(Object.fromEntries(objectifsProposes(e).map((o) => [o.cle, true])));
    });
  }, []);

  const proposes = useMemo(() => objectifsProposes(espaces), [espaces]);

  async function terminer() {
    setBusy(true);
    const c: ChoixOutil[] = categories.map((cat) => ({ categorie: cat, outilId: choix[cat] ?? null, url: urls[cat] }));
    await installerApps(c, profils, espaces);
    await creerObjectifs(proposes.filter((o) => objChoisis[o.cle]).map(({ cle: _cle, ...o }) => o));
    onDone();
  }

  return (
    <div className="auth" data-theme="nuit" style={{ alignItems: 'flex-start' }}>
      <BarreFenetre />
      <div className="auth-card" style={{ width: 760 }}>
        <div className="inline" style={{ gap: 16, flexWrap: 'nowrap' }}>
          <Symbole size={56} ink="#F4F4EF" />
          <div>
            <p className="kicker">Bienvenue, {user.prenom}</p>
            <h1 className="display" style={{ fontSize: 40, marginTop: 4 }}>
              Choisis tes outils
            </h1>
          </div>
        </div>
        <p className="muted">
          Tes projets se trient déjà par {espaces.map((e) => e.nom).join(', ')}. Pour chaque catégorie, choisis l’outil que tu utilises, ou
          passe. Tout se change ensuite dans Réglages.
        </p>

        <div>
          {categories.map((cat) => (
            <LigneCategorie
              key={cat}
              categorie={cat}
              valeur={choix[cat] ?? null}
              onChange={(v) => setChoix((c) => ({ ...c, [cat]: v }))}
              url={urls[cat] ?? ''}
              onUrl={(u) => setUrls((x) => ({ ...x, [cat]: u }))}
            />
          ))}
        </div>

        {proposes.length > 0 && (
          <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <legend className="kicker" style={{ padding: 0, marginBottom: 10 }}>
              Premiers objectifs proposés
            </legend>
            {proposes.map((o) => (
              <label key={o.cle} className="choix" style={{ borderRadius: 20 }}>
                <input type="checkbox" checked={!!objChoisis[o.cle]} onChange={(e) => setObjChoisis((x) => ({ ...x, [o.cle]: e.target.checked }))} />
                <span>
                  <span className="choix-label">{o.nom}</span>
                  <span className="tiny muted">
                    {espaces.find((e) => e.id === o.espace_id)?.nom} ·{' '}
                    {o.mode === 'auto' ? 'avance tout seul avec tes factures' : o.mode === 'minuteur' ? 'compté par le minuteur' : o.mode === 'etapes' ? 'des étapes à cocher' : 'tu fais avancer la jauge'}
                  </span>
                </span>
              </label>
            ))}
          </fieldset>
        )}

        <button className="btn btn-primary btn-lg" onClick={terminer} disabled={busy}>
          {busy ? 'Installation…' : 'Ouvrir ma capsule'}
        </button>
      </div>
    </div>
  );
}

function LigneCategorie({
  categorie,
  valeur,
  onChange,
  url,
  onUrl,
}: {
  categorie: Categorie;
  valeur: string | null;
  onChange: (v: string | null) => void;
  url: string;
  onUrl: (u: string) => void;
}) {
  const c = CATEGORIES[categorie];
  const outils = outilsDe(categorie);
  const sel = outils.find((o) => o.id === valeur);
  return (
    <div className="outil-row">
      <div className="inline" style={{ flexWrap: 'nowrap', paddingTop: 6 }}>
        <span className="muted" style={{ display: 'flex' }}>
          <Icon name={c.icone} size={20} />
        </span>
        <span className="strong">{c.label}</span>
      </div>
      <div className="stack-sm">
        <div role="radiogroup" aria-label={c.label} className="inline" style={{ gap: 6 }}>
          {outils.map((o) => (
            <button key={o.id} type="button" role="radio" aria-checked={valeur === o.id} aria-pressed={valeur === o.id} className="pill sm" onClick={() => onChange(o.id)}>
              {o.nom}
            </button>
          ))}
          <button type="button" role="radio" aria-checked={valeur === null} aria-pressed={valeur === null} className="pill sm" onClick={() => onChange(null)}>
            Passer
          </button>
        </div>
        {sel?.urlADemander && (
          <input className="input" placeholder={`Adresse de ton ${sel.nom} (https://…)`} value={url} onChange={(e) => onUrl(e.target.value)} aria-label={`Adresse de ${sel.nom}`} />
        )}
      </div>
    </div>
  );
}
