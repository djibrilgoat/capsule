import { useCallback, useEffect, useMemo, useRef, useState, type ClipboardEvent, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { Icon } from '../../brand/icons';
import { adresse, affichage, Calcul, estErreur, FONCTIONS, formaterNombre, lettre, valeurBrute, type Valeur } from '../../core/grille/formules';
import type { DonneesGrille } from '../../core/models';
import { Modal } from '../../ui/kit';

const HAUTEUR = 30;
const LARGEUR = 120;
const MARGE = 8;

interface Pos {
  c: number;
  l: number;
}
const bornes = (a: Pos, b: Pos) => ({ c1: Math.min(a.c, b.c), c2: Math.max(a.c, b.c), l1: Math.min(a.l, b.l), l2: Math.max(a.l, b.l) });

/** Le tableur : sélection, saisie, formules, copier-coller avec Excel, tri, annuler. */
export function Editeur({ donnees, onChange }: { donnees: DonneesGrille; onChange: (d: DonneesGrille) => void }) {
  const [sel, setSel] = useState<Pos>({ c: 0, l: 0 });
  const [ancre, setAncre] = useState<Pos>({ c: 0, l: 0 });
  const [edition, setEdition] = useState<string | null>(null);
  const [depuisBarre, setDepuisBarre] = useState(false);
  const [menu, setMenu] = useState<Pos | null>(null);
  const [reglageListe, setReglageListe] = useState(false);
  const [vue, setVue] = useState({ haut: 0, hauteur: 600 });
  const historique = useRef<DonneesGrille[]>([]);
  const futur = useRef<DonneesGrille[]>([]);
  const zone = useRef<HTMLDivElement>(null);
  const glisse = useRef(false);
  const redim = useRef<{ col: number; x: number; l: number } | null>(null);

  const calc = useMemo(() => new Calcul(donnees.cellules, donnees.lignes, donnees.colonnes), [donnees]);
  const largeur = (c: number) => donnees.largeurs?.[lettre(c)] ?? LARGEUR;
  const brut = (p: Pos) => donnees.cellules[adresse(p.c, p.l)] ?? '';
  const b = bornes(sel, ancre);

  /** Toute modification passe ici : historique pour annuler, puis enregistrement. */
  const modifier = useCallback(
    (f: (d: DonneesGrille) => DonneesGrille) => {
      historique.current.push(donnees);
      if (historique.current.length > 100) historique.current.shift();
      futur.current = [];
      onChange(f(donnees));
    },
    [donnees, onChange],
  );

  const ecrire = (cellules: Record<string, string>) =>
    modifier((d) => {
      const n = { ...d.cellules };
      let lignes = d.lignes;
      let colonnes = d.colonnes;
      for (const [k, v] of Object.entries(cellules)) {
        if (v === '') delete n[k];
        else n[k] = v;
        const m = k.match(/^([A-Z]+)(\d+)$/)!;
        lignes = Math.max(lignes, parseInt(m[2], 10) + 5);
        colonnes = Math.max(colonnes, [...m[1]].reduce((s, ch) => s * 26 + ch.charCodeAt(0) - 64, 0) + 1);
      }
      return { ...d, cellules: n, lignes, colonnes };
    });

  const aller = (p: Pos, etendre = false) => {
    const q = { c: Math.max(0, Math.min(donnees.colonnes - 1, p.c)), l: Math.max(0, p.l) };
    if (q.l >= donnees.lignes) onChange({ ...donnees, lignes: q.l + 20 });
    setSel(q);
    if (!etendre) setAncre(q);
    // Garder la cellule visible.
    const z = zone.current;
    if (z) {
      const y = (q.l + 1) * HAUTEUR;
      if (y < z.scrollTop + HAUTEUR * 1.5) z.scrollTop = y - HAUTEUR * 1.5;
      else if (y + HAUTEUR > z.scrollTop + z.clientHeight) z.scrollTop = y + HAUTEUR - z.clientHeight;
    }
  };

  const valider = (suivant?: Pos) => {
    if (edition !== null && edition !== brut(sel)) ecrire({ [adresse(sel.c, sel.l)]: edition.trim() === '' ? '' : edition });
    setEdition(null);
    setDepuisBarre(false);
    if (suivant) aller(suivant);
    zone.current?.focus();
  };

  const annuler = () => {
    const prec = historique.current.pop();
    if (!prec) return;
    futur.current.push(donnees);
    onChange(prec);
  };
  const refaire = () => {
    const s = futur.current.pop();
    if (!s) return;
    historique.current.push(donnees);
    onChange(s);
  };

  /* ——— Menus déroulants ——— */
  const choisir = (o: string) => {
    if (!menu) return;
    ecrire({ [adresse(menu.c, menu.l)]: o });
    setMenu(null);
    zone.current?.focus();
  };
  /** Les choix proposés à l'ouverture : la liste déjà là, sinon les mots séparés par des virgules de la case. */
  const choixInitiaux = (): string[] => {
    const existant = donnees.listes?.[adresse(sel.c, sel.l)];
    if (existant) return existant;
    const r = brut(sel);
    return r && !r.startsWith('=') && r.includes(',') ? [...new Set(r.split(',').map((x) => x.trim()).filter(Boolean))] : [];
  };
  const appliquerListe = (choix: string[] | null) => {
    const source = brut(sel);
    modifier((d) => {
      const listes = { ...d.listes };
      const cellules = { ...d.cellules };
      for (let l = b.l1; l <= b.l2; l++)
        for (let c = b.c1; c <= b.c2; c++) {
          const a = adresse(c, l);
          if (choix && choix.length) {
            listes[a] = choix;
            // La case qui contenait la liste « mot, mot, mot » devient un vrai menu, vide pour l'instant.
            if (cellules[a] && cellules[a].includes(',') && cellules[a] === source && !source.startsWith('=')) delete cellules[a];
          } else delete listes[a];
        }
      return { ...d, listes, cellules };
    });
    setReglageListe(false);
    zone.current?.focus();
  };

  const effacerSelection = () => {
    const vide: Record<string, string> = {};
    for (let l = b.l1; l <= b.l2; l++) for (let c = b.c1; c <= b.c2; c++) if (donnees.cellules[adresse(c, l)]) vide[adresse(c, l)] = '';
    if (Object.keys(vide).length) ecrire(vide);
  };

  /* ——— Clavier ——— */
  const touche = (e: KeyboardEvent<HTMLDivElement>) => {
    const ctrl = e.ctrlKey || e.metaKey;
    if (menu) {
      if (e.key === 'Escape') {
        e.preventDefault();
        setMenu(null);
      }
      return;
    }
    // Une case à menu déroulant : Entrée, F2, espace, Alt + flèche bas ou une lettre ouvrent le menu.
    if (edition === null && donnees.listes?.[adresse(sel.c, sel.l)] && !ctrl && (e.key === 'Enter' || e.key === 'F2' || (e.altKey && e.key === 'ArrowDown') || (e.key.length === 1 && !e.altKey))) {
      e.preventDefault();
      setMenu(sel);
      return;
    }
    if (edition !== null) {
      // Frappe rapide : les lettres tapées avant que la case de saisie prenne la main ne se perdent pas.
      if (e.target === zone.current && e.key.length === 1 && !ctrl && !e.altKey) {
        e.preventDefault();
        setEdition((v) => (v ?? '') + e.key);
      }
      return;
    }
    const deplacements: Record<string, Pos> = {
      ArrowUp: { c: sel.c, l: sel.l - 1 },
      ArrowDown: { c: sel.c, l: sel.l + 1 },
      ArrowLeft: { c: sel.c - 1, l: sel.l },
      ArrowRight: { c: sel.c + 1, l: sel.l },
    };
    if (deplacements[e.key]) {
      e.preventDefault();
      aller(deplacements[e.key], e.shiftKey);
    } else if (e.key === 'Tab') {
      e.preventDefault();
      aller({ c: sel.c + (e.shiftKey ? -1 : 1), l: sel.l });
    } else if (e.key === 'Enter' || e.key === 'F2') {
      e.preventDefault();
      setEdition(brut(sel));
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      effacerSelection();
    } else if (ctrl && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) refaire();
      else annuler();
    } else if (ctrl && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      refaire();
    } else if (ctrl && e.key.toLowerCase() === 'a') {
      e.preventDefault();
      setAncre({ c: 0, l: 0 });
      setSel({ c: donnees.colonnes - 1, l: donnees.lignes - 1 });
    } else if (!ctrl && !e.altKey && e.key.length === 1) {
      e.preventDefault();
      setEdition(e.key);
    }
  };

  /* ——— Copier, coller (aussi depuis et vers Excel et Google Sheets) ——— */
  const copier = (e: ClipboardEvent<HTMLDivElement>) => {
    if (edition !== null) return;
    e.preventDefault();
    const lignes: string[] = [];
    for (let l = b.l1; l <= b.l2; l++) {
      const vals: string[] = [];
      for (let c = b.c1; c <= b.c2; c++) {
        const a = adresse(c, l);
        const r = donnees.cellules[a] ?? '';
        vals.push(r.startsWith('=') ? affichage(r, calc.valeur(a)) : r);
      }
      lignes.push(vals.join('\t'));
    }
    e.clipboardData.setData('text/plain', lignes.join('\n'));
  };
  const coller = (e: ClipboardEvent<HTMLDivElement>) => {
    if (edition !== null) return;
    e.preventDefault();
    const texte = e.clipboardData.getData('text/plain').replace(/\r/g, '').replace(/\n$/, '');
    if (!texte) return;
    const cellules: Record<string, string> = {};
    texte.split('\n').forEach((ligne, i) => ligne.split('\t').forEach((v, j) => (cellules[adresse(sel.c + j, sel.l + i)] = v.trim())));
    ecrire(cellules);
  };

  /* ——— Souris ——— */
  const cellule = (e: PointerEvent): Pos | null => {
    const t = (e.target as HTMLElement).closest('[data-c]') as HTMLElement | null;
    return t ? { c: Number(t.dataset.c), l: Number(t.dataset.l) } : null;
  };
  const appui = (e: PointerEvent<HTMLDivElement>) => {
    if (menu) setMenu(null);
    if (redim.current) return;
    const p = cellule(e);
    if (!p) return;
    if (edition !== null && !depuisBarre) valider();
    if (edition !== null && depuisBarre && edition.startsWith('=')) {
      // En tapant une formule, un clic sur une cellule ajoute son adresse.
      e.preventDefault();
      setEdition(edition + adresse(p.c, p.l));
      return;
    }
    glisse.current = true;
    if (e.shiftKey) setSel(p);
    else {
      setSel(p);
      setAncre(p);
    }
    zone.current?.focus();
  };
  const bouge = (e: PointerEvent<HTMLDivElement>) => {
    if (redim.current) {
      const r = redim.current;
      const w = Math.max(50, Math.min(600, r.l + e.clientX - r.x));
      onChange({ ...donnees, largeurs: { ...donnees.largeurs, [lettre(r.col)]: w } });
      return;
    }
    if (!glisse.current) return;
    const p = cellule(e);
    if (p) setSel(p);
  };
  const relache = () => {
    glisse.current = false;
    redim.current = null;
  };

  useEffect(() => {
    const z = zone.current;
    if (!z) return;
    const maj = () => setVue({ haut: z.scrollTop, hauteur: z.clientHeight });
    maj();
    z.addEventListener('scroll', maj, { passive: true });
    window.addEventListener('resize', maj);
    return () => {
      z.removeEventListener('scroll', maj);
      window.removeEventListener('resize', maj);
    };
  }, []);

  /* ——— Tri d'une colonne ——— */
  const trier = (sens: 1 | -1) => {
    const debut = donnees.entete ? 1 : 0;
    let fin = debut;
    for (const k of Object.keys(donnees.cellules)) {
      const m = k.match(/(\d+)$/);
      if (m) fin = Math.max(fin, parseInt(m[1], 10));
    }
    const lignes: Record<string, string>[] = [];
    for (let l = debut; l < fin; l++) {
      const r: Record<string, string> = {};
      for (let c = 0; c < donnees.colonnes; c++) {
        const v = donnees.cellules[adresse(c, l)];
        if (v) r[c] = v;
      }
      lignes.push(r);
    }
    // Une formule se trie à part (en fin) : la déplacer changerait ce qu'elle cite.
    const cle = (r: Record<string, string>): Valeur => {
      const v = r[sel.c];
      return !v || v.startsWith('=') ? '' : valeurBrute(v);
    };
    lignes.sort((x, y) => {
      const a = cle(x);
      const bb = cle(y);
      if (a === '' && bb !== '') return 1;
      if (bb === '' && a !== '') return -1;
      if (typeof a === 'number' && typeof bb === 'number') return (a - bb) * sens;
      if (typeof a === 'number') return -1;
      if (typeof bb === 'number') return 1;
      return String(a).localeCompare(String(bb), 'fr', { numeric: true }) * sens;
    });
    modifier((d) => {
      const n: Record<string, string> = {};
      for (const [k, v] of Object.entries(d.cellules)) {
        const m = k.match(/^([A-Z]+)(\d+)$/)!;
        if (parseInt(m[2], 10) - 1 < debut) n[k] = v;
      }
      lignes.forEach((r, i) => Object.entries(r).forEach(([c, v]) => (n[adresse(Number(c), debut + i)] = v)));
      return { ...d, cellules: n };
    });
  };

  /* ——— Barre d'état : somme, moyenne, nombre ——— */
  const stats = useMemo(() => {
    let nb = 0;
    let n = 0;
    let somme = 0;
    for (let l = b.l1; l <= b.l2; l++)
      for (let c = b.c1; c <= b.c2; c++) {
        const a = adresse(c, l);
        if (!donnees.cellules[a]) continue;
        nb++;
        const v = calc.valeur(a);
        if (typeof v === 'number') {
          n++;
          somme += v;
        }
      }
    return { nb, n, somme };
  }, [b.l1, b.l2, b.c1, b.c2, donnees.cellules, calc]);

  /* ——— Lignes visibles seulement (grandes feuilles) ——— */
  const premiere = Math.max(0, Math.floor(vue.haut / HAUTEUR) - 10);
  const derniere = Math.min(donnees.lignes, Math.ceil((vue.haut + vue.hauteur) / HAUTEUR) + 10);
  const colonnes = Array.from({ length: donnees.colonnes }, (_, c) => c);
  const total = colonnes.reduce((s, c) => s + largeur(c), 46);

  const motEnCours = edition?.startsWith('=') ? edition.match(/([A-Za-z.]+)$/)?.[1]?.toUpperCase() ?? '' : '';
  const suggestions = motEnCours.length >= 1 ? FONCTIONS.filter((f) => f.startsWith(motEnCours) && f !== motEnCours).slice(0, 6) : [];
  const vSel = calc.valeur(adresse(sel.c, sel.l));

  return (
    <div className="grille">
      <div className="grille-outils">
        <span className="grille-adresse num" aria-label="Cellule choisie">
          {b.c1 === b.c2 && b.l1 === b.l2 ? adresse(sel.c, sel.l) : `${adresse(b.c1, b.l1)}:${adresse(b.c2, b.l2)}`}
        </span>
        <span className="grille-fx">fx</span>
        <div className="grille-barre-zone">
          <input
            className="grille-barre"
            value={edition ?? brut(sel)}
            placeholder="Tape une valeur, ou une formule qui commence par = (ex. =SOMME(B2:B10))"
            onFocus={() => {
              setDepuisBarre(true);
              if (edition === null) setEdition(brut(sel));
            }}
            onChange={(e) => setEdition(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') valider({ c: sel.c, l: sel.l + 1 });
              if (e.key === 'Escape') {
                setEdition(null);
                setDepuisBarre(false);
                zone.current?.focus();
              }
            }}
            aria-label="Contenu de la cellule"
          />
          {suggestions.length > 0 && (
            <div className="grille-suggestions" role="listbox">
              {suggestions.map((f) => (
                <button key={f} role="option" aria-selected="false" onMouseDown={(e) => e.preventDefault()} onClick={() => setEdition((edition ?? '').replace(/[A-Za-z.]+$/, `${f}(`))}>
                  {f}
                </button>
              ))}
            </div>
          )}
        </div>
        <button className="icon-btn sm" title="Trier de A à Z (ou du plus petit au plus grand)" aria-label="Trier la colonne, croissant" onClick={() => trier(1)}>
          <Icon name="chevron" size={15} />
        </button>
        <button className="icon-btn sm" title="Trier de Z à A" aria-label="Trier la colonne, décroissant" onClick={() => trier(-1)} style={{ transform: 'rotate(180deg)' }}>
          <Icon name="chevron" size={15} />
        </button>
        <button
          className={`btn btn-ghost btn-sm${donnees.listes?.[adresse(sel.c, sel.l)] ? ' actif' : ''}`}
          title="Transformer les cases choisies en menu déroulant (ou une case « choix, choix, choix » en menu)"
          onClick={() => setReglageListe(true)}
        >
          ▾ Menu déroulant
        </button>
        <button
          className={`btn btn-ghost btn-sm${donnees.entete ? ' actif' : ''}`}
          title="La première ligne sert de titres de colonnes : en gras, figée, jamais triée"
          aria-pressed={!!donnees.entete}
          onClick={() => modifier((d) => ({ ...d, entete: d.entete ? 0 : 1 }))}
        >
          Ligne de titres
        </button>
        <button className="icon-btn sm" title="Annuler (Ctrl Z)" aria-label="Annuler" disabled={!historique.current.length} onClick={annuler}>
          <Icon name="recharger" size={15} />
        </button>
      </div>

      <div
        ref={zone}
        className="grille-zone"
        tabIndex={0}
        onKeyDown={touche}
        onCopy={copier}
        onPaste={coller}
        onPointerDown={appui}
        onPointerMove={bouge}
        onPointerUp={relache}
        onPointerLeave={relache}
        onDoubleClick={(e) => {
          const t = (e.target as HTMLElement).closest('[data-c]');
          if (t) {
            if (donnees.listes?.[adresse(sel.c, sel.l)]) setMenu(sel);
            else setEdition(brut(sel));
          }
        }}
        role="grid"
        aria-label="Feuille de calcul"
      >
        <div className="grille-table" style={{ width: total, height: (donnees.lignes + 1) * HAUTEUR + MARGE }}>
          <div className="grille-entete" style={{ width: total }}>
            <span className="grille-coin" />
            {colonnes.map((c) => (
              <span key={c} className={`grille-col${c >= b.c1 && c <= b.c2 ? ' actif' : ''}`} style={{ width: largeur(c) }}>
                {lettre(c)}
                <span
                  className="grille-redim"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    redim.current = { col: c, x: e.clientX, l: largeur(c) };
                  }}
                  aria-hidden
                />
              </span>
            ))}
          </div>
          {Array.from({ length: derniere - premiere }, (_, i) => premiere + i).map((l) => (
            <div key={l} className={`grille-ligne${donnees.entete && l === 0 ? ' titres' : ''}`} style={{ top: (l + 1) * HAUTEUR, width: total }} role="row">
              <span className={`grille-num${l >= b.l1 && l <= b.l2 ? ' actif' : ''}`}>{l + 1}</span>
              {colonnes.map((c) => {
                const a = adresse(c, l);
                const r = donnees.cellules[a] ?? '';
                const choisie = c === sel.c && l === sel.l;
                const dans = c >= b.c1 && c <= b.c2 && l >= b.l1 && l <= b.l2;
                const v = r ? calc.valeur(a) : '';
                const texte = r ? affichage(r, v) : '';
                const choix = donnees.listes?.[a];
                const classe = ['grille-cell', typeof v === 'number' ? 'nombre' : '', typeof v === 'number' && v < 0 ? 'negatif' : '', estErreur(v) ? 'erreur' : '', dans ? 'dans' : '', choisie ? 'choisie' : '', choix ? 'liste' : '']
                  .filter(Boolean)
                  .join(' ');
                return (
                  <span key={c} className={classe} style={{ width: largeur(c) }} data-c={c} data-l={l} role="gridcell" title={estErreur(v) ? messageErreur(v.erreur) : undefined}>
                    {choisie && edition !== null && !depuisBarre ? (
                      <input
                        className="grille-saisie"
                        autoFocus
                        value={edition}
                        onChange={(e) => setEdition(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            valider({ c: sel.c, l: sel.l + (e.shiftKey ? -1 : 1) });
                          } else if (e.key === 'Tab') {
                            e.preventDefault();
                            valider({ c: sel.c + (e.shiftKey ? -1 : 1), l: sel.l });
                          } else if (e.key === 'Escape') {
                            setEdition(null);
                            zone.current?.focus();
                          }
                        }}
                        onBlur={() => edition !== null && !depuisBarre && valider()}
                        aria-label={`Cellule ${a}`}
                      />
                    ) : choix ? (
                      <>
                        {texte ? <span className="grille-choix" style={pastille(choix, r)}>{texte}</span> : <span className="grille-choix vide">Choisir…</span>}
                        <button
                          className="grille-liste-btn"
                          tabIndex={-1}
                          aria-label={`Ouvrir le menu de ${a}`}
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            setSel({ c, l });
                            setAncre({ c, l });
                            setMenu({ c, l });
                          }}
                        >
                          ▾
                        </button>
                      </>
                    ) : (
                      texte
                    )}
                  </span>
                );
              })}
            </div>
          ))}
          {menu && donnees.listes?.[adresse(menu.c, menu.l)] && (
            <div
              className="grille-menu"
              role="listbox"
              aria-label={`Choix pour ${adresse(menu.c, menu.l)}`}
              style={{ left: 46 + colonnes.slice(0, menu.c).reduce((s, c) => s + largeur(c), 0), top: (menu.l + 2) * HAUTEUR, minWidth: largeur(menu.c) }}
              onPointerDown={(e) => e.stopPropagation()}
            >
              {donnees.listes[adresse(menu.c, menu.l)].map((o) => (
                <button key={o} role="option" aria-selected={brut(menu) === o} className={brut(menu) === o ? 'actif' : ''} onClick={() => choisir(o)}>
                  <span className="grille-choix" style={pastille(donnees.listes![adresse(menu.c, menu.l)], o)}>{o}</span>
                </button>
              ))}
              {brut(menu) && (
                <button className="vider" onClick={() => choisir('')}>
                  Vider la case
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      {reglageListe && <ReglageListe initiaux={choixInitiaux()} existe={!!donnees.listes?.[adresse(sel.c, sel.l)]} nb={(b.c2 - b.c1 + 1) * (b.l2 - b.l1 + 1)} onApply={appliquerListe} onClose={() => setReglageListe(false)} />}

      <div className="grille-etat">
        <span className="tiny muted">
          {stats.nb > 1 ? `${stats.nb} cellules` : estErreur(vSel) ? messageErreur(vSel.erreur) : 'Double-clic ou Entrée pour modifier · Ctrl C / Ctrl V avec Excel et Sheets'}
        </span>
        {stats.n > 1 && (
          <span className="tiny">
            Somme <b className="num">{formaterNombre(stats.somme)}</b> · Moyenne <b className="num">{formaterNombre(Math.round((stats.somme / stats.n) * 100) / 100)}</b> · Nb <b className="num">{stats.n}</b>
          </span>
        )}
        <span className="grow" />
        <button className="btn-link tiny" onClick={() => onChange({ ...donnees, lignes: donnees.lignes + 50 })}>
          + 50 lignes
        </button>
        <button className="btn-link tiny" onClick={() => onChange({ ...donnees, colonnes: donnees.colonnes + 1 })}>
          + 1 colonne
        </button>
      </div>
    </div>
  );
}

/** La petite fenêtre du menu déroulant : les choix, séparés par des virgules ou un par ligne. */
function ReglageListe({ initiaux, existe, nb, onApply, onClose }: { initiaux: string[]; existe: boolean; nb: number; onApply: (choix: string[] | null) => void; onClose: () => void }) {
  const [texte, setTexte] = useState(initiaux.join(', '));
  const choix = [...new Set(texte.split(/[,\n;]/).map((x) => x.trim()).filter(Boolean))];
  return (
    <Modal
      titre="Menu déroulant"
      kicker={nb > 1 ? `Pour les ${nb} cases choisies` : 'Pour la case choisie'}
      onClose={onClose}
      actions={
        <>
          {existe && (
            <button className="btn btn-ghost" onClick={() => onApply(null)}>
              Retirer le menu
            </button>
          )}
          <span className="grow" />
          <button className="btn" onClick={onClose}>
            Annuler
          </button>
          <button className="btn btn-primary" disabled={!choix.length} onClick={() => onApply(choix)}>
            {existe ? 'Enregistrer' : 'Créer le menu'}
          </button>
        </>
      }
    >
      <label className="field">
        Les choix possibles
        <textarea className="input" rows={3} autoFocus value={texte} onChange={(e) => setTexte(e.target.value)} placeholder="Payé, En attente, Annulé" />
        <span className="field-hint">Sépare-les par des virgules, ou mets-en un par ligne.</span>
      </label>
      {choix.length > 0 && (
        <div className="choix-ligne" aria-label="Aperçu">
          {choix.map((c) => (
            <span key={c} className="grille-choix" style={pastille(choix, c)}>
              {c}
            </span>
          ))}
        </div>
      )}
      <p className="tiny muted">Astuce : dans une case, écris « Payé, En attente, Annulé », puis clique sur « Menu déroulant » : les choix sont déjà remplis.</p>
    </Modal>
  );
}

function messageErreur(e: string): string {
  switch (e) {
    case '#DIV/0!':
      return 'Division par zéro.';
    case '#REF!':
      return 'Cette formule cite une cellule qui n’existe pas.';
    case '#NOM?':
      return 'Fonction inconnue. Essaie SOMME, MOYENNE, SI, MIN, MAX…';
    case '#VALEUR!':
      return 'Un calcul porte sur du texte au lieu d’un nombre.';
    case '#CYCLE!':
      return 'Cette formule dépend d’elle-même.';
    default:
      return 'Formule mal écrite : vérifie les parenthèses et les séparateurs.';
  }
}

/** Une couleur par choix, dans l'ordre de la liste (palette lisible par les daltoniens). Un texte hors liste reste neutre. */
const COULEURS = ['var(--b-plaisirs)', 'var(--b-proches)', 'var(--b-fixe)', 'var(--b-autre)', 'var(--b-courant)'];
function pastille(liste: string[], valeur: string): CSSProperties {
  const i = liste.indexOf(valeur);
  return i < 0 ? {} : ({ '--pastille': COULEURS[i % COULEURS.length] } as CSSProperties);
}
