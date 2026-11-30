# Descriptions des six entités originales — v455 locale

Les descriptions du Design étaient absentes des fiches du jeu complet. À la demande de l'utilisateur, elles sont désormais accessibles dans **Équipe → fiche d'entité → Histoire**, pour Hbit/HashByte, Miner, Ledger, Network, Block et Genesis, quel que soit leur rang.

La fiche affiche le titre et la citation. Le bouton « Histoire » déplie le récit, son ancrage réel et la note distinguant la fiction de son inspiration. Les textes sont en police de lecture Plex/CJK, conformément à la décision de réserver Arthefacte Metal aux grands titres. Le bouton est utilisable au clavier, annonce son état et contrôle une région nommée ; Échap dans l'histoire la replie et rend le focus au bouton, en gardant la fiche ouverte. Une fiche rouverte retrouve son récit replié.

## Provenance et traductions

Source inchangée à la racine du workspace : `_studio/design/PACK-CODEX-2026-09-28-QUALITE/project/atelier-mobile/source-web/components.jsx`, dictionnaire `FA_ENTITY_LORE`. Les 24 champs français (titre, citation, récit, ancrage pour six entités) sont copiés à l'identique. La note française commune est également conservée. Les clés `ENTITY_LORE_*` de `i18n.js` comportent les versions française, anglaise et chinoise.

`EntityLore` dans `design-layout.jsx` rattache les récits aux six types originaux uniquement. Une entité portant une identité visuelle de fusion n'hérite pas du récit de son premier parent. Aucun texte de fusion n'a été inventé, aucune étude narrative refusée ou non validée n'a été importée. Le lien vers la campagne narrative du Design n'est pas repris, car ce parcours n'est pas raccordé au client complet.

Les illustrations C/B/A/S v454, les silhouettes et reliefs de scène, la campagne v452, la typographie v451 et l'introduction v450 sont conservés. Aucun changement de statistiques, de rangs, de règles ou de valeurs économiques.

## Vérification

- Compilation client réussie et 1 397 tests réussis.
- Comparaison exacte des 24 champs français avec la source Design, empreintes archivées.
- 36 parcours navigateur : les six entités en FR/EN/ZH, à 390 et 1440 pixels.
- Vérification du titre, de la citation, du récit, de l'ancrage, des polices de lecture, de l'ouverture/fermeture et du clavier.
- Aucun débordement horizontal, aucune erreur JavaScript et aucune ressource HTTP en échec.
- Absence de récit attribué par erreur aux fusions, contrôlée dans les six combinaisons langue/largeur.
- Captures françaises, anglaises et chinoises inspectées ; sources précédentes sauvegardées avant modification.

Outil de contrôle : `tools/local-game/verify-entity-lore.cjs` à la racine. Rapports `browser.json`, `provenance.json`, journal `client-tests.log`, captures et sauvegardes dans `output/local-game/entity-lore-20261108`. La couverture de la police Metal continue à contrôler les traductions existantes ; les nouveaux récits, exclusivement en Plex/CJK, sont exclus de cette seule vérification de glyphes Metal et leurs polices sont contrôlées dans le navigateur.

Livraison locale uniquement. Aucun déploiement ni renouvellement du relais mobile temporaire.
