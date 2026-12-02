import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon } from '../brand/icons';
import { chargerGrilles, creerGrille, dupliquerGrille, enregistrerGrille, nomLibre, renommerGrille, supprimerGrille } from '../core/grille';
import { ecrireCsv, ecrireXlsx, lireCsv, lireXlsx } from '../core/grille/fichiers';
import type { DonneesGrille, Grille } from '../core/models';
import { restore } from '../core/repo';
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
  const [grilles, setGrilles] = useState<Grille[] | null>(null);
  const [ouverte, setOuverte] = useState<string | null>(() => {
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
    await supprimerGrille(x.id);
    const l = await recharger();
    setOuverte(l[0]?.id ?? null);
    toast({ message: `« ${x.nom} » supprimée.`, duree: 10, action: { label: 'Annuler', run: () => void restore('grilles', x.id).then(recharger) } });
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
                onBlur={() => nom.trim() !== g.nom && void renommerGrille(g.id, nom).then(recharger)}
                onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
                aria-label="Nom de la grille"
              />
              <span className="grow" />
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
