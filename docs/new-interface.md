# Nouvelle interface — v442

Correction locale v451 : le nom « FRACTAL ARENA » de l'en-tête du jeu est également composé en Arthefacte Metal avec halo. Les deux lignes de `.brand` sont ciblées ; navigation et texte courant restent lisibles. Contrôlé à 1440, 390 et 320 px sans chevauchement ni débordement ; 27 tests existants de typographie et de version des assets réussis. Preuves : `output/local-game/header-metal-20261107` à la racine commune.

Retouche locale v450 : le nom « FRACTAL ARENA » dans l'introduction se place maintenant entre le grand emblème du haut et les deux petits logos. Le titre est centré à 36 % de la hauteur sur ordinateur et à 38 % sur mobile (`opening-design.css`). Son halo et ses lettres v449 sont conservés. Captures de contrôle : `output/local-game/intro-title-position-20261107` à la racine commune.

Mise à jour locale v449 du 7 novembre : sur nouvelle demande explicite, Arthefacte Metal est réservée aux gros titres (`h1`, `.h1`, grandes sections `.play-section-head h2`, titres de l'introduction). Un halo fixe doré/cyan souligne les lettres. Le reste de l'interface retrouve ses polices lisibles ; les WOFF2 et le J corrigé restent intacts. La présentation est centralisée dans `arthefacte-typography.css`. Les reliefs de fusion v448 sont conservés. Les sections suivantes décrivent l'intégration Design initiale.

Contrôle de cette retouche : 28 tests existants (polices et empreintes, version des assets, chargement de l'introduction) réussis ; 10 vues inspectées à 1440/390 px, équipe en FR/EN/ZH, Forge et introduction en FR, sans erreur JavaScript ni débordement horizontal. Le halo est aussi conservé sur les glyphes d'introduction en mode mouvement réduit. Captures et relevés de polices : `output/local-game/typography-titles-20261107` à la racine commune.

Reprise du 2 novembre 2026 depuis le projet Codex **Fractal arena design**, son chat de validation du 26 octobre et le prototype `interface-originale-20261026` servi sur 8136. La candidate v441 conservait trop de compositions anciennes : cette version intègre les mises en page Design aux composants fonctionnels v440.

Base : `origin/main` a371cd6 ; branche `codex/new-interface-complete-20261102`. Aucun déploiement effectué. Le dépôt principal et le projet Design sont conservés.

## Éléments intégrés

- En-tête à six familles, menu complet, navigation mobile, titres et décors du prototype.
- Équipe sur trois socles ovales, reliefs animés, placement, postures, fiches avec équipement/talents/champion et illustrations C/B/A/S.
- Forge à trois stations, avec invocation, fusion, fusion de rang, reroll, fragments et désenchantement selon la famille. Machine fermée, jetons 3D et révélation ; callbacks métier et confirmations de destruction conservés.
- Fosse avec commandes latérales ; Arène répartie entre adversaires, défense et historique ; Tour avec paysage, trio et paliers ; défis PvE existants présentés par monde. Placement et effets des six entités partagés entre les quatre combats.
- Expéditions avec destinations persistantes, préparation et aperçu du retour ; quêtes par catégories et détails ; boutique par sélection de boost.
- Marché conservant les offres réelles et ajoutant le catalogue 3D des huit reliques et six cores ; portefeuille à trois soldes FA/FA verrouillés/FB, opérations et historique ; classement par catégories ; identité et options réorganisées.
- Liaison d’appareil, parrainage, chat, aide, récupération, LP et fonctions de compte conservés. Les réponses et règles du serveur restent la source des montants, conditions et récompenses.
- Ouverture récente du Design : trois logos, flux lumineux, effets persistants, flashs des tribunes et lumières mobiles du pont. Document isolé et nettoyage des ressources à la fermeture.
- 45 fonds AVIF restaurés à l’octet. Textes FR/EN/ZH. Préférences de mouvement et de son conservées. Affichage des modèles 3D corrigé dès la première visite du catalogue.

La comparaison détaillée est dans `qa/reprise-design/COMPARAISON.md`. L’inventaire de 319 assets classe chaque fichier : 198 identiques, 3 scripts adaptés, 4 anciens éléments remplacés par la référence récente, 1 favicon de production conservé et 113 fichiers narratifs exclus. Les sept fonds/icônes communs aux défis PvE ne sont pas des séquences d’histoire. `design-provenance.json` indique aussi les anciennes copies qui ne figurent plus dans le client.

## Campagne histoire locale

Le prologue, les séquences Ledger/Blocs, le refuge et les Sentinelles restent dans le projet Design. Aucun lecteur ni média de campagne narrative n’est importé dans le client ou l’export. « Les mondes de l’arène » conserve uniquement les défis PvE de v440.

## Vérification et utilisation

`npm run build` puis `npm test` : compilation et 1 383 tests réussis. Les tests de présentation ont été adaptés à la nouvelle structure ; les tests métier restent exécutés. Les vérifications navigateur couvrent les 16 routes à 1440 × 900 et 390 × 844, sans débordement horizontal ni image DOM en erreur dans ces parcours. Les interactions d’équipe, le catalogue 3D au premier chargement, les démonstrations de forge, les détails de quêtes, les langues et l’ouverture ont également été contrôlés. Preuves dans `qa/reprise-design` ; les preuves v441 dans `qa/new-interface` restent historiques.

`node tools/preview-server.mjs` sert [l’aperçu local](http://127.0.0.1:8137/?preview=1&view=team&lang=FR). Il affiche explicitement des données de démonstration, sans compte réel et avec les API distantes et paiements désactivés. Sans `preview=1`, le parcours normal de connexion est conservé. Aucune transaction de compte n’a été effectuée pendant la QA : validation authentifiée encore nécessaire avant mise en ligne.

`node tools/export-client.mjs` produit `dist/new-interface-v442`, avec manifeste SHA-256 ; `node tools/check-export.mjs` contrôle les copies, les entrées et l’exclusion narrative. L’export exclut sources JSX, outils, documents et preuves QA. Le script refuse d’écraser un export antérieur. Le paquet v441 reste uniquement une sauvegarde de la candidate rejetée.

Les masters FA/FB de l’ouverture restent à leur qualité originale (48 487 904 et 39 759 956 octets). Les fonds WebP/AVIF représentent 79 019 131 octets. Ils augmentent le poids du paquet, mais tous ne sont pas chargés à chaque écran. Le coût mémoire de l’ouverture sur téléphone physique n’est pas validé par l’émulation de largeur mobile.
