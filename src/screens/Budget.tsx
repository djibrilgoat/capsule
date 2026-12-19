import { useEffect, useMemo, useState } from 'react';
import { Icon } from '../brand/icons';
import { toutEffacer, ecrireReglages } from '../core/budget';
import { courbe, estEnveloppe, fuites, jourDe, jourPlus, paieADemander, parFamille, parMois, resumer, soldeCompte } from '../core/budget/calcul';
import { CATEGORIES, labelCategorie, nomMarchand, type Categorie } from '../core/budget/categories';
import type { BudgetOperation } from '../core/models';
import { insert, update } from '../core/repo';
import { useNoyau } from '../state/noyau';
import { useUi } from '../state/ui';
import { Gauge, Menu, MenuItem, PageHead } from '../ui/kit';
import { BarreFamilles, CourbeSolde, eur, eurRond, ListeFuites, MoisBarres, NombreAnime } from './budget/graphes';
import { Assistant, Comptes, Importer, ModifierOperation, PointerSolde, Recurrences, Ticket } from './budget/modales';

type ModaleBudget = null | 'solde' | 'ticket' | 'rentree' | 'import' | 'assistant' | 'recurrences' | 'comptes';

const dateLongue = (j: string) => new Date(`${j}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
/** « 1er décembre », « 7 décembre ». */
const jourMois = (j: string) => { const d = new Date(`${j}T12:00:00`); return `${d.getDate() === 1 ? '1er' : d.getDate()} ${d.toLocaleDateString('fr-FR', { month: 'long' })}`; };
const dateCourte = (j: string) => new Date(`${j}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }).replace('.', '');

/** Budget : un seul chiffre à retenir, ce que tu peux dépenser aujourd'hui. Le reste explique ce chiffre. */
export function Budget() {
  const { budget, budgetReglages, objectifs, recharger, projets } = useNoyau();
  const { toast, aller } = useUi();
  const [modale, setModale] = useState<ModaleBudget>(null);
  const [operation, setOperation] = useState<BudgetOperation | null>(null);
  const [toutes, setToutes] = useState(false);
  const jour = jourDe(new Date());

  const r = useMemo(() => resumer(budget, budgetReglages, jour), [budget, budgetReglages, jour]);
  const points = useMemo(() => courbe(budget, r), [budget, r]);
  const familles = useMemo(() => parFamille(budget, jourPlus(jour, -30), jour), [budget, jour]);
  const lesFuites = useMemo(() => fuites(budget, jour), [budget, jour]);
  const mois = useMemo(() => parMois(budget), [budget]);
  const objectif = objectifs.find((o) => o.id === budgetReglages.objectifId);
  const paieAttendue = useMemo(() => paieADemander(budget, jour), [budget, jour]);
  const [pasEncore, setPasEncore] = useState(() => {
    try {
      return localStorage.getItem('capsule.budget.pasEncore') === jour;
    } catch {
      return false;
    }
  });

  // L'objectif « Sortir du découvert » avance tout seul avec le solde.
  useEffect(() => {
    if (!objectif || r.soldeTotal === null || !r.decouvert) return;
    const v = Math.max(0, Math.min(objectif.cible, Math.round((r.soldeTotal + r.decouvert) / 100)));
    if (v !== objectif.valeur) void update('objectifs', objectif.id, { valeur: v }).then(recharger);
  }, [objectif, r.soldeTotal, r.decouvert, recharger]);

  const aDesOps = budget.operations.length > 0;
  const fermer = () => setModale(null);
  const modales = (
    <>
      {modale === 'solde' && <PointerSolde onClose={fermer} />}
      {modale === 'ticket' && <Ticket onClose={fermer} />}
      {modale === 'rentree' && <Ticket onClose={fermer} sensInitial="rentree" />}
      {modale === 'import' && <Importer onClose={fermer} onFini={() => !budgetReglages.pret && setModale('assistant')} />}
      {modale === 'assistant' && <Assistant onClose={fermer} />}
      {modale === 'recurrences' && <Recurrences onClose={fermer} />}
      {modale === 'comptes' && <Comptes onClose={fermer} />}
      {operation && <ModifierOperation op={operation} onClose={() => setOperation(null)} />}
    </>
  );

  if (!budget.comptes.length) {
    return (
      <div className="page stack">
        <PageHead kicker="Ton argent, sans prise de tête" titre="Budget" />
        <section className="card budget-accueil">
          <p className="display" style={{ fontSize: 34, textTransform: 'none', lineHeight: 1.15 }}>
            Un seul chiffre par jour : ce que tu peux dépenser.
          </p>
          <p className="muted">
            Capsule lit tes relevés, repère ta paie, ton loyer et tes abonnements, et te dit chaque jour combien dépenser pour finir le mois sans toucher le découvert. Tout reste
            sur ton ordinateur.
          </p>
          <ol className="budget-etapes">
            <li>Glisse tes derniers relevés (PDF ou CSV), deux mois suffisent.</li>
            <li>Vérifie ce que Capsule a trouvé : paie, loyer, abonnements.</li>
            <li>Ensuite, un geste de temps en temps : ton solde, une dépense ou ta paie.</li>
          </ol>
          <div className="inline">
            <button className="btn btn-primary btn-lg" onClick={() => setModale('import')}>
              <Icon name="telecharger" size={18} /> Importer mes relevés
            </button>
            <button className="btn btn-lg" onClick={() => setModale('solde')}>
              Juste noter mon solde
            </button>
          </div>
        </section>
        {modales}
      </div>
    );
  }

  const futur = r.aVenir.reduce((s, x) => s + x.centimes, 0);
  const manqueSecurite = r.soldeTotal === null ? 0 : Math.max(0, -(r.soldeTotal + r.depenseAujourdhui + futur + r.decouvert));
  const enveloppes = r.aVenir.filter((x) => estEnveloppe(x.recurrence));
  const frais3 = mois.slice(-3).reduce((s, x) => s + x.frais, 0);
  const recuCeMois = mois.find((x) => x.mois === jour.slice(0, 7))?.recu ?? 0;
  const ops = [...budget.operations].filter((o) => toutes || !o.interne).sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at));
  const pctSortie = r.decouvert && r.soldeTotal !== null ? Math.max(0, Math.min(100, Math.round(((r.soldeTotal + r.decouvert) / r.decouvert) * 100))) : 0;

  async function epingler() {
    if (objectif) return aller('objectifs');
    const o = await insert('objectifs', {
      nom: 'Sortir du découvert',
      espace_id: null,
      mode: 'manuel',
      cible: Math.round(r.decouvert / 100),
      unite: '€',
      echeance: null,
      valeur: Math.max(0, Math.round(((r.soldeTotal ?? 0) + r.decouvert) / 100)),
      regle: {},
      jalons: [],
      epingle: 1,
      debut: new Date().toISOString(),
    });
    await ecrireReglages({ objectifId: o.id });
    await recharger();
    toast({ message: 'Objectif « Sortir du découvert » ajouté et épinglé dans Aujourd’hui. Il avance tout seul avec ton solde.' });
  }

  async function effacer() {
    await toutEffacer();
    await recharger();
    toast({ message: 'Toutes les données du budget sont effacées.' });
  }

  return (
    <div className="page stack">
      <PageHead kicker={`Paie le ${dateLongue(r.prochaine)} · dans ${r.jours} ${r.jours > 1 ? 'jours' : 'jour'}`} titre="Budget">
        <button className="btn" onClick={() => setModale('solde')}>
          Mon solde
        </button>
        <button className="btn" onClick={() => setModale('ticket')}>
          <Icon name="plus" size={16} /> Dépense ou paie
        </button>
        <button className="btn btn-primary" onClick={() => setModale('import')}>
          <Icon name="telecharger" size={16} /> Importer
        </button>
        <Menu label="Réglages du budget">
          {(close) => (
            <>
              <MenuItem icon="synchro" onClick={() => { close(); setModale('recurrences'); }}>
                Rentrées et charges
              </MenuItem>
              <MenuItem icon="budget" onClick={() => { close(); setModale('comptes'); }}>
                Mes comptes
              </MenuItem>
              <MenuItem icon="objectifs" onClick={() => { close(); setModale('assistant'); }}>
                Refaire la mise en place
              </MenuItem>
              <div className="menu-sep" />
              <MenuItem icon="poubelle" danger onClick={() => { close(); if (window.confirm('Effacer toutes les données du budget ? Les relevés pourront être réimportés.')) void effacer(); }}>
                Tout effacer
              </MenuItem>
            </>
          )}
        </Menu>
      </PageHead>

      {paieAttendue && !pasEncore && (
        <section className="card nouveau-mois" aria-labelledby="t-nouveau-mois">
          <div className="grow">
            <p id="t-nouveau-mois" className="strong">
              Nouveau mois depuis le {jourMois(paieAttendue.date)}. As-tu reçu de l’argent ?
            </p>
            <p className="small muted">
              {paieAttendue.paie
                ? `Ta paie (environ ${eurRond(paieAttendue.paie.centimes)}) n’est pas encore notée : tant qu’elle ne l’est pas, le chiffre du jour reste bas.`
                : 'Note ta paie : elle lance le mois, et le chiffre du jour se calcule jusqu’au 1er suivant.'}
            </p>
          </div>
          <div className="inline" style={{ flexWrap: 'nowrap' }}>
            <button className="btn btn-primary" onClick={() => setModale('rentree')}>
              Oui, ajouter une entrée
            </button>
            <button
              className="btn btn-ghost"
              onClick={() => {
                setPasEncore(true);
                try {
                  localStorage.setItem('capsule.budget.pasEncore', jour);
                } catch {
                  /* sans stockage : la question reviendra */
                }
              }}
            >
              Pas encore
            </button>
          </div>
        </section>
      )}

      {!budgetReglages.pret && aDesOps && (
        <button className="card budget-bandeau" onClick={() => setModale('assistant')}>
          <Icon name="objectifs" />
          <span className="grow">
            <span className="strong">Finis la mise en place, 2 minutes</span>
            <span className="small muted"> · vérifie ta paie et tes charges, range les commerçants inconnus.</span>
          </span>
          <Icon name="chevron" size={16} />
        </button>
      )}

      <div className="budget-hero">
        <section className={`card budget-jour etat-${r.pret ? r.etat : 'vide'}`} aria-labelledby="t-jour">
          {!r.pret ? (
            <>
              <p id="t-jour" className="kicker">
                Pour commencer
              </p>
              <p className="display" style={{ fontSize: 30, textTransform: 'none' }}>
                Note le solde de chaque compte.
              </p>
              <button className="btn btn-primary" style={{ alignSelf: 'flex-start' }} onClick={() => setModale('solde')}>
                Mon solde
              </button>
            </>
          ) : r.etat !== 'rouge' ? (
            <>
              <p id="t-jour" className="kicker">
                Aujourd’hui, tu peux dépenser
              </p>
              <p className="chiffre-jour num"><NombreAnime centimes={Math.max(0, r.resteAujourdhui)} /></p>
              {r.depenseAujourdhui > 0 && (
                <>
                  <Gauge pct={Math.min(100, Math.round((r.depenseAujourdhui / Math.max(1, r.parJour)) * 100))} size="sm" label="Dépensé aujourd’hui" />
                  <p className="small muted">
                    {eur(r.depenseAujourdhui)} déjà dépensés aujourd’hui
                    {r.resteAujourdhui < 0 ? `, ${eur(-r.resteAujourdhui)} de trop : demain sera un peu plus serré.` : '.'}
                  </p>
                </>
              )}
              <p>
                <b className="num">{eur(r.parJour)}</b> par jour jusqu’à la paie pour finir le mois à <b className="num">{eurRond(r.vise)}</b>
                {r.finPrecedente !== null ? `, mieux que le mois dernier (${eurRond(r.finPrecedente)}).` : '.'}
              </p>
            </>
          ) : (
            <>
              <p id="t-jour" className="kicker">
                Ce mois-ci est serré
              </p>
              {r.parJourSecurite > 0 ? (
                <>
                  <p className="chiffre-jour num"><NombreAnime centimes={r.parJourSecurite} /></p>
                  <p>
                    par jour maximum jusqu’à la paie : c’est la limite pour rester dans ton découvert autorisé, sans frais d’incident. Pour finir à {eurRond(r.vise)}, il
                    manquerait <b className="num">{eurRond(r.manque)}</b>.
                  </p>
                </>
              ) : (
                <>
                  <p className="chiffre-jour num">0 €</p>
                  <p>
                    {r.decouvert > 0 ? 'Même avec ton découvert autorisé, il manque' : 'Il manque'} <b className="num">{eurRond(manqueSecurite)}</b> pour tout payer jusqu’à la paie. Ne dépense que le vital, et regarde
                    ce qui peut bouger :
                  </p>
                </>
              )}
              <ul className="pistes small">
                {enveloppes.map((x) => (
                  <li key={x.recurrence.id}>
                    {x.recurrence.nom} : il reste {eurRond(-x.centimes)} prévus ce mois-ci. Peux-tu en décaler une partie ?
                  </li>
                ))}
                {lesFuites[0] && (
                  <li>
                    {nomMarchand(lesFuites[0].marchand)} : {eurRond(lesFuites[0].centimes)} en 30 jours ({lesFuites[0].nb} fois).
                  </li>
                )}
                <li>Note ton solde dès que possible : le chiffre se recale tout seul.</li>
              </ul>
            </>
          )}
        </section>

        <section className="card budget-faits" aria-label="Où tu en es">
          <div>
            <p className="kicker">Tes comptes aujourd’hui</p>
            <p className="budget-fait num">{r.soldeTotal === null ? '—' : <NombreAnime centimes={r.soldeTotal} />}</p>
            <p className="tiny muted">
              {budget.comptes
                .map((c) => {
                  const s = soldeCompte(c.id, budget, jour);
                  return `${c.nom} ${s === null ? '?' : eur(s)}`;
                })
                .join(' · ')}
            </p>
          </div>
          <div>
            <p className="kicker">À ce rythme</p>
            {r.jourDecouvert ? (
              <p className="small" style={{ color: 'var(--alerte)', fontWeight: 600 }}>
                {r.decouvert > 0 ? 'Tu dépasses ton découvert autorisé le' : 'Tu passes sous 0 € le'} {dateLongue(r.jourDecouvert)}.
              </p>
            ) : r.finProjetee !== null ? (
              <p className="small">Tu finis le mois vers {eurRond(r.finProjetee)}.</p>
            ) : null}
            <p className="tiny muted">Tu dépenses en moyenne {eur(r.rythme)} par jour au quotidien (hors loyer, abonnements et envois prévus).</p>
          </div>
          {recuCeMois > 0 && (
            <div>
              <p className="kicker">Demandé à des proches ce mois-ci</p>
              <p className="small">
                <b className="num">{eurRond(recuCeMois)}</b> reçus de proches. Le but : ne plus en avoir besoin.
              </p>
            </div>
          )}
        </section>
      </div>

      <section className="card card-col" aria-labelledby="t-courbe">
        <div className="card-head">
          <h2 id="t-courbe" className="kicker">
            Ton solde, et la suite à ce rythme
          </h2>
          <span className="tiny muted">trait plein : réel · pointillé : prévision jusqu’à la paie</span>
        </div>
        <CourbeSolde points={points} decouvert={r.decouvert} aujourdhui={jour} />
      </section>

      <div className="grid-2">
        <section className="card card-col" aria-labelledby="t-familles">
          <h2 id="t-familles" className="kicker">
            Où part l’argent · 30 derniers jours
          </h2>
          <BarreFamilles items={familles} />
          <h3 className="kicker" style={{ marginTop: 10 }}>
            Les petites dépenses qui reviennent
          </h3>
          <ListeFuites fuites={lesFuites} />
        </section>

        <section className="card card-col" aria-labelledby="t-avenir">
          <div className="card-head">
            <h2 id="t-avenir" className="kicker">
              Encore à payer avant la paie
            </h2>
            <button className="btn-link" onClick={() => setModale('recurrences')}>
              Modifier
            </button>
          </div>
          {!r.aVenir.length && <p className="muted small">Plus rien de prévu d’ici la paie.</p>}
          <ul className="bviz-legende">
            {r.aVenir.map((x) => (
              <li key={`${x.recurrence.id}-${x.date}`}>
                <span className="tiny muted" style={{ width: 52 }}>
                  {estEnveloppe(x.recurrence) ? 'ce mois' : dateCourte(x.date)}
                </span>
                <span className="grow">
                  {x.recurrence.nom}
                  {estEnveloppe(x.recurrence) && <span className="tiny muted"> · reste de l’enveloppe</span>}
                </span>
                <span className="num strong">{eur(x.centimes)}</span>
              </li>
            ))}
          </ul>
          <p className="tiny muted" style={{ marginTop: 'auto' }}>
            Paie attendue le {dateLongue(r.prochaine)}. Ces montants sont déjà retirés du chiffre du jour.
          </p>
        </section>
      </div>

      <div className="grid-2">
        <section className="card card-col" aria-labelledby="t-mois">
          <h2 id="t-mois" className="kicker">
            Mois par mois
          </h2>
          <MoisBarres mois={mois} />
        </section>

        <section className="card card-col" aria-labelledby="t-plan">
          <h2 id="t-plan" className="kicker">
            {r.soldeTotal !== null && r.soldeTotal >= 0 ? 'Mettre de côté' : 'Sortir du découvert'}
          </h2>
          {r.decouvert > 0 && r.soldeTotal !== null && r.soldeTotal < 0 && (
            <>
              <p className="small">
                Aujourd’hui à <b className="num">{eurRond(r.soldeTotal)}</b>, objectif <b>0 €</b>.
              </p>
              <Gauge pct={pctSortie} size="lg" label="Sortie du découvert" />
            </>
          )}
          <p className="small">
            Chaque mois, finir <b className="num">{eurRond(budgetReglages.effort)}</b> mieux que le précédent.
            {r.soldeTotal !== null && r.soldeTotal < 0 && budgetReglages.effort > 0 && ` À ce pas, tu sors du découvert en ${Math.ceil(-r.soldeTotal / budgetReglages.effort)} mois.`}
          </p>
          <div className="choix-ligne" role="radiogroup" aria-label="Effort par mois">
            {[1000, 2000, 3000, 5000, 8000].map((v) => (
              <button
                key={v}
                role="radio"
                aria-checked={budgetReglages.effort === v}
                className={`chip${budgetReglages.effort === v ? ' actif' : ''}`}
                onClick={() => void ecrireReglages({ effort: v }).then(recharger)}
              >
                {eurRond(v)}
              </button>
            ))}
          </div>
          <p className="small" style={{ marginTop: 6 }}>
            {frais3 > 0 ? (
              <>
                Le découvert t’a coûté <b className="num">{eur(frais3)}</b> de frais bancaires en 3 mois
                {r.parJour > 0 ? `, soit ${Math.round(frais3 / r.parJour)} jours de budget.` : '.'}
              </>
            ) : (
              'Aucun frais bancaire ces 3 derniers mois.'
            )}
          </p>
          {r.decouvert > 0 && (
            <button className="btn" style={{ alignSelf: 'flex-start', marginTop: 'auto' }} onClick={() => void epingler()}>
              <Icon name="epingle" size={16} /> {objectif ? 'Voir dans Objectifs' : 'Suivre dans Objectifs'}
            </button>
          )}
        </section>
      </div>

      <section className="card card-col" aria-labelledby="t-ops">
        <div className="card-head">
          <h2 id="t-ops" className="kicker">
            Dernières opérations
          </h2>
          <label className="tiny muted check">
            <input type="checkbox" checked={toutes} onChange={(e) => setToutes(e.target.checked)} />
            Montrer les virements entre mes comptes
          </label>
        </div>
        {!ops.length && <p className="muted small">Aucune opération pour l’instant.</p>}
        <ul className="operations">
          {ops.slice(0, 40).map((o) => (
            <li key={o.id}>
              <button className="operation" onClick={() => setOperation(o)}>
                <span className="tiny muted operation-date">{dateCourte(o.date)}</span>
                <span className="grow ellipsis">
                  {o.source === 'releve' ? nomMarchand(o.marchand) : o.libelle}
                  {o.interne ? <span className="tiny muted"> · entre tes comptes</span> : null}
                  {o.projet_id && projets.find((p) => p.id === o.projet_id) ? <span className="tiny muted"> · {projets.find((p) => p.id === o.projet_id)!.nom}</span> : null}
                </span>
                <span className="operation-cat tiny">{o.interne ? 'Interne' : labelCategorie(o.categorie as Categorie)}</span>
                <span className="num strong operation-montant">
                  {o.centimes > 0 ? '+' : ''}
                  {eur(o.centimes)}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {ops.length > 40 && <p className="tiny muted">Les 40 plus récentes sur {ops.length}.</p>}
      </section>

      <p className="tiny muted" style={{ textAlign: 'center' }}>
        {CATEGORIES.frais.label} et agios compris. Tes relevés sont lus sur ton ordinateur et rien n’est envoyé en ligne.
      </p>
      {modales}
    </div>
  );
}
