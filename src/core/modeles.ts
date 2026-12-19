/** Modèles de projet : six départs prêts à l'emploi, avec leurs étapes et leurs premières tâches. */
import type { ProjetType } from './models';

export interface ModeleProjet {
  id: string;
  nom: string;
  type: ProjetType;
  etapes: string[];
  passages: Record<string, string>;
  exemple: { probleme: string; pour_qui: string; resultat_vise: string };
  taches: string[];
}

export const MODELES: ModeleProjet[] = [
  {
    id: 'app',
    nom: 'App ou site',
    type: 'entrepreneurial',
    etapes: ['Idée', 'Problème vérifié', 'Maquette', 'Première version', 'En ligne'],
    passages: { '1': 'As-tu parlé à au moins cinq personnes concernées par le problème ?', '3': 'Trois personnes ont-elles testé la maquette sans ton aide ?' },
    exemple: { probleme: 'Les étudiants ne trouvent pas de salle libre pour réviser.', pour_qui: 'Les étudiants du campus.', resultat_vise: '50 réservations par semaine.' },
    taches: ['Interroger cinq personnes qui ont le problème', 'Lister les trois écrans indispensables', 'Dessiner la maquette à la main', 'Choisir l’outil : code ou sans code', 'Faire tester la maquette à trois personnes'],
  },
  {
    id: 'asso',
    nom: 'Association ou événement',
    type: 'perso',
    etapes: ['Idée', 'Équipe', 'Organisation', 'Communication', 'Jour J', 'Bilan'],
    passages: { '4': 'Le lieu, la date et les rôles de chacun sont-ils confirmés ?' },
    exemple: { probleme: 'Les nouveaux arrivants ne connaissent personne.', pour_qui: 'Les premières années.', resultat_vise: '80 personnes à la soirée d’intégration.' },
    taches: ['Fixer la date et le lieu', 'Répartir les rôles dans l’équipe', 'Faire un budget prévisionnel', 'Demander la salle ou l’autorisation', 'Préparer l’affiche'],
  },
  {
    id: 'marque',
    nom: 'Marque ou boutique',
    type: 'entrepreneurial',
    etapes: ['Idée', 'Clients trouvés', 'Premier produit', 'Premières ventes', 'Ventes régulières'],
    passages: { '3': 'Dix personnes ont-elles payé, sans être de ta famille ?' },
    exemple: { probleme: 'Les sweats de la fac sont chers et moches.', pour_qui: 'Les étudiants de l’école.', resultat_vise: '100 sweats vendus avant juin.' },
    taches: ['Décrire le client idéal en une phrase', 'Trouver trois concurrents et leurs prix', 'Fabriquer ou commander un premier lot', 'Ouvrir la boutique', 'Vendre aux dix premières personnes'],
  },
  {
    id: 'contenu',
    nom: 'Contenu : chaîne, podcast, blog',
    type: 'perso',
    etapes: ['Idée', 'Ligne éditoriale', 'Premiers épisodes', 'Publication régulière', 'Communauté'],
    passages: { '3': 'As-tu publié trois fois au rythme prévu ?' },
    exemple: { probleme: 'Personne n’explique simplement le droit du travail aux étudiants.', pour_qui: 'Les étudiants qui ont un job.', resultat_vise: '1 000 abonnés en six mois.' },
    taches: ['Écrire la promesse en une phrase', 'Lister dix idées de sujets', 'Produire un premier épisode test', 'Choisir un rythme de publication', 'Publier et demander trois avis'],
  },
  {
    id: 'concours',
    nom: 'Concours',
    type: 'entrepreneurial',
    etapes: ['Inscription', 'Dossier', 'Pitch', 'Jury', 'Résultat'],
    passages: { '2': 'Le dossier répond-il à chaque critère du règlement ?' },
    exemple: { probleme: 'Le problème que ton projet résout, en une phrase.', pour_qui: 'Le public visé par ton projet.', resultat_vise: 'Passer en finale.' },
    taches: ['Lire le règlement et noter les critères', 'Noter la date limite du dossier', 'Rédiger le résumé du projet', 'Préparer le pitch de trois minutes', 'Répéter devant deux personnes'],
  },
  {
    id: 'tutore',
    nom: 'Projet tutoré qui continue',
    type: 'cours',
    etapes: ['Reprise', 'Objectifs du semestre', 'Production', 'Soutenance', 'Note'],
    passages: { '1': 'Le tuteur a-t-il validé les objectifs du semestre ?' },
    exemple: { probleme: 'Ce que le projet doit résoudre, repris du semestre dernier.', pour_qui: 'Le commanditaire ou les utilisateurs.', resultat_vise: 'Une version présentable à la soutenance.' },
    taches: ['Relire ce qui a été fait le semestre dernier', 'Fixer un rendez-vous avec le tuteur', 'Répartir les tâches dans l’équipe', 'Noter les décisions déjà prises', 'Préparer le premier point d’étape'],
  },
];
