/** Une prochaine action par personne, mise en avant dans Aujourd'hui. */
import { useMemo, useState } from 'react';
import { Icon } from '../../brand/icons';
import type { Tache } from '../../core/models';
import { changerStatut, cocher, prochainesActions, statutDe } from '../../core/taches';
import { jouer } from '../../lib/sons';
import { useNoyau } from '../../state/noyau';
import { useUi } from '../../state/ui';
import { FicheTache, initiales } from './FicheTache';

export function ProchainesActions() {
  const { taches, projets, personnes, recharger } = useNoyau();
  const { aller } = useUi();
  const [ouverte, setOuverte] = useState<Tache | null>(null);
  const actions = useMemo(() => prochainesActions(taches, projets, personnes), [taches, projets, personnes]);
  if (!actions.length) return null;
  const moi = actions.find((a) => !a.personne);
  const autres = actions.filter((a) => a.personne);

  return (
    <section className="card card-col prochaines" aria-labelledby="t-prochaines" data-visite="prochaine">
      <div className="card-head">
        <h2 id="t-prochaines" className="kicker">
          {actions.length > 1 ? 'Prochaines actions' : 'Prochaine action'}
        </h2>
      </div>
      {moi && (
        <div className="prochaine-moi">
          <input
            type="checkbox"
            aria-label={`Cocher « ${moi.tache.titre} »`}
            onChange={() => {
              jouer('tick');
              void cocher(moi.tache, true).then(recharger);
            }}
          />
          <button className="grow prochaine-titre" onClick={() => setOuverte(moi.tache)}>
            <span className="strong">{moi.tache.titre}</span>
            <span className="tiny muted">
              {projets.find((p) => p.id === moi.tache.projet_id)?.nom ?? 'Sans projet'}
              {statutDe(moi.tache) === 'en_cours' ? ' · en cours' : ''}
            </span>
          </button>
          {statutDe(moi.tache) === 'a_faire' && (
            <button className="btn btn-sm" onClick={() => void changerStatut(moi.tache, 'en_cours').then(recharger)}>
              Je m’y mets
            </button>
          )}
        </div>
      )}
      {autres.map((a) => {
        const projet = projets.find((p) => p.id === a.tache.projet_id);
        return (
          <div key={a.personne!.id} className="row">
            <span className="avatar">{initiales(a.personne!.nom)}</span>
            <button className="grow" style={{ border: 0, background: 'transparent', textAlign: 'left', padding: 0, minWidth: 0 }} onClick={() => setOuverte(a.tache)}>
              <span className="ellipsis" style={{ display: 'block', fontWeight: 500 }}>
                {a.tache.titre}
              </span>
              <span className="tiny muted">{[a.personne!.nom, projet?.nom].filter(Boolean).join(' · ')}</span>
            </button>
            {projet && (
              <button className="icon-btn sm" aria-label={`Ouvrir le projet ${projet.nom}`} onClick={() => aller('constellation', { projetId: projet.id })}>
                <Icon name="chevronDroite" size={14} />
              </button>
            )}
          </div>
        );
      })}
      {ouverte && <FicheTache tache={taches.find((t) => t.id === ouverte.id) ?? ouverte} onClose={() => setOuverte(null)} />}
    </section>
  );
}
