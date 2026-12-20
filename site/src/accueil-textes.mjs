// Textes de la page d'accueil (DA V2), FR et EN. Repris tels quels de la fiche « nouvelle page d'accueil ».
// Règles : un seul lecteur, jamais nommé ; aucun mot d'école (le build vérifie) ; rien d'inventé.
// Les montants de la pile sont des nombres : le total est calculé dans le code (8 648 €).

export const T = {
  fr: {
    titre: 'Capsule : fais de ton projet à côté celui dont tout le monde parle',
    description:
      'Avance comme un fondateur, avant d’en être un. App gratuite pour Windows et Mac : un bilan de trois minutes le lundi, des tâches à ta taille, une reprise en dix minutes. Et le guide Un projet à 100K offert.',

    bandeau: { tag: 'Offert', texte: (g) => `Le guide <b>${g}</b> : 62 pages pour finir ton projet avant l’été`, lien: 'Le recevoir' },

    telechargement: {
      ctaWindows: 'Télécharger pour Windows',
      ctaMac: 'Télécharger pour Mac',
      intel: 'Ton Mac semble équipé d’une puce Intel. Cette version ne fonctionne que sur les puces Apple Silicon (M1 et suivantes).',
      lanceWindows: 'Téléchargement lancé. Ouvre Capsule-Windows.exe et laisse-toi guider.',
      lanceMac: 'Téléchargement lancé. Ouvre Capsule-macOS.dmg, puis glisse Capsule dans Applications.',
      lance: 'Téléchargement lancé',
    },

    heros: {
      h1: ['Fais de ton projet', 'à côté celui dont', 'tout le monde parle.'],
      h2s: 'Avance comme un fondateur, avant d’en être un.',
      lead: 'Capsule est l’app gratuite qui fait avancer ton projet chaque semaine, même avec trois heures devant toi. Le lundi, tu sais quoi faire. Chaque tâche est à ta taille. Et rien ne se perd d’une séance à l’autre.',
      guide: 'Recevoir le guide offert',
      meta: 'Gratuit · Windows et Mac · Tes données restent sur ton ordinateur · Code public',
      mobile: 'Capsule s’installe sur ordinateur. Reçois le guide maintenant, avec le lien de Capsule pour ton ordi.',
      mobileBtn: 'Recevoir le guide et le lien',
      linux: 'Pas encore de version Linux. Le guide, lui, se lit partout.',
      linuxBtn: 'Recevoir le guide',
      note: 'ce que tu montreras',
      fenetre: {
        alt: 'La page d’un projet dans Capsule : ses quatre étapes, sa ligne d’arrivée et l’action de la semaine.',
        surtitre: 'Constellation',
        projet: 'Site de l’asso',
        etapes: [['Idée', 'fait'], ['Maquette', 'fait'], ['Prototype', 'actif'], ['Lancement', '']],
        arrivee: 'Ligne d’arrivée',
        compte: '12',
        compteTexte: '/ 20 personnes l’ont utilisé',
        semaine: 'Cette semaine',
        action: 'Écrire le texte de la page dons',
        taille: 'S · 15 min · tête vide',
        bilan: 'Bilan du lundi',
        bilanEtat: 'Fait',
        bilanQui: 'Léa · 2 actions',
      },
    },

    probleme: {
      surtitre: 'Le vrai problème',
      titre: ['Ton projet n’est pas mort pendant la pause.', 'Il est mort à la reprise.'],
      textes: [
        'Une semaine chargée arrive, tu poses tout. Trois semaines plus tard, tu rouvres ton dossier : tu ne sais plus où tu en étais, ni pourquoi vous aviez choisi ça. Tu passes la soirée à reconstituer. Le lendemain, tu remets à plus tard.',
        'Personne n’a décidé d’arrêter. Le projet s’est éteint tout seul.',
      ],
      bulles: [
        '« Je m’y remets à chaque fois, mais je repars de zéro. »',
        '« Le projet passe toujours après le reste. »',
        '« J’ai une liste de trente tâches, j’en fais deux. »',
      ],
      note: 'ça te parle ?',
      legendeTitre: 'Deux pauses, deux projets.',
      legende: 'Le même projet, les mêmes semaines chargées. Celui qui a laissé une note de sortie repart. L’autre ne repart jamais.',
    },

    cycle: {
      surtitre: 'Comment ça marche',
      titre: ['Capsule s’occupe des quatre moments', 'où les projets à côté meurent.'],
      texte: 'Tu n’as pas besoin de plus de temps. Il faut que le peu que tu as serve à quelque chose.',
      cartes: [
        ['01 · Le lundi', 'semaine', 'Bilan du lundi · 3 min', 'Trois écrans : ce qui a été fait, ce que vous avez décidé, la prochaine action de chacun. La semaine est réglée.'],
        ['02 · La semaine', 'tailles', 'Une action à ta taille', 'S, M ou L : 15 minutes, une heure ou trois. Le soir où tu es vidé, Capsule te propose une tâche tête vide. Ton projet avance quand même.'],
        ['03 · La pause', 'hibernation', 'Une note de sortie · 10 min', 'Avant une semaine chargée, tu écris où tu en es et ta première action au retour. Les alertes se taisent. Le projet dort, il n’est pas en retard.'],
        ['04 · La reprise', 'porte', 'Dix minutes pour repartir', 'Capsule te rend ta note, te montre ce qui a bougé et lance ta première action. Pas une soirée à reconstituer.'],
      ],
      note: 'et ça recommence, chaque semaine',
    },

    app: {
      surtitre: 'Dans l’app',
      titre: ['Dix minutes avant la pause.', 'Dix minutes au retour.'],
      alt: 'Deux écrans de Capsule : la note de sortie écrite avant une pause, puis la Reprise qui la rend le jour du retour, avec la première action déjà commencée.',
      avant: {
        etiquette: 'Avant la pause',
        titre: 'Note de sortie · 10 minutes',
        lignes: [
          ['Où j’en suis, en une phrase', 'Maquette du site validée, il manque la page dons'],
          ['Ce qu’on a décidé, et pourquoi', 'Paiement via HelloAsso, pas de banque à brancher'],
          ['Ma première action au retour', 'Écrire le texte de la page dons · S'],
          ['Réveil prévu', 'Lundi 26 janvier'],
        ],
      },
      apres: {
        etiquette: 'Le jour du retour · la Reprise',
        titre: 'Ta note de sortie',
        lignes: [
          ['Où tu en étais', 'Maquette du site validée, il manque la page dons'],
          ['Décidé', 'Paiement via HelloAsso'],
          ['Ta première action, notée avant la pause', 'Écrire le texte de la page dons · S · commencée', true],
        ],
        absence: 'Pendant ton absence : 2 commits de Léa, 1 note ajoutée.',
      },
    },

    offre: {
      tag: 'Offert',
      titre: ['Un projet à 100K,', 'le guide offert.'],
      fil: ['Habitudes', 'Plan', 'Fiches', 'Lancé.'],
      liste: [
        '62 pages à lire sur ton téléphone ou à imprimer en A5',
        'Un plan de 12 semaines, semaine par semaine',
        '13 fiches à remplir, dont la note de sortie',
        'Rien à payer, même si tu n’installes jamais Capsule',
      ],
      bouton: 'Je veux le guide',
      passer: 'Plus tard, je continue ma lecture',
      badges: [['Plan', '12 semaines'], ['Fiches', '13 à remplir']],
      alt: 'La couverture du guide Un projet à 100K et deux de ses pages',
    },

    pile: {
      surtitre: 'Ce que tu reçois',
      titre: 'Tout ça. Gratuitement.',
      texte: 'Chaque montant dit ce que tu paierais ailleurs pour un service comparable, sur un an. Capsule ne remplace pas un coach, mais elle fait une partie de son travail, tous les lundis.',
      pourquoi: 'D’où vient ce montant',
      lignes: [
        ['Constellations', 'Tout ton projet sur un écran', 'Tes tâches, tes notes, tes fichiers, ta frise et tes échéances, avec le plan du jour.', 430, 'Notion Plus (114 € par an) et Motion Pro (environ 316 € par an), les deux outils qu’il faudrait réunir.'],
        ['Bilan du lundi', 'Trois minutes, et la semaine est réglée', 'Trois écrans : ce qui a été fait, ce que vous avez décidé, la prochaine action de chacun.', 3000, 'Un point de 30 minutes par semaine avec un coach, 40 semaines par an, à 150 € de l’heure.'],
        ['Pause et Reprise', 'Ton projet repart en dix minutes', 'La note de sortie avant une pause, le Journal de vos décisions, et la Reprise qui te remet dedans.', 1350, 'Une séance d’une heure et demie pour se replanifier après chaque coupure, six coupures par an.'],
        ['Point d’étape', 'Montre où tu en es, en un clic', 'Une page prête pour un jury, un partenaire ou un recruteur, à imprimer ou à enregistrer en PDF.', 1200, 'Deux heures de préparation accompagnée, quatre rendez-vous par an.'],
        ['Six modèles de projet', 'Tu sais par où commencer', 'App ou site, asso, événement, marque, chaîne, concours. Les étapes et les premières tâches sont prêtes.', 900, 'Une heure de cadrage avec un coach par type de projet.'],
        ['Équipage', 'Chacun sait qui fait quoi', 'Ton projet partagé avec ton binôme, chiffré de bout en bout. Une prochaine action par personne.', 342, 'Trois coéquipiers sur Notion Plus pendant un an.'],
        ['L’assistant', 'Une IA qui reste chez toi', 'Le briefing du matin et des réponses sur ton projet, calculés sur ton ordinateur.', 276, 'ChatGPT Plus à 22,99 € par mois pendant un an.'],
        ['Ton agenda', 'Tes horaires fixes dans Capsule', 'Tu importes ton agenda. Le plan du jour se cale autour de ce qui est déjà pris.', 150, 'Une heure de planification avec un coach.'],
        ['Le guide Un projet à 100K', 'Offert, même sans installer Capsule', '62 pages, 10 habitudes, un plan de 12 semaines et 13 fiches à remplir.', 1000, 'Près de sept heures d’accompagnement à 150 € de l’heure, ce que coûterait le même travail avec quelqu’un.', 'guide'],
      ],
      totalLibelle: 'Valeur sur un an',
      cta: 'Télécharger Capsule',
      echange: 'Ce que tu donnes en échange : dix minutes pour t’installer, trois minutes le lundi.',
    },

    guide: {
      surtitre: 'Offert',
      titre: ['Un projet', 'à ', '100K'],
      phrase: 'Construis un projet tellement solide qu’il ne peut que réussir.',
      couverture: 'La couverture du guide Un projet à 100K',
      liste: [
        '10 habitudes qui tiennent dans une journée chargée',
        'Un plan de 12 semaines pour une app, une asso, une marque ou une chaîne',
        '13 fiches à remplir : note de sortie, 5 conversations, 20 premiers utilisateurs…',
        'En version téléphone, et en A5 à imprimer',
      ],
      langueGuide: '',
      prenom: 'Ton prénom',
      prenomAide: 'Facultatif',
      email: 'Ton e-mail',
      tomes: 'Je veux aussi recevoir les prochains tomes (un e-mail par tome, désinscription en un clic)',
      bouton: 'Recevoir le guide',
      envoi: 'Envoi…',
      erreur: 'L’envoi n’a pas marché. Vérifie ton adresse e-mail et réessaie.',
      piege: 'Ne remplis pas ce champ',
      apres: 'Tu le reçois tout de suite, et une copie par e-mail. Pas de spam.',
      lienConf: 'Comment on utilise ton e-mail',
      note: 'tome 1 · le temps',
    },

    garanties: {
      surtitre: 'Tu ne risques rien',
      titre: ['Trois garanties,', 'et aucune petite ligne.'],
      etiquette: 'Garantie',
      cartes: [
        ['Dix minutes chrono', 'L’installation et ton premier projet tiennent en dix minutes, sans rien ressaisir. Sinon, tu désinstalles : rien n’a bougé dans tes apps et aucune donnée n’est partie.'],
        ['Porte ouverte', 'Tu exportes ta Capsule, tes tâches et tes notes quand tu veux. Tu n’es jamais coincé.'],
        ['Coffre fermé', 'Tes données restent chiffrées sur ton ordinateur. Même un projet partagé voyage chiffré : le serveur ne peut pas le lire. Le code est public.'],
      ],
      lienConf: 'Lire la politique de confidentialité',
      phrase: ['Dans le meilleur cas, ton projet repart à chaque reprise.', 'Dans le pire, tu as perdu dix minutes et tu repars avec tout.'],
    },

    equipage: {
      surtitre: 'Équipage fondateur',
      titre: 'Les cent premiers ont leur nom dans Capsule.',
      texte: 'Ton nom dans les crédits de l’app, et ta voix sur la suite. Ça ne coûte rien. Ça s’arrête à cent.',
      restantes: 'places restantes sur',
      complet: 'Complet. Merci à l’équipage.',
      saison: 'Saison',
    },

    pourQui: {
      surtitre: 'Pour qui',
      titre: 'Capsule n’est pas faite pour tout le monde.',
      oui: 'C’est pour toi si',
      ouiListe: [
        'Tu as un projet à côté, seul ou à deux ou trois.',
        'Il s’est déjà arrêté au moins une fois : une période chargée, un stage, des vacances.',
        'Tu as moins de trois heures par semaine à lui donner.',
        'Tu aimerais le montrer à quelqu’un avant l’été.',
      ],
      non: 'Ce n’est pas pour toi si',
      nonListe: [
        'C’est un projet imposé, que tu rendras puis oublieras.',
        'Tu cherches un logiciel pour gérer une entreprise de vingt personnes.',
        'Tu veux qu’une app fasse le travail à ta place.',
      ],
      note: 'une case cochée suffit',
    },

    aussi: {
      surtitre: 'Et aussi dans Capsule',
      titre: 'Le reste de ton travail, au même endroit.',
      liste: [
        ['Budget', 'Ce que tu peux dépenser aujourd’hui, à partir de tes relevés.'],
        ['Grille', 'Un tableur qui ouvre et exporte tes fichiers Excel.'],
        ['Minuteur', 'Des séances de 25 ou 50 minutes, reliées à tes objectifs.'],
        ['Plus de 40 apps', 'Notion, Drive, GitHub, Canva, Moodle… ouvertes dans Capsule.'],
        ['Objectifs', 'Tu fixes le cap, Capsule te dit si tu es dans les temps.'],
        ['Nuit ou jour', 'Deux thèmes, et rien qui clignote.'],
      ],
      lien: 'Voir tout ce que fait Capsule',
    },

    faq: {
      surtitre: 'Questions',
      titre: 'Ce qu’on se demande avant d’installer.',
      liste: [
        ['C’est vraiment gratuit ?', 'Oui, sans carte bancaire et sans limite de durée. Capsule tourne sur ton ordinateur, pas sur des serveurs payants : il ne coûte presque rien à faire vivre.'],
        ['J’ai déjà Notion. Pourquoi une app de plus ?', 'Garde Notion. Capsule s’y relie et fait ce que Notion ne fait pas : la note de sortie avant une pause, la Reprise au retour et le bilan du lundi.'],
        ['Je n’ai pas le temps pour un outil de plus.', 'Dix minutes pour t’installer, trois minutes le lundi. Tu ne ressaisis rien : Capsule lit ce qui est déjà dans tes apps.'],
        ['J’abandonne toujours mes apps d’organisation.', 'Capsule part de là. Le jour où tu lâches, ton projet est en pause, pas en retard. Et quand tu reviens, la Reprise fait le travail de remise en route.'],
        ['Mon projet n’est pas un projet de code.', 'Tant mieux. Asso, événement, marque, contenu, concours : il y a un modèle pour chacun. Capsule ne te demande pas de coder.'],
        ['Où vont mes données ?', 'Nulle part. Elles restent chiffrées sur ton ordinateur, et l’IA tourne aussi chez toi. Le code est public sur GitHub.'],
        ['Et si j’arrête Capsule ?', 'Tu exportes ta Capsule, tes tâches et tes notes, et tu pars avec. Tes apps n’ont jamais été touchées.'],
        ['Windows m’affiche un avertissement à l’installation.', (fonctions) => `C’est normal : Capsule n’a pas encore de certificat de signature. Clique sur Informations complémentaires, puis Exécuter quand même. Sur Mac : clic droit sur Capsule, puis Ouvrir. Le code est public. <a href="${fonctions}">Le premier lancement, pas à pas</a>.`],
        ['Je suis sur Linux.', 'Pas encore. Capsule existe pour Windows et pour Mac (puces Apple). Le guide, lui, se lit partout.'],
        ['Le guide est offert même si je n’installe pas Capsule ?', 'Oui. Tu le reçois par e-mail, en version téléphone et en A5 à imprimer. Aucune autre condition.'],
      ],
    },

    final: {
      titre: ['Construis un projet', 'tellement solide', 'qu’il ne peut que réussir.'],
      note: 'pauses comprises',
      texte: 'Capsule et le guide, gratuits. Dix minutes pour démarrer.',
      guide: 'Recevoir le guide offert',
      meta: (v) => `Version ${v} · Windows 10 et 11 · macOS 11 et plus (puces Apple)`,
    },

  },

  en: {
    titre: 'Capsule: make your side project the one everyone talks about',
    description:
      'Move like a founder, before you are one. Free app for Windows and Mac: a three-minute Monday review, tasks your size, a ten-minute restart. And the guide Un projet à 100K, free.',

    bandeau: { tag: 'Free', texte: (g) => `The guide <b>${g}</b>: 62 pages to finish your project before summer`, lien: 'Get it' },

    telechargement: {
      ctaWindows: 'Download for Windows',
      ctaMac: 'Download for Mac',
      intel: 'Your Mac seems to have an Intel chip. This version only runs on Apple Silicon chips (M1 and newer).',
      lanceWindows: 'Download started. Open Capsule-Windows.exe and follow the steps.',
      lanceMac: 'Download started. Open Capsule-macOS.dmg, then drag Capsule into Applications.',
      lance: 'Download started',
    },

    heros: {
      h1: ['Make your', 'side project the one', 'everyone talks about.'],
      h2s: 'Move like a founder, before you are one.',
      lead: 'Capsule is the free app that moves your project forward every week, even with three hours to spare. On Monday, you know what to do. Every task is your size. And nothing gets lost between sessions.',
      guide: 'Get the free guide',
      meta: 'Free · Windows and Mac · Your data stays on your computer · Open source',
      mobile: 'Capsule installs on a computer. Get the guide now, with the Capsule link for your computer.',
      mobileBtn: 'Get the guide and the link',
      linux: 'No Linux version yet. The guide works everywhere.',
      linuxBtn: 'Get the guide',
      note: 'what you will show',
      fenetre: {
        alt: 'A project page in Capsule: its four stages, its finish line and this week’s action.',
        surtitre: 'Constellation',
        projet: 'The club website',
        etapes: [['Idea', 'fait'], ['Mockup', 'fait'], ['Prototype', 'actif'], ['Launch', '']],
        arrivee: 'Finish line',
        compte: '12',
        compteTexte: '/ 20 people have used it',
        semaine: 'This week',
        action: 'Write the donation page text',
        taille: 'S · 15 min · low energy',
        bilan: 'Monday review',
        bilanEtat: 'Done',
        bilanQui: 'Léa · 2 actions',
      },
    },

    probleme: {
      surtitre: 'The real problem',
      titre: ['Your project did not die during the break.', 'It died when you came back.'],
      textes: [
        'A busy week comes, you drop everything. Three weeks later, you open your folder again: you no longer know where you were, or why you chose that. You spend the evening piecing it back together. The next day, you put it off.',
        'Nobody decided to stop. The project just faded out.',
      ],
      bulles: [
        '“Every time I get back to it, I start from scratch.”',
        '“The project always comes after everything else.”',
        '“I have a list of thirty tasks, I do two.”',
      ],
      note: 'sound familiar?',
      legendeTitre: 'Two breaks, two projects.',
      legende: 'Same project, same busy weeks. The one who left an exit note starts again. The other never does.',
    },

    cycle: {
      surtitre: 'How it works',
      titre: ['Capsule handles the four moments', 'where side projects die.'],
      texte: 'You do not need more time. You need the little you have to count.',
      cartes: [
        ['01 · Monday', 'semaine', 'Monday review · 3 min', 'Three screens: what got done, what you decided, everyone’s next action. The week is set.'],
        ['02 · The week', 'tailles', 'An action your size', 'S, M or L: 15 minutes, one hour or three. On the evening you are drained, Capsule suggests a low-energy task. Your project still moves.'],
        ['03 · The break', 'hibernation', 'An exit note · 10 min', 'Before a busy week, you write where you are and your first action when you return. Alerts go quiet. The project sleeps, it is not late.'],
        ['04 · The restart', 'porte', 'Ten minutes to get going', 'Capsule gives your note back, shows what changed and starts your first action. Not an evening of piecing things together.'],
      ],
      note: 'and again, every week',
    },

    app: {
      surtitre: 'In the app',
      titre: ['Ten minutes before the break.', 'Ten minutes when you are back.'],
      alt: 'Two Capsule screens: the exit note written before a break, then the restart that gives it back on the day you return, with the first action already started.',
      avant: {
        etiquette: 'Before the break',
        titre: 'Exit note · 10 minutes',
        lignes: [
          ['Where I am, in one sentence', 'Website mockup approved, the donation page is missing'],
          ['What we decided, and why', 'Payments through HelloAsso, no bank to connect'],
          ['My first action when I return', 'Write the donation page text · S'],
          ['Wake-up date', 'Monday, January 26'],
        ],
      },
      apres: {
        etiquette: 'The day you return · the restart',
        titre: 'Your exit note',
        lignes: [
          ['Where you were', 'Website mockup approved, the donation page is missing'],
          ['Decided', 'Payments through HelloAsso'],
          ['Your first action, noted before the break', 'Write the donation page text · S · started', true],
        ],
        absence: 'While you were away: 2 commits from Léa, 1 note added.',
      },
    },

    offre: {
      tag: 'Free',
      titre: ['Un projet à 100K,', 'the free guide.'],
      fil: ['Habits', 'Plan', 'Worksheets', 'Launched.'],
      liste: [
        '62 pages to read on your phone or print in A5',
        'A 12-week plan, one week at a time',
        '13 worksheets to fill in, including the exit note',
        'Nothing to pay, even if you never install Capsule. The guide is in French.',
      ],
      bouton: 'I want the guide',
      passer: 'Later, I will keep reading',
      badges: [['Plan', '12 weeks'], ['Worksheets', '13 to fill in']],
      alt: 'The cover of the guide Un projet à 100K and two of its pages',
    },

    pile: {
      surtitre: 'What you get',
      titre: 'All of it. For free.',
      texte: 'Each amount is what you would pay elsewhere for a comparable service, over a year. Capsule does not replace a coach, but it does part of the job, every Monday.',
      pourquoi: 'Where this amount comes from',
      lignes: [
        ['Constellations', 'Your whole project on one screen', 'Your tasks, notes, files, timeline and deadlines, with the day plan.', 430, 'Notion Plus (€114 a year) and Motion Pro (about €316 a year), the two tools you would need together.'],
        ['Monday review', 'Three minutes, and the week is set', 'Three screens: what got done, what you decided, everyone’s next action.', 3000, 'A 30-minute weekly check-in with a coach, 40 weeks a year, at €150 an hour.'],
        ['Break and restart', 'Your project starts again in ten minutes', 'The exit note before a break, the log of your decisions, and the restart that gets you back in.', 1350, 'A one-and-a-half-hour session to replan after each break, six breaks a year.'],
        ['Progress page', 'Show where you are, in one click', 'A page ready for a jury, a partner or a recruiter, to print or save as PDF.', 1200, 'Two hours of guided preparation, four meetings a year.'],
        ['Six project templates', 'You know where to start', 'App or website, club, event, brand, channel, competition. The stages and first tasks are ready.', 900, 'One hour of scoping with a coach per project type.'],
        ['Crew', 'Everyone knows who does what', 'Your project shared with your teammate, end-to-end encrypted. One next action per person.', 342, 'Three teammates on Notion Plus for a year.'],
        ['The assistant', 'An AI that stays on your computer', 'The morning briefing and answers about your project, computed on your computer.', 276, 'ChatGPT Plus at €22.99 a month for a year.'],
        ['Your calendar', 'Your fixed hours in Capsule', 'You import your calendar. The day plan fits around what is already taken.', 150, 'One hour of planning with a coach.'],
        ['The guide Un projet à 100K', 'Free, even without installing Capsule', '62 pages, 10 habits, a 12-week plan and 13 worksheets. In French.', 1000, 'Nearly seven hours of coaching at €150 an hour, what the same work would cost with someone.', 'guide'],
      ],
      totalLibelle: 'Value over a year',
      cta: 'Download Capsule',
      echange: 'What you give in return: ten minutes to set up, three minutes on Monday.',
    },

    guide: {
      surtitre: 'Free',
      titre: ['Un projet', 'à ', '100K'],
      phrase: 'Build a project so solid it can’t help but succeed.',
      couverture: 'The cover of the guide Un projet à 100K',
      liste: [
        '10 habits that fit into a busy day',
        'A 12-week plan for an app, a club, a brand or a channel',
        '13 worksheets: exit note, 5 conversations, 20 first users…',
        'A phone version, and an A5 version to print',
      ],
      langueGuide: 'The guide is in French.',
      prenom: 'Your first name',
      prenomAide: 'Optional',
      email: 'Your email',
      tomes: 'I also want the next volumes (one email per volume, one-click unsubscribe)',
      bouton: 'Get the guide',
      envoi: 'Sending…',
      erreur: 'Sending failed. Check your email address and try again.',
      piege: 'Do not fill in this field',
      apres: 'You get it right away, plus a copy by email. No spam.',
      lienConf: 'How we use your email',
      note: 'volume 1 · time',
    },

    garanties: {
      surtitre: 'You risk nothing',
      titre: ['Three guarantees,', 'and no fine print.'],
      etiquette: 'Guarantee',
      cartes: [
        ['Ten minutes flat', 'Setup and your first project take ten minutes, with nothing to retype. If not, uninstall: nothing changed in your apps and no data left.'],
        ['Open door', 'You export your Capsule, your tasks and your notes whenever you want. You are never stuck.'],
        ['Locked safe', 'Your data stays encrypted on your computer. Even a shared project travels encrypted: the server cannot read it. The code is public.'],
      ],
      lienConf: 'Read the privacy policy',
      phrase: ['At best, your project starts again after every break.', 'At worst, you lost ten minutes and you leave with everything.'],
    },

    equipage: {
      surtitre: 'Founding crew',
      titre: 'The first hundred get their name in Capsule.',
      texte: 'Your name in the app credits, and a say in what comes next. It costs nothing. It stops at a hundred.',
      restantes: 'spots left out of',
      complet: 'Full. Thank you, crew.',
      saison: 'Season',
    },

    pourQui: {
      surtitre: 'Who it is for',
      titre: 'Capsule is not for everyone.',
      oui: 'It is for you if',
      ouiListe: [
        'You have a side project, alone or with one or two others.',
        'It has already stopped at least once: a busy period, an internship, holidays.',
        'You have less than three hours a week to give it.',
        'You would like to show it to someone before summer.',
      ],
      non: 'It is not for you if',
      nonListe: [
        'It is an imposed project you will hand in and forget.',
        'You are looking for software to run a twenty-person company.',
        'You want an app to do the work for you.',
      ],
      note: 'one ticked box is enough',
    },

    aussi: {
      surtitre: 'Also in Capsule',
      titre: 'The rest of your work, in one place.',
      liste: [
        ['Budget', 'What you can spend today, based on your statements.'],
        ['Grille', 'A spreadsheet that opens and exports your Excel files.'],
        ['Minuteur', 'Sessions of 25 or 50 minutes, linked to your goals.'],
        ['More than 40 apps', 'Notion, Drive, GitHub, Canva, Moodle… opened inside Capsule.'],
        ['Goals', 'You set the course, Capsule tells you if you are on time.'],
        ['Night or day', 'Two themes, and nothing that blinks.'],
      ],
      lien: 'See everything Capsule does',
    },

    faq: {
      surtitre: 'Questions',
      titre: 'What people ask before installing.',
      liste: [
        ['Is it really free?', 'Yes, with no credit card and no time limit. Capsule runs on your computer, not on paid servers: it costs almost nothing to keep alive.'],
        ['I already have Notion. Why one more app?', 'Keep Notion. Capsule connects to it and does what Notion does not: the exit note before a break, the restart when you return and the Monday review.'],
        ['I have no time for one more tool.', 'Ten minutes to set up, three minutes on Monday. You retype nothing: Capsule reads what is already in your apps.'],
        ['I always give up on my organisation apps.', 'Capsule starts from there. The day you let go, your project is on a break, not late. And when you come back, the restart does the work of getting going again.'],
        ['My project is not a coding project.', 'Good. Club, event, brand, content, competition: there is a template for each. Capsule does not ask you to code.'],
        ['Where does my data go?', 'Nowhere. It stays encrypted on your computer, and the AI runs on your computer too. The code is public on GitHub.'],
        ['What if I stop using Capsule?', 'You export your Capsule, your tasks and your notes, and you leave with them. Your apps were never touched.'],
        ['Windows shows a warning during installation.', (fonctions) => `That is expected: Capsule does not have a signing certificate yet. Click More info, then Run anyway. On Mac: right-click Capsule, then Open. The code is public. <a href="${fonctions}">The first launch, step by step</a>.`],
        ['I use Linux.', 'Not yet. Capsule is available for Windows and for Mac (Apple chips). The guide works everywhere.'],
        ['Is the guide free even if I do not install Capsule?', 'Yes. You get it by email, in a phone version and an A5 version to print. No other condition. The guide is in French.'],
      ],
    },

    final: {
      titre: ['Build a project', 'so solid', 'it can’t help but succeed.'],
      note: 'breaks included',
      texte: 'Capsule and the guide, free. Ten minutes to get started.',
      guide: 'Get the free guide',
      meta: (v) => `Version ${v} · Windows 10 and 11 · macOS 11 and later (Apple chips)`,
    },

  },
};

/** Total de la pile, calculé à partir des montants. */
export const totalPile = (l) => T[l].pile.lignes.reduce((s, ligne) => s + ligne[3], 0);
