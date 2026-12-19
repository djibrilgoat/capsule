import { CarteProjets } from './projets/CarteProjets';
import { PlanDuJour } from './taches/PlanDuJour';
import { ProchainesActions } from './taches/ProchainesActions';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { importerIcs } from '../core/importIcs';
import { RappelsVisite } from '../ui/Visite';
import { Icon } from '../brand/icons';
import { estVisio } from '../core/catalogue';
import { aExemple, chargerExemple } from '../core/demo';
import type { Briefing, Echeance, Ref } from '../core/models';
import { progression } from '../core/objectifs';
import { avancement, etapeLabel } from '../core/projets';
import { insert, setReglage } from '../core/repo';
import { addDays, dayKey, fmtHeure, fmtJourCourt, fmtJourLong, fromInputs, sameDay, startOfDay, startOfWeek, toInputDate, upper } from '../lib/dates';
import { useNoyau } from '../state/noyau';
import { ouvrirSectionReglages, useUi } from '../state/ui';
import { Field, Gauge, Modal } from '../ui/kit';

/** Aujourd'hui (l'ancien Orbite) répond à « Où j'en suis aujourd'hui ? ». Il montre tous les projets, sans filtre. */
export function Orbite() {
  const { user, echeances, objectifs, projets, alertes, espaces, briefings, contexte, apps } = useNoyau();
  const { aller, ouvrirApp } = useUi();
  const allerReglages = (section: string) => {
    ouvrirSectionReglages(section);
    aller('reglages');
  };
  const filtre = useCallback((_x: unknown) => true, []);
  const [periode, setPeriode] = useState<'jour' | 'semaine'>('jour');
  const [ajout, setAjout] = useState(false);
  const now = new Date();
  const nomEspace = (id: string | null) => espaces.find((e) => e.id === id)?.nom ?? '';

  const agenda = useMemo(() => {
    const debut = startOfDay(now);
    const fin = periode === 'jour' ? addDays(debut, 1) : addDays(debut, 7);
    return echeances.filter((e) => new Date(e.debut) >= debut && new Date(e.debut) < fin && filtre(e));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [echeances, periode, filtre]);

  const objs = useMemo(() => {
    const f = objectifs.filter((o) => filtre(o));
    const epingles = f.filter((o) => o.epingle);
    return (epingles.length ? epingles : f).slice(0, 3);
  }, [objectifs, filtre]);

  const enCours = projets.filter((p) => p.statut === 'actif' && filtre(p));
  const alertesF = alertes;

  function rejoindre(e: Echeance) {
    const visio = apps.find((a) => a.categorie === 'visio' && e.url && a.url && new URL(e.url).hostname === new URL(a.url).hostname) ?? apps.find((a) => a.categorie === 'visio');
    if (visio) ouvrirApp(visio.id, e.url);
    else window.open(e.url!, '_blank', 'noopener');
  }

  return (
    <div className="page stack">
      <div>
        <p className="kicker">
          AUJOURD’HUI · {upper(fmtJourLong(now))}
        </p>
        <h1 className="display display-xl" style={{ marginTop: 6 }}>
          Bon retour, {user.prenom}.
        </h1>
      </div>

      <RappelsVisite />

      <BriefingCard briefings={briefings} />

      <ProchainesActions />
      <PlanDuJour />

      {projets.length === 0 && <Exemple />}

      <div className="grid-auto">
        <section className="card card-col" aria-labelledby="t-agenda" style={{ gap: 4 }}>
          <div className="card-head">
            <h2 id="t-agenda" className="kicker">
              {periode === 'jour' ? 'Agenda du jour' : 'Agenda des 7 jours'}
            </h2>
            <div className="inline" style={{ gap: 6 }}>
              <div className="segmented" role="group" aria-label="Période">
                <button aria-pressed={periode === 'jour'} onClick={() => setPeriode('jour')} style={periode === 'jour' ? { background: 'var(--ink)', color: 'var(--bg)' } : undefined}>
                  Jour
                </button>
                <button aria-pressed={periode === 'semaine'} onClick={() => setPeriode('semaine')} style={periode === 'semaine' ? { background: 'var(--ink)', color: 'var(--bg)' } : undefined}>
                  7 jours
                </button>
              </div>
              <BoutonImportIcs />
              <button className="icon-btn sm" aria-label="Ajouter une échéance" onClick={() => setAjout(true)}>
                <Icon name="plus" size={16} />
              </button>
            </div>
          </div>
          {agenda.map((e, i) => {
            const p = projets.find((x) => x.id === e.projet_id);
            const montreJour = periode === 'semaine' && (i === 0 || !sameDay(agenda[i - 1].debut, e.debut));
            return (
              <div key={e.id}>
                {montreJour && <p className="tiny muted strong" style={{ marginTop: 10 }}>{fmtJourCourt(e.debut)}</p>}
                <div className="row">
                  <span className="event-time">{e.journee ? 'Jour' : fmtHeure(e.debut)}</span>
                  <div className="grow">
                    <p className="ellipsis" style={{ fontWeight: 500 }}>
                      {e.titre}
                    </p>
                    <p className="tiny muted ellipsis">
                      {[nomEspace(e.espace_id ?? p?.espace_id ?? null), p?.nom].filter(Boolean).join(' · ') || 'Agenda'}
                    </p>
                  </div>
                  {estVisio(e.url) && periode === 'jour' && (
                    <button className="btn btn-primary btn-sm" onClick={() => rejoindre(e)}>
                      Rejoindre
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          {agenda.length === 0 && <p className="muted" style={{ marginTop: 8 }}>Rien de prévu {periode === 'jour' ? 'aujourd’hui' : 'cette semaine'}.</p>}
        </section>

        <CarteProjets />

        <section className="card card-col" aria-labelledby="t-obj" style={{ gap: 16 }}>
          <div className="card-head" style={{ marginBottom: 0 }}>
            <h2 id="t-obj" className="kicker">
              Objectifs
            </h2>
            <button className="btn-link" onClick={() => aller('objectifs')}>
              Tout voir
            </button>
          </div>
          {objs.map((o) => {
            const pr = progression(o, contexte, now);
            return (
              <div key={o.id} className="stack-sm" style={{ gap: 8 }}>
                <div className="inline" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
                  <span className="ellipsis" style={{ fontWeight: 500 }}>
                    {o.nom}
                  </span>
                  <span className="num muted" style={{ fontWeight: 500, whiteSpace: 'nowrap' }}>
                    {pr.valeurLabel}
                  </span>
                </div>
                <Gauge pct={pr.pct} label={o.nom} />
              </div>
            );
          })}
          {objs.length === 0 && (
            <div className="stack-sm">
              <p className="muted">Aucun objectif dans cet Espace.</p>
              <button className="btn btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => aller('objectifs')}>
                Créer un objectif
              </button>
            </div>
          )}
        </section>

        <section className="card card-col" aria-labelledby="t-alertes">
          <h2 id="t-alertes" className="kicker">
            À surveiller
          </h2>
          {alertesF.length === 0 && <p className="muted">Rien à signaler. Tout est dans les temps.</p>}
          {alertesF.slice(0, 1).map((a) => (
            <div key={a.id} className="stack-sm">
              <p style={{ fontSize: 18, fontWeight: 600, lineHeight: 1.35 }}>{a.titre}</p>
              <p className="muted">{a.detail}</p>
              {a.projetId && (
                <button className="btn" style={{ alignSelf: 'flex-start' }} onClick={() => aller('constellation', { projetId: a.projetId })}>
                  Voir le projet
                </button>
              )}
              {a.type === 'budget' && (
                <button className="btn" style={{ alignSelf: 'flex-start' }} onClick={() => aller('budget')}>
                  Voir le budget
                </button>
              )}
              {a.type === 'sauvegarde' && (
                <button className="btn" style={{ alignSelf: 'flex-start' }} onClick={() => allerReglages('donnees')}>
                  Régler la sauvegarde
                </button>
              )}
            </div>
          ))}
          {alertesF.slice(1, 4).map((a) => (
            <div key={a.id} className="row" style={{ alignItems: 'flex-start' }}>
              <span className="dot" style={{ marginTop: 7, background: a.gravite >= 2 ? 'var(--alerte)' : 'var(--muted)' }} />
              <div className="grow">
                <p className="small" style={{ fontWeight: 500 }}>
                  {a.titre}
                </p>
                <p className="tiny muted">{a.detail}</p>
              </div>
              {a.projetId && (
                <button className="btn-link" onClick={() => aller('constellation', { projetId: a.projetId })}>
                  Voir
                </button>
              )}
              {a.type === 'budget' && (
                <button className="btn-link" onClick={() => aller('budget')}>
                  Voir
                </button>
              )}
              {a.type === 'sauvegarde' && (
                <button className="btn-link" onClick={() => allerReglages('donnees')}>
                  Régler
                </button>
              )}
            </div>
          ))}
        </section>
      </div>

      <section className="card" aria-labelledby="t-projets">
        <div className="card-head">
          <h2 id="t-projets" className="kicker">
            Projets en cours
          </h2>
          <button className="btn-link" onClick={() => aller('constellation', { projetId: null })}>
            + Nouveau projet
          </button>
        </div>
        {enCours.map((p) => (
          <button key={p.id} className="projet-row" onClick={() => aller('constellation', { projetId: p.id })}>
            <span className="projet-nom" style={{ flex: '1 1 240px', fontWeight: 500 }}>
              {p.nom}
            </span>
            <span className="small muted" style={{ flex: '0 0 110px' }}>
              {nomEspace(p.espace_id)}
            </span>
            <span className="small muted" style={{ flex: '0 0 140px' }}>
              {p.echeance ? `${etapeLabel(p)} · ${fmtJourCourt(p.echeance).replace(/^\w+ /, '')}` : etapeLabel(p)}
            </span>
            <span style={{ flex: '1 1 160px' }}>
              <Gauge pct={avancement(p)} size="sm" label={`Avancement de ${p.nom}`} />
            </span>
          </button>
        ))}
        {enCours.length === 0 && <p className="muted">Aucun projet en cours.</p>}
      </section>
      {ajout && <AjoutEcheance onClose={() => setAjout(false)} />}
    </div>
  );
}

function BriefingCard({ briefings }: { briefings: Briefing[] }) {
  const { ouvrirMenu } = useUi();
  const [type, setType] = useState<'jour' | 'semaine'>('jour');
  const now = new Date();
  const cle = type === 'jour' ? dayKey(now) : dayKey(startOfWeek(now));
  const b = briefings.find((x) => x.type === type && x.date === cle);
  return (
    <section className="card brief" aria-label="Contrôle, l’assistant : briefing" data-visite="briefing">
      <div className="inline" style={{ gap: 12 }}>
        <span className="ctrl-badge">
          <Icon name="controle" size={20} stroke={1.9} />
        </span>
        <h2 className="kicker">Contrôle · l’assistant · {type === 'jour' ? 'briefing du jour' : 'briefing de la semaine'}</h2>
        <div className="segmented" role="group" aria-label="Type de briefing">
          <button aria-pressed={type === 'jour'} onClick={() => setType('jour')}>
            Jour
          </button>
          <button aria-pressed={type === 'semaine'} onClick={() => setType('semaine')}>
            Semaine
          </button>
        </div>
        <span className="spacer" />
        <span className="tiny muted" style={{ fontWeight: 500 }}>
          IA locale · rien ne quitte ton ordinateur
        </span>
      </div>
      {b ? (
        <>
          <p className="brief-resume">{b.resume}</p>
          <ol>
            {b.points.map((p, i) => (
              <li key={i}>
                {p.texte}
                <RefsChips refs={p.refs} />
              </li>
            ))}
          </ol>
        </>
      ) : (
        <p className="muted">Contrôle prépare ton briefing…</p>
      )}
      <div className="inline">
        <button className="btn btn-soft" onClick={() => ouvrirMenu('Sur quoi devrais-je me concentrer ?')}>
          Sur quoi me concentrer ?
        </button>
        <button className="btn" onClick={() => ouvrirMenu('')}>
          <Icon name="controle" size={16} />
          Poser une question
        </button>
      </div>
    </section>
  );
}

/** Chaque point cite ses sources ; un clic ouvre l'élément dans Capsule. */
export function RefsChips({ refs }: { refs: Ref[] }) {
  const { aller } = useUi();
  const { echeances } = useNoyau();
  const vus = new Set<string>();
  return (
    <>
      {refs
        .filter((r) => (vus.has(r.id) ? false : (vus.add(r.id), true)))
        .slice(0, 3)
        .map((r) => {
          const projetId = r.type === 'projet' ? r.id : r.type === 'echeance' ? echeances.find((e) => e.id === r.id)?.projet_id ?? null : null;
          const go = () => {
            if (r.type === 'objectif') aller('objectifs');
            else if (projetId) aller('constellation', { projetId });
          };
          const cliquable = r.type === 'objectif' || !!projetId;
          return (
            <button key={r.id} className="ref-chip" onClick={go} disabled={!cliquable} title={`Source : ${r.label}`} style={{ opacity: 1 }}>
              {r.source}
            </button>
          );
        })}
    </>
  );
}

function Exemple() {
  const { recharger } = useNoyau();
  const [deja, setDeja] = useState(true);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    void aExemple().then(setDeja);
  }, []);
  if (deja) return null;
  return (
    <div className="empty">
      <p className="strong" style={{ color: 'var(--ink)' }}>
        Ta capsule est vide pour l’instant.
      </p>
      <p>Crée ton premier projet, connecte ton agenda, ou charge un exemple pour voir Capsule en action. Tu pourras le retirer d’un clic dans Réglages.</p>
      <button
        className="btn"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          await chargerExemple();
          await recharger();
        }}
      >
        {busy ? 'Chargement…' : 'Charger l’exemple'}
      </button>
    </div>
  );
}

/**
 * Importer un fichier .ics (emploi du temps de l'ENT) : les échéances sont créées une fois.
 * Le champ de fichier caché est cliqué par ce bouton, et par la visite guidée (data-visite="import").
 */
export function BoutonImportIcs({ libelle = false }: { libelle?: boolean }) {
  const { echeances, projets, recharger } = useNoyau();
  const { toast } = useUi();
  const ref = useRef<HTMLInputElement>(null);
  async function lire(f: File) {
    try {
      const r = await importerIcs(await f.text(), echeances, projets);
      await recharger();
      await setReglage('rappel_import', false);
      toast({
        message: r.ajoutees
          ? `${r.ajoutees} échéance${r.ajoutees > 1 ? 's' : ''} ajoutée${r.ajoutees > 1 ? 's' : ''} depuis ${f.name}${r.dejaLa ? `, ${r.dejaLa} déjà là` : ''}.`
          : `Rien de nouveau dans ${f.name} : tout était déjà importé.`,
        son: r.ajoutees ? 'succes' : undefined,
      });
    } catch (e) {
      toast({ message: e instanceof Error ? e.message : 'Import impossible.' });
    }
  }
  return (
    <>
      <input
        ref={ref}
        id="import-ics"
        type="file"
        accept=".ics,text/calendar"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) void lire(f);
        }}
      />
      {libelle ? (
        <button className="btn btn-sm" data-visite="import" onClick={() => ref.current?.click()}>
          <Icon name="agenda" size={16} />
          Importer un fichier .ics
        </button>
      ) : (
        <button className="icon-btn sm" data-visite="import" aria-label="Importer un fichier .ics" title="Importer un fichier .ics (emploi du temps)" onClick={() => ref.current?.click()}>
          <Icon name="telecharger" size={16} />
        </button>
      )}
    </>
  );
}

export function AjoutEcheance({ onClose, projetId }: { onClose: () => void; projetId?: string }) {
  const { projets, espaces, recharger } = useNoyau();
  const { espace } = useUi();
  const [titre, setTitre] = useState('');
  const [date, setDate] = useState(toInputDate(new Date()));
  const [heure, setHeure] = useState('09:00');
  const [journee, setJournee] = useState(false);
  const [type, setType] = useState<Echeance['type']>('rendu');
  const [projet, setProjet] = useState(projetId ?? '');
  const [esp, setEsp] = useState(espace === 'tout' ? '' : espace);
  const [url, setUrl] = useState('');
  async function ok() {
    if (!titre.trim() || !date) return;
    const p = projets.find((x) => x.id === projet);
    await insert('echeances', {
      titre: titre.trim(),
      debut: fromInputs(date, journee ? '00:00' : heure),
      journee: journee ? 1 : 0,
      type,
      source: 'manuel',
      url: url.trim() || null,
      projet_id: projet || null,
      espace_id: esp || p?.espace_id || null,
    });
    await recharger();
    onClose();
  }
  return (
    <Modal
      titre="Nouvelle échéance"
      kicker="Agenda"
      onClose={onClose}
      actions={
        <>
          <button className="btn" onClick={onClose}>
            Annuler
          </button>
          <button className="btn btn-primary" onClick={ok} disabled={!titre.trim()}>
            Ajouter
          </button>
        </>
      }
    >
      <Field label="Titre">
        <input className="input" value={titre} onChange={(e) => setTitre(e.target.value)} placeholder="Ex. : Rendu du dossier marketing" />
      </Field>
      <div className="form-grid">
        <Field label="Date">
          <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Heure">
          <input className="input" type="time" value={heure} disabled={journee} onChange={(e) => setHeure(e.target.value)} />
        </Field>
        <Field label="Type">
          <select className="select" value={type} onChange={(e) => setType(e.target.value as Echeance['type'])}>
            {[
              ['rendu', 'Rendu'],
              ['partiel', 'Partiel'],
              ['livraison', 'Livraison'],
              ['reunion', 'Réunion'],
              ['rdv', 'Rendez-vous'],
              ['cours', 'Cours'],
              ['travail', 'Service / travail'],
              ['revision', 'Révisions'],
              ['autre', 'Autre'],
            ].map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <label className="check">
        <input type="checkbox" checked={journee} onChange={(e) => setJournee(e.target.checked)} />
        Toute la journée
      </label>
      <div className="form-grid">
        <Field label="Projet">
          <select className="select" value={projet} onChange={(e) => setProjet(e.target.value)}>
            <option value="">Aucun</option>
            {projets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nom}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Espace">
          <select className="select" value={esp} onChange={(e) => setEsp(e.target.value)}>
            <option value="">Celui du projet</option>
            {espaces.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nom}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Lien de visio (facultatif)">
        <input className="input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://meet.google.com/…" />
      </Field>
    </Modal>
  );
}

