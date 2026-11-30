# Campagne : identité des fusions et placement — v452

La capture mobile montrait trois Hbit de base malgré le nom Hbit–Block de la première fiche. Les métadonnées intermédiaires de la Campagne omettaient `fusion_art` ; le rendu revenait donc au type primaire HASH. La Fosse avait la même omission. Les deux projections conservent désormais la paire de fusion, ainsi que les aperçus et métadonnées de champion en campagne. Les stats, rangs, sélection et règles de combat restent identiques.

Le plateau campagne place les six emplacements dans le premier plan, avec la première entité proche du centre et les deux suivantes en retrait. Les trois fiches de chaque camp sont alignées, y compris à 360 px. Des repères 1/2/3 relient les silhouettes aux fiches. Avant la réponse de combat, les adversaires inconnus sont signalés par un texte ; les trois grandes cartes vides n'apparaissent plus.

Contrôles : compilation, 1 396 tests client réussis dont deux régressions sur les projections des 120 fusions, et parcours réel Monde → Étage → préparation à 360, 390 et 1440 px. Les sources affichées sont bien `hbit-block-S`, `hbit-miner-S`, `hbit-ledger-S`, avec trois profils distincts. Tests de mouvement réduit, affichage de six entités, animation d'attaque et retour aux positions réussis. Le lien Internet temporaire sert la v452 ; contrôle navigateur mobile sans erreur. Aucun combat serveur ni transaction économique exécuté.

Script : `tools/local-game/verify-campaign-fusion-preview.cjs` à la racine du workspace, option `--remote` pour le relais actif. Captures et rapports : `output/local-game/campaign-fusion-fix-20261107`.
