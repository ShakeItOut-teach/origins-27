# ADR 0145 — Les recherches, grand poste de dépense, et le plafond de la part du héros

Date : 2026-12-19 · État : accepté pour les décisions du propriétaire ; les points marqués « à
valider » sont des choix de Claude. Lot « Héros et coffres » de la refonte v3, branche
`refonte-v3-heros`. Il complète l'ADR 0139 (le contenu des coffres) et l'ADR 0141 (« Garde le
jour 23 »). Chiffres et robots : agent `equilibrage` ; moteur : agent `backend-senior` ; dessins des
trois recherches nouvelles : agent `interface-senior`.

Remplacé en partie par l'ADR 0207 (26/12/2026) : `heroSlotBonusIn` rend `{ stat, hundredths }`, plafonds
compris ; `counted` n'existe plus, et la place se lit au dixième.

Remplacé en partie par l'ADR 0173 (23/12/2026) : la force des héros est recalée, l'ambre vient des
coffres et des unités tuées, une recherche coûte 590 briques au niveau 1. Le plafond de 25 % reste.

Remplacé en partie par l'ADR 0170 (23/12/2026) : le compagnon n'existe plus, ni ses bonus ni sa
part au tournoi ; le plafond de 25 % des héros compte aussi le Symbiosome, et leur unité au
tournoi.

Changé en partie par l'ADR 0200 (25/12/2026) : la sortie du grand pilleur du monde 77 (graine 7).

Changé en partie par l'ADR 0219 (27/12/2026) : trois contrôles du grand pilleur (tout au rang 20 aux jours 21 à 24, sortie des
eaux au jour 25 au plus tard, plus de 125 % de la puissance du récolteur) quittent le monde 27 pour la médiane des huit mondes, avec les mêmes
limites. Le monde 27 garde sa sortie au jour 23 au plus tôt, et `saison.ts` juge toujours ses deux dates dans chacun des huit mondes.

Changé en partie par l'ADR 0240 (28/12/2026) : dans un monde sur huit au plus, le grand pilleur peut avoir tout au rang 20 au jour 25, jamais
après ; dans ce monde-là seulement, il peut sortir des eaux au jour 26 et le récolteur peut finir le même jour que lui.

Changé en partie par l'ADR 0247 (28/12/2026) : le grand pilleur peut sortir des eaux au jour 26 dans un monde sur huit au plus, qu'il ait tout au rang 20
au jour 24 ou 25, jamais après.

Changé en partie par l'ADR 0250 (28/12/2026) : les rangs 13 à 20 coûtent 128 % du précédent et durent 129 % ; le présent peut avoir tout au rang 20 au jour 21, et le
grand pilleur sortir des eaux au jour 22, chacun dans un monde sur huit au plus.

Changé en partie par l'ADR 0236 (29/12/2026) : le récolteur au jour 25 au plus tôt, les jours du présent en tête du classement et les lignées du tournoi se jugent en médiane des huit mondes seulement ;
chaque monde joue aussi le joueur paisible, donc cinq saisons.

Précisé par l'ADR 0266 (29/12/2026) : l'ankylosaure reste à 62/56 ; l'outil qui le disait trop fort depuis le 23/12/2026 lui donnait un héros interdit.

Complété par l'ADR 0250 (28/12/2026) : le coffre de ligue donne aussi deux heures de production, celle du milieu de la ligue.

Complété par l'ADR 0259 (29/12/2026) : le coffre du concours donne aussi des heures de production, celle du milieu de l'océan.

## Contexte : les mots du propriétaire

La session qui coordonne la refonte a posé trois questions le 19/12/2026 et a transmis ses
réponses, mot pour mot. Mesure d'avant : après la fusion de `main` (ADR 0141) dans la branche,
le joueur présent finissait tous ses organites au jour 19 et sortait des eaux au jour 20 (graine 7),
le grand pilleur au jour 18.

- « le Légendaire dès le jour 1 pour tout le monde (50 coffres gagnés le premier jour avec le
  Noyau) : on garde, ou on le retarde ? » : « On garde ça fidélise ».
- « la ressource des coffres à 3 h au lieu d'1 h ? » : « Mettons 2h alors ».
- Sur « finir vers le jour 19-20 » :

  > « Les recherches faites par les protéines seulement, mettons les plus cher avec toutes les
  > ressources nécessaires pour le gain de statistiques. Rajoutons aussi des statistiques pour le
  > héros dans ce recherches, ça fera utiliser des ressources (prix exponentiels avec stats qui
  > font bien la différence de type x1.5 par lvl en plus) On garde l'idée que le héros ne dépasse
  > pas les 25% de la puissance de notre armée sans l'APEX. »

- Déjà dit (ADR 0139, ADR 0141) : « Je veux que le jeu finisse en 27 jours et las 23. S'ils
  finissent plus tôt ils feront juste une plus grosse armée et tant mieux pour les super actifs
  pilleurs. »

**Ce que dit le code.** Les évolutions (les « recherches » de l'écran) coûtaient déjà du sucre,
des briques et des protéines, et leur prix montait déjà de ×1,5 par niveau. Mais leurs dix
niveaux coûtaient en tout 186 000 de sucre et 544 000 de briques, quand le joueur présent en
récolte 10,6 et 14,3 millions sur la saison : seules les protéines (25 000 sur 200 000) pesaient.
C'est ce que le propriétaire a vu.

**Lecture de « x1.5 par lvl ».** Claude la lit comme le prix : ×1,5 par niveau, ce qui était
déjà le cas et le reste. Lue comme un gain de statistique ×1,5 par niveau, la phrase donnerait 57
fois l'effet du premier niveau au dixième : aucune statistique du jeu ne le supporte. Les gains
« qui font bien la différence » viennent ici de dix niveaux de plus.

**Sa réponse, le 20/12/2026 :** « c'était le prix des recherches et le bonus qu'elles
donnaient ». Le gain par niveau doit donc grandir lui aussi ; ×1,5 tel quel donnerait 2 200 fois
l'effet du premier niveau au vingtième. Trois courbes lui ont été proposées ; il a choisi, le
même jour : « 1.12% par niveau alors », lu comme : chaque niveau rapporte 12 % de plus que le
précédent (décision 2 bis).

## Décisions

### 1. La ressource des coffres à deux heures (décision du propriétaire)

`BALANCE.chests.productionHours` passe de 1 à **2**. Mesure seule (graines 7 ; 1) : le présent
finit au jour 18 au lieu de 19, et n'est plus à court qu'à 3 et 4 connexions sur 270.

### 2. Vingt niveaux de recherche, chers dans les trois ressources (décision du propriétaire, chiffres de Claude)

- `research.maxLevel` 10 → **20** ; le Plasmide doit toujours avoir le niveau qu'on exprime (il
  monte jusqu'à 20 sous l'eau).
- Prix de chaque évolution au niveau 1 : **300 de sucre, 600 de briques, 2 protéines** (au lieu
  de 120 à 150, 320 à 480 et 15 à 25) ; ×1,5 à chaque niveau (`costGrowthPercent: 150`,
  inchangé). Depuis le 23/12/2026, le niveau 1 coûte 400 de sucre et 580 de briques, et le sucre du
  niveau 20 s'arrête aussi à 839 000 (ADR 0161). Au départ, le niveau 20 coûtait environ 665 000 de sucre, 1,33 million de briques et 4 400
  protéines (depuis le 21/12/2026, aucune ressource d'un niveau ne dépasse 839 000 : les briques
  des niveaux 19 et 20 s'y arrêtent, voir « Les décisions du 21/12/2026 sur l'équilibrage »). Les protéines restent légères : avec 3 protéines au niveau 1, la recherche vidait
  les protéines du présent et il attendait une journée entière, réserve pleine, les 1 200 de la
  sortie des eaux.
- Durée : **30 minutes** au niveau 1, ×1,3 par niveau (`timeGrowthPercent` 180 → 130 ; avec 180,
  le niveau 20 aurait duré des mois). Le niveau 20 dure environ 73 heures, 15 heures avec le
  Réticulum au rang 20 : les accélérateurs des coffres y trouvent un emploi.
- Les quatre réductions passent à **−3 % par niveau** (Division de guerre, Nage rapide,
  Réparation rapide : −5 % et −4 % ; Sobriété l'était déjà) : à 20 niveaux, −5 % retirerait tout
  (le schéma l'interdit) ; −60 % au niveau 20. Les autres gains par niveau ne changent pas : leur
  effet au niveau 20 double.

### 2 bis. Le gain de chaque niveau grandit de 12 % (décision du propriétaire du 20/12/2026, règle nouvelle)

« 1.12% par niveau alors ». Le gain du niveau k vaut 1,12^(k−1) fois celui du niveau 1. La courbe
est calée sur le niveau 12 (voir plus bas, les quatre calages mesurés) : là, le bonus vaut
`12 × percentPerLevel`, comme avec la règle linéaire. Données : `research.bonusGrowthPercent: 112`,
`bonusAnchorLevel: 12`, `reductionFloorPercent: -60` (schémas dans
`packages/data/src/evolution-schema.ts`, sortis de `schema.ts` pour la règle C-03). Moteur :
`curvedBonus` dans `packages/core/src/evolutions.ts`, en entiers exacts, un seul arrondi (agent
`backend-senior`). Une réduction ne descend jamais sous −60 % ; la règle « une évolution ne retire
jamais tout » repose désormais sur ce plancher. Avec `bonusGrowthPercent: 100`, on retrouve
exactement l'ancienne règle (contre-épreuve testée).

| Niveau        | 1   | 5   | 10  | 12  | 15  | 20             |
| ------------- | --- | --- | --- | --- | --- | -------------- |
| Venin (+4)    | 2   | 13  | 35  | 48  | 74  | 143            |
| Sobriété (−3) | −1  | −9  | −26 | −36 | −56 | −60 (plancher) |
| Férocité (+5) | 2   | 16  | 44  | 60  | 93  | 179            |

Les prix ne changent pas (×1,5 par niveau). Le plafond de la part du héros (25 %) reste.

**Le point de calage (choix de Claude, 20/12/2026).** Le propriétaire a choisi le rythme (×1,12),
pas le niveau où la courbe rejoint l'ancienne valeur. Quatre calages mesurés dans neuf mondes
(le monde des tests et les huit de l'ADR 0142) :

| Neuf mondes                 | Calage 15        | 12               | 11          | 10          |
| --------------------------- | ---------------- | ---------------- | ----------- | ----------- |
| Présent : tout au rang 20   | J22-26 (méd. 25) | J22-25 (méd. 22) | J21-23      | J21-23      |
| Grand pilleur               | J22-25           | J22-23           | J21-23      | J21-22      |
| Quatre connexions           | J22-23           | J21-23           | J20-22      | J20-22      |
| Récolteur fini (sur 9)      | 2                | 8                | 7           | 9           |
| Puissance présent / pilleur | 161 / 219 k      | 195 / 243 k      | 202 / 250 k | 212 / 252 k |

Au niveau 15, le présent finit trop tard (jour 25 en médiane) ; aux niveaux 10 et 11, il finit au
jour 21 dans trois ou quatre mondes, et sept tests d'équilibre échouent au niveau 10 (traversées,
réserve pleine, organismes simulés battus, lignées du tournoi…). **Calage retenu : 12**, avec deux
retouches pour ramener le monde 77 du jour 25 au jour 23 sans rien casser d'autre :

- les rangs 13 à 20 des organites durent **×1,24** de plus par rang au lieu de ×1,26
  (`higherRanks.late.timeGrowthPercent`) : le rang 20 du Noyau dure 2,4 journées brutes au lieu de
  2,75 (revenu à ×1,26 le 21/12/2026 : voir le complément plus bas) ;
- la **Carapace** passe de **6 à 5 %** par niveau : avec la courbe, la défense des armées
  pillardes (+111 % au niveau 15 avec 6) faisait gagner une lignée défensive à tous les coups au
  tournoi.

| Neuf mondes, calage 12 retenu | Tout au rang 20 | Sortie des eaux | Puissance | Recherches | À court |
| ----------------------------- | --------------- | --------------- | --------- | ---------- | ------- |
| Présent                       | J22-23          | J23-25          | 191 580   | 14,6       | 49/270  |
| Grand pilleur                 | J22-24          | J23-25          | 244 023   | 15,5       | 31/270  |
| Quatre connexions             | J21-22          | J22-23          | 136 110   | 13,5       | 2/108   |
| Récolteur                     | J25-27, 9 sur 9 | J26-27          | 163 808   | 14,2       | 52/270  |

La part du héros reste à 25 % au plus. Toutes les dates tiennent dans les bornes de l'ADR 0141
et de cet ADR, sans en élargir aucune.

### 3. Trois recherches de plus, pour les héros (décision du propriétaire)

Férocité (branche Combat), Ténacité (Défense ; « Rempart » au départ, déjà le nom d'une branche d'alliance), Courant porteur (Récolte) : chaque niveau
renforce de **5 %** la force du héros à la place offensive, à la place défensive, ou celle d'un
héros de mouvement (`heroAttack`, `heroDefense`, `heroSpeed`). Même prix et même durée que les
autres. Le bonus propre d'un héros ne change pas. Moteur : `heroSlotBonus` et
`heroSlotBonusIn` (`packages/core/src/heroes.ts`). Sauvegarde en **version 32** (les versions
29 à 31 ne sont jamais allées en ligne ; la version 33 ajoute le compteur des coffres de plus
ouverts et le bonus d'attaque gardé au départ) : une partie d'avant reçoit les trois recherches
à 0 (règle B-20). **Le nom « Ténacité » est retenu** pour la recherche du héros défensif.
La question n'a pas été posée seule : le message de la session de coordination du 21/12/2026
l'annonçait parmi les questions à venir (« Vous poser vos questions : […] le nom « Ténacité » ; »),
et le propriétaire a répondu « Oui tenacité me va ». Le chiffre 5 et les noms
Férocité et Courant porteur restent **à valider**.

### 4. Le plafond : le héros ne pèse jamais plus de 25 % de l'armée (décision du propriétaire, règle nouvelle)

Il n'existait pas dans le moteur (le test du tournoi ne mesure que le compagnon). Pour l'attaque
et la défense, la part des héros en place ne dépasse jamais
`(100 + autres parts) × p / (100 − p)`, avec `p = HEROES.maxArmySharePercent = 25` (entier de 1 à
99, validé par le schéma). Dans la force finale de l'armée (100 + toutes les parts), le héros pèse
alors au plus 25 %. L'unité APEX du tournoi n'est pas une part : elle reste en dehors (« sans
l'APEX »). Un malus n'est pas plafonné. Le calcul est dans `modifierPercent`
(`packages/core/src/stats.ts`) : prévision, combat et tournoi lisent le même chiffre. L'écran lit
`heroSlotBonusIn(state, slot)` (`counted` : la part qui compte).

**Depuis l'ADR 0173 (24/12/2026)**, ce chiffre commun est en centièmes de pour cent (`armyHundredths`,
`packages/core/src/stats.ts`), le plafond compris : une étoile ou un niveau payé change toujours la force.
`modifierPercent` reste l'entier que montre l'écran.

### 5. Ce qu'il a fallu régler avec (choix de Claude, acceptés par le propriétaire le 20/12/2026 : « ok »)

- **Les armées des organismes simulés** (`ranking.median.troops`, jours 9 à 27, ×1,3 à ×2,3 ; encore ×1,2 au
  jour 21 depuis l'ADR 0197, peu à peu dès le jour 18) :
  depuis les coffres, le présent était premier du classement 8 à 11 jours sur 19 (le test en
  permet 3). Après : 0 (graine 7).
- **La charge d'une Porteuse** (`rivals.raid.carryPerCell` 50 → 65) : depuis les coffres, le
  récolteur finissait aussi fort que le grand pilleur (rapport de puissance 1,19, puis 1,01 ; le
  test demande 1,25). Après : 1,32. À 55, le rapport retombe sous 1,25 ; à 60 ou 70, une lignée du tournoi gagne toutes ses rencontres avec l'armée du grand pilleur : la fenêtre est étroite. « faut piller et basta » (ADR 0141).
- **Le prix d'une traversée** de la zone 0 en briques (180 → 270) : six heures de production,
  comme les autres zones (elle était tombée à 4,0 heures depuis la fusion).
- **Le robot fait naître ses cellules filles avant d'exprimer une évolution**
  (`packages/bots/src/human.ts`) : sinon les recherches vidaient la réserve du grand pilleur,
  qui ne nourrissait plus son armée avec son butin, et il perdait le tournoi contre le présent.

## La mesure

Cette mesure précède le calage de la courbe (§ 2 bis) : pour le récolteur, la seule fourchette qui
vaut est celle du calage retenu, **jours 25 à 27 dans les neuf mondes** (tableau du § 2 bis).

Robots `simulateHuman`, mêmes graines que les tests (graine 7, monde 27, place 4 ; graine 1,
monde 11, place 3). « Avant » : la branche juste après la fusion de `main` (commit `cb358219`) ;
« après » : ce changement. Puis neuf mondes (les huit de l'ADR 0142 et celui des tests).

| Mesure                                            | Avant (g7 ; g1)   | Après (g7 ; g1)   | Après, neuf mondes        |
| ------------------------------------------------- | ----------------- | ----------------- | ------------------------- |
| Présent (10 connexions) : tout au rang 20         | J19 ; J19         | J22 ; J23         | J22 à J24                 |
| Présent : sortie des eaux                         | J20 ; J21         | J23 ; J24         | J23 à J25                 |
| Grand pilleur (6 pillages/j) : tout au rang 20    | J18 ; J18         | J24 ; J22         | J22 à J24                 |
| Grand pilleur : sortie des eaux                   | J19 ; J19         | J25 ; J23         | J23 à J25                 |
| Quatre connexions par jour : tout au rang 20      | J21 ; J21         | J20 ; J20         | J20 à J21                 |
| Récolteur (aucun pillage) : tout au rang 20       | J21 ; J24         | J25 ; J26         | voir le calage retenu     |
| Présent : connexions à court (sur 270)            | 7 ; 16            | 54 ; 38           | 25 à 54                   |
| Présent : réserve pleine au retour, dès J10       | 41 ; 41 sur 180   | 5 ; 0 sur 180     | 0 à 37                    |
| Présent : jours premier du classement (≥ J9)      | 8 ; 14            | 0 ; 3             | 0 à 10                    |
| Présent : niveaux des recherches en fin           | 10 sur 10         | 14 à 15 sur 20    | 14 à 16                   |
| Grand pilleur : niveaux des recherches            | 10 sur 10         | 15 à 16           | 15 à 16                   |
| Quatre connexions : niveaux des recherches        | 9 à 10            | 12 à 13           | 12 à 15                   |
| Part du héros dans l'attaque, au plus             | 16,9 % ; 19,0 %   | 24,2 % ; 25,0 %   | 25,0 % au plus            |
| Présent : puissance à la fermeture                | 96 532 ; 120 197  | 120 172 ; 177 572 | 120 000 à 179 000         |
| Grand pilleur : puissance à la fermeture          | 119 167 ; 123 115 | 182 185 ; 211 817 | 182 000 à 228 000         |
| Récolteur : puissance à la fermeture              | 100 225 ; 106 947 | 137 632 ; 128 457 | 128 000 à 144 000         |
| Présent : dépensé en recherches (sucre ; briques) | 0,19 M ; 0,54 M   | 3,2 M ; 6,5 M     | 3,1 à 4,3 M ; 6,3 à 8,7 M |

Le joueur présent dépense maintenant en recherches environ le quart de ce qu'il récolte, au lieu
de 2 %. Les accélérateurs se partagent : 222 sur les recherches, 374 sur les chantiers (122 et
439 avant).

## Les tests

- `packages/core/src/hero-strength.test.ts` : la force aux trois places, le plafond avec les
  trois recherches au niveau 20 et un Mégalodon au maximum (contre-épreuve : sans le plafond, deux
  tests échouent), un héros faible non touché, une propriété sur des parties tirées au sort.
- `packages/data/src/hero-research.test.ts`, `packages/server/src/hero-research.test.ts`
  (l'ordre `research` accepte les trois recherches, refuse une inconnue).
- `packages/core/src/births.test.ts` : les empreintes refaites ; avec les chiffres d'avant, le
  code redonne exactement les anciennes.
- `packages/bots/src/human.test.ts` et `packages/bots/mondes/saison.ts`, bornes revues :
  présent 22 à 24 (dans les mondes, depuis le 21/12/2026, jusqu'au jour 25 dans un monde sur huit
  au plus : complément « le monde 88 ») ; grand pilleur 21 à 24 (au lieu de 21 à 23) et
  sortie 23 à 25 (inchangée ; dès le jour 22 dans le monde 77 depuis le 25/12/2026, ADR 0200) ; récolteur au jour 25 au plus tôt et après le grand pilleur (au
  lieu de jamais ; accepté par le propriétaire le 21/12/2026, complément plus bas) ; quatre connexions
  19 à 23 (au lieu de 24 à 26) ; au plus 60 connexions à court sur 270 (au lieu de 3 sur main ;
  45 dans l'ADR 0139 ; accepté par le propriétaire le 21/12/2026, complément plus bas). Les bornes du pilleur, du récolteur et du joueur à
  quatre connexions étaient déjà rouges après la fusion de `main`, avant ce changement.
- `packages/bots/src/tournoi.test.ts` et `deplacements.test.ts` : verts, sans changer de seuil.
- **Les tests d'équilibre au bord de leur seuil se mesurent en médiane** (décision de la session
  qui coordonne la refonte, 20/12/2026) : la réserve pleine du joueur présent, « six pillages par
  jour finissent devant aucun » et « aucune lignée ne gagne toutes ses rencontres ». Sur une
  seule graine, une retouche minime les faisait basculer : la réserve pleine valait 0 à 47
  connexions sur 180 selon le monde, 18 puis 26 dans le monde 27 ; chaque correction de l'une en
  faisait tomber une autre. **Les seuils restent identiques** (10 % des connexions, +25 % de
  puissance, moins de 8 rencontres gagnées sur 8), sauf le rang du pilleur, assoupli à rang égal
  avec l'accord du propriétaire (plus bas) ; pour le reste, seule la mesure change :
  - en CI (`pnpm test:mondes`), `packages/bots/mondes/equilibre.test.ts` prend la médiane des
    huit mondes de l'ADR 0142, sur les saisons que leurs fichiers jouent déjà (voir le complément
    « Chaque saison des mondes jouée une fois », plus bas) ;
  - dans `pnpm check`, la réserve pleine se mesure dans le monde médian des neuf mesurés
    (graine 3, monde 33 : 5 connexions sur 180) au lieu du monde 27 ; les deux autres restent dans
    le monde 27, où elles passent.
  - **Le rang du pilleur : au moins le même** (décision de la session qui coordonne,
    20/12/2026) : dans six mondes sur huit, le grand pilleur et le récolteur finissent tous deux
    premiers. Le rang sature et ne départage plus rien. Les tests demandent donc un rang au moins
    égal (`rank <= farmer.rank`) au lieu d'un rang strictement meilleur, et 25 % de puissance de
    plus, vérifiés à part. **C'est un critère assoupli à rang égal**, accepté par le propriétaire
    le 21/12/2026 (question 3 : « Pilleur et récolteur au même rang. Le pilleur peut finir au même
    rang que le récolteur, à condition d'avoir au moins 25 % de puissance en plus. → Je recommande
    d'accepter. » ; sa réponse : « 1.2.3.4.5.6. ok pour tes recommandations. »). Un rang
    strictement meilleur n'est donc plus exigé ; les 25 % de puissance en plus, si.
  - **L'ankylosaure** passe de 50/60 à **62/56** (attaque/défense, même valeur : 62 + 3 × 56 =
    230 ; il reste la lignée la plus défensive). Avec la courbe des évolutions, l'armée du grand
    pilleur le faisait gagner contre toutes les autres lignées dans six mondes sur huit (médiane
    8 rencontres sur 8). Mesuré sur les mêmes parties figées des neuf mondes : 56/58 laisse la
    médiane du présent à 8 ; 62/56 donne 7, 7 et 7 (pilleur, présent, récolteur). Une lignée du
    tournoi plutôt que la Carapace : seule une lignée était en cause, et la Carapace sert à tous.
  - Les aides de ces mesures (`reserveWatch`, `closedSeason`, `bestLineageWins`, `median`)
    sont dans `packages/bots/src/equilibre.ts`, partagées par les deux.
- `packages/core/src/higher-ranks.test.ts` et `nucleus-price.test.ts` : les durées des rangs 13
  à 20 relevées de nouveau (+24 % par rang, puis +26 % de nouveau le 21/12/2026) ; celles des
  rangs 5 à 12 ne bougent pas.
- `packages/client/src/ui/TroopSummary.test.ts` : le joueur en crise a 450 chétognathes au lieu
  de 400. La crise frappe plus fort qui est haut au classement ; avec les armées des organismes
  simulés relevées, 400 ne le plaçaient plus assez haut pour que son gain passe sous zéro. Le
  seuil du test ne change pas.

## Les fourchettes acceptées par le propriétaire (20/12/2026)

Question posée : accepte-t-il que le joueur qui vient quatre fois par jour puisse finir ses
organites dès le jour 19, et que le grand pilleur puisse finir jusqu'au jour 24 ? Sa réponse,
le 20/12/2026 : « Oui j'accepte ». Les bornes des tests (`packages/bots/src/human.test.ts`,
`packages/bots/mondes/saison.ts`) citent cette décision.

- **Le joueur qui vient quatre fois par jour finit tous ses organites aux jours 19 à 23**, souvent
  avant le joueur présent (22 à 24). Les coffres des tâches et du Noyau lui donnent autant de
  ressources et d'accélérateurs ; il exprime moins de recherches (une par connexion), donc il en
  dépense moins, et ses chantiers avancent aussi vite. Accepté.
- **Le grand pilleur finit aux jours 21 à 24**, comme le présent : son butin paie une armée plus
  grosse et plus de recherches. Il garde la tête au classement et au tournoi. Accepté.

## Ce qui reste à dire au propriétaire

- **Le joueur présent est à court à une connexion sur cinq** (54 sur 270), presque toujours pour
  une recherche de plus : c'est le grand poste de dépense voulu.
- **La part du héros touche le plafond** (25 %) dans la plupart des mondes en fin de saison : les
  recherches des héros servent surtout avant ce moment, et à un héros moins fort.
- Les cinq questions qui suivaient ici (le joueur à court jusqu'à 60 connexions sur 270, le
  pilleur au même rang que le récolteur, le récolteur aux jours 25 à 27, les réductions de durée
  qui s'additionnaient jusqu'au plancher, Courant porteur) ont reçu leur réponse le 21/12/2026 :
  voir « Les décisions du 21/12/2026 sur l'équilibrage », plus bas, et ce qui en reste ouvert.
- **Courant porteur en fin de saison et le prix de la zone 3** : tranchés le 21/12/2026 (« Ok pour
  550 sucres et Courant porteur au-delà de la limite »), voir le complément « Courant porteur
  au-delà de la limite, la zone 3 à 550 », plus bas. Le plancher de la part des héros sur les
  trajets (−90 %) et l'arrondi du niveau 3 de Courant porteur : tranchés le même jour (« 1 oui ok
  2 oui ok validé »), même complément.
- **Le monde 88** : tranché le 21/12/2026 (« D ») : aucun chiffre ne change, un monde sur huit
  peut finir au jour 25. Voir le complément « le monde 88 », plus bas.

## Complément du 21/12/2026 : les rangs 13 à 20 reviennent à ×1,26 (T1-2)

**Décision du propriétaire** (21/12/2026), sur la proposition de l'agent `equilibrage`. Question
posée, mot pour mot (message de la session de coordination) : « L'analyse d'équilibrage est
terminée. Les 7 tests rouges ne signalent pas un vrai déséquilibre. […] **La correction proposée
tient en deux chiffres de jeu :** les rangs 13 à 20 passent de ×1,24 à ×1,26. C'est la valeur
d'avant la dernière retouche, un réglage choisi par Claude ; une case de la zone 3 coûte 490 sucres
au lieu de 480. Aucune limite de test ne bouge. Avec ces deux chiffres, tous les tests des robots et
des huit mondes passent. » Sa réponse : « OK, applique le réglage ».

**Pourquoi.** T1-2 a séparé le tirage du rang des coffres de plus de celui du coffre (le rang
n'est plus tiré juste après le héros). La loi est la même : sur 2 000 graines, avec les coffres
d'une saison de joueur présent (10 d'arrivée, 290 ordinaires, 3 de plus), les coffres donnent
591,8 h d'accélérateurs en moyenne avec l'ancien tirage (écart type 30,8 h ; médiane 591) et
592,2 h avec le nouveau (32,4 h ; 592). Mais le tirage d'une graine donnée a changé, et **la
graine 7 des tests est passée d'avare à généreuse** : 547 h (7e centile) puis 640 h (92e
centile), 93 heures de plus, environ trois écarts types. Elle sert au monde 27 de
`human.test.ts` et au monde 77 des mondes. Sept tests d'équilibre ont échoué, sans qu'aucune règle
ait changé en moyenne.

La retouche ×1,26 → ×1,24 plus haut avait été calée sur l'ancien tirage, où sept mondes sur huit
recevaient moins d'accélérateurs que la moyenne. Avec un tirage moyen, le jeu allait un peu plus
vite que ce qui a servi au calage. Les deux chiffres sont des choix de Claude ; aucune borne n'est
relâchée.

**Le réglage** (`packages/data`) :

- `higherRanks.late.timeGrowthPercent` **124 → 126** : la valeur d'avant la retouche ; le rang 20
  du Noyau dure de nouveau 2,75 journées brutes ;
- `move.perCell[3].sugar` (une case de la zone 3) **480 → 490** : avec ×1,26 la traversée de la
  zone 3 ne coûtait plus que 3,98 heures de production en sucre, sous le plancher de 4 h du test
  (`deplacements.test.ts` vérifie entre 4 et 8 h ; la cible validée est d'environ six heures). À
  490, la traversée n'a pas été chiffrée ce jour-là : le calcul, linéaire dans le prix, donne
  environ 4,06 h, au ras du plancher. Remesurée ensuite avec le cumul des durées : 3,67 h à 490,
  d'où 550 (complément « Les décisions du 21/12/2026 sur l'équilibrage », plus bas).

**La mesure** (tirage du commit, tests lancés un fichier à la fois, sans couverture) :

| Test                                     | ×1,24, prix 480 | ×1,26, prix 490 |
| ---------------------------------------- | --------------- | --------------- |
| `packages/bots/src/human.test.ts`        | 3 échecs        | tout passe      |
| `packages/bots/src/tournoi.test.ts`      | 1 échec         | tout passe      |
| `pnpm test:mondes` (8 mondes + médianes) | 3 échecs        | tout passe      |
| `packages/bots/src/deplacements.test.ts` | passe           | passe           |

Médianes des huit mondes, ×1,24 puis ×1,26 : présent tout au rang 20 au jour 22,5 puis 22,5 ;
grand pilleur 22 puis 22,5 ; connexions à court 56 puis 46,5 ; puissance du pilleur sur celle du
récolteur 150 % puis 149 % ; réserve pleine 4,2 % puis 4,4 %. Monde 27 : présent au jour 21 puis
22, à court 67 puis 53, pilleur à 108 % puis 129 % de la puissance du récolteur. (Ces chiffres à ×1,26 sont mesurés avec le prix
à 480 ; le prix à 490 a ensuite été vérifié par les tests eux-mêmes, sans relever les médianes.)

Solidité face à d'autres tirages de la même loi (un « sel » décale les deux flux sans changer leur
loi ; échecs avec le tirage du commit et trois sels) : ×1,24 → 7, 5, 6, 2 (20 en tout) ; ×1,25 →
2, 7, 6, 6 (21) ; **×1,26 → 0, 2, 2, 2 (6)**. Ceux qui restent touchent les bornes les plus
fragiles du monde 27 (puissance du pilleur sur celle du récolteur, connexions à court, une lignée
à 8 sur 8).

**À soumettre plus tard au propriétaire** (sans urgence) : une fenêtre de trois jours par monde
est à peine plus large que le bruit des coffres ; la graine 7 sert à deux mondes (27 et 77), qui
reçoivent donc les mêmes rangs. Une mesure des connexions à court en médiane et une autre graine
pour le monde 77 demanderaient un ADR (les mondes et leurs graines sont fixés par l'ADR 0142,
décision 1 ; une fourchette ne change qu'avec une décision du propriétaire et un ADR, ADR 0142,
Conséquences).

## Complément du 21/12/2026 : chaque saison des mondes jouée une fois (T1-3, T1-4, T1-5)

La relecture a relevé que `packages/bots/mondes/equilibre.test.ts` jouait ses 24 saisons à la suite,
dans un seul fichier donc un seul fil, alors que seize d'entre elles (le présent et le grand pilleur
de chaque monde) étaient déjà jouées par les fichiers `graine-N.test.ts`, lancés en parallèle
(ADR 0142). Le travail `mondes`, que les deux mises en ligne attendent, s'en trouvait allongé.

**Décision.** Aucune borne, aucune graine, aucun monde ne change ; seule la façon de jouer change.

- `packages/bots/mondes/saison.ts` : le fichier de chaque monde joue ses quatre saisons une seule
  fois (présent, qui regarde aussi sa réserve, grand pilleur, joueur à quatre connexions, et le
  récolteur qui était joué à part), vérifie ses fourchettes comme avant, et laisse les mesures
  d'équilibre de son monde (réserve pleine à chaque connexion, rang et puissance de fin, jour où
  tout est au rang 20, meilleure lignée à armée égale) dans un dossier de la course.
- `packages/bots/mondes/equilibre.test.ts` ne joue plus aucune saison : il lit les huit mesures et
  en prend les mêmes médianes, avec les mêmes seuils. Si un monde n'a pas laissé les siennes, il
  échoue en le disant (jamais de lecture d'une course d'avant).
- `vitest.mondes.config.ts` (barrière) : deux groupes, les huit mondes d'abord, en parallèle,
  puis `equilibre` (`sequence.groupOrder`) ; le dossier des mesures est neuf à chaque course,
  donné aux tests par `provide`/`inject`. Il est créé et retiré par la mise en place de la
  course (`globalSetup` : `packages/bots/mondes/course.ts`, une seule fois pour les deux
  projets), à la fin de la course quel que soit le sort des fichiers ou le filtre
  (`pnpm test:mondes graine-1` compris) ; en mode watch, chaque passe reçoit un dossier neuf.
  Vérifié le 21/12/2026 : aucun dossier `o27-mondes-*` ne reste dans le dossier temporaire après
  une course où un monde échoue.
- `packages/bots/mondes/mesures.cjs` (et ses types, `mesures.d.cts`) : le seul accès au disque,
  en CommonJS comme les scripts du dépôt, puisque les paquets n'ont pas les types de Node ; pas de
  dépendance nouvelle.
- `.github/workflows/ci.yml` (barrière) : le travail `mondes` a une limite de 15 minutes
  (`timeout-minutes`). Les saisons sont des calculs d'un seul tenant, qu'aucun délai ne peut
  interrompre : sans cette limite, une saison qui ne finirait jamais bloquerait la mise en ligne six
  heures, la limite de GitHub.
- Les quatre saisons d'un monde se jouent dans un `beforeAll` à délai (`WORLD_TIMEOUT_MS`,
  5 minutes, dans `packages/bots/mondes/saison.ts`) et non plus au chargement du fichier : une
  saison trop longue fait échouer le test par ce délai, à la fin de son calcul (vitest compare
  alors le temps passé au délai) ; une saison qui ne finirait jamais reste arrêtée par la limite
  de 15 minutes du travail.

**La mesure**, `pnpm test:mondes` sur ce poste (16 cœurs), le 21/12/2026 : **301 s avant** (48
saisons, dont les 24 de `equilibre.test.ts` à la suite) ; **86 s après** (32 saisons, quatre par
monde, les huit mondes en parallèle). Tout passe, les 28 tests des deux fois. Le 21/12/2026, avec
les saisons dans un `beforeAll` : 109 à 131 s sur ce poste, chargé par deux autres chantiers.

**Sur GitHub, mesuré sur la demande de fusion n° 1** (commit `e1384876`, passage 51005260906,
22/12/2026) : le travail « Robots sur plusieurs mondes » dure 2,4 min, dont « Les dates de la
saison dans huit mondes » 2,0 min ; le travail « Vérifications » 7,8 min, dont « Tests et
couverture » 5,7 min ; « Base de données » 1,0 min. Le travail `mondes` reste donc plus court
que les vérifications (ADR 0142). Repère, au dernier passage de `main` avant ce changement
(commit `7f1684f8`, 20/12/2026, trois saisons par monde) : travail `mondes` 100 s,
vérifications 379 s.

Les deux autres saisons rejouées dans `pnpm check` étaient déjà retirées : `hero-chances.test.ts`
ne rejoue plus la graine 7 (le joueur qui fait tout se mesure dans `human.test.ts`, sur la saison
que ce fichier joue déjà), et la saison de la réserve pleine (graine 3, monde 33) est jouée au
niveau du `describe`, hors de la limite de temps d'un test.

## Complément du 21/12/2026 : les décisions du 21/12/2026 sur l'équilibrage

La revue de la refonte a posé six questions d'équilibrage au propriétaire, avec une
recommandation chacune (texte entier des treize questions : ADR 0152). Sa réponse, mot pour mot :
« 1.2.3.4.5.6. ok pour tes recommandations. » Les questions, mot pour mot :

1. « **Ressources épuisées.** Un joueur présent se connecte parfois et n'a pas assez de ressources
   pour lancer quoi que ce soit. Dans la version actuelle du jeu, la limite était de 3 connexions
   de ce genre sur 270 ; la v3 en accepte jusqu'à 60. → Je recommande d'accepter : avec les
   recherches, on dépense plus. »
2. « **Joueur qui ne pille jamais.** S'il joue assidûment, il peut finir tous ses organites entre
   les jours 25 et 27. → Je recommande d'accepter. »
3. « **Pilleur et récolteur au même rang.** Le pilleur peut finir au même rang que le récolteur, à
   condition d'avoir au moins 25 % de puissance en plus. → Je recommande d'accepter. »
4. « **Mythique garanti.** Tous les 50 coffres, le garanti donne un Mythique une fois sur cinq,
   soit environ un joueur assidu sur deux par saison. → Je recommande d'accepter. »
5. « **Recherches impayables.** Les niveaux 19 et 20 d'une recherche coûtent plus de briques que
   la réserve ne peut en contenir, sauf avec la recherche « Réserve ». → Je recommande de baisser
   ce prix en briques pour que le niveau 20 tienne dans la réserve. »
6. « **Réductions de durée sans effet.** Au-delà de −75 %, ces recherches ne font plus rien :
   Division de guerre, Nage rapide, Réparation rapide, Courant porteur. Le joueur les paie pour
   rien. → Je recommande de cumuler ces réductions comme celles de l'entretien, pour que chaque
   niveau garde un effet. »

**Ce qui est appliqué.**

- **1, 2, 3** : les bornes des robots restent celles écrites plus haut (au plus 60 connexions à
  court sur 270 ; le récolteur finit au jour 25 au plus tôt et après le grand pilleur, vérifié ;
  jours 25 à 27 mesurés, mais sa fin avant la fermeture n'est pas vérifiée, puisque la décision 2
  dit qu'il « peut » finir entre les jours 25 et 27 sans l'exiger ; le pilleur au moins au même
  rang et 25 % de puissance en plus). Les tests les citent
  (`packages/bots/src/human.test.ts`, `packages/bots/mondes/equilibre.test.ts`). Ce ne sont plus
  des critères à faire accepter.
- **4** : `legendaryGuaranteed.mythicPercent: 20` est validé (ADR 0139, point 5 du « Contenu des
  coffres »).
- **5** : **un plafond de prix par niveau**, `research.maxPrice: 839 000` (`packages/data/src/balance.ts`,
  schéma `ResearchSchema`, `researchOffer` de `packages/core/src/evolutions.ts`). Aucune
  ressource d'un niveau ne coûte plus que la réserve de la Vacuole 20 au Noyau 20 sans autre bonus
  (839 386). Seules les briques des niveaux 19 (886 735) et 20 (1 330 102) changent ; tous les
  autres prix restent. Le test « Même le dernier niveau reste payable »
  (`packages/core/src/evolutions.test.ts`) compare maintenant chaque ressource à la réserve, sans
  évolution Réserve ; il échouait avant (1 330 102 691 988 contre 839 386 380 000 unités). Baisser
  le prix de base des briques (375 au lieu de 600, ce que proposait la revue) a été essayé et
  rejeté : tous les niveaux devenaient moins chers, le joueur présent finissait au jour 20 et
  quatre tests des robots échouaient (`human.test.ts`). Le plafond est un choix de Claude.
- **6** : **les durées se multiplient comme l'entretien** (`COMPOUNDED` dans
  `packages/core/src/stats.ts` : entretien, chantiers, naissances, trajets ; les pertes au combat
  aussi depuis l'ADR 0165). Chaque source retire
  son pourcentage de ce qui reste : −30 % puis −30 % font −51 %, et non plus −60 %. Le plancher
  de −75 % reste le filet. La part du héros de mouvement entre dans le même produit. Le calcul
  est exact (entiers longs), sans tri, arrondi au plus proche. Tests :
  `packages/core/src/stats-upkeep.test.ts` (au Noyau 20, Réparation rapide 13 → 14 raccourcit un
  chantier ; à l'addition, non) ; contre-épreuve : avec l'entretien seul multiplié, trois tests
  échouent.

**Ce que le cumul a demandé ailleurs** (choix de Claude, à valider) :

- Une durée réduite par cumul l'est moins que par addition tant qu'elle n'est pas au plancher. Le
  robot qui vient dix fois par jour arrive plus tard en zone 3 et y produit plus : la traversée de
  la zone 3 tombait à **3,67 h** de production en sucre au prix de 490 (mesuré, médiane des
  graines 1 à 3, monde 27, méthode de `deplacements.test.ts`), sous le plancher de 4 h du test
  (cible validée : environ six heures). **Une case de la zone 3 coûte 550 sucres** au lieu de 490
  (4,12 h, calcul linéaire sur la même mesure ; `deplacements.test.ts` passe). Les briques de la
  zone 3 restent à 4,31 h ; zones 0, 1, 2 en sucre : 5,10 h, 5,30 h, 4,79 h.
- `human.test.ts` (27 tests) et `tournoi.test.ts` (6) passent avec le plafond, le cumul et 550.

**Ce qui reste rouge : le monde 88.** `pnpm test:mondes` (21/12/2026, plafond, cumul et 550) :
27 tests sur 28 passent ; dans le monde 88 (graine 8, place 17), le joueur présent a tout au rang
20 au jour 25, la borne de l'ADR 0141 demande le jour 24 au plus tard. La cause est le cumul : sans
lui (l'entretien seul multiplié), le monde 88 passe ; sans le plafond, il échoue encore. Essayé et
rejeté : les rangs 13 à 20 du Noyau à ×1,25 au lieu de ×1,26 (le monde 88 reste au jour 25 et le
monde 77 finit au jour 21, sous sa borne). **Aucune borne n'est relâchée** : le calage revient à
l'agent `equilibrage`, avant la revue de la branche.

**Courant porteur (T1-64) : pas résolu par le cumul.** Mesures (Ichtyosaure niveau 30, cinq
étoiles, aucune absorption ; trajets) : la part du héros vaut −30 %, −48 % et −85 % avec Courant
porteur à 0, 12 et 20. Au Noyau 20 seul, sans Cils : −57 % (Courant porteur 0), −68 % (12). Les
**Cils au rang 20 mettent les trajets au plancher à eux seuls**, avec ou sans héros ; au Noyau 20
et Cils 10, Nage rapide 12 suffit aussi ; Courant porteur 20 seul y mène (héros −85 %). Le
critère de la revue (Noyau 20, Cils 20, Nage rapide 12, Ichtyosaure au plus haut : Courant porteur
20 plus court que 0) ne peut pas passer avec la règle choisie. Trois façons d'en sortir ont été
soumises au propriétaire : il a choisi la première (complément suivant).

## Complément du 21/12/2026 : Courant porteur au-delà de la limite, la zone 3 à 550

**Décision du propriétaire** (21/12/2026). Les deux questions posées, mot pour mot :

> « Le prix d'une case de la zone 3. Les durées raccourcies se cumulent désormais. Traverser la
> zone 3 était donc devenu trop bon marché : moins de 4 h de production de sucre, sous le minimum
> voulu. L'agent a monté le prix d'une case de 490 à 550 sucres, ce qui ramène la traversée à
> environ 4 h. C'est un chiffre de jeu, donc c'est à toi de le valider. Je recommande d'accepter :
> la zone 3 garde l'effort prévu. »

> « Courant porteur ne sert à rien en fin de saison. Avec les Cils au niveau 20, les trajets
> atteignent déjà la vitesse maximale permise (−75 %). Courant porteur n'ajoute donc plus rien.
> Trois solutions : (a) Courant porteur compte au-delà de cette limite, avec une limite à lui ;
> (b) on baisse la limite générale des trajets sous −75 % ; (c) on rend les Cils moins forts sur
> les trajets. Je recommande (a). Personne ne perd ce qu'il a déjà, et chaque niveau payé garde un
> effet visible : c'est le plus fluide pour le joueur. »

Sa réponse, mot pour mot : « Ok pour 550 sucres et Courant porteur au-delà de la limite ».

**Ce qui est appliqué.**

- **La zone 3** : `move.perCell[3].sugar` reste à **550** (`packages/data/src/ocean.ts`), validé.
- **Courant porteur (T1-64)**, solution (a) : les sources des trajets autres que les héros
  (Noyau, Cils, Nage rapide, gènes, branches, compagnon…) se multiplient et s'arrêtent au
  plancher des durées (−75 %), comme avant. **La part des héros** (le héros de mouvement, que
  Courant porteur renforce, et un bonus propre sur les trajets comme celui du Tiktaalik)
  **s'applique ensuite**, sur ce qui reste, et s'arrête à **son plancher à elle,
  `HEROES.movementFloorPercent: -90`** (`packages/data/src/heroes.ts`, schéma). Au plancher, la
  durée est réduite en deux temps (le quart, puis la part du héros), sans arrondir le pourcentage
  entre les deux : un point de force du héros se voit sur la durée. Un trajet garde toujours au
  moins 2,5 % de sa durée (le quart du dixième) : jamais instantané. Loin du plancher aussi, la
  durée est réduite en ces deux temps (`travelMs`) ; le pourcentage montré à l'écran reste le
  produit de toutes les sources, en une fois (`travelSteps`, lu par `modifierPercent`). Code :
  `packages/core/src/stats.ts`. Ce que montre la carte d'une place de l'équipe (`counted`) suit
  la même règle : la part du héros compte en entier, sauf ce qui passe sous −90 %.
- **Le chiffre −90 %, proposé par l'agent `equilibrage`, validé par le propriétaire** (plus bas) : c'est le plus haut
  plancher rond sous le −85 % d'un Ichtyosaure monté au plus haut (niveau 30, cinq étoiles, sans
  héros dévoré) avec Courant porteur 20 ; au-dessus, les derniers niveaux de Courant porteur ne
  compteraient plus pour lui.
- **La fiche de Courant porteur** (`evolutionSteps`, `packages/client/src/game/researchTree.ts`)
  dit « Plancher atteint » quand la part des héros sur les trajets, celle que lit la durée
  (`heroTravelHundredths`, en centièmes de pour cent), est déjà à −90 % ou en dessous : le niveau
  suivant ne raccourcit plus aucun trajet. Avant, la fiche comparait des pour cent entiers et
  disait le plancher à tort quand un niveau ne faisait pas gagner de point à l'écran (revue du
  21/12/2026, passe 4). Une réduction des trajets passée sous −75 % grâce au
  héros (Nage rapide aux Cils 20) dit aussi le plancher.

**La mesure** (critère de la revue, T1-64 : Noyau et Cils 20, Nage rapide 12, Ichtyosaure niveau
30, cinq étoiles, sans repas). La part du héros vaut −30 % à Courant porteur 0, −48 % à 12, −85 %
à 20. Avant : la récolte et le pillage duraient autant à Courant porteur 0 qu'à 20 (trajets au
plancher). Après : chaque niveau qui fait gagner un point de force au héros raccourcit la récolte
et le pillage, soit 19 niveaux sur 20 ; le niveau 3 ne lui en faisait pas gagner (−32 % aux
niveaux 2 et 3 : la force d'un héros est un pour cent entier, ici comme loin du plancher), corrigé
ensuite (plus bas). Test : `packages/core/src/hero-strength.test.ts` ; contre-épreuve : l'ancien
`stats.ts` fait échouer les trois tests nouveaux.

**Décision du propriétaire sur le −90 % et le niveau 3** (21/12/2026). La question posée, mot pour
mot : « 1. La limite du héros de mouvement à −90 % : un trajet de 10 minutes peut descendre à 1 minute avec un héros très fort, mais jamais en dessous. Je recommande de l'accepter. 2. Le niveau 3 de Courant porteur, qui n'ajoute rien à cause d'un arrondi : je recommande de le corriger, pour que chaque niveau payé se sente. » Sa réponse, mot pour mot : « 1 oui ok 2 oui ok validé ».

- **1** : `HEROES.movementFloorPercent: -90` reste, validé.
- **2** : la durée d'un trajet lit la part des héros **en centièmes de pour cent**
  (`heroTravelHundredths`, `packages/core/src/heroes.ts`), sans l'arrondir au pour cent entier ;
  `travelMs` (`packages/core/src/stats.ts`) l'applique à la durée déjà réduite par les autres
  sources (Noyau, Cils, Nage rapide…, arrêtées à −75 %). L'écran garde le pour cent entier
  (`heroSlotBonus`, `heroPercent`, `modifierPercent` : rien ne change à l'écran ni pour les
  autres héros ; depuis l'ADR 0173, l'attaque et la défense comptent en centièmes elles aussi, et la
  fonction s'appelle `heroHundredths`). Le calcul a toujours ces deux pas, quels que soient les héros en place : sans
  aucune part des héros sur les trajets, il donne la même durée qu'avant ; avec une part tout
  ronde (un seul bonus propre comme celui du Tiktaalik, −8 %, ou un héros dont la force tombe
  juste), la durée bouge à l'arrondi près, puisque le pourcentage total n'est plus arrondi (un
  trajet d'une heure au Noyau 4 avec le Tiktaalik : 3 096 s → 3 113 s). Ainsi, monter Courant
  porteur ou le niveau d'un héros de mouvement n'allonge jamais un trajet, même avec un héros
  faible (Ichtyosaure niveau 1, Noyau 4, dix minutes : 530,2 s à Courant porteur 0, 529,5 s au
  niveau 1, 528,5 s au niveau 2 ; avant, le niveau 0 tombait sur −6 % tout rond et donnait
  528 s, plus court que les deux suivants : revue du 21/12/2026, passe 4). Critère :
  dans le cas ci-dessus, **les 20 niveaux de Courant porteur raccourcissent chacun la récolte et
  le pillage**, et chacun raccourcit aussi une récolte loin du plancher (Noyau 20, sans Cils) ;
  le test échouait avant, au niveau 3.
- **Ce qui bouge** (un trajet d'une heure, Noyau 20, héros niveau 30 à cinq étoiles, sans repas ;
  journal du 21/12/2026) : seulement les trajets d'un joueur qui a un héros de mouvement ou le
  Tiktaalik en place (celui-ci à l'arrondi près, plus haut),
  de quelques secondes, dans les deux sens (le pour cent entier arrondissait le total au plus
  proche) : Ichtyosaure aux Cils 20, Courant porteur 3 : 612 s → 604 s ; Courant porteur 20 :
  135 s → 134 s ; sans Cils, Courant porteur 0 : 1 548 s → 1 551 s, Courant porteur 20 : 324 s →
  333 s. Aucun robot ne place de héros de mouvement, mais un robot place parfois le Tiktaalik
  (rôle mixte, `packages/bots/src/heroes.ts`) : ses trajets bougent alors à l'arrondi près.

**Les robots le mesurent peu** : aucun robot ne place de héros de mouvement, mais un robot place
parfois le Tiktaalik (rôle mixte, `packages/bots/src/heroes.ts` ; seul le rôle « mouvement » est
écarté), dont les trajets bougent à l'arrondi près. Les bornes des huit mondes tiennent :
`pnpm test:mondes` est vert au commit `e1384876` (passage 51005260906 de la CI). Aucune mesure
n'a été refaite pour dire si les saisons sont les mêmes jour pour jour avant et après.
Risque : un joueur assidu avec un héros de mouvement fort récolte et pille plus souvent en fin de
saison (un trajet de 10 minutes au plancher en dure 1 à −90 %). L'énergie et le repos des rivaux
bornent toujours le nombre de sorties.

**Le monde 88** : cause, réglages mesurés et décision du propriétaire dans le complément suivant.

## Complément du 21/12/2026 : le monde 88, aucun chiffre ne change (décision du propriétaire)

**Ce qui échoue.** `pnpm test:mondes` (21/12/2026, après Courant porteur) : 27 tests sur 28. Dans
le monde 88 (graine 8, place 17), le joueur présent a tout au rang 20 au **jour 25** ; la borne
de l'ADR 0141 (« Garde le jour 23 », à un jour près) demande le jour 24 au plus tard.

**La cause, mesurée** (rapports du soir des robots, mondes 88, 77 et 11). Le présent du monde 88
finit son Noyau tard : rang 20 au jour 23, contre le jour 19 dans le monde 77 et le jour 21 dans
le monde 11. Il manque de briques (84 000 à 220 000 du jour 15 au jour 20, contre 76 000 à
210 000 dans le monde 77) alors que le sucre dort (320 000 à 630 000). Dans ce monde, il garde
des protéines (souvent 5 000 à 15 000 en réserve, presque rien dans le monde 77) : ses recherches
ne sont jamais arrêtées par les protéines, il en exprime plus (192 niveaux au jour 16 contre 175),
et chacune prend des briques au Noyau. Le joueur qui vient quatre fois par jour, dans le même
monde, finit au jour 22. Depuis que les durées se multiplient, ce retard d'un monde à l'autre
dépasse d'un jour la fourchette.

**Ce qui a été essayé** (quatorze réglages, un ou deux chiffres à la fois, huit mondes, quatre rythmes chacun ;
journal du 21/12/2026). **Aucun ne fait tout passer** : les dates bougent d'un jour d'un monde à
l'autre au moindre réglage, dans les deux sens. Les trois meilleurs, à choisir par le
propriétaire (jours où tout est au rang 20, mondes 11, 22, 33, 44, 55, 66, 77, 88) :

| Réglage                                                                                          | Présent (médiane)              | Pilleur (médiane)              | Récolteur (médiane)            | Ce qui échoue encore                                                                                                                          |
| ------------------------------------------------------------------------------------------------ | ------------------------------ | ------------------------------ | ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Aujourd'hui                                                                                      | 22 22 23 22 24 23 22 25 (22,5) | 23 22 22 23 24 24 22 22 (22,5) | 27 25 26 25 25 27 27 27 (26,5) | monde 88 : présent au jour 25                                                                                                                 |
| 1. Prix des recherches ×1,49 par niveau (×1,50)                                                  | 22 22 23 23 24 23 22 24 (23)   | 23 22 21 23 23 23 21 22 (22,5) | 27 25 26 26 25 — 27 26 (26)    | monde 77 : le pilleur sort des eaux au jour 22 (borne 23) ; monde 27 (`human.test.ts`) : six pillages par jour ne finissent plus devant aucun |
| 2. Durée des recherches ×1,32 par niveau (×1,30)                                                 | 22 22 22 23 24 23 22 24 (22,5) | 22 22 23 23 24 22 23 22 (22,5) | 27 25 25 24 25 — 25 27 (25)    | monde 44 : le récolteur finit au jour 24 (borne 25) ; monde 27 : même échec que 1                                                             |
| 3. Recherches payées plus en sucre (400 au lieu de 300) et moins en briques (550 au lieu de 600) | 22 22 22 22 22 22 22 24 (22)   | 22 22 22 22 23 23 22 23 (22)   | — 26 — 24 23 — 27 27 (27)      | mondes 44 et 55 : récolteur aux jours 24 et 23 ; monde 27 : présent au jour 21, zone 3 à 3,95 h, une lignée gagne tout                        |

(« — » : jamais tout au rang 20, compté comme après la saison.)

**La recommandation de l'agent `equilibrage`, avant la question au propriétaire : le réglage 1**, mais il ne suffit pas seul. C'est le
seul qui suit la règle du propriétaire « Ne jamais bloquer qui a les ressources » (les recherches
coûtent un peu moins, personne n'attend plus longtemps) et met la médiane du joueur présent au
jour 23, l'objectif. Le 2 fait attendre plus longtemps chaque recherche ; le 3 vise la cause (le
sucre qui dort paie les recherches à la place des briques) et resserre les huit mondes sur deux
jours, mais avance tout le monde d'un jour. Quel que soit le choix, un second réglage sera à
mesurer pour le pilleur.

**Décision du propriétaire** (21/12/2026). La question posée, mot pour mot :

> « 3. Le monde où le joueur assidu finit au jour 25. L'agent a essayé 14 réglages. Aucun ne règle
> ce monde sans en dérégler un autre. Les trois meilleurs : (a) Recherches un peu moins chères
> (×1,49 par niveau au lieu de ×1,50). Personne n'attend plus. Mais dans un autre monde, le
> pilleur sort des eaux un jour trop tôt, et il faudrait un second réglage. (b) Recherches un peu
> plus longues. Tout le monde attend plus, et un récolteur finit trop tôt ailleurs. (c) Prix de
> départ des recherches changé (400 sucres et 550 briques au lieu de 300 et 600). Les 8 mondes se
> resserrent entre les jours 22 et 24. Mais deux récolteurs finissent trop tôt, et une lignée
> gagne tout dans un monde. (d) Ne rien changer, et accepter qu'un monde sur huit finisse au jour 25. Je recommande (d), et ce n'est pas pour éviter le travail. En moyenne, le joueur assidu
> finit au jour 22 ou 23, pile dans l'objectif, et il finit toujours avant la fin de la saison
> (jour 27). Chaque réglage essayé crée un défaut ailleurs, parfois plus grave (pilleur trop
> rapide, une lignée qui gagne tout). C'est le même genre d'accord que ta réponse n° 2 (finir
> entre les jours 25 et 27 pour qui ne pille jamais). »

Sa réponse, mot pour mot : « D ».

**Remplacé le 23/12/2026 pour le prix de départ des recherches : ADR 0161, « Le prix des recherches ».**

**Ce qui est appliqué.** Aucun chiffre de jeu ne change. La borne du joueur présent dans les huit
mondes (ADR 0141, « Garde le jour 23 », à un jour près) devient : **le jour 24 au plus tard dans
sept mondes sur huit au moins ; un monde au plus peut finir au jour 25 ; jamais après le jour 25.** Le plancher (jour 22) ne change pas. Deux contrôles :
`packages/bots/mondes/saison.ts` (chaque monde : jour 22 à 25) et
`packages/bots/mondes/equilibre.test.ts` (les huit ensemble : au plus un au jour 25). La borne du
monde 27, jouée à chaque `pnpm check` (`packages/bots/src/human.test.ts`), reste jour 22 à 24.

## Le piège 15 du livre de règles

La revue de la refonte (le rang des coffres de plus tiré juste après le héros, point T1-2) a fait
ajouter un piège à `docs/regles/pieges.md` (ADR 0133, décision 4) : **15. Un tirage prévisible
que le joueur peut choisir** (règle B-19). Aucune règle nouvelle : le piège renvoie à B-19 et dit
comment attaquer son travail avant la revue.

## Conséquences

- En pleine saison (règle C-16), rien n'est retiré : les niveaux déjà exprimés restent, les
  trois recherches nouvelles commencent à 0, le prix des niveaux 1 à 10 monte (un niveau déjà
  payé garde son prix).
- L'écran : trois dessins (`glyphsEvolutions.ts`), la carte d'une place de l'équipe lit
  `counted`. Reste à faire : une phrase « plafonné à 25 % » sur la carte du héros (clé de texte).
