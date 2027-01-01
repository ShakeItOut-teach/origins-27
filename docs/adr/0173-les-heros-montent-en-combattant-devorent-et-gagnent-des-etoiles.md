# ADR 0173 — Les héros montent en combattant, dévorent sans disparaître, et leurs étoiles se paient

Date : 2026-12-23 · État : proposée, questions tranchées par le propriétaire le 24/12/2026
(branche `heros-progression`, partie de `prochaine-version`).
Remplace dans l'ADR 0135 : dévorer (25 % de la force, le dévoré disparaît), les niveaux payés en
ambre et les étoiles qui s'ajoutent. Remplace en partie : l'ADR 0139 (l'ordre `levelUpHero`) ;
l'ADR 0145 (l'ambre des victoires, la force des héros) ; l'ADR 0161 (le prix des recherches) ;
l'ADR 0166 (l'étoile et l'ambre d'un doublon) ; l'ADR 0170 (le bonus du Symbiosome, l'unité du héros
au tournoi). Garde le plafond de 25 % de l'armée (ADR 0145) et les combats sans hasard (ADR 0018).

Changé en partie par l'ADR 0285 (01/01/2027) : sous une étoile trop chère, plus de compte de ce qui manque ; la jauge en corail et le chemin restent.
Changé en partie par l'ADR 0256 (28/12/2026) : les essences viennent aussi des combats, pour le héros que le joueur suit.
Changé en partie par l'ADR 0250 (28/12/2026) : une saison du monde 27 paie 38 étoiles de héros au plus, au lieu de 34.
Remplacé en partie par l'ADR 0207 (26/12/2026) : la force d'une place et le bonus d'un héros se lisent au
dixième de pour cent, coupés, et non plus arrondis au pour cent (« Le combat et le tournoi… » et « À
l'écran »).

## Contexte

Ce qui n'est pas entre guillemets n'est pas du propriétaire. Le 23/12/2026, mot pour mot :

> « On parler de pouvoir dévorer le héros d'un niveau de rareté plus faible afin de faire augmenter le
> héros de rareté plus elevé et de ne pas le faire recommencer à 0. Le héros mangé retombe à 0 dans
> les niveaux et perd une étoile après avoir été mangé, le héros qui a dévoré lui reprends 1/3 du
> niveau de l'autre et c'est tout. L'expérience s'obtient principalement en pvp à une hauteur de 10
> fois plus qu'en PVE. Excepté contre le Léviathan ou là il prendra l'xp x2 du pve. Le but étant
> d'arriver à faire monter les stats du héros pour qu'un joueur qui fait beaucoup de pvp arrive à avoir
> un héros plus puissant en niveau et donc en statistiques. Les étoiles multiplient ce facteur. Elles
> s'acquièrent en ayant des doublons via les coffres ou en ayant les essences. On paye avec les RSS des
> coffres pour monter en étoiles le héros. Ça se farm en tuant des unités mais a très faible dose. Le
> choix de qui monter comme héros aura son importance car on ne pourra pas tous les monter en étoiles
> au maximum »

Claude lui a fait trois propositions : 1. une étoile se paie en essences et en ambre, l'ambre vient des
coffres et, à très faible dose, des unités tuées, elle ne sert plus aux niveaux ; 2. les rivaux simulés
ne sont pas du PvP ; 3. garder la limite de 25 % de l'armée, mais que seul un héros rare, très haut en
niveau et en étoiles, l'atteigne. Il a répondu :

> « 1 oui ambre + essences de héros (l'équivalent d'un héros complet) 2. Oui que pvp, le reste on les
> compte comme du pve. 3. Oui. Grands combatants seulement avec un hero légendaire ou mythique. »

Le 24/12/2026, il a répondu, mot pour mot, aux questions posées après la revue :

| Question                                                                                                                | Sa réponse                                                                           | Ce que cela veut dire                                                                                          |
| ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| 1. Un complice qui perd exprès fait monter le héros du défenseur : faut-il le limiter ?                                 | « 1. A »                                                                             | Seule la première défense du jour contre une même espèce compte ×10, les suivantes ×1. Attaquer ne change pas. |
| 2. Le Léviathan se réattaque sans fin après une défaite : que donne-t-il au héros ?                                     | « Pas de gain d'xp a la perte de nos cellules 1 Léviathan par jour en xp de héros. » | Une défaite n'apprend rien ; un seul Léviathan par jour apprend, le premier vaincu ou repoussé, à ×2.          |
| 3. Le repas répété d'un petit héros coûte moins que combattre : faut-il y toucher ?                                     | « 3 B »                                                                              | Accepté : rien ne change dans le jeu.                                                                          |
| 4. Un joueur qui néglige Toxines voit son héros peser jusqu'à 25 % de son armée : est-ce acceptable ?                   | « 4 A »                                                                              | Accepté : ce n'est pas le héros qui est trop fort, c'est le reste de l'armée qui est plus faible.              |
| 5. Quand commencent ces règles, qui baissent le bonus de tous les héros ?                                               | « 5 B »                                                                              | Dès la mise en ligne, malgré la baisse annoncée (« Les parties en cours »).                                    |
| L'écran, montré sur une planche de six images : la fiche, l'étoile, l'étoile gagnée, le repas en deux temps, le rapport | « Les planches me vont »                                                             | Les choix d'écran montrés sont acceptés (« À l'écran »).                                                       |

## Décision

1. **Dévorer** (`hero-devour.ts`). Le dévoré est d'une rareté strictement plus faible. Il reste au
   joueur, garde ses essences et sa place, repart du niveau 1 et perd une étoile (jamais sous zéro). Le
   dévoreur gagne un tiers du niveau du dévoré, sans dépasser le plus haut, et garde son expérience.
2. **L'expérience** (`experience.ts`, `hero-growth.ts`). Un héros monte seul en combattant : celui qui
   mène la sortie, ou celui qui garde la cellule. L'ordre `levelUpHero` n'existe plus : un site resté
   ouvert qui l'envoie reçoit 400 `invalid`, rien n'est écrit (C-16).
3. **Les étoiles multiplient** (`heroPower`) : force = (base + gain × (niveau − 1)) × (100 % + 30 % par
   étoile). Une étoile est un geste du joueur, `starUpHero`, payé en essences d'un héros entier et en
   ambre. Un doublon entier vaut ce même nombre d'essences.
4. **L'ambre** vient des coffres, selon leur rang, et des unités tuées, à très faible dose. Une victoire
   n'en donne plus.
5. **Le plafond de 25 % ne bouge pas.** La force des héros est recalée pour que seuls de grands
   combattants, avec un Légendaire ou un Mythique, l'atteignent.

### L'expérience d'un combat

`expérience = floor(√(force vaincue × 100)) × multiplicateur`. Aucun tirage : la même bataille donne la
même expérience.

| Force vaincue | Chasse, pillage ou défense simulés (×1) | Premier Léviathan vaincu du jour (×2) | Vrai joueur de même force (×10) |
| ------------- | --------------------------------------- | ------------------------------------- | ------------------------------- |
| 100           | 100                                     | 200                                   | 1 000                           |
| 1 000         | 316                                     | 632                                   | 3 160                           |
| 5 000         | 707                                     | 1 414                                 | 7 070                           |

- **La force vaincue** : contre le jeu, la part que l'adversaire perd à la courbe des combats (15,5 % à
  force égale en attaque, 30 % en défense), mesurée sur la force du groupe : une cible bien trop forte
  n'apprend pas plus qu'un combat égal ; contre un joueur, les unités réellement tuées, celles des alliés humains venus en renfort
  comprises. Elle est plafonnée à 30 % de la force propre du camp du héros, sans les renforts qu'il a reçus. La racine empêche une grosse armée de monter un héros en un combat.
- **Une défaite** donne l'expérience des seules unités tuées, jamais plus qu'une victoire à force égale
  contre le jeu. Contre un Léviathan, une défaite ne donne rien, chasse perdue ou frappe subie.
- **Un seul Léviathan par jour apprend** : le premier vaincu à la chasse ou repoussé chez soi, à ×2. Les
  suivants donnent leur coffre et leur ambre, sans expérience. Une chasse compte à son retour, quand
  l'expérience arrive. Un Léviathan vaincu sans héros, ou par un héros déjà au plus haut, n'use pas la
  leçon du jour (`leviathanDay`).
- **Une même espèce n'apprend ×10 au défenseur qu'une fois par jour** : à partir de sa deuxième attaque du
  jour, gagnée ou perdue, la défense apprend ×1. Le lendemain, et contre une autre espèce, ×10 de nouveau.
  L'attaquant garde son ×10 : trois attaques par jour et par cible le limitent déjà (`duels.guarded`).
- Le jour est partout le jour de saison de `seasonDay`, celui des attaques entre joueurs. Les deux comptes
  se gardent dans la partie ; une partie qui ne les a pas se relit comme un jour sans combat.
- **Le ×10 demande une vraie attaque** : plein dès que l'attaque vaut la moitié de la défense, il descend
  vers ×1 en dessous, pour les deux camps. Une attaque bien plus forte que la défense garde le ×10 : c'est
  le cas normal entre deux armées de même taille, et viser une espèce bien plus faible est déjà refusé.
- L'expérience commence au palier 4, quand les héros grandissent à l'écran.

### Les niveaux, les étoiles, l'ambre

Du niveau n au suivant : `4 000 + 440 × (n − 1)`. En tout : 24 400 pour le niveau 6, 51 840 pour le
niveau 10, 151 240 pour le niveau 20, 294 640 pour le niveau 30.

| Rareté     | Base | Par niveau | Niveau 30 | Niveau 30, 3 étoiles | Niveau 30, 5 étoiles | Une étoile : essences | Ambre des étoiles 1 à 5 |
| ---------- | ---- | ---------- | --------- | -------------------- | -------------------- | --------------------- | ----------------------- |
| Commun     | 1,0  | 0,1        | 3,9 %     | 7,4 %                | 9,7 %                | 10                    | 20, 40, 60, 80, 100     |
| Peu commun | 1,1  | 0,1        | 4,0 %     | 7,6 %                | 10,0 %               | 20                    | 30, 60, 90, 120, 150    |
| Rare       | 1,2  | 0,2        | 7,0 %     | 13,3 %               | 17,5 %               | 40                    | 40, 80, 120, 160, 200   |
| Épique     | 1,3  | 0,2        | 7,1 %     | 13,4 %               | 17,7 %               | 70                    | 60, 120, 180, 240, 300  |
| Légendaire | 1,6  | 0,5        | 16,1 %    | 30,5 %               | 40,2 %               | 100                   | 100, 200, 300, 400, 500 |
| Mythique   | 2,2  | 0,7        | 22,5 %    | 42,7 %               | 56,2 %               | 500                   | 150, 300, 450, 600, 750 |

Le bonus propre du héros, les recherches des héros et le Symbiosome s'y ajoutent, comme avant.

**Le combat et le tournoi comptent en centièmes de pour cent** (`armyHundredths`), l'écran arrondit au
pour cent. Arrondi avant le combat, le bonus d'un petit héros restait le même pour trois étoiles payées de
suite. Quand le bonus n'est pas tout rond, le rapport garde sa valeur exacte (`hundredths`) à côté du pour
cent affiché : le conseil « il fallait N unités de plus » reste juste à une unité près.

Ambre d'un coffre : 2 (courant), 4 (rare), 8 (précieux), 15 (exceptionnel). Ambre des unités tuées :
l'expérience de base du combat, divisée par 200 et arrondie vers le bas. Au milieu de la saison, la
plupart des combats n'en donnent pas (69 à 93 %, selon le joueur), les plus grands 1 ou 2 ; en tout 34 à 212 par
saison selon le joueur, sans compter les duels contre de vrais joueurs.

### On ne peut pas tout mettre à cinq étoiles

Mesuré sur huit mondes : une saison donne 949 à 1 520 d'ambre, et il en faudrait 11 100 pour les quatorze
héros. Les essences paient 27 à 34 étoiles sur 70 (mesuré avant l'ADR 0175, qui en ajoute 2 en moyenne). Au mieux, trois ou quatre petits héros finissent à cinq
étoiles, ou un seul Légendaire presque. `human.test.ts` le vérifie.

### Le tournoi

- L'unité du héros est une part de l'armée du joueur : 100 millionièmes par dixième de pour cent de sa
  force et 3 500 par niveau du Symbiosome (`armyPpmPerPowerTenth`, `armyPpmPerSymbiosomeLevel`). Avant,
  c'était un nombre fixe : une petite armée arrivait à 25 % sans avoir combattu. Elle dépend surtout du
  Symbiosome, le même pour toutes les raretés : c'est par son bonus qu'un Légendaire ou un Mythique va
  plus haut qu'un Rare ou un Épique.
- Elle vaut au plus 40 % de l'unité APEX, au lieu de 75 %. 50 % depuis l'ADR 0197 (25/12/2026) : l'armée des joueurs a
  grandi avec le Spliceosome.
- Le Symbiosome ajoute 1 % d'attaque par niveau, au lieu de 2 %.

### Les parties en cours (version 36, B-20)

- Niveaux, étoiles, essences, ambre et places : inchangés. L'expérience part de zéro.
- **La force prise à des héros dévorés devient des niveaux**, à l'ancien prix d'un niveau de cette rareté
  (6, 8, 10, 12, 14 ou 18 dixièmes de pour cent), arrondie au-dessus. Ce qui dépasse le niveau 30
  devient de l'ambre : 2 par dixième de pour cent.
- Un héros déjà disparu ne revient pas.
- **Un rapport garde le niveau du héros juste avant et juste après son expérience** (`trained.from` et
  `trained.level`), pour tous les combats, les chasses comprises. Le niveau d'avant va de 1 au niveau
  d'après, sinon la sauvegarde est refusée.
- **Le recalage baisse le bonus de tous les héros, ceux des parties en cours compris** : un Légendaire au
  niveau 1 passe de 22 % à 1,6 %, un Légendaire au niveau 6 à trois étoiles de 47 % à 7,7 %. C'est la
  suite de la décision 5 : avec l'ancienne force, tous les joueurs finissaient à 24,9 %.
- **Tout commence à la mise en ligne, en pleine saison** (réponse 5) : chaque partie est convertie à sa
  première lecture, et rien dans le code n'attend la saison suivante. Rien n'est repris de ce qui a été
  gagné ; la partie montre la baisse dans ses chiffres.

### L'écran

Tout se passe sur la fiche du héros, de haut en bas : ce qu'il est, comment il grandit, où il sert.

- **L'expérience** : son niveau, une jauge avec ses chiffres, et « Monte en combattant ». Dès le palier 6,
  où l'on attaque de vrais joueurs, deux formes la suivent : ×1 pour les combats du jeu, ×10 pour les
  espèces humaines (les formes de camp de la carte). Le reste est dans la légende, le Léviathan au palier 9.
  Après un repas, le niveau gagné vient se poser à sa place.
- **L'étoile** : la force avant et après, ses deux prix en jauges, un seul bouton. Quand il manque quelque
  chose, le bouton est éteint, ce qui manque est écrit dessous, avec où le trouver et le chemin des coffres
  (G-38). Une étoile prise se fête : une couronne d'étoiles de mer au-dessus et sur les côtés du
  portrait, jamais sur le nom, la fête des coffres en plus court, et le son des récompenses. Sans elle quand le mouvement est réduit (G-53).
- **Le repas**, en deux temps (F-13) : qui, puis un tableau avant et après des deux héros, avec la phrase de
  ce que perd le dévoré. Un héros refusé reste dans la liste et dit pourquoi. La flèche du haut revient au
  choix.
- **Le rapport de combat** : une ligne sous les gains, le héros, son niveau et l'expérience gagnée, puis le
  nouveau niveau seulement s'il a monté : « Limule (12) +316 ». Le chevron « monter d'un niveau » n'est jamais
  devant des points d'expérience : un dessin, un sens (G-04). Elle est là aussi après une défaite, et absente
  quand le combat n'a rien appris. Le « ? » du rapport dit la règle du Léviathan, ou celle de la première
  défense du jour. La fiche s'ouvre comme avant (ADR 0168).
- **Le coffre** : les cinq gains tiennent sur une ligne à 320 px. Un héros à cinq étoiles montre
  « Toutes ses étoiles » à la place de la jauge : ses essences ne promettent plus rien.
- Au niveau le plus haut, « Niveau le plus haut » remplace la jauge, et « Dévorer » n'est plus proposé. À
  cinq étoiles, « Toutes ses étoiles » remplace les prix et le bouton.
- Un double appui n'achète pas deux étoiles, ne confirme pas un repas, et ne prend pas une étoile en
  arrivant sur la fiche : à chaque étape et à chaque étoile, l'appui attend 0,3 s, le temps que la fiche soit
  posée (`useSettled`). La fête, elle, ne retient pas l'étoile suivante (G-55).
- Si un repas devient impossible pendant son aperçu (fait sur un autre appareil, un héros parti), la fiche
  revient au choix, qui dit pourquoi.

### Ce qui se mesure (C-17)

`hero:starred`, `hero:devoured`, `experience:pve`, `experience:leviathan`, `experience:human`,
`amber:earned`, `amber:spent`, en totaux par saison, sans le joueur. Les événements arrivés hors d'un
ordre accepté (une visite, un ordre refusé, un duel réglé et les alliés venus en renfort) sont maintenant
comptés aussi : sans cela, l'expérience du PvP ne se voyait pas. Limite connue : ce qui arrive entre la
dernière visite et la fermeture de la saison reste dans la partie, sans être compté.

## La triche au ×10

Deux joueurs complices peuvent se battre pour leurs héros. Depuis la réponse 1, un complice seul rapporte
moins que quatre attaques honnêtes par jour. Mesuré sur huit mondes avec les
vrais duels du moteur, jour par jour du palier 6 à la fin ; chaque camp a l'armée d'un grand pilleur :

| Qui                                                            | Expérience, en part du chemin vers le niveau 30 | Niveau 30                                   |
| -------------------------------------------------------------- | ----------------------------------------------- | ------------------------------------------- |
| Un complice perd exprès 3 attaques par jour : le garde         | 58 à 63 % (145 à 157 % avant la réponse 1)      | jamais (21 ou 22)                           |
| Deux complices                                                 | 116 à 126 %                                     | jour 25 ou 26                               |
| Trois complices                                                | 175 à 188 %                                     | jour 20 ou 21                               |
| Cinq complices                                                 | 291 à 314 %                                     | jour 16 ou 17                               |
| Trois victoires de justesse par jour : l'attaquant             | 62 à 68 %                                       | jamais (22 ou 23)                           |
| Un complice, les deux rôles, le garde dévoré par un Légendaire | un Légendaire au plus haut                      | jour 23 ou 24 (19 ou 20 avant la réponse 1) |
| Joueur honnête, 4 victoires de justesse par jour               | 82 à 91 %, plus ses combats du jeu              | niveau 29 ou 30 à la fin                    |
| Joueur honnête, 8 victoires de justesse par jour               | 164 à 181 %                                     | jour 19 ou 20                               |

- **Ce qui freine** : le palier 6, trois attaques par jour et par cible (comptées chez l'attaquant seulement),
  une cible d'au moins la moitié de sa puissance, l'expérience comptée sur des unités vraiment tuées, le
  plafond de 30 % de sa propre force, une vraie attaque pour le ×10, et une seule défense par jour et par
  espèce à ×10.
- **Ce qui ne freine pas une défaite voulue** : le bouclier et le repos de la cible ne viennent qu'après une
  attaque gagnée ; l'énergie et les pertes sont pour le complice seul ; chaque complice de plus apporte sa
  première défense du jour. La
  détection (`cheat.ts`) ne juge que des pillages gagnés avec un butin : une défaite n'en laisse aucun. Il ne
  reste que le signalement « même adresse ».
- **Le repas répété, accepté** (réponse 3) : monter un petit héros du niveau 1 au niveau 3 demande 8 440 d'expérience, et le dévorer
  rend un niveau. En combattant, un niveau en demande 8 840 dès le niveau 12, et 16 320 pour le dernier : sur
  tout le chemin vers le niveau 30, 25 % d'expérience de moins. C'est aussi par là que l'expérience d'un héros
  qui garde la cellule passe à un Légendaire, qui ne peut pas la garder.
- **Le Léviathan** : on peut le réattaquer sans repos après une défaite, mais une défaite n'apprend plus rien et
  un seul par jour apprend (réponse 2).

## Choix de Claude, à confirmer par le propriétaire

- « Retombe à 0 » : le dévoré repart du **niveau 1**, le plus bas du jeu.
- Le tiers est arrondi vers le bas ; un repas qui ne donnerait aucun niveau est refusé, avec sa raison.
- Un héros parti en sortie ne mange pas et n'est pas mangé.
- Une défaite donne l'expérience des seules unités tuées.
- Les essences d'un héros déjà à cinq étoiles s'accumulent sans servir. Avant, elles finissaient en
  ambre. Les y ramener est possible, mais donnerait plus d'ambre à tous : à décider.
- Le ×10 baisse seulement quand l'attaque est moins de la moitié de la défense.
- Tous les chiffres des tableaux, et les +30 % par étoile.
- Les briques d'une recherche passent de 580 à **590** : sans cela, la fin de saison avançait d'un jour
  dans deux mondes sur huit (« Garde le jour 23 », ADR 0141).
- Le Symbiosome à 1 % par niveau, et les deux réglages du tournoi.
- Le mouvement d'un héros compte 175 % de sa force au lieu de 50 % (`movementPercent`), pour garder les
  −85 % de trajet d'un Ichtyosaure au plus haut (ADR 0145).
- Un Léviathan qui n'a rien appris à aucun héros laisse la leçon du jour au suivant ; une chasse compte pour
  le jour de son retour.

### À l'écran

Acceptés le 24/12/2026 (« Les planches me vont »), parce que la planche les montrait :

- **La force est un nombre**, pas un pour cent. Le bonus d'une place est arrondi au pour cent à l'écran : sur un petit
  héros, une étoile aurait affiché « +1 %, puis +1 % ». Le bonus de la place s'ajoute quand il change : celui
  que l'équipe montrera, recherches, Symbiosome et plafond de 25 % compris (`slotBonusWith`).
- **Une étoile se prend en un appui**, sans confirmer : son prix et son effet sont écrits au-dessus du bouton.
  Seul le repas, qui retire quelque chose, demande une confirmation.
- Le portrait est plus petit sur la fiche d'un héros qui grandit, pour que l'étoile soit visible sans défiler
  sur un téléphone de 375 × 667.
- Un héros trop jeune pour nourrir reste dans la liste, et dit à partir de quel niveau il le peut.

Encore à confirmer, parce que la planche ne les montrait pas :

- **L'ambre reste cachée jusqu'au palier 4** (F-03), qui ouvre ce qu'elle paie. Elle ne se perd pas : le tuto
  de ce palier dit que celle des coffres déjà ouverts compte, et la jauge la montre. Les étoiles d'un héros,
  la jauge d'essences vers une étoile et le plus haut niveau (« 1/30 ») restent cachés jusque-là, eux aussi ;
  les essences d'un héros à trouver gardent leur compte, qui sert à le former.
- « Dévorer » n'apparaît pas sur un héros commun, qui n'a personne à dévorer. Sinon il reste, éteint, avec sa
  raison : aucun héros moins rare, ou le héros est en route.
- Un niveau gagné en combattant se lit dans le rapport, sans fête ni son : il arrive pendant l'absence.
- Un héros placé n'annonce que le gain de sa place. Au plafond de 25 %, une étoile ne change plus que la force,
  et seule la force est annoncée.

## Conséquences

- Les bornes d'équilibre ne changent pas (ADR 0142). Les mesures sont au journal d'équilibrage,
  « Les héros montent en combattant ».
- Au début de la saison, un héros pèse peu (1 à 6 % avec son bonus propre) : son effet vient avec le jeu.
- Aucun robot ne se bat contre de vrais joueurs : le grand combattant est un essai, avec des duels
  fabriqués. La part du PvP sera à relire avec les vraies mesures.
- Un joueur qui monte Férocité et néglige Toxines peut voir un héros Rare au plus haut peser jusqu'à 25 %,
  parce que le reste de son armée est plus faible. Accepté (réponse 4).
- Aucun robot ne dévore pendant une saison : l'effet du repas sur l'équilibre n'est pas mesuré.
- `core` a une seconde entrée, `@o27/core/hero-page` : ce que seule la page des héros lit (aperçu d'un repas,
  refus, chances des coffres). Par l'entrée commune, ce code partait au premier chargement.
- Les composants et les styles de l'écran arrivent avec la page des héros ou le rapport. Mesuré sur le code
  réuni, avec l'envoi des troupes (ADR 0174) et la carte (ADR 0169) : le premier chargement pèse 372,8 Ko de
  code, sous le plafond de 375 Ko (F-15), et 18,9 Ko de styles, sous le plafond de 20 Ko. Il reste 2,2 Ko :
  sortir les textes du premier chargement est le chantier de l'ADR 0152, décision 8.
