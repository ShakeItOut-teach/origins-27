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

## LP-01 — Les pastilles de la lame ne se touchent plus sous 40 px de case (après la mise en ligne)

- **Rôle :** `interface-senior`
- **Quoi :** au téléphone de 375 × 667, aucune pastille de la lame ne touche un anneau, un niveau,
  une file, un minuteur voisin ni le bord de la lame (T1-322, F-10). Deux chemins, à choisir
  après mesure : la lame mesure sa case et la passe à `crowding` et à `CORE_CROWDING`, qui
  séparent alors selon la taille ; ou les pastilles suivent la case (leur taille en unités de la
  lame, sans descendre sous ce qui se lit). Entre les deux, on garde celui qui laisse la lame la
  plus lisible et la plus belle.
- **Fait quand :** `ui/SlideSheet.test.ts` fait aussi ses calculs à 31 px, sans exception, et les
  captures à 375 × 667, chantier du Noyau et d'un organite du bas avec file, ne montrent aucune
  pastille qui en touche une autre (F-10).
- **Mesure :** aucune nouvelle ; la Cellule est déjà mesurée par ses gestes (`noteGesture`).
