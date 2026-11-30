# Cartes, silhouettes et reliefs de fusion — intégration locale v448

Mise à jour : les 120 silhouettes disposent aussi de leur relief 2,5D pour les socles et les combats. Profils individuels, chargement, provenance et contrôles : [fusions-relief-20261107.md](fusions-relief-20261107.md). Les contrôles v446/v447 ci-dessous documentent les étapes précédentes.

Demande du 7 novembre 2026 : intégrer les 120 cartes dans le nouveau design, exclusivement en local.

Client : `Fractal Arena/jeu-local/fractal-arena-web`. Serveur correspondant : `Fractal Arena/jeu-local/fractal-arena-server`. Les sources du pack Design et les autres copies de travail restent intactes. Aucun commit, push ou déploiement.

## Images et affichage

- Les 30 paires ordonnées ont chacune leurs rangs C, B, A et S. Hbit–Block et Block–Hbit sont distinctes.
- Masters conservés dans `output/fusion-cartes-2026-11-06` : PNG avec les logos originaux FA/FB déjà collés.
- 120 copies WebP 768 × 1024 dans `assets/fusions`, carte entière, sans recadrage ni régénération. 40 074 370 octets au total ; maximum 406 702 octets par image. Chargement différé dans les listes.
- `assets/fusions/provenance.json` relie chaque copie à l'empreinte SHA-256 de son PNG final et aux deux logos. Import et contrôle reproductibles : `node tools/local-game/import-fusion-cards.cjs [--check]` depuis la racine commune.
- `FA_DATA.artFor` résout la carte complète ; `NewInterface.entityCardArt` la conserve dans la collection, les fiches et les sélections de Forge. La galerie C/B/A/S et les révélations de Forge gardent également la carte entière.
- `NewInterface.entityArt` résout la silhouette transparente selon la même paire ordonnée et le même rang. Les trois socles, les plateaux de la Fosse/Arène/Tour/campagne et les portraits de scène utilisent ce détourage. Les six entités d'origine gardent leurs détourages existants.
- Les cartes sont affichées entières, sans inversion horizontale des logos. Les silhouettes conservent l'orientation des sources sur les socles ; le camp adverse est retourné en combat pour faire face à l'autre équipe. Les profils de relief des six entités d'origine ne sont pas appliqués aux nouvelles silhouettes : leurs coordonnées ne correspondent pas à ces morphologies.
- Démonstration de Forge : choix des deux types et du rang, avec scénario de réussite/échec conservé.

## Détourages du 7 novembre

- 120 PNG maîtres avec alpha dans `output/fusion-detourages-2026-11-07` à la racine commune, issus de l'édition image des cartes finales. Les cadres, logos, rangs, décors et sols sont retirés ; les sources des cartes restent intactes. Il s'agit d'extractions générées, pas d'une identité pixel à pixel promise avec les sources.
- 120 WebP transparents dans `assets/entities/fusions`, 650 × 650, contenu limité à 610 px et bas visible à 630 px. Total : 23 453 334 octets ; maximum : 253 930 octets. Marges transparentes, alpha et empreintes SHA-256 contrôlés sur les 120 fichiers.
- `avancement.json` contient les sources, masters, empreintes et dimensions, avec 120 états `verified`. Prompt commun et variantes conservés à côté des PNG ; contrôles sur fond sombre dans `controle/`.
- Vérification reproductible depuis la racine commune : `node tools/local-game/verify-fusion-cutouts.cjs`. Rapport : `output/fusion-detourages-2026-11-07/verification.json`.
- Sauvegarde des fichiers d'intégration avant modification : `output/local-game/fusion-cutouts-20261107/avant`.

## Provenance de fusion persistée

Champ cosmétique `fusion_art: {primary: 'HASH', secondary: 'BLOCK'}`. Les codes restent ceux du jeu : HASH=Hbit, MINING=Miner.

- Une fusion de rareté réussie entre types différents mémorise la conservée puis la sacrifiée. Une nouvelle fusion entre types différents remplace cette paire par les deux types de cette nouvelle opération.
- Une fusion du même type conserve l'éventuelle paire précédente. Un échec ne modifie pas le visuel de la conservée.
- La fusion de rang transmet la paire du premier intrant correspondant au template choisi ; le nouveau rang choisit son illustration. Les règles existantes de naissance, statistiques, niveau et équipement restent intactes.
- La réponse de fusion transmet la même entité que celle persistée pour la révélation. Le rechargement de sauvegarde et les listes de champions conservent cette référence.
- Une ancienne entité sans cette information garde son affichage précédent : aucun couple historique n'est inventé et aucune migration de comptes n'a été exécutée.
- Types de combat, affinités, coûts, probabilités et progression économique inchangés.

## Aperçu et vérifications

`http://localhost:8080/?preview=1&view=team&lang=FR&fusions=1&rank=S`

Les boutons Entités/Fusions et C/B/A/S n'existent que dans l'aperçu local sans compte. Ils permettent d'inspecter et de placer les 30 paires, sans créditer de cartes à un joueur. La fiche expose les quatre évolutions.

### Contrôles des silhouettes v447

- Compilation et 1 393 tests client réussis. Les deux contrôles de livrables confirment les 120 cartes intactes et les 120 silhouettes transparentes.
- 48 états navigateur : FR/EN/ZH × 1440/390 px × quatre rangs et quatre modes de combat. Les 120 silhouettes sont passées par le placement réel du trio. Zéro erreur JavaScript, image manquante, débordement horizontal ou requête externe dans ce parcours.
- Orientation du camp adverse, animation d'attaque et retour aux positions validés sur ordinateur/mobile. Placement et fiche mobile, démonstration de Forge dans les deux sens, échec et révélation vérifiés.
- Scripts : `tools/local-game/verify-fusion-sprites-browser.cjs`, `verify-fusion-combat.cjs`, `verify-fusion-interactions.cjs` depuis la racine commune. Journaux, rapports JSON et captures dans `output/local-game/fusion-cutouts-20261107`.
- Aucun changement serveur dans cette passe ; les vérifications avec compte sur PostgreSQL mentionnées ci-dessous n'ont pas été relancées.

### Historique : intégration des cartes v446

- Compilation réussie ; 1 391 tests du client et 196 tests Forge/Champion du serveur réussis, journaux dans `output/local-game/fusions-20261107/*-tests.log`.
- 24 états contrôlés : FR/EN/ZH × 1440/390 px × C/B/A/S. 120 images valides, aucun débordement horizontal, fichier manquant, erreur JavaScript ou requête externe dans ce parcours. Contrôles et captures dans le même dossier ; script `tools/local-game/verify-fusion-cards.cjs`.
- Vérification serveur avec base simulée dans les tests. Docker n'a pas répondu au lanceur pendant cette session ; la recette avec un compte sur PostgreSQL local reste à effectuer. L'aperçu HTTP fonctionne indépendamment de Docker.
- Placement dans le trio, fiche mobile sans chevauchement des statistiques, six cartes de combat sans inversion des logos, choix des deux sens de fusion et scénario d'échec dans la démonstration, puis révélation du composant Forge contrôlés sans erreur. Script `tools/local-game/verify-fusion-interactions.cjs` ; résultats `interactions.json`.
- Sauvegardes des principaux fichiers de départ : `output/local-game/fusions-20261107/avant`.
