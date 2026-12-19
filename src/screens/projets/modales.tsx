import { useEffect, useMemo, useState } from 'react';
import { CATEGORIES } from '../../core/catalogue';
import { connecteur, contexte, synchroniserApp } from '../../core/connecteurs';
import { chercherPages } from '../../core/connecteurs/notion';
import { chargerGrilles, grilleDuLien, relierGrille } from '../../core/grille';
import type { App, Document, Grille, LienType, PersonneRole, Projet, ProjetType } from '../../core/models';
import { ETAPES, PASSAGES, TYPES_PROJET } from '../../core/projets';
import { ajouterTache } from '../../core/taches';
import { insert, update } from '../../core/repo';
import { addDays, dayKey, fromInputs, toInputDate } from '../../lib/dates';
import { MODELES } from '../../core/modeles';
import { slug } from '../../lib/format';
import { useNoyau } from '../../state/noyau';
import { useUi } from '../../state/ui';
import { Field, Modal } from '../../ui/kit';

const TYPE_PAR_CATEGORIE: Record<string, LienType> = {
  notes: 'page',
  fichiers: 'dossier',
  code: 'depot',
  tableur: 'tableur',
  facturation: 'tableur',
  visio: 'reunion',
  design: 'fichier',
  etudes: 'page',
};

export const TYPES_LIEN: { id: LienType; label: string }[] = [
  { id: 'page', label: 'Page de notes' },
  { id: 'depot', label: 'Dépôt de code' },
  { id: 'site', label: 'Site en ligne' },
  { id: 'dossier', label: 'Dossier de fichiers' },
  { id: 'tableur', label: 'Tableur' },
  { id: 'reunion', label: 'Réunion' },
  { id: 'fichier', label: 'Fichier' },
  { id: 'autre', label: 'Autre' },
];

/** Propositions d'éléments à créer et relier à la création d'un projet. */
function propositions(apps: App[]) {
  const out: { app: App; label: string; type: LienType; api: boolean; url: (nom: string) => string }[] = [];
  const premiere = (cat: string) => apps.find((a) => a.categorie === cat && a.etat !== 'masquee');
  const notes = premiere('notes');
  if (notes) out.push({ app: notes, label: `Une page de notes dans ${notes.nom}`, type: 'page', api: false, url: () => notes.url ?? '' });
  const fichiers = premiere('fichiers');
  if (fichiers) out.push({ app: fichiers, label: `Un dossier dans ${fichiers.nom}`, type: 'dossier', api: false, url: () => fichiers.url ?? '' });
  const code = apps.find((a) => a.categorie === 'code' && a.outil === 'github') ?? premiere('code');
  if (code)
    out.push({
      app: code,
      label: code.type === 'connectee' && code.connecteur === 'github' ? `Un dépôt privé sur ${code.nom}` : `Un dépôt sur ${code.nom}`,
      type: 'depot',
      api: code.type === 'connectee' && code.connecteur === 'github',
      url: (nom) => (code.outil === 'github' ? `https://github.com/new?name=${slug(nom)}&visibility=private` : code.url ?? ''),
    });
  return out;
}

/** Les quatre questions de la fiche projet. Aucune n'est obligatoire. */
export const QUESTIONS_FICHE = [
  { cle: 'probleme', label: 'Quel problème ?', aide: 'Ce qui ne va pas aujourd’hui, en une phrase.', exemple: 'Les étudiants perdent leurs rendus entre cinq outils.' },
  { cle: 'pour_qui', label: 'Pour qui ?', aide: 'Les personnes qui ont ce problème.', exemple: 'Les étudiants de BUT en projet tutoré.' },
  { cle: 'resultat_vise', label: 'Quel résultat visé ?', aide: 'Ce qui sera vrai quand le projet aura réussi.', exemple: '20 étudiants l’utilisent chaque semaine en juin.' },
  { cle: 'prochaine_etape', label: 'Quelle prochaine étape ?', aide: 'La toute prochaine chose à faire. Elle devient ta première tâche.', exemple: 'Interroger cinq étudiants avant vendredi.' },
] as const;
type CleFiche = (typeof QUESTIONS_FICHE)[number]['cle'];

export function NouveauProjet({ onClose }: { onClose: () => void }) {
  const { espaces, apps, objectifs, recharger, user } = useNoyau();
  const { espace, aller, ouvrirApp, toast } = useUi();
  const [nom, setNom] = useState('');
  const [fiche, setFiche] = useState<Record<CleFiche, string>>({ probleme: '', pour_qui: '', resultat_vise: '', prochaine_etape: '' });
  const [type, setType] = useState<ProjetType>('entrepreneurial');
  const [plus, setPlus] = useState(false);
  const [modeleId, setModeleId] = useState('');
  const modele = MODELES.find((m) => m.id === modeleId) ?? null;
  // Le filtre suit le type de projet, tant qu'on ne l'a pas choisi à la main.
  const espaceDuType = (t: ProjetType) => {
    const voulu = t === 'client' ? 'freelance' : t === 'cours' ? 'etudes' : user.profils.includes('etudiant') && t === 'entrepreneurial' ? 'etudes' : 'perso';
    return espaces.find((e) => e.type === voulu)?.id ?? espaces[0]?.id ?? '';
  };
  const [esp, setEspState] = useState(espace !== 'tout' ? espace : espaceDuType(type));
  const [espChoisi, setEspChoisi] = useState(espace !== 'tout');
  const setEsp = (id: string) => {
    setEspState(id);
    setEspChoisi(true);
  };
  const choisirType = (t: ProjetType) => {
    setType(t);
    if (!espChoisi) setEspState(espaceDuType(t));
  };
  const [echeance, setEcheance] = useState('');
  const [motsCles, setMotsCles] = useState('');
  const [objectif, setObjectif] = useState('');
  const [personne, setPersonne] = useState('');
  const props = useMemo(() => propositions(apps), [apps]);
  const [choix, setChoix] = useState<Record<string, boolean>>(() => Object.fromEntries(props.map((p) => [p.app.id, p.api])));
  const [busy, setBusy] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  async function creer() {
    if (!nom.trim()) return setErreur('Donne un nom au projet.');
    setBusy(true);
    const f = (k: CleFiche) => fiche[k].trim() || null;
    const p = await insert('projets', {
      nom: nom.trim(),
      type,
      espace_id: esp || null,
      etapes: modele?.etapes ?? ETAPES[type],
      etape_courante: 0,
      echeance: echeance ? fromInputs(echeance, '18:00') : null,
      statut: 'actif',
      mots_cles: motsCles.split(',').map((s) => s.trim()).filter(Boolean),
      description: null,
      probleme: f('probleme'),
      pour_qui: f('pour_qui'),
      resultat_vise: f('resultat_vise'),
      prochaine_etape: f('prochaine_etape'),
      passages: modele ? modele.passages : PASSAGES[type] ?? {},
    });
    // Un modèle apporte ses premières tâches, datées sur les deux semaines qui viennent.
    if (modele)
      for (const [i, t] of modele.taches.entries()) await ajouterTache(t, p.id, { priorite: i === 0 ? 3 : 2, echeance: dayKey(addDays(new Date(), 3 * (i + 1))) });
    // La prochaine étape devient la première tâche du projet : c'est ta prochaine action.
    if (f('prochaine_etape')) await ajouterTache(f('prochaine_etape')!, p.id, { priorite: 3 });
    if (personne.trim()) {
      const pe = await insert('personnes', { nom: personne.trim(), role: type === 'client' ? 'client' : type === 'cours' ? 'prof' : 'autre', contact: null });
      await insert('projet_personnes', { projet_id: p.id, personne_id: pe.id });
    }
    if (objectif) {
      await insert('objectif_projets', { objectif_id: objectif, projet_id: p.id });
      await update('objectifs', objectif, { projet_id: p.id });
    }
    let aOuvrir: { app: App; url: string } | null = null;
    for (const prop of plus ? props : []) {
      if (!choix[prop.app.id]) continue;
      if (prop.api) {
        try {
          const c = connecteur('github')!;
          const r = await c.actions![0].executer(await contexte(prop.app), { nom: slug(nom) });
          await insert('liens', { projet_id: p.id, app_id: prop.app.id, app_source: prop.app.nom, titre: r.titre, url: r.url, externe_id: r.externe_id, type: 'depot', statut: 'actif' });
        } catch (e) {
          toast({ message: (e as Error).message });
        }
      } else {
        const url = prop.url(nom);
        await insert('liens', { projet_id: p.id, app_id: prop.app.id, app_source: prop.app.nom, titre: `${CATEGORIES[prop.app.categorie as keyof typeof CATEGORIES]?.label ?? prop.app.nom} — ${nom.trim()} (à compléter)`, url, type: prop.type, statut: 'actif' });
        if (!aOuvrir && url) aOuvrir = { app: prop.app, url };
      }
    }
    await recharger();
    onClose();
    aller('constellation', { projetId: p.id });
    if (aOuvrir) toast({ message: `Projet créé. Crée l’élément dans ${aOuvrir.app.nom}, puis colle son adresse dans le lien « à compléter ».`, duree: 8, action: { label: `Ouvrir ${aOuvrir.app.nom}`, run: () => ouvrirApp(aOuvrir!.app.id, aOuvrir!.url) } });
  }

  return (
    <Modal
      titre="Nouveau projet"
      kicker="Constellations · tes projets"
      onClose={onClose}
      wide
      actions={
        <>
          <button className="btn" onClick={onClose}>
            Annuler
          </button>
          <button className="btn btn-primary" onClick={creer} disabled={busy}>
            {busy ? 'Création…' : 'Créer le projet'}
          </button>
        </>
      }
    >
      <Field label="Nom du projet" error={erreur}>
        <input className="input" value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Ex. : Appli de covoiturage du campus" autoFocus />
      </Field>
      <Field label="Partir d’un modèle" hint={modele ? `Étapes et ${modele.taches.length} premières tâches prêtes.` : undefined}>
        <select
          className="select"
          value={modeleId}
          onChange={(e) => {
            setModeleId(e.target.value);
            const m = MODELES.find((x) => x.id === e.target.value);
            if (m) choisirType(m.type);
          }}
        >
          <option value="">Aucun, un projet vide</option>
          {MODELES.map((m) => (
            <option key={m.id} value={m.id}>
              {m.nom}
            </option>
          ))}
        </select>
      </Field>
      {!modele && <div className="pills" role="radiogroup" aria-label="Type de projet" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {TYPES_PROJET.map((t) => (
          <button key={t.id} type="button" role="radio" className="pill sm" aria-checked={type === t.id} aria-pressed={type === t.id} onClick={() => choisirType(t.id)}>
            {t.label}
          </button>
        ))}
      </div>}
      <p className="small muted">Étapes : {(modele?.etapes ?? ETAPES[type]).join(' → ')}</p>
      <p className="kicker" style={{ marginTop: 4 }}>
        Quatre questions · aucune n’est obligatoire
      </p>
      {QUESTIONS_FICHE.map((q) => (
        <Field key={q.cle} label={q.label} hint={q.aide}>
          <input className="input" value={fiche[q.cle]} onChange={(e) => setFiche((f) => ({ ...f, [q.cle]: e.target.value }))} placeholder={(modele && q.cle !== 'prochaine_etape' ? modele.exemple[q.cle] : null) ?? q.exemple} />
        </Field>
      ))}
      <button type="button" className="btn-link" style={{ alignSelf: 'flex-start' }} aria-expanded={plus} onClick={() => setPlus((x) => !x)}>
        {plus ? 'Moins d’options' : 'Plus d’options : échéance, personne, filtre, apps à relier'}
      </button>
      {plus && (
        <>
          <div className="form-grid">
            <Field label="Filtre (Espace)">
              <select className="select" value={esp} onChange={(e) => setEsp(e.target.value)}>
                {espaces.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nom}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Échéance">
              <input className="input" type="date" value={echeance} onChange={(e) => setEcheance(e.target.value)} />
            </Field>
            <Field label={type === 'client' ? 'Client' : type === 'cours' ? 'Prof ou tuteur' : 'Personne'}>
              <input className="input" value={personne} onChange={(e) => setPersonne(e.target.value)} placeholder="Facultatif" />
            </Field>
          </div>
          <div className="form-grid">
            <Field label="Mesurer le résultat avec un objectif">
              <select className="select" value={objectif} onChange={(e) => setObjectif(e.target.value)}>
                <option value="">Aucun</option>
                {objectifs.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.nom}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Mots-clés" hint="Séparés par des virgules. Capsule rattache les événements et factures qui les contiennent.">
              <input className="input" value={motsCles} onChange={(e) => setMotsCles(e.target.value)} placeholder="covoiturage, campus" />
            </Field>
          </div>
          {props.length > 0 && (
            <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <legend className="kicker" style={{ padding: 0, marginBottom: 8 }}>
                Créer et relier
              </legend>
              {props.map((p) => (
                <label key={p.app.id} className="check">
                  <input type="checkbox" checked={!!choix[p.app.id]} onChange={(e) => setChoix((c) => ({ ...c, [p.app.id]: e.target.checked }))} />
                  {p.label}
                  {!p.api && <span className="tiny muted">· tu le crées, Capsule le relie</span>}
                </label>
              ))}
            </fieldset>
          )}
        </>
      )}
    </Modal>
  );
}

export function ModifierProjet({ projet, onClose }: { projet: Projet; onClose: () => void }) {
  const { espaces, recharger } = useNoyau();
  const [nom, setNom] = useState(projet.nom);
  const [esp, setEsp] = useState(projet.espace_id ?? '');
  const [echeance, setEcheance] = useState(toInputDate(projet.echeance));
  const [description, setDescription] = useState(projet.description ?? '');
  const [motsCles, setMotsCles] = useState(projet.mots_cles.join(', '));
  const [etapes, setEtapes] = useState(projet.etapes.join(', '));
  const [fiche, setFiche] = useState<Record<CleFiche, string>>({
    probleme: projet.probleme ?? '',
    pour_qui: projet.pour_qui ?? '',
    resultat_vise: projet.resultat_vise ?? '',
    prochaine_etape: projet.prochaine_etape ?? '',
  });
  const [budget, setBudget] = useState(projet.budget_prevu ? String(projet.budget_prevu / 100) : '');
  const [passages, setPassages] = useState<Record<string, string>>(projet.passages ?? {});
  const listeEtapes = etapes.split(',').map((s) => s.trim()).filter(Boolean);
  async function ok() {
    const e = listeEtapes;
    const euros = parseFloat(budget.replace(',', '.'));
    await update('projets', projet.id, {
      nom: nom.trim() || projet.nom,
      espace_id: esp || null,
      echeance: echeance ? fromInputs(echeance, '18:00') : null,
      description: description.trim() || null,
      mots_cles: motsCles.split(',').map((s) => s.trim()).filter(Boolean),
      etapes: e.length ? e : projet.etapes,
      etape_courante: Math.min(projet.etape_courante, Math.max(0, (e.length || projet.etapes.length) - 1)),
      probleme: fiche.probleme.trim() || null,
      pour_qui: fiche.pour_qui.trim() || null,
      resultat_vise: fiche.resultat_vise.trim() || null,
      prochaine_etape: fiche.prochaine_etape.trim() || null,
      budget_prevu: Number.isFinite(euros) && euros > 0 ? Math.round(euros * 100) : null,
      passages: Object.fromEntries(Object.entries(passages).filter(([, v]) => v.trim())),
    });
    await recharger();
    onClose();
  }
  return (
    <Modal
      titre="Modifier le projet"
      kicker={projet.nom}
      onClose={onClose}
      wide
      actions={
        <>
          <button className="btn" onClick={onClose}>
            Annuler
          </button>
          <button className="btn btn-primary" onClick={ok}>
            Enregistrer
          </button>
        </>
      }
    >
      <div className="form-grid">
        <Field label="Nom">
          <input className="input" value={nom} onChange={(e) => setNom(e.target.value)} />
        </Field>
        <Field label="Filtre (Espace)">
          <select className="select" value={esp} onChange={(e) => setEsp(e.target.value)}>
            <option value="">Aucun</option>
            {espaces.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nom}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Échéance">
          <input className="input" type="date" value={echeance} onChange={(e) => setEcheance(e.target.value)} />
        </Field>
        <Field label="Budget prévu (€)" hint="L’enveloppe du projet. Les dépenses rattachées s’y comparent.">
          <input className="input" inputMode="decimal" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="Ex. : 300" />
        </Field>
      </div>
      {QUESTIONS_FICHE.map((q) => (
        <Field key={q.cle} label={q.label}>
          <input className="input" value={fiche[q.cle]} onChange={(e) => setFiche((f) => ({ ...f, [q.cle]: e.target.value }))} placeholder={q.exemple} />
        </Field>
      ))}
      <Field label="Description">
        <input className="input" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Client, lieu, contexte…" />
      </Field>
      <Field label="Étapes" hint="Séparées par des virgules.">
        <input className="input" value={etapes} onChange={(e) => setEtapes(e.target.value)} />
      </Field>
      {listeEtapes.length > 1 && (
        <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <legend className="kicker" style={{ padding: 0, marginBottom: 8 }}>
            Questions de passage · facultatives
          </legend>
          {listeEtapes.slice(1).map((et, k) => (
            <Field key={k + 1} label={`Avant « ${et} »`}>
              <input className="input" value={passages[String(k + 1)] ?? ''} onChange={(e) => setPassages((x) => ({ ...x, [String(k + 1)]: e.target.value }))} placeholder="Ex. : as-tu parlé à au moins cinq personnes concernées ?" />
            </Field>
          ))}
        </fieldset>
      )}
      <Field label="Mots-clés" hint="Pour rattacher automatiquement événements et factures.">
        <input className="input" value={motsCles} onChange={(e) => setMotsCles(e.target.value)} />
      </Field>
    </Modal>
  );
}

export function RelierElement({ projet, onClose }: { projet: Projet; onClose: () => void }) {
  const { apps, recharger } = useNoyau();
  const candidates = apps.filter((a) => a.type !== 'interne');
  const [appId, setAppId] = useState(candidates[0]?.id ?? '');
  const app = apps.find((a) => a.id === appId);
  const c = connecteur(app?.connecteur);
  const [url, setUrl] = useState('');
  const [titre, setTitre] = useState('');
  const [type, setType] = useState<LienType>(c?.lien?.type ?? TYPE_PAR_CATEGORIE[app?.categorie ?? ''] ?? 'page');
  const [recherche, setRecherche] = useState(projet.nom);
  const [resultats, setResultats] = useState<{ id: string; titre: string; url: string }[] | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  function choisirApp(id: string) {
    setAppId(id);
    const a = apps.find((x) => x.id === id);
    const cc = connecteur(a?.connecteur);
    setType(cc?.lien?.type ?? TYPE_PAR_CATEGORIE[a?.categorie ?? ''] ?? 'page');
    setResultats(null);
  }

  async function chercher() {
    if (!app) return;
    try {
      setResultats(await chercherPages(await contexte(app), recherche));
    } catch (e) {
      setErreur((e as Error).message);
    }
  }

  async function relier(u = url, t = titre, ext?: string) {
    setErreur(null);
    if (!u.trim() && !t.trim()) return setErreur('Colle une adresse ou donne un titre.');
    const externe = ext ?? (c?.lien?.externeId ? c.lien.externeId(u) : null);
    if (c?.lien?.externeId && u.trim() && !externe) return setErreur(`Adresse non reconnue pour ${c.nom}.`);
    await insert('liens', {
      projet_id: projet.id,
      app_id: app?.id ?? null,
      app_source: app?.nom ?? 'Web',
      titre: t.trim() || externe || u.trim(),
      url: u.trim() || null,
      externe_id: externe,
      type,
      statut: 'actif',
    });
    if (app?.type === 'connectee') await synchroniserApp(app);
    await recharger();
    onClose();
  }

  return (
    <Modal
      titre="Relier un élément"
      kicker={projet.nom}
      onClose={onClose}
      actions={
        <>
          <button className="btn" onClick={onClose}>
            Annuler
          </button>
          <button className="btn btn-primary" onClick={() => void relier()}>
            Relier
          </button>
        </>
      }
    >
      <p className="muted small">Un lien garde un titre, l’adresse et la date de synchro. Capsule va chercher le reste à la demande.</p>
      <RelierGrille projet={projet} onClose={onClose} />
      <div className="form-grid">
        <Field label="App">
          <select className="select" value={appId} onChange={(e) => choisirApp(e.target.value)}>
            {candidates.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nom}
                {a.type === 'connectee' ? ' (connectée)' : ''}
              </option>
            ))}
            <option value="">Autre site</option>
          </select>
        </Field>
        <Field label="Type d’élément">
          <select className="select" value={type} onChange={(e) => setType(e.target.value as LienType)}>
            {TYPES_LIEN.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </Field>
      </div>
      {app?.connecteur === 'notion' && app.type === 'connectee' && (
        <div className="stack-sm">
          <div className="inline" style={{ flexWrap: 'nowrap' }}>
            <input className="input" value={recherche} onChange={(e) => setRecherche(e.target.value)} aria-label="Chercher une page Notion" />
            <button className="btn" onClick={() => void chercher()}>
              Chercher
            </button>
          </div>
          {resultats?.map((r) => (
            <button key={r.id} className="row-btn row" onClick={() => void relier(r.url, r.titre, r.id)}>
              <span className="grow ellipsis">{r.titre}</span>
              <span className="btn-link">Relier</span>
            </button>
          ))}
          {resultats?.length === 0 && <p className="small muted">Aucune page partagée avec l’intégration ne correspond.</p>}
        </div>
      )}
      <Field label={c?.lien?.label ?? 'Adresse'} hint={c?.lien ? undefined : 'Une page, un dossier, un fichier, un site…'}>
        <input className="input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder={c?.lien?.placeholder ?? 'https://'} />
      </Field>
      <Field label="Titre">
        <input className="input" value={titre} onChange={(e) => setTitre(e.target.value)} placeholder="Ex. : Maquettes validées" />
      </Field>
      {erreur && (
        <p className="field-error" role="alert">
          {erreur}
        </p>
      )}
    </Modal>
  );
}

export function AjoutDocument({ projet, onClose }: { projet: Projet; onClose: () => void }) {
  const { recharger } = useNoyau();
  const [type, setType] = useState<Document['type']>('devis');
  const [numero, setNumero] = useState('');
  const [montant, setMontant] = useState('');
  const [statut, setStatut] = useState<Document['statut']>('envoye');
  const [date, setDate] = useState(toInputDate(new Date()));
  const [echeance, setEcheance] = useState('');
  async function ok() {
    const m = Number(montant.replace(',', '.').replace(/\s/g, ''));
    await insert('documents', {
      titre: `${type === 'devis' ? 'Devis' : type === 'facture' ? 'Facture' : type === 'cours' ? 'Cours' : 'Fiche'}${numero ? ` ${numero}` : ''} · ${projet.nom}`,
      type,
      numero: numero || null,
      montant: Number.isFinite(m) && montant ? m : null,
      statut,
      date: date ? fromInputs(date, '12:00') : null,
      echeance: echeance ? fromInputs(echeance, '12:00') : null,
      source: 'manuel',
      projet_id: projet.id,
    });
    await recharger();
    onClose();
  }
  return (
    <Modal
      titre="Nouveau document"
      kicker={projet.nom}
      onClose={onClose}
      actions={
        <>
          <button className="btn" onClick={onClose}>
            Annuler
          </button>
          <button className="btn btn-primary" onClick={ok}>
            Ajouter
          </button>
        </>
      }
    >
      <div className="form-grid">
        <Field label="Type">
          <select className="select" value={type} onChange={(e) => setType(e.target.value as Document['type'])}>
            <option value="devis">Devis</option>
            <option value="facture">Facture</option>
            <option value="cours">Cours</option>
            <option value="fiche">Fiche</option>
          </select>
        </Field>
        <Field label="Numéro">
          <input className="input" value={numero} onChange={(e) => setNumero(e.target.value)} placeholder="F-012" />
        </Field>
        <Field label="Montant (€)">
          <input className="input" inputMode="decimal" value={montant} onChange={(e) => setMontant(e.target.value)} placeholder="1 800" />
        </Field>
        <Field label="Statut">
          <select className="select" value={statut} onChange={(e) => setStatut(e.target.value as Document['statut'])}>
            <option value="brouillon">Brouillon</option>
            <option value="envoye">Envoyé</option>
            <option value="signe">Signé</option>
            <option value="paye">Payé</option>
            <option value="impaye">Impayé</option>
            <option value="annule">Annulé</option>
          </select>
        </Field>
        <Field label="Date">
          <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Paiement attendu le">
          <input className="input" type="date" value={echeance} onChange={(e) => setEcheance(e.target.value)} />
        </Field>
      </div>
      <p className="small muted">La facturation native arrive plus tard : ici, tu suis tes devis et factures pour tes objectifs et alertes.</p>
    </Modal>
  );
}

export function AjoutPersonne({ projet, onClose }: { projet: Projet; onClose: () => void }) {
  const { personnes, projetPersonnes, recharger } = useNoyau();
  const deja = new Set(projetPersonnes.filter((x) => x.projet_id === projet.id).map((x) => x.personne_id));
  const autres = personnes.filter((p) => !deja.has(p.id));
  const [existante, setExistante] = useState('');
  const [nom, setNom] = useState('');
  const [role, setRole] = useState<PersonneRole>(projet.type === 'client' ? 'client' : projet.type === 'cours' ? 'camarade' : 'autre');
  const [contact, setContact] = useState('');
  async function ok() {
    let id = existante;
    if (!id) {
      if (!nom.trim()) return;
      id = (await insert('personnes', { nom: nom.trim(), role, contact: contact.trim() || null })).id;
    }
    await insert('projet_personnes', { projet_id: projet.id, personne_id: id });
    await recharger();
    onClose();
  }
  return (
    <Modal
      titre="Ajouter une personne"
      kicker={projet.nom}
      onClose={onClose}
      actions={
        <>
          <button className="btn" onClick={onClose}>
            Annuler
          </button>
          <button className="btn btn-primary" onClick={ok}>
            Ajouter
          </button>
        </>
      }
    >
      {autres.length > 0 && (
        <Field label="Personne déjà connue">
          <select className="select" value={existante} onChange={(e) => setExistante(e.target.value)}>
            <option value="">Nouvelle personne</option>
            {autres.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nom} ({p.role})
              </option>
            ))}
          </select>
        </Field>
      )}
      {!existante && (
        <div className="form-grid">
          <Field label="Nom">
            <input className="input" value={nom} onChange={(e) => setNom(e.target.value)} />
          </Field>
          <Field label="Rôle">
            <select className="select" value={role} onChange={(e) => setRole(e.target.value as PersonneRole)}>
              <option value="client">Client</option>
              <option value="prof">Prof</option>
              <option value="camarade">Camarade</option>
              <option value="collegue">Collègue</option>
              <option value="autre">Autre</option>
            </select>
          </Field>
          <Field label="Contact">
            <input className="input" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="E-mail ou téléphone" />
          </Field>
        </div>
      )}
    </Modal>
  );
}

/** Dans « Relier un élément » : relier une de ses grilles (feuilles de calcul de Capsule) au projet. */
function RelierGrille({ projet, onClose }: { projet: Projet; onClose: () => void }) {
  const { liens, recharger } = useNoyau();
  const { toast } = useUi();
  const [grilles, setGrilles] = useState<Grille[]>([]);
  const [choix, setChoix] = useState('');
  useEffect(() => {
    void chargerGrilles().then(setGrilles);
  }, []);
  const deja = new Set(liens.filter((l) => l.projet_id === projet.id).map((l) => grilleDuLien(l.url)).filter(Boolean));
  const libres = grilles.filter((g) => !deja.has(g.id));
  const g = libres.find((x) => x.id === choix) ?? libres[0];
  if (!grilles.length || !g) return null;
  return (
    <div className="relier-grille">
      <Field label="Une de tes grilles" hint="La feuille de calcul s’ouvrira dans Grille, depuis la Constellation.">
        <div className="inline" style={{ flexWrap: 'nowrap' }}>
          <select className="select" value={g.id} onChange={(e) => setChoix(e.target.value)} aria-label="Grille à relier">
            {libres.map((x) => (
              <option key={x.id} value={x.id}>
                {x.nom}
              </option>
            ))}
          </select>
          <button
            className="btn btn-primary"
            onClick={async () => {
              await relierGrille(g, projet.id);
              await recharger();
              toast({ message: `« ${g.nom} » est reliée à ${projet.nom}.`, son: 'succes' });
              onClose();
            }}
          >
            Relier
          </button>
        </div>
      </Field>
      <p className="tiny muted relier-ou">ou un élément d’une autre app</p>
    </div>
  );
}
