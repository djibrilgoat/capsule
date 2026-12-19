/**
 * Saisie rapide : une tâche, une décision, une chose apprise ou une idée, rangée dans un projet,
 * sans l'ouvrir. Depuis le Menu, ou n'importe où avec Ctrl + Maj + Espace.
 */
import { useEffect, useRef, useState } from 'react';
import { lireSaisie, noterIdee, noterJournal } from '../core/memoire';
import { ajouterTache } from '../core/taches';
import { useNoyau } from '../state/noyau';
import { useOverlay, useUi } from '../state/ui';

export type GenreSaisie = 'tache' | 'decision' | 'appris' | 'idee';
const GENRES: { id: GenreSaisie; label: string; exemple: string }[] = [
  { id: 'tache', label: 'Tâche', exemple: 'Envoyer la maquette au groupe' },
  { id: 'decision', label: 'Décision', exemple: 'On lance d’abord sur un seul campus' },
  { id: 'appris', label: 'Appris', exemple: 'Les étudiants ouvrent l’app surtout le soir' },
  { id: 'idee', label: 'Idée', exemple: 'Un mode hors ligne pour le métro' },
];

export function SaisieProjet({ genreInitial = 'decision', texteInitial = '', onClose, titre }: { genreInitial?: GenreSaisie; texteInitial?: string; onClose: () => void; titre?: string }) {
  const { projets, recharger } = useNoyau();
  const { toast, projetId } = useUi();
  const actifs = projets.filter((p) => p.statut === 'actif');
  const lu = lireSaisie(texteInitial);
  const [genre, setGenre] = useState<GenreSaisie>(lu ? lu.genre : genreInitial);
  const [texte, setTexte] = useState(lu ? lu.texte : texteInitial);
  const [raison, setRaison] = useState(lu?.raison ?? '');
  const [pid, setPid] = useState(() => actifs.find((p) => p.id === projetId)?.id ?? localStorage.getItem('capsule.saisie.projet') ?? actifs[0]?.id ?? '');
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.focus(), []);
  const projet = actifs.find((p) => p.id === pid);

  async function noter() {
    // « décision : … » tapé dans le champ change la sorte d'entrée.
    const l = lireSaisie(texte);
    const g = l ? l.genre : genre;
    const t = (l ? l.texte : texte).trim();
    const r = l?.raison ?? raison;
    if (!t) return;
    if (g === 'tache') await ajouterTache(t, projet?.id ?? null);
    else if (!projet) return toast({ message: 'Choisis d’abord un projet.' });
    else if (g === 'idee') await noterIdee(projet.id, t);
    else await noterJournal(projet.id, g, t, r);
    if (projet) localStorage.setItem('capsule.saisie.projet', projet.id);
    await recharger();
    const ou = projet ? `« ${projet.nom} »` : 'tes tâches';
    toast({
      message:
        g === 'tache' ? `Tâche ajoutée dans ${ou}.` : g === 'idee' ? `Idée notée dans la page Idées de ${ou}.` : `${g === 'decision' ? 'Décision notée' : 'Appris noté'} dans le Journal de ${ou}.`,
    });
    onClose();
  }

  if (!actifs.length && genre !== 'tache') return <p className="menu-reponse muted">Crée d’abord un projet : tout ce que tu notes y sera rangé.</p>;
  return (
    <form
      className="menu-reponse stack-sm"
      onSubmit={(e) => {
        e.preventDefault();
        void noter();
      }}
    >
      <p className="kicker">{titre ?? 'Noter dans un projet'}</p>
      <div className="segmented" role="radiogroup" aria-label="Ce que tu notes">
        {GENRES.map((g) => (
          <button key={g.id} type="button" role="radio" aria-checked={genre === g.id} aria-pressed={genre === g.id} onClick={() => setGenre(g.id)}>
            {g.label}
          </button>
        ))}
      </div>
      <input ref={ref} className="input" value={texte} onChange={(e) => setTexte(e.target.value)} placeholder={GENRES.find((g) => g.id === genre)!.exemple} aria-label="Ce que tu notes, en une ligne" />
      {(genre === 'decision' || genre === 'appris') && (
        <input className="input" value={raison} onChange={(e) => setRaison(e.target.value)} placeholder="Pourquoi (facultatif)" aria-label="La raison" />
      )}
      <div className="inline">
        <select className="input" style={{ flex: '1 1 200px' }} value={pid} onChange={(e) => setPid(e.target.value)} aria-label="Projet">
          {genre === 'tache' && <option value="">Sans projet</option>}
          {actifs.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nom}
            </option>
          ))}
        </select>
        <button className="btn btn-primary" disabled={!texte.trim()}>
          Noter
        </button>
      </div>
      <p className="tiny muted">Entrée pour noter, Échap pour fermer. Partout dans Capsule : Ctrl + Maj + Espace.</p>
    </form>
  );
}

/** La fenêtre ouverte par le raccourci global. */
export function FenetreSaisie() {
  const { saisie, setSaisie } = useUi();
  if (!saisie) return null;
  return <Fenetre onClose={() => setSaisie(false)} />;
}

function Fenetre({ onClose }: { onClose: () => void }) {
  useOverlay(true);
  useEffect(() => {
    const echap = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', echap);
    return () => document.removeEventListener('keydown', echap);
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()} style={{ paddingTop: '12vh' }}>
      <div className="palette menu-panneau" role="dialog" aria-modal="true" aria-label="Saisie rapide">
        <SaisieProjet genreInitial="tache" titre="Saisie rapide" onClose={onClose} />
      </div>
    </div>
  );
}
