import { useEffect } from 'react';
import { Icon } from '../brand/icons';

/** Politique de confidentialité, courte et claire (RGPD). Utilisable avant la connexion. */
export function Confidentialite({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal wide" role="dialog" aria-modal="true" aria-labelledby="conf-titre">
        <div className="modal-head">
          <div>
            <p className="kicker">Version 0.2 · décembre 2026</p>
            <h2 id="conf-titre" className="display display-md" style={{ marginTop: 6 }}>
              Confidentialité
            </h2>
          </div>
          <button className="icon-btn sm" aria-label="Fermer" onClick={onClose} autoFocus>
            <Icon name="fermer" size={16} />
          </button>
        </div>
        <div className="stack-sm" style={{ lineHeight: 1.55 }}>
          <p>
            <b>Tes données restent sur ton ordinateur.</b> Le Noyau (projets, échéances, documents, objectifs) est stocké dans une
            base locale chiffrée. Pas d’e-mail, pas de compte en ligne : aucun serveur ne reçoit cette base. Sans mot de passe, quelqu’un
            qui utilise ton ordinateur peut l’ouvrir. Pour l’éviter, verrouille-la dans Réglages.
          </p>
          <p>
            <b>Ton budget ne sort pas.</b> Les relevés que tu importes sont lus sur ton ordinateur ; seules les opérations utiles sont gardées,
            dans ta base chiffrée. Aucune banque n’est connectée, aucun relevé n’est envoyé.
          </p>
          <p>
            <b>Partager reste ton choix.</b> Seule la Constellation d’un projet que tu partages part en ligne, chiffrée de bout en
            bout, moins ce que tu gardes privé. Le serveur transporte ton projet chiffré sans pouvoir le lire. Sans le lien, personne ne peut l’ouvrir. Si tu perds le lien, on ne peut pas le retrouver pour toi. Le bloc chiffré est effacé quand tu arrêtes le partage.
          </p>
          <p>
            <b>La sauvegarde reste chez toi.</b> La sauvegarde automatique est chiffrée et rangée dans le dossier que tu choisis. Si ta capsule a un mot de passe, il faut aussi ce mot de passe pour l’ouvrir. Elle ne part en ligne que si ce dossier est lui-même synchronisé.
          </p>
          <p>
            <b>L’IA est locale.</b> Contrôle tourne sur ta machine (Ollama ou règles intégrées). Aucune question, aucun briefing
            n’est envoyé en ligne.
          </p>
          <p>
            <b>Ton avis, seulement si tu l’envoies.</b> « Donner mon avis » envoie le texte que tu écris, avec la version de Capsule
            et ton système. Rien d’autre, et sans ton nom.
          </p>
          <p>
            <b>Tu choisis ce que Capsule voit.</b> Un connecteur ne lit que ce que tu relies : un agenda, une page, un dépôt. Les
            jetons d’accès sont rangés dans le trousseau du système et effacés quand tu déconnectes ou supprimes l’app.
          </p>
          <p>
            <b>Capsule ne touche jamais aux outils d’origine.</b> Supprimer une app dans Capsule n’efface rien chez elle.
          </p>
          <p>
            <b>Tes droits.</b> Réglages → Données : export complet de tes données en un fichier, suppression du compte et de toute
            la base. Toute future donnée envoyée en ligne (comptes de la bêta) demandera ton accord.
          </p>
          <p className="muted small">Service réservé aux personnes de 15 ans et plus.</p>
        </div>
        <div className="modal-actions">
          <button className="btn" onClick={onClose}>
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}
