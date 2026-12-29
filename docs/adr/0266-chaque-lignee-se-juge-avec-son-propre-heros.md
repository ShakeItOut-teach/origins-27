# ADR 0266 — Chaque lignée se juge avec son propre héros

Date : 2026-12-29 · État : proposée. Corriger l'outil et ne pas faire le réglage 71/53 sont deux **choix de Claude, à confirmer** par le propriétaire ; le jeu ne change pas. Branche `mesure-des-lignees`, partie de `main` (`b50ca4ad`).

Corrige l'outil du contrôle des lignées (ADR 0111, 0145 et 0236) et l'exemple que l'ADR 0236 donnait pour le voir échouer. Précise l'ADR 0170 : la limite du héros dépend de la lignée, et des robots l'atteignent.

## Contexte

« À armée égale, aucune lignée ne gagne toutes ses rencontres » : pour quatre joueurs, on prend la même armée dans les neuf lignées et on les fait toutes se rencontrer. Au milieu de huit mondes, la meilleure doit rester sous 8
rencontres gagnées sur 8.

Au tournoi, le héros d'un joueur vaut au plus la moitié de son unité APEX, et la force de cette unité dépend de la lignée. En pour cent de la puissance de la cellule, la limite va de 97 pour le tyrannosaure à 59 pour
l'ankylosaure. L'outil (`asLineage`, `packages/bots/src/equilibre.ts`) ne refaisait que l'unité APEX : il **donnait à chaque lignée le héros de la lignée du robot**. Le grand pilleur finit tyrannosaure dans
toutes ces parties. Son ankylosaure d'essai portait donc un héros que le jeu lui refuse.

**Depuis quand.** L'outil était juste le 15/12/2026 (`1224c31fb`) : la force du héros ne dépendait pas de la lignée. La limite est arrivée le 23/12/2026 (`cdd45843e`, ADR 0170) sans que l'outil suive. L'ADR 0170 la croyait sans
effet, à 75 % ; elle est descendue à 40 (ADR 0173), puis montée à 50 (ADR 0197). Le passage de l'ankylosaure de 50/60 à 62/56 (ADR 0145) a été mesuré avant : il reste juste.

## Décision

1. **`tournamentEntry` accepte une lignée**, facultative. Sans elle, c'est celle des gènes du joueur, comme avant. `asLineage` passe par là : l'unité APEX et la limite du héros viennent de la lignée essayée.
2. **Le jeu, la limite du contrôle et les neuf lignées ne bougent pas.** L'ankylosaure reste à 62/56.

## Le réglage accepté, et pourquoi il n'est pas fait

Sur la foi de l'ancien outil, Claude a proposé un ankylosaure à 71/53. Question posée au propriétaire le 29/12/2026 :

> « Es-tu d'accord pour que l'Ankylosaure passe à 53 de défense et 71 d'attaque au tournoi final, puis que je mette ce réglage en ligne avec les essences au combat ? »

Sa réponse : « Oui ». **Ce réglage n'est pas fait** : la question reposait sur une mesure fausse. L'ankylosaure n'est pas trop fort, il est le plus faible chez le grand pilleur. Ne pas le faire est un choix de Claude, à confirmer. Le propriétaire a été prévenu que la
mesure était fausse et que le jeu resterait à 62/56 ; il n'a rien ajouté, et ce silence n'est pas un accord.

## Mesure

Quarante mondes (les huit du contrôle, puis les graines 101 à 132), quatre joueurs, 27 jours joués en entier.

| Joueur        | milieu des huit mondes, ancien outil | outil corrigé | une lignée gagne tout, ancien outil | outil corrigé |
| ------------- | ------------------------------------ | ------------- | ----------------------------------- | ------------- |
| grand pilleur | 7,75                                 | 7,25          | 6 sur 40                            | 2 sur 40      |
| dix visites   | 6,5                                  | 6,75          | 2 sur 40                            | 1 sur 40      |
| récolteur     | 6,75                                 | 6,25          | 6 sur 40                            | 0 sur 40      |
| paisible      | 6,25                                 | 6,25          | 1 sur 40                            | 1 sur 40      |

Avec les essences gagnées au combat, qui vivent encore sur leur branche, l'ancien outil donnait 8 au grand pilleur, donc un contrôle rouge. L'outil corrigé donne 7, 7, 6,25 et 6,25.

Rencontres gagnées sur 8, en moyenne sur les quarante mondes, sans les essences :

| Lignée                     | grand pilleur | dix visites | récolteur | paisible |
| -------------------------- | ------------- | ----------- | --------- | -------- |
| tyrannosaure               | 5,9           | 1,8         | 0,6       | 0,1      |
| dromaeosaure               | 7,0           | 4,8         | 2,7       | 1,6      |
| oiseau primitif            | 6,6           | 5,5         | 3,1       | 2,3      |
| tricératops                | 5,4           | 6,7         | 4,5       | 3,9      |
| ptérosaure                 | 4,2           | 6,1         | 5,0       | 4,7      |
| parasaurolophus            | 3,0           | 4,9         | 5,8       | 5,6      |
| brachiosaure et stégosaure | 1,6           | 2,5         | 5,7       | 6,0      |
| ankylosaure                | 0,6           | 1,0         | 3,0       | 5,8      |

**Le jeu ne bouge pas.** Les entrées au tournoi de 320 parties figées, 160 sans et 160 avec les essences, sont identiques à l'octet près avant et après le correctif.

**Le monde 27.** Le contrôle était rouge dans ce seul monde le 29/12/2026, et c'est ce qui a fait demander au propriétaire de le juger au milieu de huit mondes (ADR 0236). Rejoué sur la version de ce moment-là : le récolteur y
donnait 8 avec l'ancien outil, 7 avec l'outil corrigé. Ce rouge venait donc de l'outil aussi. Le contrôle reste au milieu de huit mondes, comme le propriétaire l'a choisi : dans un monde seul, une lignée gagne encore tout de
temps en temps.

## Le contrôle peut encore échouer

Joué par `pnpm test:mondes`, puis remis : **la défense comptée autant que l'attaque** (`defenseWeightPercent` à 100 au lieu de 300, et chaque lignée à 118 en gardant sa défense), un réglage que le schéma accepte. L'ankylosaure
gagne alors tout au milieu des huit mondes chez les quatre joueurs, et le contrôle rougit dès le grand pilleur, le premier jugé ; les trois autres joueurs sont
mesurés à part. La part du héros du grand pilleur rougit avec lui (4,6 % pour 5).

L'exemple de l'ADR 0236 (brachiosaure à 20/70) ne le fait plus rougir : 7,25 au plus. Aucune lignée déplacée seule, de 0 à 76 de défense par pas de 2 et toujours à 230 de valeur, n'y arrive.

## Ce qui reste ouvert

- **À armée égale, les lignées qui défendent gagnent peu chez le grand pilleur, et celles qui attaquent chez le paisible** (tableau plus haut). Chez le grand pilleur, cela vient de la limite du héros : elle additionne
  l'attaque et la défense de l'unité APEX, alors que la défense compte triple entre lignées. Une lignée qui attaque a donc droit à un plus gros héros. Avec la même limite pour toutes, c'est l'inverse : sur quarante mondes,
  l'ankylosaure passe de 0,6 à près de 7 rencontres gagnées sur 8, et le tyrannosaure de 5,9 à moins de 1.

  Ce que donnerait une autre limite : rencontres gagnées sur 8, de la lignée la plus faible à la plus forte, sur les mêmes quarante mondes, sans les essences (avec elles, 0,2 d'écart au plus) ; et part de l'unité du héros dans
  l'armée, au milieu des huit mondes, que le contrôle veut à 5 % ou plus.

  | Limite        | grand pilleur | dix visites | récolteur | paisible  | part du héros, grand pilleur | part du héros, dix visites |
  | ------------- | ------------- | ----------- | --------- | --------- | ---------------------------- | -------------------------- |
  | 90 %          | 0,2 à 6,7     | 0,1 à 6,7   | 0,3 à 6,0 | 0,1 à 6,0 | 6,53 %                       | 6,56 %                     |
  | 50 % (le jeu) | 0,6 à 7,0     | 1,0 à 6,7   | 0,6 à 5,8 | 0,1 à 6,0 | 6,53 %                       | 5,50 %                     |
  | 46 %          | 0,6 à 7,4     | 0,7 à 6,7   | 1,2 à 6,2 | 0,1 à 6,0 | 6,38 %                       | 5,08 %                     |
  | 45 %          | 0,5 à 7,5     | 0,7 à 6,8   | 1,4 à 6,2 | 0,1 à 6,0 | 6,26 %                       | 4,97 %                     |
  | 25 %          | 3,0 à 4,6     | 3,0 à 4,6   | 2,1 à 5,0 | 0,7 à 5,8 | 3,58 %                       | 2,83 %                     |
  | 20 %          | 1,9 à 4,8     | 1,9 à 4,8   | 3,2 à 4,5 | 1,9 à 5,4 | 2,88 %                       | 2,27 %                     |
  | 10 %          | 0,4 à 6,2     | 0,2 à 6,2   | 0,8 à 5,4 | 0,3 à 5,5 | 1,46 %                       | 1,15 %                     |

  Parmi les trente-quatre limites essayées, de 0 à 99 %, l'écart le plus petit est à 25 % pour le grand pilleur et dix visites, et à 20 % pour le récolteur et le paisible. À 45 % et moins, le contrôle de la part du héros rougirait.
  À 82 % et plus, avec les essences, c'est celui des lignées. C'est une règle du jeu : au propriétaire de dire si elle doit changer.

- **Face aux autres joueurs, la lignée ne pèse presque rien.** Contre les 15 autres robots actifs des huit mondes, le grand pilleur gagne 76 ou 77 rencontres sur 100 dans toutes les lignées sans les essences, 75 ou 76 avec ;
  le joueur à dix visites, 23 ou 24 sans, 23 à 25 avec. Le propriétaire n'a pas voulu de contre entre lignées : « 30A : pas de contre » (ADR 0111).

## Vérifier

- `packages/bots/src/equilibre.test.ts` : à armée égale, le héros de chaque lignée reste sous la moitié de son propre APEX. Avec l'ancien outil, l'ankylosaure échoue (héros 3 900 pour 3 540 permis).
- `packages/core/src/tournament-entry.test.ts` et `tournament-hero.test.ts` : sans lignée demandée, l'entrée est celle d'avant ; une autre lignée ne change que l'unité APEX, le héros et le bonus qu'il donne à l'armée. Ce bonus
  change rarement : dans aucune des 320 parties figées.
- `docs/regles/dette.json` : un commentaire de moins dans `packages/bots/src/equilibre.ts`.
- Pour rejouer : `C:/Users/thier/Desktop/origins-27/reports/mesure-des-lignees/LISEZ-MOI.txt`, hors du dépôt.

**Pas mesuré :** un joueur qui choisirait vraiment d'autres gènes, donc une autre saison (seule son entrée au tournoi est refaite) ; de vrais joueurs.
