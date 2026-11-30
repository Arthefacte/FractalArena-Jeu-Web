# Relief 2,5D des 120 fusions — v448 locale

Demande du 7 novembre 2026 : donner aux 120 silhouettes de fusion le relief animé des autres entités. Les 30 paires ordonnées et leurs rangs C/B/A/S disposent chacun de leur propre profil. Aucun pixel des cartes ou des détourages n'est modifié.

## Profils et rendu

- `assets/25d/fusions/<paire>-<rang>.json` : 120 champs de profondeur, 65 × 65 échantillons, soit 4 225 sommets et 8 192 triangles par entité affichée. Les profils totalisent 737 560 octets ; chacun reste sous 8 Ko.
- Les profondeurs sont calculées à partir de la distance aux contours et aux trous du détourage, modulée par la luminance lissée. Les masses épaisses ressortent davantage que les filaments ; le champ est propre à chaque image. C'est un relief procédural sur illustration, pas une estimation de géométrie 3D complète.
- Jusqu'à trois zones lumineuses sont repérées dans chaque source. Les pulsations renforcent leurs couleurs existantes. L'animation ajoute une respiration légère, une parallaxe au repos et une réaction au pointeur ; la base de la silhouette reste ancrée.
- `relief.js` conserve les profils des entités d'origine et accepte les nouveaux champs de profondeur. `fusion-profile.js` charge seulement le profil demandé. La texture du détourage reste le matériau du maillage.
- `equipe-relief.js` raccorde les socles de l'interface actuelle et les combattants Fosse/Arène/Tour/campagne. Le canevas suit le cadrage et le retournement de l'image, dans le même conteneur que les déplacements d'attaque. Le socle existant est conservé.
- Les cartes de collection, fiches et galeries C/B/A/S restent complètes. Les profils des six entités d'origine ne sont pas copiés sur les fusions.

## Chargement et dégradation

Les textures sont partagées entre les vues vivantes puis libérées dès leur dernière utilisation. Le parcours des 120 variantes n'accumule donc pas les 120 textures en mémoire GPU. Les réponses de chargement périmées sont ignorées et libérées. Le cache des petits profils est limité à 18 entrées.

La boucle est plafonnée à 30 Hz et suspend le dessin hors écran ou dans un onglet masqué. Pause et Image fixe restent disponibles sur les socles. La préférence système de mouvement réduit conserve les images fixes. Une texture ou un profil absent, l'absence de WebGL ou une perte de contexte laissent le détourage visible ; un contexte restauré recharge son relief. Les vues sont démontées à la navigation.

## Reproduction et contrôle

Depuis la racine `Arthefacte Games` :

```powershell
node tools/local-game/build-fusion-relief.cjs --check
node tools/local-game/verify-fusion-relief-browser.cjs
node tools/local-game/verify-fusion-relief-fallbacks.cjs
```

Sans `--check`, le premier script régénère les profils de façon déterministe après vérification des empreintes des WebP. Le manifeste de provenance est `output/local-game/fusion-relief-20261107/profiles.json`. Les PNG maîtres et WebP des détourages restent intacts.

La suite client comprend un contrôle des 120 sources, profondeurs distinctes, coordonnées lumineuses et budgets. Compilation réussie et 1 394 tests client réussis. Les rapports navigateur, essais de repli et captures sont conservés dans `output/local-game/fusion-relief-20261107`. Les fichiers de départ sont dans son sous-dossier `avant`.

Recette navigateur réussie : 134 contrôles, avec les 120 profils affichés via le placement React et les quatre modes de combat à 1440 et 390 px. Aucune erreur JavaScript, requête externe ni ressource manquante. Pause/Image fixe, changement de rang, orientation adverse, attaque et retour aux positions, perte/restauration du contexte et préférence de mouvement réduit contrôlés. Les essais complémentaires couvrent les six entités d'origine, un profil manquant, une réponse retardée, le démontage à la navigation et l'absence de WebGL. Les captures ordinateur/mobile ont été inspectées.

Aperçu : `http://localhost:8080/?preview=1&view=team&lang=FR&fusions=1&rank=S`, à ouvrir dans le panneau Codex. Tout reste local ; serveur, mécanismes, économie, typographie et cartes complètes inchangés.
