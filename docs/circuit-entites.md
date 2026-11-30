# Le circuit de la trace

Dans **Tous les écrans → Mini-jeux des entités**, Hbit ouvre une fenêtre de jeu. Le client PC et les navigateurs qui bloquent la fenêtre utilisent un dialogue intégré. Hbit est un entraînement sans dernier niveau. Une progression du circuit déjà entamée dans l’onglet reste accessible par « Reprendre le circuit ».

| Passage | Geste du joueur | Ce qui ouvre le jeu suivant |
| --- | --- | --- |
| Hbit · La trace | Repérer une altération par niveau avec cinq vies et 45 secondes par recherche | Chaque réussite lance la recherche suivante dans Hbit. L’introduction de Ledger reste à définir. |
| Ledger · La mémoire fendue | Raccorder trois souvenirs selon leurs sceaux | Trois coups derrière la dernière page révèlent Miner. |
| Miner · La veine | Sonder la roche et régler la pression du bras articulé | L’extraction du cube libère le poids de la voûte. |
| Miner – Block · Sous la charge | Étayer la galerie et récupérer les poutres | La galerie débouche sur le bord de l’arche. |
| Block · La portée | Placer les pierres et retirer l’étai | Un signal parcourt l’arche. |
| Network · Le relais | Tourner les relais pour alimenter les branches | Un relais répond avant l’émission. |
| Network – Genesis · Avant l’écho | Accorder trois pulsations, en temps réel ou pas à pas | Le signal ouvre l’autre face du verre. |
| Genesis · Le premier signe | Recomposer le fragment et écrire une phrase | La trace peut revenir sous la loupe de Hbit. |

La reprise mémorise le passage dans l’onglet. Un rechargement en pleine épreuve la reprend au début. Le brouillon de Genesis reste dans cet onglet. La fin privée fonctionne sans compte. La publication requiert une session Fractal Arena et une adresse de réception vérifiée. Un consentement distinct autorise la réapparition publique de la phrase dans Hbit. Le joueur peut relire le bloc de création depuis son reçu après confirmation.

Le format contient le titre fixe **Fractal Arena — La trace**, un saut de ligne puis le message. La limite de jeu est de 160 octets UTF‑8 après normalisation NFC et retrait des espaces extérieurs. La phrase dispose de 133 octets. Le Reward Pool prend en charge l’ordre et ses frais. Les paramètres d’activation et la reprise des paiements sont documentés dans [la notice serveur](../../fractal-arena-server/docs/genesis-trace.md).

## Scores de Hbit

À chaque niveau, le témoin et les 6 à 12 fragments apparaissent ensemble. Les cases gardent leur place pendant la recherche. La difficulté augmente avec la densité de la grille, la longueur des codes et la ressemblance des caractères. Au niveau 10, le joueur compare huit fragments.

Une altération trouvée rapporte 100 points, auxquels s’ajoutent 3 points par seconde restante sur les 45 secondes du niveau. Le calcul arrondit le temps restant à la seconde la plus proche. Une découverte en 5 secondes vaut 220 points et une découverte en 30 secondes en vaut 145.

« S’entraîner » permet de jouer sans compte. « Partie classée » utilise le compte Fractal Arena. Le serveur vérifie chaque réponse et conserve le meilleur total atteint par le joueur au cours d’une même partie. Le classement hebdomadaire recommence le lundi à 00 h UTC. Une partie qui traverse cette limite compte pour sa semaine de départ. Le classement de tous les temps conserve les records au fil des semaines.

Le record affiché sur l’appareil reste dans le navigateur. Le serveur local écrit dans sa propre base. À la mise en ligne, le serveur crée les tables de classement dans la base de production. Déployer le code seul et laisser les données de développement sur leur serveur.

Depuis la racine du projet, `node tools/local-game/verify-hbit-ranked.cjs` teste le jeu avec deux comptes fictifs et des bases temporaires. Après publication, `node tools/local-game/verify-hbit-served.cjs --public` vérifie la page publique, son API et les deux tableaux en visiteur. Ce contrôle utilise uniquement des lectures.

## Décor de Genesis

Le décor [genesis-vault.webp](../mini-jeux/circuit-entites/genesis-vault.webp) a été généré avec l’outil imagegen intégré, puis encodé en WebP. Le jeu superpose la silhouette officielle de Genesis.

> Landscape 16:9 game environment plate. An underground observatory inside a gigantic unmarked black stone block, seen through a stack of concentric hexagonal bronze and smoked glass frames, a single tiny amber signal deep in the opening and broken pale turquoise glass floating above a low slate dais. Moody cinematic science fantasy, meticulous weathered machined metal, obsidian, warm light on beveled edges, dramatic perspective. Center-right opening, left foreground in shadow with negative space for in-game character. No people, text, symbols, UI, logos or lettering.
