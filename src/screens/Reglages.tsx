import { activerSons, sonsActifs } from '../lib/sons';
import { TitreAide } from '../ui/Aide';
import { useEffect, useState } from 'react';
import { Icon } from '../brand/icons';
import { deleteAccount, estVerrouille, getCurrentUser, profilCourant, retirerMotDePasse } from '../core/auth';
import { ChoisirMotDePasse } from '../ui/Verrou';
import { DonnerAvis } from '../ui/Avis';
import { PROFILS } from '../core/catalogue';
import { CONNECTEURS, connecteur } from '../core/connecteurs';
import { enregistrerReglagesControle, reglagesControle, type ReglagesControle } from '../core/controle';
import { MODELES, etatOllama, prepareModele, type EtatMoteur } from '../core/controle/ollama';
import { aExemple, chargerExemple, retirerExemple } from '../core/demo';
import type { App, EspaceType } from '../core/models';
import { deleteAppSecrets } from '../core/secrets';
import { exporterDonnees } from '../core/export';
import { ImporterProjet, useExportProjet } from './projets/importer';
import { telechargerCapture } from '../core/capture';
import { configurerSauvegarde, disponible as sauvegardeDispo, sauvegarderMaintenant } from '../core/sauvegarde';
import { insert, remove, update } from '../core/repo';
import { fmtRelatif } from '../lib/dates';
import { MOD, isTauri, openExternal } from '../platform';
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
        <TitreAide niveau="h2" className="titre-carte" titre="Pour les tests" aide={"Calculé sur cet ordinateur, rien n’est envoyé."} />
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
          {section === 'profil' && (
            <>
              <Profil />
              <Verrouillage />
            </>
          )}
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
      </div>
      <div className="inline" style={{ justifyContent: 'space-between' }}>
        <div className="inline">
          <span className="strong">Thème</span>
          <ThemeSwitch />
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
        Petits sons de l’interface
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
    </div>
  );
}

/** Les outils sortis du premier plan, et la visite guidée. */
function Outils() {
  const { aller, lancerVisite } = useUi();
  return (
    <>
      <section className="card card-col">
        <TitreAide niveau="h2" className="kicker" titre="Outils" aide={"Ils ne sont plus dans le dock, mais rien n’a bougé à l’intérieur. Tu les retrouves aussi dans le Menu, au centre du dock."} />
        <div className="menu-pills">
          {OUTILS_CAPSULE.map((o) => (
            <button key={o.vue} className="menu-pill" onClick={() => aller(o.vue)}>
              <Icon name={o.icone} size={18} />
              <span>
                <span className="strong">{o.nom}</span>
              </span>
            </button>
          ))}
        </div>
      </section>
      <section className="card card-col">
        <TitreAide niveau="h2" className="kicker" titre="Visite guidée" aide={"Une minute pour revoir où se trouve chaque chose."} />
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
      <TitreAide niveau="h2" className="kicker" titre="Filtre des projets" aide={"Tes anciens Espaces sont devenus ce filtre, en haut de Constellations : il trie tes projets (Études, Perso…). Aujourd’hui montre toujours tout."} />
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
      <TitreAide niveau="h2" className="kicker" titre="Apps" aide={"Tu gardes la main sur toutes tes apps, y compris celles installées par défaut. Supprimer une app dans Capsule n’efface rien chez elle."} />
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
  const [autre, setAutre] = useState(false);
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
    verifier(r.modele);
  };
  const installe = (m: string) => !!etat?.modeles.some((x) => x === m || x === `${m}:latest`);
  const preparer = async (m: string) => {
    setErreur(null);
    setPrep({ pct: 0, statut: 'démarrage' });
    try {
      await save({ ...reg, modele: m });
      await prepareModele(m, (pct, statut) => setPrep({ pct, statut }));
      setPrep(null);
      verifier(m);
    } catch (e) {
      setPrep(null);
      setErreur((e as Error).message);
    }
  };
  return (
    <section className="card card-col">
      <TitreAide niveau="h2" className="kicker" titre="Contrôle · IA locale" aide={"Contrôle tourne sur ton ordinateur : aucune donnée ne sort, aucun coût par utilisation. Sans IA locale, il répond en mode simple. Les alertes marchent dans tous les cas."} />
      <div className="field">
        Moteur
        <div className="segmented" role="group" aria-label="Moteur" style={{ alignSelf: 'flex-start' }}>
          {(
            [
              ['auto', 'IA locale si présente'],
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
      <div className="inline">
        <span className={`tag${etat?.pret ? ' soft' : etat?.disponible ? '' : ' outline'}`}>
          {etat === null ? 'Vérification…' : etat.utilise ? `Prêt · ${etat.utilise}` : etat.disponible ? 'Ollama détecté · aucun modèle' : 'Ollama non détecté'}
        </span>
        <button className="btn btn-sm" onClick={() => verifier(reg.modele)}>
          Vérifier
        </button>
      </div>
      {etat && !etat.disponible && (
        <div className="stack-sm">
          <p className="small">L’IA locale passe par Ollama, un logiciel gratuit. Installe-le, puis reviens ici et clique sur Vérifier.</p>
          <button className="btn btn-primary" style={{ alignSelf: 'flex-start' }} onClick={() => void openExternal('https://ollama.com/download')}>
            <Icon name="externe" size={16} />
            Installer Ollama
          </button>
        </div>
      )}
      {etat?.disponible && (
        <div className="field">
          Modèle
          <div className="stack-sm">
            {MODELES.map((m) => (
              <div key={m.id} className="row" style={{ gap: 10 }}>
                <span className="grow">
                  <span className="strong">{m.nom}</span>
                  <span className="small muted">
                    {' '}
                    · {m.id} · {m.poids}, {m.memoire}
                  </span>
                </span>
                {installe(m.id) ? (
                  reg.modele === m.id ? (
                    <span className="tag soft">Choisi</span>
                  ) : (
                    <button className="btn btn-sm" onClick={() => void save({ ...reg, modele: m.id })}>
                      Choisir
                    </button>
                  )
                ) : (
                  <button className="btn btn-sm btn-soft" disabled={!!prep} onClick={() => void preparer(m.id)}>
                    Télécharger
                  </button>
                )}
              </div>
            ))}
          </div>
          {!autre ? (
            <button className="btn-link small" style={{ alignSelf: 'flex-start' }} onClick={() => setAutre(true)}>
              Un autre modèle
            </button>
          ) : (
            <Field label="Nom du modèle Ollama" hint="Par exemple llama3.1:8b ou mistral. Capsule prend le meilleur modèle installé si celui-ci manque.">
              <input className="input" value={reg.modele} onChange={(e) => setReg({ ...reg, modele: e.target.value })} onBlur={() => void save(reg)} />
            </Field>
          )}
        </div>
      )}
      {prep && (
        <div className="stack-sm">
          <p className="small strong">Contrôle se prépare… {prep.pct} %</p>
          <Gauge pct={prep.pct} label="Téléchargement du modèle" />
          <p className="tiny muted">{prep.statut}</p>
        </div>
      )}
      {erreur && <p className="field-error">{erreur}</p>}
    </section>
  );
}

/** Verrouillage : un mot de passe facultatif, à ajouter, changer ou retirer. */
function Verrouillage() {
  const { toast } = useUi();
  const [, maj] = useState(0);
  const [choix, setChoix] = useState(false);
  const [retirer, setRetirer] = useState(false);
  const p = profilCourant();
  if (!p) return null;
  const verrouille = estVerrouille(p);
  return (
    <section className="card card-col">
      <TitreAide niveau="h2" className="kicker" titre="Verrouillage" aide={"Avec un mot de passe, Capsule le demande à chaque ouverture et tes données restent illisibles sans lui. Une clé de secours te permet de rentrer si tu l’oublies."} />
      <p className="small">
        {verrouille ? 'Ta capsule est verrouillée par un mot de passe.' : 'Ta capsule s’ouvre sans mot de passe. Quelqu’un qui utilise cet ordinateur peut l’ouvrir.'}
      </p>
      <div className="inline">
        <button className={`btn${verrouille ? '' : ' btn-primary'}`} onClick={() => setChoix(true)}>
          <Icon name="cadenas" size={16} />
          {verrouille ? 'Changer le mot de passe' : 'Choisir un mot de passe'}
        </button>
        {verrouille && (
          <button className="btn btn-ghost" onClick={() => setRetirer(true)}>
            Retirer le mot de passe
          </button>
        )}
      </div>
      {choix && (
        <ChoisirMotDePasse
          titre={verrouille ? 'Changer le mot de passe' : 'Verrouiller ma capsule'}
          onClose={() => setChoix(false)}
          onDone={() => {
            setChoix(false);
            maj((n) => n + 1);
            toast({ message: 'Mot de passe enregistré.', son: 'succes' });
          }}
        />
      )}
      {retirer && (
        <Modal
          titre="Retirer le mot de passe"
          onClose={() => setRetirer(false)}
          actions={
            <>
              <button className="btn" onClick={() => setRetirer(false)}>
                Garder
              </button>
              <button
                className="btn btn-danger"
                onClick={() => {
                  retirerMotDePasse();
                  setRetirer(false);
                  maj((n) => n + 1);
                  toast({ message: 'Ta capsule s’ouvre maintenant sans mot de passe.' });
                }}
              >
                Retirer
              </button>
            </>
          }
        >
          <p>Capsule s’ouvrira sans rien demander, et la clé de secours ne servira plus.</p>
        </Modal>
      )}
    </section>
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
      <TitreAide niveau="h2" className="kicker" titre="Sauvegarde automatique" aide={<>Chaque jour, à l’ouverture, Capsule range une copie chiffrée dans le dossier de ton choix, et garde les {r.garder} dernières. Sur un autre ordinateur, « Charger une capture » la remet en place.</>} />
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
        <TitreAide niveau="h2" className="kicker" titre="Données et confidentialité" aide={<>Ton Noyau est stocké sur cet ordinateur, chiffré {isTauri ? '(SQLCipher)' : '(AES-GCM, mode navigateur)'}. Les jetons des connecteurs sont dans le {isTauri ? 'trousseau du système' : 'coffre chiffré de la base'}.</>} />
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
        <TitreAide niveau="h2" className="kicker" titre="Déménager · importer et exporter tes projets" aide={"Importe une fois un export Notion (CSV et pages .md), Trello (JSON) ou un CSV : tâches, notes et personnes deviennent un projet. À l’inverse, tes tâches sortent en CSV et tes notes en Markdown, que l’import relit sans perte."} />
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
        <TitreAide niveau="h2" className="kicker" titre="Changer d’ordinateur" aide={"Une capture, c’est toute ta Capsule dans un seul fichier chiffré. Si ta capsule est verrouillée, il faudra son mot de passe pour l’ouvrir. Sur l’autre ordinateur, installe Capsule, puis « Charger une capture » sur l’écran de connexion. Les apps connectées (agenda, Notion, GitHub) seront à reconnecter, et les projets partagés à rejoindre de nouveau."} />
        <button
          className="btn"
          style={{ alignSelf: 'flex-start' }}
          disabled={capture}
          onClick={async () => {
            setCapture(true);
            try {
              const n = await telechargerCapture();
              toast({ message: `Capture prête : ${n} éléments dans un fichier .capsule, rangé dans tes Téléchargements.`, son: 'succes' });
            } catch (e) {
              toast({ message: (e as Error).message });
            } finally {
              setCapture(false);
            }
          }}
        >
          <Icon name="telecharger" size={16} />
          Exporter une capture
        </button>
      </section>
      <section className="card card-col">
        <TitreAide niveau="h2" className="kicker" titre="Exemple" aide={"Un étudiant porteur de projet, pour découvrir Capsule. Il se retire d’un clic, sans toucher à tes données."} />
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
        <TitreAide niveau="h2" className="kicker alerte-text" titre="Supprimer mon compte" aide={"Efface la base locale, tes réglages et tous les jetons d’accès de cet ordinateur. Rien n’est touché dans tes outils d’origine."} />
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
      <p>Toute la capsule de {getCurrentUser()?.prenom} sera effacée de cet ordinateur. Pense à exporter tes données avant.</p>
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
  const [avis, setAvis] = useState(false);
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
      <button className="btn" style={{ alignSelf: 'flex-start' }} onClick={() => setAvis(true)}>
        <Icon name="messagerie" size={16} />
        Donner mon avis
      </button>
      {avis && <DonnerAvis onClose={() => setAvis(false)} />}
      <p className="muted">Tous tes outils dans un seul espace, reliés entre eux. Local d’abord, prêt pour le serveur.</p>
      <p className="small muted">
        {isTauri ? 'App de bureau (Tauri 2, cœur Rust, SQLCipher).' : 'Mode navigateur (développement) : base sql.js chiffrée dans IndexedDB.'} Police Inter, licence SIL OFL.
      </p>
    </section>
  );
}
