import { jouer } from '../lib/sons';
import { useEffect, useState, type FormEvent } from 'react';
import { Icon } from '../brand/icons';
import { Symbole } from '../brand/Logo';
import { BarreFenetre } from '../ui/kit';
import { AuthError, dernierEmail, listProfils, signIn, signUp } from '../core/auth';
import { chargerCapture, lireCapture } from '../core/capture';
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
  const [entete, setEntete] = useState<{ prenom: string; email: string; cree_le: string } | null>(null);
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
              Capsule de <b>{entete.prenom}</b> ({entete.email}), capturée le {new Date(entete.cree_le).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}.
            </p>
            <label className="field">
              Mot de passe de cette capsule
              <input className="input" type="password" autoFocus value={mdp} onChange={(e) => setMdp(e.target.value)} required />
            </label>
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
          <button className="btn btn-primary" disabled={!entete || !mdp || occupe}>
            {occupe ? 'Ouverture…' : 'Ouvrir ma capsule'}
          </button>
        </div>
      </form>
    </div>
  );
}

export function Login({ onDone, toSignup }: { onDone: (u: User) => void; toSignup: () => void }) {
  const profils = listProfils();
  const [email, setEmail] = useState(dernierEmail() || profils[0]?.email || '');
  const [password, setPassword] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [ouvert, setOuvert] = useState(false);
  const [capture, setCapture] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    setBusy(true);
    try {
      const u = await signIn(email, password);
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
      <form className={`auth-pill${ouvert ? ' ouvert' : ''}`} onSubmit={submit} aria-label="Connexion">
        <Symbole size={88} ink="#F4F4EF" className={ouvert ? '' : 'respire'} ouvert={ouvert} />
        <h1 className="display" style={{ fontSize: 44, marginTop: 12, letterSpacing: '0.02em' }}>
          CAPSULE
        </h1>
        <p className="muted" style={{ marginBottom: 10 }}>
          {profils.length ? 'Bon retour.' : 'Aucune capsule sur cet ordinateur.'}
        </p>
        <label className="field" style={{ width: '100%' }}>
          E-mail
          <input className="input" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="field" style={{ width: '100%' }}>
          Mot de passe
          <input
            className="input"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoFocus={!!email}
          />
        </label>
        {erreur && (
          <p className="field-error" role="alert" style={{ textAlign: 'center' }}>
            {erreur}
          </p>
        )}
        <button className="btn btn-primary btn-lg btn-block" style={{ marginTop: 8 }} disabled={busy}>
          {busy && !ouvert ? 'Ouverture…' : 'Ouvrir'}
        </button>
        <button type="button" className="btn btn-ghost" style={{ color: '#9BA19D' }} onClick={toSignup}>
          Pas encore de compte ? <span className="vt strong">Créer ma capsule</span>
        </button>
      </form>
      <button type="button" className="btn btn-ghost auth-capture" onClick={() => setCapture(true)}>
        <Icon name="telecharger" size={15} /> Charger une capture
      </button>
      {capture && <ChargerCapture onDone={onDone} onClose={() => setCapture(false)} />}
    </div>
  );
}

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
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [profils, setProfils] = useState<ProfilId[]>(['etudiant', 'freelance']);
  const [autre, setAutre] = useState('');
  const [age, setAge] = useState(false);
  const [consent, setConsent] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [politique, setPolitique] = useState(false);
  const [capture, setCapture] = useState(false);

  const toggle = (p: ProfilId) => setProfils((ps) => (ps.includes(p) ? ps.filter((x) => x !== p) : [...ps, p]));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    if (!age) return setErreur('Capsule est réservée aux 15 ans et plus.');
    if (!consent) return setErreur('Accepte la politique de confidentialité pour continuer.');
    setBusy(true);
    try {
      const u = await signUp({ prenom, email, password, profils, autre });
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
              Deux minutes, et tout ton travail au même endroit.
            </p>
          </div>
        </div>
        <div className="form-grid">
          <label className="field">
            Prénom
            <input className="input" autoComplete="given-name" value={prenom} onChange={(e) => setPrenom(e.target.value)} required autoFocus />
          </label>
          <label className="field">
            E-mail
            <input
              className="input"
              type="email"
              autoComplete="email"
              placeholder="toi@exemple.fr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
        </div>
        <label className="field">
          Mot de passe
          <input
            className="input"
            type="password"
            autoComplete="new-password"
            placeholder="8 caractères minimum"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <span className="field-hint">Il chiffre ta base locale. Sans lui, personne ne peut la lire, pas même Capsule.</span>
        </label>
        <fieldset style={{ border: 0, margin: '6px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <legend className="kicker" style={{ padding: 0, marginBottom: 10, fontSize: 11 }}>
            Tu es… (plusieurs choix possibles)
          </legend>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 10 }}>
            {PROFILS.map((p) => (
              <label key={p.id} className="choix">
                <input type="checkbox" checked={profils.includes(p.id)} onChange={() => toggle(p.id)} />
                <span>
                  <span className="choix-label">{p.label}</span>
                  <span className="tiny muted">{p.desc}</span>
                </span>
              </label>
            ))}
          </div>
          {profils.includes('autre') && (
            <label className="field">
              Précise
              <input className="input" placeholder="Ex. : créateur de contenu, coach, bénévole…" value={autre} onChange={(e) => setAutre(e.target.value)} />
            </label>
          )}
          <p className="small muted">Chaque choix installe ses apps, un premier objectif et un filtre pour trier tes projets. Tu pourras en ajouter plus tard.</p>
        </fieldset>
        <label className="check">
          <input type="checkbox" checked={age} onChange={(e) => setAge(e.target.checked)} />
          J’ai 15 ans ou plus.
        </label>
        <label className="check">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>
            J’accepte la{' '}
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
        {toLogin && (
          <button type="button" className="btn btn-ghost" style={{ color: '#9BA19D' }} onClick={toLogin}>
            Déjà une capsule ? <span className="vt strong">Se connecter</span>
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
