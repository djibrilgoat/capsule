import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { daysBetween } from '../lib/dates';
import { MOD } from '../platform';
import { getReglage, setReglage } from '../core/repo';
import { configurerSauvegarde, disponible as sauvegardeDispo } from '../core/sauvegarde';
import { useNoyau } from '../state/noyau';
import { ouvrirSectionReglages, useUi, type Vue } from '../state/ui';
import { NoteMain, Surligneur } from './main';

/**
 * Visite guidée : une fois par version, puis à la demande (Réglages ou Menu).
 * Une gélule éclaire un élément, une bulle explique. Entrée ou → avance, ← recule, Échap passe.
 * Les étapes « sauvegarde » et « import » font vraiment agir ; « Plus tard » laisse un rappel dans Aujourd'hui.
 */
export const VERSION_VISITE = '0.16.0';

type Action = 'suivant' | 'plusTard' | 'menu' | 'sauvegarde' | 'import' | 'terminer' | 'commencer' | 'fermer';
interface Etape {
  id: string;
  cible: string | null;
  vue?: Vue;
  titre: string;
  texte: string;
  /** Les deux boutons : le principal d'abord. */
  boutons: [Action, string][];
  /** Absente pour un nouvel utilisateur. */
  ancienSeulement?: boolean;
  texteNouveau?: string;
  titreNouveau?: string;
  /** Une petite note écrite à la main sous le texte. */
  note?: string;
  /** Le début du texte à surligner (une phrase au plus). */
  surligne?: string;
}

const ETAPES: Etape[] = [
  {
    id: 'debut',
    cible: null,
    titre: 'Capsule a changé.',
    titreNouveau: 'Bienvenue dans Capsule.',
    texte: 'Contrôle est dans le dock et te répond comme quelqu’un. Le mot de passe devient facultatif. Fais le tour en une minute.',
    texteNouveau: 'Deux entrées, un bouton pour tout le reste. Fais le tour en une minute.',
    note: 'une minute, promis',
    boutons: [['commencer', 'Commencer'], ['fermer', 'Plus tard']],
  },
  {
    id: 'allure',
    cible: null,
    titre: 'Moins de texte, plus de place.',
    texte: 'Les explications sont rangées derrière le point d’interrogation, à côté des titres et des champs. Clique dessus quand tu en as besoin.',
    boutons: [['suivant', 'Suivant']],
  },
  {
    id: 'aujourdhui',
    cible: 'aujourdhui',
    vue: 'orbite',
    titre: 'Commence ta journée ici.',
    texte: 'Tes prochaines actions, ton agenda et ce qui mérite ton attention. C’est l’ancien Orbite.',
    texteNouveau: 'Tes prochaines actions, ton agenda et ce qui mérite ton attention.',
    boutons: [['suivant', 'Suivant']],
  },
  {
    id: 'briefing',
    cible: 'briefing',
    vue: 'orbite',
    titre: 'Lis le point du jour.',
    texte: 'Contrôle le prépare chaque matin et cite ses sources.',
    ancienSeulement: true,
    boutons: [['suivant', 'Suivant']],
  },
  {
    id: 'constellations',
    cible: 'constellations',
    vue: 'constellation',
    titre: 'Retrouve tes projets ici.',
    texte: 'Chaque constellation relie les tâches, les gens et les fichiers d’un projet.',
    boutons: [['suivant', 'Suivant']],
  },
  {
    id: 'filtre',
    cible: 'filtre',
    vue: 'constellation',
    titre: 'Filtre tes projets.',
    texte: 'Études, Asso, Perso. Tes Espaces sont devenus ce filtre.',
    texteNouveau: 'Études, Asso, Perso : un clic et tu ne vois que ces projets.',
    boutons: [['suivant', 'Suivant']],
  },
  {
    id: 'menu',
    cible: 'menu',
    titre: 'Ouvre le Menu pour tout le reste.',
    texte: 'Tes apps, la recherche, Objectifs, Budget, Grille ou Côte à côte, l’ancien Hublots.',
    texteNouveau: 'Tes apps, la recherche, Objectifs, Budget, Grille ou Côte à côte.',
    boutons: [['menu', 'Ouvrir le Menu'], ['suivant', 'Suivant']],
  },
  {
    id: 'controle',
    cible: 'controle',
    titre: 'Parle à Contrôle.',
    texte: 'Il est dans le dock, sur tous les écrans. Écris-lui comme à quelqu’un : il connaît tes projets, tes tâches et ton agenda.',
    note: `${MOD} + I`,
    boutons: [['suivant', 'Suivant']],
  },
  {
    id: 'sauvegarde',
    cible: 'reglages',
    titre: 'Choisis où ranger ta sauvegarde.',
    texte: 'Capsule la fait seul chaque jour, chiffrée.',
    boutons: [['sauvegarde', 'Choisir un dossier'], ['plusTard', 'Plus tard']],
  },
  {
    id: 'import',
    cible: 'import',
    vue: 'orbite',
    titre: 'Importe ton emploi du temps.',
    texte: 'Télécharge le fichier .ics depuis ton ENT et dépose-le ici.',
    boutons: [['import', 'Importer'], ['plusTard', 'Plus tard']],
  },
  {
    id: 'fin',
    cible: null,
    titre: 'C’est tout.',
    texte: 'Refais cette visite quand tu veux, depuis Réglages ou le Menu.',
    surligne: 'Refais cette visite quand tu veux',
    boutons: [['terminer', 'Terminer']],
  },
];

export function Visite() {
  const { user } = useNoyau();
  const { visite, lancerVisite, fermerVisite } = useUi();
  const nouveau = daysBetween(user.created_at, new Date()) === 0;

  // Une fois par version : au premier lancement après la mise à jour, ou juste après l'onboarding.
  const verifie = useRef(false);
  useEffect(() => {
    if (verifie.current) return;
    const t = setTimeout(() => {
      verifie.current = true;
      // Ouverte avec la clé de secours : d'abord le nouveau mot de passe.
      if (sessionStorage.getItem('capsule.nouveauMotDePasse')) return;
      void getReglage<string | null>('visite_vue', null).then((vue) => {
        if (vue !== VERSION_VISITE) lancerVisite(nouveau ? 'nouveau' : 'ancien');
      });
    }, 900);
    return () => clearTimeout(t);
  }, [lancerVisite, nouveau]);

  if (!visite) return null;
  return <Parcours mode={nouveau ? 'nouveau' : visite} onClose={fermerVisite} />;
}

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}
const MARGE = 8;

function Parcours({ mode, onClose }: { mode: 'ancien' | 'nouveau'; onClose: () => void }) {
  const { aller, accueil, palette, toast } = useUi();
  const etapes = ETAPES.filter((e) => mode === 'ancien' || !e.ancienSeulement);
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const bulle = useRef<HTMLDivElement>(null);
  const principal = useRef<HTMLButtonElement>(null);
  const e = etapes[i];
  const texte = mode === 'nouveau' && e.texteNouveau ? e.texteNouveau : e.texte;
  const titre = mode === 'nouveau' && e.titreNouveau ? e.titreNouveau : e.titre;

  const marquerVue = useCallback(() => void setReglage('visite_vue', VERSION_VISITE), []);
  const suivant = useCallback(() => setI((n) => Math.min(etapes.length - 1, n + 1)), [etapes.length]);
  const precedent = useCallback(() => setI((n) => Math.max(0, n - 1)), []);
  const passer = useCallback(() => {
    marquerVue();
    onClose();
  }, [marquerVue, onClose]);

  // Aller sur la bonne vue, puis mesurer l'élément éclairé (après le rendu de la vue).
  useLayoutEffect(() => {
    if (e.vue) aller(e.vue);
    let raf = 0;
    const mesurer = () => {
      const el = e.cible ? document.querySelector<HTMLElement>(`[data-visite="${e.cible}"]`) : null;
      if (!el) return setRect(null);
      el.scrollIntoView({ block: 'nearest' });
      const r = el.getBoundingClientRect();
      setRect({ top: r.top - MARGE, left: r.left - MARGE, width: r.width + MARGE * 2, height: r.height + MARGE * 2 });
    };
    const t = setTimeout(() => (raf = requestAnimationFrame(mesurer)), e.vue ? 120 : 0);
    window.addEventListener('resize', mesurer);
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', mesurer);
    };
  }, [e, aller]);

  useEffect(() => {
    principal.current?.focus();
  }, [i, palette]);

  async function agir(a: Action) {
    switch (a) {
      case 'commencer':
      case 'suivant':
        return suivant();
      case 'fermer':
        return onClose(); // « Plus tard » au début : elle reviendra au prochain lancement.
      case 'terminer':
        return passer();
      case 'menu':
        accueil(); // la grille du Menu s'affiche derrière la visite
        return suivant();
      case 'plusTard':
        await setReglage(e.id === 'sauvegarde' ? 'rappel_sauvegarde' : 'rappel_import', true);
        return suivant();
      case 'sauvegarde':
        if (!sauvegardeDispo) {
          toast({ message: 'La sauvegarde automatique se règle dans l’app de bureau. Ici, Réglages propose une capture à télécharger.' });
          await setReglage('rappel_sauvegarde', true);
        } else {
          try {
            const r = await configurerSauvegarde();
            if (r) toast({ message: 'Dossier choisi. Première sauvegarde faite.', son: 'succes' });
            else await setReglage('rappel_sauvegarde', true);
          } catch (err) {
            toast({ message: err instanceof Error ? err.message : 'Sauvegarde impossible.' });
          }
        }
        return suivant();
      case 'import':
        document.querySelector<HTMLInputElement>('#import-ics')?.click();
        return suivant();
    }
  }

  // Clavier : Entrée ou → avance, ← recule, Échap passe. Désactivé pendant que le Menu est ouvert.
  useEffect(() => {
    if (palette) return;
    const k = (ev: KeyboardEvent) => {
      const dansBouton = (ev.target as HTMLElement)?.tagName === 'BUTTON' && bulle.current?.contains(ev.target as Node);
      if (ev.key === 'Escape') {
        ev.preventDefault();
        passer();
      } else if (ev.key === 'ArrowRight' || (ev.key === 'Enter' && !dansBouton)) {
        ev.preventDefault();
        if (i === etapes.length - 1) passer();
        else suivant();
      } else if (ev.key === 'ArrowLeft') {
        ev.preventDefault();
        precedent();
      }
    };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [palette, passer, suivant, precedent, i, etapes.length]);

  if (palette) return null;

  // La bulle se place à droite d'un élément du dock, sinon sous l'élément, sinon au centre.
  const style: React.CSSProperties = {};
  if (rect) {
    const aDroite = rect.left + rect.width < 160;
    if (aDroite) {
      style.left = rect.left + rect.width + 16;
      style.top = Math.max(16, Math.min(window.innerHeight - 260, rect.top + rect.height / 2 - 90));
    } else {
      const dessous = rect.top + rect.height + 16;
      style.left = Math.max(16, Math.min(window.innerWidth - 456, rect.left));
      if (dessous + 220 < window.innerHeight) style.top = dessous;
      else style.top = Math.max(16, rect.top - 236);
    }
  }

  return (
    <div className="visite" role="dialog" aria-modal="true" aria-labelledby="visite-titre" aria-describedby="visite-texte">
      {rect ? (
        <div className="visite-eclairage" style={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height }} aria-hidden="true" />
      ) : (
        <div className="visite-voile" aria-hidden="true" />
      )}
      <div ref={bulle} className={`visite-bulle${rect ? '' : ' centre'}`} style={style} aria-live="polite">
        <p className="kicker">
          Visite · {i + 1} sur {etapes.length}
        </p>
        <h2 id="visite-titre" className="visite-titre">
          {titre}
        </h2>
        <p id="visite-texte" className="muted">
          {e.surligne && texte.startsWith(e.surligne) ? (
            <>
              <Surligneur>{e.surligne}</Surligneur>
              {texte.slice(e.surligne.length)}
            </>
          ) : (
            texte
          )}
        </p>
        {e.note && <NoteMain masquee>{e.note}</NoteMain>}
        <div className="visite-boutons">
          {e.boutons.map(([a, label], n) => (
            <button key={a} ref={n === 0 ? principal : undefined} className={n === 0 ? 'btn btn-primary' : 'btn'} onClick={() => void agir(a)}>
              {label}
            </button>
          ))}
          <span className="spacer" />
          {i > 0 && i < etapes.length - 1 && (
            <button className="btn-link" onClick={passer}>
              Passer la visite
            </button>
          )}
        </div>
        <div className="visite-points" aria-hidden="true">
          {etapes.map((x, n) => (
            <span key={x.id} className={n === i ? 'actif' : undefined} />
          ))}
        </div>
      </div>
    </div>
  );
}

/** Ce que « Plus tard » a laissé de côté : un rappel discret en haut d'Aujourd'hui. */
export function RappelsVisite() {
  const { sauvegarde, recharger } = useNoyau();
  const { aller, visite } = useUi();
  const [rappels, setRappels] = useState<{ sauvegarde: boolean; import: boolean } | null>(null);
  useEffect(() => {
    void Promise.all([getReglage('rappel_sauvegarde', false), getReglage('rappel_import', false)]).then(([s, i]) => setRappels({ sauvegarde: s, import: i }));
  }, [sauvegarde, visite]);
  if (!rappels) return null;
  const voirSauvegarde = rappels.sauvegarde && !sauvegarde.dossier;
  if (!voirSauvegarde && !rappels.import) return null;
  const oublier = async (cle: 'rappel_sauvegarde' | 'rappel_import') => {
    await setReglage(cle, false);
    setRappels((r) => r && { ...r, [cle === 'rappel_sauvegarde' ? 'sauvegarde' : 'import']: false });
  };
  return (
    <div className="rappels-visite" role="region" aria-label="Rappels">
      {voirSauvegarde && (
        <div className="rappel">
          <span className="grow small">Ta Capsule n’a pas encore de dossier de sauvegarde.</span>
          <button
            className="btn btn-sm"
            onClick={() => {
              ouvrirSectionReglages('donnees');
              aller('reglages');
            }}
          >
            Choisir un dossier
          </button>
          <button className="btn-link small" onClick={() => void oublier('rappel_sauvegarde').then(recharger)}>
            Ignorer
          </button>
        </div>
      )}
      {rappels.import && (
        <div className="rappel">
          <span className="grow small">Importe ton emploi du temps : le fichier .ics de ton ENT.</span>
          <button className="btn btn-sm" onClick={() => document.querySelector<HTMLInputElement>('#import-ics')?.click()}>
            Importer
          </button>
          <button className="btn-link small" onClick={() => void oublier('rappel_import')}>
            Ignorer
          </button>
        </div>
      )}
    </div>
  );
}
