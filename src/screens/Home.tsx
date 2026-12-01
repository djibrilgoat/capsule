import { useMemo, useState } from 'react';
import { Icon } from '../brand/icons';
import { Lockup } from '../brand/Logo';
import type { App } from '../core/models';
import { daysBetween, fmtJourLong, sameDay, upper } from '../lib/dates';
import { MOD } from '../platform';
import { useNoyau } from '../state/noyau';
import { useUi, type Vue } from '../state/ui';
import { AmbianceSwitch, AppGlyph, ControlesFenetre, Menu, MenuItem, ThemeSwitch } from '../ui/kit';
import { ConnecterApp, ModifierApp, SupprimerApp, deplacer, useAppActions } from './apps/gestion';
import { MenuProfil, MinuteurChip } from './Shell';
import { connecteur } from '../core/connecteurs';
import { outil, vueInterne } from '../core/catalogue';

export const VUES_CAPSULE: { vue: Vue; nom: string; icone: string; label: string }[] = [
  { vue: 'orbite', nom: 'Orbite', icone: 'orbite', label: 'Orbite, vue d’ensemble' },
  { vue: 'constellation', nom: 'Constellation', icone: 'constellation', label: 'Constellation, fiche projet' },
  { vue: 'objectifs', nom: 'Objectifs', icone: 'objectifs', label: 'Objectifs' },
  { vue: 'controle', nom: 'Contrôle', icone: 'controle', label: 'Contrôle, briefings' },
  { vue: 'hublots', nom: 'Hublots', icone: 'hublots', label: 'Hublots, plusieurs apps côte à côte' },
];

/** Accueil : grille d'apps façon Odoo, sans barre latérale. */
export function Home() {
  const { user, apps, echeances, alertes } = useNoyau();
  const { aller, ouvrirApp, setPalette } = useUi();
  const { reordonner } = useAppActions();
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [edition, setEdition] = useState<{ app: App; quoi: 'modifier' | 'supprimer' | 'connecter' } | null>(null);
  const { deconnecter } = useAppActions();

  const now = new Date();
  const nbAujourdhui = echeances.filter((e) => sameDay(e.debut, now)).length;
  const nouveau = daysBetween(user.created_at, now) === 0;
  const visibles = useMemo(() => apps.filter((a) => a.etat !== 'masquee'), [apps]);

  function ouvrir(a: App) {
    const v = vueInterne(a.url);
    if (a.type === 'interne' && v) aller(v);
    else ouvrirApp(a.id);
  }

  return (
    <div className="home">
      <header className="topbar" data-tauri-drag-region>
        <Lockup size={32} />
        <span className="spacer" />
        <MinuteurChip />
        <AmbianceSwitch />
        <ThemeSwitch />
        <MenuProfil />
        <ControlesFenetre />
      </header>
      <main className="home-body vue-entree">
        <div style={{ textAlign: 'center' }}>
          <p className="kicker">
            {upper(fmtJourLong(now))} · {nbAujourdhui === 0 ? 'RIEN À L’AGENDA AUJOURD’HUI' : `${nbAujourdhui} ÉVÉNEMENT${nbAujourdhui > 1 ? 'S' : ''} AUJOURD’HUI`}
          </p>
          <h1 className="display display-xl" style={{ marginTop: 8 }}>
            {nouveau ? 'Bienvenue' : 'Bon retour'}, {user.prenom}.
          </h1>
        </div>

        <button className="search home-search" onClick={() => setPalette(true)} aria-label="Rechercher une app, un projet, un fichier">
          <Icon name="recherche" size={18} />
          <span className="grow">Rechercher une app, un projet, un fichier…</span>
          <span className="kbd">{MOD} K</span>
        </button>

        <nav aria-label="Apps" className="tiles">
          {VUES_CAPSULE.map((v) => (
            <button key={v.vue} className="tile" onClick={() => aller(v.vue)} aria-label={v.label}>
              <span className="tile-icon">
                <Icon name={v.icone} size={38} stroke={1.6} />
              </span>
              {v.vue === 'orbite' && alertes.length > 0 && (
                <span className="tile-badge" aria-label={`${alertes.length} alertes`}>
                  {alertes.length}
                </span>
              )}
              <span className="tile-name">{v.nom}</span>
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
      </main>
      {edition?.quoi === 'modifier' && <ModifierApp app={edition.app} onClose={() => setEdition(null)} />}
      {edition?.quoi === 'supprimer' && <SupprimerApp app={edition.app} onClose={() => setEdition(null)} />}
      {edition?.quoi === 'connecter' && (
        <ConnecterApp app={edition.app} connecteurId={outil(edition.app.outil)?.connecteur ?? connecteur(edition.app.connecteur)?.id ?? 'ical'} onClose={() => setEdition(null)} />
      )}
    </div>
  );
}
