import { useMemo, useState, type ReactNode } from 'react';
import { Icon } from '../../brand/icons';
import type { Partage, Partageable, Projet } from '../../core/models';
import {
  arreterPartage,
  creerPartage,
  exclureDuPartage,
  lienPartage,
  rejoindrePartage,
  synchroniserPartage,
  type TablePartagee,
} from '../../core/partage';
import { fmtJourLong, fmtRelatif } from '../../lib/dates';
import { fmtEuros } from '../../lib/format';
import { useNoyau } from '../../state/noyau';
import { useUi } from '../../state/ui';
import { Field, Modal } from '../../ui/kit';

interface Element {
  table: TablePartagee;
  id: string;
  titre: string;
  detail: string;
  ligne: Partageable;
}

/** Tout ce qui est relié au projet, tel que le partage l'enverra. */
function useElements(projet: Projet) {
  const { echeances, liens, documents, personnes, projetPersonnes, activites, taches, notes, journal, fichiers } = useNoyau();
  return useMemo(() => {
    const groupes: { titre: string; elements: Element[] }[] = [
      {
        titre: 'Tâches',
        elements: taches
          .filter((t) => t.projet_id === projet.id)
          .map((t) => ({ table: 'taches', id: t.id, titre: t.titre, detail: t.fait ? 'faite' : 'à faire', ligne: t })),
      },
      {
        titre: 'Notes',
        elements: notes.filter((x) => x.projet_id === projet.id).map((x) => ({ table: 'notes', id: x.id, titre: x.titre, detail: 'page de notes', ligne: x })),
      },
      {
        titre: 'Journal',
        elements: journal.filter((x) => x.projet_id === projet.id).map((x) => ({ table: 'journal', id: x.id, titre: x.texte, detail: x.type === 'appris' ? 'appris' : 'décision', ligne: x })),
      },
      {
        titre: 'Fichiers joints',
        elements: fichiers.filter((x) => x.projet_id === projet.id).map((x) => ({ table: 'fichiers', id: x.id, titre: x.nom, detail: x.contenu ? 'copié' : 'référencé', ligne: x })),
      },
      {
        titre: 'Échéances',
        elements: echeances
          .filter((e) => e.projet_id === projet.id)
          .map((e) => ({ table: 'echeances', id: e.id, titre: e.titre, detail: fmtJourLong(e.debut), ligne: e })),
      },
      {
        titre: 'Liens vers les apps',
        elements: liens
          .filter((l) => l.projet_id === projet.id)
          .map((l) => ({ table: 'liens', id: l.id, titre: l.titre, detail: l.app_source, ligne: l })),
      },
      {
        titre: 'Documents',
        elements: documents
          .filter((x) => x.projet_id === projet.id)
          .map((x) => ({
            table: 'documents',
            id: x.id,
            titre: x.titre,
            detail: [x.type === 'facture' ? 'Facture' : x.type === 'devis' ? 'Devis' : 'Document', x.montant != null ? fmtEuros(x.montant) : null].filter(Boolean).join(' · '),
            ligne: x,
          })),
      },
      {
        titre: 'Personnes',
        elements: projetPersonnes
          .filter((x) => x.projet_id === projet.id)
          .map((x) => {
            const p = personnes.find((q) => q.id === x.personne_id);
            return { table: 'projet_personnes', id: x.id, titre: p?.nom ?? 'Personne', detail: [p?.role, p?.contact].filter(Boolean).join(' · '), ligne: x };
          }),
      },
      {
        titre: 'Activité',
        elements: activites
          .filter((a) => a.projet_id === projet.id)
          .map((a) => ({ table: 'activites', id: a.id, titre: a.texte, detail: fmtRelatif(a.date), ligne: a })),
      },
    ];
    return groupes.filter((g) => g.elements.length);
  }, [echeances, liens, documents, personnes, projetPersonnes, activites, taches, notes, journal, fichiers, projet.id]);
}

function ListeElements({ projet, partage }: { projet: Projet; partage: Partage | undefined }) {
  const { recharger } = useNoyau();
  const groupes = useElements(projet);
  const [occupe, setOccupe] = useState<string | null>(null);
  const nomDe = (membre: string) => partage?.membres.find((m) => m.membre === membre)?.nom ?? 'un membre';

  async function basculer(e: Element) {
    setOccupe(e.id);
    try {
      await exclureDuPartage(e.table, e.id, e.ligne.partage_exclu !== 1);
      await recharger();
    } finally {
      setOccupe(null);
    }
  }

  if (!groupes.length) {
    return <p className="small muted">Rien n’est encore relié à ce projet : seuls son nom, ses étapes et son échéance seront partagés.</p>;
  }
  return (
    <div className="partage-liste" role="list" aria-label="Éléments de la Constellation">
      {groupes.map((g) => (
        <div key={g.titre} role="presentation">
          <p className="kicker" style={{ margin: '12px 0 2px', fontSize: 11 }}>
            {g.titre}
          </p>
          {g.elements.map((e) => {
            const prive = e.ligne.partage_exclu === 1;
            const recu = !!e.ligne.partage_de;
            return (
              <div key={e.id} className={`row partage-el${prive ? ' prive' : ''}`} role="listitem">
                <span className="grow">
                  <span className="strong ellipsis" style={{ display: 'block' }}>
                    {e.titre}
                  </span>
                  <span className="tiny muted ellipsis" style={{ display: 'block' }}>
                    {[e.detail, recu ? `ajouté par ${nomDe(e.ligne.partage_de!)}` : null, prive ? 'privé, reste chez toi' : null].filter(Boolean).join(' · ')}
                  </span>
                </span>
                {recu ? (
                  <span className="tiny muted">Partagé</span>
                ) : (
                  <button
                    className="icon-btn sm"
                    aria-pressed={!prive}
                    aria-label={prive ? `Partager « ${e.titre} »` : `Garder « ${e.titre} » privé`}
                    title={prive ? 'Privé : cliquer pour le partager' : 'Partagé : cliquer pour le garder privé'}
                    disabled={occupe === e.id}
                    onClick={() => void basculer(e)}
                  >
                    <Icon name={prive ? 'masquer' : 'oeil'} size={16} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function Erreur({ children }: { children: ReactNode }) {
  return (
    <p className="field-error" role="alert">
      {children}
    </p>
  );
}

/** « Partager » : crée le lien, montre qui est là, et ce qui part ou reste privé. */
export function PartagerConstellation({ projet, onClose }: { projet: Projet; onClose: () => void }) {
  const { user, partages, recharger } = useNoyau();
  const { toast, aller } = useUi();
  const partage = partages.find((p) => p.projet_id === projet.id);
  const [nom, setNom] = useState(user.prenom);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [confirmer, setConfirmer] = useState(false);

  async function agir(f: () => Promise<unknown>) {
    setErreur(null);
    setOccupe(true);
    try {
      await f();
      await recharger();
    } catch (e) {
      setErreur((e as Error).message);
    } finally {
      setOccupe(false);
    }
  }

  const lien = partage ? lienPartage(partage) : '';
  async function copier() {
    try {
      await navigator.clipboard.writeText(lien);
      toast({ message: 'Lien copié. Envoie-le à ton binôme.' });
    } catch {
      (document.getElementById('lien-partage') as HTMLInputElement | null)?.select();
    }
  }

  if (!partage) {
    return (
      <Modal
        titre="Partager la Constellation"
        kicker={`${projet.nom} · ton projet et tout ce qui y est relié`}
        onClose={onClose}
        wide
        actions={
          <>
            <button className="btn" onClick={onClose}>
              Annuler
            </button>
            <button className="btn btn-primary" disabled={occupe} onClick={() => void agir(() => creerPartage(projet.id, nom))}>
              {occupe ? 'Création…' : 'Créer le lien'}
            </button>
          </>
        }
      >
        <p className="muted">
          Ton binôme recevra ce projet et tout ce qui y est relié, dans sa propre Capsule. Chacun voit les modifications de l’autre en moins d’une minute.
          Clique sur l’œil pour garder un élément privé.
        </p>
        <p className="small muted">Si vous modifiez la même tâche ou la même page de notes en même temps, la version la plus récente gagne.</p>
        <p className="small muted" style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
          <Icon name="cadenas" size={16} />
          <span>Le serveur transporte ton projet chiffré sans pouvoir le lire. Sans le lien, personne ne peut l’ouvrir. Si tu perds le lien, on ne peut pas le retrouver pour toi.</span>
        </p>
        <Field label="Ton prénom, vu par ton binôme">
          <input className="input" value={nom} onChange={(e) => setNom(e.target.value)} maxLength={40} />
        </Field>
        <ListeElements projet={projet} partage={undefined} />
        {erreur && <Erreur>{erreur}</Erreur>}
      </Modal>
    );
  }

  const proprio = partage.role === 'proprietaire';
  return (
    <Modal
      titre="Constellation partagée"
      kicker={`${projet.nom} · ton projet, à plusieurs`}
      onClose={onClose}
      wide
      actions={
        confirmer ? (
          <>
            <span className="small muted grow">
              {proprio ? 'Ton binôme garde une copie, mais ne recevra plus rien.' : 'Tu gardes ta copie, mais tu ne recevras plus rien.'}
            </span>
            <button className="btn" onClick={() => setConfirmer(false)}>
              Annuler
            </button>
            <button
              className="btn btn-danger"
              disabled={occupe}
              onClick={() =>
                void agir(async () => {
                  await arreterPartage(partage);
                  toast({ message: proprio ? 'Partage arrêté.' : 'Tu as quitté le partage.' });
                  onClose();
                  if (!proprio) aller('constellation', { projetId: projet.id });
                })
              }
            >
              {proprio ? 'Arrêter le partage' : 'Quitter'}
            </button>
          </>
        ) : (
          <>
            <button className="btn btn-ghost" onClick={() => setConfirmer(true)}>
              {proprio ? 'Arrêter le partage' : 'Quitter le partage'}
            </button>
            <span className="grow" />
            <button className="btn" disabled={occupe} onClick={() => void agir(() => synchroniserPartage(partage))}>
              <Icon name="synchro" size={16} /> {occupe ? 'Synchro…' : 'Synchroniser'}
            </button>
            <button className="btn btn-primary" onClick={onClose}>
              Terminé
            </button>
          </>
        )
      }
    >
      {proprio && (
        <Field label="Lien à envoyer" hint="Il suffit de le coller dans Capsule : Constellations, Choisir le projet, Rejoindre un projet partagé.">
          <div className="inline" style={{ flexWrap: 'nowrap' }}>
            <input id="lien-partage" className="input grow" readOnly value={lien} onFocus={(e) => e.currentTarget.select()} />
            <button className="btn btn-primary" onClick={() => void copier()}>
              Copier
            </button>
          </div>
        </Field>
      )}
      <div>
        <p className="kicker" style={{ fontSize: 11 }}>
          Membres
        </p>
        <p style={{ marginTop: 6 }}>
          <span className="strong">{partage.nom} (toi)</span>
          {partage.membres.map((m) => (
            <span key={m.membre}> · {m.nom}</span>
          ))}
          {!partage.membres.length && <span className="muted"> · en attente de ton binôme</span>}
        </p>
        <p className="tiny muted" style={{ marginTop: 4 }}>
          {partage.synchro_etat === 'erreur'
            ? partage.synchro_message
            : partage.derniere_synchro
              ? `Synchronisé ${fmtRelatif(partage.derniere_synchro)} à ${new Date(partage.derniere_synchro).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`
              : 'Pas encore synchronisé'}
        </p>
      </div>
      <ListeElements projet={projet} partage={partage} />
      {erreur && <Erreur>{erreur}</Erreur>}
    </Modal>
  );
}

/** « Rejoindre » : colle le lien reçu, le projet arrive dans ta Capsule. */
export function RejoindreConstellation({ onClose }: { onClose: () => void }) {
  const { user, recharger } = useNoyau();
  const { aller, toast } = useUi();
  const [lien, setLien] = useState('');
  const [nom, setNom] = useState(user.prenom);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  async function ok() {
    setErreur(null);
    setOccupe(true);
    try {
      const id = await rejoindrePartage(lien, nom);
      await recharger();
      toast({ message: 'Constellation ajoutée. Elle se met à jour toute seule.' });
      onClose();
      aller('constellation', { projetId: id });
    } catch (e) {
      setErreur((e as Error).message);
      setOccupe(false);
    }
  }

  return (
    <Modal
      titre="Rejoindre un projet partagé"
      onClose={onClose}
      actions={
        <>
          <button className="btn" onClick={onClose}>
            Annuler
          </button>
          <button className="btn btn-primary" disabled={occupe || !lien.trim()} onClick={() => void ok()}>
            {occupe ? 'Ouverture…' : 'Rejoindre'}
          </button>
        </>
      }
    >
      <p className="muted">Colle le lien que ton binôme t’a envoyé. Le projet et tout ce qui y est relié arrivent dans ta Capsule.</p>
      <Field label="Lien de partage">
        <input
          className="input"
          value={lien}
          onChange={(e) => setLien(e.target.value)}
          placeholder="https://capsule-desktop.pages.dev/rejoindre/#…"
          onKeyDown={(e) => e.key === 'Enter' && lien.trim() && void ok()}
        />
      </Field>
      <Field label="Ton prénom, vu par ton binôme">
        <input className="input" value={nom} onChange={(e) => setNom(e.target.value)} maxLength={40} />
      </Field>
      {erreur && <Erreur>{erreur}</Erreur>}
    </Modal>
  );
}

/** Petit badge dans l'en-tête : « Partagé avec Bob ». */
export function BadgePartage({ partage }: { partage: Partage }) {
  const noms = partage.membres.map((m) => m.nom);
  return (
    <span className="badge-partage" title={partage.synchro_message ?? undefined}>
      <Icon name="partager" size={13} stroke={2} />
      {noms.length ? `Partagé avec ${noms.join(', ')}` : partage.role === 'proprietaire' ? 'Partagé · en attente' : 'Partagé'}
      {partage.synchro_etat === 'erreur' && ' · hors ligne'}
    </span>
  );
}

