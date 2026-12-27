# Contrôles Chromium mobile (CI)

Le contrôle `test` actuel reste requis. Le nouveau contrôle `mobile-browser`
s'exécute uniquement sur les changements front-end concernés (ou sur
déclenchement manuel).

Sur une instance Chromium vierge, le test ouvre la vraie page du build committé
sur le serveur statique local existant. Il vérifie le chargement à froid puis à
chaud (profil mobile, service worker réellement actif, toutes les entrées de cache
du manifeste, disparition du voile, remise en activité de la racine), la fenêtre
de récupération sans saisir de code et sans créer de compte, le manifeste PWA,
la purge sélective des caches et le repli hors ligne d'un document statique.

Ensuite, il ouvre le catalogue local du jeu avec son état de test existant;
seul le chargeur spécifique au catalogue est neutralisé dans ce second profil
(la vraie préparation en ligne locale a déjà été testée). Les navigation et
styles committés sont exercés sur 320, 390 et 430 px : équipe, forge, campagne,
marché; vérification de leur en-tête, navigation fixe et réserve basse calculée.

Le navigateur utilise une règle DNS bloquant les hôtes externes, et toutes
les requêtes non locales ou non GET/HEAD sont bloquées. Aucun compte réel,
aucun retrait, dépôt, paiement ni action économique. Le test ne lance aucune
publication; il ne mesure ni les vrais FPS du téléphone, ni les performances du
réseau/CDN. Les temps de chargement diagnostics ne sont pas un seuil de FPS.
Les tests existants des cinématiques, de leurs budgets et de la qualité
graphique restent dans le gate `test`. Préférer un test physique si la fluidité
réelle sur OPPO est l'objectif.

Ne pas rendre ce job obligatoire pour toutes les PR tant que les déclencheurs
restent filtrés sur les chemins; conserver `test` comme check général.
