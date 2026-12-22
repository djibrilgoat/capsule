import { jouer } from '../lib/sons';
import { useEffect, useState, type FormEvent } from 'react';
import { Icon } from '../brand/icons';
import { Symbole } from '../brand/Logo';
import { BarreFenetre } from '../ui/kit';
import { Aide } from '../ui/Aide';
import { AuthError, dernierProfil, estVerrouille, listProfils, ouvrir as ouvrirCapsule, ouvrirAvecSecours, signUp } from '../core/auth';
import { captureVerrouillee, chargerCapture, lireCapture, type Capture } from '../core/capture';
import { PROFILS } from '../core/catalogue';
import type { ProfilId, User } from '../core/models';
import { creerEspaces } from '../core/onboarding';
import { isTauri } from '../platform';
import { Confidentialite } from './Confidentialite';

function Horloge() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(t);
  }, []);
  const h = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const d = now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' }).replace('.', '');
  return <p className="auth-corner" style={{ left: 32, top: 28 }}>{`${h} · ${d}`}</p>;
}

function Coins() {
  return (
    <>
      <Horloge />
      <p className="auth-corner" style={{ right: 32, top: 28 }}>
        Privé par défaut
      </p>
      <p className="auth-corner" style={{ left: 32, bottom: 28 }}>
        Capsule v{__APP_VERSION__}{isTauri ? '' : ' · navigateur'}
      </p>
    </>
  );
}

/** « Charger une capture » : la Capsule d'un autre ordinateur, avec son mot de passe. */
function ChargerCapture({ onDone, onClose }: { onDone: (u: User) => void; onClose: () => void }) {
  const [texte, setTexte] = useState<string | null>(null);
  const [entete, setEntete] = useState<Capture | null>(null);
  const [mdp, setMdp] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [occupe, setOccupe] = useState(false);

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [onClose]);

  async function choisir(f: File | undefined) {
    if (!f) return;
    setErreur(null);
    const t = await f.text();
    try {
      setEntete(lireCapture(t));
      setTexte(t);
    } catch (e) {
      setErreur((e as Error).message);
      setTexte(null);
      setEntete(null);
    }
  }

  async function ouvrir(e: FormEvent) {
    e.preventDefault();
    if (!texte) return;
    setErreur(null);
    setOccupe(true);
    try {
      const u = await chargerCapture(texte, mdp);
      jouer('ouverture');
      onDone(u);
    } catch (err) {
      setErreur((err as Error).message);
      setOccupe(false);
    }
  }

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal" role="dialog" aria-modal="true" aria-labelledby="t-capture" onSubmit={ouvrir}>
        <div className="modal-head">
          <div>
            <p className="kicker">Depuis un autre ordinateur</p>
            <h2 id="t-capture" className="display display-md" style={{ marginTop: 6 }}>
              Charger une capture
            </h2>
          </div>
          <button type="button" className="icon-btn sm" aria-label="Fermer" onClick={onClose}>
            <Icon name="fermer" size={16} />
          </button>
        </div>
        <p className="small muted">Sur l’ancien ordinateur : Réglages, puis Changer d’ordinateur, puis Exporter une capture. Choisis ici le fichier .capsule.</p>
        <label className="btn" style={{ alignSelf: 'flex-start', cursor: 'pointer' }}>
          <Icon name="dossier" size={16} /> {entete ? 'Choisir un autre fichier' : 'Choisir le fichier'}
          <input type="file" accept=".capsule,application/json,application/octet-stream" hidden onChange={(e) => void choisir(e.target.files?.[0])} />
        </label>
        {entete && (
          <>
            <p className="small">
              Capsule de <b>{entete.prenom}</b>, capturée le {new Date(entete.cree_le).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}.
            </p>
            {captureVerrouillee(entete) && (
              <label className="field">
                Mot de passe de cette capsule
                <input className="input" type="password" autoFocus value={mdp} onChange={(e) => setMdp(e.target.value)} required />
              </label>
            )}
          </>
        )}
        {erreur && (
          <p className="field-error" role="alert">
            {erreur}
          </p>
        )}
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>
            Annuler
          </button>
          <button className="btn btn-primary" disabled={!entete || (captureVerrouillee(entete) && !mdp) || occupe}>
            {occupe ? 'Ouverture…' : 'Ouvrir ma capsule'}
          </button>
        </div>
      </form>
    </div>
  );
}

/** L'accueil quand Capsule est fermée : on choisit sa capsule. Le mot de passe n'est demandé que si elle est verrouillée. */
export function Login({ onDone, toSignup }: { onDone: (u: User) => void; toSignup: () => void }) {
  const profils = listProfils();
  const [id, setId] = useState(dernierProfil() && profils.some((p) => p.id === dernierProfil()) ? dernierProfil() : profils[0]?.id ?? '');
  const [password, setPassword] = useState('');
  const [secours, setSecours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [ouvert, setOuvert] = useState(false);
  const [capture, setCapture] = useState(false);
  const profil = profils.find((p) => p.id === id);
  const verrouille = profil ? estVerrouille(profil) : false;

  async function submit(e?: FormEvent) {
    e?.preventDefault();
    if (!profil) return;
    setErreur(null);
    setBusy(true);
    try {
      const u = secours ? await ouvrirAvecSecours(profil.id, password) : await ouvrirCapsule(profil.id, password);
      if (secours) sessionStorage.setItem('capsule.nouveauMotDePasse', '1');
      jouer('ouverture');
      // La gélule s'ouvre (400 ms) avant d'entrer.
      setOuvert(true);
      setTimeout(() => onDone(u), 420);
    } catch (err) {
      setErreur(err instanceof AuthError ? err.message : `Ouverture impossible : ${(err as Error).message}`);
      setBusy(false);
    }
  }

  return (
    <div className="auth" data-theme="nuit">
      <BarreFenetre />
      <Coins />
      <form className={`auth-pill${ouvert ? ' ouvert' : ''}`} onSubmit={submit} aria-label="Ouvrir Capsule">
        <Symbole size={88} ink="#F4F4EF" className={ouvert ? '' : 'respire'} ouvert={ouvert} />
        <h1 className="display display-caps" style={{ fontSize: 44, marginTop: 12, letterSpacing: '0.04em' }} aria-label="Capsule">
          CAPSULE
        </h1>
        <p className="muted" style={{ marginBottom: 10 }}>
          {profils.length ? (profil ? `Bon retour, ${profil.prenom}.` : 'Bon retour.') : 'Aucune capsule sur cet ordinateur.'}
        </p>
        {profils.length > 1 && (
          <div className="choix-ligne" role="group" aria-label="Choisir ta capsule" style={{ justifyContent: 'center' }}>
            {profils.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`chip${p.id === id ? ' actif' : ''}`}
                aria-pressed={p.id === id}
                onClick={() => {
                  setId(p.id);
                  setPassword('');
                  setSecours(false);
                  setErreur(null);
                }}
              >
                {estVerrouille(p) && <Icon name="cadenas" size={13} />}
                {p.prenom}
              </button>
            ))}
          </div>
        )}
        {verrouille && (
          <label className="field" style={{ width: '100%' }}>
            {secours ? 'Clé de secours' : 'Mot de passe'}
            <input
              key={secours ? 'secours' : 'mdp'}
              className="input"
              type={secours ? 'text' : 'password'}
              autoComplete={secours ? 'off' : 'current-password'}
              placeholder={secours ? 'XXXX-XXXX-XXXX-XXXX-XXXX-XXXX' : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoFocus
            />
          </label>
        )}
        {erreur && (
          <p className="field-error" role="alert" style={{ textAlign: 'center' }}>
            {erreur}
          </p>
        )}
        {profil && (
          <button className="btn btn-primary btn-lg btn-block" style={{ marginTop: 8 }} disabled={busy}>
            {busy && !ouvert ? 'Ouverture…' : 'Ouvrir'}
          </button>
        )}
        {verrouille && profil?.secours && (
          <button
            type="button"
            className="btn btn-ghost"
            style={{ color: '#9BA19D' }}
            onClick={() => {
              setSecours(!secours);
              setPassword('');
              setErreur(null);
            }}
          >
            {secours ? 'J’ai retrouvé mon mot de passe' : 'Mot de passe oublié ?'}
          </button>
        )}
        <button type="button" className="btn btn-ghost" style={{ color: '#9BA19D' }} onClick={toSignup}>
          {profils.length ? 'Une autre personne ?' : 'Pas encore de capsule ?'} <span className="vt strong">Créer une capsule</span>
        </button>
      </form>
      <button type="button" className="btn btn-ghost auth-capture" onClick={() => setCapture(true)}>
        <Icon name="telecharger" size={15} /> Charger une capture
      </button>
      {capture && <ChargerCapture onDone={onDone} onClose={() => setCapture(false)} />}
    </div>
  );
}

/** Créer sa capsule : un prénom, ce qu'on fait en plus, et c'est parti. Pas d'e-mail, pas de mot de passe. */
export function Signup({
  onDone,
  toLogin,
  onCapture,
}: {
  onDone: (u: User, profils: ProfilId[]) => void;
  toLogin: (() => void) | null;
  onCapture?: (u: User) => void;
}) {
  const [prenom, setPrenom] = useState('');
  const [profils, setProfils] = useState<ProfilId[]>(['etudiant']);
  const [accord, setAccord] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [politique, setPolitique] = useState(false);
  const [capture, setCapture] = useState(false);

  // Étudiant porteur de projet : le statut de base, toujours gardé. Le reste s'ajoute.
  const toggle = (p: ProfilId) => setProfils((ps) => (ps.includes(p) ? ps.filter((x) => x !== p) : [...ps, p]));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    if (!accord) return setErreur('Coche la case pour continuer.');
    setBusy(true);
    try {
      const u = await signUp({ prenom, profils });
      jouer('ouverture');
      await creerEspaces(profils);
      onDone(u, profils);
    } catch (err) {
      setErreur(err instanceof AuthError ? err.message : `Création impossible : ${(err as Error).message}`);
      setBusy(false);
    }
  }

  return (
    <div className="auth" data-theme="nuit">
      <BarreFenetre />
      <Coins />
      <form className="auth-card" onSubmit={submit} aria-label="Créer ma capsule">
        <div className="inline" style={{ gap: 16, flexWrap: 'nowrap' }}>
          <Symbole size={64} ink="#F4F4EF" className="respire" />
          <div>
            <h1 className="display" style={{ fontSize: 40 }}>
              Crée ta capsule
            </h1>
            <p className="muted" style={{ marginTop: 6 }}>
              Ton prénom, et c’est parti.
            </p>
          </div>
        </div>
        <label className="field">
          Prénom
          <input className="input" autoComplete="given-name" value={prenom} onChange={(e) => setPrenom(e.target.value)} required autoFocus />
        </label>
        <fieldset style={{ border: 0, margin: '6px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <legend className="kicker" style={{ padding: 0, marginBottom: 10 }}>
            En plus de ton projet
            <Aide label="À quoi ça sert">Capsule prépare un espace pour chaque activité. Tu pourras changer plus tard.</Aide>
          </legend>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 10 }}>
            {PROFILS.filter((p) => p.id !== 'etudiant').map((p) => (
              <label key={p.id} className="choix">
                <input type="checkbox" checked={profils.includes(p.id)} onChange={() => toggle(p.id)} />
                <span className="choix-label">{p.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="check">
          <input type="checkbox" checked={accord} onChange={(e) => setAccord(e.target.checked)} />
          <span>
            J’ai 15 ans ou plus et j’accepte la{' '}
            <button type="button" className="btn-link" onClick={() => setPolitique(true)}>
              politique de confidentialité
            </button>
            .
          </span>
        </label>
        {erreur && (
          <p className="field-error" role="alert">
            {erreur}
          </p>
        )}
        <button className="btn btn-primary btn-lg" style={{ marginTop: 6 }} disabled={busy}>
          {busy ? 'Création…' : 'Créer ma capsule'}
        </button>
        <p className="tiny muted" style={{ textAlign: 'center' }}>
          Pas de mot de passe pour l’instant. Tu pourras verrouiller ta capsule quand tu veux.
        </p>
        {toLogin && (
          <button type="button" className="btn btn-ghost" style={{ color: '#9BA19D' }} onClick={toLogin}>
            Déjà une capsule ici ? <span className="vt strong">L’ouvrir</span>
          </button>
        )}
      </form>
      {politique && <Confidentialite onClose={() => setPolitique(false)} />}
      <button type="button" className="btn btn-ghost auth-capture" onClick={() => setCapture(true)}>
        <Icon name="telecharger" size={15} /> Déjà une capsule sur un autre ordinateur ? Charger une capture
      </button>
      {capture && onCapture && <ChargerCapture onDone={onCapture} onClose={() => setCapture(false)} />}
    </div>
  );
}
