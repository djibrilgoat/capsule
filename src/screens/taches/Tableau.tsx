/** Vue Tableau : les mêmes tâches, en quatre colonnes fixes. On glisse les cartes d'une colonne à l'autre. */
import { useState, type DragEvent, type KeyboardEvent } from 'react';
import type { StatutTache, Tache } from '../../core/models';
import { deplacer, STATUTS, statutDe } from '../../core/taches';
import { jouer } from '../../lib/sons';
import { useNoyau } from '../../state/noyau';
import { initiales } from './FicheTache';

const dateCourte = (j: string) => new Date(`${j}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }).replace('.', '');
const parPosition = (a: Tache, b: Tache) => (a.position ?? 0) - (b.position ?? 0) || a.created_at.localeCompare(b.created_at);

export function Tableau({ taches, onOuvrir }: { taches: Tache[]; onOuvrir: (t: Tache) => void }) {
  const { personnes, recharger } = useNoyau();
  const [tenue, setTenue] = useState<string | null>(null);
  const [cible, setCible] = useState<{ col: StatutTache; avant: string | null } | null>(null);
  const colonnes = STATUTS.map((s) => ({ ...s, cartes: taches.filter((t) => statutDe(t) === s.id).sort(parPosition) }));

  async function poser(t: Tache, col: StatutTache, avantId: string | null) {
    const cartes = colonnes.find((c) => c.id === col)!.cartes.filter((x) => x.id !== t.id);
    const i = avantId ? cartes.findIndex((x) => x.id === avantId) : cartes.length;
    const k = i < 0 ? cartes.length : i;
    await deplacer(t, col, cartes[k - 1] ?? null, cartes[k] ?? null);
    if (col === 'faite' && statutDe(t) !== 'faite') jouer('tick');
    await recharger();
  }

  function deposer(e: DragEvent, col: StatutTache) {
    e.preventDefault();
    const t = taches.find((x) => x.id === (e.dataTransfer.getData('text/x-capsule-tache') || tenue));
    const avant = cible?.col === col ? cible.avant : null;
    setTenue(null);
    setCible(null);
    if (t) void poser(t, col, avant);
  }

  /** Au clavier : Alt + flèches gauche et droite changent de colonne, Alt + haut et bas montent ou descendent. */
  function clavier(e: KeyboardEvent, t: Tache) {
    if (e.key === 'Enter') return onOuvrir(t);
    if (!e.altKey) return;
    const i = STATUTS.findIndex((s) => s.id === statutDe(t));
    const cartes = colonnes[i].cartes;
    const j = cartes.findIndex((x) => x.id === t.id);
    if (e.key === 'ArrowRight' && i < 3) void poser(t, STATUTS[i + 1].id, null);
    else if (e.key === 'ArrowLeft' && i > 0) void poser(t, STATUTS[i - 1].id, null);
    else if (e.key === 'ArrowUp' && j > 0) void poser(t, STATUTS[i].id, cartes[j - 1].id);
    else if (e.key === 'ArrowDown' && j < cartes.length - 1) void poser(t, STATUTS[i].id, cartes[j + 2]?.id ?? null);
    else return;
    e.preventDefault();
  }

  return (
    <div className="tableau" role="region" aria-label="Tableau des tâches">
      {colonnes.map((c) => (
        <section
          key={c.id}
          className={`tableau-col col-${c.id}${cible?.col === c.id ? ' cible' : ''}`}
          aria-label={`${c.label}, ${c.cartes.length}`}
          onDragOver={(e) => {
            if (!tenue) return;
            e.preventDefault();
            if (cible?.col !== c.id || (e.target as HTMLElement).classList.contains('tableau-col')) setCible({ col: c.id, avant: null });
          }}
          onDrop={(e) => deposer(e, c.id)}
        >
          <header className="tableau-tete">
            <span className={`dot statut-${c.id}`} />
            <span className="strong small">{c.label}</span>
            <span className="tiny muted num">{c.cartes.length}</span>
          </header>
          {c.cartes.map((t) => {
            const resp = t.responsable_id ? personnes.find((p) => p.id === t.responsable_id) : null;
            const cases = t.cases ?? [];
            const nCases = cases.filter((x) => x.fait).length;
            return (
              <div
                key={t.id}
                className={`carte-tache${tenue === t.id ? ' tenue' : ''}${cible?.avant === t.id ? ' avant' : ''}`}
                draggable
                tabIndex={0}
                role="button"
                aria-label={`${t.titre}, ${c.label}${resp ? `, ${resp.nom}` : ''}. Entrée pour ouvrir, Alt et flèches pour déplacer.`}
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/x-capsule-tache', t.id);
                  e.dataTransfer.effectAllowed = 'move';
                  setTenue(t.id);
                }}
                onDragEnd={() => {
                  setTenue(null);
                  setCible(null);
                }}
                onDragOver={(e) => {
                  if (!tenue || tenue === t.id) return;
                  e.preventDefault();
                  e.stopPropagation();
                  const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
                  const dessous = e.clientY > r.top + r.height / 2;
                  const idx = c.cartes.findIndex((x) => x.id === t.id);
                  setCible({ col: c.id, avant: dessous ? c.cartes[idx + 1]?.id ?? null : t.id });
                }}
                onClick={() => onOuvrir(t)}
                onKeyDown={(e) => clavier(e, t)}
              >
                <p className="carte-titre">{t.titre}</p>
                <div className="carte-meta">
                  {t.priorite === 3 && <span className="tache-prio p3">Haute</span>}
                  {t.echeance && <span className="tiny muted">avant le {dateCourte(t.echeance)}</span>}
                  {cases.length > 0 && (
                    <span className="tiny muted num">
                      {nCases}/{cases.length} cases
                    </span>
                  )}
                  <span className="grow" />
                  <span className={`avatar${resp ? '' : ' moi'}`} title={resp ? resp.nom : 'Moi'}>
                    {resp ? initiales(resp.nom) : 'Moi'}
                  </span>
                </div>
              </div>
            );
          })}
          {c.cartes.length === 0 && <p className="tiny muted tableau-vide">Glisse une carte ici.</p>}
        </section>
      ))}
    </div>
  );
}
