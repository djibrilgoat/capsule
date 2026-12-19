import { CarteTaches } from './taches/Taches';
import { jouer } from '../lib/sons';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../brand/icons';
import { CartePliable } from '../ui/CartePliable';
import { synchroniserProjet } from '../core/connecteurs';
import type { App, Lien, LienType, Projet } from '../core/models';
import { formatValeur, valeurObjectif } from '../core/objectifs';
import { avancement, compteurs, etapeLabel } from '../core/projets';
import { insert, remove, restore, update } from '../core/repo';
import { daysBetween, fmtJourLong, fmtRelatif } from '../lib/dates';
import { fmtEuros, plural } from '../lib/format';
import { openExternal } from '../platform';
import { useNoyau } from '../state/noyau';
import { useFiltreEspace, useUi } from '../state/ui';
import { Gauge, Menu, MenuItem, PageHead } from '../ui/kit';
import { AjoutEcheance } from './Orbite';
import { AjoutDocument, AjoutPersonne, ModifierProjet, NouveauProjet, RelierElement } from './projets/modales';
import { ImporterProjet, useExportProjet } from './projets/importer';
import { BudgetProjet, FicheProjet, JournalProjet, ListeFichiers, NotesProjet } from './projets/memoire';
import { libelleJournal } from '../core/memoire';
import { Modal } from '../ui/kit';
import { BadgePartage, PartagerConstellation, RejoindreConstellation } from './projets/partage';
import { grilleDuLien } from '../core/grille';
import { useOuvrirGrille } from './grille/ouvrir';
import { BandeauPause, BilanLundi, Frise, PauseProjet, PointEtape, RepriseProjet } from './projets/rituel';
import { calculerReprise, doitAfficherReprise, enPause, lireRituel, lireVisites, noterVisite, type VueReprise } from '../core/rituel';

/** Projets dont la Reprise a déjà été vérifiée pendant cette session. */
const vusCetteSession = new Set<string>();

export const ICONE_LIEN: Record<LienType, string> = {
  page: 'notes',
  depot: 'code',
  site: 'cloud',
  dossier: 'dossier',
  tableur: 'tableur',
  reunion: 'visio',
  fichier: 'document',
  autre: 'lien',
};

type Onglet = 'ensemble' | 'taches' | 'frise' | 'notes' | 'journal' | 'fichiers' | 'budget';
/** Tout tourne autour du projet : chaque fonction de Capsule a sa place dans un de ces onglets. */
const ONGLETS: { id: Onglet; label: string; icone: string }[] = [
  { id: 'ensemble', label: 'Vue d’ensemble', icone: 'constellation' },
  { id: 'taches', label: 'Tâches', icone: 'taches' },
  { id: 'frise', label: 'Frise', icone: 'planning' },
  { id: 'notes', label: 'Notes', icone: 'notes' },
  { id: 'journal', label: 'Journal', icone: 'echeance' },
  { id: 'fichiers', label: 'Fichiers', icone: 'dossier' },
  { id: 'budget', label: 'Budget', icone: 'budget' },
];

/** La Constellation répond à « Qu'est-ce qui est relié à ce projet ? ». */
export function Constellation() {
  const d = useNoyau();
  const { projets, espaces, liens, activites, echeances, documents, apps, personnes, projetPersonnes, objectifs, objectifProjets, partages, contexte, recharger, journal, notes, fichiers, taches } = d;
  const [onglet, setOnglet] = useState<Onglet>('ensemble');
  const [passage, setPassage] = useState<number | null>(null);
  const { projetId, aller, ouvrirApp, toast, espace: filtreEspace, setEspace, visite } = useUi();
  const filtre = useFiltreEspace();
  const [picker, setPicker] = useState(false);
  const [modale, setModale] = useState<null | 'nouveau' | 'modifier' | 'relier' | 'document' | 'personne' | 'echeance' | 'partager' | 'rejoindre' | 'importer' | 'importerNouveau' | 'pause' | 'point' | 'bilan'>(null);
  const [reprise, setReprise] = useState<{ vue: VueReprise; debut: number } | null>(null);
  const exporter = useExportProjet();
  const [filtreFil, setFiltreFil] = useState<string | null>(null);
  // Le fil d'activité est plié par défaut ; le choix est gardé d'une visite à l'autre.
  const [filOuvert, setFilOuvert] = useState(() => localStorage.getItem('capsule.projet.fil') === 'ouvert');
  const basculerFil = (o: boolean) => {
    setFilOuvert(o);
    localStorage.setItem('capsule.projet.fil', o ? 'ouvert' : 'plie');
  };
  /** Un compteur cliqué déplie le fil, filtré sur ce genre d'activité. */
  const voirFil = (genre: string) => {
    setFiltreFil(genre);
    setFilOuvert(true);
  };
  const pickerRef = useRef<HTMLDivElement>(null);
  const ouvrirGrille = useOuvrirGrille();

  const visibles = projets.filter((p) => p.statut !== 'archive');
  const filtres = visibles.filter((p) => filtre(p));
  const projet: Projet | undefined =
    projets.find((p) => p.id === projetId) ?? filtres.find((p) => p.statut === 'actif') ?? filtres[0] ?? visibles[0];

  /** Les Espaces sont devenus ce filtre : il trie la liste des projets, rien d'autre. */
  function filtrer(id: string) {
    setEspace(id);
    const premier = visibles.find((p) => id === 'tout' || p.espace_id === id);
    if (projet && id !== 'tout' && projet.espace_id !== id) aller('constellation', { projetId: premier?.id ?? null });
  }
  const filtreProjets = espaces.length > 0 && (
    <label className="filtre-projets" data-visite="filtre">
      <select className="select select-petit" value={filtreEspace} onChange={(e) => filtrer(e.target.value)} aria-label="Filtrer les projets">
        <option value="tout">Tous les projets</option>
        {espaces.map((e) => (
          <option key={e.id} value={e.id}>
            {e.nom}
          </option>
        ))}
      </select>
    </label>
  );

  // Un onglet demandé ailleurs (recherche, saisie rapide) : on l'ouvre une fois.
  useEffect(() => {
    const o = sessionStorage.getItem('capsule.projet.onglet');
    if (o && ONGLETS.some((x) => x.id === o)) {
      sessionStorage.removeItem('capsule.projet.onglet');
      setOnglet(o as Onglet);
    }
  }, [projetId]);

  // Synchronisation à l'ouverture d'une fiche projet.
  useEffect(() => {
    if (!projet) return;
    let vivant = true;
    void synchroniserProjet(projet.id).then((r) => {
      if (vivant && r.length) void recharger();
    });
    return () => {
      vivant = false;
    };
  }, [projet?.id, recharger]); // eslint-disable-line react-hooks/exhaustive-deps

  // La Reprise : après une absence ou une pause, ce qui a changé et la prochaine action.
  useEffect(() => {
    if (!projet || visite || vusCetteSession.has(projet.id)) return;
    vusCetteSession.add(projet.id);
    const p = projet;
    void (async () => {
      const [reglages, visites] = await Promise.all([lireRituel(), lireVisites()]);
      const v = visites[p.id] ?? null;
      if (doitAfficherReprise(p, v, reglages.seuil)) setReprise({ vue: calculerReprise(p, d, v), debut: Date.now() });
      await noterVisite(p.id);
    })();
  }, [projet?.id, visite]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    // Pas pendant la visite guidée : elle montre la page, sans ouvrir de fenêtre.
    if (projetId === null && projets.length === 0 && !visite) setModale('nouveau');
  }, [projetId, projets.length, visite]);

  useEffect(() => {
    if (!picker) return;
    const close = (e: MouseEvent) => !pickerRef.current?.contains(e.target as Node) && setPicker(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [picker]);

  const L = useMemo(() => (projet ? liens.filter((l) => l.projet_id === projet.id) : []), [liens, projet]);
  const c = projet ? compteurs(projet, liens, activites, echeances, documents) : null;
  const appDe = (id: string | null) => apps.find((a) => a.id === id);
  const sourceNom = (s: string) => (s.startsWith('app:') ? apps.find((a) => `app:${a.id}` === s)?.nom ?? 'App supprimée' : s === 'manuel' ? 'Capsule' : s === 'demo' ? 'Agenda' : s);

  if (!projet) {
    return (
      <div className="page stack">
        <PageHead kicker="Tes projets" titre="Constellations" />
        <div className="empty">
          <p className="strong" style={{ color: 'var(--ink)' }}>
            Aucun projet pour l’instant.
          </p>
          <p>Un projet relie tout ce qui le concerne : réunions, pages de notes, dépôts, fichiers, factures.</p>
          <div className="inline" style={{ justifyContent: 'center' }}>
            <button className="btn btn-primary" onClick={() => setModale('nouveau')}>
              Créer un projet
            </button>
            <button className="btn" onClick={() => setModale('rejoindre')}>
              Rejoindre un projet partagé
            </button>
            <button className="btn" onClick={() => setModale('importer')}>
              Importer depuis Notion ou Trello
            </button>
          </div>
        </div>
        {modale === 'importer' && <ImporterProjet onClose={() => setModale(null)} />}
        {modale === 'nouveau' && <NouveauProjet onClose={() => setModale(null)} />}
        {modale === 'rejoindre' && <RejoindreConstellation onClose={() => setModale(null)} />}
      </div>
    );
  }

  const partage = partages.find((p) => p.projet_id === projet.id);
  const gens = projetPersonnes.filter((x) => x.projet_id === projet.id).map((x) => personnes.find((p) => p.id === x.personne_id)).filter(Boolean);
  const objs = objectifs.filter((o) => o.projet_id === projet.id || objectifProjets.some((x) => x.projet_id === projet.id && x.objectif_id === o.id));
  const docs = documents.filter((x) => x.projet_id === projet.id);
  const evts = echeances.filter((x) => x.projet_id === projet.id);
  const now = new Date();

  // Astres : un par app et type d'élément relié, plus l'objectif.
  const groupes = new Map<string, { app: App | undefined; type: LienType; liens: Lien[] }>();
  for (const l of L) {
    const k = `${l.app_id ?? l.app_source}:${l.type}`;
    const g = groupes.get(k) ?? { app: appDe(l.app_id), type: l.type, liens: [] };
    g.liens.push(l);
    groupes.set(k, g);
  }
  const astres = [...groupes.values()].slice(0, 7);

  function ouvrirLien(l: Lien) {
    const gid = grilleDuLien(l.url);
    if (gid) return void ouvrirGrille(gid);
    const a = appDe(l.app_id);
    if (a && l.url) ouvrirApp(a.id, l.url);
    else if (a) ouvrirApp(a.id);
    else if (l.url) void openExternal(l.url);
  }
  function ouvrirType(t: LienType | 'commit' | 'reunion' | 'montant') {
    if (t === 'commit') {
      const l = L.find((x) => x.type === 'depot');
      if (l) return ouvrirLien(l);
      return voirFil('commit');
    }
    if (t === 'reunion') return voirFil('reunion');
    if (t === 'montant') return voirFil('document');
    const l = L.find((x) => x.type === t);
    if (l) ouvrirLien(l);
    else setModale('relier');
  }

  const fil = [
    ...activites.filter((a) => a.projet_id === projet.id).map((a) => ({ id: a.id, date: a.date, texte: a.texte, source: sourceNom(a.source), genre: a.type as string })),
    ...journal.filter((j) => j.projet_id === projet.id).map((j) => ({ id: j.id, date: j.date, texte: `${libelleJournal(j.type)} : ${j.texte}`, source: 'Journal', genre: 'journal' })),
    ...docs.map((x) => ({ id: x.id, date: x.date ?? x.created_at, texte: `${x.titre}${x.montant ? ` : ${fmtEuros(x.montant)}` : ''} (${x.statut})`, source: sourceNom(x.source), genre: 'document' })),
    ...evts.filter((e) => new Date(e.debut) <= now).map((e) => ({ id: e.id, date: e.debut, texte: e.titre, source: sourceNom(e.source), genre: e.type === 'reunion' || e.type === 'rdv' ? 'reunion' : 'echeance' })),
  ]
    .filter((x) => !filtreFil || x.genre === filtreFil)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 10);
  const aVenir = evts.filter((e) => new Date(e.debut) > now).sort((a, b) => a.debut.localeCompare(b.debut));

  async function changerEtape(i: number, confirme = false) {
    if (!projet) return;
    // Question de passage : facultative, posée en avançant, jamais bloquante.
    const question = projet.passages?.[String(i)];
    if (!confirme && i > projet.etape_courante && question) return setPassage(i);
    setPassage(null);
    if (i > projet.etape_courante) jouer('succes');
    await update('projets', projet.id, { etape_courante: i });
    await insert('activites', { date: new Date().toISOString(), type: 'etape', texte: `Étape « ${projet.etapes[i]} »`, source: 'manuel', projet_id: projet.id });
    await recharger();
  }

  async function retirerLien(l: Lien) {
    await remove('liens', l.id);
    await recharger();
    toast({ message: `« ${l.titre} » n’est plus relié. Rien n’est effacé dans ${l.app_source}.`, action: { label: 'Annuler', run: () => void restore('liens', l.id).then(recharger) } });
  }

  const elementsRelies = (pliable: boolean) => (
        <CartePliable
          id="liens"
          titre="Éléments reliés"
          compte={L.length}
          pliable={pliable}
          actions={
            <button className="icon-btn sm" aria-label="Relier un élément" onClick={() => setModale('relier')}>
              <Icon name="plus" size={16} />
            </button>
          }
        >
          {L.map((l) => (
            <div key={l.id} className="row">
              <span className="muted" style={{ display: 'flex' }}>
                <Icon name={ICONE_LIEN[l.type]} size={20} />
              </span>
              <button className="grow" style={{ border: 0, background: 'transparent', textAlign: 'left', padding: 0 }} onClick={() => ouvrirLien(l)}>
                <span className="ellipsis" style={{ display: 'block', fontWeight: 500 }}>
                  {l.titre}
                </span>
                <span className="tiny muted">
                  {l.app_source}
                  {l.statut === 'deconnecte' ? ' · déconnecté' : l.statut === 'archive' ? ' · archive' : ''}
                  {l.derniere_synchro ? ` · synchro ${fmtRelatif(l.derniere_synchro)}` : ''}
                </span>
              </button>
              <button className="icon-btn sm" aria-label={`Ne plus relier ${l.titre}`} title="Ne plus relier" onClick={() => void retirerLien(l)}>
                <Icon name="fermer" size={14} />
              </button>
            </div>
          ))}
          {L.length === 0 && <p className="muted">Rien de relié pour l’instant.</p>}
        </CartePliable>
  );

  const items = [...astres.map((a) => ({ kind: 'lien' as const, a })), ...(objs.length ? [{ kind: 'obj' as const, a: null }] : [])];

  return (
    <div className="page stack">
      {filtreProjets}
      <div className="page-head">
        <div style={{ flex: '1 1 420px', minWidth: 0 }}>
          <h1 className="display display-xl" style={{ marginBottom: 6 }}>
            {projet.nom}
          </h1>
          {partage && (
            <button className="btn-link" style={{ marginBottom: 6 }} onClick={() => setModale('partager')}>
              <BadgePartage partage={partage} />
            </button>
          )}
          <p className="muted">
            {[
              projet.description,
              projet.echeance ? `Pour le ${fmtJourLong(projet.echeance)}` : null,
              projet.statut !== 'actif' ? (projet.statut === 'termine' ? 'Terminé' : 'Archivé') : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        <div className="inline">
          <div ref={pickerRef} style={{ position: 'relative' }}>
            <button className="btn btn-lg" style={{ fontWeight: 600, fontSize: 15, background: 'var(--raised)' }} aria-haspopup="listbox" aria-expanded={picker} onClick={() => setPicker((p) => !p)}>
              Choisir le projet
              <Icon name="chevron" size={16} stroke={2} />
            </button>
            {picker && (
              <div className="picker" role="listbox" aria-label="Projets">
                {(filtres.length ? filtres : visibles).map((q) => {
                  const nb = liens.filter((l) => l.projet_id === q.id).length;
                  const sel = q.id === projet.id;
                  return (
                    <button
                      key={q.id}
                      role="option"
                      aria-selected={sel}
                      className="picker-item"
                      onClick={() => {
                        aller('constellation', { projetId: q.id });
                        setPicker(false);
                        setFiltreFil(null);
                      }}
                    >
                      <span className="dot" style={{ background: sel ? 'var(--vert)' : 'var(--line-strong)', width: 10, height: 10, flexBasis: 10 }} />
                      <span className="grow">
                        <span className="strong ellipsis" style={{ display: 'block' }}>
                          {q.nom}
                        </span>
                        <span className="tiny muted">
                          {espaces.find((e) => e.id === q.espace_id)?.nom ?? '—'} · {etapeLabel(q)} · {plural(nb, 'lien', 'liens')}
                        </span>
                      </span>
                    </button>
                  );
                })}
                <button
                  className="picker-item"
                  style={{ marginTop: 4, border: '1px dashed var(--line-strong)', color: 'var(--muted)', fontWeight: 600 }}
                  onClick={() => {
                    setPicker(false);
                    setModale('nouveau');
                  }}
                >
                  + Nouveau projet
                </button>
                <button
                  className="picker-item"
                  style={{ marginTop: 4, border: '1px dashed var(--line-strong)', color: 'var(--muted)', fontWeight: 600 }}
                  onClick={() => {
                    setPicker(false);
                    setModale('rejoindre');
                  }}
                >
                  Rejoindre un projet partagé
                </button>
                <button
                  className="picker-item"
                  style={{ marginTop: 4, border: '1px dashed var(--line-strong)', color: 'var(--muted)', fontWeight: 600 }}
                  onClick={() => {
                    setPicker(false);
                    setModale('importerNouveau');
                  }}
                >
                  Importer depuis Notion ou Trello
                </button>
              </div>
            )}
          </div>
          <button className="btn btn-lg" style={{ fontWeight: 600, fontSize: 15 }} onClick={() => setModale('partager')}>
            <Icon name="partager" size={16} stroke={2} />
            {partage ? 'Partagé' : 'Partager'}
          </button>
          <Menu label="Actions du projet">
            {(close) => (
              <>
                <MenuItem icon="reglages" onClick={() => { close(); setModale('modifier'); }}>
                  Modifier le projet
                </MenuItem>
                <MenuItem icon="lien" onClick={() => { close(); setModale('relier'); }}>
                  Relier un élément
                </MenuItem>
                <MenuItem icon="synchro" onClick={() => { close(); void synchroniserProjet(projet.id).then(recharger); }}>
                  Synchroniser
                </MenuItem>
                <div className="menu-sep" />
                <MenuItem icon="document" onClick={() => { close(); setModale('point'); }}>
                  Préparer le point d’étape
                </MenuItem>
                <MenuItem icon="check" onClick={() => { close(); setModale('bilan'); }}>
                  Faire le bilan de la semaine
                </MenuItem>
                {projet.statut === 'actif' && !enPause(projet) && (
                  <MenuItem icon="pause" onClick={() => { close(); setModale('pause'); }}>
                    Mettre en pause
                  </MenuItem>
                )}
                <div className="menu-sep" />
                <MenuItem icon="telecharger" onClick={() => { close(); setModale('importer'); }}>
                  Importer (Notion, Trello, CSV)
                </MenuItem>
                <MenuItem icon="tableur" onClick={() => { close(); exporter.taches(projet); }}>
                  Exporter les tâches (CSV)
                </MenuItem>
                <MenuItem icon="notes" onClick={() => { close(); exporter.notes(projet); }}>
                  Exporter les notes (Markdown)
                </MenuItem>
                <div className="menu-sep" />
                {projet.statut === 'actif' ? (
                  <MenuItem icon="check" onClick={() => { close(); void update('projets', projet.id, { statut: 'termine' }).then(recharger); }}>
                    Marquer terminé
                  </MenuItem>
                ) : (
                  <MenuItem icon="recharger" onClick={() => { close(); void update('projets', projet.id, { statut: 'actif' }).then(recharger); }}>
                    Réactiver
                  </MenuItem>
                )}
                <MenuItem icon="masquer" onClick={() => { close(); void update('projets', projet.id, { statut: 'archive' }).then(() => { aller('constellation', { projetId: null }); return recharger(); }); }}>
                  Archiver
                </MenuItem>
                <MenuItem
                  icon="poubelle"
                  danger
                  onClick={() => {
                    close();
                    const id = projet.id;
                    void remove('projets', id).then(async () => {
                      aller('constellation', { projetId: null });
                      await recharger();
                      toast({
                        message: `Projet « ${projet.nom} » supprimé.`,
                        duree: 10,
                        action: { label: 'Annuler', run: () => void restore('projets', id).then(recharger) },
                      });
                    });
                  }}
                >
                  Supprimer
                </MenuItem>
              </>
            )}
          </Menu>
        </div>
      </div>

      <BandeauPause projet={projet} />

      <div className="etat-projet">
        <label className="inline" style={{ gap: 10 }}>
          <span className="muted">État</span>
          <select className="select select-petit" value={projet.etape_courante} onChange={(e) => void changerEtape(Number(e.target.value))} aria-label="État du projet">
            {projet.etapes.map((e, i) => (
              <option key={i} value={i}>
                {e}
              </option>
            ))}
          </select>
        </label>
        <span className="etat-jauge">
          <Gauge pct={avancement(projet)} size="sm" label="Avancement du projet" />
        </span>
        <span className="small muted num">
          {projet.etape_courante + 1} sur {projet.etapes.length}
        </span>
      </div>

      <div className="onglets-projet" role="tablist" aria-label="Le projet">
        {ONGLETS.map((o) => {
          const n = o.id === 'taches' ? taches.filter((t) => t.projet_id === projet.id && !t.fait).length : o.id === 'notes' ? notes.filter((x) => x.projet_id === projet.id).length : o.id === 'journal' ? journal.filter((x) => x.projet_id === projet.id).length : o.id === 'fichiers' ? fichiers.filter((x) => x.projet_id === projet.id).length + L.length : 0;
          return (
            <button key={o.id} role="tab" aria-selected={onglet === o.id} className="onglet-projet" onClick={() => setOnglet(o.id)}>
              <Icon name={o.icone} size={16} />
              {o.label}
              {n > 0 && <span className="onglet-n num">{n}</span>}
            </button>
          );
        })}
      </div>

      {onglet === 'taches' && <CarteTaches projetId={projet.id} />}
      {onglet === 'frise' && <Frise projet={projet} />}
      {onglet === 'notes' && <NotesProjet projet={projet} />}
      {onglet === 'journal' && <JournalProjet projet={projet} />}
      {onglet === 'budget' && <BudgetProjet projet={projet} onModifier={() => setModale('modifier')} />}
      {onglet === 'fichiers' && (
        <div className="grid-auto">
          <section className="card card-col">
            <ListeFichiers projetId={projet.id} />
          </section>
          {elementsRelies(false)}
        </div>
      )}

      {onglet === 'ensemble' && <>
      <FicheProjet projet={projet} onModifier={() => setModale('modifier')} />
      {/* Sans app reliée, les compteurs seraient tous à zéro : on ne les montre pas. */}
      {c && (c.reunions > 0 || c.commits > 0 || c.sites > 0 || c.pages > 0 || c.montant > 0) && (
        <div className="compteurs">
          <button className="compteur" onClick={() => ouvrirType('reunion')}>
            <span className="muted" style={{ display: 'flex' }}>
              <Icon name="visio" />
            </span>
            <span>
              <b>{c.reunions}</b>
              <span className="small muted">{c.reunions > 1 ? 'réunions' : 'réunion'}</span>
            </span>
          </button>
          <button className="compteur" onClick={() => ouvrirType('commit')}>
            <span className="muted" style={{ display: 'flex' }}>
              <Icon name="code" />
            </span>
            <span>
              <b>{c.commits}</b>
              <span className="small muted">{c.commits > 1 ? 'commits' : 'commit'}</span>
            </span>
          </button>
          <button className="compteur" onClick={() => ouvrirType('site')}>
            <span className="muted" style={{ display: 'flex' }}>
              <Icon name="cloud" />
            </span>
            <span>
              <b>{c.sites}</b>
              <span className="small muted">{c.sites > 1 ? 'sites en ligne' : 'site en ligne'}</span>
            </span>
          </button>
          <button className="compteur" onClick={() => ouvrirType('page')}>
            <span className="muted" style={{ display: 'flex' }}>
              <Icon name="notes" />
            </span>
            <span>
              <b>{c.pages}</b>
              <span className="small muted">{c.pages > 1 ? 'pages de notes' : 'page de notes'}</span>
            </span>
          </button>
          <button className="compteur" onClick={() => ouvrirType('montant')}>
            <span className="muted" style={{ display: 'flex' }}>
              <Icon name="facture" />
            </span>
            <span>
              <b>{c.montant ? fmtEuros(c.montant) : '—'}</b>
              <span className="small muted">{c.montantLabel}</span>
            </span>
          </button>
        </div>
      )}

      <CarteTaches projetId={projet.id} />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 20, alignItems: 'start' }}>
        <section className="card" aria-labelledby="t-const">
          <div className="card-head">
            <h2 id="t-const" className="kicker">
              Constellation · ce qui est relié
            </h2>
            <button className="btn-link" onClick={() => setModale('relier')}>
              + Relier un élément
            </button>
          </div>
          <div className="orbit">
            <div className="orbit-ring" style={{ width: '84%', height: '84%', border: '1px dashed var(--line-strong)' }} />
            <div className="orbit-ring" style={{ width: '50%', height: '50%', border: '1px solid var(--line)' }} />
            <div className="orbit-core">{projet.nom.length > 28 ? `${projet.nom.slice(0, 26)}…` : projet.nom}</div>
            {items.map((it, i) => {
              const ang = -Math.PI / 2 + (i * 2 * Math.PI) / Math.max(items.length, 1);
              const style = { left: `${50 + 42 * Math.cos(ang)}%`, top: `${50 + 42 * Math.sin(ang)}%` };
              if (it.kind === 'obj') {
                const o = objs[0]!;
                return (
                  <button key="obj" className="astre objectif" style={style} aria-label={`Objectif lié : ${o.nom}`} title={o.nom} onClick={() => aller('objectifs')}>
                    <Icon name="objectifs" />
                  </button>
                );
              }
              const g = it.a!;
              const dec = g.liens.every((l) => l.statut !== 'actif');
              const label = `${g.app?.nom ?? g.liens[0].app_source}, ${plural(g.liens.length, 'élément', 'éléments')}${dec ? ', déconnecté' : ''}`;
              return (
                <button key={i} className={`astre${dec ? ' deconnecte' : ''}`} style={style} aria-label={label} title={label} onClick={() => ouvrirLien(g.liens[0])}>
                  <Icon name={ICONE_LIEN[g.type]} />
                  {g.liens.length > 1 && <span className="astre-n">{g.liens.length}</span>}
                </button>
              );
            })}
          </div>
          <p className="small muted" style={{ textAlign: 'center' }}>
            {items.length ? 'Chaque astre est un élément relié au projet. Clique pour l’ouvrir dans Capsule.' : 'Relie une page, un dépôt, un dossier ou un site pour faire naître la constellation.'}
          </p>
        </section>

        <div className="colonne-pliable">
        <section className="card card-col" aria-labelledby="t-fil" style={{ gap: 0 }}>
          <div className="card-head" style={filOuvert ? undefined : { marginBottom: 0 }}>
            <h2 id="t-fil" className="kicker">
              <button className="plier" aria-expanded={filOuvert} aria-controls="fil-corps" onClick={() => basculerFil(!filOuvert)}>
                <Icon name={filOuvert ? 'chevron' : 'chevronDroite'} size={16} />
                Fil d’activité
                <span className="muted num" style={{ fontWeight: 500 }}>{fil.length}</span>
              </button>
            </h2>
            {filOuvert && filtreFil && (
              <button className="btn-link" onClick={() => setFiltreFil(null)}>
                Tout afficher
              </button>
            )}
          </div>
          {filOuvert && (
          <div id="fil-corps" className="card-col" style={{ gap: 0 }}>
          {fil.map((f) => (
            <div key={f.id} className="row" style={{ alignItems: 'flex-start' }}>
              <span className={`dot${daysBetween(f.date, now) > -2 && new Date(f.date) <= now && daysBetween(f.date, now) <= 1 ? ' on' : ''}`} style={{ marginTop: 7 }} />
              <div className="grow">
                <p style={{ fontWeight: 500 }}>{f.texte}</p>
                <p className="tiny muted">
                  {f.source} · {fmtRelatif(f.date, now)}
                </p>
              </div>
            </div>
          ))}
          {fil.length === 0 && <p className="muted" style={{ padding: '8px 0 16px' }}>Pas encore d’activité.</p>}
          <div className="contrib" style={{ marginTop: 16 }}>
            {objs.length ? (
              objs.map((o) => {
                const v = valeurObjectif(o!, contexte);
                const devis = docs.filter((x) => x.type === 'devis' && x.statut === 'signe').reduce((s, x) => s + (x.montant ?? 0), 0);
                return (
                  <p key={o!.id}>
                    Contribue à l’objectif « {o!.nom} » : {formatValeur(o!, v)}
                    {o!.mode === 'auto' && o!.regle.source === 'factures_payees' && devis ? `, +${fmtEuros(devis)} à la livraison.` : '.'}
                  </p>
                );
              })
            ) : (
              <p>Ce projet ne contribue à aucun objectif. Relie-le depuis Objectifs.</p>
            )}
          </div>
          </div>
          )}
        </section>
        {elementsRelies(true)}
        <CartePliable
          id="avenir"
          titre="À venir"
          compte={aVenir.length}
          actions={
            <button className="icon-btn sm" aria-label="Ajouter une échéance au projet" onClick={() => setModale('echeance')}>
              <Icon name="plus" size={16} />
            </button>
          }
        >
          {aVenir.slice(0, 5).map((e) => (
            <div key={e.id} className="row">
              <span className="tag outline">{e.type}</span>
              <span className="grow ellipsis">{e.titre}</span>
              <span className="small muted">{fmtRelatif(e.debut, now)}</span>
            </div>
          ))}
          {aVenir.length === 0 && <p className="muted">Aucune échéance à venir.</p>}
        </CartePliable>

        <CartePliable
          id="docs"
          titre="Documents et personnes"
          compte={docs.length + gens.length}
          actions={
            <div className="inline" style={{ gap: 6 }}>
              <button className="icon-btn sm" aria-label="Ajouter un document" title="Document" onClick={() => setModale('document')}>
                <Icon name="facture" size={16} />
              </button>
              <button className="icon-btn sm" aria-label="Ajouter une personne" title="Personne" onClick={() => setModale('personne')}>
                <Icon name="personne" size={16} />
              </button>
            </div>
          }
        >
          {docs.map((x) => (
            <div key={x.id} className="row">
              <span className="muted" style={{ display: 'flex' }}>
                <Icon name="facture" size={20} />
              </span>
              <span className="grow ellipsis">{x.titre}</span>
              <span className={`tag${x.statut === 'paye' || x.statut === 'signe' ? ' soft' : x.statut === 'impaye' ? ' alerte' : ''}`}>{x.statut}</span>
              {x.montant != null && <span className="num small">{fmtEuros(x.montant)}</span>}
            </div>
          ))}
          {gens.map((g) => (
            <div key={g!.id} className="row">
              <span className="muted" style={{ display: 'flex' }}>
                <Icon name="personne" size={20} />
              </span>
              <span className="grow ellipsis">{g!.nom}</span>
              <span className="tag outline">{g!.role}</span>
            </div>
          ))}
          {docs.length + gens.length === 0 && <p className="muted">Ajoute un document ou une personne.</p>}
        </CartePliable>
        </div>
      </div>

      <div className="grid-auto">
        <JournalProjet projet={projet} limite={3} />
        <BudgetProjet projet={projet} onModifier={() => setModale('modifier')} />
      </div>
      </>}

      {passage !== null && (
        <Modal
          titre={`Passer à « ${projet.etapes[passage]} » ?`}
          kicker="Question de passage"
          onClose={() => setPassage(null)}
          actions={
            <>
              <button className="btn" onClick={() => setPassage(null)}>
                Pas encore
              </button>
              <button className="btn btn-primary" onClick={() => void changerEtape(passage, true)}>
                Oui, on passe
              </button>
            </>
          }
        >
          <p style={{ fontSize: 18, fontWeight: 600 }}>{projet.passages?.[String(passage)]}</p>
          <p className="small muted">Une question pour t’aider à ne pas avancer trop vite. Tu restes libre de passer.</p>
        </Modal>
      )}

      {modale === 'nouveau' && <NouveauProjet onClose={() => setModale(null)} />}
      {modale === 'modifier' && <ModifierProjet projet={projet} onClose={() => setModale(null)} />}
      {modale === 'relier' && <RelierElement projet={projet} onClose={() => setModale(null)} />}
      {modale === 'document' && <AjoutDocument projet={projet} onClose={() => setModale(null)} />}
      {modale === 'personne' && <AjoutPersonne projet={projet} onClose={() => setModale(null)} />}
      {modale === 'echeance' && <AjoutEcheance projetId={projet.id} onClose={() => setModale(null)} />}
      {modale === 'pause' && <PauseProjet projet={projet} onClose={() => setModale(null)} />}
      {modale === 'bilan' && <BilanLundi projet={projet} onClose={() => setModale(null)} />}
      {modale === 'point' && <PointEtape projet={projet} onClose={() => setModale(null)} />}
      {reprise && <RepriseProjet projet={projet} vue={reprise.vue} debut={reprise.debut} onClose={() => setReprise(null)} />}
      {modale === 'partager' && <PartagerConstellation projet={projet} onClose={() => setModale(null)} />}
      {modale === 'rejoindre' && <RejoindreConstellation onClose={() => setModale(null)} />}
      {modale === 'importer' && <ImporterProjet projet={projet} onClose={() => setModale(null)} />}
      {modale === 'importerNouveau' && <ImporterProjet onClose={() => setModale(null)} />}
    </div>
  );
}

