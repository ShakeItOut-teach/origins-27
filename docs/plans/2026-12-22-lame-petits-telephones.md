# Plan — la lame sur les petits téléphones

Date : 2026-12-22 · Livre de règles : `docs/regles/` · Décisions : ADR 0152 (décisions 15 et 17)

Les pastilles de la lame (niveaux, minuteurs, files, pastilles réunies d'un chantier) gardent leur
taille en pixels ; la case de la lame suit l'écran. Leurs places et les listes qui les séparent
(`crowding`, `edgeSpot`, `CORE_CROWDING`, `packages/client/src/game/slideLayout.ts`) sont prouvées
sans chevauchement pour une case de 40 à 82 px (`packages/client/src/ui/SlideSheet.test.ts`).
Mesurée le 22/12/2026 au palier 9, la case fait 31 px au téléphone de 375 × 667 : là, des
pastilles voisines se touchent, avec ou sans ces listes (revue du 22/12/2026, point T4-30).

Le propriétaire a choisi, le 22/12/2026, de mettre en ligne tel quel et de corriger juste après :
à « A. Corriger avant la mise en ligne : les pastilles suivent la taille de la case (un petit lot
et une vérification de plus, quelques heures). B. Mettre en ligne tel quel, et corriger juste
après (inscrit comme ta décision). », il a répondu « B » (ADR 0152, décision 17). LP-01 se fait donc
**après la mise en ligne**, sans rang fixé ; pour l'ordre des chantiers, il a écrit, mot pour
mot : « Le premier chantier sera le centrosome qu'on avait travaillé ».

L'étendue de ce choix lui a ensuite été demandée (revue du 22/12/2026, point T4-30), mot pour
mot : « L'étendue de votre « B ». Votre décision est écrite pour le seul écran de 375 × 667. Or le
problème vaut pour tout téléphone assez petit pour que les cases de la lame passent sous 40
pixels, par exemple un écran de 360 × 640. Je conseille d'étendre le « B » à tous ces petits
écrans, sans rien changer d'autre : mise en ligne telle quelle, correction après le Centrosome. »
La question se terminait par : « Je corrige la croix, et j'étends votre « B » à tous les petits
écrans ? » Sa réponse, mot pour mot : « Pour le B on applique aux petits téléphones en règle
générale oui ». Tant que LP-01 n'est pas fait, F-10 est
écarté sur tout écran où la case de la lame descend sous 40 px, à tout palier (ADR 0152,
décision 17).

**Depuis l'ADR 0182 (24/12/2026)**, les cases, `crowding`, `edgeSpot` et `CORE_CROWDING` n'existent
plus : chaque pastille se pose selon la place réelle, mesurée en pixels (`game/slideMarks.ts`). LP-01
n'est pas fermé. À la disposition d'origine, un chantier et trois files : à 31 px (375 × 667), un cas
sur 182 se touche encore, et parfois un nom visé ; à 20 px (320 × 568), les pastilles se touchent
toujours. Ce qui reste demande une lame plus grande. Des deux chemins écrits plus bas, le premier est
fait ; les essais à compléter sont dans `game/slideMarks.test.ts`, plus dans `ui/SlideSheet.test.ts`.

**Fait avec l'ADR 0179 (24/12/2026)** : l'eau prend toute la page et ne cède plus de place à la file.
Au palier 9, l'organite passe de 30 à 51 px à 320 × 568 (47 px quand l'en-tête a deux lignes de
ressources) et de 46 à 60 px à 375 × 667 ; il mesure 57 px à 360 × 640. Il ne reste sur l'eau que le
minuteur du chantier. `game/slideMarks.test.ts` vérifie qu'il ne couvre rien, pour tout chantier, à la
disposition d'origine, sur l'eau de six écrans dès 320 × 568.

## LP-01 — Les pastilles de la lame ne se touchent plus sous 40 px de case (après la mise en ligne)

- **Rôle :** `interface-senior`
- **Quoi :** sur tout écran où la case de la lame descend sous 40 px, à tout palier (le cas
  mesuré : 31 px au téléphone de 375 × 667, au palier 9), aucune pastille de la lame ne touche
  un anneau, un niveau, une file, un minuteur voisin ni le bord de la lame (T1-322, F-10). Deux
  chemins, à choisir après mesure : la lame mesure sa case et la passe à `crowding` et à
  `CORE_CROWDING`, qui séparent alors selon la taille ; ou les pastilles suivent la case (leur
  taille en unités de la lame, sans descendre sous ce qui se lit). Entre les deux, on garde celui
  qui laisse la lame la plus lisible et la plus belle.
- **Fait quand :** toute case de lame sous 40 px est couverte. On mesure d'abord la plus petite
  case au plus petit écran visé, par exemple 360 × 640, aux paliers 9 à 12 ;
  `ui/SlideSheet.test.ts` fait ensuite ses calculs à 31 px et à cette plus petite case, sans
  exception. Les captures à 375 × 667 et au plus petit écran visé (360 × 640 par exemple), aux
  paliers 9 à 12, chantier du Noyau et d'un organite du bas avec file, ne montrent aucune pastille
  qui en touche une autre (F-10).
- **Mesure :** aucune nouvelle ; la Cellule est déjà mesurée par ses gestes (`noteGesture`).
