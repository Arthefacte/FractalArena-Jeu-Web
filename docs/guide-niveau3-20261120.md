# Tutoriel : atteindre le niveau 3

Décision utilisateur du 20 novembre 2026 : raccourcir l'apprentissage de la boucle en ramenant l'objectif de l'étape 3/6 du niveau 5 au niveau 3.

Le serveur `discovery.js` définit maintenant `d_level.target = 3`. Une entité au niveau 3 suffit, selon les données persistées du compte. Les 100 FA verrouillés et l'attribution unique de cette récompense sont conservés ; le niveau 2 reste insuffisant. Les récompenses déjà réclamées restent réclamées. Aucun niveau ni historique de combat n'est modifié.

Le client synchronise les quatre libellés/consignes concernés en FR/EN/ZH ainsi que l'aperçu des Quêtes. Le guide continue d'enseigner la boucle, de la laisser agir sans réapparaître entre les combats, puis de proposer la Campagne à la validation. Les limites et l'arrêt de la boucle restent inchangés.

Validation : 66 contrôles client et 29 contrôles serveur réussis. Les routes réelles sont testées avec une base simulée : états niveau 2/3/5, rejet d'une progression annoncée par le client, crédit unique de 100 FA verrouillés au niveau 3. Le serveur local appartenant à cette session a été identifié par son PID, son chemin et sa date de démarrage, puis redémarré via le lanceur local. Les autres services sont restés en place.

Recette dans l'aperçu Codex : l'équipe était déjà niveau 3. Le jeu a validé l'étape et crédité les 100 FA par son parcours habituel ; le guide affiche désormais « Explore la Campagne », étape 4/6. Aucun combat lancé pour cette recette.

## Vérification de la Campagne

Simulation hors ligne avec les vrais générateur d'ennemis, contraintes et moteur serveur : 12 000 combats, 500 trios de départ distincts par niveau/posture/étage, mêmes graines aux niveaux 3 et 5, sans équipement ni aura, santé complète à chaque combat.

Au niveau 3 : premier étage 100 % de victoires, deuxième 99,6–100 %, troisième 51,8–66,6 % selon la posture. Le troisième étage reste un premier défi ; ces résultats ne garantissent pas la réussite d'un compte particulier et ne constituent pas une recette complète des tickets et des tentatives successives. Aucun équilibrage modifié.

Sources, sauvegardes, script reproductible, résultats et capture : `output/local-game/guide-level3-20261120` à la racine de l'espace de travail. Client v455, local uniquement.
