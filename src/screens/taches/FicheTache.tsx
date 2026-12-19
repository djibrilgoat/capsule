/** Le détail d'une tâche : statut, responsable, dates, description, cases à cocher et fichiers. */
import { useState } from 'react';
import { Icon } from '../../brand/icons';
import type { CaseTache, Personne, StatutTache, Tache, Tete } from '../../core/models';
import { changerCases, changerStatut, libelleDuree, modifierTache, PRIORITES, STATUTS, statutDe, supprimerTache, tailleDe, TAILLES, TETES } from '../../core/taches';
import { restore } from '../../core/repo';
import { useNoyau } from '../../state/noyau';
import { useUi } from '../../state/ui';
import { Field, Modal } from '../../ui/kit';
import { Aide } from '../../ui/Aide';
import { ListeFichiers } from '../projets/memoire';

/** L'Équipage d'un projet : les personnes qui y sont reliées. */
export function equipage(projetId: string | null, personnes: Personne[], liens: { projet_id: string; personne_id: string }[]): Personne[] {
  if (!projetId) return [];
  const ids = new Set(liens.filter((l) => l.projet_id === projetId).map((l) => l.personne_id));
  return personnes.filter((p) => ids.has(p.id));
}

export const initiales = (nom: string) =>
  nom
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((m) => m[0]!.toUpperCase())
    .join('');

export function FicheTache({ tache, onClose }: { tache: Tache; onClose: () => void }) {
  const { personnes, projetPersonnes, projets, recharger } = useNoyau();
  const { toast } = useUi();
  const equipe = equipage(tache.projet_id, personnes, projetPersonnes);
  const projet = projets.find((p) => p.id === tache.projet_id);
  const [titre, setTitre] = useState(tache.titre);
  const [statut, setStatut] = useState<StatutTache>(statutDe(tache));
  const [responsable, setResponsable] = useState(tache.responsable_id ?? '');
  const [debut, setDebut] = useState(tache.debut ?? '');
  const [echeance, setEcheance] = useState(tache.echeance ?? '');
  const [description, setDescription] = useState(tache.description ?? '');
  const [priorite, setPriorite] = useState(tache.priorite ?? 2);
  const [duree, setDuree] = useState(tache.duree || 60);
  const [tete, setTete] = useState<Tete | null>(tache.tete ?? null);
  const [cases, setCases] = useState<CaseTache[]>(tache.cases ?? []);
  const [nouvelle, setNouvelle] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const faites = cases.filter((c) => c.fait).length;

  async function ok() {
    if (!titre.trim()) return setErreur('Donne un titre à la tâche.');
    if (debut && echeance && debut > echeance) return setErreur('Le début doit venir avant la date limite.');
    await modifierTache(tache, {
      titre: titre.trim(),
      responsable_id: responsable || null,
      debut: debut || null,
      echeance: echeance || null,
      description: description.trim() || null,
      priorite,
      duree,
      tete,
    });
    const restantes = nouvelle.trim() ? [...cases, { texte: nouvelle.trim(), fait: false }] : cases;
    await changerCases(tache, restantes);
    await changerStatut({ ...tache, statut: statutDe(tache) }, statut);
    await recharger();
    onClose();
  }

  function ajouterCase() {
    if (!nouvelle.trim()) return;
    setCases((c) => [...c, { texte: nouvelle.trim(), fait: false }]);
    setNouvelle('');
  }

  return (
    <Modal
      titre="La tâche"
      kicker={projet ? `${projet.nom} · tâche` : 'Tâche sans projet'}
      onClose={onClose}
      wide
      actions={
        <>
          <button
            className="btn btn-ghost"
            style={{ marginRight: 'auto', color: 'var(--alerte)' }}
            onClick={() =>
              void supprimerTache(tache).then(async () => {
                await recharger();
                onClose();
                toast({ message: `Tâche « ${tache.titre} » supprimée.`, action: { label: 'Annuler', run: () => void restore('taches', tache.id).then(recharger) } });
              })
            }
          >
            Supprimer
          </button>
          <button className="btn" onClick={onClose}>
            Annuler
          </button>
          <button className="btn btn-primary" onClick={() => void ok()}>
            Enregistrer
          </button>
        </>
      }
    >
      <Field label="Titre" error={erreur}>
        <input className="input" value={titre} onChange={(e) => setTitre(e.target.value)} />
      </Field>
      <div className="choix-ligne" role="radiogroup" aria-label="Statut">
        {STATUTS.map((s) => (
          <button key={s.id} role="radio" aria-checked={statut === s.id} className={`chip statut-${s.id}${statut === s.id ? ' actif' : ''}`} onClick={() => setStatut(s.id)}>
            {s.label}
          </button>
        ))}
      </div>
      <div className="form-grid">
        <Field label="Responsable" hint={tache.projet_id && !equipe.length ? 'Ajoute des personnes au projet pour leur confier des tâches.' : undefined}>
          <select className="select" value={responsable} onChange={(e) => setResponsable(e.target.value)}>
            <option value="">Moi</option>
            {equipe.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nom}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Commence le">
          <input className="input" type="date" value={debut} onChange={(e) => setDebut(e.target.value)} />
        </Field>
        <Field label="À finir avant le">
          <input className="input" type="date" value={echeance} onChange={(e) => setEcheance(e.target.value)} />
        </Field>
        <Field label="Priorité">
          <select className="select" value={priorite} onChange={(e) => setPriorite(Number(e.target.value))}>
            {PRIORITES.map((p) => (
              <option key={p.n} value={p.n}>
                {p.label}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="form-grid">
        <div className="field">
          <span className="field-label">
            Taille
            <Aide label="En savoir plus sur « Taille »">S · 15 min, M · 1 h, L · 3 h. Une tâche trop grande n’est jamais commencée : il y a toujours une version S.</Aide>
          </span>
          <div className="choix-ligne" role="radiogroup" aria-label="Taille">
            {TAILLES.map((x) => (
              <button key={x.id} type="button" role="radio" aria-checked={tailleDe(duree) === x.id} className={`chip${tailleDe(duree) === x.id ? ' actif' : ''}`} onClick={() => setDuree(x.minutes)}>
                {x.label} · {tailleDe(duree) === x.id ? libelleDuree(duree) : x.duree}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <span className="field-label">
            Énergie
            <Aide label="En savoir plus sur « Énergie »">Tête pleine : réfléchir, créer, décider. Tête vide : envoyer, ranger, publier. Le soir où tu es vidé, une tâche tête vide fait quand même avancer le projet.</Aide>
          </span>
          <div className="choix-ligne" role="radiogroup" aria-label="Énergie">
            {TETES.map((x) => (
              <button key={x.id} type="button" role="radio" aria-checked={tete === x.id} className={`chip${tete === x.id ? ' actif' : ''}`} onClick={() => setTete(tete === x.id ? null : x.id)}>
                {x.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <Field label="Description" hint="Courte : ce qu’il faut savoir pour s’y mettre.">
        <textarea className="textarea" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
      </Field>
      <fieldset className="cases-tache">
        <legend className="kicker">
          Cases à cocher{cases.length ? ` · ${faites} sur ${cases.length}` : ''}
        </legend>
        {cases.map((c, i) => (
          <div key={i} className="case-ligne">
            <input type="checkbox" checked={c.fait} aria-label={c.texte} onChange={() => setCases((l) => l.map((x, j) => (j === i ? { ...x, fait: !x.fait } : x)))} />
            <input className="input grow" value={c.texte} onChange={(e) => setCases((l) => l.map((x, j) => (j === i ? { ...x, texte: e.target.value } : x)))} aria-label="Texte de la case" />
            <button className="icon-btn sm" aria-label={`Retirer « ${c.texte} »`} onClick={() => setCases((l) => l.filter((_, j) => j !== i))}>
              <Icon name="fermer" size={13} />
            </button>
          </div>
        ))}
        <label className="tache-ajout">
          <Icon name="plus" size={16} />
          <input
            className="grow"
            value={nouvelle}
            onChange={(e) => setNouvelle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                ajouterCase();
              }
            }}
            placeholder="Ajouter une case"
            aria-label="Nouvelle case"
          />
        </label>
      </fieldset>
      {tache.projet_id && <ListeFichiers projetId={tache.projet_id} tacheId={tache.id} />}
    </Modal>
  );
}
