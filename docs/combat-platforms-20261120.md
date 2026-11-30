# Plateaux physiques pour l'Arène et la Tour — 20 novembre 2026

**Cadrage et placement remplacés après retour utilisateur :** voir `combat-horizontal-20261120.md`. Les assets restent utilisés, mais leur sol est recadré pour remplir le premier plan jusqu'au bas de l'image ; les entités sont sur une même ligne horizontale. Ne pas rétablir le plateau entier et les triangles décrits ci-dessous.

À la demande du joueur, les entités ne sont plus posées directement sur les détails du panorama. Les images originales `assets/backgrounds/arene-desktop.webp` et `tour-desktop.webp` restent les décors lointains. Deux images transparentes générées avec l'outil intégré imagegen ajoutent une surface de combat distincte : piste octogonale pour l'Arène, plateforme d'ascenseur pour la Tour.

## Intégration

`CombatStage` dans `interface.jsx` ajoute une image décorative `ni-combat-platform` uniquement pour `arene` et `tour`. Les assets sont `assets/combat-platforms/arene-platform-v1.webp` et `tour-platform-v1.webp`. Toile 1536 × 1024 au même rapport 3:2 que le plateau, sans découpe ni changement d'orientation. Un voile discret derrière le plateau sépare le décor lointain de la zone de combat.

Les six entités forment deux triangles opposés. Chaque position reste liée au même index logique, aux mêmes références de combat et au même relief. Positions du camp gauche, miroir à droite :

| Position | Centre horizontal | Appui Arène | Appui Tour | Taille |
| --- | --- | --- | --- | --- |
| 0, vers le centre | 35 % | 66 % | 61 % | 20 % |
| 1, extérieur arrière | 16 % | 49 % | 44 % | 17 % |
| 2, extérieur avant | 17 % | 80 % | 75 % | 20 % |

Les attaques gardent leurs transformations sur `duel-motion`, les contacts au sol restent sur le parent. Fosse et Campagne conservent leurs décors et placements. Les commandes de lecture acceptent désormais un retour à la ligne à faible largeur.

## Vérification

- 14 tests réussis : `precompile`, `combat-fusion-meta`, `fusion-relief`, `replay-clock`.
- Deux fonds sources conservés octet pour octet, vérifiés par SHA256.
- Deux assets avec alpha réel ; les douze appuis et 100 % des ellipses de contact échantillonnées couvrent du sol avec alpha ≥ 250.
- Aperçu à 800 × 900 et 390 × 844, puis fusions de rang S à 320 × 640. Six silhouettes contenues dans le plateau, six reliefs présents, commandes accessibles sans débordement horizontal.
- Attaques, pause/reprise, KO et victoire observés dans un combat d'essai ; aucune erreur console relevée.
- Jeu complet rechargé après la fin du combat déjà engagé par l'utilisateur. Aucun combat réel lancé pendant la recette ; aucune mécanique ni valeur économique modifiée.

PNG maîtres, prompts exacts, sauvegardes, captures et rapports : `output/local-game/combat-platforms-20261120` depuis la racine du regroupement. Client v455. Aucune publication.
