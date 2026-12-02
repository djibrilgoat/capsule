import { CarteTaches } from './taches/Taches';
import { jouer } from '../lib/sons';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../brand/icons';
import { synchroniserProjet } from '../core/connecteurs';
import type { App, Lien, LienType, Projet } from '../core/models';
import { formatValeur, valeurObjectif } from '../core/objectifs';
import { avancement, compteurs, etapeLabel } from '../core/projets';
import { insert, remove, restore, update } from '../core/repo';
import { daysBetween, fmtJourLong, fmtRelatif, upper } from '../lib/dates';
import { fmtEuros, plural } from '../lib/format';
import { openExternal } from '../platform';
import { useNoyau } from '../state/noyau';
import { useFiltreEspace, useUi } from '../state/ui';
import { Gauge, Menu, MenuItem, PageHead } from '../ui/kit';
import { AjoutEcheance } from './Orbite';
import { AjoutDocument, AjoutPersonne, ModifierProjet, NouveauProjet, RelierElement } from './projets/modales';
import { BadgePartage, PartagerConstellation, RejoindreConstellation } from './projets/partage';
import { grilleDuLien } from '../core/grille';
import { useOuvrirGrille } from './grille/ouvrir';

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

/** La Constellation répond à « Qu'est-ce qui est relié à ce projet ? ». */
export function Constellation() {
  const d = useNoyau();
  const { projets, espaces, liens, activites, echeances, documents, apps, personnes, projetPersonnes, objectifs, objectifProjets, partages, contexte, recharger } = d;
  const { projetId, aller, ouvrirApp, toast } = useUi();
  const filtre = useFiltreEspace();
  const [picker, setPicker] = useState(false);
  const [modale, setModale] = useState<null | 'nouveau' | 'modifier' | 'relier' | 'document' | 'personne' | 'echeance' | 'partager' | 'rejoindre'>(null);
  const [filtreFil, setFiltreFil] = useState<string | null>(null);
  const pickerRef = useRef<HTMLDivElement>(null);
  const ouvrirGrille = useOuvrirGrille();

  const visibles = projets.filter((p) => p.statut !== 'archive');
  const projet: Projet | undefined =
    projets.find((p) => p.id === projetId) ?? visibles.find((p) => p.statut === 'actif' && filtre(p)) ?? visibles[0];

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

  useEffect(() => {
    if (projetId === null && projets.length === 0) setModale('nouveau');
  }, [projetId, projets.length]);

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
        <PageHead kicker="Projets" titre="Constellation" />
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
          </div>
        </div>
        {modale === 'nouveau' && <NouveauProjet onClose={() => setModale(null)} />}
        {modale === 'rejoindre' && <RejoindreConstellation onClose={() => setModale(null)} />}
      </div>
    );
  }

  const espace = espaces.find((e) => e.id === projet.espace_id);
  const partage = partages.find((p) => p.projet_id === projet.id);
  const gens = projetPersonnes.filter((x) => x.projet_id === projet.id).map((x) => personnes.find((p) => p.id === x.personne_id)).filter(Boolean);
  const objs = objectifProjets.filter((x) => x.projet_id === projet.id).map((x) => objectifs.find((o) => o.id === x.objectif_id)).filter(Boolean);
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
      return setFiltreFil('commit');
    }
    if (t === 'reunion') return setFiltreFil('reunion');
    if (t === 'montant') return setFiltreFil('document');
    const l = L.find((x) => x.type === t);
    if (l) ouvrirLien(l);
    else setModale('relier');
  }

  const fil = [
    ...activites.filter((a) => a.projet_id === projet.id).map((a) => ({ id: a.id, date: a.date, texte: a.texte, source: sourceNom(a.source), genre: a.type as string })),
    ...docs.map((x) => ({ id: x.id, date: x.date ?? x.created_at, texte: `${x.titre}${x.montant ? ` : ${fmtEuros(x.montant)}` : ''} (${x.statut})`, source: sourceNom(x.source), genre: 'document' })),
    ...evts.filter((e) => new Date(e.debut) <= now).map((e) => ({ id: e.id, date: e.debut, texte: e.titre, source: sourceNom(e.source), genre: e.type === 'reunion' || e.type === 'rdv' ? 'reunion' : 'echeance' })),
  ]
    .filter((x) => !filtreFil || x.genre === filtreFil)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 10);
  const aVenir = evts.filter((e) => new Date(e.debut) > now).sort((a, b) => a.debut.localeCompare(b.debut));

  async function changerEtape(i: number) {
    if (!projet) return;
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

  const items = [...astres.map((a) => ({ kind: 'lien' as const, a })), ...(objs.length ? [{ kind: 'obj' as const, a: null }] : [])];

  return (
    <div className="page stack">
      <div className="page-head">
        <div style={{ flex: '1 1 420px', minWidth: 0 }}>
          <p className="kicker">
            {upper(espace?.nom ?? 'Sans espace')} · {projet.type === 'client' ? 'Projet client' : projet.type === 'cours' ? 'Projet de cours' : 'Projet perso'}
            {projet.statut !== 'actif' && ` · ${projet.statut === 'termine' ? 'terminé' : 'archivé'}`}
          </p>
          <h1 className="display" style={{ fontSize: 52, marginTop: 6, marginBottom: 4 }}>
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
              gens.length ? gens.map((g) => `${g!.nom} (${g!.role})`).join(', ') : null,
              projet.echeance ? `échéance le ${fmtJourLong(projet.echeance)}` : null,
            ]
              .filter(Boolean)
              .join(' · ') || 'Ajoute une description, des personnes et une échéance.'}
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
                {visibles.map((q) => {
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

      <ol className="etapes" aria-label="Étapes du projet">
        {projet.etapes.map((e, i) => {
          const cls = i < projet.etape_courante ? 'faite' : i === projet.etape_courante ? 'courante' : '';
          return (
            <li key={i}>
              <button className={`etape ${cls}`} aria-current={i === projet.etape_courante ? 'step' : undefined} onClick={() => void changerEtape(i)} title="Passer à cette étape">
                {e}
                {i < projet.etape_courante && <Icon name="check" size={14} stroke={2.2} />}
              </button>
            </li>
          );
        })}
        <li style={{ marginLeft: 'auto', alignSelf: 'center', minWidth: 200, display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="small muted num">{avancement(projet)} %</span>
          <span style={{ flex: 1 }}>
            <Gauge pct={avancement(projet)} size="sm" label="Avancement du projet" />
          </span>
        </li>
      </ol>

      {c && (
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

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 20 }}>
        <section className="card" aria-labelledby="t-const">
          <div className="card-head">
            <h2 id="t-const" className="kicker">
              Constellation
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

        <section className="card card-col" aria-labelledby="t-fil" style={{ gap: 0 }}>
          <div className="card-head">
            <h2 id="t-fil" className="kicker">
              Fil d’activité
            </h2>
            {filtreFil && (
              <button className="btn-link" onClick={() => setFiltreFil(null)}>
                Tout afficher
              </button>
            )}
          </div>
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
        </section>
      </div>

      <div className="grid-auto">
        <section className="card card-col" aria-labelledby="t-liens" style={{ gap: 0 }}>
          <div className="card-head">
            <h2 id="t-liens" className="kicker">
              Éléments reliés
            </h2>
            <button className="icon-btn sm" aria-label="Relier un élément" onClick={() => setModale('relier')}>
              <Icon name="plus" size={16} />
            </button>
          </div>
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
        </section>

        <section className="card card-col" aria-labelledby="t-ech" style={{ gap: 0 }}>
          <div className="card-head">
            <h2 id="t-ech" className="kicker">
              À venir
            </h2>
            <button className="icon-btn sm" aria-label="Ajouter une échéance au projet" onClick={() => setModale('echeance')}>
              <Icon name="plus" size={16} />
            </button>
          </div>
          {aVenir.slice(0, 5).map((e) => (
            <div key={e.id} className="row">
              <span className="tag outline">{e.type}</span>
              <span className="grow ellipsis">{e.titre}</span>
              <span className="small muted">{fmtRelatif(e.debut, now)}</span>
            </div>
          ))}
          {aVenir.length === 0 && <p className="muted">Aucune échéance à venir.</p>}
        </section>

        <section className="card card-col" aria-labelledby="t-docs" style={{ gap: 0 }}>
          <div className="card-head">
            <h2 id="t-docs" className="kicker">
              Documents et personnes
            </h2>
            <div className="inline" style={{ gap: 6 }}>
              <button className="icon-btn sm" aria-label="Ajouter un document" title="Document" onClick={() => setModale('document')}>
                <Icon name="facture" size={16} />
              </button>
              <button className="icon-btn sm" aria-label="Ajouter une personne" title="Personne" onClick={() => setModale('personne')}>
                <Icon name="personne" size={16} />
              </button>
            </div>
          </div>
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
          {docs.length + gens.length === 0 && <p className="muted">Ajoute un devis, une facture ou une personne.</p>}
        </section>
      </div>

      {modale === 'nouveau' && <NouveauProjet onClose={() => setModale(null)} />}
      {modale === 'modifier' && <ModifierProjet projet={projet} onClose={() => setModale(null)} />}
      {modale === 'relier' && <RelierElement projet={projet} onClose={() => setModale(null)} />}
      {modale === 'document' && <AjoutDocument projet={projet} onClose={() => setModale(null)} />}
      {modale === 'personne' && <AjoutPersonne projet={projet} onClose={() => setModale(null)} />}
      {modale === 'echeance' && <AjoutEcheance projetId={projet.id} onClose={() => setModale(null)} />}
      {modale === 'partager' && <PartagerConstellation projet={projet} onClose={() => setModale(null)} />}
      {modale === 'rejoindre' && <RejoindreConstellation onClose={() => setModale(null)} />}
    </div>
  );
}

