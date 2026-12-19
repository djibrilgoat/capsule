import { jouer } from '../lib/sons';
import { useState } from 'react';
import { Icon } from '../brand/icons';
import type { Jalon, Objectif, ObjectifMode, RegleSource } from '../core/models';
import { MODES, REGLES, progression } from '../core/objectifs';
import { insert, remove, restore, update } from '../core/repo';
import { fmtDateLongue, fromInputs, toInputDate, upper } from '../lib/dates';
import { uuid, nowIso } from '../lib/uuid';
import { useNoyau } from '../state/noyau';
import { useUi } from '../state/ui';
import { Field, Gauge, Menu, MenuItem, Modal, PageHead } from '../ui/kit';

const MODE_LABEL: Record<ObjectifMode, string> = { auto: 'Auto', manuel: 'Manuel', etapes: 'Étapes', minuteur: 'Minuteur' };

export function Objectifs() {
  const { objectifs, espaces, contexte, objectifProjets, projets, recharger } = useNoyau();
  const { aller, toast, demarrerMinuteur, minuteur } = useUi();
  const [edition, setEdition] = useState<Objectif | 'nouveau' | null>(null);
  const liste = objectifs;
  const nbEpingles = objectifs.filter((o) => o.epingle).length;

  async function epingler(o: Objectif) {
    if (!o.epingle && nbEpingles >= 3) {
      toast({ message: 'Trois objectifs épinglés maximum. Retire-en un d’abord.' });
      return;
    }
    await update('objectifs', o.id, { epingle: o.epingle ? 0 : 1 });
    await recharger();
  }

  async function supprimer(o: Objectif) {
    await remove('objectifs', o.id);
    await recharger();
    toast({ message: `Objectif « ${o.nom} » supprimé.`, duree: 10, action: { label: 'Annuler', run: () => void restore('objectifs', o.id).then(recharger) } });
  }

  return (
    <div className="page stack">
      <PageHead kicker="Ce que tu vises" titre="Objectifs">
        <button className="btn btn-primary" onClick={() => setEdition('nouveau')}>
          <Icon name="plus" size={16} />
          Nouvel objectif
        </button>
      </PageHead>
      <div className="grid-fill">
        {liste.map((o) => {
          const pr = progression(o, contexte);
          const lies = objectifProjets.filter((x) => x.objectif_id === o.id).map((x) => projets.find((p) => p.id === x.projet_id)?.nom).filter(Boolean);
          const esp = espaces.find((e) => e.id === o.espace_id)?.nom ?? 'Sans espace';
          const duProjet = o.projet_id ? projets.find((p) => p.id === o.projet_id) : null;
          return (
            <section key={o.id} className="card card-col" aria-label={o.nom}>
              <div className="inline" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
                <p className="kicker ellipsis">
                  {upper(esp)} · {upper(MODE_LABEL[o.mode])}
                  {o.mode === 'auto' && o.regle.source ? ` · ${upper(REGLES.find((r) => r.id === o.regle.source)?.label ?? '')}` : ''}
                </p>
                <div className="inline" style={{ gap: 6, flexWrap: 'nowrap' }}>
                  <button
                    className="icon-btn sm"
                    aria-pressed={!!o.epingle}
                    aria-label={o.epingle ? 'Retirer d’Aujourd’hui' : 'Épingler dans Aujourd’hui'}
                    title={o.epingle ? 'Épinglé dans Aujourd’hui' : 'Épingler dans Aujourd’hui'}
                    style={o.epingle ? { background: 'var(--soft)', color: 'var(--vt)', borderColor: 'var(--soft)' } : undefined}
                    onClick={() => void epingler(o)}
                  >
                    <Icon name="epingle" size={16} />
                  </button>
                  <Menu label={`Gérer ${o.nom}`}>
                    {(close) => (
                      <>
                        <MenuItem icon="reglages" onClick={() => { close(); setEdition(o); }}>
                          Modifier
                        </MenuItem>
                        <MenuItem icon="poubelle" danger onClick={() => { close(); void supprimer(o); }}>
                          Supprimer
                        </MenuItem>
                      </>
                    )}
                  </Menu>
                </div>
              </div>
              <h2 style={{ fontSize: 20, fontWeight: 600 }}>{o.nom}</h2>
              <p className="display" style={{ fontSize: 44, lineHeight: 1.1, textTransform: 'none' }}>
                {pr.valeurLabel}
              </p>
              <Gauge pct={pr.pct} size="lg" label={o.nom} />
              <p className="small muted">
                {pr.pct} % de {pr.cibleLabel}
                {o.echeance ? ` · échéance le ${fmtDateLongue(o.echeance)}` : ''}
              </p>
              <p className="small" style={{ fontWeight: 500 }}>
                {pr.projection.texte}
              </p>

              {o.mode === 'manuel' && <Manuel o={o} />}
              {o.mode === 'etapes' && <Jalons o={o} />}
              {o.mode === 'minuteur' && (
                <div className="inline">
                  {minuteur.depuis && minuteur.objectifId === o.id ? (
                    <button className="btn btn-soft" onClick={() => aller('minuteur')}>
                      Minuteur en cours
                    </button>
                  ) : (
                    <button
                      className="btn"
                      onClick={() => {
                        demarrerMinuteur(o.id, 25);
                        aller('minuteur');
                      }}
                    >
                      <Icon name="lecture" size={16} />
                      Lancer 25 minutes
                    </button>
                  )}
                </div>
              )}
              {duProjet && (
                <button className="btn-link tiny" style={{ alignSelf: 'flex-start' }} onClick={() => aller('constellation', { projetId: duProjet.id })}>
                  Résultat visé de « {duProjet.nom} »
                </button>
              )}
              {lies.filter((n) => n !== duProjet?.nom).length > 0 && <p className="tiny muted">Projets reliés : {lies.filter((n) => n !== duProjet?.nom).join(', ')}</p>}
            </section>
          );
        })}
        <button
          className="card"
          style={{ minHeight: 220, borderStyle: 'dashed', borderColor: 'var(--line-strong)', background: 'transparent', color: 'var(--muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, fontWeight: 500 }}
          onClick={() => setEdition('nouveau')}
        >
          <Icon name="plus" size={28} />
          Nouvel objectif
        </button>
      </div>
      <p className="muted">Un objectif avance tout seul (factures, projets livrés, heures), à la main, ou par étapes à cocher. Épingle-en trois pour les voir dans Aujourd’hui.</p>
      {edition && <EditionObjectif objectif={edition === 'nouveau' ? null : edition} onClose={() => setEdition(null)} />}
    </div>
  );
}

function Manuel({ o }: { o: Objectif }) {
  const { recharger } = useNoyau();
  const pas = o.cible >= 1000 ? 50 : o.cible >= 100 ? 10 : 1;
  const set = async (v: number) => {
    await update('objectifs', o.id, { valeur: Math.max(0, Math.round(v * 100) / 100) });
    await recharger();
  };
  return (
    <div className="inline">
      <button className="icon-btn sm" aria-label={`Retirer ${pas}`} onClick={() => void set(o.valeur - pas)}>
        <Icon name="moins" size={16} />
      </button>
      <button className="icon-btn sm" aria-label={`Ajouter ${pas}`} onClick={() => void set(o.valeur + pas)}>
        <Icon name="plus" size={16} />
      </button>
      <input
        className="input"
        style={{ height: 32, width: 110 }}
        aria-label="Valeur actuelle"
        inputMode="decimal"
        defaultValue={o.valeur}
        key={o.valeur}
        onBlur={(e) => {
          const v = Number(e.target.value.replace(',', '.'));
          if (Number.isFinite(v) && v !== o.valeur) void set(v);
        }}
      />
    </div>
  );
}

function Jalons({ o }: { o: Objectif }) {
  const { recharger } = useNoyau();
  const toggle = async (j: Jalon) => {
    if (!j.fait) jouer(o.jalons.filter((x) => x.fait).length + 1 === o.jalons.length ? 'succes' : 'tick');
    await update('objectifs', o.id, { jalons: o.jalons.map((x) => (x.id === j.id ? { ...x, fait: !x.fait } : x)) });
    await recharger();
  };
  return (
    <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
      {o.jalons.map((j) => (
        <li key={j.id}>
          <label className="check small">
            <input type="checkbox" checked={j.fait} onChange={() => void toggle(j)} />
            <span style={{ textDecoration: j.fait ? 'line-through' : 'none', color: j.fait ? 'var(--muted)' : 'var(--ink)' }}>{j.label}</span>
          </label>
        </li>
      ))}
    </ul>
  );
}

function EditionObjectif({ objectif, onClose }: { objectif: Objectif | null; onClose: () => void }) {
  const { espaces, projets, objectifProjets, recharger } = useNoyau();
  const { espace } = useUi();
  const [nom, setNom] = useState(objectif?.nom ?? '');
  const [mode, setMode] = useState<ObjectifMode>(objectif?.mode ?? 'auto');
  const [cible, setCible] = useState(String(objectif?.cible ?? ''));
  const [unite, setUnite] = useState(objectif?.unite ?? '€');
  const [echeance, setEcheance] = useState(toInputDate(objectif?.echeance));
  const [esp, setEsp] = useState(objectif?.espace_id ?? (espace !== 'tout' ? espace : espaces[0]?.id ?? ''));
  const [source, setSource] = useState<RegleSource>(objectif?.regle.source ?? 'factures_payees');
  const [jalons, setJalons] = useState(objectif?.jalons.map((j) => j.label).join('\n') ?? '');
  const liesInit = objectif ? objectifProjets.filter((x) => x.objectif_id === objectif.id).map((x) => x.projet_id) : [];
  const [lies, setLies] = useState<string[]>(liesInit);
  const [projetId, setProjetId] = useState(objectif?.projet_id ?? '');
  const [erreur, setErreur] = useState<string | null>(null);

  async function ok() {
    if (!nom.trim()) return setErreur('Donne un nom à l’objectif.');
    const labels = jalons.split('\n').map((s) => s.trim()).filter(Boolean);
    const c = mode === 'etapes' ? labels.length : Number(cible.replace(',', '.').replace(/\s/g, ''));
    if (!c || c <= 0) return setErreur(mode === 'etapes' ? 'Ajoute au moins une étape.' : 'Indique une cible.');
    const data = {
      nom: nom.trim(),
      mode,
      cible: c,
      unite: mode === 'minuteur' ? 'h' : mode === 'auto' ? REGLES.find((r) => r.id === source)!.unite : unite,
      echeance: echeance ? fromInputs(echeance, '23:59') : null,
      espace_id: esp || null,
      projet_id: projetId || null,
      regle: mode === 'auto' ? { source, depuis: objectif?.regle.depuis } : {},
      jalons:
        mode === 'etapes'
          ? labels.map((label) => objectif?.jalons.find((j) => j.label === label) ?? { id: uuid(), label, fait: false })
          : [],
    };
    let id = objectif?.id;
    if (objectif) await update('objectifs', objectif.id, data);
    else id = (await insert('objectifs', { ...data, valeur: 0, epingle: 0, debut: nowIso() })).id;
    for (const x of objectifProjets.filter((x) => x.objectif_id === id && !lies.includes(x.projet_id))) await remove('objectif_projets', x.id);
    const aLier = projetId && !lies.includes(projetId) ? [...lies, projetId] : lies;
    for (const p of aLier.filter((p) => !liesInit.includes(p))) await insert('objectif_projets', { objectif_id: id!, projet_id: p });
    // L'objectif devient le résultat visé du projet, s'il n'en a pas encore.
    const pr = projets.find((x) => x.id === projetId);
    if (pr && !pr.resultat_vise?.trim()) await update('projets', pr.id, { resultat_vise: nom.trim() });
    await recharger();
    onClose();
  }

  return (
    <Modal
      titre={objectif ? 'Modifier l’objectif' : 'Nouvel objectif'}
      kicker="Objectifs"
      onClose={onClose}
      wide
      actions={
        <>
          <button className="btn" onClick={onClose}>
            Annuler
          </button>
          <button className="btn btn-primary" onClick={ok}>
            {objectif ? 'Enregistrer' : 'Créer'}
          </button>
        </>
      }
    >
      <Field label="Nom" error={erreur}>
        <input className="input" value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Ex. : 9 000 € avant mars" />
      </Field>
      <div className="field">
        Mode
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8, textTransform: 'none', letterSpacing: 0 }} role="radiogroup" aria-label="Mode">
          {MODES.map((m) => (
            <label key={m.id} className="choix" style={{ borderRadius: 20, alignItems: 'flex-start' }}>
              <input type="radio" name="mode" checked={mode === m.id} onChange={() => setMode(m.id)} />
              <span>
                <span className="choix-label">{m.label}</span>
                <span className="tiny muted" style={{ fontWeight: 400 }}>
                  {m.desc}
                </span>
              </span>
            </label>
          ))}
        </div>
      </div>
      {mode === 'auto' && (
        <Field label="Calculé depuis">
          <select className="select" value={source} onChange={(e) => setSource(e.target.value as RegleSource)}>
            {REGLES.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        </Field>
      )}
      {mode === 'etapes' ? (
        <Field label="Étapes à cocher" hint="Une par ligne.">
          <textarea className="textarea" value={jalons} onChange={(e) => setJalons(e.target.value)} placeholder={'UE 1 — Gestion\nUE 2 — Marketing'} />
        </Field>
      ) : (
        <div className="form-grid">
          <Field label={`Cible${mode === 'minuteur' ? ' (heures)' : ''}`}>
            <input className="input" inputMode="decimal" value={cible} onChange={(e) => setCible(e.target.value)} placeholder={mode === 'minuteur' ? '40' : '9000'} />
          </Field>
          {mode === 'manuel' && (
            <Field label="Unité">
              <input className="input" value={unite} onChange={(e) => setUnite(e.target.value)} placeholder="€, vidéos, km…" />
            </Field>
          )}
        </div>
      )}
      <div className="form-grid">
        <Field label="Échéance">
          <input className="input" type="date" value={echeance} onChange={(e) => setEcheance(e.target.value)} />
        </Field>
        <Field label="Espace">
          <select className="select" value={esp} onChange={(e) => setEsp(e.target.value)}>
            <option value="">Aucun</option>
            {espaces.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nom}
              </option>
            ))}
          </select>
        </Field>
      </div>
      {projets.length > 0 && (
        <Field label="Résultat visé du projet" hint="L’objectif mesure le résultat visé de ce projet : on le retrouve sur sa fiche, avec l’estimation de date.">
          <select className="select" value={projetId} onChange={(e) => setProjetId(e.target.value)}>
            <option value="">Aucun projet</option>
            {projets
              .filter((p) => p.statut !== 'archive')
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nom}
                </option>
              ))}
          </select>
        </Field>
      )}
      {projets.length > 0 && (
        <div className="field">
          Projets qui y contribuent
          <div className="inline" style={{ gap: 6, textTransform: 'none', letterSpacing: 0 }}>
            {projets
              .filter((p) => p.statut !== 'archive')
              .map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="pill sm"
                  aria-pressed={lies.includes(p.id)}
                  onClick={() => setLies((l) => (l.includes(p.id) ? l.filter((x) => x !== p.id) : [...l, p.id]))}
                >
                  {p.nom}
                </button>
              ))}
          </div>
        </div>
      )}
    </Modal>
  );
}
