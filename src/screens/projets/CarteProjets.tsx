import { useMemo, useState } from 'react';
import { Icon } from '../../brand/icons';
import type { Projet } from '../../core/models';
import { fmtEuros } from '../../lib/format';
import { openExternal } from '../../platform';
import { useNoyau } from '../../state/noyau';
import { useUi } from '../../state/ui';
import { Modal } from '../../ui/kit';
import { AjoutTache, LigneTache } from '../taches/Taches';
import { grilleDuLien } from '../../core/grille';
import { useOuvrirGrille } from '../grille/ouvrir';

/** Les familles d'éléments autour d'un projet, chacune sa couleur (palette validée). */
const TYPES = {
  lien: { label: 'Liens vers les apps', couleur: 'var(--b-fixe)' },
  echeance: { label: 'Échéances à venir', couleur: 'var(--b-courant)' },
  document: { label: 'Documents', couleur: 'var(--b-proches)' },
  personne: { label: 'Personnes', couleur: 'var(--b-plaisirs)' },
} as const;
type TypeAstre = keyof typeof TYPES;

interface Noeud {
  projet: Projet;
  x: number;
  y: number;
  r: number;
  astres: { type: TypeAstre; titre: string }[];
  taches: number;
  urgent: boolean;
}

/** Calcule la carte : un projet par étoile, ses éléments en satellites, les objectifs qui relient les projets. */
function useCarte(largeur: number, hauteur: number, petite = false) {
  const { projets, liens, echeances, documents, projetPersonnes, personnes, taches, objectifs, objectifProjets } = useNoyau();
  return useMemo(() => {
    const actifs = projets.filter((p) => p.statut === 'actif');
    const maintenant = new Date().toISOString();
    const dans3j = new Date(Date.now() + 3 * 86_400_000).toISOString();
    const n = actifs.length;
    const cx = largeur / 2;
    const cy = hauteur / 2;
    // Les projets sur une ellipse qui prend toute la place (plus large que haute).
    const rx = n <= 1 ? 0 : largeur / 2 - (petite ? 48 : 70);
    const ry = n <= 1 ? 0 : hauteur / 2 - (petite ? 34 : 50);
    const noeuds: Noeud[] = actifs.map((p, i) => {
      const angle = (i / Math.max(1, n)) * Math.PI * 2 - Math.PI / 2;
      const astres = [
        ...liens.filter((l) => l.projet_id === p.id).map((l) => ({ type: 'lien' as const, titre: l.titre })),
        ...echeances.filter((e) => e.projet_id === p.id && e.debut >= maintenant).map((e) => ({ type: 'echeance' as const, titre: e.titre })),
        ...documents.filter((d) => d.projet_id === p.id).map((d) => ({ type: 'document' as const, titre: d.titre })),
        ...projetPersonnes
          .filter((x) => x.projet_id === p.id)
          .map((x) => ({ type: 'personne' as const, titre: personnes.find((q) => q.id === x.personne_id)?.nom ?? 'Personne' })),
      ];
      const ouvertes = taches.filter((t) => t.projet_id === p.id && !t.fait);
      const urgent = (!!p.echeance && p.echeance <= dans3j) || ouvertes.some((t) => t.priorite === 3);
      const r = petite ? 9 + Math.min(5, astres.length * 0.6) : 16 + Math.min(10, astres.length * 1.2);
      return { projet: p, x: cx + Math.cos(angle) * rx, y: cy + Math.sin(angle) * ry, r, astres, taches: ouvertes.length, urgent };
    });
    // Les objectifs liés à plusieurs projets : un losange au milieu, relié à chacun.
    const ponts = objectifs
      .map((o) => {
        const lies = objectifProjets.filter((x) => x.objectif_id === o.id).map((x) => noeuds.find((nd) => nd.projet.id === x.projet_id)).filter((x): x is Noeud => !!x);
        if (!lies.length) return null;
        const x = lies.reduce((s, l) => s + l.x, 0) / lies.length;
        const y = lies.reduce((s, l) => s + l.y, 0) / lies.length;
        return { objectif: o, x: lies.length === 1 ? lies[0].x + 34 : x, y: lies.length === 1 ? lies[0].y - 34 : y, lies };
      })
      .filter((x): x is NonNullable<typeof x> => !!x);
    return { noeuds, ponts };
  }, [projets, liens, echeances, documents, projetPersonnes, personnes, taches, objectifs, objectifProjets, largeur, hauteur, petite]);
}

function Carte({ largeur, hauteur, choisi, onChoisir, petite = false }: { largeur: number; hauteur: number; choisi?: string | null; onChoisir: (id: string) => void; petite?: boolean }) {
  const { noeuds, ponts } = useCarte(largeur, hauteur, petite);
  const max = petite ? 13 : 20;
  if (!noeuds.length) return <p className="muted small">Pas encore de projet actif. Crée-en un dans Constellations, tes projets.</p>;
  return (
    <svg className={`carte-projets${petite ? ' petite' : ''}`} viewBox={`0 0 ${largeur} ${hauteur}`} role="img" aria-label={`Carte de ${noeuds.length} projets et de ce qui leur est relié`}>
      {ponts.map((p) =>
        p.lies.map((l) => <line key={`${p.objectif.id}-${l.projet.id}`} x1={p.x} y1={p.y} x2={l.x} y2={l.y} className="carte-pont" />),
      )}
      {noeuds.map((nd) =>
        nd.astres.map((a, i) => {
          const ang = (i / Math.max(6, nd.astres.length)) * Math.PI * 2 + 0.4;
          const d = petite ? nd.r + 7 + (i % 2) * 4 : nd.r + 12 + (i % 2) * 7;
          const x = nd.x + Math.cos(ang) * d;
          const y = nd.y + Math.sin(ang) * d;
          return (
            <g key={`${nd.projet.id}-${i}`}>
              <line x1={nd.x} y1={nd.y} x2={x} y2={y} className="carte-fil" />
              <circle cx={x} cy={y} r={petite ? 3 : 4} fill={TYPES[a.type].couleur}>
                <title>{`${TYPES[a.type].label} : ${a.titre}`}</title>
              </circle>
            </g>
          );
        }),
      )}
      {ponts.map((p) => (
        <g key={p.objectif.id} transform={`translate(${p.x} ${p.y}) rotate(45)`}>
          <rect x={-6} y={-6} width={12} height={12} rx={2} className="carte-objectif">
            <title>{`Objectif : ${p.objectif.nom}`}</title>
          </rect>
        </g>
      ))}
      {noeuds.map((nd) => (
        <g key={nd.projet.id} className={`carte-projet${choisi === nd.projet.id ? ' choisi' : ''}`} onClick={(e) => { e.stopPropagation(); onChoisir(nd.projet.id); }} role="button" tabIndex={0} aria-label={`Projet ${nd.projet.nom}`} onKeyDown={(e) => e.key === 'Enter' && onChoisir(nd.projet.id)}>
          <circle cx={nd.x} cy={nd.y} r={nd.r} className={nd.urgent ? 'urgent' : ''} />
          <text x={nd.x} y={nd.y + nd.r + (petite ? 16 : 22)} textAnchor="middle" className="carte-nom">
            {nd.projet.nom.length > max ? `${nd.projet.nom.slice(0, max - 1)}…` : nd.projet.nom}
          </text>
          {nd.taches > 0 && (
            <g transform={`translate(${nd.x + nd.r * 0.72} ${nd.y - nd.r * 0.72})`}>
              <circle r={petite ? 7 : 9} className="carte-pastille" />
              <text y={3.5} textAnchor="middle" className="carte-pastille-n">
                {nd.taches}
              </text>
              <title>{`${nd.taches} tâche${nd.taches > 1 ? 's' : ''} à faire`}</title>
            </g>
          )}
        </g>
      ))}
    </svg>
  );
}

function Legende() {
  return (
    <div className="inline carte-legende">
      {(Object.keys(TYPES) as TypeAstre[]).map((t) => (
        <span key={t} className="bviz-cle">
          <span className="pastille" style={{ background: TYPES[t].couleur, borderRadius: 99 }} />
          {TYPES[t].label}
        </span>
      ))}
      <span className="bviz-cle">
        <span className="pastille carte-legende-objectif" />
        Objectifs qui relient des projets
      </span>
      <span className="bviz-cle">
        <span className="carte-legende-taches">3</span>
        Tâches à faire
      </span>
    </div>
  );
}

/** Le détail d'un projet dans la grande carte : on voit et on agit sur chaque élément. */
function Detail({ projetId, onClose }: { projetId: string; onClose: () => void }) {
  const { projets, taches, echeances, liens, documents, projetPersonnes, personnes } = useNoyau();
  const { aller } = useUi();
  const ouvrirGrille = useOuvrirGrille();
  const p = projets.find((x) => x.id === projetId);
  if (!p) return null;
  const ouvertes = taches.filter((t) => t.projet_id === p.id && !t.fait);
  const venir = echeances.filter((e) => e.projet_id === p.id && e.debut >= new Date().toISOString()).slice(0, 5);
  const ls = liens.filter((l) => l.projet_id === p.id);
  const docs = documents.filter((d) => d.projet_id === p.id);
  const gens = projetPersonnes.filter((x) => x.projet_id === p.id).map((x) => personnes.find((q) => q.id === x.personne_id)).filter(Boolean);
  return (
    <aside className="carte-detail" aria-label={`Détail de ${p.nom}`}>
      <div className="inline" style={{ justifyContent: 'space-between', gap: 8 }}>
        <h3 className="display" style={{ fontSize: 24 }}>
          {p.nom}
        </h3>
        <button
          className="btn btn-sm"
          onClick={() => {
            onClose();
            aller('constellation', { projetId: p.id });
          }}
        >
          Ouvrir le projet
        </button>
      </div>
      <p className="kicker">À faire · {ouvertes.length}</p>
      <ul className="taches">
        {ouvertes.map((t) => (
          <LigneTache key={t.id} t={t} />
        ))}
      </ul>
      <AjoutTache projetId={p.id} />
      {venir.length > 0 && (
        <>
          <p className="kicker" style={{ marginTop: 8 }}>
            Échéances
          </p>
          {venir.map((e) => (
            <p key={e.id} className="small">
              <span className="muted">{new Date(e.debut).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</span> · {e.titre}
            </p>
          ))}
        </>
      )}
      {ls.length > 0 && (
        <>
          <p className="kicker" style={{ marginTop: 8 }}>
            Liens
          </p>
          {ls.map((l) => (
            <button key={l.id} className="btn-link small carte-lien" disabled={!l.url} onClick={() => { const gid = grilleDuLien(l.url); if (gid) void ouvrirGrille(gid); else if (l.url) void openExternal(l.url); }}>
              <Icon name={grilleDuLien(l.url) ? 'tableur' : 'externe'} size={13} /> {l.titre} <span className="tiny muted">· {l.app_source}</span>
            </button>
          ))}
        </>
      )}
      {docs.length > 0 && (
        <>
          <p className="kicker" style={{ marginTop: 8 }}>
            Documents
          </p>
          {docs.map((d) => (
            <p key={d.id} className="small">
              {d.titre}
              {d.montant != null && <span className="muted"> · {fmtEuros(d.montant)}</span>}
            </p>
          ))}
        </>
      )}
      {gens.length > 0 && (
        <p className="small" style={{ marginTop: 8 }}>
          <span className="kicker">Personnes</span> {gens.map((g) => g!.nom).join(', ')}
        </p>
      )}
    </aside>
  );
}

/** La petite carte de l'Orbite ; un clic ouvre la grande carte. */
export function CarteProjets() {
  const [ouverte, setOuverte] = useState<string | null | false>(false);
  return (
    <section className="card card-col" aria-labelledby="t-carte">
      <div className="card-head">
        <h2 id="t-carte" className="kicker">
          Tes projets
        </h2>
        <button className="btn-link" onClick={() => setOuverte(null)}>
          Agrandir
        </button>
      </div>
      <div className="carte-mini" onClick={() => setOuverte(null)} title="Ouvrir la carte de tes projets">
        <Carte largeur={360} hauteur={230} onChoisir={(id) => setOuverte(id)} petite />
      </div>
      {ouverte !== false && <GrandeCarte initial={ouverte} onClose={() => setOuverte(false)} />}
    </section>
  );
}

function GrandeCarte({ initial, onClose }: { initial: string | null; onClose: () => void }) {
  const [choisi, setChoisi] = useState<string | null>(initial);
  return (
    <Modal titre="Carte de tes projets" kicker="Clique sur un projet pour voir et agir sur ce qui lui est relié" onClose={onClose} wide>
      <div className="carte-grande">
        <div className="carte-zone">
          <Carte largeur={560} hauteur={420} choisi={choisi} onChoisir={setChoisi} />
          <Legende />
        </div>
        {choisi ? <Detail projetId={choisi} onClose={onClose} /> : <p className="muted small carte-detail">Choisis un projet sur la carte.</p>}
      </div>
    </Modal>
  );
}
