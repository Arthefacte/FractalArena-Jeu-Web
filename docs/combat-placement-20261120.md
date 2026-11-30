# Placement des entités en combat — 20 novembre 2026

**Placement remplacé après retour utilisateur :** voir `combat-horizontal-20261120.md`. Les entités doivent rester côte à côte sur une même ligne horizontale ; ne pas rétablir les triangles ci-dessous. Cette note conserve l'historique du premier essai.

Demande : rendre les deux trios plus lisibles, à partir d'une capture de combat dans la Tour.

## Modification

`styles.css` utilise une formation en triangle, commune à la Fosse, l'Arène, la Tour et la Campagne. Les anciennes positions génériques plaçaient les appuis à 84 %, 65 % et 49 % de la hauteur, ce qui empilait les silhouettes dans le décor.

| Position | Centre horizontal du camp gauche | Appui vertical | Largeur du plateau | Ordre de profondeur |
| --- | --- | --- | --- | --- |
| 0, intérieur | 35 % | 89 % | 19 % | 4 |
| 1, extérieur | 10,5 % | 85 % | 17 % | 3 |
| 2, premier plan | 22,5 % | 96 % | 18,5 % | 5 |

Le camp droit est le miroir du gauche. Le couloir central mesure 11 % de la largeur entre les boîtes au repos. Les ombres de contact sont élargies et renforcées. La Campagne conserve son cadrage du décor, ses numéros et ses fiches, en utilisant la même formation.

Placement et taille restent portés par `.ni-fighter`. Les attaques conservent leur transformation temporaire sur `.duel-motion`. Les transformations propres aux silhouettes, les orientations, les profils de relief et le repli image sont inchangés. Aucun changement de mécanique, de formation logique, de statistiques ou d'économie. Aucune source JavaScript ni image modifiée ; compilation inutile pour ce changement CSS.

## Vérification

- 13 contrôles existants réussis : `combat-fusion-meta`, `fusion-relief`, `replay-clock`, `combat-demontage`.
- Combat d'essai Tour avec les six originaux : attaques, pause, reprise à vitesse ×4, KO et résultat de victoire observés.
- Vérification visuelle à 800 × 900 et 390 × 844 ; six positions contenues dans le plateau sur mobile.
- Combat d'essai Campagne avec six fusions de rang S : relief présent sur les six silhouettes ; positions contenues et aucun débordement horizontal à 320 × 640.
- Aucune erreur console relevée dans les deux essais. Aucun combat réel, mise ou progression déclenché pour la recette.
- Aperçu du jeu complet rechargé, nouvelles règles CSS confirmées puis écran Arène restauré. Dimensions d'aperçu réinitialisées, onglet d'essai fermé.

Sauvegarde, captures, mesures et résultat des tests : `output/local-game/combat-layout-20261120` depuis la racine du regroupement. Client local v455, aucune publication.
