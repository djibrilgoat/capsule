import { activerSons, sonsActifs } from '../lib/sons';
import { useEffect, useState } from 'react';
import { Icon } from '../brand/icons';
import { deleteAccount, getCurrentUser } from '../core/auth';
import { PROFILS } from '../core/catalogue';
import { CONNECTEURS, connecteur } from '../core/connecteurs';
import { enregistrerReglagesControle, reglagesControle, type ReglagesControle } from '../core/controle';
import { MODELE_DEFAUT, etatOllama, prepareModele, type EtatMoteur } from '../core/controle/ollama';
import { aExemple, chargerExemple, retirerExemple } from '../core/demo';
import type { App, EspaceType } from '../core/models';
import { deleteAppSecrets } from '../core/secrets';
import { exporterDonnees } from '../core/export';
import { ImporterProjet, useExportProjet } from './projets/importer';
import { telechargerCapture } from '../core/capture';
import { configurerSauvegarde, disponible as sauvegardeDispo, sauvegarderMaintenant } from '../core/sauvegarde';
import { insert, remove, update } from '../core/repo';
import { fmtRelatif } from '../lib/dates';
import { MOD, isTauri } from '../platform';
import { chercherMiseAJour, type MiseAJour } from '../platform/updates';
import { demarrageAuto } from '../platform/fenetre';
import { useNoyau } from '../state/noyau';
import { useSession } from '../state/session';
import { useUi } from '../state/ui';
import { AmbianceSwitch, AppGlyph, Field, Gauge, Modal, PageHead, ThemeSwitch } from '../ui/kit';
import { ConnecterApp, ModifierApp, SupprimerApp, useAppActions } from './apps/gestion';
import { Confidentialite } from './Confidentialite';
import { OUTILS_CAPSULE } from './Home';
import { ecrireRituel, lireReprises, lireRituel, mesurerReprises, RITUEL_DEFAUT, type Reprise, type ReglagesRituel } from '../core/rituel';

function RituelReglages() {
  const { projets, activites, journal, taches } = useNoyau();
  const [r, setR] = useState<ReglagesRituel>(RITUEL_DEFAUT);
  const [reprises, setReprises] = useState<Reprise[]>([]);
  useEffect(() => {
    void lireRituel().then(setR);
    void lireReprises().then(setReprises);
  }, []);
  const changer = (x: ReglagesRituel) => {
    setR(x);
    void ecrireRituel(x);
  };
  const m = mesurerReprises(projets.filter((p) => p.statut !== 'archive'), { activites, journal, taches });
  const rapides = reprises.filter((x) => x.secondes <= 600).length;
  return (
    <>
      <section className="card card-col">
        <h2 className="titre-carte">Reprise d’un projet</h2>
        <Field label="Montrer ce qui a changé quand je reviens sur un projet après" hint="Capsule le montre aussi le jour où une pause se termine.">
          <select className="select" value={r.seuil} onChange={(e) => changer({ ...r, seuil: Number(e.target.value) })}>
            {[3, 5, 7, 10, 14, 21].map((n) => (
              <option key={n} value={n}>
                {n} jours
              </option>
            ))}
          </select>
        </Field>
        <label className="check">
          <input type="checkbox" checked={r.rappels} onChange={(e) => changer({ ...r, rappels: e.target.checked })} />
          <span>
            Rappels par notification <span className="small muted">· les tâches du jour, une heure avant un rendez-vous, la veille d’un rendu.</span>
          </span>
        </label>
      </section>
      <section className="card card-col">
        <h2 className="titre-carte">Pour les tests</h2>
        <p className="small muted">Calculé sur cet ordinateur, rien n’est envoyé.</p>
        <p>
          Projets repris après une pause de sept jours ou plus : <span className="strong num">{m.repris}</span> sur <span className="num">{m.avecPause}</span> qui ont eu une pause.
        </p>
        {reprises.length > 0 && (
          <p>
            Reprises en moins de dix minutes : <span className="strong num">{rapides}</span> sur <span className="num">{reprises.length}</span>.
          </p>
        )}
      </section>
    </>
  );
}

const SECTIONS = [
  ['profil', 'Profil'],
  ['outils', 'Outils et visite'],
  ['rituel', 'Reprise et rappels'],
  ['espaces', 'Filtre des projets'],
  ['apps', 'Apps'],
  ['controle', 'Contrôle · l’assistant'],
  ['donnees', 'Données'],
  ['raccourcis', 'Raccourcis'],
  ['apropos', 'À propos'],
] as const;

export function Reglages() {
  const [section, setSection] = useState<(typeof SECTIONS)[number][0]>(() => {
    // Une alerte ou la visite peut demander d'ouvrir une section précise.
    const demandee = sessionStorage.getItem('capsule.reglages.section');
    sessionStorage.removeItem('capsule.reglages.section');
    return (SECTIONS.find(([k]) => k === demandee)?.[0] ?? 'profil') as (typeof SECTIONS)[number][0];
  });
  return (
    <div className="page stack">
      <PageHead kicker="Capsule" titre="Réglages" />
      <div className="reglages">
        <nav className="reglages-nav" aria-label="Sections des réglages">
          {SECTIONS.map(([k, l]) => (
            <button key={k} aria-current={section === k} onClick={() => setSection(k)}>
              {l}
            </button>
          ))}
        </nav>
        <div className="stack">
          {section === 'profil' && <Profil />}
          {section === 'outils' && <Outils />}
          {section === 'rituel' && <RituelReglages />}
          {section === 'espaces' && <Espaces />}
          {section === 'apps' && <Apps />}
          {section === 'controle' && <ControleReglages />}
          {section === 'donnees' && <Donnees />}
          {section === 'raccourcis' && <Raccourcis />}
          {section === 'apropos' && <APropos />}
        </div>
      </div>
    </div>
  );
}

function Profil() {
  const { user, recharger } = useNoyau();
  const [prenom, setPrenom] = useState(user.prenom);
  const [ok, setOk] = useState(false);
  return (
    <section className="card card-col">
      <h2 className="kicker">Profil</h2>
      <div className="form-grid">
        <Field label="Prénom">
          <input className="input" value={prenom} onChange={(e) => { setPrenom(e.target.value); setOk(false); }} />
        </Field>
        <Field label="E-mail" hint="Identifie ton profil local. Les comptes en ligne arrivent avec la bêta.">
          <input className="input" value={user.email} readOnly />
        </Field>
      </div>
      <div className="inline" style={{ justifyContent: 'space-between' }}>
        <div className="inline">
          <span className="strong">Thème</span>
          <ThemeSwitch />
          <span className="small muted">Nuit par défaut ; l’écran de connexion reste toujours sombre.</span>
        </div>
        <button
          className="btn"
          onClick={async () => {
            await update('users', user.id, { prenom: prenom.trim() || user.prenom });
            await recharger();
            setOk(true);
          }}
        >
          {ok ? 'Enregistré' : 'Enregistrer'}
        </button>
      </div>
      <Ambiance />
      <SonsInterface />
      <DemarrageAuto />
      <p className="small muted">Profils : {user.profils.map((p) => PROFILS.find((x) => x.id === p)?.label).join(', ')}{user.profil_autre ? ` (${user.profil_autre})` : ''}</p>
    </section>
  );
}

function SonsInterface() {
  const [actifs, setActifs] = useState(sonsActifs);
  return (
    <label className="check">
      <input
        type="checkbox"
        checked={actifs}
        onChange={(e) => {
          activerSons(e.target.checked);
          setActifs(e.target.checked);
        }}
      />
      <span>
        Petits sons de l’interface <span className="small muted">· discrets : une notification, une étape franchie, de l’argent reçu.</span>
      </span>
    </label>
  );
}

function DemarrageAuto() {
  const [actif, setActif] = useState<boolean | null>(null);
  useEffect(() => {
    if (isTauri) void demarrageAuto.actif().then(setActif).catch(() => setActif(false));
  }, []);
  if (!isTauri || actif === null) return null;
  return (
    <label className="check">
      <input
        type="checkbox"
        checked={actif}
        onChange={async (e) => {
          const on = e.target.checked;
          await demarrageAuto.regler(on);
          setActif(on);
        }}
      />
      Lancer Capsule à l’ouverture de ta session
    </label>
  );
}

function Ambiance() {
  const { volume, setVolume } = useUi();
  return (
    <div className="inline">
      <span className="strong">Ambiance</span>
      <AmbianceSwitch />
      <label className="inline small muted" style={{ gap: 8 }}>
        Volume
        <input
          type="range"
          min={5}
          max={100}
          step={5}
          value={Math.round(volume * 100)}
          onChange={(e) => setVolume(Number(e.target.value) / 100)}
          aria-label="Volume de la musique d’ambiance"
          style={{ accentColor: 'var(--vert)', width: 160 }}
        />
        <span className="num">{Math.round(volume * 100)} %</span>
      </label>
      <span className="small muted">Une musique douce générée sur ton ordinateur, sans connexion.</span>
    </div>
  );
}

/** Les outils sortis du premier plan, et la visite guidée. */
function Outils() {
  const { aller, lancerVisite } = useUi();
  return (
    <>
      <section className="card card-col">
        <h2 className="kicker">Outils</h2>
        <p className="small muted">Ils ne sont plus dans le dock, mais rien n’a bougé à l’intérieur. Tu les retrouves aussi dans le Menu, au centre du dock.</p>
        <div className="menu-pills">
          {OUTILS_CAPSULE.map((o) => (
            <button key={o.vue} className="menu-pill" onClick={() => aller(o.vue)}>
              <Icon name={o.icone} size={18} />
              <span>
                <span className="strong">{o.nom}</span>
                <span className="tiny muted"> · {o.sens}</span>
              </span>
            </button>
          ))}
        </div>
      </section>
      <section className="card card-col">
        <h2 className="kicker">Visite guidée</h2>
        <p className="small muted">Une minute pour revoir où se trouve chaque chose.</p>
        <button className="btn" style={{ alignSelf: 'flex-start' }} onClick={() => lancerVisite('ancien')}>
          <Icon name="lecture" size={16} />
          Refaire la visite
        </button>
      </section>
    </>
  );
}

function Espaces() {
  const { espaces, projets, objectifs, recharger } = useNoyau();
  const [nom, setNom] = useState('');
  const [type, setType] = useState<EspaceType>('perso');
  return (
    <section className="card card-col" style={{ gap: 0 }}>
      <h2 className="kicker" style={{ marginBottom: 8 }}>
        Filtre des projets
      </h2>
      <p className="small muted" style={{ marginBottom: 8 }}>
        Tes anciens Espaces sont devenus ce filtre, en haut de Constellations : il trie tes projets (Études, Perso…). Aujourd’hui montre toujours tout.
      </p>
      {espaces.map((e, i) => (
        <div key={e.id} className="row">
          <input
            className="input"
            style={{ height: 36, maxWidth: 240 }}
            defaultValue={e.nom}
            aria-label={`Nom de l’Espace ${e.nom}`}
            onBlur={(ev) => ev.target.value.trim() && ev.target.value !== e.nom && void update('espaces', e.id, { nom: ev.target.value.trim() }).then(recharger)}
          />
          <span className="grow small muted">
            {projets.filter((p) => p.espace_id === e.id).length} projets · {objectifs.filter((o) => o.espace_id === e.id).length} objectifs
          </span>
          <button className="icon-btn sm" aria-label="Monter" disabled={i === 0} onClick={() => void reordonner(espaces.map((x) => x.id), i, i - 1).then(recharger)}>
            <Icon name="chevron" size={14} stroke={2} className="flip" />
          </button>
          <button className="icon-btn sm" aria-label="Descendre" disabled={i === espaces.length - 1} onClick={() => void reordonner(espaces.map((x) => x.id), i, i + 1).then(recharger)}>
            <Icon name="chevron" size={14} stroke={2} />
          </button>
          <button
            className="icon-btn sm"
            aria-label={`Supprimer l’Espace ${e.nom}`}
            disabled={projets.some((p) => p.espace_id === e.id)}
            title={projets.some((p) => p.espace_id === e.id) ? 'Déplace d’abord ses projets' : 'Supprimer'}
            onClick={() => void remove('espaces', e.id).then(recharger)}
          >
            <Icon name="poubelle" size={14} />
          </button>
        </div>
      ))}
      <div className="row">
        <input className="input" style={{ height: 36, maxWidth: 240 }} placeholder="Nouvel Espace" value={nom} onChange={(e) => setNom(e.target.value)} aria-label="Nom du nouvel Espace" />
        <select className="select" style={{ height: 36, maxWidth: 180 }} value={type} onChange={(e) => setType(e.target.value as EspaceType)} aria-label="Type">
          <option value="etudes">Études</option>
          <option value="job">Job</option>
          <option value="perso">Perso</option>
        </select>
        <button
          className="btn btn-sm"
          disabled={!nom.trim()}
          onClick={async () => {
            await insert('espaces', { nom: nom.trim(), type, ordre: espaces.length });
            setNom('');
            await recharger();
          }}
        >
          Ajouter
        </button>
      </div>
    </section>
  );
}

async function reordonner(ids: string[], from: number, to: number) {
  const out = [...ids];
  const [x] = out.splice(from, 1);
  out.splice(to, 0, x);
  for (let i = 0; i < out.length; i++) await update('espaces', out[i], { ordre: i });
}

function Apps() {
  const { apps, espaces, recharger } = useNoyau();
  const { reordonner: reord, deconnecter } = useAppActions();
  const [edition, setEdition] = useState<{ app: App; quoi: 'modifier' | 'supprimer' | 'connecter' } | null>(null);
  const deplacer = (i: number, j: number) => {
    const ids = apps.map((a) => a.id);
    const [x] = ids.splice(i, 1);
    ids.splice(j, 0, x);
    void reord(ids);
  };
  return (
    <section className="card card-col" style={{ gap: 0 }}>
      <h2 className="kicker" style={{ marginBottom: 8 }}>
        Apps
      </h2>
      <p className="small muted" style={{ marginBottom: 8 }}>
        Tu gardes la main sur toutes tes apps, y compris celles installées par défaut. Supprimer une app dans Capsule n’efface rien chez elle.
      </p>
      {apps.map((a, i) => (
        <div key={a.id} className="row" style={{ flexWrap: 'wrap' }}>
          <span className="icon-btn" style={{ background: 'var(--sunken)' }}>
            <AppGlyph app={a} size={18} />
          </span>
          <div className="grow" style={{ minWidth: 160 }}>
            <p className="strong">{a.nom}</p>
            <p className="tiny muted ellipsis">
              {a.type === 'connectee' ? `Connectée · ${connecteur(a.connecteur)?.nom}` : a.type === 'interne' ? 'App Capsule' : a.etat === 'deconnectee' ? 'Déconnectée · app simple' : 'App simple'}
              {a.derniere_synchro ? ` · synchro ${fmtRelatif(a.derniere_synchro)}` : ''}
              {' · '}
              {a.espaces.map((id) => espaces.find((e) => e.id === id)?.nom).filter(Boolean).join(', ') || 'aucun Espace'}
            </p>
            {a.synchro_etat === 'erreur' && <p className="tiny alerte-text">{a.synchro_message}</p>}
          </div>
          <div className="inline" style={{ gap: 6 }}>
            <button className="icon-btn sm" aria-label={`Monter ${a.nom}`} disabled={i === 0} onClick={() => deplacer(i, i - 1)}>
              <Icon name="chevron" size={14} stroke={2} className="flip" />
            </button>
            <button className="icon-btn sm" aria-label={`Descendre ${a.nom}`} disabled={i === apps.length - 1} onClick={() => deplacer(i, i + 1)}>
              <Icon name="chevron" size={14} stroke={2} />
            </button>
            <button className="btn btn-sm" onClick={() => setEdition({ app: a, quoi: 'modifier' })}>
              Modifier
            </button>
            {a.type === 'connectee' ? (
              <button className="btn btn-sm" onClick={() => void deconnecter(a)}>
                Déconnecter
              </button>
            ) : (
              a.type !== 'interne' &&
              CONNECTEURS.some((c) => c.categorie === a.categorie) && (
                <button className="btn btn-sm" onClick={() => setEdition({ app: a, quoi: 'connecter' })}>
                  Connecter
                </button>
              )
            )}
            <button
              className="btn btn-sm"
              onClick={() => void update('apps', a.id, { etat: a.etat === 'masquee' ? 'active' : 'masquee' }).then(recharger)}
              aria-pressed={a.etat === 'masquee'}
            >
              {a.etat === 'masquee' ? 'Afficher' : 'Masquer'}
            </button>
            <button className="icon-btn sm" aria-label={`Supprimer ${a.nom}`} onClick={() => setEdition({ app: a, quoi: 'supprimer' })}>
              <Icon name="poubelle" size={14} />
            </button>
          </div>
        </div>
      ))}
      {apps.length === 0 && <p className="muted">Aucune app. Ajoute-en depuis le catalogue.</p>}
      {edition?.quoi === 'modifier' && <ModifierApp app={edition.app} onClose={() => setEdition(null)} />}
      {edition?.quoi === 'supprimer' && <SupprimerApp app={edition.app} onClose={() => setEdition(null)} />}
      {edition?.quoi === 'connecter' && (
        <ConnecterApp app={edition.app} connecteurId={CONNECTEURS.find((c) => c.categorie === edition.app.categorie)!.id} onClose={() => setEdition(null)} />
      )}
    </section>
  );
}

function ControleReglages() {
  const [reg, setReg] = useState<ReglagesControle | null>(null);
  const [etat, setEtat] = useState<EtatMoteur | null>(null);
  const [prep, setPrep] = useState<{ pct: number; statut: string } | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const verifier = (m: string) => void etatOllama(m).then(setEtat);
  useEffect(() => {
    void reglagesControle().then((r) => {
      setReg(r);
      verifier(r.modele);
    });
  }, []);
  if (!reg) return null;
  const save = async (r: ReglagesControle) => {
    setReg(r);
    await enregistrerReglagesControle(r);
  };
  return (
    <section className="card card-col">
      <h2 className="kicker">Contrôle · IA locale</h2>
      <p className="small muted">
        Contrôle tourne sur ton ordinateur : aucune donnée ne sort, aucun coût par utilisation. Les alertes sont calculées sans IA et restent actives dans tous les cas.
      </p>
      <div className="field">
        Moteur
        <div className="segmented" role="group" aria-label="Moteur" style={{ alignSelf: 'flex-start' }}>
          {(
            [
              ['auto', 'Modèle local si présent'],
              ['regles', 'Mode simple'],
              ['off', 'Désactivé'],
            ] as const
          ).map(([k, l]) => (
            <button key={k} aria-pressed={reg.moteur === k} onClick={() => void save({ ...reg, moteur: k })}>
              {l}
            </button>
          ))}
        </div>
      </div>
      <div className="form-grid">
        <Field label="Modèle" hint="Un petit modèle ouvert de 3 à 4 milliards de paramètres (8 Go de mémoire conseillés).">
          <input className="input" value={reg.modele} onChange={(e) => setReg({ ...reg, modele: e.target.value })} onBlur={() => { void save(reg); verifier(reg.modele); }} />
        </Field>
      </div>
      <div className="inline">
        <span className={`tag${etat?.pret ? ' soft' : etat?.disponible ? '' : ' outline'}`}>
          {etat === null ? 'Vérification…' : etat.pret ? `Prêt · ${etat.modele}` : etat.disponible ? 'Ollama détecté · modèle absent' : 'Ollama non détecté'}
        </span>
        <button className="btn btn-sm" onClick={() => verifier(reg.modele)}>
          Vérifier
        </button>
        {etat?.disponible && !etat.pret && !prep && (
          <button
            className="btn btn-sm btn-soft"
            onClick={async () => {
              setErreur(null);
              setPrep({ pct: 0, statut: 'démarrage' });
              try {
                await prepareModele(reg.modele, (pct, statut) => setPrep({ pct, statut }));
                setPrep(null);
                verifier(reg.modele);
              } catch (e) {
                setPrep(null);
                setErreur((e as Error).message);
              }
            }}
          >
            Préparer Contrôle (2 à 3 Go)
          </button>
        )}
      </div>
      {prep && (
        <div className="stack-sm">
          <p className="small strong">Contrôle se prépare… {prep.pct} %</p>
          <Gauge pct={prep.pct} label="Téléchargement du modèle" />
          <p className="tiny muted">{prep.statut}</p>
        </div>
      )}
      {erreur && <p className="field-error">{erreur}</p>}
      {etat && !etat.disponible && (
        <p className="small muted">
          Pour des briefings rédigés par un modèle : installe Ollama (ollama.com), puis reviens ici et clique sur « Préparer Contrôle ». Modèle conseillé : {MODELE_DEFAUT}. Sans modèle, Contrôle rédige avec des règles fiables.
        </p>
      )}
    </section>
  );
}

/** Le mot de passe est redemandé : c'est lui qui chiffre la capture. */
function ExporterCapture({ onClose }: { onClose: () => void }) {
  const { toast } = useUi();
  const [mdp, setMdp] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [occupe, setOccupe] = useState(false);
  async function ok() {
    setErreur(null);
    setOccupe(true);
    try {
      const n = await telechargerCapture(mdp);
      toast({ message: `Capture prête : ${n} éléments dans un fichier .capsule, rangé dans tes Téléchargements.`, son: 'succes' });
      onClose();
    } catch (e) {
      setErreur((e as Error).message);
      setOccupe(false);
    }
  }
  return (
    <Modal
      titre="Exporter une capture"
      kicker="Pour un autre ordinateur"
      onClose={onClose}
      actions={
        <>
          <button className="btn" onClick={onClose}>
            Annuler
          </button>
          <button className="btn btn-primary" disabled={occupe || !mdp} onClick={() => void ok()}>
            {occupe ? 'Préparation…' : 'Exporter'}
          </button>
        </>
      }
    >
      <Field label="Ton mot de passe" hint="Il chiffre le fichier. Sur l’autre ordinateur, c’est le même qui l’ouvrira." error={erreur}>
        <input className="input" type="password" autoComplete="current-password" value={mdp} onChange={(e) => setMdp(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && mdp && void ok()} />
      </Field>
    </Modal>
  );
}

/** Sauvegarde automatique : le dossier, la date de la dernière copie, et un bouton pour en faire une tout de suite. */
function Sauvegarde() {
  const { sauvegarde: r, recharger } = useNoyau();
  const { toast } = useUi();
  const [busy, setBusy] = useState(false);
  const agir = async (f: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    try {
      const res = await f();
      if (res !== null) toast({ message: ok, son: 'succes' });
    } catch (e) {
      toast({ message: e instanceof Error ? e.message : 'Sauvegarde impossible.' });
    } finally {
      setBusy(false);
      await recharger();
    }
  };
  return (
    <section className="card card-col" data-visite="sauvegarde">
      <h2 className="kicker">Sauvegarde automatique</h2>
      <p className="small muted">
        Chaque jour, à l’ouverture, Capsule range une copie chiffrée par ton mot de passe dans le dossier de ton choix, et garde les {r.garder} dernières. Sur un autre
        ordinateur, « Charger une capture » la remet en place.
      </p>
      {!sauvegardeDispo ? (
        <p className="small muted">Disponible dans l’app de bureau. Ici, utilise « Exporter une capture » juste en dessous.</p>
      ) : (
        <>
          <div className="row">
            <span className="grow small">
              <span className="strong">Dossier</span> · {r.dossier ?? 'pas encore choisi'}
            </span>
          </div>
          <div className="row">
            <span className="grow small">
              <span className="strong">Dernière sauvegarde</span> · {r.derniere ? fmtRelatif(r.derniere) : 'jamais'}
            </span>
          </div>
          {r.erreur && <p className="small alerte-text">{r.erreur}</p>}
          <div className="inline">
            <button className={`btn${r.dossier ? '' : ' btn-primary'}`} disabled={busy} onClick={() => void agir(configurerSauvegarde, 'Dossier choisi. Première sauvegarde faite.')}>
              <Icon name="dossier" size={16} />
              {r.dossier ? 'Changer de dossier' : 'Choisir un dossier'}
            </button>
            {r.dossier && (
              <button className="btn" disabled={busy} onClick={() => void agir(sauvegarderMaintenant, 'Sauvegarde faite.')}>
                <Icon name="synchro" size={16} />
                Sauvegarder maintenant
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}

function Donnees() {
  const { recharger, apps } = useNoyau();
  const { toast } = useUi();
  const { signOut } = useSession();
  const [exemple, setExemple] = useState<boolean | null>(null);
  const [suppr, setSuppr] = useState(false);
  const [politique, setPolitique] = useState(false);
  const [capture, setCapture] = useState(false);
  const [importer, setImporter] = useState(false);
  const exporter = useExportProjet();
  useEffect(() => {
    void aExemple().then(setExemple);
  }, []);
  return (
    <>
      <section className="card card-col">
        <h2 className="kicker">Données et confidentialité</h2>
        <p className="small muted">
          Ton Noyau est stocké sur cet ordinateur, chiffré par ton mot de passe {isTauri ? '(SQLCipher)' : '(AES-GCM, mode navigateur)'}. Les jetons des connecteurs sont dans le {isTauri ? 'trousseau du système' : 'coffre chiffré de la base'}.
        </p>
        <div className="inline">
          <button
            className="btn"
            onClick={async () => {
              const n = await exporterDonnees();
              toast({ message: `Export prêt : ${n} éléments dans un fichier JSON.` });
            }}
          >
            <Icon name="telecharger" size={16} />
            Exporter toutes mes données
          </button>
          <button className="btn btn-ghost" onClick={() => setPolitique(true)}>
            Politique de confidentialité
          </button>
        </div>
      </section>
      <section className="card card-col">
        <h2 className="kicker">Déménager · importer et exporter tes projets</h2>
        <p className="small muted">
          Importe une fois un export Notion (CSV et pages .md), Trello (JSON) ou un CSV : tâches, notes et personnes deviennent un projet. À l’inverse, tes tâches sortent en CSV et tes notes en Markdown, que l’import relit sans perte.
        </p>
        <div className="inline">
          <button className="btn" onClick={() => setImporter(true)}>
            <Icon name="telecharger" size={16} />
            Importer un projet
          </button>
          <button className="btn btn-ghost" onClick={() => exporter.taches()}>
            Tâches en CSV
          </button>
          <button className="btn btn-ghost" onClick={() => exporter.notes()}>
            Notes en Markdown
          </button>
        </div>
      </section>
      {importer && <ImporterProjet onClose={() => setImporter(false)} />}
      <Sauvegarde />
      <section className="card card-col">
        <h2 className="kicker">Changer d’ordinateur</h2>
        <p className="small muted">
          Une capture, c’est toute ta Capsule dans un seul fichier chiffré par ton mot de passe. Sur l’autre ordinateur, installe Capsule, puis « Charger une capture » sur
          l’écran de connexion. Les apps connectées (agenda, Notion, GitHub) seront à reconnecter, et les projets partagés à rejoindre de nouveau.
        </p>
        <button className="btn" style={{ alignSelf: 'flex-start' }} onClick={() => setCapture(true)}>
          <Icon name="telecharger" size={16} />
          Exporter une capture
        </button>
      </section>
      {capture && <ExporterCapture onClose={() => setCapture(false)} />}
      <section className="card card-col">
        <h2 className="kicker">Exemple</h2>
        <p className="small muted">Un étudiant porteur de projet, pour découvrir Capsule. Il se retire d’un clic, sans toucher à tes données.</p>
        {exemple !== null && (
          <button
            className="btn"
            style={{ alignSelf: 'flex-start' }}
            onClick={async () => {
              if (exemple) await retirerExemple();
              else await chargerExemple();
              setExemple(!exemple);
              await recharger();
            }}
          >
            {exemple ? 'Retirer l’exemple' : 'Charger l’exemple'}
          </button>
        )}
      </section>
      <section className="card card-col" style={{ borderColor: 'var(--alerte)' }}>
        <h2 className="kicker alerte-text">Supprimer mon compte</h2>
        <p className="small muted">Efface la base locale, tes réglages et tous les jetons d’accès de cet ordinateur. Rien n’est touché dans tes outils d’origine.</p>
        <button className="btn btn-danger" style={{ alignSelf: 'flex-start' }} onClick={() => setSuppr(true)}>
          Supprimer mon compte
        </button>
      </section>
      {suppr && (
        <SupprimerCompte
          onClose={() => setSuppr(false)}
          onDone={async () => {
            for (const a of apps) await deleteAppSecrets(a.id, connecteur(a.connecteur)?.champs.map((c) => c.id) ?? []);
            await deleteAccount();
            signOut();
          }}
        />
      )}
      {politique && <Confidentialite onClose={() => setPolitique(false)} />}
    </>
  );
}

function SupprimerCompte({ onClose, onDone }: { onClose: () => void; onDone: () => Promise<void> }) {
  const [txt, setTxt] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <Modal
      titre="Supprimer mon compte"
      kicker="Action définitive"
      onClose={onClose}
      actions={
        <>
          <button className="btn" onClick={onClose}>
            Garder mon compte
          </button>
          <button
            className="btn btn-danger"
            disabled={txt !== 'SUPPRIMER' || busy}
            onClick={async () => {
              setBusy(true);
              await onDone();
            }}
          >
            Supprimer définitivement
          </button>
        </>
      }
    >
      <p>Toute ta capsule ({getCurrentUser()?.email}) sera effacée de cet ordinateur. Pense à exporter tes données avant.</p>
      <Field label="Tape SUPPRIMER pour confirmer">
        <input className="input" value={txt} onChange={(e) => setTxt(e.target.value)} autoComplete="off" />
      </Field>
    </Modal>
  );
}

function Raccourcis() {
  const lignes: [string, string][] = [
    [`${MOD} 1`, 'Aujourd’hui'],
    [`${MOD} 2`, 'Constellations · tes projets'],
    [`${MOD} K`, 'Ouvrir le Menu (aussi au centre du dock)'],
    [`${MOD} J`, 'Basculer Nuit / Jour'],
    ['Échap', 'Fermer un panneau'],
  ];
  return (
    <section className="card card-col" style={{ gap: 0 }}>
      <h2 className="kicker" style={{ marginBottom: 8 }}>
        Raccourcis clavier
      </h2>
      {lignes.map(([k, l]) => (
        <div key={k} className="row">
          <span className="grow">{l}</span>
          <span className="inline" style={{ gap: 4 }}>
            {k.split(' ').map((x) => (
              <kbd key={x} className="kbd-key">
                {x}
              </kbd>
            ))}
          </span>
        </div>
      ))}
    </section>
  );
}

function APropos() {
  const [etat, setEtat] = useState<string | null>(null);
  const [maj, setMaj] = useState<MiseAJour | null>(null);
  const [pct, setPct] = useState<number | null>(null);
  return (
    <section className="card card-col">
      <h2 className="kicker">À propos</h2>
      <p className="display display-md">Capsule v{__APP_VERSION__}</p>
      {isTauri && (
        <div className="inline">
          {maj ? (
            <button
              className="btn btn-primary"
              onClick={() => {
                setEtat('Téléchargement… Capsule redémarre ensuite.');
                void maj.installer(setPct).catch((e) => setEtat(`Mise à jour impossible : ${(e as Error).message ?? e}`));
              }}
            >
              Installer la version {maj.version}
            </button>
          ) : (
            <button
              className="btn"
              onClick={async () => {
                setEtat('Recherche…');
                try {
                  const m = await chercherMiseAJour();
                  setMaj(m);
                  setEtat(m ? `La version ${m.version} est disponible.` : 'Tu as la dernière version.');
                } catch (e) {
                  setEtat(`Recherche impossible : ${(e as Error).message ?? e}`);
                }
              }}
            >
              Rechercher une mise à jour
            </button>
          )}
          {etat && <span className="small muted">{etat}{pct !== null ? ` ${pct} %` : ''}</span>}
        </div>
      )}
      <p className="muted">Tous tes outils dans un seul espace, reliés entre eux. Local d’abord, prêt pour le serveur.</p>
      <p className="small muted">
        {isTauri ? 'App de bureau (Tauri 2, cœur Rust, SQLCipher).' : 'Mode navigateur (développement) : base sql.js chiffrée dans IndexedDB.'} Police Inter, licence SIL OFL.
      </p>
    </section>
  );
}
