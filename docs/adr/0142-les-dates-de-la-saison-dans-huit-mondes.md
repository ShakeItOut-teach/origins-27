# ADR 0142 — Les dates de la saison vérifiées dans huit mondes

Date : 2026-12-19 · État : proposé par l'agent `tests-qualite` (tâche RD-03 de
`docs/plans/2026-12-19-reserve-de-depart-suite.md`). Il ajoute un contrôle ; il n'en retire ni
n'en affaiblit aucun.
Changé par l'ADR 0200 (25/12/2026) : dans le monde 77 (graine 7), et lui seul, le grand pilleur peut sortir des eaux au jour
22 (« 43 B », propriétaire).
Changé en partie par l'ADR 0240 (28/12/2026) : dans un monde sur huit au plus, le grand pilleur peut avoir tout au rang 20 au
jour 25 et sortir des eaux au jour 26, et le récolteur peut y finir le même jour que lui.
Changé en partie par l'ADR 0250 (28/12/2026) : dans un monde sur huit au plus, le présent peut avoir tout au rang 20 au jour 21 ; dans un monde sur huit au plus, quel
qu'il soit, le grand pilleur peut sortir des eaux au jour 22. L'exception du monde 77 disparaît.

## Contexte

L'ADR 0141 a mis dans `packages/bots/src/human.test.ts` les dates choisies par le propriétaire :
« Garde le jour 23 », puis « Je veux que le jeu finisse en 27 jours et las 23. S'ils finissent plus
tôt ils feront juste une plus grosse armée et tant mieux pour les super actifs pilleurs. » Le
joueur présent a tout au rang 20 aux jours 22 à 24, le grand pilleur aux jours 21 à 23. Ces
fourchettes ne sont vérifiées que dans un seul monde (graine 7, monde 27, place 4). L'essai des
cinq saisons a montré qu'un monde seul peut tromper : la cible « sortie au plus tard le jour 27 »
passait dans le monde 27 et échouait dans 3 mondes sur 5.

Une saison entière prend de 10 à 25 secondes sur ce poste quand il est libre, environ une minute
quand il est chargé. Trois rythmes dans huit mondes font 24 saisons : les ajouter à `pnpm test`
allongerait la CI (l'étape des tests prend déjà 5 min 36 s).

## Décision

1. **Un test lent à part**, hors de `pnpm check` : `packages/bots/mondes/`. `saison.ts` porte les
   fourchettes de `human.test.ts` (présent, grand pilleur, joueur qui vient quatre fois par jour :
   jour où tout est au rang 20, sortie des eaux, place sur la terre ferme) ; un fichier par monde
   (`graine-1.test.ts` à `graine-8.test.ts`), pour que les mondes tournent en parallèle. Les
   graines 1 à 5 sont les mondes de l'essai des cinq saisons (mondes 11, 22, 33, 44, 55) ; les
   graines 6 à 8 (mondes 66, 77, 88) sont les suivantes, prises sans choisir.
2. **Une configuration à part**, `vitest.mondes.config.ts`, lancée par `pnpm test:mondes`
   (commande ajoutée au `package.json` de la racine). Le dossier est hors de `packages/*/src` : il
   n'entre ni dans `pnpm test` ni dans le calcul de la couverture, qui reste celle d'aujourd'hui.
   `tsconfig.json` (à la racine) l'inclut, pour que les types et le lint le vérifient comme le reste.
3. **Un travail de plus dans la CI** (`.github/workflows/ci.yml`, travail `mondes`, « Robots sur
   plusieurs mondes », actions à version exacte, règle C-18), à chaque PR et à chaque push sur
   `main`, en même temps que les vérifications. Ses 24 saisons prennent de 50 à 81 secondes sur ce
   poste, selon sa charge. Le temps sur GitHub n'est pas encore mesuré : la CI ne tourne que sur
   une PR ou un push sur `main`. Il est à relever au premier passage, et à comparer aux
   vérifications (7 min 26 s au dernier passage), qu'il ne doit pas dépasser. Les deux mises en
   ligne l'attendent (`needs`) : une date qui sort de sa fourchette dans un monde bloque la sortie.

Pourquoi pas des saisons plus courtes : les fourchettes portent sur les jours 21 à 27 ; couper
la saison au jour 24 ne gagne que trois jours sur vingt-sept. Pourquoi pas la nuit seulement :
un changement qui décale les dates serait fusionné et mis en ligne avant d'être vu.

Les crochets locaux ne lancent pas ce test, comme la construction, le poids et la base de
données (ADR 0133) : `pnpm test:mondes` le lance à la main.

## Mesures (au commit de départ, avec les chiffres de l'ADR 0141)

Jour où tout est au rang 20 / jour de sortie des eaux / place sur la terre ferme.

| Graine | Monde | Place | Présent | Grand pilleur | Quatre fois par jour |
| ------ | ----- | ----- | ------- | ------------- | -------------------- |
| 1      | 11    | 3     | 23/25/1 | 22/23/1       | 26/27                |
| 2      | 22    | 7     | 23/24/1 | 22/23/1       | 25/26                |
| 3      | 33    | 12    | 23/24/1 | 22/24/1       | 26/27                |
| 4      | 44    | 20    | 23/24/1 | 22/24/1       | 26/27                |
| 5      | 55    | 31    | 23/24/1 | 22/24/1       | 25/26                |
| 6      | 66    | 3     | 24/25/1 | 22/23/1       | 25/26                |
| 7      | 77    | 10    | 23/24/1 | 23/24/1       | 26/27                |
| 8      | 88    | 17    | 23/24/1 | 22/24/1       | 26/27                |

Les huit mondes tiennent toutes les fourchettes, sans en élargir aucune. Trois touchent un bord :
le présent au jour 24 (monde 66), le grand pilleur au jour 23 (monde 77), et le joueur qui vient
quatre fois par jour sort au jour 27, le dernier, dans 5 mondes sur 8.

**Morts de faim** (mesurées, pas vérifiées : la notification de la crise, RD-02, s'en occupe).
Cellules mortes de faim, par jour :

| Graine | Présent                        | Grand pilleur        | Quatre fois par jour |
| ------ | ------------------------------ | -------------------- | -------------------- |
| 1      | J17 : 148                      | J17 : 425, J19 : 215 | aucune               |
| 2      | J14 : 228                      | J15 : 228            | J14 : 91             |
| 3      | J19 : 143, J20 : 74, J26 : 209 | J19 : 843            | aucune               |
| 4      | J19 : 149                      | aucune               | aucune               |
| 5      | J19 : 145                      | aucune               | aucune               |
| 6      | aucune                         | aucune               | aucune               |
| 7      | aucune                         | aucune               | aucune               |
| 8      | J12 : 130, J19 : 145           | aucune               | J12 : 77             |

Le présent meurt de faim dans 6 mondes sur 8, dont 5 au jour 19 (la crise) ; le monde 27 de
`human.test.ts`, qui demande zéro mort de faim, est l'un des rares à n'en avoir aucune.

## Contre-épreuve

Avec le prix des rangs 6 à 12 d'avant l'ADR 0141 (170 % au lieu de 165 %), 20 des 24 tests
échouent (par exemple : « expected 25 to be less than or equal to 24 » pour le présent du
monde 11).

## Conséquences

- Une date qui glisse dans un seul monde se voit avant la fusion, avec sa graine pour la rejouer.
- Changer une fourchette demande, comme pour `human.test.ts`, une décision du propriétaire et un
  ADR.
- Coût : un travail GitHub de plus par passage, en parallèle des vérifications : l'installation,
  puis les saisons (de 50 à 81 secondes sur ce poste ; sur GitHub, à relever au premier passage).
