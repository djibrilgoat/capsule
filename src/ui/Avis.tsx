import { useState } from 'react';
import { SERVEUR_PARTAGE } from '../core/partage';
import { httpFetch, isTauri } from '../platform';
import { Modal } from './kit';
import { useUi } from '../state/ui';

/** Ce qui part avec l'avis : le texte, la version de Capsule et le système. Rien d'autre. */
function systeme(): string {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const os = /Windows/i.test(ua) ? 'Windows' : /Mac/i.test(ua) ? 'macOS' : /Linux/i.test(ua) ? 'Linux' : 'autre';
  return `${os}${isTauri ? '' : ' · navigateur'}`;
}

export async function envoyerAvis(message: string): Promise<void> {
  const res = await httpFetch(`${SERVEUR_PARTAGE}/api/avis`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: message.trim(), version: __APP_VERSION__, systeme: systeme() }),
  });
  if (!res.ok) throw new Error(res.status === 429 ? 'Trop d’avis d’un coup. Réessaie dans une heure.' : 'L’envoi n’a pas marché. Vérifie ta connexion et réessaie.');
}

/** Donner son avis : un champ texte, et c'est envoyé. */
export function DonnerAvis({ onClose }: { onClose: () => void }) {
  const { toast } = useUi();
  const [texte, setTexte] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function envoyer() {
    if (!texte.trim()) return;
    setErreur(null);
    setBusy(true);
    try {
      await envoyerAvis(texte);
      toast({ message: 'Merci. Ton avis est bien arrivé.', son: 'succes' });
      onClose();
    } catch (e) {
      setErreur((e as Error).message);
      setBusy(false);
    }
  }
  return (
    <Modal
      titre="Donner mon avis"
      kicker="Capsule"
      onClose={onClose}
      actions={
        <>
          <button className="btn" onClick={onClose}>
            Annuler
          </button>
          <button className="btn btn-primary" disabled={busy || !texte.trim()} onClick={() => void envoyer()}>
            {busy ? 'Envoi…' : 'Envoyer'}
          </button>
        </>
      }
    >
      <textarea
        className="input"
        rows={6}
        style={{ minHeight: 150, resize: 'vertical' }}
        aria-label="Ton avis"
        placeholder="Ce qui te bloque, ce qui te plaît, ce qui manque…"
        value={texte}
        maxLength={5000}
        onChange={(e) => setTexte(e.target.value)}
        onKeyDown={(e) => (e.ctrlKey || e.metaKey) && e.key === 'Enter' && void envoyer()}
      />
      {erreur && (
        <p className="field-error" role="alert">
          {erreur}
        </p>
      )}
      <p className="tiny muted">Seul ce texte part, avec la version de Capsule. Il est anonyme.</p>
    </Modal>
  );
}
