import { useMemo, useState } from 'react';
import { Icon } from '../brand/icons';
import type { App } from '../core/models';
import { fmtJourLong, sameDay, upper } from '../lib/dates';
import { MOD } from '../platform';
import { useNoyau } from '../state/noyau';
import { useUi, type Vue } from '../state/ui';
import { AppGlyph, Menu, MenuItem } from '../ui/kit';
import { ConnecterApp, ModifierApp, SupprimerApp, deplacer, useAppActions } from './apps/gestion';
import { connecteur } from '../core/connecteurs';
import { outil, vueInterne } from '../core/catalogue';

/** Les deux entrées du dock. Un nom de l'univers spatial s'affiche toujours avec son sens. */
export const VUES_CAPSULE: { vue: Vue; nom: string; sens: string; icone: string; label: string }[] = [
  { vue: 'orbite', nom: 'Aujourd’hui', sens: 'ta journée', icone: 'orbite', label: 'Aujourd’hui, ta journée' },
  { vue: 'constellation', nom: 'Constellations', sens: 'tes projets', icone: 'constellation', label: 'Constellations, tes projets' },
];

/** Les outils sortis du premier plan : on les ouvre depuis le Menu ou les Réglages. */
export const OUTILS_CAPSULE: { vue: Vue; nom: string; sens: string; icone: string }[] = [
  { vue: 'objectifs', nom: 'Objectifs', sens: 'ce que tu vises', icone: 'objectifs' },
  { vue: 'budget', nom: 'Budget', sens: 'ce que tu peux dépenser', icone: 'budget' },
  { vue: 'grilles', nom: 'Grille', sens: 'tes tableaux', icone: 'tableur' },
  { vue: 'hublots', nom: 'Côte à côte', sens: 'deux à quatre apps', icone: 'hublots' },
  { vue: 'minuteur', nom: 'Minuteur', sens: '25 ou 50 minutes', icone: 'minuteur' },
];

/** Le nom affiché d'une vue, pour le dock flottant et les titres. */
export function nomVue(v: Vue, avecSens = false): string {
  const entree = VUES_CAPSULE.find((x) => x.vue === v);
  if (entree) return avecSens ? `${entree.nom} · ${entree.sens}` : entree.nom;
  return (
    OUTILS_CAPSULE.find((x) => x.vue === v)?.nom ??
    ({ reglages: 'Réglages', catalogue: 'Ajouter une app', controle: 'Contrôle' } as Partial<Record<Vue, string>>)[v] ??
    ''
  );
}

/**
 * Le Menu : la grille de tout ce qui n'est pas dans le dock (vues, outils, apps), façon Odoo.
 * Il s'affiche à côté du dock ; la barre de recherche ouvre la recherche (⌘K).
 */
export function Home() {
  const { apps, echeances, alertes } = useNoyau();
  const { aller, ouvrirApp, ouvrirMenu } = useUi();
  // Les outils faits maison déjà installés comme apps n'ont pas besoin d'une deuxième tuile.
  const vuesApps = new Set<string>(apps.filter((a) => a.etat !== 'masquee').map((a) => vueInterne(a.url) ?? ''));
  const tuilesCapsule: { vue: Vue | 'controle'; nom: string; sens: string; icone: string; label: string }[] = [
    ...VUES_CAPSULE,
    { vue: 'objectifs', nom: 'Objectifs', sens: 'ce que tu vises', icone: 'objectifs', label: 'Objectifs, ce que tu vises' },
    { vue: 'controle', nom: 'Contrôle', sens: 'ton assistant', icone: 'controle', label: 'Contrôle, pose une question à ton assistant' },
    ...OUTILS_CAPSULE.filter((o) => o.vue !== 'objectifs' && !vuesApps.has(o.vue)).map((o) => ({ vue: o.vue, nom: o.nom, sens: o.sens, icone: o.icone, label: `${o.nom}, ${o.sens}` })),
  ];
  const { reordonner } = useAppActions();
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [edition, setEdition] = useState<{ app: App; quoi: 'modifier' | 'supprimer' | 'connecter' } | null>(null);
  const { deconnecter } = useAppActions();

  const now = new Date();
  const nbAujourdhui = echeances.filter((e) => sameDay(e.debut, now)).length;
  const visibles = useMemo(() => apps.filter((a) => a.etat !== 'masquee'), [apps]);

  function ouvrir(a: App) {
    const v = vueInterne(a.url);
    if (a.type === 'interne' && v) aller(v);
    else ouvrirApp(a.id);
  }

  return (
    <div className="home">
      <div className="home-body vue-entree">
        <div style={{ textAlign: 'center' }}>
          <p className="kicker">
            {upper(fmtJourLong(now))} · {nbAujourdhui === 0 ? 'RIEN À L’AGENDA AUJOURD’HUI' : `${nbAujourdhui} ÉVÉNEMENT${nbAujourdhui > 1 ? 'S' : ''} AUJOURD’HUI`}
          </p>
          <h1 className="display display-xl" style={{ marginTop: 8 }}>
            Menu
          </h1>
        </div>

        <button className="search home-search" onClick={() => ouvrirMenu()} aria-label="Rechercher une app, un projet, un fichier, ou poser une question à Contrôle">
          <Icon name="recherche" size={18} />
          <span className="grow">Rechercher une app, un projet, un fichier…</span>
          <span className="kbd">{MOD} K</span>
        </button>

        <nav aria-label="Apps" className="tiles">
          {tuilesCapsule.map((v) => (
            <button key={v.vue} className="tile" title={`${v.nom} · ${v.sens}`} onClick={() => (v.vue === 'controle' ? ouvrirMenu('') : aller(v.vue))} aria-label={v.label}>
              <span className="tile-icon">
                <Icon name={v.icone} size={38} stroke={1.6} />
              </span>
              {v.vue === 'orbite' && alertes.length > 0 && (
                <span className="tile-badge" aria-label={`${alertes.length} alertes`}>
                  {alertes.length}
                </span>
              )}
              <span className="tile-name">{v.nom}</span>
              <span className="tile-sens">{v.sens}</span>
            </button>
          ))}
          {visibles.map((a) => (
            <div
              key={a.id}
              className={`tile${drag === a.id ? ' dragging' : ''}${over === a.id && drag !== a.id ? ' drop-target' : ''}`}
              draggable
              onDragStart={(e) => {
                setDrag(a.id);
                e.dataTransfer.effectAllowed = 'move';
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(a.id);
              }}
              onDragEnd={() => {
                setDrag(null);
                setOver(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (drag && drag !== a.id) void reordonner(deplacer(visibles.map((x) => x.id), drag, a.id));
                setDrag(null);
                setOver(null);
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                setEdition({ app: a, quoi: 'modifier' });
              }}
            >
              <button className="tile" onClick={() => ouvrir(a)} aria-label={`${a.nom}${a.etat === 'deconnectee' ? ', déconnectée' : ''}`} style={{ width: '100%' }}>
                <span className="tile-icon" style={a.etat === 'deconnectee' ? { borderStyle: 'dashed' } : undefined}>
                  <AppGlyph app={a} size={38} />
                </span>
                {a.synchro_etat === 'erreur' && <span className="tile-badge" style={{ background: 'var(--alerte)', color: 'var(--noir)' }} aria-label="Connecteur en panne">!</span>}
                <span className="tile-name">{a.nom}</span>
              </button>
              <div className="tile-menu">
                <Menu label={`Gérer ${a.nom}`}>
                  {(close) => (
                    <>
                      <MenuItem icon="reglages" onClick={() => { close(); setEdition({ app: a, quoi: 'modifier' }); }}>
                        Modifier
                      </MenuItem>
                      {outil(a.outil)?.connecteur && a.type !== 'connectee' && (
                        <MenuItem icon="lien" onClick={() => { close(); setEdition({ app: a, quoi: 'connecter' }); }}>
                          Connecter
                        </MenuItem>
                      )}
                      {a.type === 'connectee' && (
                        <MenuItem icon="sortir" onClick={() => { close(); void deconnecter(a); }}>
                          Déconnecter
                        </MenuItem>
                      )}
                      <div className="menu-sep" />
                      <MenuItem icon="poubelle" danger onClick={() => { close(); setEdition({ app: a, quoi: 'supprimer' }); }}>
                        Supprimer
                      </MenuItem>
                    </>
                  )}
                </Menu>
              </div>
            </div>
          ))}
          <button className="tile" onClick={() => aller('reglages')}>
            <span className="tile-icon">
              <Icon name="reglages" size={38} stroke={1.6} />
            </span>
            <span className="tile-name">Réglages</span>
          </button>
          <button className="tile add" onClick={() => aller('catalogue')}>
            <span className="tile-icon">
              <Icon name="ajouter" size={34} />
            </span>
            <span className="tile-name">Ajouter</span>
          </button>
        </nav>
        <p className="small muted" style={{ textAlign: 'center' }}>
          Glisse les apps pour les réordonner. Clic droit pour les gérer.
        </p>
      </div>
      {edition?.quoi === 'modifier' && <ModifierApp app={edition.app} onClose={() => setEdition(null)} />}
      {edition?.quoi === 'supprimer' && <SupprimerApp app={edition.app} onClose={() => setEdition(null)} />}
      {edition?.quoi === 'connecter' && (
        <ConnecterApp app={edition.app} connecteurId={outil(edition.app.outil)?.connecteur ?? connecteur(edition.app.connecteur)?.id ?? 'ical'} onClose={() => setEdition(null)} />
      )}
    </div>
  );
}
