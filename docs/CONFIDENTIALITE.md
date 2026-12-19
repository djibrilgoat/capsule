# Confidentialité — Capsule

- **Tes données restent sur ton ordinateur.** Le Noyau (projets, personnes, échéances, documents, objectifs) est stocké dans une base locale chiffrée par ton mot de passe (SQLCipher sur le bureau). Aucun serveur ne reçoit cette base.
- **Le partage passe par un serveur, chiffré.** Quand tu partages un projet, Capsule le chiffre avant l'envoi. Le serveur de partage (hébergé chez Cloudflare) transporte ton projet chiffré sans pouvoir le lire. Sans le lien, personne ne peut l'ouvrir. Si tu perds le lien, on ne peut pas le retrouver pour toi. Le bloc chiffré est effacé quand tu arrêtes le partage, et après 12 mois sans synchronisation.
- **La sauvegarde reste chez toi.** La sauvegarde automatique est une Capture chiffrée par ton mot de passe, écrite dans le dossier que tu choisis. Elle ne part sur aucun serveur, sauf si tu choisis un dossier synchronisé (OneDrive, Dropbox…).
- **Fichiers joints et imports.** Un fichier joint à un projet est copié dans ta base chiffrée s’il fait 2 Mo ou moins ; au-delà, Capsule garde seulement son nom. Les exports Notion, Trello ou CSV que tu importes sont lus sur ton ordinateur et ne sont envoyés nulle part.
- **L'IA est locale.** Contrôle tourne sur ta machine (Ollama ou règles intégrées). Aucune question, aucun briefing n'est envoyé en ligne.
- **Tu choisis ce que Capsule voit.** Un connecteur ne lit que ce que tu relies. Les jetons d'accès sont rangés dans le trousseau du système et effacés quand tu déconnectes ou supprimes l'app.
- **Capsule ne touche jamais aux outils d'origine.** Supprimer une app dans Capsule n'efface rien chez elle.
- **Tes droits (RGPD).** Réglages → Données : export complet en un fichier JSON, suppression du compte et de toute la base. Toute nouvelle donnée envoyée en ligne demandera ton accord.
- Service réservé aux personnes de 15 ans et plus.

La version complète est sur le site, page Confidentialité.
