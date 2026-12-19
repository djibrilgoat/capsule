/** Le rituel côté écran : Reprise, bilan du lundi, Pause, point d'étape et Frise du projet. */
import { useEffect, useState } from 'react';
import { Icon } from '../../brand/icons';
import type { Projet, TypeJournal } from '../../core/models';
import { genererPoint, imprimer, noterPoint, pointEnHtml, telechargerHtml, type SectionPoint } from '../../core/pointEtape';
import { enregistrerBilan, enPause, lireBilansPasses, mettreEnPause, noterReprise, passerBilan, projetsSansBilan, reveiller, type VueReprise } from '../../core/rituel';
import { ajouterTache, changerStatut } from '../../core/taches';
import { creerNote } from '../../core/memoire';
import { addDays, dayKey, fmtJourLong, fmtRelatif, startOfDay, startOfWeek } from '../../lib/dates';
import { useNoyau } from '../../state/noyau';
import { useUi } from '../../state/ui';
import { Field, Modal } from '../../ui/kit';

const jourCourt = (k: string) => new Date(`${k.slice(0, 10)}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });

/* ---------- La Reprise ---------- */

export function RepriseProjet({ projet, vue, debut, onClose }: { projet: Projet; vue: VueReprise; debut: number; onClose: () => void }) {
  const { recharger } = useNoyau();
  const [etape, setEtape] = useState('');
  const fermer = async () => {
    if (etape.trim()) await ajouterTache(etape, projet.id, { priorite: 3 });
    if (vue.prochaine && vue.prochaine.statut === 'a_faire') await changerStatut(vue.prochaine, 'en_cours');
    await noterReprise({ projet_id: projet.id, date: new Date().toISOString(), pause: vue.jours, secondes: Math.round((Date.now() - debut) / 1000) });
    await recharger();
    onClose();
  };
  return (
    <Modal
      titre={`On reprend ${projet.nom}`}
      kicker={vue.reveil ? 'Fin de la pause' : `Tu reviens après ${vue.jours} jours`}
      onClose={onClose}
      wide
      actions={
        <>
          <button className="btn" onClick={onClose}>
            Plus tard
          </button>
          <button className="btn btn-primary" onClick={() => void fermer()}>
            C’est reparti
          </button>
        </>
      }
    >
      <div className="reprise">
        <section>
          <h3 className="titre-carte">Ce qui a changé</h3>
          {vue.changements.length ? (
            <ul className="liste-simple">
              {vue.changements.map((c, i) => (
                <li key={i}>
                  <span className="grow">{c.texte}</span>
                  <span className="tiny muted">{fmtRelatif(c.date)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Rien n’a bougé pendant ton absence.</p>
          )}
        </section>
        {vue.journal.length > 0 && (
          <section>
            <h3 className="titre-carte">Dernières décisions et choses apprises</h3>
            <ul className="liste-simple">
              {vue.journal.map((j) => (
                <li key={j.id}>
                  <span className="grow">
                    <span className="muted">{j.type === 'appris' ? 'Appris' : 'Décidé'} · </span>
                    {j.texte}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
        {vue.enAttente.length > 0 && (
          <section>
            <h3 className="titre-carte">Ce qui attend</h3>
            <ul className="liste-simple">
              {vue.enAttente.map((t) => (
                <li key={t.id}>
                  <span className="grow">{t.titre}</span>
                  <span className="tiny muted">{t.statut === 'bloquee' ? 'bloqué' : `depuis ${fmtRelatif(t.created_at).replace(/^il y a /, '')}`}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="reprise-suite">
          <h3 className="titre-carte">Prochaine action</h3>
          {vue.prochaine ? (
            <p className="strong">{vue.prochaine.titre}</p>
          ) : (
            <Field label={vue.prochaineEtape ? `Prévu : ${vue.prochaineEtape}. Et maintenant ?` : 'Quelle est la prochaine étape ?'}>
              <input className="input" value={etape} onChange={(e) => setEtape(e.target.value)} placeholder="Une petite chose, faisable aujourd’hui" />
            </Field>
          )}
        </section>
      </div>
    </Modal>
  );
}

/* ---------- La Pause ---------- */

export function PauseProjet({ projet, onClose }: { projet: Projet; onClose: () => void }) {
  const { echeances, recharger } = useNoyau();
  const { toast } = useUi();
  const now = new Date();
  // Proposition : le lendemain du dernier partiel des trois semaines à venir, sinon dans deux semaines.
  const apresPartiels = echeances
    .filter((e) => e.type === 'partiel' && new Date(e.debut) >= now && new Date(e.debut) < addDays(now, 21))
    .map((e) => dayKey(addDays(new Date(e.debut), 1)))
    .sort()
    .pop();
  const [jusquau, setJusquau] = useState(apresPartiels ?? dayKey(addDays(now, 14)));
  const choix = [
    { label: 'Une semaine', k: dayKey(addDays(now, 7)) },
    { label: 'Deux semaines', k: dayKey(addDays(now, 14)) },
    ...(apresPartiels ? [{ label: 'Après les partiels', k: apresPartiels }] : []),
  ];
  async function valider() {
    await mettreEnPause(projet, jusquau);
    await recharger();
    onClose();
    toast({ message: `${projet.nom} est en pause jusqu’au ${jourCourt(jusquau)}. Aucune alerte d’ici là.` });
  }
  return (
    <Modal
      titre="Mettre en pause"
      onClose={onClose}
      actions={
        <>
          <button className="btn" onClick={onClose}>
            Annuler
          </button>
          <button className="btn btn-primary" onClick={() => void valider()} disabled={jusquau <= dayKey(now)}>
            Mettre en pause
          </button>
        </>
      }
    >
      <p className="muted">Les alertes du projet se taisent. Le jour venu, Capsule te montre ce qui a changé pour reprendre vite.</p>
      <div className="pills" role="radiogroup" aria-label="Durée de la pause" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {choix.map((c) => (
          <button key={c.label} type="button" role="radio" className="pill sm" aria-checked={jusquau === c.k} aria-pressed={jusquau === c.k} onClick={() => setJusquau(c.k)}>
            {c.label}
          </button>
        ))}
      </div>
      <Field label="Jusqu’au">
        <input className="input" type="date" value={jusquau} min={dayKey(addDays(now, 1))} onChange={(e) => setJusquau(e.target.value)} />
      </Field>
    </Modal>
  );
}

/** Le bandeau d'un projet en pause, avec de quoi reprendre tout de suite. */
export function BandeauPause({ projet }: { projet: Projet }) {
  const { recharger } = useNoyau();
  if (!enPause(projet)) return null;
  return (
    <div className="bandeau-pause">
      <Icon name="pause" size={16} />
      <span className="grow">En pause jusqu’au {jourCourt(projet.pause!)}. Les alertes se taisent.</span>
      <button className="btn-link" onClick={() => void reveiller(projet).then(recharger)}>
        Reprendre maintenant
      </button>
    </div>
  );
}

/* ---------- Le bilan du lundi ---------- */

export function BilanLundi({ projet, onClose, onFini, suivants = 0 }: { projet: Projet; onClose: () => void; onFini?: () => void; suivants?: number }) {
  const { personnes, projetPersonnes, recharger } = useNoyau();
  const { toast } = useUi();
  const equipe = projetPersonnes.filter((x) => x.projet_id === projet.id).map((x) => personnes.find((p) => p.id === x.personne_id)).filter((p): p is NonNullable<typeof p> => !!p);
  const [ecran, setEcran] = useState(0);
  const [fait, setFait] = useState('');
  const [genre, setGenre] = useState<TypeJournal>('decision');
  const [note, setNote] = useState('');
  const [actions, setActions] = useState<Record<string, string>>({});
  const QUESTIONS = ['Qu’est-ce qui a été fait ?', 'Une décision ou une chose apprise ?', 'La prochaine action de chacun ?'];

  async function terminer() {
    await enregistrerBilan(projet, {
      fait,
      note: note.trim() ? { type: genre, texte: note } : null,
      actions: Object.entries(actions).map(([qui, titre]) => ({ responsable_id: qui === 'moi' ? null : qui, titre })),
    });
    await recharger();
    (onFini ?? onClose)();
    if (!suivants) toast({ message: `Bilan noté pour ${projet.nom}. Bonne semaine.` });
  }
  const suivant = () => (ecran < 2 ? setEcran(ecran + 1) : void terminer());

  return (
    <Modal
      titre={QUESTIONS[ecran]}
      kicker={`${new Date().getDay() === 1 ? "Bilan du lundi" : "Bilan de la semaine"} · ${projet.nom} · ${ecran + 1} sur 3`}
      onClose={onClose}
      actions={
        <>
          <button className="btn" onClick={() => (ecran > 0 ? setEcran(ecran - 1) : onClose())}>
            {ecran > 0 ? 'Retour' : 'Annuler'}
          </button>
          <button className="btn" onClick={suivant}>
            Passer
          </button>
          <button className="btn btn-primary" onClick={suivant}>
            {ecran < 2 ? 'Suivant' : suivants ? 'Projet suivant' : 'Terminer'}
          </button>
        </>
      }
    >
      {ecran === 0 && (
        <textarea className="input" rows={4} style={{ height: "auto", resize: "vertical", borderRadius: "var(--radius-md)", paddingTop: 10 }} value={fait} onChange={(e) => setFait(e.target.value)} placeholder="Ex. : on a fait tester le prototype à trois personnes" autoFocus />
      )}
      {ecran === 1 && (
        <>
          <div className="pills" role="radiogroup" aria-label="Genre" style={{ display: 'flex', gap: 8 }}>
            {(['decision', 'appris'] as const).map((g) => (
              <button key={g} type="button" role="radio" className="pill sm" aria-checked={genre === g} aria-pressed={genre === g} onClick={() => setGenre(g)}>
                {g === 'decision' ? 'Une décision' : 'Une chose apprise'}
              </button>
            ))}
          </div>
          <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder={genre === 'decision' ? 'On lance d’abord sur un seul campus' : 'Les étudiants ouvrent l’app surtout le soir'} />
        </>
      )}
      {ecran === 2 && (
        <div className="stack" style={{ gap: 12 }}>
          {[{ id: 'moi', nom: 'Moi' }, ...equipe.map((p) => ({ id: p.id, nom: p.nom }))].map((p) => (
            <Field key={p.id} label={p.nom}>
              <input className="input" value={actions[p.id] ?? ''} onChange={(e) => setActions((a) => ({ ...a, [p.id]: e.target.value }))} placeholder="Une action pour cette semaine" />
            </Field>
          ))}
        </div>
      )}
    </Modal>
  );
}

/** Sur Aujourd'hui : les projets dont le bilan de la semaine reste à faire. */
/** Sur Aujourd'hui, du lundi au mercredi : une ligne, et les projets s'enchaînent. */
export function CarteBilans() {
  const { projets, activites } = useNoyau();
  const [passes, setPasses] = useState<Record<string, string> | null>(null);
  const [file, setFile] = useState<Projet[]>([]);
  useEffect(() => void lireBilansPasses().then(setPasses), []);
  const now = new Date();
  const jour = now.getDay();
  const visibles = passes && jour >= 1 && jour <= 3 ? projetsSansBilan(projets, activites, passes, now) : [];
  async function passerTout() {
    for (const p of visibles) await passerBilan(p.id);
    setPasses(await lireBilansPasses());
  }
  const noms = visibles.map((p) => p.nom);
  return (
    <>
      {visibles.length > 0 && file.length === 0 && (
        <section className="card" aria-labelledby="t-bilan" style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div className="grow" style={{ minWidth: 0 }}>
            <h2 id="t-bilan" className="titre-carte">
              {jour === 1 ? 'Bilan du lundi' : 'Bilan de la semaine'}
            </h2>
            <p className="small muted ellipsis">
              Trois questions{visibles.length > 1 ? ' par projet' : ''} · {noms.length > 2 ? `${noms.slice(0, 2).join(', ')} et ${noms.length - 2} autre${noms.length > 3 ? 's' : ''}` : noms.join(' et ')}
            </p>
          </div>
          <button className="btn-link muted" onClick={() => void passerTout()}>
            Pas cette semaine
          </button>
          <button className="btn btn-sm" onClick={() => setFile(visibles)}>
            Commencer
          </button>
        </section>
      )}
      {file[0] && <BilanLundi key={file[0].id} projet={file[0]} suivants={file.length - 1} onClose={() => setFile([])} onFini={() => setFile((f) => f.slice(1))} />}
    </>
  );
}

/* ---------- Le point d'étape ---------- */

export function PointEtape({ projet, onClose }: { projet: Projet; onClose: () => void }) {
  const { journal, taches, personnes, recharger } = useNoyau();
  const { toast } = useUi();
  const [sections, setSections] = useState<SectionPoint[]>(() => genererPoint(projet, { journal, taches, personnes }));
  const changer = (cle: string, texte: string) => setSections((s) => s.map((x) => (x.cle === cle ? { ...x, texte } : x)));
  const html = () => pointEnHtml(projet, sections);
  async function garder(sortie: 'pdf' | 'html' | 'note') {
    await noterPoint(projet);
    if (sortie === 'pdf') imprimer(html());
    if (sortie === 'html') telechargerHtml(projet, html());
    if (sortie === 'note') {
      const titre = `Point d’étape du ${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`;
      await creerNote(projet.id, titre, sections.map((s) => `## ${s.titre}\n\n${s.texte}`).join('\n\n'));
      toast({ message: `« ${titre} » rangé dans les notes du projet.` });
    }
    await recharger();
  }
  return (
    <Modal
      titre="Point d’étape"
      kicker={`${projet.nom}${projet.dernier_point ? ` · dernier point ${fmtRelatif(projet.dernier_point)}` : ''}`}
      onClose={onClose}
      wide
      actions={
        <>
          <button className="btn" onClick={() => void garder('note')}>
            Garder dans les notes
          </button>
          <button className="btn" onClick={() => void garder('html')}>
            Page web
          </button>
          <button className="btn btn-primary" onClick={() => void garder('pdf')}>
            Exporter en PDF
          </button>
        </>
      }
    >
      <p className="small muted">Préparé depuis le projet. Retouche ce que tu veux avant d’exporter.</p>
      {sections.map((s) => (
        <Field key={s.cle} label={s.titre}>
          <textarea className="input" rows={Math.min(8, Math.max(2, s.texte.split("\n").length + 1))} style={{ height: "auto", resize: "vertical", borderRadius: "var(--radius-md)", lineHeight: 1.5, paddingTop: 10, paddingBottom: 10 }} value={s.texte} onChange={(e) => changer(s.cle, e.target.value)} />
        </Field>
      ))}
    </Modal>
  );
}

/* ---------- La Frise du projet ---------- */

interface Marque {
  id: string;
  debut: number;
  fin: number;
  label: string;
  genre: 'tache' | 'faite' | 'echeance' | 'etape' | 'fin';
}

const SEMAINES = 12;

export function Frise({ projet }: { projet: Projet }) {
  const { taches, echeances, activites, recharger } = useNoyau();
  const [decalage, setDecalage] = useState(0);
  const [titre, setTitre] = useState('');
  const [jour, setJour] = useState('');
  const debut = addDays(startOfWeek(new Date()), -14 + decalage * 28);
  const fin = addDays(debut, SEMAINES * 7);
  const t0 = debut.getTime();
  const duree = fin.getTime() - t0;
  const pos = (ms: number) => Math.max(0, Math.min(100, ((ms - t0) / duree) * 100));
  const ms = (k: string) => new Date(k.length <= 10 ? `${k}T12:00:00` : k).getTime();
  const dans = (a: number, b = a) => b >= t0 && a <= fin.getTime();

  const lignes: { nom: string; marques: Marque[] }[] = [
    {
      nom: 'Étapes',
      marques: [
        ...activites.filter((a) => a.projet_id === projet.id && a.type === 'etape').map((a) => ({ id: a.id, debut: ms(a.date), fin: ms(a.date), label: a.texte.replace(/^Étape « (.+) »$/, '$1'), genre: 'etape' as const })),
        ...(projet.echeance ? [{ id: 'fin', debut: ms(projet.echeance), fin: ms(projet.echeance), label: 'Fin du projet', genre: 'fin' as const }] : []),
      ],
    },
    {
      nom: 'Échéances',
      marques: echeances.filter((e) => e.projet_id === projet.id).map((e) => ({ id: e.id, debut: ms(e.debut), fin: ms(e.debut), label: e.titre, genre: 'echeance' as const })),
    },
    {
      nom: 'Tâches',
      marques: taches
        .filter((t) => t.projet_id === projet.id && (t.echeance || t.debut))
        .map((t) => ({ id: t.id, debut: ms(t.debut ?? t.echeance!), fin: ms(t.echeance ?? t.debut!), label: t.titre, genre: t.fait ? ('faite' as const) : ('tache' as const) })),
    },
  ].map((l) => ({ ...l, marques: l.marques.filter((m) => dans(m.debut, m.fin)).sort((a, b) => a.debut - b.debut) }));

  // Les marques se rangent sur plusieurs rangs quand elles se chevauchent.
  const ranger = (m: Marque[]) => {
    const fins: number[] = [];
    return m.map((x) => {
      const g = pos(x.debut);
      let r = fins.findIndex((f) => f + 14 <= g);
      if (r < 0) r = fins.length;
      fins[r] = Math.max(g, pos(x.fin));
      return { ...x, rang: r };
    });
  };
  const pause = projet.pause && projet.pause_debut ? { a: pos(ms(projet.pause_debut)), b: pos(ms(projet.pause)) } : null;
  const auj = pos(Date.now());

  async function ajouter() {
    if (!titre.trim() || !jour) return;
    await ajouterTache(titre, projet.id, { echeance: jour });
    setTitre('');
    await recharger();
  }

  return (
    <section className="card card-col" aria-labelledby="t-frise">
      <div className="card-head">
        <h2 id="t-frise" className="titre-carte">
          Frise
        </h2>
        <div className="inline" style={{ gap: 4 }}>
          <button className="icon-btn sm" aria-label="Quatre semaines plus tôt" onClick={() => setDecalage((x) => x - 1)}>
            <span style={{ display: 'flex', transform: 'rotate(180deg)' }}><Icon name="chevronDroite" size={16} /></span>
          </button>
          <button className="btn-link" onClick={() => setDecalage(0)} disabled={decalage === 0}>
            Aujourd’hui
          </button>
          <button className="icon-btn sm" aria-label="Quatre semaines plus tard" onClick={() => setDecalage((x) => x + 1)}>
            <Icon name="chevronDroite" size={16} />
          </button>
        </div>
      </div>
      <div className="frise">
        <div className="frise-semaines">
          {Array.from({ length: SEMAINES }, (_, i) => {
            const d = addDays(debut, i * 7);
            return (
              <span key={i} className="tiny muted">
                {d.getDate() <= 7 || i === 0 ? d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '') : ''} {d.getDate()}
              </span>
            );
          })}
        </div>
        {lignes.map((l) => {
          const rangees = ranger(l.marques);
          const n = Math.max(1, ...rangees.map((m) => m.rang + 1));
          return (
            <div key={l.nom} className="frise-ligne">
              <span className="frise-nom small muted">{l.nom}</span>
              <div className="frise-piste" style={{ height: n * 30 + 6 }}>
                {pause && <span className="frise-pause" style={{ left: `${pause.a}%`, width: `${Math.max(0.5, pause.b - pause.a)}%` }} title="Pause" />}
                <span className="frise-auj" style={{ left: `${auj}%` }} />
                {rangees.map((m) => (
                  <span
                    key={m.id}
                    className={`frise-marque ${m.genre}`}
                    style={{ left: `${pos(m.debut)}%`, top: m.rang * 30 + 4, minWidth: m.fin > m.debut ? `${pos(m.fin) - pos(m.debut)}%` : undefined }}
                    title={`${m.label} · ${fmtJourLong(new Date(m.debut))}`}
                  >
                    {m.label}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
        {pause && <p className="tiny muted">Les hachures montrent la pause.</p>}
      </div>
      <div className="inline" style={{ gap: 8 }}>
        <input className="input grow" value={titre} onChange={(e) => setTitre(e.target.value)} placeholder="Ajouter une tâche datée" onKeyDown={(e) => e.key === 'Enter' && void ajouter()} />
        <input className="input" type="date" style={{ width: 170 }} value={jour} min={dayKey(startOfDay(new Date()))} onChange={(e) => setJour(e.target.value)} aria-label="Date de la tâche" />
        <button className="btn" onClick={() => void ajouter()} disabled={!titre.trim() || !jour}>
          Ajouter
        </button>
      </div>
    </section>
  );
}
