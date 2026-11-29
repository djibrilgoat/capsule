import { useEffect, useState } from 'react';
import { Icon } from '../brand/icons';
import { progression } from '../core/objectifs';
import { fmtJourCourt, fmtHeure } from '../lib/dates';
import { fmtNombre } from '../lib/format';
import { useNoyau } from '../state/noyau';
import { useUi } from '../state/ui';
import { Gauge, PageHead } from '../ui/kit';

/** Minuteur de révisions intégré : chaque séance fait avancer les objectifs « minuteur ». */
export function Minuteur() {
  const { objectifs, sessions, contexte } = useNoyau();
  const { minuteur, demarrerMinuteur, arreterMinuteur, toast } = useUi();
  const cibles = objectifs.filter((o) => o.mode === 'minuteur');
  const [objectifId, setObjectifId] = useState<string>(minuteur.objectifId ?? cibles[0]?.id ?? '');
  const [duree, setDuree] = useState<number | null>(minuteur.cible ?? 25);
  const [, tick] = useState(0);

  useEffect(() => {
    if (!minuteur.depuis) return;
    const t = setInterval(() => tick((x) => x + 1), 250);
    return () => clearInterval(t);
  }, [minuteur.depuis]);

  const ecoule = minuteur.depuis ? Math.floor((Date.now() - minuteur.depuis) / 1000) : 0;
  const total = (minuteur.depuis ? minuteur.cible : duree) ?? null;
  const affiche = total ? Math.max(0, total * 60 - ecoule) : ecoule;
  const fini = !!minuteur.depuis && !!total && ecoule >= total * 60;

  useEffect(() => {
    if (fini) {
      void arreterMinuteur().then((m) => toast({ message: `Séance terminée : ${fmtNombre(m, 0)} minutes comptées. Fais une pause de 5 minutes.`, duree: 6 }));
    }
  }, [fini, arreterMinuteur, toast]);

  const mm = String(Math.floor(affiche / 60)).padStart(2, '0');
  const ss = String(affiche % 60).padStart(2, '0');
  const o = objectifs.find((x) => x.id === (minuteur.depuis ? minuteur.objectifId : objectifId));
  const pr = o ? progression(o, contexte) : null;

  return (
    <div className="page stack" style={{ maxWidth: 880 }}>
      <PageHead kicker="Révisions" titre="Minuteur" />
      <section className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24, padding: 40 }}>
        <p className="chrono" aria-live="off" aria-label={`${mm} minutes ${ss} secondes`}>
          {mm}:{ss}
        </p>
        {!minuteur.depuis && (
          <div className="inline" style={{ justifyContent: 'center' }}>
            <div className="segmented" role="group" aria-label="Durée">
              {[25, 50, null].map((d) => (
                <button key={String(d)} aria-pressed={duree === d} onClick={() => setDuree(d)} style={duree === d ? { background: 'var(--ink)', color: 'var(--bg)' } : undefined}>
                  {d ? `${d} min` : 'Libre'}
                </button>
              ))}
            </div>
            <select className="select" style={{ width: 280, height: 40 }} value={objectifId} onChange={(e) => setObjectifId(e.target.value)} aria-label="Objectif">
              <option value="">Sans objectif</option>
              {cibles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nom}
                </option>
              ))}
            </select>
          </div>
        )}
        {minuteur.depuis ? (
          <button
            className="btn btn-lg"
            onClick={() =>
              void arreterMinuteur().then((m) =>
                toast({ message: m >= 1 ? `${fmtNombre(m, 0)} minutes comptées.` : 'Séance trop courte : rien n’est compté.' }),
              )
            }
          >
            <Icon name="stop" size={18} />
            Arrêter et compter
          </button>
        ) : (
          <button className="btn btn-primary btn-lg" onClick={() => demarrerMinuteur(objectifId || null, duree)}>
            <Icon name="lecture" size={18} />
            Démarrer
          </button>
        )}
        {o && pr && (
          <div style={{ width: '100%', maxWidth: 420 }} className="stack-sm">
            <div className="inline" style={{ justifyContent: 'space-between' }}>
              <span className="strong">{o.nom}</span>
              <span className="num muted">{pr.valeurLabel}</span>
            </div>
            <Gauge pct={pr.pct} label={o.nom} />
            <p className="small muted">{pr.projection.texte}</p>
          </div>
        )}
        {cibles.length === 0 && <p className="small muted">Crée un objectif en mode Minuteur pour que tes heures comptent.</p>}
      </section>
      <section className="card card-col" style={{ gap: 0 }}>
        <h2 className="kicker" style={{ marginBottom: 8 }}>
          Dernières séances
        </h2>
        {sessions.slice(0, 8).map((s) => (
          <div key={s.id} className="row">
            <span className="grow">{fmtJourCourt(s.debut)} · {fmtHeure(s.debut)}</span>
            <span className="small muted">{objectifs.find((x) => x.id === s.objectif_id)?.nom ?? 'Sans objectif'}</span>
            <span className="num strong">{fmtNombre(s.minutes, 0)} min</span>
          </div>
        ))}
        {sessions.length === 0 && <p className="muted">Aucune séance pour l’instant.</p>}
      </section>
    </div>
  );
}
