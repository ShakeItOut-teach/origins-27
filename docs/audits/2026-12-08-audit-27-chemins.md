# Audit du 8 décembre 2026 : 200 saisons avec les 27 chemins

Demande du propriétaire, mot pour mot : « refaisons une boucle de 200 tests et avec les 27
branches validées toutes au moins 2 fois ».

Principe d'équilibrage rappelé par le propriétaire le même jour, transmis par la session
principale, mot pour mot : « Je préfère rappeler que les colonies qui prennent le risque d'aller
dans l'attaque peuvent parfaitement être avantagées. Ou tout perdre aussi plus facilement...
C'est le risque, mais un joueur très présent et avisé peut très bien être bien plus avantagé par
une stratégie offensive qu'un joueur farm et peu présent ».

Base mesurée : `main` 4c9caef (les trois fourches construites et fermées, RJ-04, RJ-07,
RJ-08 ; le rééquilibrage du pillage, ADR 0073, compris). Les fourches ne sont pas ouvertes en
ligne (ADR 0077) : les robots les jouent en aperçu (`paths: true`), comme le prévoit RJ-04.

## En bref

- **Les 27 chemins sont tous validés, de 7 à 8 fois chacun**, bien au-delà des 2 demandés.
  Chaque robot a pris à chaque fourche la branche prévue et l'a gardée jusqu'au jour 27. Aucun
  plantage, aucune ressource négative, aucun « NaN », aucun refus de l'ordre `choosePath`.
- **Les écarts entre branches restent trop grands** pour la cible « moins de 6 points » de RJ-09
  (voir la partie 2 pour son origine). Le plus grand vient de la perception : l'Ocelle donne
  +23,9 % de puissance aux jours 9 à 16, les Magnétosomes +1,9 %. Le Grand prédateur et les Magnétosomes ne rapportent
  presque plus rien en fin de saison.
- **L'attaque ne comporte toujours aucun risque.** 11 171 pillages gagnés pour 20 perdus en 200
  saisons, et aucun perdu par le robot offensif. Le principe du propriétaire n'est tenu qu'à
  moitié : l'offensif présent dépasse nettement le joueur peu présent, mais pas le joueur
  présent qui attaque peu, et il ne risque rien.
- **Le joueur paisible ne finit plus dans les premiers** (constat G2 de l'audit du 7 décembre) :
  71ᵉ sans les fourches, 47ᵉ avec.

## Comment on a mesuré

| Boucle                       | Combien                                     | Outil                                        |
| ---------------------------- | ------------------------------------------- | -------------------------------------------- |
| Saison entière, fourches     | 200 (graines 0 à 199)                       | `simulateHuman` avec `paths: true`           |
| Saison entière, sans fourche | 50, le témoin (graines 0 à 49)              | `simulateHuman` sans aperçu, le jeu en ligne |
| Chemin de chaque robot       | la graine en base 3 : `graine mod 27`       | `robotPath` (`packages/bots/src/paths.ts`)   |
| Rythme de chaque robot       | `graine mod 5` : dix, trois, agressif, etc. | les cinq rythmes de l'audit du 7 décembre    |

Comme 27 et 5 n'ont pas de diviseur commun, chaque chemin est joué par des rythmes mêlés. Chaque
graine change aussi le monde et la place du joueur (`worldSeed = 1000 + 7 × graine`,
`slot = 13 × graine mod 500`). Les relevés bruts et les outils sont hors du dépôt, dans
l'atelier : `research_notes\audit-27-chemins\` (`run.ts`, `analyse.cjs`, `out\*.jsonl`,
`synthese.json`). Une saison prend 9,5 secondes en moyenne.

Mention du 28/12/2026 : le robot `simulateHuman` réglait sa nuit à 15 h de son heure au lieu de 23 h, et dormait sans elle. Les
saisons entières de cette page portent ce défaut : elles ne se comparent pas à celles du robot corrigé (journal d'équilibrage,
« La nuit du robot couvre son sommeil »).

## 1. Les 27 chemins : tous validés

| Contrôle                                        | Résultat                                   |
| ----------------------------------------------- | ------------------------------------------ |
| Chemins joués                                   | 27 sur 27                                  |
| Saisons par chemin, suivies jusqu'au jour 27    | 7 au moins, 8 au plus                      |
| Branche obtenue différente de la branche prévue | 0                                          |
| Jour du choix : souffle, perception, corps      | jour 4 ; jour 9 (une fois le 10) ; jour 17 |
| Saisons sans aucune cellule de branche à la fin | 0 (316,5 cellules de branche en médiane)   |
| Plantages, ressources négatives, « NaN »        | 0                                          |
| Refus de l'ordre `choosePath`                   | 0                                          |

Un seul refus apparaît avec les fourches et jamais dans le témoin : `huntLeviathan:noEnergy`,
46 fois dans 7 saisons. C'est un robot qui tente une chasse sans l'énergie nécessaire, sans
effet sur la partie. Les étapes de la saison ne bougent pas : sortie des eaux au jour 22, zone
éclairée au jour 18, comme dans le témoin.

## 2. Ce que chaque branche rapporte

Écart médian, en %, à la puissance médiane du témoin au même rythme et au même jour (chaque
jour de chaque saison compte une fois, puis on prend la médiane sur la période) :

| Fourche    | Branche         | Jours 4–8 | Jours 9–16 | Jours 17–21 | Jours 22–27 |
| ---------- | --------------- | --------: | ---------: | ----------: | ----------: |
| Souffle    | Photosynthèse   |      +1,3 |       +9,4 |       +11,8 |       +10,4 |
| Souffle    | Chimiosynthèse  |      +7,6 |       +9,7 |        +2,6 |        −1,2 |
| Souffle    | Fermentation    |      +4,3 |      +12,6 |        +5,9 |        +3,8 |
| Perception | Magnétosomes    |      +5,2 |       +1,9 |        +0,6 |        +0,1 |
| Perception | Ocelle          |      +3,3 |      +23,9 |       +17,2 |        +9,5 |
| Perception | Pseudopodes     |      +6,1 |       +7,8 |        +5,7 |        +4,2 |
| Corps      | Coque           |      +3,2 |       +9,9 |        +8,3 |        +4,6 |
| Corps      | Colonie         |      +8,4 |      +15,4 |       +10,8 |        +7,5 |
| Corps      | Grand prédateur |      +4,2 |       +8,0 |        +1,5 |        +0,5 |

Avant le jour de sa fourche, une branche ne change encore rien : l'écart de ces colonnes vient
des autres fourches et des graines. Écart entre la meilleure et la moins bonne branche d'une
même fourche, en points. La cible « moins de 6 points » vient de la spécification des 27
chemins pour les seuls souffles ; le journal d'équilibrage l'a étendue à la perception et au
corps comme cible de RJ-09. Le réglage en cours dans la session Rejouabilité (ADR 0079, pas
encore sur `main`) la limiterait aux branches sans risque.

| Fourche    | Jours 4–8 | Jours 9–16 | Jours 17–21 | Jours 22–27 |
| ---------- | --------: | ---------: | ----------: | ----------: |
| Souffle    |       6,3 |        3,2 |         9,2 |        11,6 |
| Perception |       2,8 |       22,0 |        16,6 |         9,4 |
| Corps      |       5,2 |        7,4 |         9,3 |         7,0 |

Ce qu'on en tire :

- **La perception est la fourche la plus déséquilibrée.** L'Ocelle domine dès qu'il est
  choisi ; les Magnétosomes n'apportent presque rien en puissance. Leur effet est ailleurs (des
  trajets 20 % plus courts), et la puissance ne le compte pas. Il faudra le mesurer autrement :
  par les pillages ou les chasses de plus dans une journée.
- **Au souffle**, la Photosynthèse prend l'avantage après le jour 17 et la Chimiosynthèse
  finit sous le témoin. C'est l'écart de fin de saison déjà relevé dans RJ-01, pas encore
  réglé.
- **Au corps**, la Colonie est en tête et le Grand prédateur tombe presque à zéro en fin de
  saison. Ce réglage est en cours dans la session Rejouabilité (branche
  `rj-09-reglage-branches`), avec l'accord du propriétaire : baisser la Colonie, rendre le
  Grand prédateur plus payant et plus risqué pour un joueur présent.
- Le classement par chemin complet (27 combinaisons) repose sur 7 ou 8 saisons de rythmes mêlés :
  il est trop bruité pour classer les chemins un par un. Il est dans `synthese.json`
  (`parChemin`), sans conclusion ici.

## 3. L'attaque : avantage, mais aucun risque

Rang final sur 500, par rythme (avec les fourches / témoin sans fourche). Les pillages sont
ceux des 200 saisons avec les fourches : médiane par saison pour les gagnés, total pour les
perdus (le témoin n'en perd aucun).

| Rythme     | Rang médian | 10 % des meilleurs | 10 % des moins bons | Pillages gagnés par saison | Pillages perdus |
| ---------- | ----------: | -----------------: | ------------------: | -------------------------: | --------------: |
| `agressif` |   17,5 / 15 |            11 / 12 |             34 / 32 |                        156 |               0 |
| `dix`      |     21 / 22 |            14 / 15 |             41 / 48 |                         52 |               0 |
| `trois`    |   36 / 51,5 |            21 / 34 |             67 / 62 |                         26 |              18 |
| `absent`   |   43,5 / 54 |            24 / 27 |            95 / 160 |                         46 |               2 |
| `deux`     |     47 / 71 |            32 / 58 |            90 / 253 |                          0 |               0 |

Les 20 pillages perdus de toute la boucle sont dans 15 saisons : 14 au rythme `trois`, qui
attaque une fois par jour (18 pertes), et une au rythme `absent` (2 pertes). Aucune saison ne
voit la puissance s'effondrer (chute de plus de moitié d'un jour à l'autre, ou fin sous la
moitié de son sommet).

Ce que cela dit du principe du propriétaire :

- **L'avantage existe** contre le joueur peu présent : l'offensif présent finit 17,5ᵉ, le
  paisible 47ᵉ (rangs médians), avec 57 % de puissance en plus.
- **Il est presque nul contre le joueur présent qui attaque peu** : 17,5ᵉ contre 21ᵉ. Trois
  fois plus de pillages ne valent que 3,5 places. C'est la présence qui paie, pas l'attaque.
- **Le risque n'existe pas** : l'offensif ne perd aucun pillage en 40 saisons et ne s'effondre
  jamais. Le constat G1 de l'audit du 7 décembre tient toujours, malgré le rééquilibrage.
  Tant que les robots ne perdent pas, on ne peut pas mesurer si l'attaque « fait tout perdre
  plus facilement ».
- **Les fourches aident surtout les joueurs peu présents** : `deux` passe du 71ᵉ au 47ᵉ rang,
  `trois` du 51,5ᵉ au 36ᵉ. L'offensif, lui, ne gagne rien (17,5ᵉ contre 15ᵉ, dans le bruit des
  10 saisons du témoin).

## Suites proposées

1. **Donner du risque à l'attaque** (constat G1, toujours ouvert) : des cibles qui se défendent
   vraiment, et un pillage raté qui coûte cher. C'est la condition pour mesurer le principe du
   propriétaire. Rôle : `equilibrage`.
2. **Ramener l'Ocelle et les Magnétosomes** sous la cible des 6 points de RJ-09 à la perception, et
   régler l'écart du souffle après le jour 17. Ces deux réglages vont dans le plan de RJ-09.
3. **Refaire cette boucle** après le réglage des branches (`rj-09-reglage-branches`), avec les
   mêmes graines, pour comparer chiffre à chiffre.
