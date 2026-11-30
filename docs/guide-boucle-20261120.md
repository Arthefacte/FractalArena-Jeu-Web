# Introduire la boucle pendant la progression au niveau 3

Décision utilisateur du 20 novembre 2026 : à l'étape 3/6, enseigner la boucle pour éviter d'exiger des clics sur Combat. L'objectif initial de niveau 5 a ensuite été ramené au niveau 3 le même jour, voir `guide-niveau3-20261120.md`.

Le titre devient « Découvre la boucle ». Le projecteur cible le bouton réel `Boucle : OFF` de la Fosse. La consigne explique les combats automatiques, la reprise de la mise choisie et l'arrêt avec `Boucle : ON`. Le combat engagé se termine lorsque le joueur arrête l'enchaînement.

Complément demandé le même jour après essai : pendant toute la boucle de l'étape 3, le guide reste masqué, y compris durant les pauses entre combats. Le voile, le projecteur, le recentrage et l'aide réduite restent également en retrait. Le guide réapparaît après arrêt et fin du combat si l'objectif est encore en cours. Le passage à l'étape suivante conserve son affichage normal. La visibilité lit l'état du bouton de boucle ; le drapeau global d'occupation et le moteur de combat restent inchangés.

Si le mode gratuit est sélectionné et les gratuits épuisés, le projecteur indique d'abord Bronze. Dès que le joueur choisit une mise, il revient sur la boucle. Le guide ne change aucune mise et ne lance aucun combat.

Les trois entités sélectionnées restent un prérequis. L'objectif est celui du serveur : une entité au niveau 3, puis attribution de la récompense et passage à la Campagne. Aucun changement de moteur, d'XP, de prix ou de quota ; aucun arrêt exact au seuil ajouté au moteur de boucle.

Fichiers : `guide-ui.js`, `guide.jsx`, `fosse.jsx`, `i18n.js` (FR/EN/ZH), deux compilations ciblées et manifeste de sources. Les boutons de mise et de boucle exposent leur état via `aria-pressed`.

Validation : 77 contrôles réussis sur le guide, la disposition, les boucles, les finishers, les traductions, la couverture typographique et la conformité des fichiers compilés. Les tests couvrent notamment l'épuisement des gratuits, le retour Bronze → boucle, la boucle active, le prérequis d'équipe et la validation serveur.

Dans l'aperçu Codex : étape 3/6 actualisée, bouton Boucle mis en lumière, bouton Combat hors du projecteur, aucun débordement horizontal. Aucune activation de boucle ni combat pendant cette recette. Capture et sauvegardes : `output/local-game/guide-loop-20261120`. Client v455, aucune publication.

Validation du complément : 52 contrôles ciblés réussis, dont quatre tests du vrai cycle de rafraîchissement de `GuideFocus` reproduisant combat → pause → combat, arrêt pendant le dernier combat, aide réduite et changement d'étape. La boucle utilisateur a été arrêtée, le combat engagé s'est terminé, puis le jeu a été rechargé et la sélection Bronze restaurée. Boucle laissée sur OFF pour le joueur. Sauvegardes et capture : `output/local-game/guide-loop-hide-20261120`.
