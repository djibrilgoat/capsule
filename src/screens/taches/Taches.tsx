import { useState, type KeyboardEvent } from 'react';
import { Icon } from '../../brand/icons';
import type { Tache } from '../../core/models';
import { ajouterTache, changerDuree, changerEcheance, changerPriorite, changerTete, cocher, DUREES, libelleDuree, libellePriorite, lireDuree, ordonner, statutDe, supprimerTache, tailleDe, TAILLES, TETES } from '../../core/taches';
import { FicheTache, initiales } from './FicheTache';
import { Tableau } from './Tableau';
import { ImporterProjet } from '../projets/importer';
import { jouer } from '../../lib/sons';
import { useNoyau } from '../../state/noyau';
import { useUi } from '../../state/ui';

const dateCourte = (j: string) => new Date(`${j}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }).replace('.', '');

/** Une ligne de tâche : case à cocher (la tâche se barre), durée et date en un clic. */
export function LigneTache({ t, actions = true }: { t: Tache; actions?: boolean }) {
  const { recharger, personnes } = useNoyau();
  const [fiche, setFiche] = useState(false);
  const statut = statutDe(t);
  const cases = t.cases ?? [];
  const resp = t.responsable_id ? personnes.find((p) => p.id === t.responsable_id) : null;
  const [date, setDate] = useState(false);
  const [reglage, setReglage] = useState(false);
  const [autre, setAutre] = useState('');

  return (
    <li className={`tache${t.fait ? ' faite' : ''}`}>
      <input
        type="checkbox"
        checked={!!t.fait}
        aria-label={t.fait ? `Décocher « ${t.titre} »` : `Cocher « ${t.titre} »`}
        onChange={() => {
          if (!t.fait) jouer('tick');
          void cocher(t).then(recharger);
        }}
      />
      <button className="tache-titre grow" onClick={() => setFiche(true)} title="Ouvrir la tâche : statut, responsable, cases, fichiers">
        {t.titre}
        {statut === 'en_cours' && <span className="tag soft tache-statut">En cours</span>}
        {statut === 'bloquee' && <span className="tag alerte tache-statut">Bloquée</span>}
        {cases.length > 0 && (
          <span className="tiny muted num tache-cases">
            {cases.filter((c) => c.fait).length}/{cases.length}
          </span>
        )}
      </button>
      {resp && (
        <span className="avatar" title={`Responsable : ${resp.nom}`}>
          {initiales(resp.nom)}
        </span>
      )}
      {actions && !t.fait && (
        <>
          <button
            className={`tache-prio p${t.priorite ?? 2}`}
            title={`Priorité ${libellePriorite(t.priorite ?? 2).toLowerCase()} : clique pour changer`}
            aria-label={`Priorité ${libellePriorite(t.priorite ?? 2).toLowerCase()}, changer`}
            onClick={() => void changerPriorite(t, ((t.priorite ?? 2) % 3) + 1).then(recharger)}
          >
            {libellePriorite(t.priorite ?? 2)}
          </button>
          <button className={`tache-chip${reglage ? ' ouvert' : ''}`} title="Taille et énergie" aria-expanded={reglage} onClick={() => setReglage((r) => !r)}>
            <span className="strong">{TAILLES.find((x) => x.id === tailleDe(t.duree))!.label}</span> · {libelleDuree(t.duree)}
            {t.tete && <span className="tache-tete"> · tête {t.tete}</span>}
          </button>
          {date ? (
            <input
              className="input tache-date"
              type="date"
              autoFocus
              defaultValue={t.echeance ?? ''}
              onBlur={(e) => {
                setDate(false);
                void changerEcheance(t, e.target.value || null).then(recharger);
              }}
              aria-label="À finir avant le"
            />
          ) : (
            <button className={`tache-chip${t.echeance ? ' date' : ''}`} title="À finir avant…" onClick={() => setDate(true)}>
              {t.echeance ? `avant le ${dateCourte(t.echeance)}` : <Icon name="echeance" size={13} />}
            </button>
          )}
        </>
      )}
      {actions && (
        <button className="icon-btn sm tache-suppr" aria-label={`Supprimer « ${t.titre} »`} onClick={() => void supprimerTache(t).then(recharger)}>
          <Icon name="fermer" size={13} />
        </button>
      )}
      {reglage && !t.fait && (
        <div className="tache-reglage" role="group" aria-label="Taille de la tâche">
          <span className="tiny muted">Taille :</span>
          {DUREES.map((m) => (
            <button
              key={m}
              className={`chip${t.duree === m ? ' actif' : ''}`}
              onClick={() => {
                setReglage(false);
                void changerDuree(t, m).then(recharger);
              }}
            >
              {TAILLES.find((x) => x.minutes === m)!.label} · {libelleDuree(m)}
            </button>
          ))}
          <span className="tiny muted">Tête :</span>
          {TETES.map((x) => (
            <button
              key={x.id}
              className={`chip${t.tete === x.id ? ' actif' : ''}`}
              aria-pressed={t.tete === x.id}
              title={x.detail}
              onClick={() => {
                setReglage(false);
                void changerTete(t, t.tete === x.id ? null : x.id).then(recharger);
              }}
            >
              {x.label.replace('Tête ', '')}
            </button>
          ))}
          <input
            className="input tache-autre"
            placeholder="Autre : 45, 1 h 30…"
            value={autre}
            onChange={(e) => setAutre(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              const m = lireDuree(autre);
              if (!m) return;
              setReglage(false);
              setAutre('');
              void changerDuree(t, m).then(recharger);
            }}
            aria-label="Autre durée"
          />
        </div>
      )}
      {fiche && <FicheTache tache={t} onClose={() => setFiche(false)} />}
    </li>
  );
}

/** Champ « Ajouter une tâche » : on tape, Entrée, c'est ajouté. */
export function AjoutTache({ projetId, placeholder = 'Ajouter une tâche' }: { projetId: string | null; placeholder?: string }) {
  const { recharger } = useNoyau();
  const [titre, setTitre] = useState('');
  const ajouter = async (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter' || !titre.trim()) return;
    await ajouterTache(titre, projetId);
    setTitre('');
    await recharger();
  };
  return (
    <label className="tache-ajout">
      <Icon name="plus" size={16} />
      <input className="grow" value={titre} onChange={(e) => setTitre(e.target.value)} onKeyDown={(e) => void ajouter(e)} placeholder={placeholder} aria-label="Nouvelle tâche" />
    </label>
  );
}

/** La carte « À faire » d'un projet. */
export function CarteTaches({ projetId }: { projetId: string }) {
  const { taches, projets, recharger } = useNoyau();
  const { toast } = useUi();
  const [voirFaites, setVoirFaites] = useState(false);
  const [vue, setVue] = useState<'liste' | 'tableau'>(() => (localStorage.getItem('capsule.taches.vue') === 'tableau' ? 'tableau' : 'liste'));
  const [ouverte, setOuverte] = useState<Tache | null>(null);
  const [importer, setImporter] = useState(false);
  const projet = projets.find((p) => p.id === projetId);
  const choisirVue = (v: 'liste' | 'tableau') => {
    setVue(v);
    localStorage.setItem('capsule.taches.vue', v);
  };
  const liste = taches.filter((t) => t.projet_id === projetId);
  const ouvertes = liste.filter((t) => !t.fait);
  const faites = liste.filter((t) => t.fait);

  return (
    <section className="card card-col" aria-labelledby="t-taches" style={{ gap: 6 }}>
      <div className="card-head">
        <h2 id="t-taches" className="kicker">
          Tâches
        </h2>
        {liste.length > 0 && (
          <span className="inline" style={{ gap: 10 }}>
            <span className="segmented" role="group" aria-label="Vue des tâches">
              <button aria-pressed={vue === 'liste'} onClick={() => choisirVue('liste')}>
                Liste
              </button>
              <button aria-pressed={vue === 'tableau'} onClick={() => choisirVue('tableau')}>
                Tableau
              </button>
            </span>
            <span className="tiny muted num">
              {faites.length} sur {liste.length}
            </span>
            {ouvertes.length > 1 && vue === 'liste' && (
              <button
                className="btn btn-ghost btn-sm"
                title="Range les tâches : l’urgent d’abord, puis la priorité, la date, et le plus rapide"
                onClick={() =>
                  void ordonner(projetId, projets).then(async () => {
                    await recharger();
                    jouer('tick');
                    toast({ message: 'Tâches rangées : l’urgent, puis la priorité, la date, et le plus rapide.', son: null });
                  })
                }
              >
                <Icon name="synchro" size={14} /> Ordonner
              </button>
            )}
          </span>
        )}
      </div>
      {vue === 'tableau' && liste.length > 0 ? (
        <Tableau taches={liste} onOuvrir={setOuverte} />
      ) : (
        <ul className="taches">
          {ouvertes.map((t) => (
            <LigneTache key={t.id} t={t} />
          ))}
        </ul>
      )}
      {ouverte && <FicheTache tache={liste.find((t) => t.id === ouverte.id) ?? ouverte} onClose={() => setOuverte(null)} />}
      <div className="inline" style={{ flexWrap: 'nowrap' }}>
        <div className="grow">
          <AjoutTache projetId={projetId} placeholder={liste.length ? 'Ajouter une tâche' : 'Première tâche du projet'} />
        </div>
        <button className="btn btn-ghost btn-sm" title="Importer une liste de tâches (CSV)" onClick={() => setImporter(true)}>
          <Icon name="telecharger" size={14} /> Importer
        </button>
      </div>
      {importer && projet && <ImporterProjet projet={projet} onClose={() => setImporter(false)} />}
      {faites.length > 0 && vue === 'liste' && (
        <>
          <button className="btn-link tiny" style={{ alignSelf: 'flex-start' }} onClick={() => setVoirFaites((v) => !v)}>
            {voirFaites ? 'Masquer' : 'Voir'} {faites.length === 1 ? 'la tâche faite' : `les ${faites.length} tâches faites`}
          </button>
          {voirFaites && (
            <ul className="taches">
              {faites.map((t) => (
                <LigneTache key={t.id} t={t} />
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
