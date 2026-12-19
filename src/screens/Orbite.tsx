import { CarteProjets } from './projets/CarteProjets';
import { PlanDuJour } from './taches/PlanDuJour';
import { ProchainesActions } from './taches/ProchainesActions';
import { CarteBilans } from './projets/rituel';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { importerIcs } from '../core/importIcs';
import { RappelsVisite } from '../ui/Visite';
import { Icon } from '../brand/icons';
import { estVisio } from '../core/catalogue';
import { aExemple, chargerExemple } from '../core/demo';
import type { Briefing, Echeance, Ref } from '../core/models';
import { insert, setReglage } from '../core/repo';
import { addDays, dayKey, fmtHeure, fmtJourCourt, fmtJourLong, fromInputs, sameDay, startOfDay, startOfWeek, toInputDate } from '../lib/dates';
import { useNoyau } from '../state/noyau';
import { ouvrirSectionReglages, useUi } from '../state/ui';
import { Field, Modal } from '../ui/kit';

/** Aujourd'hui (l'ancien Orbite) répond à « Où j'en suis aujourd'hui ? ». Il montre tous les projets, sans filtre. */
export function Orbite() {
  const { user, echeances, projets, alertes, briefings, apps } = useNoyau();
  const { aller, ouvrirApp } = useUi();
  const allerReglages = (section: string) => {
    ouvrirSectionReglages(section);
    aller('reglages');
  };
  const filtre = useCallback((_x: unknown) => true, []);
  const [periode, setPeriode] = useState<'jour' | 'semaine'>('jour');
  const [ajout, setAjout] = useState(false);
  const now = new Date();

  const agenda = useMemo(() => {
    const debut = startOfDay(now);
    const fin = periode === 'jour' ? addDays(debut, 1) : addDays(debut, 7);
    return echeances.filter((e) => new Date(e.debut) >= debut && new Date(e.debut) < fin && filtre(e));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [echeances, periode, filtre]);


  function rejoindre(e: Echeance) {
    const visio = apps.find((a) => a.categorie === 'visio' && e.url && a.url && new URL(e.url).hostname === new URL(a.url).hostname) ?? apps.find((a) => a.categorie === 'visio');
    if (visio) ouvrirApp(visio.id, e.url);
    else window.open(e.url!, '_blank', 'noopener');
  }

  return (
    <div className="page stack page-aeree">
      <header>
        <p className="muted">{capitaliser(fmtJourLong(now))}</p>
        <h1 className="display display-xl" style={{ marginTop: 4 }}>
          Bonjour, {user.prenom}.
        </h1>
      </header>

      <RappelsVisite />

      <CarteBilans />
      <ProchainesActions />
      <PlanDuJour />

      {projets.length === 0 && <Exemple />}

      <div className="grid-2">
        <section className="card card-col" aria-labelledby="t-agenda" style={{ gap: 4 }}>
          <div className="card-head">
            <h2 id="t-agenda" className="titre-carte">
              Agenda
            </h2>
            <div className="inline" style={{ gap: 6 }}>
              <div className="segmented" role="group" aria-label="Période">
                <button aria-pressed={periode === 'jour'} onClick={() => setPeriode('jour')}>
                  Jour
                </button>
                <button aria-pressed={periode === 'semaine'} onClick={() => setPeriode('semaine')}>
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
                    {p && <p className="tiny muted ellipsis">{p.nom}</p>}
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
          {agenda.length === 0 && <p className="muted" style={{ marginTop: 8 }}>Rien de prévu.</p>}
        </section>

        <CarteProjets />
      </div>

      {alertes.length > 0 && (
        <section className="card card-col" aria-labelledby="t-alertes">
          <h2 id="t-alertes" className="titre-carte">
            À surveiller
          </h2>
          {alertes.slice(0, 3).map((a) => (
            <div key={a.id} className="row" style={{ alignItems: 'flex-start' }}>
              <span className="dot" style={{ marginTop: 8, background: a.gravite >= 2 ? 'var(--alerte)' : 'var(--muted)' }} />
              <div className="grow">
                <p style={{ fontWeight: 500 }}>{a.titre}</p>
                <p className="small muted">{a.detail}</p>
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
      )}

      <BriefingCard briefings={briefings} />

      {ajout && <AjoutEcheance onClose={() => setAjout(false)} />}
    </div>
  );
}

const capitaliser = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

function BriefingCard({ briefings }: { briefings: Briefing[] }) {
  const { ouvrirMenu } = useUi();
  const [type, setType] = useState<'jour' | 'semaine'>('jour');
  const now = new Date();
  const cle = type === 'jour' ? dayKey(now) : dayKey(startOfWeek(now));
  const b = briefings.find((x) => x.type === type && x.date === cle);
  return (
    <section className="card brief" aria-label="Briefing" data-visite="briefing">
      <div className="card-head">
        <h2 className="titre-carte inline" style={{ gap: 10 }}>
          <span className="ctrl-badge">
            <Icon name="controle" size={18} stroke={1.9} />
          </span>
          Briefing
        </h2>
        <div className="segmented" role="group" aria-label="Type de briefing">
          <button aria-pressed={type === 'jour'} onClick={() => setType('jour')}>
            Jour
          </button>
          <button aria-pressed={type === 'semaine'} onClick={() => setType('semaine')}>
            Semaine
          </button>
        </div>
      </div>
      {b ? (
        <>
          <p className="brief-resume">{b.resume}</p>
          <ol>
            {b.points.slice(0, 3).map((p, i) => (
              <li key={i}>
                {p.texte}
                <RefsChips refs={p.refs} />
              </li>
            ))}
          </ol>
        </>
      ) : (
        <p className="muted">Ton briefing arrive.</p>
      )}
      <button className="btn-link" style={{ alignSelf: 'flex-start' }} onClick={() => ouvrirMenu('Sur quoi devrais-je me concentrer ?')}>
        Sur quoi me concentrer ?
      </button>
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
      <p>Crée ton premier projet, ou charge un exemple pour voir Capsule en action.</p>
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

