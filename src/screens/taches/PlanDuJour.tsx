import { useEffect, useMemo, useState } from 'react';
import { Icon } from '../../brand/icons';
import type { Tache } from '../../core/models';
import { heure, jourLocal, lienGoogleAgenda, PLAN_DEFAUT, planifier, type Bloc, type Plan, type ReglagesPlan } from '../../core/plan';
import { cocher, ecrireReglagesPlan, libelleDuree, lireReglagesPlan, reporter } from '../../core/taches';
import { jouer } from '../../lib/sons';
import { openExternal } from '../../platform';
import { useNoyau } from '../../state/noyau';
import { useUi } from '../../state/ui';
import { Modal } from '../../ui/kit';
import { AjoutTache, LigneTache } from './Taches';

const nomJour = (j: string, aujourdhui: string) => {
  if (j === aujourdhui) return 'Aujourd’hui';
  const d = new Date(`${j}T12:00:00`);
  const demain = new Date(`${aujourdhui}T12:00:00`);
  demain.setDate(demain.getDate() + 1);
  if (jourLocal(demain) === j) return 'Demain';
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' }).replace('.', '');
};
const dateCourte = (j: string) => new Date(`${j}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

function usePlan(): { plan: Plan; reglages: ReglagesPlan; setReglages: (r: ReglagesPlan) => void; maintenant: Date } {
  const { taches, projets, echeances } = useNoyau();
  const [reglages, setR] = useState<ReglagesPlan>(PLAN_DEFAUT);
  const [maintenant, setMaintenant] = useState(() => new Date());
  useEffect(() => {
    void lireReglagesPlan().then(setR);
    // Le plan se recale toutes les 5 minutes : un bloc passé laisse la place au suivant.
    const t = setInterval(() => setMaintenant(new Date()), 5 * 60_000);
    return () => clearInterval(t);
  }, []);
  const plan = useMemo(() => planifier(taches, projets, echeances, maintenant, reglages), [taches, projets, echeances, maintenant, reglages]);
  const setReglages = (r: ReglagesPlan) => {
    setR(r);
    void ecrireReglagesPlan(r);
  };
  return { plan, reglages, setReglages, maintenant };
}

/** Un bloc du plan : l'heure, la tâche, et ce qu'on peut en faire. */
function LigneBloc({ b, compact = false }: { b: Bloc; compact?: boolean }) {
  const { projets, taches, recharger } = useNoyau();
  const { aller, demarrerMinuteur, toast } = useUi();
  const p = projets.find((x) => x.id === b.tache.projet_id);
  const ouvertes = taches.filter((t) => !t.fait).length;
  return (
    <li className="bloc">
      <span className="bloc-heure num">
        {heure(b.debut)}
        <span className="tiny muted">jusqu’à {heure(b.fin)}</span>
      </span>
      <input
        type="checkbox"
        aria-label={`Cocher « ${b.tache.titre} »`}
        onChange={() => {
          jouer(ouvertes <= 1 ? 'succes' : 'tick');
          void cocher(b.tache, true).then(recharger);
        }}
      />
      <span className="grow bloc-titre">
        <span className="strong">{b.tache.titre}</span>
        {p && (
          <button className="btn-link tiny bloc-projet" onClick={() => aller('constellation', { projetId: p.id })}>
            {p.nom}
          </button>
        )}
      </span>
      {!compact && (
        <span className="bloc-actions">
          <button
            className="icon-btn sm"
            title={`Lancer le minuteur (${libelleDuree(b.tache.duree)})`}
            aria-label={`Lancer le minuteur pour « ${b.tache.titre} »`}
            onClick={() => {
              demarrerMinuteur(null, b.tache.duree);
              aller('minuteur');
            }}
          >
            <Icon name="lecture" size={15} />
          </button>
          <button className="icon-btn sm" title="Ajouter à Google Agenda" aria-label={`Ajouter « ${b.tache.titre} » à Google Agenda`} onClick={() => void openExternal(lienGoogleAgenda(b, p))}>
            <Icon name="agenda" size={15} />
          </button>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() =>
              void reporter(b.tache).then(async () => {
                await recharger();
                toast({ message: `« ${b.tache.titre} » attend demain. Capsule refait le plan.`, son: null });
              })
            }
          >
            Pas aujourd’hui
          </button>
        </span>
      )}
    </li>
  );
}

/** La première carte de l'Orbite : ton plan du jour, bien visible. */
export function PlanDuJour() {
  const { taches, projets } = useNoyau();
  const { plan, reglages, setReglages, maintenant } = usePlan();
  const [semaine, setSemaine] = useState(false);
  const aujourdhui = jourLocal(maintenant);
  const jour = plan.jours[0];
  const faitesAujourdhui = taches.filter((t) => t.fait && t.fait_le && jourLocal(new Date(t.fait_le)) === aujourdhui);
  const ouvertes = taches.filter((t) => !t.fait);
  const nomProjet = (t: Tache) => projets.find((p) => p.id === t.projet_id)?.nom;

  return (
    <section className="card card-col plan-jour" aria-labelledby="t-plan-jour">
      <div className="card-head">
        <div>
          <h2 id="t-plan-jour" className="kicker">
            Ton plan du jour
          </h2>
          <p className="tiny muted" style={{ marginTop: 4 }}>
            {dateCourte(aujourdhui)}
            {faitesAujourdhui.length > 0 && ` · ${faitesAujourdhui.length} ${faitesAujourdhui.length > 1 ? 'tâches faites' : 'tâche faite'} aujourd’hui`}
          </p>
        </div>
        <button className="btn btn-sm" onClick={() => setSemaine(true)}>
          Voir la semaine
        </button>
      </div>

      {(plan.enRetard.length > 0 || plan.neRentrePas.length > 0) && (
        <div className="plan-alertes">
          {plan.enRetard.slice(0, 2).map((t) => (
            <p key={t.id} className="small">
              <Icon name="alerte" size={14} /> <b>En retard</b> : {t.titre}
              {nomProjet(t) ? ` (${nomProjet(t)})` : ''}
            </p>
          ))}
          {plan.neRentrePas.slice(0, 2).map(({ tache, limite }) => (
            <p key={tache.id} className="small">
              <Icon name="alerte" size={14} /> <b>Ça ne rentre pas avant le {new Date(`${limite}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</b> : {tache.titre}. Libère un créneau ou décale une
              autre tâche.
            </p>
          ))}
        </div>
      )}

      {jour.blocs.length > 0 ? (
        <ul className="blocs">
          {jour.blocs.map((b) => (
            <LigneBloc key={b.tache.id} b={b} />
          ))}
        </ul>
      ) : ouvertes.length ? (
        <p className="muted">{maintenant.getHours() * 60 >= reglages.fin - 30 ? 'Ta journée est finie. La suite est prévue pour demain.' : 'Plus de créneau libre aujourd’hui. La suite est prévue pour demain.'}</p>
      ) : (
        <p className="muted">Pas encore de tâche. Ajoute-en une ici, ou dans un projet : Capsule les placera dans tes trous de la journée.</p>
      )}

      {jour.sansCreneau.length > 0 && (
        <p className="small muted">
          Aussi pour aujourd’hui, sans créneau libre : {jour.sansCreneau.map((t) => t.titre).join(', ')}.
        </p>
      )}

      {faitesAujourdhui.length > 0 && (
        <ul className="taches">
          {faitesAujourdhui.map((t) => (
            <LigneTache key={t.id} t={t} actions={false} />
          ))}
        </ul>
      )}

      <AjoutTache projetId={null} placeholder="Une tâche hors projet (« Appeler la CAF »), puis Entrée" />

      {semaine && <Semaine plan={plan} reglages={reglages} setReglages={setReglages} aujourdhui={aujourdhui} onClose={() => setSemaine(false)} />}
    </section>
  );
}

const HEURES = Array.from({ length: 25 }, (_, i) => i);

function Semaine({ plan, reglages, setReglages, aujourdhui, onClose }: { plan: Plan; reglages: ReglagesPlan; setReglages: (r: ReglagesPlan) => void; aujourdhui: string; onClose: () => void }) {
  return (
    <Modal titre="Ta semaine" kicker="Le plan des 7 prochains jours" onClose={onClose} wide>
      <div className="inline small muted" style={{ gap: 8 }}>
        Mes heures possibles : de
        <select className="select select-petit" value={reglages.debut / 60} onChange={(e) => setReglages({ ...reglages, debut: Number(e.target.value) * 60 })} aria-label="Début de journée">
          {HEURES.slice(5, 14).map((h) => (
            <option key={h} value={h}>
              {h} h
            </option>
          ))}
        </select>
        à
        <select className="select select-petit" value={reglages.fin / 60} onChange={(e) => setReglages({ ...reglages, fin: Number(e.target.value) * 60 })} aria-label="Fin de journée">
          {HEURES.slice(15, 25).map((h) => (
            <option key={h} value={h}>
              {h} h
            </option>
          ))}
        </select>
        · au plus
        <select className="select select-petit" value={reglages.maxBlocs} onChange={(e) => setReglages({ ...reglages, maxBlocs: Number(e.target.value) })} aria-label="Blocs par jour au plus">
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
        blocs par jour
      </div>
      <div className="semaine">
        {plan.jours.map((j) => (
          <section key={j.jour} className="semaine-jour" aria-label={nomJour(j.jour, aujourdhui)}>
            <h3 className="kicker">{nomJour(j.jour, aujourdhui)}</h3>
            {j.blocs.length ? (
              <ul className="blocs">
                {j.blocs.map((b) => (
                  <LigneBloc key={b.tache.id} b={b} compact />
                ))}
              </ul>
            ) : (
              <p className="tiny muted">Libre</p>
            )}
            {j.sansCreneau.length > 0 && <p className="tiny" style={{ color: 'var(--alerte)' }}>Sans créneau : {j.sansCreneau.map((t) => t.titre).join(', ')}</p>}
          </section>
        ))}
      </div>
      <p className="tiny muted">Capsule ne place rien pendant tes cours, réunions et heures de travail de ton agenda. Une tâche non cochée le soir est replacée toute seule.</p>
    </Modal>
  );
}
