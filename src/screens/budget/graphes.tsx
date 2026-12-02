import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { Fuite, Mois, PointCourbe } from '../../core/budget/calcul';
import { FAMILLES, nomMarchand, type Famille } from '../../core/budget/categories';
import { fmtEuros } from '../../lib/format';

export const eur = (c: number) => fmtEuros(Math.round(c) / 100);
export const eurRond = (c: number) => fmtEuros(Math.round(c / 100));
const jourCourt = (j: string) => new Date(`${j}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }).replace('.', '');
const NOMS_MOIS = (m: string) => new Date(`${m}-15T12:00:00`).toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '');

function useLargeur<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [l, setL] = useState(600);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setL(Math.max(240, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, l];
}

function Bulle({ x, y, children, largeur }: { x: number; y: number; children: ReactNode; largeur: number }) {
  const gauche = x > largeur - 170;
  return (
    <div className="bviz-bulle" role="status" style={{ left: gauche ? undefined : x + 12, right: gauche ? largeur - x + 12 : undefined, top: Math.max(0, y - 10) }}>
      {children}
    </div>
  );
}

/* ——— Courbe du solde : passé en trait plein, prévision en pointillé, découvert en repère ——— */

export function CourbeSolde({ points, decouvert, aujourdhui }: { points: PointCourbe[]; decouvert: number; aujourdhui: string }) {
  const [ref, W] = useLargeur<HTMLDivElement>();
  const [survol, setSurvol] = useState<number | null>(null);
  const H = 230;
  const m = { g: 8, d: 8, h: 16, b: 26 };
  if (points.length < 2) return <p className="muted small">La courbe apparaît dès que deux jours de solde sont connus.</p>;
  const vals = points.map((p) => p.centimes);
  const bas = Math.min(...vals, -decouvert);
  const haut = Math.max(...vals, 0);
  const marge = Math.max(2000, (haut - bas) * 0.12);
  const y0 = bas - marge;
  const y1 = haut + marge;
  const X = (i: number) => m.g + (i / (points.length - 1)) * (W - m.g - m.d);
  const Y = (v: number) => m.h + (1 - (v - y0) / (y1 - y0)) * (H - m.h - m.b);
  const iAuj = points.findIndex((p) => p.jour === aujourdhui);
  const trace = (l: PointCourbe[], o: number) => l.map((p, i) => `${i ? 'L' : 'M'}${X(i + o).toFixed(1)},${Y(p.centimes).toFixed(1)}`).join(' ');
  const passe = points.filter((p) => !p.projete);
  const futur = points.slice(Math.max(0, passe.length - 1));
  const fin = points[points.length - 1];
  const graduations = [y1 - marge, (y1 + y0) / 2, y0 + marge].map((v) => Math.round(v / 10000) * 10000);
  const etiquettes = [0, Math.floor(points.length / 2), points.length - 1];

  const bouger = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.round(((e.clientX - r.left - m.g) / (W - m.g - m.d)) * (points.length - 1));
    setSurvol(Math.max(0, Math.min(points.length - 1, i)));
  };
  const p = survol !== null ? points[survol] : null;

  return (
    <div ref={ref} className="bviz" style={{ height: H }}>
      <svg width={W} height={H} role="img" aria-label={`Solde total jour par jour, puis prévision jusqu'à la paie : ${eur(fin.centimes)} le ${jourCourt(fin.jour)}.`} onPointerMove={bouger} onPointerLeave={() => setSurvol(null)}>
        {graduations.map((g) => (
          <g key={g}>
            <line x1={m.g} x2={W - m.d} y1={Y(g)} y2={Y(g)} className="bviz-grille" />
            <text x={W - m.d} y={Y(g) - 4} textAnchor="end" className="bviz-axe">
              {eurRond(g)}
            </text>
          </g>
        ))}
        <line x1={m.g} x2={W - m.d} y1={Y(0)} y2={Y(0)} className="bviz-zero" />
        <text x={m.g} y={Y(0) - 5} className="bviz-axe">
          0 €
        </text>
        {decouvert > 0 && (
          <>
            <line x1={m.g} x2={W - m.d} y1={Y(-decouvert)} y2={Y(-decouvert)} className="bviz-decouvert" />
            <text x={m.g} y={Y(-decouvert) + 14} className="bviz-axe bviz-axe-alerte">
              Découvert autorisé {eurRond(-decouvert)}
            </text>
          </>
        )}
        <path d={`${trace(passe, 0)} L${X(passe.length - 1)},${Y(y0)} L${X(0)},${Y(y0)} Z`} className="bviz-aire" />
        <path d={trace(passe, 0)} className="bviz-ligne bviz-trace" pathLength={1} />
        {futur.length > 1 && <path d={trace(futur, passe.length - 1)} className="bviz-ligne bviz-prevision" />}
        {iAuj >= 0 && <circle cx={X(iAuj)} cy={Y(points[iAuj].centimes)} r={4.5} className="bviz-point" />}
        {futur.length > 1 && <circle cx={X(points.length - 1)} cy={Y(fin.centimes)} r={4} className="bviz-point bviz-point-creux" />}
        {etiquettes.map((i) => (
          <text key={i} x={X(i)} y={H - 6} textAnchor={i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'} className="bviz-axe">
            {jourCourt(points[i].jour)}
          </text>
        ))}
        {p && survol !== null && (
          <g pointerEvents="none">
            <line x1={X(survol)} x2={X(survol)} y1={m.h} y2={H - m.b} className="bviz-viseur" />
            <circle cx={X(survol)} cy={Y(p.centimes)} r={4.5} className="bviz-point" />
          </g>
        )}
      </svg>
      {p && survol !== null && (
        <Bulle x={X(survol)} y={Y(p.centimes)} largeur={W}>
          <span className="tiny muted">
            {jourCourt(p.jour)}
            {p.projete ? ' · prévision' : p.jour === aujourdhui ? " · aujourd'hui" : ''}
          </span>
          <b className="num">{eur(p.centimes)}</b>
        </Bulle>
      )}
    </div>
  );
}

/* ——— Où part l'argent : une barre découpée par famille, légende chiffrée ——— */

export function BarreFamilles({ items }: { items: { famille: Famille; centimes: number }[] }) {
  const [survol, setSurvol] = useState<Famille | null>(null);
  const total = items.reduce((s, x) => s + x.centimes, 0);
  if (!total) return <p className="muted small">Pas encore de dépense sur cette période.</p>;
  return (
    <div className="stack-sm">
      <div className="bviz-barre" role="img" aria-label={items.map((x) => `${FAMILLES[x.famille].label} ${eurRond(x.centimes)}`).join(', ')}>
        {items.map((x) => (
          <span
            key={x.famille}
            className={survol && survol !== x.famille ? 'pale' : ''}
            style={{ flexGrow: x.centimes, background: FAMILLES[x.famille].couleur }}
            onPointerEnter={() => setSurvol(x.famille)}
            onPointerLeave={() => setSurvol(null)}
            title={`${FAMILLES[x.famille].label} : ${eur(x.centimes)}`}
          />
        ))}
      </div>
      <ul className="bviz-legende">
        {items.map((x) => (
          <li key={x.famille} className={survol === x.famille ? 'actif' : ''} onPointerEnter={() => setSurvol(x.famille)} onPointerLeave={() => setSurvol(null)}>
            <span className="pastille" style={{ background: FAMILLES[x.famille].couleur }} />
            <span className="grow">{FAMILLES[x.famille].label}</span>
            <span className="num strong">{eurRond(x.centimes)}</span>
            <span className="num tiny muted" style={{ width: 38, textAlign: 'right' }}>
              {Math.round((x.centimes / total) * 100)} %
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ListeFuites({ fuites }: { fuites: Fuite[] }) {
  if (!fuites.length) return <p className="small muted">Aucune petite dépense ne se répète trop. Bien joué.</p>;
  return (
    <ul className="bviz-legende">
      {fuites.map((f) => (
        <li key={f.marchand}>
          <span className="grow">
            <span className="strong">{nomMarchand(f.marchand)}</span>
            <span className="tiny muted"> · {f.nb} fois en 30 jours</span>
          </span>
          <span className="num strong">{eur(f.centimes)}</span>
        </li>
      ))}
    </ul>
  );
}

/* ——— Mois par mois : ce qui rentre et ce qui sort ——— */

export function MoisBarres({ mois }: { mois: Mois[] }) {
  const [ref, W] = useLargeur<HTMLDivElement>();
  const [survol, setSurvol] = useState<number | null>(null);
  const [tableau, setTableau] = useState(false);
  const H = 170;
  const b = 22;
  if (!mois.length) return <p className="muted small">Importe un relevé pour voir tes mois.</p>;
  const max = Math.max(...mois.map((x) => Math.max(x.entrees + x.recu, x.sorties)), 1);
  const largeurGroupe = (W - 8) / mois.length;
  const barre = Math.min(26, (largeurGroupe - 14) / 2);
  const Y = (v: number) => (H - b - 8) * (v / max);
  const x = mois[survol ?? -1];
  return (
    <div className="stack-sm">
      <div className="inline" style={{ gap: 14 }}>
        <span className="bviz-cle">
          <span className="pastille" style={{ background: 'var(--b-entrees)' }} />
          Rentré (paie, aides, prêts de proches)
        </span>
        <span className="bviz-cle">
          <span className="pastille" style={{ background: 'var(--b-sorties)' }} />
          Dépensé
        </span>
        <button className="btn-link tiny" style={{ marginLeft: 'auto' }} onClick={() => setTableau((t) => !t)}>
          {tableau ? 'Voir le graphique' : 'Voir en tableau'}
        </button>
      </div>
      {tableau ? (
        <table className="bviz-table">
          <thead>
            <tr>
              <th>Mois</th>
              <th>Rentré</th>
              <th>dont proches</th>
              <th>Dépensé</th>
              <th>Frais</th>
            </tr>
          </thead>
          <tbody>
            {mois.map((x) => (
              <tr key={x.mois}>
                <td>{NOMS_MOIS(x.mois)}</td>
                <td className="num">{eurRond(x.entrees + x.recu)}</td>
                <td className="num">{eurRond(x.recu)}</td>
                <td className="num">{eurRond(x.sorties)}</td>
                <td className="num">{eur(x.frais)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div ref={ref} className="bviz" style={{ height: H }}>
          <svg width={W} height={H} role="img" aria-label="Rentrées et dépenses par mois">
            <line x1={4} x2={W - 4} y1={H - b} y2={H - b} className="bviz-zero" />
            {mois.map((x, i) => {
              const cx = 4 + largeurGroupe * i + largeurGroupe / 2;
              const he = Y(x.entrees + x.recu);
              const hs = Y(x.sorties);
              return (
                <g key={x.mois} onPointerEnter={() => setSurvol(i)} onPointerLeave={() => setSurvol(null)}>
                  <rect x={cx - largeurGroupe / 2} y={0} width={largeurGroupe} height={H} fill="transparent" />
                  <path d={barreArrondie(cx - barre - 1, H - b, barre, he)} fill="var(--b-entrees)" opacity={survol !== null && survol !== i ? 0.45 : 1} />
                  <path d={barreArrondie(cx + 1, H - b, barre, hs)} fill="var(--b-sorties)" opacity={survol !== null && survol !== i ? 0.45 : 1} />
                  <text x={cx} y={H - 6} textAnchor="middle" className="bviz-axe">
                    {NOMS_MOIS(x.mois)}
                  </text>
                </g>
              );
            })}
          </svg>
          {x && survol !== null && (
            <Bulle x={4 + largeurGroupe * survol + largeurGroupe / 2} y={30} largeur={W}>
              <span className="tiny muted">{new Date(`${x.mois}-15T12:00:00`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</span>
              <span className="small">
                Rentré <b className="num">{eurRond(x.entrees + x.recu)}</b>
              </span>
              {x.recu > 0 && <span className="tiny muted">dont {eurRond(x.recu)} de proches</span>}
              <span className="small">
                Dépensé <b className="num">{eurRond(x.sorties)}</b>
              </span>
              {x.frais > 0 && <span className="tiny muted">dont {eur(x.frais)} de frais bancaires</span>}
            </Bulle>
          )}
        </div>
      )}
    </div>
  );
}

/** Barre verticale posée sur la ligne de base, coins du haut arrondis (4 px). */
function barreArrondie(x: number, base: number, l: number, h: number): string {
  if (h <= 0) return '';
  const r = Math.min(4, h, l / 2);
  const y = base - h;
  return `M${x},${base} V${y + r} Q${x},${y} ${x + r},${y} H${x + l - r} Q${x + l},${y} ${x + l},${y + r} V${base} Z`;
}

/** Un montant qui compte jusqu'à sa valeur (une demi-seconde), sauf si le système demande moins de mouvement. */
export function NombreAnime({ centimes, format = eur }: { centimes: number; format?: (c: number) => string }) {
  const [affiche, setAffiche] = useState(0);
  const depart = useRef(0);
  useEffect(() => {
    const de = depart.current;
    depart.current = centimes;
    if (de === centimes || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setAffiche(centimes);
      return;
    }
    const t0 = performance.now();
    let id = 0;
    const pas = (t: number) => {
      const k = Math.min(1, (t - t0) / 550);
      const e = 1 - (1 - k) ** 3;
      setAffiche(Math.round(de + (centimes - de) * e));
      if (k < 1) id = requestAnimationFrame(pas);
    };
    id = requestAnimationFrame(pas);
    return () => cancelAnimationFrame(id);
  }, [centimes]);
  return <>{format(affiche)}</>;
}
