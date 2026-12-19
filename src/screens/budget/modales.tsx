import { useMemo, useRef, useState, type DragEvent } from 'react';
import { Icon } from '../../brand/icons';
import {
  ajouterRentree,
  ajouterTicket,
  aujourdhui,
  compteQuotidien,
  creerCompte,
  ecrireReglages,
  enregistrerPropositions,
  enregistrerRecurrence,
  importerReleve,
  rattacherAuProjet,
  marquerInterne,
  pointerSolde,
  rangerMarchand,
  rangerOperation,
  supprimerCompte,
  supprimerRecurrence,
  type ResultatImport,
} from '../../core/budget';
import { aRanger, detecterRecurrences, paieADemander, recurrencePaie, type Proposition } from '../../core/budget/calcul';
import { CATEGORIES, DEPENSES, RENTREES, TICKET, labelCategorie, nomMarchand, type Categorie } from '../../core/budget/categories';
import { lignesDuPdf } from '../../core/budget/pdf';
import { lireCsv, lireReleve } from '../../core/budget/releves';
import type { BudgetOperation, BudgetRecurrence, Projet } from '../../core/models';
import { update } from '../../core/repo';
import { useNoyau } from '../../state/noyau';
import { useUi } from '../../state/ui';
import { Field, Modal } from '../../ui/kit';
import { eur } from './graphes';

/** « -299,71 », « 12.5 », « 1 234 » → centimes. */
export function lireMontant(s: string): number | null {
  const t = s.replace(/[€\s  ]/g, '').replace(/[−–]/g, '-').replace(',', '.');
  if (!/^-?\d+(\.\d{1,2})?$/.test(t)) return null;
  return Math.round(parseFloat(t) * 100);
}

/** « releve-compte-courant_2026.csv » → « Releve compte courant ». */
function nomDeFichier(f: string): string {
  const s = f.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').replace(/\d{4,}/g, '').replace(/\s+/g, ' ').trim();
  return s ? s.charAt(0).toUpperCase() + s.slice(1, 30) : 'Compte';
}

/* ——— Mon solde ——— */


export function PointerSolde({ onClose }: { onClose: () => void }) {
  const { budget, recharger } = useNoyau();
  const { toast } = useUi();
  const attente = useMemo(() => paieADemander(budget, aujourdhui()), [budget]);
  const [compteId, setCompteId] = useState(attente?.paie?.compte_id ?? budget.comptes[0]?.id ?? '');
  const [nom, setNom] = useState('');
  const [valeur, setValeur] = useState('');
  const [paieRecue, setPaieRecue] = useState(true);
  const [montantPaie, setMontantPaie] = useState(attente?.paie ? (attente.paie.centimes / 100).toFixed(2).replace('.', ',') : '');
  const [erreur, setErreur] = useState<string | null>(null);

  async function ok() {
    const c = lireMontant(valeur);
    if (c === null) return setErreur('Tape un montant, par exemple -299,71 ou 45.');
    let id = compteId;
    if (!id) id = (await creerCompte(nom.trim() || 'Mon compte')).id;
    if (attente && paieRecue) {
      const p = lireMontant(montantPaie);
      if (p) await ajouterRentree(p, 'salaire', attente.paie?.compte_id ?? id);
    }
    const ecart = await pointerSolde(id, c);
    await recharger();
    const debut = attente && paieRecue ? 'Paie et solde notés.' : 'Solde noté.';
    toast({
      message: Math.abs(ecart) >= 100 ? `${debut} ${eur(Math.abs(ecart))} ${ecart < 0 ? 'dépensés' : 'reçus'} sans détail depuis la dernière fois : c’est compté.` : debut,
    });
    onClose();
  }

  return (
    <Modal
      titre="Mon solde"
      kicker="Le chiffre de ton app bancaire"
      onClose={onClose}
      actions={
        <>
          <button className="btn" onClick={onClose}>
            Annuler
          </button>
          <button className="btn btn-primary" onClick={() => void ok()}>
            Enregistrer
          </button>
        </>
      }
    >
      {budget.comptes.length > 1 && (
        <div className="choix-ligne" role="radiogroup" aria-label="Compte">
          {budget.comptes.map((c) => (
            <button key={c.id} role="radio" aria-checked={c.id === compteId} className={`chip${c.id === compteId ? ' actif' : ''}`} onClick={() => setCompteId(c.id)}>
              {c.nom}
            </button>
          ))}
        </div>
      )}
      {!budget.comptes.length && (
        <Field label="Nom du compte">
          <input className="input" value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Compte courant" />
        </Field>
      )}
      <Field label="Solde actuel" hint="Même négatif : -299,71" error={erreur}>
        <input
          className="input input-montant"
          inputMode="decimal"
          autoFocus
          value={valeur}
          onChange={(e) => setValeur(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && void ok()}
          placeholder="0,00"
        />
      </Field>
      {attente && (
        <div className="paie-question">
          <label className="check">
            <input type="checkbox" checked={paieRecue} onChange={(e) => setPaieRecue(e.target.checked)} />
            <span>J’ai reçu ma paie (c’est ma paie du mois)</span>
          </label>
          {paieRecue && (
            <label className="tiny muted">
              montant reçu{' '}
              <input className="input input-petit num" inputMode="decimal" value={montantPaie} onChange={(e) => setMontantPaie(e.target.value)} aria-label="Montant de la paie" /> €
            </label>
          )}
        </div>
      )}
      <p className="tiny muted">Pas besoin de détailler : Capsule compte la différence avec la dernière fois comme « dépenses non détaillées ».</p>
    </Modal>
  );
}

/* ——— Une dépense ou une rentrée : un montant, un bouton ——— */

export function Ticket({ onClose, sensInitial = 'depense', projetInitial = null }: { onClose: () => void; sensInitial?: 'depense' | 'rentree'; projetInitial?: string | null }) {
  const { budget, recharger, projets } = useNoyau();
  const [projetId, setProjetId] = useState<string>(projetInitial ?? '');
  const { toast } = useUi();
  const paie = recurrencePaie(budget);
  const attente = useMemo(() => paieADemander(budget, aujourdhui()), [budget]);
  const [sens, setSens] = useState<'depense' | 'rentree'>(sensInitial);
  const [compteId, setCompteId] = useState(compteQuotidien(budget.comptes)?.id ?? '');
  const [valeur, setValeur] = useState('');
  const [estPaie, setEstPaie] = useState(!!attente);
  const [autre, setAutre] = useState<Categorie>('aides');
  const [erreur, setErreur] = useState<string | null>(null);

  async function depense(c: Categorie) {
    const v = lireMontant(valeur);
    if (v === null || v === 0) return setErreur('Tape d’abord le total du ticket.');
    await ajouterTicket(Math.abs(v), c, compteId, undefined, projetId || null);
    await recharger();
    toast({ message: `${eur(Math.abs(v))} en ${labelCategorie(c).toLowerCase()}, c’est noté.` });
    onClose();
  }

  async function rentree() {
    const v = lireMontant(valeur);
    if (v === null || v === 0) return setErreur('Tape d’abord le montant reçu.');
    const categorie: Categorie = estPaie ? 'salaire' : autre;
    await ajouterRentree(Math.abs(v), categorie, estPaie && paie?.compte_id ? paie.compte_id : compteId, projetId || null);
    await recharger();
    toast({ message: estPaie ? `Paie de ${eur(Math.abs(v))} notée. Ton mois est lancé.` : `${eur(Math.abs(v))} reçus, c’est noté.`, son: 'piece' });
    onClose();
  }

  return (
    <Modal
      titre={sens === 'depense' ? 'Une dépense' : 'Une rentrée'}
      kicker={sens === 'depense' ? 'Le total, puis un bouton' : 'Le montant reçu'}
      onClose={onClose}
      actions={
        sens === 'rentree' ? (
          <>
            <button className="btn" onClick={onClose}>
              Annuler
            </button>
            <button className="btn btn-primary" onClick={() => void rentree()}>
              Ajouter
            </button>
          </>
        ) : undefined
      }
    >
      <div className="choix-ligne" role="radiogroup" aria-label="Dépense ou rentrée">
        <button role="radio" aria-checked={sens === 'depense'} className={`chip${sens === 'depense' ? ' actif' : ''}`} onClick={() => setSens('depense')}>
          Dépense
        </button>
        <button role="radio" aria-checked={sens === 'rentree'} className={`chip${sens === 'rentree' ? ' actif' : ''}`} onClick={() => setSens('rentree')}>
          Rentrée (paie, aide…)
        </button>
      </div>
      <Field label={sens === 'depense' ? 'Total' : 'Montant reçu'} error={erreur}>
        <input
          className="input input-montant"
          inputMode="decimal"
          autoFocus
          value={valeur}
          onChange={(e) => setValeur(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && sens === 'rentree' && void rentree()}
          placeholder={sens === 'rentree' && paie ? (paie.centimes / 100).toFixed(2).replace('.', ',') : '0,00'}
        />
      </Field>
      {/* Avant les catégories : un clic sur une catégorie enregistre aussitôt la dépense. */}
      <ChoixProjet valeur={projetId} onChange={setProjetId} projets={projets} />
      {sens === 'depense' ? (
        <div className="ticket-grille">
          {TICKET.map((c) => (
            <button key={c} className="ticket-btn" onClick={() => void depense(c)}>
              <Icon name={CATEGORIES[c].icone} size={20} />
              {CATEGORIES[c].label}
            </button>
          ))}
        </div>
      ) : (
        <>
          <label className="check paie-case">
            <input type="checkbox" checked={estPaie} onChange={(e) => setEstPaie(e.target.checked)} />
            <span>
              <b>C’est ma paie</b>
              <span className="tiny muted"> · elle lance le mois : Capsule la compte pour tout le mois, jusqu’au 1er suivant.</span>
            </span>
          </label>
          {!estPaie && (
            <div className="choix-ligne" role="radiogroup" aria-label="Type de rentrée">
              {(['aides', 'recu', 'revenu'] as Categorie[]).map((c) => (
                <button key={c} role="radio" aria-checked={autre === c} className={`chip${autre === c ? ' actif' : ''}`} onClick={() => setAutre(c)}>
                  {CATEGORIES[c].label}
                </button>
              ))}
            </div>
          )}
        </>
      )}
      {budget.comptes.length > 1 && !(sens === 'rentree' && estPaie && paie?.compte_id) && (
        <label className="field">
          {sens === 'depense' ? 'Payé avec' : 'Reçu sur'}
          <select className="select" value={compteId} onChange={(e) => setCompteId(e.target.value)}>
            {budget.comptes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nom}
              </option>
            ))}
          </select>
        </label>
      )}
    </Modal>
  );
}

/* ——— Importer des relevés ——— */

export function Importer({ onClose, onFini }: { onClose: () => void; onFini?: () => void }) {
  const { recharger } = useNoyau();
  const [resultats, setResultats] = useState<{ fichier: string; r?: ResultatImport; erreur?: string }[]>([]);
  const [occupe, setOccupe] = useState(false);
  const [survol, setSurvol] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function lire(fichiers: FileList | File[]) {
    setOccupe(true);
    const out: typeof resultats = [];
    for (const f of [...fichiers]) {
      try {
        const lu = /\.pdf$/i.test(f.name) ? lireReleve(await lignesDuPdf(await f.arrayBuffer())) : lireCsv(await f.text());
        if (lu.banque === 'autre' && !lu.numero) lu.nom = nomDeFichier(f.name);
        if (!lu.operations.length) throw new Error('Aucune opération trouvée dans ce fichier.');
        out.push({ fichier: f.name, r: await importerReleve(lu) });
      } catch (e) {
        out.push({ fichier: f.name, erreur: (e as Error).message });
      }
      setResultats([...out]);
    }
    await recharger();
    setOccupe(false);
  }

  const deposer = (e: DragEvent) => {
    e.preventDefault();
    setSurvol(false);
    if (e.dataTransfer.files.length) void lire(e.dataTransfer.files);
  };
  const fini = resultats.length > 0 && !occupe;
  const date = (j: string | null) => (j ? new Date(`${j}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '?');

  return (
    <Modal
      titre="Importer des relevés"
      kicker="PDF BNP Paribas, Boursobank ou CSV de ta banque"
      onClose={onClose}
      wide
      actions={
        fini ? (
          <button
            className="btn btn-primary"
            onClick={() => {
              onClose();
              onFini?.();
            }}
          >
            Continuer
          </button>
        ) : (
          <button className="btn" onClick={onClose}>
            Fermer
          </button>
        )
      }
    >
      <div
        className={`depot${survol ? ' survol' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setSurvol(true);
        }}
        onDragLeave={() => setSurvol(false)}
        onDrop={deposer}
        onClick={() => input.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && input.current?.click()}
      >
        <Icon name="telecharger" size={28} />
        <p className="strong">{occupe ? 'Lecture…' : 'Glisse tes relevés ici, ou clique pour les choisir'}</p>
        <p className="tiny muted">Plusieurs à la fois, plusieurs mois, plusieurs banques. Rien n’est envoyé en ligne : tout est lu sur ton ordinateur.</p>
        <input ref={input} type="file" accept=".pdf,.csv,text/csv,application/pdf" multiple hidden onChange={(e) => e.target.files && void lire(e.target.files)} />
      </div>
      {resultats.length > 0 && (
        <ul className="bviz-legende">
          {resultats.map((x, i) => (
            <li key={i}>
              <Icon name={x.erreur ? 'alerte' : 'check'} size={16} />
              <span className="grow">
                <span className="strong">{x.r ? x.r.compte.nom : x.fichier}</span>
                <span className="tiny muted">
                  {' '}
                  ·{' '}
                  {x.erreur ??
                    `${date(x.r!.debut)} → ${date(x.r!.fin)} · ${x.r!.nouvelles} opérations${x.r!.doublons ? `, ${x.r!.doublons} déjà connues` : ''}${
                      x.r!.ecart === 0 ? ' · vérifié au centime' : x.r!.ecart ? ` · écart de ${eur(x.r!.ecart)}, à vérifier` : ''
                    }`}
                </span>
              </span>
              {x.r?.soldeFinal != null && <span className="num strong">{eur(x.r.soldeFinal)}</span>}
            </li>
          ))}
        </ul>
      )}
      <details className="tiny muted">
        <summary>Où trouver mes relevés ?</summary>
        <p style={{ marginTop: 6 }}>
          BNP Paribas : app Mes Comptes, ton compte, puis Relevés, et télécharge le PDF. Boursobank : Mon compte, Relevés et documents. Toute autre banque : l’export CSV des
          opérations, depuis le site web.
        </p>
      </details>
    </Modal>
  );
}

/* ——— Assistant de départ : ce qu'on a trouvé, ce qu'il reste à ranger, l'effort du mois ——— */

export function Assistant({ onClose }: { onClose: () => void }) {
  const { budget, budgetReglages, recharger } = useNoyau();
  const [etape, setEtape] = useState(0);
  const props = useMemo(() => detecterRecurrences(budget, nomMarchand), [budget]);
  const [coches, setCoches] = useState<Set<number>>(() => new Set(props.map((_, i) => i)));
  const [montants, setMontants] = useState<Record<number, string>>({});
  const ranger = useMemo(() => aRanger(budget), [budget]);
  const [effort, setEffort] = useState(budgetReglages.effort);

  async function suivant() {
    if (etape === 0) {
      const choisies: Proposition[] = props
        .map((p, i) => ({ ...p, centimes: montants[i] !== undefined ? Math.sign(p.centimes) * Math.abs(lireMontant(montants[i]) ?? p.centimes) : p.centimes }))
        .filter((_, i) => coches.has(i));
      await enregistrerPropositions(choisies);
      await recharger();
    }
    if (etape === 2) {
      await ecrireReglages({ effort, pret: true });
      await recharger();
      onClose();
      return;
    }
    setEtape((e) => (e === 0 && !ranger.length ? 2 : e + 1));
  }

  return (
    <Modal
      titre={['Voici ce qu’on a trouvé', 'Aide-moi à ranger', 'Ton objectif du mois'][etape]}
      kicker={`Étape ${etape + 1} sur 3`}
      onClose={onClose}
      wide
      actions={
        <button className="btn btn-primary" onClick={() => void suivant()}>
          {etape === 2 ? 'C’est parti' : 'Suivant'}
        </button>
      }
    >
      {etape === 0 && (
        <>
          <p className="muted">Ce qui revient chaque mois sur tes relevés. Décoche ce qui ne revient plus, corrige un montant si besoin.</p>
          {!props.length && <p className="small">Rien de régulier pour l’instant : tu pourras les ajouter dans « Rentrées et charges ».</p>}
          <ul className="bviz-legende">
            {props.map((p, i) => (
              <li key={i}>
                <input type="checkbox" checked={coches.has(i)} onChange={() => setCoches((s) => new Set(s.has(i) ? [...s].filter((x) => x !== i) : [...s, i]))} aria-label={p.nom} />
                <span className="grow">
                  <span className="strong">{p.nom}</span>
                  <span className="tiny muted">
                    {' '}
                    · {p.marchand ? `le ${p.jour} du mois` : 'enveloppe par mois'} · {labelCategorie(p.categorie)}
                    {p.paie ? ' · ouvre ton mois' : ''}
                  </span>
                </span>
                <input
                  className="input input-petit num"
                  value={montants[i] ?? (Math.abs(p.centimes) / 100).toFixed(2).replace('.', ',')}
                  onChange={(e) => setMontants((m) => ({ ...m, [i]: e.target.value }))}
                  aria-label={`Montant de ${p.nom}`}
                />
                <span className="tiny muted">{p.centimes > 0 ? 'rentre' : 'sort'}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {etape === 1 && <Ranger liste={ranger} />}
      {etape === 2 && (
        <>
          <p>
            {budgetReglages.vise === null && 'Chaque mois, on vise un peu mieux que le précédent. Pas de miracle : juste un peu mieux, tous les mois.'}
          </p>
          <p className="muted small">De combien veux-tu finir mieux chaque mois ? Ça sert d’abord à sortir du découvert, ensuite à mettre de côté.</p>
          <div className="choix-ligne" role="radiogroup" aria-label="Effort par mois">
            {[1000, 2000, 3000, 5000, 8000].map((v) => (
              <button key={v} role="radio" aria-checked={effort === v} className={`chip${effort === v ? ' actif' : ''}`} onClick={() => setEffort(v)}>
                {eur(v)} / mois
              </button>
            ))}
          </div>
          <p className="tiny muted">Tu pourras le changer à tout moment.</p>
        </>
      )}
    </Modal>
  );
}

/** Marchands inconnus : un clic par marchand, et c'est rangé pour toujours. */
export function Ranger({ liste }: { liste: { marchand: string; nb: number; centimes: number }[] }) {
  const { recharger } = useNoyau();
  const [fait, setFait] = useState<Record<string, string>>({});
  const proposees: Categorie[] = ['courses', 'snacks', 'loisirs', 'shopping', 'transport', 'famille', 'abonnements', 'sante'];
  return (
    <div className="stack-sm">
      <p className="muted">Capsule ne connaît pas ces commerçants. Dis-lui une fois, il s’en souviendra.</p>
      {liste.map((x) => (
        <div key={x.marchand} className="ranger-ligne">
          <p>
            <span className="strong">{nomMarchand(x.marchand)}</span>
            <span className="tiny muted">
              {' '}
              · {x.nb} fois · {eur(x.centimes)}
            </span>
          </p>
          <div className="choix-ligne">
            {proposees.map((c) => (
              <button
                key={c}
                className={`chip${fait[x.marchand] === c ? ' actif' : ''}`}
                onClick={() => {
                  setFait((f) => ({ ...f, [x.marchand]: c }));
                  void rangerMarchand(x.marchand, c).then(recharger);
                }}
              >
                {CATEGORIES[c].label}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ——— Une opération : changer sa catégorie ——— */

/** « Pour quel projet ? » : relie une dépense ou une rentrée au budget d'un projet. */
export function ChoixProjet({ valeur, onChange, projets }: { valeur: string; onChange: (id: string) => void; projets: Projet[] }) {
  const actifs = projets.filter((p) => p.statut !== 'archive');
  if (!actifs.length) return null;
  return (
    <label className="field">
      Pour le projet
      <select className="select" value={valeur} onChange={(e) => onChange(e.target.value)}>
        <option value="">Aucun : dépense perso</option>
        {actifs.map((p) => (
          <option key={p.id} value={p.id}>
            {p.nom}
          </option>
        ))}
      </select>
    </label>
  );
}

export function ModifierOperation({ op, onClose }: { op: BudgetOperation; onClose: () => void }) {
  const { recharger, projets } = useNoyau();
  const [projetId, setProjetId] = useState(op.projet_id ?? '');
  const [categorie, setCategorie] = useState(op.categorie);
  const [toujours, setToujours] = useState(op.source === 'releve');
  const [interne, setInterne] = useState(!!op.interne);
  const choix = op.centimes < 0 ? DEPENSES : RENTREES;

  async function ok() {
    if (interne !== !!op.interne) await marquerInterne(op.id, interne);
    if (categorie !== op.categorie) await rangerOperation(op, categorie, toujours);
    if ((projetId || null) !== (op.projet_id ?? null)) await rattacherAuProjet(op.id, projetId || null);
    await recharger();
    onClose();
  }
  return (
    <Modal
      titre={op.libelle}
      kicker={`${new Date(`${op.date}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} · ${eur(op.centimes)}`}
      onClose={onClose}
      actions={
        <>
          <button className="btn" onClick={onClose}>
            Annuler
          </button>
          <button className="btn btn-primary" onClick={() => void ok()}>
            Enregistrer
          </button>
        </>
      }
    >
      <div className="choix-ligne">
        {choix.map((c) => (
          <button key={c} className={`chip${categorie === c ? ' actif' : ''}`} onClick={() => setCategorie(c)}>
            {CATEGORIES[c].label}
          </button>
        ))}
      </div>
      {op.source === 'releve' && (
        <label className="check">
          <input type="checkbox" checked={toujours} onChange={(e) => setToujours(e.target.checked)} />
          Toujours ranger {nomMarchand(op.marchand)} ici
        </label>
      )}
      <label className="check">
        <input type="checkbox" checked={interne} onChange={(e) => setInterne(e.target.checked)} />
        C’est un virement entre mes comptes (ni gagné, ni dépensé)
      </label>
      {!interne && <ChoixProjet valeur={projetId} onChange={setProjetId} projets={projets} />}
    </Modal>
  );
}

/* ——— Rentrées et charges qui reviennent ——— */

interface LigneRec {
  cle: string;
  id?: string;
  nom: string;
  montant: string;
  jour: number;
  categorie: string;
  compte_id: string | null;
  marchand: string | null;
  paie: number;
  actif: number;
}

const JOURS = Array.from({ length: 31 }, (_, i) => i + 1);

export function Recurrences({ onClose }: { onClose: () => void }) {
  const { budget, recharger } = useNoyau();
  const versLigne = (r: BudgetRecurrence): LigneRec => ({ ...r, cle: r.id, montant: (Math.abs(r.centimes) / 100).toFixed(2).replace('.', ',') });
  const [lignes, setLignes] = useState<LigneRec[]>(() => budget.recurrences.map(versLigne));
  const [supprimees, setSupprimees] = useState<string[]>([]);
  const maj = (cle: string, p: Partial<LigneRec>) => setLignes((l) => l.map((x) => (x.cle === cle ? { ...x, ...p } : x)));
  const estRentree = (l: LigneRec) => RENTREES.includes(l.categorie as Categorie);

  function ajouter(rentree: boolean) {
    const premiere = !lignes.some((l) => estRentree(l));
    setLignes((l) => [
      ...l,
      {
        cle: `nouvelle-${Date.now()}`,
        nom: rentree ? (premiere ? 'Paie' : 'Aide') : 'Nouvelle charge',
        montant: '',
        jour: 1,
        categorie: rentree ? (premiere ? 'salaire' : 'aides') : 'abonnements',
        compte_id: budget.comptes[0]?.id ?? null,
        marchand: null,
        paie: rentree && premiere ? 1 : 0,
        actif: 1,
      },
    ]);
  }

  async function ok() {
    for (const id of supprimees) await supprimerRecurrence(id);
    for (const l of lignes) {
      const c = lireMontant(l.montant);
      if (c === null || c === 0) continue;
      await enregistrerRecurrence({ ...l, centimes: (estRentree(l) ? 1 : -1) * Math.abs(c) });
    }
    await recharger();
    onClose();
  }

  const section = (rentree: boolean) => {
    const liste = lignes.filter((l) => estRentree(l) === rentree);
    const categories = rentree ? RENTREES : DEPENSES;
    return (
      <section className="rec-section" aria-label={rentree ? 'Ce qui rentre' : 'Ce qui sort'}>
        <div className="rec-titre">
          <h3 className="kicker">{rentree ? 'Ce qui rentre chaque mois' : 'Ce qui sort chaque mois'}</h3>
          <button className="btn btn-ghost btn-sm" onClick={() => ajouter(rentree)}>
            <Icon name="plus" size={15} /> {rentree ? 'Une rentrée' : 'Une charge'}
          </button>
        </div>
        {!liste.length && <p className="tiny muted">{rentree ? 'Ajoute ta paie : c’est elle qui ouvre ton mois.' : 'Loyer, téléphone, abonnements…'}</p>}
        {liste.map((l) => (
          <div key={l.cle} className={`rec-ligne${l.actif ? '' : ' inactive'}`}>
            <input type="checkbox" checked={!!l.actif} onChange={(e) => maj(l.cle, { actif: e.target.checked ? 1 : 0 })} aria-label={`Active : ${l.nom}`} title="Décoche si ça ne revient plus" />
            <input className="input" value={l.nom} onChange={(e) => maj(l.cle, { nom: e.target.value })} aria-label="Nom" />
            <span className="rec-montant">
              <input className="input num" inputMode="decimal" value={l.montant} placeholder="0,00" onChange={(e) => maj(l.cle, { montant: e.target.value })} aria-label="Montant en euros" />
              <span className="tiny muted">€</span>
            </span>
            <select className="select" value={l.jour} onChange={(e) => maj(l.cle, { jour: Number(e.target.value) })} aria-label="Jour du mois">
              {JOURS.map((j) => (
                <option key={j} value={j}>
                  le {j}
                </option>
              ))}
            </select>
            <select className="select" value={l.categorie} onChange={(e) => maj(l.cle, { categorie: e.target.value })} aria-label="Catégorie">
              {categories.map((c) => (
                <option key={c} value={c}>
                  {CATEGORIES[c].label}
                </option>
              ))}
            </select>
            <button
              className="icon-btn sm"
              aria-label={`Supprimer ${l.nom}`}
              onClick={() => {
                if (l.id) setSupprimees((s) => [...s, l.id!]);
                setLignes((x) => x.filter((y) => y.cle !== l.cle));
              }}
            >
              <Icon name="poubelle" size={15} />
            </button>
            {rentree && (
              <label className="tiny muted rec-paie" title="La rentrée qui ouvre un nouveau mois">
                <input type="radio" name="paie" checked={!!l.paie} onChange={() => setLignes((ls) => ls.map((x) => ({ ...x, paie: x.cle === l.cle ? 1 : 0 })))} /> c’est ma paie
                (elle ouvre le mois)
              </label>
            )}
            {!rentree && !l.marchand && <span className="tiny muted rec-paie">Enveloppe : un montant réservé chaque mois pour cette catégorie.</span>}
          </div>
        ))}
      </section>
    );
  };

  return (
    <Modal
      titre="Rentrées et charges"
      kicker="Ce qui revient chaque mois"
      onClose={onClose}
      wide
      actions={
        <>
          <button className="btn" onClick={onClose}>
            Annuler
          </button>
          <button className="btn btn-primary" onClick={() => void ok()}>
            Enregistrer
          </button>
        </>
      }
    >
      <p className="tiny muted">
        Ici, tu décris ce qui revient tous les mois, pour que Capsule le prévoie. Pour dire qu’une paie est arrivée, utilise plutôt le bouton « Dépense ou paie », puis « Rentrée ».
      </p>
      {section(true)}
      {section(false)}
    </Modal>
  );
}

/* ——— Comptes ——— */

export function Comptes({ onClose }: { onClose: () => void }) {
  const { budget, recharger } = useNoyau();
  const { toast } = useUi();
  const [lignes, setLignes] = useState(() => budget.comptes.map((c) => ({ ...c, dec: (c.decouvert / 100).toFixed(0) })));
  async function ok() {
    for (const l of lignes) await update('budget_comptes', l.id, { nom: l.nom.trim() || 'Compte', decouvert: Math.abs(lireMontant(l.dec) ?? l.decouvert), quotidien: l.quotidien });
    await recharger();
    onClose();
  }
  async function supprimer(id: string, nom: string) {
    await supprimerCompte(id);
    setLignes((l) => l.filter((x) => x.id !== id));
    await recharger();
    toast({ message: `${nom} supprimé, avec ses opérations.` });
  }
  return (
    <Modal
      titre="Mes comptes"
      onClose={onClose}
      wide
      actions={
        <>
          <button className="btn" onClick={onClose}>
            Annuler
          </button>
          <button className="btn btn-primary" onClick={() => void ok()}>
            Enregistrer
          </button>
        </>
      }
    >
      {!lignes.length && <p className="muted">Aucun compte : importe un relevé ou note ton solde.</p>}
      <div className="recurrences">
        {lignes.map((l, i) => (
          <div key={l.id} className="recurrence">
            <input className="input" value={l.nom} onChange={(e) => setLignes((x) => x.map((y, j) => (j === i ? { ...y, nom: e.target.value } : y)))} aria-label="Nom du compte" />
            <label className="tiny muted">
              découvert autorisé{' '}
              <input className="input input-petit num" value={l.dec} onChange={(e) => setLignes((x) => x.map((y, j) => (j === i ? { ...y, dec: e.target.value } : y)))} aria-label="Découvert autorisé" /> €
            </label>
            <label className="tiny muted" title="Le compte de ta carte de tous les jours : celui des tickets">
              <input type="radio" name="quotidien" checked={!!l.quotidien} onChange={() => setLignes((x) => x.map((y, j) => ({ ...y, quotidien: j === i ? 1 : 0 })))} /> carte du quotidien
            </label>
            <button className="icon-btn sm" aria-label={`Supprimer ${l.nom}`} onClick={() => void supprimer(l.id, l.nom)}>
              <Icon name="poubelle" size={15} />
            </button>
          </div>
        ))}
      </div>
    </Modal>
  );
}
