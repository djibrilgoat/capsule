import { useEffect, useMemo, useRef, useState, type DragEvent, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import { Icon } from '../brand/icons';
import type { App, CadreHublot, Hublot, ModeleHublots } from '../core/models';
import { insert, list, remove, update } from '../core/repo';
import { norm, plural } from '../lib/format';
import { appView, isTauri } from '../platform';
import { useNoyau } from '../state/noyau';
import { useOverlay, useUi } from '../state/ui';
import { AppGlyph, Field, Modal } from '../ui/kit';
import { CapsuleDock, CapsulesDroite } from './Capsules';
import { MinuteurChip } from './Shell';
import { useVueNative } from './useVueNative';

/**
 * Hublots : 2 à 4 apps côte à côte. Séparateurs à glisser, cadres à échanger,
 * dispositions enregistrées par nom. Pendant un glissement, les apps passent en
 * aperçu : les fenêtres natives captent la souris et masqueraient le mouvement.
 */

interface Modele {
  id: ModeleHublots;
  label: string;
  cols: number[];
  rows: number[][];
}

export const MODELES: Modele[] = [
  { id: '2', label: '2 hublots côte à côte', cols: [50, 50], rows: [[100], [100]] },
  { id: '3-grand', label: '1 grand et 2 petits', cols: [60, 40], rows: [[100], [50, 50]] },
  { id: '3-colonnes', label: '3 colonnes', cols: [33.4, 33.3, 33.3], rows: [[100], [100], [100]] },
  { id: '4', label: 'Grille 2 × 2', cols: [50, 50], rows: [[50, 50], [50, 50]] },
];
const modele = (id: ModeleHublots) => MODELES.find((m) => m.id === id) ?? MODELES[0];
const nbCadres = (rows: number[][]) => rows.reduce((n, r) => n + r.length, 0);

interface Etat {
  id?: string;
  nom?: string;
  modele: ModeleHublots;
  cols: number[];
  rows: number[][];
  cadres: (CadreHublot | null)[];
}

const CLE = 'capsule.hublots';
function lireEtat(): Etat | null {
  try {
    return JSON.parse(sessionStorage.getItem(CLE) ?? 'null') as Etat | null;
  } catch {
    return null;
  }
}

export function Vignette({ id, taille = 44 }: { id: ModeleHublots; taille?: number }) {
  const m = modele(id);
  const g = 3;
  const W = 60;
  const H = 40;
  const rects: { x: number; y: number; w: number; h: number }[] = [];
  let x = 0;
  m.cols.forEach((c, ci) => {
    const w = (W * c) / 100;
    let y = 0;
    m.rows[ci].forEach((r) => {
      const h = (H * r) / 100;
      rects.push({ x: x + g / 2, y: y + g / 2, w: w - g, h: h - g });
      y += h;
    });
    x += w;
  });
  return (
    <svg width={taille * 1.5} height={taille} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} rx="3" fill="none" stroke="currentColor" strokeWidth="1.75" />
      ))}
    </svg>
  );
}

export function Hublots() {
  const { apps } = useNoyau();
  const { pleinEcran, overlays, palette } = useUi();
  const [etat, setEtatBrut] = useState<Etat | null>(lireEtat);
  const [enregistrees, setEnregistrees] = useState<Hublot[]>([]);
  const [apercu, setApercu] = useState(false);
  const [drag, setDrag] = useState<number | null>(null);
  const [enregistrer, setEnregistrer] = useState(false);
  const grille = useRef<HTMLDivElement>(null);

  const setEtat = (e: Etat | null) => {
    setEtatBrut(e);
    try {
      if (e) sessionStorage.setItem(CLE, JSON.stringify(e));
      else sessionStorage.removeItem(CLE);
    } catch {
      // disposition non mémorisée pour la session, sans conséquence
    }
  };
  const charger = () => void list('hublots', '', [], 'updated_at DESC').then(setEnregistrees);
  useEffect(charger, []);

  function choisirModele(id: ModeleHublots) {
    const m = modele(id);
    const n = nbCadres(m.rows);
    const anciens = etat?.cadres ?? [];
    const cadres = Array.from({ length: n }, (_, i) => anciens[i] ?? null);
    // Les apps des cadres en trop se ferment.
    if (isTauri) for (let i = n; i < anciens.length; i++) void appView.close(`app-hub-${i}`).catch(() => undefined);
    setEtat({ modele: id, cols: [...m.cols], rows: m.rows.map((r) => [...r]), cadres, id: etat?.id, nom: etat?.nom });
  }

  function ouvrir(h: Hublot) {
    const m = modele(h.modele);
    const rows = h.tailles.rows && nbCadres(h.tailles.rows) === nbCadres(m.rows) ? h.tailles.rows : m.rows;
    const cols = h.tailles.cols?.length === m.cols.length ? h.tailles.cols : m.cols;
    setEtat({ id: h.id, nom: h.nom, modele: h.modele, cols: [...cols], rows: rows.map((r) => [...r]), cadres: h.cadres });
  }

  const setCadre = (i: number, c: CadreHublot | null) => {
    if (!etat) return;
    const cadres = [...etat.cadres];
    cadres[i] = c;
    setEtat({ ...etat, cadres });
  };

  // ——— Séparateurs ———
  function glisserSeparateur(e: RPointerEvent, type: 'col' | 'row', ci: number, ri = 0) {
    if (!etat || !grille.current) return;
    e.preventDefault();
    setApercu(true);
    const zone = type === 'col' ? grille.current.getBoundingClientRect() : (grille.current.children[ci * 2] as HTMLElement).getBoundingClientRect();
    const depart: Etat = { ...etat, cols: [...etat.cols], rows: etat.rows.map((r) => [...r]) };
    const bouge = (ev: PointerEvent) => {
      if (type === 'col') {
        const avant = depart.cols.slice(0, ci).reduce((a, b) => a + b, 0);
        const paire = depart.cols[ci] + depart.cols[ci + 1];
        const p = ((ev.clientX - zone.left) / zone.width) * 100 - avant;
        const v = Math.max(15, Math.min(paire - 15, p));
        const cols = [...depart.cols];
        cols[ci] = v;
        cols[ci + 1] = paire - v;
        setEtatBrut((s) => (s ? { ...s, cols } : s));
      } else {
        const r = depart.rows[ci];
        const avant = r.slice(0, ri).reduce((a, b) => a + b, 0);
        const paire = r[ri] + r[ri + 1];
        const p = ((ev.clientY - zone.top) / zone.height) * 100 - avant;
        const v = Math.max(15, Math.min(paire - 15, p));
        const rows = depart.rows.map((x) => [...x]);
        rows[ci][ri] = v;
        rows[ci][ri + 1] = paire - v;
        setEtatBrut((s) => (s ? { ...s, rows } : s));
      }
    };
    const fin = () => {
      window.removeEventListener('pointermove', bouge);
      window.removeEventListener('pointerup', fin);
      setApercu(false);
      setEtatBrut((s) => {
        if (s)
          try {
            sessionStorage.setItem(CLE, JSON.stringify(s));
          } catch {
            // ignoré
          }
        return s;
      });
    };
    window.addEventListener('pointermove', bouge);
    window.addEventListener('pointerup', fin);
  }

  // ——— Échange de cadres ———
  const debutEchange = (i: number) => (e: DragEvent) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(i));
    setDrag(i);
    setApercu(true);
  };
  const finEchange = () => {
    setDrag(null);
    setApercu(false);
  };
  const deposer = (j: number) => (e: DragEvent) => {
    e.preventDefault();
    const i = Number(e.dataTransfer.getData('text/plain'));
    if (!etat || Number.isNaN(i) || i === j) return finEchange();
    const cadres = [...etat.cadres];
    [cadres[i], cadres[j]] = [cadres[j], cadres[i]];
    setEtat({ ...etat, cadres });
    finEchange();
  };

  const cache = apercu || overlays > 0 || palette;

  if (!etat) return <Choix enregistrees={enregistrees} onModele={choisirModele} onOuvrir={ouvrir} onSupprimer={(h) => void remove('hublots', h.id).then(charger)} />;

  let index = 0;
  return (
    <div className="hublots">
      <div className="appframe-bar" data-tauri-drag-region>
        {pleinEcran && <CapsuleDock />}
        <span className="app-pastille">
          <Icon name="hublots" size={14} />
        </span>
        <b className="ellipsis" style={{ fontSize: 14 }}>
          {etat.nom ?? 'Côte à côte'}
        </b>
        <span className="small muted ellipsis">{modele(etat.modele).label}</span>
        <span className="spacer" data-tauri-drag-region />
        <button className="btn btn-sm" onClick={() => setEtat(null)}>
          <Vignette id={etat.modele} taille={12} />
          Dispositions
        </button>
        <button className="btn btn-sm" onClick={() => setEnregistrer(true)}>
          Enregistrer
        </button>
        <CapsulesDroite minuteur={<MinuteurChip />} />
      </div>
      <div className="hublots-grille" ref={grille}>
        {etat.cols.map((c, ci) => (
          <ColonneFragment key={ci} dernier={ci === etat.cols.length - 1} onSeparateur={(e) => glisserSeparateur(e, 'col', ci)}>
            <div className="hublots-col" style={{ flexBasis: `${c}%` }}>
              {etat.rows[ci].map((r, ri) => {
                const i = index++;
                return (
                  <RangeeFragment key={ri} dernier={ri === etat.rows[ci].length - 1} onSeparateur={(e) => glisserSeparateur(e, 'row', ci, ri)}>
                    <div className="hublot-place" style={{ flexBasis: `${r}%` }} onDragOver={(e) => e.preventDefault()} onDrop={deposer(i)}>
                      <Cadre
                        index={i}
                        cadre={etat.cadres[i]}
                        apps={apps}
                        cache={cache}
                        apercu={apercu}
                        cible={drag !== null && drag !== i}
                        onChoisir={(a, url) => setCadre(i, { appId: a.id, url: url ?? a.url })}
                        onFermer={() => {
                          if (isTauri) void appView.close(`app-hub-${i}`).catch(() => undefined);
                          setCadre(i, null);
                        }}
                        onDragStart={debutEchange(i)}
                        onDragEnd={finEchange}
                      />
                    </div>
                  </RangeeFragment>
                );
              })}
            </div>
          </ColonneFragment>
        ))}
      </div>
      {enregistrer && (
        <Enregistrer
          etat={etat}
          onClose={() => setEnregistrer(false)}
          onFait={(h) => {
            setEtat({ ...etat, id: h.id, nom: h.nom });
            charger();
          }}
        />
      )}
    </div>
  );
}

function ColonneFragment({ children, dernier, onSeparateur }: { children: ReactNode; dernier: boolean; onSeparateur: (e: RPointerEvent) => void }) {
  return (
    <>
      {children}
      {!dernier && <div className="hublots-sep vertical" role="separator" aria-orientation="vertical" aria-label="Glisser pour redimensionner" onPointerDown={onSeparateur} />}
    </>
  );
}

function RangeeFragment({ children, dernier, onSeparateur }: { children: ReactNode; dernier: boolean; onSeparateur: (e: RPointerEvent) => void }) {
  return (
    <>
      {children}
      {!dernier && <div className="hublots-sep horizontal" role="separator" aria-orientation="horizontal" aria-label="Glisser pour redimensionner" onPointerDown={onSeparateur} />}
    </>
  );
}

function Cadre({
  index,
  cadre,
  apps,
  cache,
  apercu,
  cible,
  onChoisir,
  onFermer,
  onDragStart,
  onDragEnd,
}: {
  index: number;
  cadre: CadreHublot | null;
  apps: App[];
  cache: boolean;
  apercu: boolean;
  cible: boolean;
  onChoisir: (a: App, url?: string | null) => void;
  onFermer: () => void;
  onDragStart: (e: DragEvent) => void;
  onDragEnd: () => void;
}) {
  const [choix, setChoix] = useState(false);
  const [cle, setCle] = useState(0);
  const host = useRef<HTMLDivElement>(null);
  const app = cadre ? apps.find((a) => a.id === cadre.appId) : undefined;
  const url = app ? cadre?.url ?? app.url : null;
  const label = `app-hub-${index}`;
  useVueNative(host, label, url, cache, cle);

  return (
    <div className={`hublot${cible ? ' cible' : ''}`}>
      <div className="hublot-barre" draggable={!!app} onDragStart={onDragStart} onDragEnd={onDragEnd} title={app ? 'Glisse sur un autre hublot pour les échanger' : undefined}>
        {app ? (
          <>
            <span className="muted" style={{ display: 'flex' }}>
              <AppGlyph app={app} size={14} />
            </span>
            <span className="ellipsis strong small">{app.nom}</span>
            <span className="spacer" />
            <button className="icon-btn sm nu" aria-label={`Recharger ${app.nom}`} title="Recharger" onClick={() => setCle((k) => k + 1)}>
              <Icon name="recharger" size={13} />
            </button>
            <button className="icon-btn sm nu" aria-label={`Changer l’app du hublot ${index + 1}`} title="Changer d’app" onClick={() => setChoix(true)}>
              <Icon name="synchro" size={13} />
            </button>
            <button className="icon-btn sm nu" aria-label={`Fermer le hublot ${index + 1}`} title="Fermer le hublot" onClick={onFermer}>
              <Icon name="fermer" size={13} />
            </button>
          </>
        ) : (
          <span className="small muted">Hublot {index + 1}</span>
        )}
      </div>
      <div className="hublot-zone" ref={host}>
        {!app && (
          <button className="hublot-vide" onClick={() => setChoix(true)}>
            <span className="hublot-plus">
              <Icon name="plus" size={22} />
            </span>
            Choisir une app
          </button>
        )}
        {app && !url && <p className="small muted hublot-centre">{app.nom} n’a pas d’adresse.</p>}
        {app && url && !isTauri && !apercu && (
          <iframe key={`${url}-${cle}`} src={url} title={app.nom} sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-downloads" referrerPolicy="no-referrer" />
        )}
        {app && (apercu || (isTauri && cache)) && (
          <div className="hublot-apercu">
            <span className="app-pastille" style={{ width: 40, height: 40, flexBasis: 40 }}>
              <AppGlyph app={app} size={20} />
            </span>
            <span className="strong">{app.nom}</span>
          </div>
        )}
        {choix && <ChoixApp apps={apps} onClose={() => setChoix(false)} onChoisir={(a) => { setChoix(false); onChoisir(a); }} />}
      </div>
    </div>
  );
}

function ChoixApp({ apps, onClose, onChoisir }: { apps: App[]; onClose: () => void; onChoisir: (a: App) => void }) {
  useOverlay(true);
  const [q, setQ] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const liste = useMemo(() => apps.filter((a) => a.type !== 'interne' && a.url && norm(a.nom).includes(norm(q))), [apps, q]);
  useEffect(() => {
    const clic = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && onClose();
    const echap = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('mousedown', clic);
    document.addEventListener('keydown', echap);
    return () => {
      document.removeEventListener('mousedown', clic);
      document.removeEventListener('keydown', echap);
    };
  }, [onClose]);
  return (
    <div className="hublot-choix" ref={ref} role="dialog" aria-label="Choisir une app">
      <input className="input" autoFocus placeholder="Rechercher une app…" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && liste[0] && onChoisir(liste[0])} />
      <div className="hublot-choix-liste">
        {liste.map((a) => (
          <button key={a.id} className="palette-item" onClick={() => onChoisir(a)}>
            <span className="ico">
              <AppGlyph app={a} size={18} />
            </span>
            <span className="grow ellipsis">{a.nom}</span>
          </button>
        ))}
        {liste.length === 0 && <p className="small muted" style={{ padding: 12 }}>Aucune app ne correspond.</p>}
      </div>
    </div>
  );
}

function Choix({
  enregistrees,
  onModele,
  onOuvrir,
  onSupprimer,
}: {
  enregistrees: Hublot[];
  onModele: (id: ModeleHublots) => void;
  onOuvrir: (h: Hublot) => void;
  onSupprimer: (h: Hublot) => void;
}) {
  const { apps } = useNoyau();
  const { pleinEcran } = useUi();
  return (
    <div className="page stack" style={{ padding: '72px 32px 32px' }}>
      <div className="zone-drag" data-tauri-drag-region />
      {pleinEcran && (
        <div className="flottant-gauche">
          <CapsuleDock />
        </div>
      )}
      <div className="flottant-droite">
        <CapsulesDroite minuteur={<MinuteurChip />} />
      </div>
      <div>
        <p className="kicker">Deux à quatre apps, l’ancien Hublots</p>
        <h1 className="display display-xl" style={{ marginTop: 6 }}>
          Côte à côte
        </h1>
      </div>
      <section className="stack-sm">
        <h2 className="kicker">Choisis une disposition</h2>
        <div className="hublots-modeles">
          {MODELES.map((m) => (
            <button key={m.id} className="hublots-modele" onClick={() => onModele(m.id)}>
              <Vignette id={m.id} />
              <span className="strong">{m.label}</span>
              <span className="tiny muted">{plural(nbCadres(m.rows), 'hublot', 'hublots')}</span>
            </button>
          ))}
        </div>
      </section>
      <section className="stack-sm">
        <h2 className="kicker">Tes dispositions</h2>
        {enregistrees.length === 0 && <p className="muted">Ouvre une disposition, place tes apps, puis clique sur « Enregistrer » pour la retrouver ici en un clic.</p>}
        <div className="grid-fill">
          {enregistrees.map((h) => (
            <div key={h.id} className="card tight inline" style={{ flexWrap: 'nowrap', gap: 14 }}>
              <button className="hublots-ouvrir" onClick={() => onOuvrir(h)} aria-label={`Ouvrir la disposition ${h.nom}`}>
                <span className="muted" style={{ display: 'flex' }}>
                  <Vignette id={h.modele} taille={30} />
                </span>
                <span className="grow" style={{ minWidth: 0 }}>
                  <span className="strong ellipsis" style={{ display: 'block' }}>
                    {h.nom}
                  </span>
                  <span className="tiny muted ellipsis" style={{ display: 'block' }}>
                    {h.cadres.map((c) => (c ? apps.find((a) => a.id === c.appId)?.nom : null)).filter(Boolean).join(' · ') || 'Aucune app'}
                  </span>
                </span>
              </button>
              <button className="icon-btn sm" aria-label={`Supprimer la disposition ${h.nom}`} title="Supprimer" onClick={() => onSupprimer(h)}>
                <Icon name="poubelle" size={14} />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function Enregistrer({ etat, onClose, onFait }: { etat: Etat; onClose: () => void; onFait: (h: Hublot) => void }) {
  const [nom, setNom] = useState(etat.nom ?? '');
  async function ok(commeNouvelle = false) {
    const n = nom.trim();
    if (!n) return;
    const data = { nom: n, modele: etat.modele, cadres: etat.cadres, tailles: { cols: etat.cols, rows: etat.rows } };
    let h: Hublot;
    if (etat.id && !commeNouvelle) {
      await update('hublots', etat.id, data);
      h = { ...(await list('hublots', 'id = ?', [etat.id]))[0] };
    } else h = await insert('hublots', data);
    onFait(h);
    onClose();
  }
  return (
    <Modal
      titre="Enregistrer la disposition"
      kicker="Côte à côte"
      onClose={onClose}
      actions={
        <>
          <button className="btn" onClick={onClose}>
            Annuler
          </button>
          {etat.id && (
            <button className="btn" onClick={() => void ok(true)} disabled={!nom.trim()}>
              Enregistrer une copie
            </button>
          )}
          <button className="btn btn-primary" onClick={() => void ok()} disabled={!nom.trim()}>
            Enregistrer
          </button>
        </>
      }
    >
      <Field label="Nom" hint="Ex. : Révisions, Client Boulangerie, Mémoire.">
        <input className="input" value={nom} onChange={(e) => setNom(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void ok()} autoFocus />
      </Field>
    </Modal>
  );
}
