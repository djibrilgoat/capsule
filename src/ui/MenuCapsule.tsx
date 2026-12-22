import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../brand/icons';
import { vueInterne } from '../core/catalogue';
import { GROUPES, rechercher, type Resultat } from '../core/recherche';
import { ajouterTache } from '../core/taches';
import { NouveauProjet } from '../screens/projets/modales';
import { FenetreSaisie, SaisieProjet } from './SaisieRapide';
import { DonnerAvis } from './Avis';
import { lireSaisie } from '../core/memoire';
import { useNoyau } from '../state/noyau';
import { demanderOngletProjet, useOverlay, useUi, type Vue } from '../state/ui';

/**
 * La recherche (⌘K, ou la barre en haut du Menu) : apps, projets, fichiers, une question pour Contrôle,
 * et les actions rapides (noter une décision, créer un projet, la visite).
 * On n'y reste pas : on y passe. Échap ou un clic à côté le referme.
 */
export function MenuCapsule() {
  const { palette, setPalette } = useUi();
  const [projet, setProjet] = useState(false);
  const [avis, setAvis] = useState(false);
  return (
    <>
      {palette && <Panneau onClose={() => setPalette(false)} onNouveauProjet={() => setProjet(true)} onAvis={() => setAvis(true)} />}
      {projet && <NouveauProjet onClose={() => setProjet(false)} />}
      {avis && <DonnerAvis onClose={() => setAvis(false)} />}
      <FenetreSaisie />
    </>
  );
}

type Ligne =
  | { k: 'question'; texte: string }
  | { k: 'tache'; texte: string }
  | { k: 'decision'; texte: string }
  | { k: 'resultat'; r: Resultat };

const QUESTION = /\?\s*$|^(pourquoi|comment|quand|quel|quelle|quels|quelles|qu[e’']|que|qui|combien|sur quoi|est-ce|où|salut|bonjour|bonsoir|coucou|hello|hey|merci|aide|aide-moi|peux-tu|tu peux|dis-moi|explique|conseille)\b/i;

function Panneau({ onClose, onNouveauProjet, onAvis }: { onClose: () => void; onNouveauProjet: () => void; onAvis: () => void }) {
  useOverlay(true);
  const n = useNoyau();
  const { aller, accueil, ouvrirApp, toast, menuQuestion, lancerVisite, ouvrirControle } = useUi();
  const [q, setQ] = useState(menuQuestion ?? '');
  const [sel, setSel] = useState(0);
  const [decision, setDecision] = useState<string | null>(null);
  const [genreDec, setGenreDec] = useState<'decision' | 'appris'>('decision');
  const input = useRef<HTMLInputElement>(null);
  const liste = useRef<HTMLDivElement>(null);

  useEffect(() => {
    input.current?.focus();
  }, []);
  useEffect(() => {
    setSel(0);
  }, [q]);
  useEffect(() => {
    liste.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [sel]);
  useEffect(() => {
    const echap = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      if (decision !== null) setDecision(null);
      else onClose();
    };
    document.addEventListener('keydown', echap);
    return () => document.removeEventListener('keydown', echap);
  }, [decision, onClose]);

  const res = useMemo(
    () =>
      q.trim()
        ? rechercher(q, {
            apps: n.apps,
            projets: n.projets,
            personnes: n.personnes,
            documents: n.documents,
            echeances: n.echeances,
            objectifs: n.objectifs,
            liens: n.liens,
            espaces: n.espaces,
            taches: n.taches,
            notes: n.notes,
            journal: n.journal,
            fichiers: n.fichiers,
          })
        : [],
    [q, n],
  );

  // « tâche : … » ajoute une tâche, « décision : … » la note dans un projet, une question part chez Contrôle.
  const lignes: Ligne[] = useMemo(() => {
    const t = q.trim();
    if (!t) return [];
    const tache = t.match(/^t[âa]che\s*:\s*(.+)$/i)?.[1]?.trim();
    const lu = lireSaisie(t);
    const dec = lu && lu.genre !== 'tache' ? t : undefined;
    const out: Ligne[] = [];
    if (tache) out.push({ k: 'tache', texte: tache });
    else if (dec) out.push({ k: 'decision', texte: dec });
    const question: Ligne = { k: 'question', texte: t };
    if (!tache && !dec && QUESTION.test(t)) out.push(question);
    out.push(...res.map((r) => ({ k: 'resultat' as const, r })));
    if (!tache && !dec && !QUESTION.test(t)) out.push(question);
    return out;
  }, [q, res]);

  // Une question part dans le panneau de Contrôle, où la conversation continue.
  const demander = (texte: string) => ouvrirControle(texte);

  function choisir(r: Resultat) {
    onClose();
    switch (r.genre) {
      case 'vue':
        if (r.id === 'accueil') accueil();
        else aller(r.id as Vue);
        break;
      case 'app': {
        const a = n.apps.find((x) => x.id === r.id);
        const v = vueInterne(a?.url);
        if (v) aller(v);
        else ouvrirApp(r.id);
        break;
      }
      case 'projet':
        aller('constellation', { projetId: r.id });
        break;
      case 'objectif':
        aller('objectifs');
        break;
      case 'tache':
      case 'journal':
      case 'note':
      case 'fichier': {
        const table = { tache: n.taches, journal: n.journal, note: n.notes, fichier: n.fichiers }[r.genre] as { id: string; projet_id: string | null }[];
        const x = table.find((y) => y.id === r.id);
        if (!x?.projet_id) {
          aller('orbite');
          break;
        }
        demanderOngletProjet(r.genre === 'tache' ? 'taches' : r.genre === 'note' ? 'notes' : r.genre === 'fichier' ? 'fichiers' : 'journal');
        aller('constellation', { projetId: x.projet_id });
        break;
      }
      case 'personne': {
        const pp = n.projetPersonnes.find((x) => x.personne_id === r.id);
        aller('constellation', { projetId: pp?.projet_id ?? null });
        break;
      }
      case 'document': {
        const d = n.documents.find((x) => x.id === r.id);
        aller('constellation', { projetId: d?.projet_id ?? null });
        break;
      }
      case 'echeance': {
        const e = n.echeances.find((x) => x.id === r.id);
        if (e?.projet_id) aller('constellation', { projetId: e.projet_id });
        else aller('orbite');
        break;
      }
      case 'lien': {
        const l = n.liens.find((x) => x.id === r.id);
        if (l?.app_id) ouvrirApp(l.app_id, l.url);
        else if (l?.projet_id) aller('constellation', { projetId: l.projet_id });
        break;
      }
    }
  }

  async function activer(l: Ligne) {
    if (l.k === 'question') return void demander(l.texte);
    if (l.k === 'decision') return setDecision(l.texte);
    if (l.k === 'tache') {
      await ajouterTache(l.texte, null);
      await n.recharger();
      toast({ message: `Tâche ajoutée : « ${l.texte} ». Elle arrive dans ton plan du jour.` });
      return onClose();
    }
    choisir(l.r);
  }

  let dernierGroupe = '';

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()} style={{ paddingTop: '8vh' }}>
      <div className="palette menu-panneau" role="dialog" aria-modal="true" aria-label="Menu : apps, recherche, outils et actions">
        <div className="palette-input">
          <Icon name="recherche" size={20} />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cherche, ou écris à Contrôle…"
            role="combobox"
            aria-expanded={lignes.length > 0}
            aria-controls="menu-liste"
            aria-label="Rechercher ou poser une question"
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSel((s) => Math.min(lignes.length - 1, s + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSel((s) => Math.max(0, s - 1));
              } else if (e.key === 'Enter' && lignes[sel]) {
                e.preventDefault();
                void activer(lignes[sel]);
              }
            }}
          />
          <kbd className="kbd-key">Échap</kbd>
        </div>

        {decision !== null ? (
          <SaisieProjet texteInitial={decision} genreInitial={genreDec} onClose={onClose} />
        ) : q.trim() ? (
          <div className="palette-list" id="menu-liste" role="listbox" ref={liste} aria-label="Résultats">
            {lignes.map((l, i) => {
              if (l.k !== 'resultat') {
                const [ico, txt] =
                  l.k === 'question'
                    ? ['controle', `Demander à Contrôle : « ${l.texte} »`]
                    : l.k === 'tache'
                      ? ['plus', `Ajouter la tâche « ${l.texte} »`]
                      : ['notes', `Noter dans un projet : « ${lireSaisie(l.texte)?.texte ?? l.texte} »`];
                return (
                  <button key={l.k} role="option" aria-selected={i === sel} className="palette-item" onMouseEnter={() => setSel(i)} onClick={() => void activer(l)}>
                    <span className="ico">
                      <Icon name={ico} size={20} />
                    </span>
                    <span className="grow strong">{txt}</span>
                    {i === sel && <kbd className="kbd-key">Entrée</kbd>}
                  </button>
                );
              }
              const r = l.r;
              const groupe = GROUPES[r.genre];
              const titre = groupe !== dernierGroupe ? groupe : null;
              dernierGroupe = groupe;
              return (
                <div key={`${r.genre}-${r.id}`}>
                  {titre && <p className="kicker palette-group">{titre}</p>}
                  <button role="option" aria-selected={i === sel} className="palette-item" onMouseEnter={() => setSel(i)} onClick={() => choisir(r)}>
                    <span className="ico">
                      <Icon name={r.icone} size={20} />
                    </span>
                    <span className="grow">
                      <span className="ellipsis" style={{ display: 'block', fontWeight: 500 }}>
                        {r.titre}
                      </span>
                      <span className="tiny muted ellipsis" style={{ display: 'block' }}>
                        {r.sous}
                      </span>
                    </span>
                    {i === sel && <Icon name="chevronDroite" size={16} />}
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="menu-corps">
            <section aria-labelledby="menu-actions">
              <h2 id="menu-actions" className="kicker menu-titre">
                Actions
              </h2>
              <div className="menu-pills">
                <button className="menu-pill" onClick={() => { setGenreDec('decision'); setDecision(''); }}>
                  <Icon name="notes" size={18} />
                  <span className="strong">Noter une décision</span>
                </button>
                <button className="menu-pill" onClick={() => { setGenreDec('appris'); setDecision(''); }}>
                  <Icon name="etudes" size={18} />
                  <span className="strong">Noter un appris</span>
                </button>
                <button className="menu-pill" onClick={() => { onClose(); onNouveauProjet(); }}>
                  <Icon name="plus" size={18} />
                  <span className="strong">Créer un projet</span>
                </button>
                <button className="menu-pill" onClick={() => ouvrirControle()}>
                  <Icon name="controle" size={18} />
                  <span className="strong">Parler à Contrôle</span>
                </button>
                <button className="menu-pill" onClick={() => { onClose(); onAvis(); }}>
                  <Icon name="messagerie" size={18} />
                  <span className="strong">Donner mon avis</span>
                </button>
                <button className="menu-pill" onClick={() => lancerVisite('ancien')}>
                  <Icon name="lecture" size={18} />
                  <span className="strong">Visite guidée</span>
                </button>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
