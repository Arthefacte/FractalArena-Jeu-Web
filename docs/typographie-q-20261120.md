# Alignement du Q — 20 novembre 2026

Le Q du titre « Ton équipe est prête » apparaissait nettement plus bas que les autres capitales. La correction est limitée au glyphe Q du sous-ensemble latin utilisé par le client local v455.

La conversion initiale avait adapté l'image du Q à une boîte de 90 × 100 pixels avec une descente de 19 pixels. Dans la table `sbix`, cette descente s'ajoutait à celle du contour. La [spécification OpenType](https://learn.microsoft.com/en-us/typography/opentype/spec/sbix#glyph-data) indique que, lorsqu'un contour existe, l'origine du bitmap est placée au coin inférieur gauche de sa boîte.

Le Q est extrait de la même planche originale, sans nouvelle génération : 164 × 170 pixels ramenés proportionnellement à 82 × 85. Son corps rejoint la hauteur des capitales et sa petite queue est conservée. Le placement `sbix` évite de compter deux fois la descente ; les métriques CBDT, le contour de repli et l'avance sont cohérents avec le dessin.

La police précédente, la planche source, le J corrigé et tous les autres glyphes sont conservés. Les liens CSS et les préchargements des deux entrées utilisent la nouvelle copie portant son empreinte dans son nom. La provenance figure dans `assets/fonts/arthefacte-metal/coverage.json`, entrée `glyphCorrections.Q`.

Outil reproductible et vérification :

```powershell
python tools/local-game/fix-capital-q.py --check
python tools/local-game/fix-capital-j.py --check
node --test "Fractal Arena/jeu-local/fractal-arena-web/test/typography-coverage.test.js"
```

Sauvegardes et captures : `output/local-game/q-alignment-20261120` à la racine de l'espace de travail. Aucun changement de mécanique ni publication.

Résultat : les deux contrôles de glyphes et les trois tests typographiques passent. Alignement confirmé dans le titre du guide de l'aperçu Codex après rechargement ; `after.jpg` conserve le résultat dans son contexte.
