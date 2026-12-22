import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from '../brand/icons';
import { preparerControle, reglagesControle, repondreControle, type MessageControle } from '../core/controle';
import { etatOllama, type EtatMoteur } from '../core/controle/ollama';
import { RefsChips } from '../screens/Orbite';
import { nomVue } from '../screens/Home';
import { useNoyau } from '../state/noyau';
import { useOverlay, useUi } from '../state/ui';

/**
 * Contrôle, l'assistant : un panneau de conversation qui s'ouvre par-dessus n'importe quel écran
 * (dock, Menu, Ctrl + I). La conversation reste là tant que Capsule est ouverte.
 */
export function Controle() {
  const { controle, fermerControle, vue, projetId, screen, aller } = useUi();
  const n = useNoyau();
  const [messages, setMessages] = useState<MessageControle[]>([]);
  const [direct, setDirect] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [moteur, setMoteur] = useState<EtatMoteur | null>(null);
  const arret = useRef<AbortController | null>(null);
  const fil = useRef<MessageControle[]>([]);
  const poser = (m: MessageControle[]) => {
    fil.current = m;
    setMessages(m);
  };

  // Toujours la version la plus fraîche des données, sans relancer les effets.
  const ctx = useRef({ n, vue, projetId, screen });
  ctx.current = { n, vue, projetId, screen };

  const envoyer = useCallback(
    async (texte: string) => {
      const t = texte.trim();
      if (!t) return;
      arret.current?.abort();
      const ctrl = new AbortController();
      arret.current = ctrl;
      const historique: MessageControle[] = [...fil.current, { role: 'moi', texte: t }];
      poser(historique);
      setBusy(true);
      setDirect(null);
      const { n: d, vue: v, projetId: p, screen: s } = ctx.current;
      try {
        const rep = await repondreControle(
          historique,
          { prenom: d.user.prenom, noyau: d.noyau, taches: d.taches, ecran: { nom: s === 'home' ? 'Menu' : nomVue(v), projetId: v === 'constellation' ? p : null } },
          (morceau) => !ctrl.signal.aborted && setDirect(morceau),
          ctrl.signal,
        );
        if (!ctrl.signal.aborted) poser([...fil.current, rep]);
      } catch {
        if (!ctrl.signal.aborted) poser([...fil.current, { role: 'controle', texte: 'Je n’ai pas pu répondre. Réessaie dans un instant.', moteur: 'regles' }]);
      } finally {
        if (arret.current === ctrl) {
          setBusy(false);
          setDirect(null);
        }
      }
    },
    [],
  );

  // Une question venue du Menu ou d'un bouton part tout de suite.
  useEffect(() => {
    if (controle.ouvert && controle.question) void envoyer(controle.question);
  }, [controle.n, controle.ouvert, controle.question, envoyer]);

  useEffect(() => {
    if (!controle.ouvert) return;
    if (!controle.question && fil.current.length === 0) {
      const { n: d, vue: v, projetId: p, screen: s } = ctx.current;
      void preparerControle({ prenom: d.user.prenom, noyau: d.noyau, taches: d.taches, ecran: { nom: s === 'home' ? 'Menu' : nomVue(v), projetId: v === 'constellation' ? p : null } });
    }
    void reglagesControle().then((r) => etatOllama(r.modele).then((e) => setMoteur(r.moteur === 'auto' ? e : { ...e, utilise: null, pret: false })));
  }, [controle.ouvert]);

  if (!controle.ouvert) return null;
  return (
    <Panneau
      prenom={n.user.prenom}
      messages={messages}
      direct={direct}
      busy={busy}
      moteur={moteur}
      onEnvoyer={(t) => void envoyer(t)}
      onArreter={() => {
        arret.current?.abort();
        setBusy(false);
        setDirect(null);
      }}
      onNouvelle={() => {
        arret.current?.abort();
        poser([]);
        setBusy(false);
        setDirect(null);
      }}
      onReglages={() => {
        sessionStorage.setItem('capsule.reglages.section', 'controle');
        fermerControle();
        aller('reglages');
      }}
      onClose={fermerControle}
    />
  );
}

function Panneau({
  prenom,
  messages,
  direct,
  busy,
  moteur,
  onEnvoyer,
  onArreter,
  onNouvelle,
  onReglages,
  onClose,
}: {
  prenom: string;
  messages: MessageControle[];
  direct: string | null;
  busy: boolean;
  moteur: EtatMoteur | null;
  onEnvoyer: (t: string) => void;
  onArreter: () => void;
  onNouvelle: () => void;
  onReglages: () => void;
  onClose: () => void;
}) {
  useOverlay(true);
  const [texte, setTexte] = useState('');
  const champ = useRef<HTMLTextAreaElement>(null);
  const fil = useRef<HTMLDivElement>(null);

  useEffect(() => champ.current?.focus(), []);
  useEffect(() => {
    fil.current?.scrollTo({ top: fil.current.scrollHeight });
  }, [messages, direct, busy]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      onClose();
    };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [onClose]);

  const envoyer = () => {
    if (!texte.trim() || busy) return;
    onEnvoyer(texte);
    setTexte('');
  };

  return (
    <div className="controle-fond" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className="controle-panneau" role="dialog" aria-modal="true" aria-label="Contrôle, ton assistant">
        <header className="controle-tete">
          <span className="ctrl-badge">
            <Icon name="controle" size={18} stroke={1.9} />
          </span>
          <div className="grow">
            <h2 className="strong">Contrôle</h2>
            <p className="tiny muted">
              {moteur === null
                ? 'Vérification…'
                : moteur.utilise
                  ? `IA locale · ${moteur.utilise}`
                  : 'Mode simple'}
            </p>
          </div>
          {messages.length > 0 && (
            <button className="btn btn-sm btn-ghost" onClick={onNouvelle} title="Nouvelle conversation">
              <Icon name="plus" size={14} />
              Nouvelle
            </button>
          )}
          <button className="icon-btn sm" aria-label="Fermer Contrôle" onClick={onClose}>
            <Icon name="fermer" size={16} />
          </button>
        </header>

        <div className="controle-fil" ref={fil} aria-live="polite">
          {messages.length === 0 && !busy && (
            <div className="controle-vide">
              <p className="strong">Salut {prenom}.</p>
              <p className="muted">Je connais tes projets, tes tâches et ton agenda. Écris-moi ce que tu veux.</p>
              {moteur && !moteur.utilise && (
                <p className="small muted">
                  Je tourne en mode simple.{' '}
                  <button className="btn-link" onClick={onReglages}>
                    Préparer l’IA locale
                  </button>{' '}
                  pour discuter de tout.
                </p>
              )}
            </div>
          )}
          {messages.map((m, i) => (
            <Bulle key={i} m={m} />
          ))}
          {busy && (direct ? <Bulle m={{ role: 'controle', texte: direct }} /> : <p className="controle-attente muted small">Contrôle réfléchit…</p>)}
        </div>

        <form
          className="controle-saisie"
          onSubmit={(e) => {
            e.preventDefault();
            envoyer();
          }}
        >
          <textarea
            ref={champ}
            className="input"
            rows={1}
            aria-label="Écrire à Contrôle"
            placeholder="Écris à Contrôle…"
            value={texte}
            onChange={(e) => setTexte(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                envoyer();
              }
            }}
          />
          {busy ? (
            <button type="button" className="btn btn-sm" onClick={onArreter} aria-label="Arrêter la réponse">
              <Icon name="stop" size={14} />
            </button>
          ) : (
            <button className="btn btn-sm btn-primary" disabled={!texte.trim()} aria-label="Envoyer">
              <Icon name="chevronDroite" size={16} />
            </button>
          )}
        </form>
        <p className="tiny muted controle-pied">Tout reste sur ton ordinateur. Contrôle conseille, il ne fait rien sans toi.</p>
      </section>
    </div>
  );
}

function Bulle({ m }: { m: MessageControle }) {
  return (
    <div className={`controle-bulle ${m.role}`}>
      {m.role === 'moi' ? <p>{m.texte}</p> : <Texte texte={m.texte} />}
      {m.refs && m.refs.length > 0 && <RefsChips refs={m.refs} />}
    </div>
  );
}

/** Un peu de mise en forme : paragraphes, listes à tirets ou numérotées, **gras**. */
function enLigne(t: string): ReactNode {
  return t.split(/(\*\*[^*]+\*\*)/g).map((b, i) => (b.startsWith('**') && b.endsWith('**') ? <strong key={i}>{b.slice(2, -2)}</strong> : <Fragment key={i}>{b.replace(/\*/g, '')}</Fragment>));
}

export function Texte({ texte }: { texte: string }) {
  const blocs: ReactNode[] = [];
  let liste: { ordonnee: boolean; items: string[] } | null = null;
  const fermer = () => {
    if (!liste) return;
    const L = liste;
    blocs.push(L.ordonnee ? <ol key={blocs.length}>{L.items.map((x, i) => <li key={i}>{enLigne(x)}</li>)}</ol> : <ul key={blocs.length}>{L.items.map((x, i) => <li key={i}>{enLigne(x)}</li>)}</ul>);
    liste = null;
  };
  for (const brut of texte.split('\n')) {
    const l = brut.trim();
    const puce = l.match(/^[-•*]\s+(.*)$/);
    const num = l.match(/^\d+[.)]\s+(.*)$/);
    if (puce || num) {
      const ordonnee = !!num;
      if (liste && liste.ordonnee !== ordonnee) fermer();
      if (!liste) liste = { ordonnee, items: [] };
      liste.items.push((puce ?? num)![1]);
      continue;
    }
    fermer();
    if (l) blocs.push(<p key={blocs.length}>{enLigne(l)}</p>);
  }
  fermer();
  return <>{blocs}</>;
}
