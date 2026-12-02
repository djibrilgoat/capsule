import { useState, type KeyboardEvent } from 'react';
import { Icon } from '../../brand/icons';
import type { Tache } from '../../core/models';
import { ajouterTache, changerDuree, changerEcheance, changerPriorite, cocher, DUREES, libelleDuree, libellePriorite, lireDuree, ordonner, renommer, supprimerTache } from '../../core/taches';
import { jouer } from '../../lib/sons';
import { useNoyau } from '../../state/noyau';
import { useUi } from '../../state/ui';

const dateCourte = (j: string) => new Date(`${j}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }).replace('.', '');

/** Une ligne de tâche : case à cocher (la tâche se barre), durée et date en un clic. */
export function LigneTache({ t, actions = true }: { t: Tache; actions?: boolean }) {
  const { recharger } = useNoyau();
  const [edition, setEdition] = useState(false);
  const [titre, setTitre] = useState(t.titre);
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
      {edition ? (
        <input
          className="input tache-edition"
          autoFocus
          value={titre}
          onChange={(e) => setTitre(e.target.value)}
          onBlur={() => {
            setEdition(false);
            void renommer(t, titre).then(recharger);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
            if (e.key === 'Escape') {
              setTitre(t.titre);
              setEdition(false);
            }
          }}
          aria-label="Titre de la tâche"
        />
      ) : (
        <span className="tache-titre grow" onDoubleClick={() => !t.fait && setEdition(true)} title={t.fait ? undefined : 'Double-clic pour renommer'}>
          {t.titre}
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
          <button className={`tache-chip${reglage ? ' ouvert' : ''}`} title="Durée estimée" aria-expanded={reglage} onClick={() => setReglage((r) => !r)}>
            {libelleDuree(t.duree)}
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
        <div className="tache-reglage" role="group" aria-label="Durée de la tâche">
          <span className="tiny muted">Durée :</span>
          {DUREES.map((m) => (
            <button
              key={m}
              className={`chip${t.duree === m ? ' actif' : ''}`}
              onClick={() => {
                setReglage(false);
                void changerDuree(t, m).then(recharger);
              }}
            >
              {libelleDuree(m)}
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
    </li>
  );
}

/** Champ « Ajouter une tâche » : on tape, Entrée, c'est ajouté. */
export function AjoutTache({ projetId, placeholder = 'Ajouter une tâche, puis Entrée' }: { projetId: string | null; placeholder?: string }) {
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
  const liste = taches.filter((t) => t.projet_id === projetId);
  const ouvertes = liste.filter((t) => !t.fait);
  const faites = liste.filter((t) => t.fait);

  return (
    <section className="card card-col" aria-labelledby="t-taches" style={{ gap: 6 }}>
      <div className="card-head">
        <h2 id="t-taches" className="kicker">
          À faire
        </h2>
        {liste.length > 0 && (
          <span className="inline" style={{ gap: 10 }}>
            <span className="tiny muted num">
              {faites.length} sur {liste.length}
            </span>
            {ouvertes.length > 1 && (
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
      <ul className="taches">
        {ouvertes.map((t) => (
          <LigneTache key={t.id} t={t} />
        ))}
      </ul>
      <AjoutTache projetId={projetId} placeholder={liste.length ? 'Ajouter une tâche, puis Entrée' : 'Première tâche du projet, puis Entrée'} />
      {faites.length > 0 && (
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
      {liste.length > 0 && <p className="tiny muted">Capsule les place toute seule dans ton plan du jour, sur l’Orbite.</p>}
    </section>
  );
}
