# Nolia

Application web statique pour suivre les soins du jour, les changements de fréquence et les notes personnelles. Le site fonctionne en français sur mobile et ordinateur. Aucune dépendance à installer.

## Démarrage

Servir la racine du dépôt sur une adresse stable, par exemple avec `python3 -m http.server 8000 --bind 127.0.0.1`. Ouvrir ensuite [Nolia](http://127.0.0.1:8000/) dans le navigateur.

Le profil initial est vide. Utiliser **Ajouter un soin** ou **Sauvegardes** puis **Restaurer un fichier JSON** pour récupérer un suivi existant. Les données restent dans le navigateur pour cette adresse. Changer de navigateur, d'adresse ou de port ouvre un espace de stockage distinct.

## Utilisation

- Indiquer la date réelle de début, l'heure de rappel et les modalités vérifiées auprès du prescripteur.
- Définir des phases en jours calendaires ou des jours de semaine spécifiques. Vérifier le jour de la première application de chaque nouvelle phase.
- Valider un soin effectué et corriger une saisie depuis l'historique. Les jours non renseignés restent distincts des soins non faits.
- Ajouter une note par date et utiliser le minuteur facultatif.
- Pour les alertes hors application, exporter les dates au format iCalendar et importer la copie dans un agenda privé. Les modifications nécessitent un nouvel export.

## Confidentialité

Le projet utilise le stockage local du navigateur. Les fichiers JSON de sauvegarde sont en clair et doivent rester privés. Ne jamais versionner les exports personnels, les ordonnances ou un profil prérempli. Faire une copie avant d'effacer les données de navigation.

## Vérification

Exécuter `node tests/schedule.cjs` pour vérifier les phases, les jours fixes, les limites de durée, la persistance et les alertes. Les données de test sont fictives.

La police DM Sans est distribuée sous licence SIL Open Font License, reproduite dans `OFL.txt`. L'illustration de la bannière a été générée pour Nolia.
