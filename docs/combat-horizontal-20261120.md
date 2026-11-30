# Combat horizontal et sol au premier plan — 20 novembre 2026

Correction demandée après les captures Tour/Fosse : le plateau présenté en entier semblait flotter au milieu du panorama et les trios étaient empilés en profondeur. Cette décision remplace les formations en triangle décrites dans les deux notes précédentes du même jour.

## Présentation

- Les trois entités de chaque camp partagent un appui à 88 % de la hauteur. Centres à 37 %, 23 % et 9 % côté gauche, miroir à droite ; largeur commune 15,5 %. La position logique 0 reste vers l'adversaire. Ces règles communes couvrent Fosse, Arène, Tour et Campagne.
- Les plateaux Arène/Tour sont cadrés à 140 %, décalés de −20 % horizontalement et de 18 % verticalement. Le sol se poursuit hors cadre sur les côtés et en bas : aucun vide sous une plateforme entièrement visible. Panoramas et fichiers image inchangés.
- Les transformations d'attaque restent sur `duel-motion`, les placements sur le parent `ni-fighter`. Silhouettes, reliefs, mécanique, sélection et valeurs inchangés.
- Les trois cartes de chaque camp restent côte à côte sur téléphone ; les deux camps occupent alors chacun leur rangée.
- La grille `.tour-run-roster` conserve trois colonnes, même sous 304 px disponibles. Les tuiles et images rétrécissent ; nom et niveau reviennent à la ligne. Aucun élément du roster n'est supprimé.

## Vérification

- 69 tests Tour/champions/précompilation et 6 tests de métadonnées de fusion/relief/lecture réussis. Après l'ajustement des libellés, les 8 tests de précompilation repassent.
- Captures de combats d'essai Tour, Arène et Fosse sur ordinateur ; Arène à 390 px et six fusions de rang S dans la Tour. Appuis horizontaux mesurés, six reliefs présents et silhouettes contenues.
- Après recadrage, les 12 appuis/ombres et toute la bande inférieure de 10 % couvrent du sol opaque (alpha ≥ 250).
- Préparation du run existant contrôlée en lecture seule : trois tuiles AV/MI/AR sur une même ligne. Aucun combat réel lancé pendant la recette.

Sources : `styles.css`, `tour.jsx`, `build/tour.js`, entrée Tour de `build/sources.json`. Sauvegardes, captures et rapports : `output/local-game/combat-horizontal-20261120` depuis la racine du regroupement. Client local v455, aucune publication.
