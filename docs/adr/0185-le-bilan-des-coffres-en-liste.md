# ADR 0185 — Le bilan des coffres est une liste

Date : 2026-12-24 · État : acceptée pour ce que le propriétaire a écrit ou choisi (ses mots et le dessin
« B. Liste ») ; ce qui est marqué « Choix de Claude » attend son avis. Branche `bilan-en-liste`, partie de
`prochaine-version`.
Remplace en partie : l'ADR 0166 (décision 7 : une fois posé, un coffre seul se ferme au toucher suivant ; sa
décision 12, les héros à découvrir masqués dans le bilan, est gardée), l'ADR 0177 (décision 4 : « Voir mes
héros » n'existe plus) et la livraison de QV-09 (le récapitulatif « n coffres ouverts »).

## Contexte

Le 24/12/2026, sur une capture de son téléphone, le propriétaire a écrit, mot pour mot :

> « Retire "fait à savoir" il n'apporte rien.
> A la limite une page résumant les gains du coffres »

La première phrase est traitée par l'ADR 0176. Pour la seconde, on lui a montré l'écran d'alors et deux
dessins, « A. Médaillons » et « B. Liste » (`capture/sans-a-savoir/bilan/planche-du-bilan.jpg` de l'atelier,
hors du dépôt). L'écran d'alors additionnait les essences de tous les héros sans dire à qui elles allaient,
et montrait un bilan même pour un seul coffre, un toucher de trop. La planche recommandait A. Sa réponse, mot
pour mot :

> « Le bilan sous forme de liste est bien »

## Décision

Dessiné sur la planche :

1. **Plusieurs coffres de héros : une ligne par héros touché.** Son médaillon, son nom, une barre à la couleur
   de sa rareté, et ses propres essences (« +6 »), additionnées sur tous les coffres ouverts ensemble.
2. **Un héros débloqué dans ce lot est en tête**, net, avec « Débloqué » à la place de la barre. Les héros à
   découvrir restent noirs, très flous, sous cadenas, au contour pointillé (ADR 0139 et 0166). Ils se
   suivent du plus proche au plus loin d'être réunis.
3. **Puis l'ambre et les accélérateurs, puis un seul bouton, « Continuer »**, qui ferme. « Voir mes héros »
   disparaît.
4. **Un seul coffre de héros est son propre bilan.** Son bouton dit « Continuer » et ferme : aucun écran de
   plus.
5. **Plusieurs coffres de ressources ouverts d'un geste** (« Ouvrir les n coffres », QV-09) finissent sur le
   même bilan, leurs gains additionnés, à la place du champignon ouvert. Un coffre de ressources seul ne
   change pas.

## Choix de Claude, à confirmer

- **La croix reste**, en haut à droite, alors que le dessin ne la montre pas : G-17 veut toujours une croix.
  Échap ferme aussi. « Continuer », la croix et Échap font la même chose.
- **Un toucher ferme un coffre de héros seul une fois sa scène posée**, où que l'on touche. C'est la suite de
  G-17, où toucher fait avancer : il n'y a plus rien après. Un toucher pendant la fête la pose sans fermer.
- **Toucher à côté du bilan ne ferme pas**, celui des héros comme celui des ressources : qui touche vite le
  fermerait sans le lire. Les deux couvrent tout l'écran, d'une même feuille (`StageHead.css`).
- **Dans un bilan, la légende du « ? » pousse la suite** au lieu de la couvrir : on lit les gains et ce qu'ils
  veulent dire ensemble. Pendant l'ouverture d'un coffre, elle reste posée par-dessus la scène, qui ne bouge
  pas.
- **Rien ne se ferme avant d'avoir pu être lu.** Pendant 1,1 s (`--dur-read`), le toucher sur un coffre seul
  déjà posé et le « Continuer » du bilan des héros ne font rien : un double toucher fermait ce qu'il venait de
  montrer. Le délai part de l'arrivée du bilan, même quand les coffres s'ouvrent à la suite. La croix, Échap et
  le « Continuer » d'un coffre seul restent immédiats.
- **Garder Entrée enfoncée n'actionne un bouton d'un dialogue qu'une fois**, dans tous les dialogues du jeu :
  la touche traversait toute l'ouverture d'un coffre. Les champs et les listes gardent leur répétition.
- **La rareté est écrite à côté du nom** (« Limule Commun »), un mot de plus que sur le dessin choisi : sans
  lui, elle ne se lisait qu'à la couleur de l'anneau et de la barre (G-57). C'est la forme de l'ouverture.
- **Un héros débloqué qui a aussi reçu des essences** montre les deux, « Débloqué » et « +5 ».
- **Un héros déjà au joueur** est net, sans mot. Sa barre dit le chemin vers sa prochaine étoile, comme à
  l'ouverture. À cinq étoiles, « Toutes ses étoiles » la remplace, et sa ligne va en bas. Avant que les héros
  grandissent (palier 4), il n'a ni barre ni mot (F-03).
- **« 3 coffres ouverts » n'est plus écrit** pour les coffres de ressources, comme sur le dessin. Le lecteur
  d'écran le dit toujours, avant les gains.
- **À la fermeture**, la page va à ce qui attend encore et lui rend le focus, comme pour la croix (ADR 0177).

## Comment

- `summaryOf` (`game/heroReveal.ts`) fait les lignes à partir des coffres montrés : rien n'est recalculé, les
  essences réunies et le but viennent du moteur (F-01).
- `ui/ChestSummary.tsx` est le bilan commun : ce qui défile, les gains, « Continuer ». `ui/CapsuleSummary.tsx`
  y pose la liste des héros, `ui/ChestHaul.tsx` celui des ressources. Leur tête (titre, « ? », croix, légende)
  est celle de l'ouverture, `ui/StageHead.tsx`.
- **La liste défile, « Continuer » reste.** Le bouton et les totaux sont collés au bas de ce qui défile : le
  focus y est, donc les flèches du clavier font défiler la liste sans arrêt de plus. Un ordre ouvre dix coffres
  au plus (`HEROES.openAtOnce`) : dix lignes au plus.
- Les lignes partagent les colonnes de la liste (`subgrid`) : barres et nombres s'alignent. La première
  valeur de `grid-template-columns` d'une ligne, juste avant, est le repli d'un navigateur sans `subgrid` : à
  garder.
- Le médaillon mesure 48 px, sa gravure 40 px (G-05).
- **Le garanti du 25ᵉ coffre reste muet** (ADR 0175) : le bilan ne dit ni quel coffre a donné un héros, ni
  qu'un coffre était garanti. Un essai compare le bilan avec et sans garanti : ils sont identiques.
- Rien ne change au moteur, au serveur, ni aux ordres. Tout se charge à la demande, avec la page des coffres
  ou avec le champignon.

## Mesure (C-17)

Un geste neuf, `heroSummary` : combien de bilans de plusieurs coffres de héros ont été vus, par jour et par
palier. Ni le nombre de lots commencés, ni la part menée au bout ne sont mesurés. `chestAll` compte déjà les
coffres de ressources ouverts d'un geste ; le « ? » des deux bilans compte `legendCapsule`, comme celui de l'ouverture.

## Conséquences

- Poids du premier chargement : 367,6 Ko avant, 367,8 Ko après (plafond 375) ; styles 18,3 Ko, inchangés
  (plafond 20).
- Les textes `hero.seeHeroes`, `hero.summaryHeroes` et `hero.summaryCells` disparaissent.
- Le nombre de héros nouveaux et le total des essences ne sont plus écrits : chaque ligne dit le sien.

Images : `capture/bilan-en-liste/` de l'atelier, hors du dépôt.
