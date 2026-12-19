/** Déménager en deux minutes : un export Notion, Trello ou un CSV devient un projet Capsule. */
import { useRef, useState, type DragEvent } from 'react';
import { Icon } from '../../brand/icons';
import type { Projet } from '../../core/models';
import { fusionnerImports, importer, nomDeFichier, notesVersMarkdown, preparerImport, tachesVersCsv, telecharger, type ImportPrepare } from '../../core/importProjet';
import { useNoyau } from '../../state/noyau';
import { useUi } from '../../state/ui';
import { Field, Modal } from '../../ui/kit';

const SOURCES: Record<ImportPrepare['source'], string> = {
  'notion-csv': 'Base Notion (CSV)',
  'notion-md': 'Page Notion (Markdown)',
  trello: 'Tableau Trello (JSON)',
  csv: 'Fichier CSV',
  markdown: 'Page Markdown',
};

export function ImporterProjet({ projet, onClose }: { projet?: Projet; onClose: () => void }) {
  const { projets, recharger } = useNoyau();
  const { aller, toast } = useUi();
  const input = useRef<HTMLInputElement>(null);
  const [prep, setPrep] = useState<ImportPrepare | null>(null);
  const [fichiers, setFichiers] = useState<string[]>([]);
  const [cible, setCible] = useState(projet?.id ?? '');
  const [nom, setNom] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function lire(liste: FileList | File[]) {
    setErreur(null);
    const lus: ImportPrepare[] = [];
    for (const f of [...liste]) {
      try {
        lus.push(preparerImport(f.name, await f.text()));
      } catch (e) {
        setErreur(`${f.name} : ${(e as Error).message}`);
      }
    }
    if (!lus.length) return;
    const p = fusionnerImports(lus);
    setPrep(p);
    setFichiers([...liste].map((f) => f.name));
    setNom(p.nomProjet);
  }

  async function ok() {
    if (!prep) return;
    setBusy(true);
    try {
      const r = await importer({ ...prep, nomProjet: nom.trim() || prep.nomProjet }, cible || null);
      await recharger();
      onClose();
      aller('constellation', { projetId: r.projet.id });
      toast({
        message: `Importé dans « ${r.projet.nom} » : ${r.taches} ${r.taches > 1 ? 'tâches' : 'tâche'}, ${r.notes} ${r.notes > 1 ? 'pages' : 'page'} de notes${r.personnes ? `, ${r.personnes} ${r.personnes > 1 ? 'personnes' : 'personne'} dans l’Équipage` : ''}.`,
        duree: 7,
      });
    } catch (e) {
      setErreur((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const deposer = (e: DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files.length) void lire(e.dataTransfer.files);
  };
  const parStatut = prep ? (['a_faire', 'en_cours', 'bloquee', 'faite'] as const).map((s) => prep.taches.filter((t) => t.statut === s).length) : [];

  return (
    <Modal
      titre="Importer un projet"
      kicker="Notion, Trello ou CSV · une seule fois, sans connexion"
      onClose={onClose}
      wide
      actions={
        <>
          <button className="btn" onClick={onClose}>
            Annuler
          </button>
          <button className="btn btn-primary" disabled={!prep || busy} onClick={() => void ok()}>
            {busy ? 'Import…' : 'Importer'}
          </button>
        </>
      }
    >
      <div className="depot" onDragOver={(e) => e.preventDefault()} onDrop={deposer} onClick={() => input.current?.click()} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && input.current?.click()}>
        <Icon name="telecharger" size={22} />
        <p className="strong">{fichiers.length ? fichiers.join(', ') : 'Glisse ton export ici, ou clique pour le choisir'}</p>
        <p className="tiny muted">Notion : … › Exporter › Markdown et CSV (dézippe, puis glisse le CSV et les pages .md). Trello : Menu › Imprimer et exporter › JSON.</p>
        <input ref={input} type="file" accept=".csv,.tsv,.md,.markdown,.txt,.json" multiple hidden onChange={(e) => e.target.files && void lire(e.target.files)} />
      </div>
      {erreur && <p className="small texte-alerte">{erreur}</p>}
      {prep && (
        <>
          <div className="import-apercu">
            <p className="kicker">{SOURCES[prep.source]}</p>
            <p>
              <b className="num">{prep.taches.length}</b> {prep.taches.length > 1 ? 'tâches' : 'tâche'}
              {prep.taches.length > 0 && (
                <span className="muted small">
                  {' '}
                  · {parStatut[0]} à faire, {parStatut[1]} en cours, {parStatut[2]} bloquées, {parStatut[3]} faites
                </span>
              )}
            </p>
            <p>
              <b className="num">{prep.notes.length}</b> {prep.notes.length > 1 ? 'pages' : 'page'} de notes · <b className="num">{prep.personnes.length}</b> {prep.personnes.length > 1 ? 'personnes' : 'personne'}
              {prep.personnes.length ? <span className="muted small"> ({prep.personnes.join(', ')})</span> : null}
            </p>
            {prep.ignores.length > 0 && <p className="tiny muted">Colonnes gardées dans la description des tâches : {prep.ignores.join(', ')}.</p>}
            {prep.taches.slice(0, 4).map((t, i) => (
              <p key={i} className="small ellipsis">
                · {t.titre}
                {t.responsable ? <span className="muted"> · {t.responsable}</span> : null}
              </p>
            ))}
          </div>
          <div className="form-grid">
            <Field label="Dans quel projet ?">
              <select className="select" value={cible} onChange={(e) => setCible(e.target.value)}>
                <option value="">Un nouveau projet</option>
                {projets
                  .filter((p) => p.statut !== 'archive')
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nom}
                    </option>
                  ))}
              </select>
            </Field>
            {!cible && (
              <Field label="Nom du nouveau projet">
                <input className="input" value={nom} onChange={(e) => setNom(e.target.value)} />
              </Field>
            )}
          </div>
        </>
      )}
    </Modal>
  );
}

/** Export : les tâches en CSV, les notes en Markdown (le JSON complet reste dans Réglages › Données). */
export function useExportProjet() {
  const { taches, notes, projets, personnes } = useNoyau();
  const { toast } = useUi();
  return {
    taches(projet?: Projet) {
      const liste = taches.filter((t) => !projet || t.projet_id === projet.id);
      if (!liste.length) return toast({ message: 'Aucune tâche à exporter.' });
      telecharger(`capsule-taches-${nomDeFichier(projet?.nom ?? 'tous-les-projets')}.csv`, tachesVersCsv(liste, projets, personnes), 'text/csv;charset=utf-8');
      toast({ message: `${liste.length} ${liste.length > 1 ? 'tâches exportées' : 'tâche exportée'} en CSV.` });
    },
    notes(projet?: Projet) {
      const liste = notes.filter((n) => !projet || n.projet_id === projet.id);
      if (!liste.length) return toast({ message: 'Aucune page de notes à exporter.' });
      telecharger(`capsule-notes-${nomDeFichier(projet?.nom ?? 'tous-les-projets')}.md`, notesVersMarkdown(liste), 'text/markdown;charset=utf-8');
      toast({ message: `${liste.length} ${liste.length > 1 ? 'pages exportées' : 'page exportée'} en Markdown.` });
    },
  };
}
