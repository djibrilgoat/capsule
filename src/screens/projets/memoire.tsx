/** Ce qui vit dans un projet : sa fiche, ses notes, son Journal, ses fichiers et son budget. */
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../../brand/icons';
import type { EntreeJournal, Fichier, Note, Projet, TypeJournal } from '../../core/models';
import { blobDe, creerNote, estLien, joindreFichier, joindreLien, libelleJournal, noterJournal, renommerNote, supprimerFichier, supprimerJournal, supprimerNote, tailleLisible, TYPES_JOURNAL } from '../../core/memoire';
import { progression } from '../../core/objectifs';
import { restore, update } from '../../core/repo';
import { fmtJourLong } from '../../lib/dates';
import { fmtEuros } from '../../lib/format';
import { openExternal } from '../../platform';
import { useNoyau } from '../../state/noyau';
import { useUi } from '../../state/ui';
import { basculerCase, Markdown } from '../../ui/Markdown';
import { Gauge } from '../../ui/kit';
import { Ticket } from '../budget/modales';
import { QUESTIONS_FICHE } from './modales';

/* ---------- Fiche projet ---------- */

export function FicheProjet({ projet, onModifier }: { projet: Projet; onModifier: () => void }) {
  const { objectifs, contexte, taches } = useNoyau();
  const { aller } = useUi();
  const obj = objectifs.find((o) => o.projet_id === projet.id && !o.deleted_at);
  const pg = obj ? progression(obj, contexte) : null;
  const remplies = QUESTIONS_FICHE.filter((q) => (projet[q.cle] ?? '').trim()).length;
  const prochaine = taches.find((t) => t.projet_id === projet.id && !t.fait && t.titre === projet.prochaine_etape);
  return (
    <section className="card card-col fiche-projet" aria-labelledby="t-fiche">
      <div className="card-head">
        <h2 id="t-fiche" className="kicker">
          Fiche projet · {remplies} sur 4
        </h2>
        <button className="btn-link" onClick={onModifier}>
          {remplies < 4 ? 'Compléter' : 'Modifier'}
        </button>
      </div>
      <dl className="fiche-grille">
        {QUESTIONS_FICHE.map((q) => {
          const v = (projet[q.cle] ?? '').trim();
          return (
            <div key={q.cle} className={`fiche-case${v ? '' : ' vide'}`}>
              <dt className="tiny muted">{q.label}</dt>
              <dd>
                {v || <button className="btn-link small" onClick={onModifier}>Répondre</button>}
                {q.cle === 'prochaine_etape' && prochaine && <span className="tag soft" style={{ marginLeft: 8 }}>dans tes tâches</span>}
              </dd>
              {q.cle === 'resultat_vise' && obj && pg && (
                <div className="fiche-objectif">
                  <button className="btn-link tiny" onClick={() => aller('objectifs')}>
                    Mesuré par « {obj.nom} » : {pg.valeurLabel} sur {pg.cibleLabel}
                  </button>
                  <Gauge pct={pg.pct} size="sm" label={`Avancement de ${obj.nom}`} />
                  <p className="tiny muted">{pg.projection.texte}</p>
                </div>
              )}
            </div>
          );
        })}
      </dl>
    </section>
  );
}

/* ---------- Notes ---------- */

export function NotesProjet({ projet }: { projet: Projet }) {
  const { notes, recharger } = useNoyau();
  const { toast } = useUi();
  const pages = notes.filter((n) => n.projet_id === projet.id);
  const [ouverte, setOuverte] = useState<string | null>(null);
  const page = pages.find((p) => p.id === ouverte) ?? pages[0];

  async function nouvelle() {
    const n = await creerNote(projet.id, pages.length ? `Page ${pages.length + 1}` : 'Notes');
    await recharger();
    setOuverte(n.id);
  }

  return (
    <section className="card card-col" aria-labelledby="t-notes">
      <div className="card-head">
        <h2 id="t-notes" className="kicker">
          Notes · en Markdown
        </h2>
        <button className="btn-link" onClick={() => void nouvelle()}>
          + Nouvelle page
        </button>
      </div>
      {pages.length > 1 && (
        <div className="choix-ligne" role="tablist" aria-label="Pages de notes">
          {pages.map((p) => (
            <button key={p.id} role="tab" aria-selected={p.id === page?.id} className={`chip${p.id === page?.id ? ' actif' : ''}`} onClick={() => setOuverte(p.id)}>
              {p.titre}
            </button>
          ))}
        </div>
      )}
      {page ? (
        <EditeurNote
          key={page.id}
          note={page}
          onSupprimer={() =>
            void supprimerNote(page).then(async () => {
              await recharger();
              toast({ message: `Page « ${page.titre} » supprimée.`, action: { label: 'Annuler', run: () => void restore('notes', page.id).then(recharger) } });
            })
          }
        />
      ) : (
        <div className="empty" style={{ padding: 24 }}>
          <p>Une page pour tout ce qui ne rentre pas dans une tâche : le sujet, les idées, le compte rendu d’une réunion.</p>
          <button className="btn btn-primary" onClick={() => void nouvelle()}>
            Écrire la première page
          </button>
        </div>
      )}
    </section>
  );
}

function EditeurNote({ note, onSupprimer }: { note: Note; onSupprimer: () => void }) {
  const { recharger } = useNoyau();
  const [texte, setTexte] = useState(note.contenu);
  const [titre, setTitre] = useState(note.titre);
  const [mode, setMode] = useState<'lire' | 'ecrire'>(note.contenu.trim() ? 'lire' : 'ecrire');
  const dernier = useRef(note.contenu);
  // Enregistrement automatique, une seconde après la dernière frappe.
  useEffect(() => {
    if (texte === dernier.current) return;
    const id = setTimeout(() => {
      dernier.current = texte;
      void update('notes', note.id, { contenu: texte }).then(recharger);
    }, 1000);
    return () => clearTimeout(id);
  }, [texte, note, recharger]);

  return (
    <div className="stack-sm">
      <div className="inline" style={{ justifyContent: 'space-between' }}>
        <input
          className="input note-titre"
          value={titre}
          onChange={(e) => setTitre(e.target.value)}
          onBlur={() => void renommerNote(note, titre).then(recharger)}
          aria-label="Titre de la page"
        />
        <span className="inline" style={{ gap: 6 }}>
          <span className="segmented" role="group" aria-label="Mode">
            <button aria-pressed={mode === 'ecrire'} onClick={() => setMode('ecrire')}>
              Écrire
            </button>
            <button aria-pressed={mode === 'lire'} onClick={() => setMode('lire')}>
              Lire
            </button>
          </span>
          <button className="icon-btn sm" aria-label="Supprimer cette page" title="Supprimer cette page" onClick={onSupprimer}>
            <Icon name="poubelle" size={15} />
          </button>
        </span>
      </div>
      {mode === 'ecrire' ? (
        <textarea
          className="textarea note-texte"
          value={texte}
          onChange={(e) => setTexte(e.target.value)}
          placeholder={'# Le sujet\n\nCe qu’on sait déjà, les idées…\n\n- [ ] une case à cocher\n- **gras**, *italique*, [un lien](https://…)'}
          aria-label={`Contenu de ${note.titre}`}
        />
      ) : texte.trim() ? (
        <Markdown texte={texte} onCocher={(l) => setTexte((t) => basculerCase(t, l))} />
      ) : (
        <p className="muted">Page vide. Passe en mode Écrire.</p>
      )}
      <p className="tiny muted">{texte === dernier.current ? 'Enregistré automatiquement.' : 'Enregistrement…'}</p>
    </div>
  );
}

/* ---------- Journal ---------- */

export function JournalProjet({ projet, limite }: { projet: Projet; limite?: number }) {
  const { journal, recharger } = useNoyau();
  const { toast } = useUi();
  const [type, setType] = useState<TypeJournal>('decision');
  const [texte, setTexte] = useState('');
  const [raison, setRaison] = useState('');
  const entrees = journal.filter((e) => e.projet_id === projet.id);
  const vues = limite ? entrees.slice(0, limite) : entrees;

  async function noter() {
    if (!(await noterJournal(projet.id, type, texte, raison))) return;
    setTexte('');
    setRaison('');
    await recharger();
  }
  async function retirer(e: EntreeJournal) {
    await supprimerJournal(e);
    await recharger();
    toast({ message: `${libelleJournal(e.type)} retirée du Journal.`, action: { label: 'Annuler', run: () => void restore('journal', e.id).then(recharger) } });
  }

  return (
    <section className="card card-col" aria-labelledby="t-journal" style={{ gap: 10 }}>
      <div className="card-head">
        <h2 id="t-journal" className="kicker">
          Journal · {entrees.length} {entrees.length > 1 ? 'entrées' : 'entrée'}
        </h2>
        <span className="tiny muted">Aussi depuis le Menu : « décision : … » ou « appris : … »</span>
      </div>
      <form
        className="journal-saisie"
        onSubmit={(e) => {
          e.preventDefault();
          void noter();
        }}
      >
        <div className="segmented" role="radiogroup" aria-label="Sorte d’entrée">
          {TYPES_JOURNAL.map((t) => (
            <button key={t.id} type="button" role="radio" aria-checked={type === t.id} aria-pressed={type === t.id} onClick={() => setType(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
        <input className="input grow" value={texte} onChange={(e) => setTexte(e.target.value)} placeholder={TYPES_JOURNAL.find((t) => t.id === type)!.exemple} aria-label={`${libelleJournal(type)} en une ligne`} />
        <input className="input" style={{ flex: '1 1 180px' }} value={raison} onChange={(e) => setRaison(e.target.value)} placeholder="Pourquoi (facultatif)" aria-label="Raison" />
        <button className="btn btn-primary" disabled={!texte.trim()}>
          Noter
        </button>
      </form>
      {vues.length ? (
        <ol className="journal">
          {vues.map((e) => (
            <li key={e.id} className={`journal-entree ${e.type}`}>
              <span className={`tag ${e.type === 'decision' ? 'soft' : 'outline'}`}>{libelleJournal(e.type)}</span>
              <div className="grow">
                <p style={{ fontWeight: 500 }}>{e.texte}</p>
                {e.raison && <p className="small muted">Parce que {e.raison.replace(/^parce que\s+/i, '')}</p>}
                <p className="tiny muted">{fmtJourLong(e.date)}</p>
              </div>
              <button className="icon-btn sm" aria-label={`Retirer « ${e.texte} »`} onClick={() => void retirer(e)}>
                <Icon name="fermer" size={13} />
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <p className="muted small">Note ici chaque décision prise et chaque chose apprise. Dans trois mois, tu sauras pourquoi le projet est comme ça.</p>
      )}
      {limite && entrees.length > limite && <p className="tiny muted">Les {limite} plus récentes, sur {entrees.length}.</p>}
    </section>
  );
}

/* ---------- Fichiers ---------- */

export function ouvrirFichier(f: Fichier) {
  if (estLien(f)) return void openExternal(f.reference!);
  const b = blobDe(f);
  if (!b) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(b);
  a.download = f.nom;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/** Fichiers joints à un projet, ou à une seule tâche si tacheId est donné. */
export function ListeFichiers({ projetId, tacheId = null, titre = true }: { projetId: string; tacheId?: string | null; titre?: boolean }) {
  const { fichiers, taches, recharger } = useNoyau();
  const { toast } = useUi();
  const input = useRef<HTMLInputElement>(null);
  const [lien, setLien] = useState('');
  const [survol, setSurvol] = useState(false);
  const liste = fichiers.filter((f) => f.projet_id === projetId && (tacheId ? f.tache_id === tacheId : true));

  async function joindre(files: FileList | File[]) {
    let gros = 0;
    for (const f of [...files]) if (!(await joindreFichier(projetId, tacheId, f)).copie) gros++;
    await recharger();
    toast({
      message: gros
        ? `Fichier joint. ${gros > 1 ? `${gros} fichiers dépassent` : 'Il dépasse'} 2 Mo : Capsule garde seulement le nom, le fichier reste sur ton ordinateur.`
        : `${files.length > 1 ? `${files.length} fichiers joints` : 'Fichier joint'}, chiffré dans ta base.`,
      duree: gros ? 8 : 4,
    });
  }
  async function ajouterLien() {
    if (!(await joindreLien(projetId, tacheId, lien))) return toast({ message: 'Colle une adresse qui commence par https://' });
    setLien('');
    await recharger();
  }

  return (
    <div
      className={`fichiers${survol ? ' survol' : ''}`}
      onDragOver={(e) => {
        if (![...e.dataTransfer.types].includes('Files')) return;
        e.preventDefault();
        setSurvol(true);
      }}
      onDragLeave={() => setSurvol(false)}
      onDrop={(e) => {
        if (!e.dataTransfer.files.length) return;
        e.preventDefault();
        setSurvol(false);
        void joindre(e.dataTransfer.files);
      }}
    >
      {titre && <p className="kicker">Fichiers joints</p>}
      {liste.map((f) => {
        const tache = !tacheId && f.tache_id ? taches.find((t) => t.id === f.tache_id) : null;
        return (
          <div key={f.id} className="row">
            <span className="muted" style={{ display: 'flex' }}>
              <Icon name={estLien(f) ? 'lien' : 'document'} size={18} />
            </span>
            <button className="grow" style={{ border: 0, background: 'transparent', textAlign: 'left', padding: 0, minWidth: 0 }} onClick={() => ouvrirFichier(f)} disabled={!f.contenu && !estLien(f)}>
              <span className="ellipsis" style={{ display: 'block', fontWeight: 500 }}>
                {f.nom}
              </span>
              <span className="tiny muted">
                {estLien(f) ? 'lien' : f.contenu ? `${tailleLisible(f.taille)} · dans ta base chiffrée` : `${tailleLisible(f.taille)} · reste sur ton ordinateur`}
                {tache ? ` · tâche « ${tache.titre} »` : ''}
              </span>
            </button>
            <button
              className="icon-btn sm"
              aria-label={`Retirer ${f.nom}`}
              onClick={() =>
                void supprimerFichier(f).then(async () => {
                  await recharger();
                  toast({ message: `« ${f.nom} » retiré.`, action: { label: 'Annuler', run: () => void restore('fichiers', f.id).then(recharger) } });
                })
              }
            >
              <Icon name="fermer" size={13} />
            </button>
          </div>
        );
      })}
      <div className="inline" style={{ gap: 8, flexWrap: 'wrap' }}>
        <input ref={input} type="file" multiple hidden onChange={(e) => e.target.files && void joindre(e.target.files).then(() => (e.target.value = ''))} />
        <button className="btn btn-sm" onClick={() => input.current?.click()}>
          <Icon name="plus" size={14} /> Joindre un fichier
        </button>
        <input
          className="input"
          style={{ flex: '1 1 200px', height: 34 }}
          value={lien}
          onChange={(e) => setLien(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && void ajouterLien()}
          placeholder="ou colle un lien (Drive, Figma…), puis Entrée"
          aria-label="Joindre un lien"
        />
      </div>
      {!liste.length && <p className="tiny muted">Glisse un fichier ici. Jusqu’à 2 Mo il est copié dans ta base chiffrée, au-delà Capsule garde son nom.</p>}
    </div>
  );
}

/* ---------- Budget du projet ---------- */

export function BudgetProjet({ projet, onModifier }: { projet: Projet; onModifier: () => void }) {
  const { budget, documents } = useNoyau();
  const [ticket, setTicket] = useState<null | 'depense' | 'rentree'>(null);
  const ops = budget.operations.filter((o) => o.projet_id === projet.id && !o.interne);
  const depense = Math.abs(ops.filter((o) => o.centimes < 0).reduce((s, o) => s + o.centimes, 0)) / 100;
  const recu = ops.filter((o) => o.centimes > 0).reduce((s, o) => s + o.centimes, 0) / 100;
  const factures = documents.filter((d) => d.projet_id === projet.id && d.type === 'facture' && d.statut === 'paye').reduce((s, d) => s + (d.montant ?? 0), 0);
  const prevu = projet.budget_prevu ? projet.budget_prevu / 100 : null;
  const reste = prevu != null ? prevu - depense : null;
  const pct = prevu ? Math.min(100, Math.round((depense / prevu) * 100)) : 0;

  return (
    <section className="card card-col" aria-labelledby="t-budget-projet" style={{ gap: 10 }}>
      <div className="card-head">
        <h2 id="t-budget-projet" className="kicker">
          Budget du projet
        </h2>
        <button className="btn-link" onClick={onModifier}>
          {prevu == null ? 'Fixer une enveloppe' : 'Changer l’enveloppe'}
        </button>
      </div>
      <div className="budget-projet-chiffres">
        <div>
          <p className="tiny muted">Dépensé</p>
          <p className="num strong" style={{ fontSize: 22 }}>{fmtEuros(depense)}</p>
        </div>
        <div>
          <p className="tiny muted">{prevu != null ? 'Reste sur l’enveloppe' : 'Enveloppe'}</p>
          <p className={`num strong${reste != null && reste < 0 ? ' texte-alerte' : ''}`} style={{ fontSize: 22 }}>
            {reste != null ? fmtEuros(reste) : '—'}
          </p>
        </div>
        <div>
          <p className="tiny muted">Rentré</p>
          <p className="num strong" style={{ fontSize: 22 }}>{fmtEuros(recu + factures)}</p>
        </div>
      </div>
      {prevu != null && <Gauge pct={pct} size="sm" label={`${pct} % de l’enveloppe de ${fmtEuros(prevu)} dépensés`} />}
      {reste != null && reste < 0 && <p className="small texte-alerte">L’enveloppe est dépassée de {fmtEuros(-reste)}.</p>}
      {ops.slice(-5).reverse().map((o) => (
        <div key={o.id} className="row">
          <span className="tiny muted" style={{ width: 52 }}>
            {new Date(`${o.date}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }).replace('.', '')}
          </span>
          <span className="grow ellipsis">{o.libelle}</span>
          <span className="num small strong">{o.centimes > 0 ? '+' : ''}{fmtEuros(o.centimes / 100)}</span>
        </div>
      ))}
      <div className="inline" style={{ gap: 8 }}>
        {budget.comptes.length > 0 ? (
          <>
            <button className="btn btn-sm" onClick={() => setTicket('depense')}>
              <Icon name="plus" size={14} /> Une dépense
            </button>
            <button className="btn btn-sm" onClick={() => setTicket('rentree')}>
              <Icon name="plus" size={14} /> Une rentrée
            </button>
          </>
        ) : null}
      </div>
      <p className="tiny muted">
        {budget.comptes.length
          ? 'Dans Budget, ouvre une opération et choisis « Pour le projet » pour la ranger ici.'
          : 'Ajoute un compte dans Budget : tes dépenses pourront alors être rangées dans ce projet.'}
      </p>
      {ticket && <Ticket onClose={() => setTicket(null)} sensInitial={ticket} projetInitial={projet.id} />}
    </section>
  );
}
