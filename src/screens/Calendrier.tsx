/** Le calendrier de tous les projets : tâches datées et échéances, à la semaine ou au mois. */
import { useState } from 'react';
import { Icon } from '../brand/icons';
import { addDays, dayKey, fmtHeure, startOfWeek } from '../lib/dates';
import { useNoyau } from '../state/noyau';
import { useUi } from '../state/ui';
import { enPause } from '../core/rituel';

const JOURS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

export function Calendrier() {
  const { taches, echeances, projets } = useNoyau();
  const { aller } = useUi();
  const [mode, setMode] = useState<'semaine' | 'mois'>('semaine');
  const [decalage, setDecalage] = useState(0);
  const [projetId, setProjetId] = useState('');
  const now = new Date();

  let debut: Date;
  let nb: number;
  let mois = -1;
  if (mode === 'semaine') {
    debut = addDays(startOfWeek(now), decalage * 7);
    nb = 7;
  } else {
    const m = new Date(now.getFullYear(), now.getMonth() + decalage, 1);
    mois = m.getMonth();
    debut = startOfWeek(m);
    const finMois = new Date(m.getFullYear(), m.getMonth() + 1, 0);
    nb = Math.ceil((Math.round((finMois.getTime() - debut.getTime()) / 86_400_000) + 1) / 7) * 7;
  }
  const jours = Array.from({ length: nb }, (_, i) => addDays(debut, i));
  const titre =
    mode === 'mois'
      ? new Date(now.getFullYear(), now.getMonth() + decalage, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
      : `Semaine du ${debut.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`;

  const actifs = projets.filter((p) => p.statut === 'actif');
  const nomProjet = (id: string | null) => projets.find((p) => p.id === id)?.nom;
  const garder = (id: string | null) => (projetId ? id === projetId : !id || actifs.some((p) => p.id === id));
  const parJour = new Map<string, { id: string; texte: string; heure?: string; genre: 'tache' | 'faite' | 'echeance'; projet: string | null }[]>();
  const pousser = (k: string, x: { id: string; texte: string; heure?: string; genre: 'tache' | 'faite' | 'echeance'; projet: string | null }) => parJour.set(k, [...(parJour.get(k) ?? []), x]);
  for (const t of taches) if (t.echeance && garder(t.projet_id)) pousser(t.echeance.slice(0, 10), { id: t.id, texte: t.titre, genre: t.fait ? 'faite' : 'tache', projet: t.projet_id });
  for (const e of echeances)
    if (garder(e.projet_id) && e.type !== 'cours') pousser(dayKey(e.debut), { id: e.id, texte: e.titre, heure: e.journee ? undefined : fmtHeure(e.debut), genre: 'echeance', projet: e.projet_id });

  return (
    <div className="page stack">
      <header className="page-head">
        <div>
          <h1 className="display display-xl">Calendrier</h1>
          <p className="muted" style={{ marginTop: 6 }}>
            {titre.charAt(0).toUpperCase() + titre.slice(1)}
          </p>
        </div>
        <div className="inline" style={{ gap: 8 }}>
          <select className="select select-petit" value={projetId} onChange={(e) => setProjetId(e.target.value)} aria-label="Projet">
            <option value="">Tous les projets</option>
            {actifs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nom}
                {enPause(p) ? ' (en pause)' : ''}
              </option>
            ))}
          </select>
          <div className="pills" role="radiogroup" aria-label="Affichage" style={{ display: 'flex', gap: 4 }}>
            {(['semaine', 'mois'] as const).map((m) => (
              <button key={m} role="radio" className="pill sm" aria-checked={mode === m} aria-pressed={mode === m} onClick={() => { setMode(m); setDecalage(0); }}>
                {m === 'semaine' ? 'Semaine' : 'Mois'}
              </button>
            ))}
          </div>
          <button className="icon-btn sm" aria-label="Avant" onClick={() => setDecalage((x) => x - 1)}>
            <span style={{ display: 'flex', transform: 'rotate(180deg)' }}>
              <Icon name="chevronDroite" size={16} />
            </span>
          </button>
          <button className="btn-link" onClick={() => setDecalage(0)} disabled={decalage === 0}>
            Aujourd’hui
          </button>
          <button className="icon-btn sm" aria-label="Après" onClick={() => setDecalage((x) => x + 1)}>
            <Icon name="chevronDroite" size={16} />
          </button>
        </div>
      </header>

      <div className="cal-entete">
        {JOURS.map((j) => (
          <span key={j} className="small muted" style={{ paddingLeft: 8 }}>
            {j}
          </span>
        ))}
      </div>
      <div className={`cal-grille${mode === 'semaine' ? ' cal-semaine' : ''}`}>
        {jours.map((j) => {
          const k = dayKey(j);
          const items = (parJour.get(k) ?? []).sort((a, b) => (a.heure ?? '').localeCompare(b.heure ?? ''));
          const max = mode === 'mois' ? 3 : 12;
          return (
            <div key={k} className={`cal-jour${mode === 'mois' && j.getMonth() !== mois ? ' hors' : ''}${k === dayKey(now) ? ' auj' : ''}`}>
              <span className={`small${k === dayKey(now) ? ' strong' : ' muted'}`}>{j.getDate()}</span>
              {items.slice(0, max).map((x) => (
                <button
                  key={x.id}
                  className={`cal-item ${x.genre}`}
                  title={`${x.texte}${nomProjet(x.projet) ? ` · ${nomProjet(x.projet)}` : ''}`}
                  onClick={() => x.projet && aller('constellation', { projetId: x.projet })}
                >
                  {x.heure && <span className="muted num">{x.heure}</span>}
                  {x.texte}
                </button>
              ))}
              {items.length > max && <span className="tiny muted">et {items.length - max} de plus</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
