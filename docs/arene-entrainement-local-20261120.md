# Arène locale : débloquer la dernière étape du tutoriel

Le 20 novembre 2026, le joueur ne pouvait pas terminer l'étape 6/6 : sa défense était la seule posée dans la base locale. La liste des adversaires était vide, donc aucun bouton d'attaque ne pouvait être ciblé par le guide.

## Solution locale

`tools/local-game/seed-arena-training.cjs`, depuis la racine du regroupement, crée trois profils techniques nommés **Entraînement local 1, 2 et 3**. Chacun dispose d'un trio de départ déterministe, Commun/rang C/niveau 3, d'une défense, d'un identifiant public et d'un classement initial. Puissance observée : 512, contre 505 pour le joueur.

Le lanceur `LANCER-JEU-LOCAL.ps1` appelle ce script après disponibilité du serveur local. Le script vérifie le marqueur `jeu-local-20261103` et ne se connecte qu'à `localhost` ou `127.0.0.1`, port 5433, base `fractal_arena`, avec la configuration lue exclusivement dans `.env.local`.

Les trois identités réservées ne possèdent aucun secret de connexion. Leur marqueur de récupération ne peut correspondre à un hash de code de récupération. Leurs soldes et tickets initiaux sont nuls ; retrait gelé, aucun portefeuille lié. Insertion transactionnelle, refus des collisions et états partiels. Un lancement suivant préserve les profils existants, leur ELO, leurs PV et leurs délais de récupération.

## Parcours conservé

Le client, le serveur de jeu et les règles du tutoriel sont inchangés. Le joueur choisit l'entrée **Gratuit** puis **Attaquer**. Le combat normal, gagné ou perdu, satisfait `d_pvp` ; le guide réclame ensuite les 175 FA verrouillés habituels. Les profils ne valident aucune étape à la place du joueur.

## Contrôles réalisés

- 8 tests du script : isolation de la configuration, provenance HTTP, cohérence moteur des trios, création, idempotence, lecture seule, collisions et états partiels.
- 112 tests serveur existants : routes et appariement PvP, quotas, étapes de découverte, état du guide et récompenses verrouillées.
- Exécution réelle : trois profils créés, puis deuxième exécution confirmant leur conservation.
- Empreintes identiques avant/après pour les données contrôlées des 45 comptes précédents : entités, soldes et tickets ; défense, ELO et progression de découverte. Script de contrôle : `tools/local-game/check-arena-player-state.cjs`.
- Aperçu Codex : trois adversaires visibles, trois boutons **Attaquer** actifs, entrée gratuite sélectionnée, guide recentré sur le premier bouton. Aucun combat réel lancé pendant la vérification.

Preuves : `output/local-game/arena-training-20261120` depuis la racine. Aucun redémarrage du serveur, aucune publication. Client v455.
