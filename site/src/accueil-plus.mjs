// Accueil v0.12 : les trois piliers (Aujourd’hui, Constellations, Contrôle), les apps faites maison,
// « Et aussi », le comparatif et la pile finale. Textes FR et EN.
import config from '../config.mjs';

const v = config.version;

export const T2 = {
  fr: {
    noteHeros: 'dix minutes, et c’est rangé',
    orbite: {
      note: 'il s’est rempli tout seul',
      surtitre: 'AUJOURD’HUI · TA JOURNÉE',
      titre: ['TA JOURNÉE,', 'DÉJÀ ORGANISÉE.'],
      texte: 'Aujourd’hui répond à une seule question : où j’en suis aujourd’hui ? Capsule pose tes tâches dans les trous de ton vrai agenda, et ne touche jamais à un cours, une réunion ou une heure de travail.',
      points: [
        ['Le plan du jour', 'Trois gros blocs au plus, une pause entre deux. Les tâches de 30 minutes se glissent dans les creux. L’ordre suit les dates limites, puis la priorité.'],
        ['« Pas aujourd’hui »', 'Un clic, et Capsule refait le plan. Depuis chaque bloc, tu lances le minuteur ou tu l’envoies dans Google Agenda.'],
        ['Les alertes avant la casse', 'Deux échéances le même jour, une facture impayée, un projet qui dort, une dépense qui dérape. Tu le vois le matin, pas la veille.'],
        ['La carte des projets', 'Tous tes projets en orbite. Ceux qui pressent ressortent, et les objectifs qu’ils partagent les relient.'],
      ],
      maquette: {
        alt: 'Le plan du jour dans Aujourd’hui : un cours et un service au café restent fixes, trois tâches sont placées entre les deux, et une alerte signale un dossier qui ne tiendra pas avant sa date limite.',
        tete: 'Plan du jour',
        jour: 'Mardi',
        lignes: [
          ['08:00', 'Cours · Droit des affaires', 'Agenda', 'fixe'],
          ['10:15', 'Maquette du site Boulangerie', '1 h 30 · haute', 'bloc'],
          ['12:00', 'Pause', '', 'pause'],
          ['13:30', 'Fiche de révision, chapitre 4', '45 min', 'bloc'],
          ['15:00', 'Service au café', 'Agenda', 'fixe'],
          ['19:30', 'Relancer la facture n°12', '15 min', 'petit'],
        ],
        alerte: 'Ça ne rentre pas avant le 12 décembre : dossier de stage',
      },
    },

    constellation: {
      note: 'tout le projet, sur une page',
      surtitre: 'CONSTELLATION · TES PROJETS',
      titre: ['ÉCLATÉ DANS 6 APPS.', 'RÉUNI SUR UNE PAGE.'],
      texte: 'Notion range des pages, Drive des fichiers, GitHub du code. Aucun ne relie le mail, le commit, la facture et le rendez-vous d’un même projet. Tu choisis un projet, et Constellation met tout ce qui le concerne sur un écran, juste avant ton appel ou ton rendu.',
      points: [
        ['Les étapes du projet', 'Prospect, devis signé, en cours, livré, payé. Pour un cours : sujet, recherches, production, soutenance, note. Un clic pour passer à la suivante.'],
        ['Les compteurs', 'Réunions, commits, pages de notes, et le montant facturé ou à facturer. Chacun s’ouvre d’un clic.'],
        ['Le fil d’activité', 'Les dix derniers événements avec leur source : un commit, une note, un devis, une réunion passée.'],
        ['Relié en deux clics', '« Relier un élément », une app, une adresse. Notion, GitHub, ton agenda et tes factures se mettent à jour tout seuls.'],
      ],
      maquette: {
        alt: 'La Constellation du projet « Site Boulangerie » : au centre le projet, autour la page Notion, le dépôt GitHub, le dossier Drive, une grille, le devis à 1 800 euros, le client et le prochain rendez-vous.',
        projet: 'Site Boulangerie',
        astres: ['Notion', 'GitHub', 'Drive', 'Grille', 'Devis 1 800 €', 'Client', 'RDV jeudi'],
        etapes: ['Prospect', 'Devis signé', 'En cours', 'Livré', 'Payé'],
      },
    },

    controle: {
      note: 'à lire avec ton café',
      surtitre: 'CONTRÔLE · TON ASSISTANT',
      titre: ['UN BRIEFING CHAQUE MATIN.', 'SANS QUITTER TA MACHINE.'],
      texte: 'Contrôle est l’IA de Capsule. Elle lit ce que Capsule sait de ton travail et te dit par quoi commencer. Elle tourne sur ton ordinateur : tes clients, tes factures et tes notes restent chez toi.',
      points: [
        ['Chaque conseil montre sa source', 'Sous chaque point, une étiquette : Agenda, GitHub, Facture. Un clic ouvre le projet. Contrôle ne cite que ce qui existe vraiment dans Capsule.'],
        ['Quatre questions toutes prêtes', '« Sur quoi me concentrer ? », « Qu’est-ce qui est en retard ? », « Suis-je dans les temps pour mes objectifs ? », « Qu’est-ce qui est prévu cette semaine ? »'],
        ['Elle conseille, tu décides', 'Contrôle n’envoie aucun mail et ne modifie rien à ta place. Le lundi, elle fait le point sur la semaine.'],
        ['Avec ou sans modèle d’IA', 'Si Ollama est installé sur ton ordinateur, Contrôle s’en sert. Sinon, le mode simple rédige par règles, vite, et marche toujours.'],
      ],
      maquette: {
        alt: 'Un briefing de Contrôle : une phrase de résumé, puis trois points avec leur source, Agenda, Facture et GitHub.',
        tete: 'Briefing du matin',
        resume: 'Journée chargée. Livre la maquette avant 18 h, le reste peut attendre demain.',
        points: [
          ['Maquette du site Boulangerie à livrer ce soir', 'Agenda'],
          ['Facture n°12 impayée depuis 21 jours', 'Facture'],
          ['3 commits hier, la page contact est prête', 'GitHub'],
        ],
        question: 'Sur quoi me concentrer ?',
      },
    },

    maison: {
      surtitre: 'FAIT MAISON',
      titre: ['TROIS APPS EN PLUS,', 'DÉJÀ DEDANS.'],
      texte: 'Dans la catégorie Capsule, trois apps intégrées. Elles marchent sans compte en ligne, et leurs données restent chiffrées sur ton ordinateur.',
      budget: {
        nom: 'Budget',
        chiffreTitre: 'Aujourd’hui, tu peux dépenser',
        chiffre: '23 €',
        chiffreNote: 'pour finir le mois comme prévu',
        texte: 'Un seul chiffre : ce que tu peux dépenser aujourd’hui, une fois payé tout ce qui doit encore tomber. Tu importes tes relevés en PDF ou en CSV. Capsule range chaque opération, ne compte pas deux fois tes virements entre comptes, et repère les petites dépenses répétées qui pèsent lourd. Aucune banque connectée.',
      },
      grille: {
        nom: 'Grille',
        entetes: ['Client', 'Montant', 'Statut'],
        lignes: [['Boulangerie', '1 800 €', 'Payé', 'ok'], ['Studio Nord', '950 €', 'En attente', 'attente'], ['Asso Vélo', '400 €', 'Payé', 'ok']],
        total: '=SOMME(B2:B4) · 3 150 €',
        texte: 'Un tableur avec SOMME, SI, NB.SI, en français ou en anglais, et des erreurs expliquées. Copier-coller avec Excel et Google Sheets, import et export en .xlsx, menus déroulants en pastilles de couleur. Une grille se relie à un projet.',
      },
      minuteur: {
        nom: 'Minuteur',
        temps: '25:00',
        objectif: 'Révisions · 31 h sur 40',
        texte: 'Des séances de 25 ou 50 minutes, lancées depuis un bloc du plan du jour. Le minuteur reste visible en haut de l’écran, et chaque séance fait avancer tes objectifs, comme 40 heures de révisions avant les partiels.',
      },
    },

    aussi: {
      surtitre: `DANS LA VERSION ${v}`,
      titre: 'ET TOUT LE RESTE.',
      liste: [
        ['coche', 'Tâches et « Ordonner »', 'Priorité, date limite, durée libre. Un bouton trie tout : l’urgent, puis la priorité, la date, la durée.'],
        ['jauge', 'Objectifs', '9 000 € de factures payées avant mars, 6 UE à valider, 40 h de révisions. Capsule dit si tu es dans les temps.'],
        ['accueil', 'Plus de 40 apps prêtes', 'Notion, Drive, Gmail, Moodle, GitHub, Canva, Abby, Teams… et n’importe quel site.'],
        ['hublots', 'Côte à côte', 'Deux à quatre apps dans la même fenêtre : le cours à gauche, les notes à droite. Tu enregistres la disposition.'],
        ['recherche', 'Le Menu', 'Le bouton au centre du dock. Un mot, et Capsule cherche dans tes apps, tes projets et tes fichiers reliés, même sans les accents.'],
        ['espaces', 'Filtre des projets', 'Études, Job, Freelance, Perso. En haut de Constellations, un clic et tu ne vois que ces projets.'],
        ['outil', 'Réparer cette app', 'Un site ne charge plus ? Capsule vide sa mémoire et le recharge, sans toucher à tes données.'],
        ['fichier', 'Capture', 'Changer d’ordinateur : toute ta Capsule dans un fichier chiffré, rechargé en un clic.'],
        ['lune', 'Nuit ou Jour', 'Deux thèmes, de petits sons discrets et une musique d’ambiance générée sur ton ordinateur.'],
      ],
    },

    comparatif: {
      surtitre: 'COMPARER',
      titre: ['TU GARDES TES OUTILS.', 'TU ARRÊTES DE LES CHERCHER.'],
      texte: 'Les autres outils te demandent de tout mettre chez eux. Capsule part de ceux que tu as déjà et les fait travailler ensemble.',
      colonnes: ['Outil', 'Ce qu’il te demande', 'Ce que Capsule fait en plus'],
      lignes: [
        ['Notion', 'Tout ressaisir et tout ranger dans Notion', 'Garde Notion et le relie au mail, au commit et à la facture du même projet'],
        ['Google Agenda, Outlook', 'Placer toi-même tes tâches dans les trous', 'Place tes tâches tout seul, autour de tes cours et de ton job'],
        ['Todoist, Trello', 'Une app de plus, sans lien avec ton agenda', 'Des tâches reliées à tes projets, tes objectifs et ton agenda'],
        ['ChatGPT, Copilot', 'Envoyer tes données sur leurs serveurs', 'Une IA sur ton ordinateur, qui cite ses sources'],
        ['Appli bancaire', 'Connecter ta banque à un service tiers', 'Le chiffre du jour à partir de tes relevés'],
        ['Ton navigateur', 'Retrouver le bon onglet parmi 20', 'Une fenêtre, tes apps côte à côte, une recherche dans tout'],
      ],
      phrase: 'Notion est un classeur, Teams une salle de réunion. Capsule, c’est ton poste de pilotage.',
    },

    pile: {
      note: 'oui, vraiment tout.',
      titre: ['TOUT ÇA,', 'GRATUIT.'],
      texte: 'Télécharge Capsule, coche ton profil, connecte tes comptes. Dix minutes plus tard, ta semaine est rangée.',
      liste: [
        'Aujourd’hui et le plan du jour',
        'Constellations et le partage chiffré',
        'Contrôle, l’IA qui reste sur ton ordinateur',
        'Plus de 40 apps prêtes à ajouter',
        'Budget, Grille et Minuteur',
        'Le Menu, Côte à côte, le filtre des projets',
      ],
      garantie: 'Sans carte bancaire, sans compte en ligne. Le jour où tu arrêtes, tes apps sont toujours là, intactes.',
    },
  },

  en: {
    noteHeros: 'ten minutes, and it’s sorted',
    orbite: {
      note: 'it filled itself in',
      surtitre: 'AUJOURD’HUI · YOUR DAY',
      titre: ['YOUR DAY,', 'ALREADY PLANNED.'],
      texte: 'Aujourd’hui answers one question: where do I stand today? Capsule places your tasks in the gaps of your real calendar, and never touches a class, a meeting or a work shift.',
      points: [
        ['The day plan', 'Three big blocks at most, with a break in between. Tasks of 30 minutes slip into the gaps. The order follows deadlines, then priority.'],
        ['“Not today”', 'One click and Capsule redoes the plan. From each block, start the timer or send it to Google Calendar.'],
        ['Alerts before things break', 'Two deadlines on the same day, an unpaid invoice, a sleeping project, spending that drifts. You see it in the morning, not the night before.'],
        ['The project map', 'All your projects in orbit. The urgent ones stand out, and shared goals connect them.'],
      ],
      maquette: {
        alt: 'The day plan in Aujourd’hui: a class and a café shift stay fixed, three tasks are placed between them, and an alert flags a file that will not fit before its deadline.',
        tete: 'Day plan',
        jour: 'Tuesday',
        lignes: [
          ['08:00', 'Class · Business law', 'Calendar', 'fixe'],
          ['10:15', 'Bakery website mockup', '1 h 30 · high', 'bloc'],
          ['12:00', 'Break', '', 'pause'],
          ['13:30', 'Revision sheet, chapter 4', '45 min', 'bloc'],
          ['15:00', 'Café shift', 'Calendar', 'fixe'],
          ['19:30', 'Chase invoice #12', '15 min', 'petit'],
        ],
        alerte: 'Won’t fit before December 12: internship file',
      },
    },

    constellation: {
      note: 'the whole project, one page',
      surtitre: 'CONSTELLATION · YOUR PROJECTS',
      titre: ['SPREAD ACROSS 6 APPS.', 'BROUGHT TOGETHER ON ONE PAGE.'],
      texte: 'Notion stores pages, Drive stores files, GitHub stores code. None of them links the email, the commit, the invoice and the meeting of the same project. Pick a project, and Constellation puts everything about it on one screen, right before your call or your hand-in.',
      points: [
        ['Project stages', 'Lead, quote signed, in progress, delivered, paid. For a class: topic, research, production, defense, grade. One click to move on.'],
        ['Counters', 'Meetings, commits, note pages, and the amount invoiced or still to invoice. Each one opens in a click.'],
        ['Activity feed', 'The last ten events with their source: a commit, a note, a quote, a past meeting.'],
        ['Linked in two clicks', '“Link an item”, an app, an address. Notion, GitHub, your calendar and your invoices update on their own.'],
      ],
      maquette: {
        alt: 'The Constellation of the “Bakery website” project: the project in the center, around it the Notion page, the GitHub repo, the Drive folder, a sheet, the 1,800 euro quote, the client and the next meeting.',
        projet: 'Bakery website',
        astres: ['Notion', 'GitHub', 'Drive', 'Sheet', 'Quote €1,800', 'Client', 'Meeting Thu'],
        etapes: ['Lead', 'Quote signed', 'In progress', 'Delivered', 'Paid'],
      },
    },

    controle: {
      note: 'best read over coffee',
      surtitre: 'CONTRÔLE · YOUR ASSISTANT',
      titre: ['A BRIEFING EVERY MORNING.', 'WITHOUT LEAVING YOUR COMPUTER.'],
      texte: 'Contrôle is Capsule’s AI. It reads what Capsule knows about your work and tells you where to start. It runs on your computer: your clients, invoices and notes stay with you.',
      points: [
        ['Every tip shows its source', 'Under each point, a label: Calendar, GitHub, Invoice. One click opens the project. Contrôle only cites what really exists in Capsule.'],
        ['Four ready-made questions', '“What should I focus on?”, “What is late?”, “Am I on track for my goals?”, “What is planned this week?”'],
        ['It advises, you decide', 'Contrôle sends no email and changes nothing for you. On Mondays, it reviews the week.'],
        ['With or without an AI model', 'If Ollama is installed on your computer, Contrôle uses it. Otherwise, simple mode writes by rules, fast, and always works.'],
      ],
      maquette: {
        alt: 'A Contrôle briefing: a one-line summary, then three points with their source, Calendar, Invoice and GitHub.',
        tete: 'Morning briefing',
        resume: 'Busy day. Deliver the mockup before 6 pm, the rest can wait until tomorrow.',
        points: [
          ['Bakery website mockup due tonight', 'Calendar'],
          ['Invoice #12 unpaid for 21 days', 'Invoice'],
          ['3 commits yesterday, the contact page is ready', 'GitHub'],
        ],
        question: 'What should I focus on?',
      },
    },

    maison: {
      surtitre: 'HOMEMADE',
      titre: ['THREE MORE APPS,', 'ALREADY INSIDE.'],
      texte: 'In the Capsule category, three built-in apps. They work without an online account, and their data stays encrypted on your computer.',
      budget: {
        nom: 'Budget',
        chiffreTitre: 'Today, you can spend',
        chiffre: '€23',
        chiffreNote: 'to end the month as planned',
        texte: 'One number: what you can spend today, once everything still due is paid. Import your statements as PDF or CSV. Capsule sorts each transaction, never counts transfers between your own accounts twice, and spots the small repeated expenses that add up. No bank connected.',
      },
      grille: {
        nom: 'Grille',
        entetes: ['Client', 'Amount', 'Status'],
        lignes: [['Bakery', '€1,800', 'Paid', 'ok'], ['Studio Nord', '€950', 'Pending', 'attente'], ['Bike club', '€400', 'Paid', 'ok']],
        total: '=SUM(B2:B4) · €3,150',
        texte: 'A spreadsheet with SUM, IF, COUNTIF, in French or English, with errors explained. Copy and paste with Excel and Google Sheets, .xlsx import and export, dropdowns as colored pills. A sheet links to a project.',
      },
      minuteur: {
        nom: 'Timer',
        temps: '25:00',
        objectif: 'Revision · 31 h of 40',
        texte: 'Sessions of 25 or 50 minutes, started from a block of the day plan. The timer stays visible at the top, and each session moves your goals forward, like 40 hours of revision before exams.',
      },
    },

    aussi: {
      surtitre: `IN VERSION ${v}`,
      titre: 'AND EVERYTHING ELSE.',
      liste: [
        ['coche', 'Tasks and “Sort”', 'Priority, deadline, any duration. One button sorts everything: urgent first, then priority, date, duration.'],
        ['jauge', 'Goals', '€9,000 of paid invoices by March, 6 modules to pass, 40 h of revision. Capsule tells you if you are on track.'],
        ['accueil', 'Over 40 ready apps', 'Notion, Drive, Gmail, Moodle, GitHub, Canva, Teams… and any website.'],
        ['hublots', 'Côte à côte', 'Two to four apps side by side: the class on the left, your notes on the right. Save the layout.'],
        ['recherche', 'The Menu', 'The button in the middle of the dock. One word, and Capsule searches your apps, projects and linked files, even without accents.'],
        ['espaces', 'Project filter', 'Studies, Job, Freelance, Personal. At the top of Constellations, one click shows only those projects.'],
        ['outil', 'Repair this app', 'A site won’t load? Capsule clears its memory and reloads it, without touching your data.'],
        ['fichier', 'Capture', 'Switching computers: your whole Capsule in one encrypted file, loaded back in a click.'],
        ['lune', 'Night or Day', 'Two themes, small discreet sounds and ambient music generated on your computer.'],
      ],
    },

    comparatif: {
      surtitre: 'COMPARE',
      titre: ['KEEP YOUR TOOLS.', 'STOP LOOKING FOR THEM.'],
      texte: 'Other tools ask you to move everything into them. Capsule starts from the ones you already have and makes them work together.',
      colonnes: ['Tool', 'What it asks of you', 'What Capsule adds'],
      lignes: [
        ['Notion', 'Retype and file everything in Notion', 'Keeps Notion and links it to the email, commit and invoice of the same project'],
        ['Google Calendar, Outlook', 'Fit your tasks into the gaps yourself', 'Places your tasks on its own, around your classes and your job'],
        ['Todoist, Trello', 'One more app, unaware of your calendar', 'Tasks linked to your projects, goals and calendar'],
        ['ChatGPT, Copilot', 'Send your data to their servers', 'An AI on your computer that cites its sources'],
        ['Banking app', 'Connect your bank to a third party', 'Your number of the day from your statements'],
        ['Your browser', 'Find the right tab among 20', 'One window, apps side by side, one search across everything'],
      ],
      phrase: 'Notion is a filing cabinet, Teams a meeting room. Capsule is your cockpit.',
    },

    pile: {
      note: 'yes, all of it.',
      titre: ['ALL OF THIS,', 'FREE.'],
      texte: 'Download Capsule, tick your profile, connect your accounts. Ten minutes later, your week is in order.',
      liste: [
        'Aujourd’hui and the day plan',
        'Constellations and encrypted sharing',
        'Contrôle, the AI that stays on your computer',
        'Over 40 apps ready to add',
        'Budget, Grille and Timer',
        'The Menu, Côte à côte, the project filter',
      ],
      garantie: 'No credit card, no online account. The day you stop, your apps are still there, untouched.',
    },
  },
};
