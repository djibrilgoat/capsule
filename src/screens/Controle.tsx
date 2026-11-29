import { useEffect, useState, type FormEvent } from 'react';
import { Icon } from '../brand/icons';
import { SUGGESTIONS, genererBriefing, phraseSources, poserQuestion, reglagesControle, type ReponseControle, type ReglagesControle } from '../core/controle';
import { etatOllama, type EtatMoteur } from '../core/controle/ollama';
import { fmtJourCourt } from '../lib/dates';
import { useNoyau } from '../state/noyau';
import { useUi } from '../state/ui';
import { PageHead } from '../ui/kit';
import { RefsChips } from './Orbite';

/** Contrôle : briefings, questions libres, sources citées. Conseille, n'agit pas. */
export function Controle() {
  const { briefings, noyau, recharger } = useNoyau();
  const { question, aller } = useUi();
  const [q, setQ] = useState(question ?? '');
  const [rep, setRep] = useState<ReponseControle | null>(null);
  const [busy, setBusy] = useState(false);
  const [filtre, setFiltre] = useState<'tous' | 'jour' | 'semaine'>('tous');
  const [tri, setTri] = useState<'desc' | 'asc'>('desc');
  const [moteur, setMoteur] = useState<EtatMoteur | null>(null);
  const [reg, setReg] = useState<ReglagesControle | null>(null);
  const [regen, setRegen] = useState(false);

  useEffect(() => {
    void reglagesControle().then((r) => {
      setReg(r);
      void etatOllama(r.modele).then(setMoteur);
    });
  }, []);

  async function demander(texte = q) {
    const t = texte.trim() || SUGGESTIONS[0];
    setQ(t);
    setBusy(true);
    try {
      setRep(await poserQuestion(t, noyau));
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (question) void demander(question);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question]);

  const liste = briefings
    .filter((b) => filtre === 'tous' || b.type === filtre)
    .sort((a, b) => (tri === 'desc' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)));

  const etatTexte =
    reg?.moteur === 'off'
      ? 'Contrôle est désactivé. Les alertes restent actives.'
      : reg?.moteur === 'regles'
        ? 'Mode simple : rédaction par règles, sans modèle.'
        : moteur?.pret
          ? `Modèle local : ${moteur.modele} via Ollama.`
          : moteur?.disponible
            ? `Ollama est là, mais le modèle ${moteur.modele} n’est pas encore téléchargé.`
            : 'Mode simple : aucun modèle local détecté. Installe Ollama pour des réponses rédigées.';

  return (
    <div className="page stack">
      <PageHead kicker="IA locale · rien ne quitte ton ordinateur" titre="Contrôle">
        <button className="btn" onClick={() => aller('reglages')}>
          <Icon name="reglages" size={16} />
          Moteur
        </button>
      </PageHead>
      <p className="small muted" style={{ marginTop: -12 }}>
        {etatTexte}
      </p>

      <section className="card card-col" style={{ gap: 14 }}>
        <form
          className="stack-sm"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            void demander();
          }}
        >
          <label htmlFor="ask" className="kicker">
            Pose une question sur ton travail
          </label>
          <div className="inline">
            <input
              id="ask"
              className="input"
              style={{ flex: '1 1 320px', height: 48 }}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Ex. : sur quoi devrais-je me concentrer ?"
            />
            <button className="btn btn-primary btn-lg" disabled={busy}>
              {busy ? 'Réflexion…' : 'Demander'}
            </button>
          </div>
        </form>
        <div className="inline" style={{ gap: 8 }}>
          {SUGGESTIONS.map((s) => (
            <button key={s} className="pill sm" style={{ fontWeight: 500 }} onClick={() => void demander(s)}>
              {s}
            </button>
          ))}
        </div>
        {rep && (
          <div className="card" style={{ background: 'var(--sunken)', padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }} aria-live="polite">
            <p className="small vt strong">Contrôle · « {rep.question} »</p>
            <p style={{ fontSize: 17, fontWeight: 600 }}>{rep.intro}</p>
            {rep.points.length > 0 && (
              <ol style={{ margin: 0, paddingLeft: 22, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {rep.points.map((p, i) => (
                  <li key={i}>
                    {p.texte}
                    <RefsChips refs={p.refs} />
                  </li>
                ))}
              </ol>
            )}
            <p className="small muted">
              {phraseSources(rep.sources)}
              {rep.moteur !== 'regles' ? ` · ${rep.moteur.replace('ollama:', '')}` : ''}
            </p>
          </div>
        )}
      </section>

      <div className="inline">
        <h2 className="kicker">Briefings</h2>
        <span className="spacer" />
        <div role="group" aria-label="Filtrer" className="inline" style={{ gap: 6 }}>
          {(
            [
              ['tous', 'Tous'],
              ['jour', 'Journaliers'],
              ['semaine', 'Hebdo'],
            ] as const
          ).map(([k, l]) => (
            <button key={k} className="pill sm" aria-pressed={filtre === k} onClick={() => setFiltre(k)}>
              {l}
            </button>
          ))}
        </div>
        <button className="btn btn-sm" onClick={() => setTri((t) => (t === 'desc' ? 'asc' : 'desc'))}>
          Trier : {tri === 'desc' ? 'plus récents' : 'plus anciens'}
        </button>
        <button
          className="btn btn-sm"
          disabled={regen}
          onClick={async () => {
            setRegen(true);
            await genererBriefing('jour', noyau);
            await recharger();
            setRegen(false);
          }}
        >
          <Icon name="recharger" size={14} />
          {regen ? 'Rédaction…' : 'Refaire celui du jour'}
        </button>
      </div>
      <div className="stack-sm" style={{ gap: 14 }}>
        {liste.map((b) => (
          <article key={b.id} className="card" style={{ padding: '20px 24px', display: 'flex', flexWrap: 'wrap', gap: '12px 24px' }}>
            <div style={{ flex: '0 0 170px' }}>
              <p className="strong">{b.type === 'semaine' ? `Semaine du ${fmtJourCourt(b.date + 'T12:00:00').replace(/^\w+ /, '')}` : fmtJourCourt(b.date + 'T12:00:00')}</p>
              <span className={`tag${b.type === 'semaine' ? ' soft' : ''}`} style={{ marginTop: 6 }}>
                {b.type === 'jour' ? 'Journalier' : 'Hebdo'}
              </span>
            </div>
            <div style={{ flex: '1 1 360px', minWidth: 0 }}>
              <p className="strong" style={{ marginBottom: 6 }}>
                {b.resume}
              </p>
              <ul className="muted" style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 4 }}>
                {b.points.map((p, i) => (
                  <li key={i}>{p.texte}</li>
                ))}
              </ul>
              <p className="tiny muted" style={{ marginTop: 8 }}>
                {phraseSources(b.sources)}
                {b.moteur !== 'regles' ? ` · ${b.moteur.replace('ollama:', '')}` : ''}
              </p>
            </div>
          </article>
        ))}
        {liste.length === 0 && <p className="muted">Aucun briefing pour ce filtre.</p>}
      </div>
    </div>
  );
}
