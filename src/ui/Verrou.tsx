import { useState } from 'react';
import { Icon } from '../brand/icons';
import { AuthError, definirMotDePasse } from '../core/auth';
import { Field, Modal } from './kit';

/**
 * Verrouiller sa capsule : choisir un mot de passe, puis noter la clé de secours.
 * Sert aussi à changer de mot de passe (après un oubli, par exemple).
 */
export function ChoisirMotDePasse({
  titre = 'Verrouiller ma capsule',
  kicker = 'Mot de passe',
  intro = 'Capsule te le demandera à chaque ouverture. Sans lui, personne ne peut lire tes données.',
  onClose,
  onDone,
}: {
  titre?: string;
  kicker?: string;
  intro?: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const [mdp, setMdp] = useState('');
  const [encore, setEncore] = useState('');
  const [code, setCode] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copie, setCopie] = useState(false);

  async function valider() {
    setErreur(null);
    if (mdp.length < 8) return setErreur('8 caractères minimum.');
    if (mdp !== encore) return setErreur('Les deux mots de passe sont différents.');
    setBusy(true);
    try {
      setCode(await definirMotDePasse(mdp));
    } catch (e) {
      setErreur(e instanceof AuthError ? e.message : (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (code)
    return (
      <Modal
        titre="Ta clé de secours"
        kicker="À garder"
        onClose={onDone}
        actions={
          <button className="btn btn-primary" onClick={onDone}>
            C’est noté
          </button>
        }
      >
        <p>Si tu oublies ton mot de passe, cette clé ouvre ta capsule. Note-la sur papier ou dans un endroit sûr. Elle ne s’affichera plus.</p>
        <p className="cle-secours" aria-label="Clé de secours">
          {code}
        </p>
        <button
          className="btn btn-sm"
          style={{ alignSelf: 'flex-start' }}
          onClick={() => {
            void navigator.clipboard?.writeText(code).then(() => setCopie(true));
          }}
        >
          <Icon name={copie ? 'check' : 'document'} size={14} />
          {copie ? 'Copiée' : 'Copier'}
        </button>
      </Modal>
    );

  return (
    <Modal
      titre={titre}
      kicker={kicker}
      onClose={onClose}
      actions={
        <>
          <button className="btn" onClick={onClose}>
            Annuler
          </button>
          <button className="btn btn-primary" disabled={busy || !mdp || !encore} onClick={() => void valider()}>
            {busy ? 'Un instant…' : 'Continuer'}
          </button>
        </>
      }
    >
      <p className="muted">{intro}</p>
      <Field label="Mot de passe" error={erreur}>
        <input className="input" type="password" autoComplete="new-password" placeholder="8 caractères minimum" value={mdp} onChange={(e) => setMdp(e.target.value)} />
      </Field>
      <Field label="Encore une fois">
        <input
          className="input"
          type="password"
          autoComplete="new-password"
          value={encore}
          onChange={(e) => setEncore(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && void valider()}
        />
      </Field>
    </Modal>
  );
}
