import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon } from '../brand/icons';
import { chargerGrilles, creerGrille, delierGrille, dupliquerGrille, enregistrerGrille, grilleDuLien, nomLibre, prendreGrilleDemandee, relierGrille, renommerGrille, supprimerGrille } from '../core/grille';
import { ecrireCsv, ecrireXlsx, lireCsv, lireXlsx } from '../core/grille/fichiers';
import type { DonneesGrille, Grille } from '../core/models';
import { useNoyau } from '../state/noyau';
import { useUi } from '../state/ui';
import { Menu, MenuItem } from '../ui/kit';
import { Editeur } from './grille/Editeur';

function telecharger(contenu: BlobPart, nom: string, type: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([contenu], { type }));
  a.download = nom;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const nomFichier = (n: string) => n.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 _-]+/gi, '').trim().replace(/\s+/g, '-') || 'grille';

/** Grille : tes feuilles de calcul. La liste à gauche, la feuille ouverte à droite. */
export function Grilles() {
  const { toast } = useUi();
  const noyau = useNoyau();
  const [grilles, setGrilles] = useState<Grille[] | null>(null);
  const [ouverte, setOuverte] = useState<string | null>(() => {
    const d = prendreGrilleDemandee();
    if (d) return d;
    try {
      return localStorage.getItem('capsule.grille.ouverte');
    } catch {
      return null;
    }
  });
  const [nom, setNom] = useState('');
  const fichier = useRef<HTMLInputElement>(null);
  const attente = useRef<ReturnType<typeof setTimeout> | null>(null);
  const aEnregistrer = useRef<{ id: string; d: DonneesGrille } | null>(null);

  const recharger = useCallback(async () => {
    const l = await chargerGrilles();
    setGrilles(l);
    return l;
  }, []);
  useEffect(() => {
    void recharger();
  }, [recharger]);

  const g = grilles?.find((x) => x.id === ouverte) ?? grilles?.[0] ?? null;
  useEffect(() => {
    setNom(g?.nom ?? '');
    try {
      if (g) localStorage.setItem('capsule.grille.ouverte', g.id);
    } catch {
      /* réglage de confort seulement */
    }
  }, [g?.id, g?.nom]);

  // Enregistrement automatique, une demi-seconde après la dernière modification.
  const vider = useCallback(async () => {
    if (attente.current) clearTimeout(attente.current);
    attente.current = null;
    const x = aEnregistrer.current;
    aEnregistrer.current = null;
    if (x) await enregistrerGrille(x.id, x.d);
  }, []);
  useEffect(() => () => void vider(), [vider]);
  const changer = (d: DonneesGrille) => {
    if (!g) return;
    setGrilles((l) => l?.map((x) => (x.id === g.id ? { ...x, donnees: d } : x)) ?? null);
    aEnregistrer.current = { id: g.id, d };
    if (attente.current) clearTimeout(attente.current);
    attente.current = setTimeout(() => void vider(), 500);
  };

  async function nouvelle() {
    await vider();
    const n = await creerGrille(nomLibre('Sans titre', (grilles ?? []).map((x) => x.nom)));
    await recharger();
    setOuverte(n.id);
  }

  async function importer(f: File) {
    await vider();
    try {
      const base = f.name.replace(/\.[a-z0-9]+$/i, '');
      let premiere: Grille | null = null;
      if (/\.xlsx$/i.test(f.name)) {
        const feuilles = lireXlsx(new Uint8Array(await f.arrayBuffer()));
        if (!feuilles.length) throw new Error('Ce fichier Excel ne contient aucune feuille lisible.');
        for (const fe of feuilles) {
          const n = await creerGrille(feuilles.length > 1 ? `${base} · ${fe.nom}` : base, fe.donnees);
          premiere ??= n;
        }
        toast({ message: feuilles.length > 1 ? `${feuilles.length} feuilles importées.` : `« ${base} » importée.`, son: 'succes' });
      } else if (/\.(csv|txt|tsv)$/i.test(f.name)) {
        premiere = await creerGrille(base, lireCsv(await f.text()));
        toast({ message: `« ${base} » importée.`, son: 'succes' });
      } else if (/\.xls$/i.test(f.name)) {
        throw new Error('Les anciens fichiers .xls ne sont pas lus : dans Excel, fais « Enregistrer sous », format .xlsx, puis réessaie.');
      } else throw new Error('Choisis un fichier .xlsx ou .csv.');
      await recharger();
      if (premiere) setOuverte(premiere.id);
    } catch (e) {
      toast({ message: (e as Error).message, son: 'erreur' });
    }
  }

  async function exporter(format: 'csv' | 'xlsx') {
    if (!g) return;
    await vider();
    if (format === 'csv') telecharger(ecrireCsv(g.donnees), `${nomFichier(g.nom)}.csv`, 'text/csv;charset=utf-8');
    else telecharger(ecrireXlsx([{ nom: g.nom, donnees: g.donnees }]) as BlobPart, `${nomFichier(g.nom)}.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    toast({ message: `Exportée en ${format === 'csv' ? 'CSV' : 'Excel'}, dans tes Téléchargements.` });
  }

  async function supprimer(x: Grille) {
    await vider();
    const annuler = await supprimerGrille(x.id);
    const l = await recharger();
    void noyau.recharger();
    setOuverte(l[0]?.id ?? null);
    toast({ message: `« ${x.nom} » supprimée.`, duree: 10, action: { label: 'Annuler', run: () => void annuler().then(async () => { await recharger(); await noyau.recharger(); }) } });
  }

  if (!grilles) return null;

  return (
    <div className="grilles-page">
      <aside className="grilles-liste" aria-label="Mes grilles">
        <p className="kicker">Mes grilles</p>
        <button className="btn btn-primary btn-sm grilles-nouvelle" onClick={() => void nouvelle()}>
          <Icon name="plus" size={15} /> Nouvelle grille
        </button>
        <button className="btn btn-sm grilles-nouvelle" onClick={() => fichier.current?.click()}>
          <Icon name="telecharger" size={15} /> Importer (Excel, CSV)
        </button>
        <input
          ref={fichier}
          type="file"
          accept=".xlsx,.csv,.tsv,.txt,.xls"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void importer(f);
          }}
        />
        <nav className="grilles-items">
          {grilles.map((x) => (
            <button
              key={x.id}
              className={`grilles-item${g?.id === x.id ? ' actif' : ''}`}
              aria-current={g?.id === x.id ? 'page' : undefined}
              onClick={() =>
                void vider().then(() => {
                  setOuverte(x.id);
                })
              }
            >
              <Icon name="tableur" size={15} />
              <span className="ellipsis">{x.nom}</span>
            </button>
          ))}
        </nav>
      </aside>

      <section className="grilles-feuille">
        {g ? (
          <>
            <div className="grilles-tete">
              <input
                className="grilles-nom"
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                onBlur={() => nom.trim() !== g.nom && void renommerGrille(g.id, nom).then(async () => { await recharger(); await noyau.recharger(); })}
                onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
                aria-label="Nom de la grille"
              />
              <span className="grow" />
              <ProjetsDeGrille grille={g} />
              <button className="btn btn-sm" onClick={() => void exporter('xlsx')}>
                <Icon name="telecharger" size={15} /> Exporter en Excel
              </button>
              <Menu label="Autres actions">
                {(close) => (
                  <>
                    <MenuItem icon="telecharger" onClick={() => { close(); void exporter('csv'); }}>
                      Exporter en CSV
                    </MenuItem>
                    <MenuItem icon="plus" onClick={() => { close(); void vider().then(() => dupliquerGrille(g)).then(async (n) => { await recharger(); setOuverte(n.id); }); }}>
                      Dupliquer
                    </MenuItem>
                    <div className="menu-sep" />
                    <MenuItem icon="poubelle" danger onClick={() => { close(); void supprimer(g); }}>
                      Supprimer
                    </MenuItem>
                  </>
                )}
              </Menu>
            </div>
            <Editeur key={g.id} donnees={g.donnees} onChange={changer} />
          </>
        ) : (
          <div className="grilles-vide">
            <Icon name="tableur" size={40} />
            <p className="display" style={{ fontSize: 28, textTransform: 'none' }}>
              Ta première grille
            </p>
            <p className="muted">Une feuille de calcul simple : des cases, des formules comme =SOMME(B2:B10), et l’import ou l’export Excel quand tu veux.</p>
            <div className="inline" style={{ justifyContent: 'center' }}>
              <button className="btn btn-primary" onClick={() => void nouvelle()}>
                Nouvelle grille
              </button>
              <button className="btn" onClick={() => fichier.current?.click()}>
                Importer un fichier Excel ou CSV
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

/** « Projet » : relie la grille ouverte à un ou plusieurs projets. Elle apparaît alors dans leur Constellation. */
function ProjetsDeGrille({ grille }: { grille: Grille }) {
  const { projets, liens, recharger } = useNoyau();
  const { aller, toast } = useUi();
  const [ouvert, setOuvert] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ouvert) return;
    const fermer = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOuvert(false);
    document.addEventListener('mousedown', fermer);
    return () => document.removeEventListener('mousedown', fermer);
  }, [ouvert]);

  const relies = new Set(liens.filter((l) => grilleDuLien(l.url) === grille.id && l.projet_id).map((l) => l.projet_id!));
  const choix = projets.filter((p) => p.statut !== 'archive' || relies.has(p.id));
  const noms = choix.filter((p) => relies.has(p.id)).map((p) => p.nom);

  async function basculer(id: string, nom: string) {
    if (relies.has(id)) {
      await delierGrille(grille.id, id);
      toast({ message: `« ${grille.nom} » n’est plus reliée à ${nom}.` });
    } else {
      await relierGrille(grille, id);
      toast({ message: `« ${grille.nom} » est reliée à ${nom}.`, son: 'succes', action: { label: 'Voir', run: () => aller('constellation', { projetId: id }) } });
    }
    await recharger();
  }

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button className="btn btn-sm grilles-projet" aria-haspopup="listbox" aria-expanded={ouvert} onClick={() => setOuvert((o) => !o)} title="Relier cette grille à un projet">
        <Icon name="lien" size={15} />
        <span className="ellipsis">{noms.length === 0 ? 'Relier à un projet' : noms.length === 1 ? noms[0] : `${noms.length} projets`}</span>
        <Icon name="chevron" size={14} />
      </button>
      {ouvert && (
        <div className="picker" role="listbox" aria-label="Projets reliés" aria-multiselectable="true" style={{ right: 0, left: 'auto' }}>
          <p className="tiny muted" style={{ padding: '4px 8px 6px' }}>
            La grille apparaît dans la Constellation des projets cochés.
          </p>
          {choix.map((p) => {
            const sel = relies.has(p.id);
            return (
              <button key={p.id} role="option" aria-selected={sel} className="picker-item" onClick={() => void basculer(p.id, p.nom)}>
                <span className={`grilles-coche${sel ? ' on' : ''}`}>{sel && <Icon name="check" size={12} stroke={2.4} />}</span>
                <span className="grow strong ellipsis">{p.nom}</span>
              </button>
            );
          })}
          {choix.length === 0 && <p className="small muted" style={{ padding: 8 }}>Aucun projet. Crée-en un dans Constellations.</p>}
        </div>
      )}
    </div>
  );
}
