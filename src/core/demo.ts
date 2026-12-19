import { addDays, dayKey, startOfDay, startOfWeek } from '../lib/dates';
import { uuid } from '../lib/uuid';
import { CATEGORIES, outil } from './catalogue';
import type { App, Espace, EspaceType, Table, TableMap } from './models';
import { PASSAGES } from './projets';
import { getReglage, insert, list, remove, setReglage } from './repo';

/**
 * Exemple d'un étudiant porteur de projet (cours, projet entrepreneurial, petit job),
 * daté par rapport à aujourd'hui. Tout ce qui est créé est retirable d'un clic.
 */

type Trace = { table: Table; id: string };

export const aExemple = async () => (await getReglage<Trace[]>('demo', [])).length > 0;

export async function chargerExemple(now = new Date()): Promise<void> {
  if (await aExemple()) return;
  const trace: Trace[] = [];
  const add = async <T extends Table>(table: T, data: Parameters<typeof insert<T>>[1]): Promise<TableMap[T]> => {
    const row = await insert(table, data);
    trace.push({ table, id: row.id });
    return row;
  };
  const jour = startOfDay(now);
  const at = (j: number, h: number, m = 0) => {
    const d = addDays(jour, j);
    d.setHours(h, m, 0, 0);
    return d.toISOString();
  };

  // Espaces
  const espaces = await list('espaces');
  const espace = async (type: EspaceType, nom: string): Promise<Espace> =>
    espaces.find((e) => e.type === type) ?? (await add('espaces', { nom, type, ordre: espaces.length + trace.length }));
  const etudes = await espace('etudes', 'Études');
  const perso = await espace('perso', 'Mes projets');
  const job = await espace('job', 'Job');

  // Apps utilisées par l'exemple
  const apps = await list('apps');
  const app = async (outilId: string, espacesIds: string[]): Promise<App> => {
    const o = outil(outilId)!;
    const ex = apps.find((a) => a.outil === outilId) ?? apps.find((a) => a.nom === o.nom);
    if (ex) return ex;
    const created = await add('apps', {
      nom: o.nom,
      categorie: o.categorie,
      type: 'simple',
      url: o.urlADemander ? 'https://moodle.org/demo' : o.url,
      icone: CATEGORIES[o.categorie].icone,
      etat: 'active',
      espaces: espacesIds,
      masquee_dans: [],
      ordre: apps.length + trace.length,
      outil: o.id,
      config: {},
    });
    apps.push(created);
    return created;
  };
  const tous = [etudes.id, perso.id, job.id];
  const agenda = await app('google-agenda', tous);
  const notion = await app('notion', [etudes.id, perso.id]);
  const gh = await app('github', [etudes.id, perso.id]);
  const cf = await app('cloudflare', [perso.id]);
  const meet = await app('meet', [etudes.id, perso.id]);
  const moodle = await app('moodle', [etudes.id]);
  const drive = await app('google-drive', [etudes.id, perso.id]);
  const src = (a: App) => `app:${a.id}`;

  // Personnes
  const ines = await add('personnes', { nom: 'Inès', role: 'camarade', contact: null });
  const prof = await add('personnes', { nom: 'M. Lefèvre', role: 'prof', contact: null });
  const lea = await add('personnes', { nom: 'Léa', role: 'camarade', contact: null });

  // Projets
  const rendu = 14;
  const boul = await add('projets', {
    nom: 'Covoit campus',
    type: 'entrepreneurial',
    espace_id: perso.id,
    etapes: ['Idée', 'Problème vérifié', 'Prototype', 'Premiers utilisateurs', 'Lancement'],
    etape_courante: 2,
    echeance: at(rendu, 18),
    statut: 'actif',
    description: 'Avec Inès · incubateur du campus',
    mots_cles: ['covoit', 'covoiturage'],
    probleme: 'Les étudiants loin du campus ratent les cours du matin',
    pour_qui: 'Les étudiants de l’IUT sans voiture',
    resultat_vise: '30 trajets partagés par semaine',
    prochaine_etape: 'Faire tester le prototype à 5 étudiants',
    passages: PASSAGES.entrepreneurial,
  });
  const tut = await add('projets', {
    nom: 'Projet tutoré — appli mobile',
    type: 'cours',
    espace_id: etudes.id,
    etapes: ['Sujet', 'Maquettes', 'Développement', 'Soutenance', 'Note'],
    etape_courante: 2,
    echeance: at(rendu, 18),
    statut: 'actif',
    description: 'Groupe de 4 · tuteur : M. Lefèvre',
    mots_cles: ['projet tutoré', 'tutoré', 'appli mobile'],
  });
  const mem = await add('projets', {
    nom: 'Mémoire de fin d’année',
    type: 'cours',
    espace_id: etudes.id,
    etapes: ['Sujet', 'Recherches', 'Rédaction', 'Relecture', 'Soutenance'],
    etape_courante: 2,
    echeance: at(160, 12),
    statut: 'actif',
    description: 'Sujet : l’identité visuelle des marques locales',
    mots_cles: ['mémoire', 'memoire'],
  });
  const port = await add('projets', {
    nom: 'Portfolio créatif',
    type: 'perso',
    espace_id: perso.id,
    etapes: ['Idée', 'Design', 'Développement', 'En ligne', 'Diffusé'],
    etape_courante: 1,
    echeance: null,
    statut: 'actif',
    description: 'Vitrine pour démarcher des studios',
    mots_cles: ['portfolio'],
  });
  await add('projet_personnes', { projet_id: boul.id, personne_id: ines.id });
  await add('projet_personnes', { projet_id: tut.id, personne_id: prof.id });
  await add('projet_personnes', { projet_id: tut.id, personne_id: lea.id });

  // Tâches : une prochaine action pour moi, une pour Inès
  const tache = (titre: string, projetId: string, i: number, p: { priorite?: number; statut?: 'a_faire' | 'en_cours'; responsable_id?: string | null; echeance?: string | null; duree?: number } = {}) =>
    add('taches', {
      titre,
      projet_id: projetId,
      fait: 0,
      fait_le: null,
      echeance: p.echeance ?? null,
      duree: p.duree ?? 60,
      priorite: p.priorite ?? 2,
      ordre: i,
      reporte_au: null,
      statut: p.statut ?? 'a_faire',
      responsable_id: p.responsable_id ?? null,
      debut: null,
      description: null,
      cases: [],
      position: i + 1,
    });
  await tache('Faire tester le prototype à 5 étudiants', boul.id, 0, { priorite: 3, echeance: dayKey(addDays(jour, 3)) });
  await tache('Préparer le pitch de la démo', boul.id, 1, { statut: 'en_cours', responsable_id: ines.id, echeance: dayKey(addDays(jour, rendu - 1)) });
  await tache('Écrire le chapitre 3', mem.id, 0, { duree: 90 });

  // Agenda du jour, tous Espaces confondus
  const ev = (titre: string, debut: string, fin: string | null, type: string, espaceId: string, projetId: string | null, url: string | null = null) =>
    add('echeances', { titre, debut, fin, journee: 0, type: type as never, source: 'demo', url, espace_id: espaceId, projet_id: projetId });
  await ev('Partiel — Comptabilité', at(0, 9), at(0, 11), 'partiel', etudes.id, null);
  await ev('Entretiens utilisateurs — Covoit campus', at(0, 14), at(0, 14, 30), 'reunion', perso.id, boul.id, 'https://meet.google.com/abc-defg-hij');
  await ev('Révisions — Marketing (Pomodoro)', at(0, 17), at(0, 18), 'revision', etudes.id, null);
  await ev('Service au restaurant', at(0, 18, 30), at(0, 23), 'travail', job.id, null);
  await ev('Réunion de groupe — projet tutoré', at(2, 18), at(2, 19), 'reunion', etudes.id, tut.id, 'https://meet.google.com/xyz-abcd-efg');
  await ev('RDV directeur de mémoire', at(5, 10), at(5, 11), 'rdv', etudes.id, mem.id);
  await ev('Rendu projet tutoré', at(rendu, 18), null, 'rendu', etudes.id, tut.id);
  await ev('Démo à l’incubateur — Covoit campus', at(rendu, 12), null, 'rendu', perso.id, boul.id);
  await ev('Lancement avec Inès — Covoit campus', at(-20, 10), at(-20, 11), 'reunion', perso.id, boul.id);
  await ev('Point prototype — Covoit campus', at(-8, 15), at(-8, 15, 30), 'reunion', perso.id, boul.id);

  // Liens vers les éléments externes
  const lien = (projetId: string, a: App, titre: string, type: string, url: string, externe: string | null = null) =>
    add('liens', { projet_id: projetId, app_id: a.id, app_source: a.nom, titre, type: type as never, url, externe_id: externe, statut: 'actif' });
  const lb = [
    await lien(boul.id, notion, 'Entretiens utilisateurs', 'page', 'https://www.notion.so'),
    await lien(boul.id, notion, 'Parcours du prototype', 'page', 'https://www.notion.so'),
    await lien(boul.id, notion, 'Questions à poser', 'page', 'https://www.notion.so'),
    await lien(boul.id, notion, 'Suivi des testeurs', 'page', 'https://www.notion.so'),
    await lien(boul.id, gh, 'covoit-campus/app', 'depot', 'https://github.com'),
    await lien(boul.id, cf, 'covoit-campus.pages.dev', 'site', 'https://dash.cloudflare.com'),
  ];
  const lt = [
    await lien(tut.id, gh, 'groupe-4/appli-mobile', 'depot', 'https://github.com'),
    await lien(tut.id, notion, 'Répartition des tâches', 'page', 'https://www.notion.so'),
    await lien(tut.id, notion, 'Cahier de recette', 'page', 'https://www.notion.so'),
    await lien(tut.id, moodle, 'Consignes de soutenance', 'page', 'https://moodle.org/demo'),
    await lien(tut.id, cf, 'demo-appli.pages.dev', 'site', 'https://dash.cloudflare.com'),
  ];
  const lm = [
    await lien(mem.id, notion, 'Plan du mémoire', 'page', 'https://www.notion.so'),
    await lien(mem.id, notion, 'Chapitre 2', 'page', 'https://www.notion.so'),
    await lien(mem.id, drive, 'Sources et articles', 'dossier', 'https://drive.google.com'),
  ];
  const lp = [
    await lien(port.id, gh, 'portfolio', 'depot', 'https://github.com'),
    await lien(port.id, cf, 'mon-portfolio.fr', 'site', 'https://dash.cloudflare.com'),
  ];

  // Fil d'activité
  const act = (projetId: string, a: App, texte: string, type: string, date: string, lienId: string | null = null) =>
    add('activites', { projet_id: projetId, source: src(a), texte, type: type as never, date, lien_id: lienId, externe_id: uuid() });
  const commits = async (projetId: string, l: string, n: number, msgs: string[], depuis: number) => {
    for (let i = 0; i < n; i++) {
      const d = new Date(now.getTime() - (2 + i * ((depuis * 24) / n)) * 3_600_000);
      await act(projetId, gh, `Commit « ${msgs[i % msgs.length]} »`, 'commit', d.toISOString(), l);
    }
  };
  await commits(boul.id, lb[4].id, 12, ['carte des trajets', 'connexion avec l’e-mail étudiant', 'réserver une place', 'notifications', 'profil conducteur', 'page d’accueil'], 20);
  await act(boul.id, notion, 'Prototype testé par 3 étudiants', 'note', at(-1, 16), lb[1].id);
  await act(boul.id, cf, 'Prototype en ligne', 'site', at(-5, 11), lb[5].id);
  await commits(tut.id, lt[0].id, 20, ['écran de connexion', 'navigation', 'tests de l’API', 'liste des cours', 'notifications'], 30);
  await act(tut.id, gh, 'Léa a poussé « écran de connexion »', 'commit', new Date(now.getTime() - 3_600_000).toISOString(), lt[0].id);
  await act(tut.id, moodle, 'Consignes de soutenance publiées', 'document', at(-1, 9), lt[3].id);
  await act(tut.id, notion, 'Répartition des tâches mise à jour', 'note', at(-5, 20), lt[1].id);
  await act(mem.id, notion, 'Chapitre 2 terminé', 'note', at(-1, 22), lm[1].id);
  await act(mem.id, drive, '6 sources ajoutées', 'document', at(-5, 14), lm[2].id);
  await commits(port.id, lp[0].id, 7, ['grille des projets', 'page à propos', 'animations'], 25);
  await act(port.id, cf, 'Domaine réservé', 'site', at(-8, 12), lp[1].id);
  await act(boul.id, meet, 'Réunion de lancement avec Inès', 'reunion', at(-20, 11));

  // Objectifs
  const mars = new Date(now.getFullYear() + (now.getMonth() >= 2 ? 1 : 0), 2, 1, 23, 59).toISOString();
  const o1 = await add('objectifs', { nom: '30 trajets partagés par semaine', espace_id: perso.id, projet_id: boul.id, mode: 'manuel', cible: 30, unite: 'trajets', regle: {}, echeance: mars, epingle: 1, debut: at(-75, 9), valeur: 8, jalons: [] });
  const o2 = await add('objectifs', {
    nom: 'Valider mon semestre',
    espace_id: etudes.id,
    mode: 'etapes',
    cible: 6,
    unite: 'UE',
    epingle: 1,
    debut: at(-80, 9),
    echeance: at(45, 18),
    valeur: 0,
    regle: {},
    jalons: [
      { id: uuid(), label: 'UE 1 — Gestion', fait: true },
      { id: uuid(), label: 'UE 2 — Marketing', fait: true },
      { id: uuid(), label: 'UE 3 — Anglais', fait: true },
      { id: uuid(), label: 'UE 4 — Projet tutoré', fait: true },
      { id: uuid(), label: 'UE 5 — Comptabilité', fait: false },
      { id: uuid(), label: 'UE 6 — Mémoire', fait: false },
    ],
  });
  const o3 = await add('objectifs', { nom: '40 h de révisions', espace_id: etudes.id, mode: 'minuteur', cible: 40, unite: 'h', echeance: at(21, 18), epingle: 1, debut: at(-14, 9), valeur: 0, regle: {}, jalons: [] });
  await add('objectifs', { nom: 'Économiser pour un Mac', espace_id: job.id, mode: 'manuel', cible: 1500, unite: '€', valeur: 820, echeance: at(120, 18), epingle: 0, debut: at(-60, 9), regle: {}, jalons: [] });
  await add('objectif_projets', { objectif_id: o1.id, projet_id: boul.id });
  await add('objectif_projets', { objectif_id: o2.id, projet_id: tut.id });
  await add('objectif_projets', { objectif_id: o2.id, projet_id: mem.id });
  for (let i = 0; i < 12; i++) {
    const debut = at(-13 + i, 17);
    await add('minuteur_sessions', { objectif_id: o3.id, debut, fin: new Date(new Date(debut).getTime() + 90 * 60_000).toISOString(), minutes: 90, projet_id: null });
  }

  // Historique de briefings
  const pts = (t: string[]) => t.map((texte) => ({ texte, refs: [{ type: 'projet' as const, id: tut.id, label: tut.nom, source: 'projets' }] }));
  await add('briefings', { date: dayKey(addDays(now, -1)), type: 'jour', resume: 'Bonne journée pour avancer le code.', points: pts(['Aucune réunion avant 16:00.', 'Le projet tutoré a 2 tâches en retard sur le planning du groupe.']), sources: ['tes projets'], moteur: 'regles' });
  await add('briefings', { date: dayKey(addDays(now, -2)), type: 'jour', resume: 'Une échéance proche à surveiller.', points: pts(['Covoit campus : 3 testeurs sur 5, il en manque deux avant la démo.', '15 h de révisions sur 40 : il faut 3 h par jour pour tenir.']), sources: ['tes projets', 'tes objectifs'], moteur: 'regles' });
  await add('briefings', { date: dayKey(addDays(startOfWeek(now), -7)), type: 'semaine', resume: 'Semaine productive sur Covoit campus.', points: pts(['Covoit campus : le prototype est en ligne.', 'Mémoire : chapitre 2 bien avancé, chapitre 3 pas commencé.', 'Projet tutoré : 3 tâches sur 5.']), sources: ['tes projets'], moteur: 'regles' });

  void agenda;
  await setReglage('demo', trace);
  await oublierBriefingsCourants(now);
}

export async function retirerExemple(now = new Date()): Promise<void> {
  const trace = await getReglage<Trace[]>('demo', []);
  for (const t of [...trace].reverse()) await remove(t.table, t.id);
  await setReglage('demo', []);
  await oublierBriefingsCourants(now);
}

/** Les briefings du jour et de la semaine sont refaits avec les nouvelles données. */
async function oublierBriefingsCourants(now: Date) {
  for (const b of await list('briefings', '(type = ? AND date = ?) OR (type = ? AND date = ?)', ['jour', dayKey(now), 'semaine', dayKey(startOfWeek(now))]))
    await remove('briefings', b.id);
}
