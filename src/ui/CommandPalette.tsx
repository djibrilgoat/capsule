import { vueInterne } from '../core/catalogue';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../brand/icons';
import { GROUPES, rechercher, type Resultat } from '../core/recherche';
import { ajouterTache } from '../core/taches';
import { useNoyau } from '../state/noyau';
import { useOverlay, useUi, type Vue } from '../state/ui';

/** Recherche globale ⌘K dans le Noyau : apps, projets, personnes, documents, échéances. */
export function CommandPalette() {
  const { palette, setPalette } = useUi();
  if (!palette) return null;
  return <Palette onClose={() => setPalette(false)} />;
}

function Palette({ onClose }: { onClose: () => void }) {
  useOverlay(true);
  const n = useNoyau();
  const { aller, accueil, ouvrirApp, toast } = useUi();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const liste = useRef<HTMLDivElement>(null);

  const res = useMemo(
    () =>
      rechercher(q, {
        apps: n.apps,
        projets: n.projets,
        personnes: n.personnes,
        documents: n.documents,
        echeances: n.echeances,
        objectifs: n.objectifs,
        liens: n.liens,
        espaces: n.espaces,
      }),
    [q, n],
  );

  useEffect(() => {
    input.current?.focus();
  }, []);
  useEffect(() => setSel(0), [q]);
  useEffect(() => {
    liste.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [sel]);

  // « tâche : appeler la CAF » ajoute une tâche hors projet, sans quitter ce qu'on fait.
  const tacheRapide = q.match(/^\s*t[âa]che\s*:\s*(.+)$/i)?.[1]?.trim() ?? null;
  async function ajouterTacheRapide() {
    if (!tacheRapide) return;
    await ajouterTache(tacheRapide, null);
    await n.recharger();
    toast({ message: `Tâche ajoutée : « ${tacheRapide} ». Elle arrive dans ton plan du jour.` });
    onClose();
  }

  function choisir(r: Resultat) {
    onClose();
    switch (r.genre) {
      case 'vue':
        if (r.id === 'accueil') accueil();
        else aller(r.id as Vue);
        break;
      case 'app': {
        const a = n.apps.find((x) => x.id === r.id);
        const v = vueInterne(a?.url);
        if (v) aller(v);
        else ouvrirApp(r.id);
        break;
      }
      case 'projet':
        aller('constellation', { projetId: r.id });
        break;
      case 'objectif':
        aller('objectifs');
        break;
      case 'personne': {
        const pp = n.projetPersonnes.find((x) => x.personne_id === r.id);
        aller('constellation', { projetId: pp?.projet_id ?? null });
        break;
      }
      case 'document': {
        const d = n.documents.find((x) => x.id === r.id);
        aller('constellation', { projetId: d?.projet_id ?? null });
        break;
      }
      case 'echeance': {
        const e = n.echeances.find((x) => x.id === r.id);
        if (e?.projet_id) aller('constellation', { projetId: e.projet_id });
        else aller('orbite');
        break;
      }
      case 'lien': {
        const l = n.liens.find((x) => x.id === r.id);
        if (l?.app_id) ouvrirApp(l.app_id, l.url);
        else if (l?.projet_id) aller('constellation', { projetId: l.projet_id });
        break;
      }
    }
  }

  let dernierGroupe = '';
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()} style={{ paddingTop: '12vh' }}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Recherche globale">
        <div className="palette-input">
          <Icon name="recherche" size={20} />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Rechercher… ou « tâche : appeler la CAF » pour en ajouter une"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-liste"
            aria-activedescendant={res[sel] ? `pal-${res[sel].genre}-${res[sel].id}` : undefined}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSel((s) => Math.min(res.length - 1, s + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSel((s) => Math.max(0, s - 1));
              } else if (e.key === 'Enter' && tacheRapide) {
                e.preventDefault();
                void ajouterTacheRapide();
              } else if (e.key === 'Enter' && res[sel]) {
                e.preventDefault();
                choisir(res[sel]);
              } else if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
              }
            }}
          />
          <kbd className="kbd-key">Échap</kbd>
        </div>
        <div className="palette-list" id="palette-liste" role="listbox" ref={liste}>
          {tacheRapide && (
            <button className="palette-item" onClick={() => void ajouterTacheRapide()}>
              <Icon name="plus" size={18} />
              <span className="grow">Ajouter la tâche « {tacheRapide} »</span>
              <kbd className="kbd-key">Entrée</kbd>
            </button>
          )}
          {res.map((r, i) => {
            const groupe = GROUPES[r.genre];
            const titre = groupe !== dernierGroupe ? groupe : null;
            dernierGroupe = groupe;
            return (
              <div key={`${r.genre}-${r.id}`}>
                {titre && <p className="kicker palette-group">{titre}</p>}
                <button
                  id={`pal-${r.genre}-${r.id}`}
                  role="option"
                  aria-selected={i === sel}
                  className="palette-item"
                  onMouseEnter={() => setSel(i)}
                  onClick={() => choisir(r)}
                >
                  <span className="ico">
                    <Icon name={r.icone} size={20} />
                  </span>
                  <span className="grow">
                    <span className="ellipsis" style={{ display: 'block', fontWeight: 500 }}>
                      {r.titre}
                    </span>
                    <span className="tiny muted ellipsis" style={{ display: 'block' }}>
                      {r.sous}
                    </span>
                  </span>
                  {i === sel && <Icon name="chevronDroite" size={16} />}
                </button>
              </div>
            );
          })}
          {res.length === 0 && <p className="muted" style={{ padding: 16 }}>Rien trouvé pour « {q} ».</p>}
        </div>
      </div>
    </div>
  );
}
