# Le tournoi des APEX — conception (BP-05)

Date : 2026-12-15 · État : **décisions du propriétaire intégrées (ADR 0111, décisions 1 à 13)** ;
les choix de Claude sont marqués et listés à la partie 15 · Décisions : ADR 0111, ADR 0106 et
0108 (l'APEX pour les assidus), ADR 0018 et règle `B-25` (aucun hasard dans un combat) · Plan :
`docs/plans/2026-12-14-batiments-et-progression.md`, lot BP-05 · Branche : `tournoi-des-apex`

Comment la lire :

- Seules les phrases **entre guillemets présentées comme écrites par le propriétaire** sont de
  lui, mot pour mot (ADR 0111). Tout le reste est de Claude.
- Ce que le propriétaire n'a pas tranché et que Claude a dû choisir est marqué **Choix de
  Claude**. Ces choix sont repris ensemble à la partie 15 : le propriétaire peut les changer.
- Les fichiers cités ont été relus au commit `fc3f43da`. Les chiffres sont dans
  `packages/data/src/tournament.ts` ; l'agent `equilibrage` les a réglés avec les robots (règle
  `B-24`, PR 3 : journal d'équilibrage du 15/12/2026, cibles dans
  `packages/bots/src/tournoi.test.ts`).
- Les tests annoncés pour le moteur, le serveur et la base sont écrits (partie 13). Ceux de la
  base (`supabase/tests/acces.sql`) tournent dans la CI, sur une base vide.

## 0. En bref

À la fermeture du monde, à la fin du jour 27, tous les APEX du monde entrent ensemble dans le
tournoi, avec l'armée de leur partie figée. Chaque APEX rencontre chaque autre APEX une fois. Une
rencontre se joue en deux combats, l'un attaque puis l'autre, et rapporte trois points. L'APEX
combat avec lui-même (une unité), ses cellules filles et son héros (une unité lui aussi). Rien n'est tiré au sort, et rien n'est perdu dans la partie.

Le score d'une alliance est la somme des points de ses APEX. L'alliance au plus grand score gagne
le monde. Elle entre au Hall of Fame avec ses APEX, à côté du meilleur APEX du tournoi. Le Hall of
Fame reste pour toujours dans le journal, la dernière saison en tête. Tant que le monde a moins
de 50 joueurs humains, les organismes simulés sortis des eaux jouent aussi, sans compter pour une
alliance. Le podium de la saison ne change pas.

Le cœur technique : une rencontre est une fonction pure de deux entrées (les armées figées). Le
moteur la calcule de la même façon partout. Le serveur garde les entrées avec les parties figées
de la fermeture, et le classement d'un monde se déduit de leur liste.

## 1. Ce que le propriétaire a décidé

Le cahier du 14/12/2026, mot pour mot :

> « on organise un tournois entre les APEX des joueurs pour faire gagner à une alliance le server.
> Celle qui à les meilleurs score dans ces tournois de combats automatiques, gagnent le server et
> seront dans le HALL OF FAME du journal et du journal du prochain server. »

Ses réponses du 15/12 (ADR 0111). Les questions étaient de Claude ; ce qui est entre guillemets
est de lui :

- Tous contre tous : « oui, apex + troupes + héros ». Le tournoi le jour 27 seulement : « oui ».
  Le score d'une alliance, la somme de ses APEX : « oui ». L'armée figée à l'entrée : « oui ».
- **Entrée** (17C, tous ensemble à la fermeture) : « oui ».
- **Une rencontre** (18) : « Alors, on fait le combat 1, attaque sur défense, qui gagne ? 1 point
  pour le gagnant, puis inversion, remise à 0 des troupes (celle qui étaient lors de
  l'inscription) défense attaque, 1 point pour le victorieux, puis 1 point pour celui qui a le
  plus de troupes restantes les deux combats effetués. Ce qui veut dire qu'il n'y aura pas
  d'égalité. Soit c'est 2/1 ou 3/0 etc etc, ca va c'est clair ? »
- **Le départage** (19) : « Besoin de répondre avec ma réponse 18 ? Je n'y vois pas l'intéret ».
- **Les organismes simulés** (20) : « Dans l'idée oui pour l'instant. S'il y a plus de joueurs (50
  mini) alors non. et ça ne compte pour les les alliances. »
- **Un serveur est un monde** (21A) : « oui ». **L'alliance qui compte** (22A) : « Oui, celle
  dont l'APEX est le membre de l'alliance. »
- **Le héros** (23B, une unité à lui) : « oui, un peu comme le chien de compagnie de l'homme, il
  ajoute des dégats des stats et des bonus ».
- **Les pertes** (24A) : « Non rien. »
- **Le Hall of Fame** : l'alliance gagnante avec ses APEX et le meilleur APEX (25A) : « oui » ;
  pour toujours, la dernière saison en tête (26B) : « oui ». Les armées figées effacées 30 jours
  après la fin de la saison, le Hall of Fame restant (28A) : « oui ».
- **Le podium de la saison** (27B) : il ne change pas ; le Hall of Fame s'ajoute à côté
  (ADR 0111, décision 13).

Le départage de deux totaux égaux est un choix de Claude, inscrit à l'ADR 0111 (décision 8).

## 2. Ce qui existe aujourd'hui (relu dans le code)

**Un serveur, c'est un monde** (21A). Un monde a 500 places (`BALANCE.world.organisms`) ; le
501e joueur d'une saison ouvre le monde suivant (`prendre_place`, migration
`20261130000005_un_monde_de_500_places.sql`, ADR 0022). Les six bannières (`BANNER_IDS`) existent
dans chaque monde ; un organisme simulé reçoit la sienne par `bannerOf(worldSeed, slot)`
(`packages/core/src/banners.ts`). Deux mondes ne communiquent jamais (ADR 0023). « Le serveur
suivant » est la saison suivante.

**L'APEX** (`packages/core/src/apex.ts`) : quatorze organites au niveau 20, la dernière zone,
puis 24 h de sortie des eaux (`leaveWater`). À la fin (`apexLand`), l'état garde
`apex: { endsAt, place }` avec `place > 0`, et la lignée vient des gènes (`apexLineage`, neuf
lignées, sans hasard).

**Les organismes simulés sortis des eaux** : `BALANCE.apex.simulated = { firstDay: 25, perDay: 12 }`
(`arrivalOf`) : un toutes les deux heures à partir du jour 25, soit 36 à la fermeture, moins les
places tenues par des humains. Leur force suit les courbes de `BALANCE.rivals` (`rivalStats`).

**Le combat sans hasard** (`resolveDuel`, `packages/core/src/versus.ts`) : la force de
l'attaquant (ses cellules, puis `modifierPercent(state, "attack")`) contre la garde du défenseur
(`defenseParts` : cellules, membrane et Paroi, bonus de défense) ; il faut être plus fort, **à
égalité la garde tient** (`raidWins`) ; chaque camp perd d'autant moins qu'il était fort
(`combatLossPercent`, `takeLosses`, `spared`). Le contre des 27 chemins change la valeur d'une
cellule de branche selon les branches d'en face (`counterPercent`).

**Le héros est celui du joueur** (`packages/core/src/heroes.ts`), venu de ses coffres : celui placé à
l'attaque, sinon celui qui garde la cellule. Sa force (`heroPower`), ses bonus (`heroPercent`), et ce
que le Symbiosome, sa maison, ajoute à l'attaque (`heroHousePercent`). Depuis l'ADR 0170 (23/12/2026) ;
avant, c'était le compagnon.

**La puissance de la cellule** (`cellPower`, `packages/core/src/power.ts`) : organites, mutations,
évolutions, zone. Chez deux APEX, seuls les mutations et les évolutions diffèrent.

**La fin de saison** : `F = début + 27 × 24 h`. Après `F`, chaque requête fige un lot de parties
(`packages/server/src/freeze.ts`, `frozenRow`, table `fins_de_saison`), puis compte un monde
(`worldTally`, `packages/core/src/season-podium.ts` ; `packages/server/src/podium.ts`). Le podium
classe les bannières par la puissance de leurs membres humains (`bannerKey`) : **cela ne change
pas** (27B). La table `podiums` survit à l'effacement des saisons.

**Le Hall of Fame n'existe pas encore.**

## 3. Ce que voit et vit le joueur

Les phrases d'écran sont des exemples ; les textes iront dans `packages/data` (français et
anglais) et suivront la charte (règles G-01 à G-59).

1. **Jours 25 à 27.** L'APEX lit sur sa fiche : « Le tournoi des APEX se joue à la fermeture. Votre
   armée, votre héros et votre APEX y entreront tels qu'ils seront à ce moment-là. » Il a jusque-là
   pour faire naître des cellules et soigner son héros. Le journal annonce le tournoi.
2. **La fermeture (`F`).** Tous les APEX du monde entrent ensemble. Le tournoi est calculé avec le
   compte du monde, en même temps que le classement de la saison.
3. **La semaine de la fermeture.** La page du tournoi montre le classement des bannières, celui
   des APEX (points, rencontres gagnées), et les rencontres du joueur, une par adversaire : les
   deux combats, les troupes restantes, les trois points. Le journal met le vainqueur à la une :
   « Abysses gagne le monde 1 : 214 points, 9 APEX. Meilleur APEX : Tyrannosaure de Velum,
   61 points. » Le podium de la saison est inchangé ; le Hall of Fame s'affiche à côté.
4. **La saison suivante, et toutes les autres.** Le journal a une rubrique « Hall of Fame », la
   dernière saison en tête. Le journal s'ouvre au palier 9 : avant, le Hall of Fame se lit à côté
   du podium de la saison passée.
5. **Ce que le tournoi ne fait pas.** Il ne coûte rien à la partie (24A) et ne donne aucune
   ressource : la saison est finie.

## 4. Le modèle

### 4.1 L'entrée : ce qui est figé

L'entrée d'un APEX humain est faite par le moteur (`tournamentEntry`) depuis sa partie figée à la
fermeture. Une partie qui n'a pas pris pied sur la terre ferme n'a pas d'entrée.

| Champ            | Ce que c'est                                                                       |
| ---------------- | ---------------------------------------------------------------------------------- |
| `slot`, `name`   | sa place et le nom de son espèce (fabriqué par le jeu)                             |
| `lineage`        | sa lignée (`apexLineage`)                                                          |
| `banner`         | sa bannière à la fermeture, ou `null` sans alliance (22A)                          |
| `human`          | vrai pour un joueur, faux pour un organisme simulé                                 |
| `landedAt`       | l'instant où il a pris pied sur la terre ferme                                     |
| `troops`         | toutes ses cellules filles, à la maison et en route, comme `troopPower`            |
| `paths`          | ses branches des 27 chemins (`chosenPaths`)                                        |
| `attackPercent`  | `modifierPercent(state, "attack")` : Noyau, lignée, évolutions, héros, Symbiosome… |
| `defensePercent` | `modifierPercent(state, "defense")`                                                |
| `lossesPercent`  | `modifierPercent(state, "losses")` : ce qui épargne des cellules, comme `spared`   |
| `wall`           | la membrane et la Paroi (`defenseParts(state).wall`)                               |
| `apex`           | l'attaque et la défense de l'unité APEX (partie 5)                                 |
| `hero`           | l'attaque et la défense du héros, ou `null` sans héros placé (partie 6)            |

Les cellules en formation ne sont pas nées et ne comptent pas. Les voisins de la bannière et les
renforts non plus : chaque APEX combat avec sa propre armée.

### 4.2 Où c'est gardé

Rien ne change dans la partie : **pas de champ nouveau, pas de version de sauvegarde nouvelle**.
L'entrée est faite au même moment que le résultat de la saison, dans `frozenRow`
(`packages/server/src/freeze.ts`), et gardée avec la partie figée. Les organismes simulés ne sont
gardés nulle part : leur entrée vient des courbes de `data` (partie 9, règle `B-26`).

**La migration (PR 2)**, datée après toutes les autres, sans chiffre d'équilibrage (règles `B-03`,
`B-11`) :

- **`fins_de_saison`** reçoit une colonne `tournoi jsonb` (l'entrée, nulle pour un non-APEX),
  écrite par `ecrire_lot_fige` dans le même appel que la partie figée (règle `B-06`). Elle part
  avec la ligne, 30 jours après la fin de la saison (28A), et avec le compte du joueur (règle
  `C-09`). `ecrire_lot_fige` garde ses paramètres ; le champ nouveau est facultatif dans chaque
  ligne, pour le serveur déjà en ligne (règle `C-16`).
- **`monde_a_compter`** rend aussi l'entrée de chaque partie figée du monde et les places de tous
  ses humains, figés ou mis de côté (au plus la taille d'un monde, règles `B-12`, `B-14`). Sans
  ces places, le serveur ne compte pas le monde : il attend la requête suivante.
- **`clotures_monde`** reçoit une colonne `tournoi jsonb` : le classement du monde (APEX et
  alliances, sans instant ni entrée, et les places des humains pour refaire les mêmes
  participants), écrit par `ecrire_monde_compte` dans la même instruction que son compte. Il part
  avec la ligne du monde, 30 jours après la fin de la saison. `ecrire_monde_compte` reçoit le
  tournoi dans un paramètre de plus, nul par défaut (règle `C-16`).
- **`palmares`** : une ligne par saison et par monde, écrite par `ecrire_monde_compte` dans le
  même appel que le compte du monde. Elle garde la bannière gagnante, ses points, ses APEX humains
  (nom d'espèce, lignée, points, rencontres gagnées, rang), le meilleur APEX, les nombres d'APEX
  humains et simulés (`tournamentFame`), et la mesure (`tournamentMeasure`, partie 12).
  **Aucun identifiant de joueur** (règle `C-09`). Comme `podiums`, elle ne part pas avec la saison
  (26B) ; sa règle de garde est écrite dans la migration (règle `B-13`) : une ligne par monde et
  par saison, jamais plus.
- **`palmares_apex`** (ADR 0228) : à quel compte est chaque APEX humain d'une ligne de `palmares`, pour y ajouter son nom
  choisi à la lecture. Fermée à tous ; elle part avec le compte ou avec la ligne.
- RLS et droits retirés sur toute table nouvelle ; fonctions fermées (`search_path` vide, droit
  d'appel au seul rôle du serveur) ; plan d'exécution joint pour chaque lecture nouvelle (règles
  `B-09`, `B-10`, `B-12`).

## 5. L'APEX comme unité

L'APEX est « une unité à part entière » (ADR 0111, décision 2). Elle se calcule depuis l'existant
(`apexUnit`) :

```
base         = cellPower(state)              // organites, mutations, évolutions, zone
apex.attack  = floor(base × lignée.attackPercent / 100)
apex.defense = floor(base × lignée.defensePercent / 100)
```

- **Choix de Claude :** la base est la puissance de la cellule. Tous les APEX ont leurs organites
  au niveau 20 et la dernière zone ; ce qui les distingue, ce sont les mutations et les
  évolutions.
- **Choix de Claude :** chaque lignée a sa part d'attaque et de défense (`TOURNAMENT.lineages`) ;
  le schéma impose **la même valeur pour toutes**, un point de défense comptant 3 points
  d'attaque (`defenseWeightPercent`) : à l'APEX, une armée frappe environ trois fois plus fort
  qu'elle ne tient, la défense est rare (3,5 jusqu'au 19/12/2026, voir le journal d'équilibrage). Aucune lignée n'est meilleure : le Tyrannosaure
  frappe, l'Ankylosaure tient, le Ptérosaure est entre les deux, et la meilleure change d'une
  armée à l'autre (journal d'équilibrage, BP-05).
- L'unité s'ajoute à l'armée avant les pourcentages : les bonus la renforcent comme les cellules.
  Elle n'a pas de branche : le contre des 27 chemins ne la touche pas. Elle ne meurt pas et ne
  compte pas dans les troupes restantes.

## 6. Le héros comme unité

« un peu comme le chien de compagnie de l'homme, il ajoute des dégats des stats et des bonus »
(23B). Le héros garde ses **bonus** (ses pourcentages, déjà dans `attackPercent` et
`defensePercent`) et devient en plus une **unité**, avec ses dégâts (attaque) et ses statistiques
(défense) (`tournamentLead`) :

```
part         = force du héros × hero.armyPpmPerPowerTenth + niveau du Symbiosome × hero.armyPpmPerSymbiosomeLevel
base         = floor(force de l'armée × part / 1 000 000)
base         = au plus hero.maxApexPercent % de l'unité APEX, et ce que laissent les 25 % des héros
hero.attack  = floor(base × rôle.attackPercent / 100)
hero.defense = floor(base × rôle.defensePercent / 100)
```

- **Choix de Claude :** la force vient de ce qui existe : celle du héros (niveau, étoiles) et le Symbiosome qui
  l'accueille, en part de l'armée du joueur (ADR 0173).
- **Choix de Claude :** son rôle règle le partage, 60/40 pour un héros d'attaque, 40/60 en défense,
  moitié-moitié pour les autres.
- **Les deux héros en place, jamais plus de 25 % de l'armée, sans l'APEX** (ADR 0145, ADR 0170) : bonus
  et unité comptés ensemble. L'unité entre d'abord, puis le bonus du héros qui mène, tant qu'il tient
  encore sous ce plafond (`tournamentLead`, `packages/core/src/tournament-units.ts`).
- Pas de héros placé : pas d'unité ni de bonus. Comme l'APEX, le héros ne meurt pas et ne compte pas
  dans les troupes restantes.

## 7. Une rencontre : deux combats, trois points

Décision 7 de l'ADR 0111. `tournamentMeeting(a, b)` :

1. **Premier combat** : A attaque, B défend. 1 point au vainqueur.
2. **Second combat** : les deux armées repartent de leur entrée, les rôles s'inversent. 1 point au
   vainqueur.
3. **Troisième point** : à celui à qui il reste le plus de troupes, les deux combats additionnés.

Un combat se joue comme dans le jeu :

- la force de l'attaquant : la valeur à l'attaque de ses cellules contre les branches d'en face,
  plus l'attaque de son APEX et de son héros, le tout multiplié par `(100 + attackPercent) / 100` ;
- la garde du défenseur : la valeur en défense de ses cellules contre les branches d'en face, plus
  `wall` et la défense de son APEX et de son héros, le tout multiplié par
  `(100 + defensePercent) / 100` ;
- il faut être plus fort ; à égalité, la garde tient (`raidWins`) : un combat a toujours un
  vainqueur ;
- les pertes, comme dans le jeu : `combatLossPercent` (les chiffres de `BALANCE.rivals.combat`),
  `takeLosses` (l'attaquant garde toujours une cellule), puis `lossesPercent` comme `spared`.

**Choix de Claude :**

- **Pas de bonus de « sorte de proie »** : un APEX n'est pas une proie. Une cellule vaut sa
  puissance, ou le contre de sa branche.
- **« Les troupes restantes » se comptent en valeur**, comme le classement « Troupes » du jeu :
  chaque cellule restante vaut sa puissance plus sa défense. Compter les cellules une par une
  donnerait le point à l'armée de mille petites cellules contre celle de trois cents grandes.
- **Si les troupes restantes sont exactement égales** (deux armées sans cellules, par exemple), le
  troisième point va au premier sorti des eaux, puis à la plus petite place. Une rencontre finit
  donc toujours à 3–0 ou 2–1.
- Le tournoi ne touche pas la partie (24A) : les pertes ne servent qu'à compter le troisième
  point.

Une rencontre ne dépend que des deux entrées : `tournamentMeeting(b, a)` est le miroir de
`tournamentMeeting(a, b)`. Le moment n'y entre pas.

## 8. Le classement d'un monde, et le départage

`worldTournament(...)` fait toutes les rencontres du monde et range les APEX :

1. le plus de points ;
2. à égalité, **celui qui a gagné leur rencontre** (2 points ou plus) ;
3. puis **le premier sorti des eaux** ;
4. puis **la plus petite place dans l'océan**.

C'est le choix de Claude inscrit à l'ADR 0111 (décision 8). **Choix de Claude, pour l'appliquer à
trois ex aequo ou plus** (le « qui a gagné leur rencontre » peut tourner en rond : A bat B, B bat
C, C bat A) : on compte, parmi les seuls ex aequo, les rencontres que chacun a gagnées contre les
autres ; à deux, c'est exactement leur rencontre. Puis le premier sorti des eaux, puis la place.
Deux APEX n'ont jamais le même rang.

**Le meilleur APEX du tournoi** est le premier humain du classement. **Choix de Claude :** un
organisme simulé peut être devant au classement, mais il n'entre pas au Hall of Fame : ce n'est
pas un joueur.

**Le coût.** Au plus 536 APEX (500 humains et 36 simulés), soit 143 380 rencontres. Le moteur
prépare chaque APEX une fois (sa valeur contre chaque jeu de branches, ses troupes restantes pour
chaque pourcentage de pertes) : une rencontre coûte alors quelques comparaisons. Ces mémoires
sont propres à chaque APEX, ne vivent que le temps du calcul d'un monde, gardent au plus quatre
valeurs par adversaire (sa force, sa garde, ses restes en attaque et en défense) et donnent le
même résultat qu'une rencontre calculée à neuf (un test le vérifie, règle `B-30`). `takeLosses`
passe en temps borné (il retirait les cellules une à une) avec le même résultat, prouvé par un
test de propriété (règle `B-22`). Mesuré dans les tests (PR 1) : un monde de 500 APEX humains,
124 750 rencontres, se compte en environ 0,65 seconde ; un test le joue à chaque passage.

## 9. Les organismes simulés

Décision 9 de l'ADR 0111 : ils jouent **tant que le monde a moins de 50 joueurs humains**
(`TOURNAMENT.simulated.belowHumans`), tous les humains du monde comptés, APEX ou non. Leurs points
ne comptent pour aucune alliance.

Leur entrée vient des courbes de `data`, sans état (règle `B-26`) :

- ceux qui ont pris pied avant la fermeture (`simulatedLandingAt`), sur une place qu'aucun humain
  ne tient : 36 dans un monde sans humain (douze par jour, des jours 25 à 27) ;
- leur armée : des cellules d'une seule sorte (`TOURNAMENT.simulated.troop`, sans branche, du plus haut
  niveau, comme celles des joueurs en fin de saison, ADR 0197),
  autant que leur garde au jour 27 (`rivalStats`, dans la dernière zone) le permet, multipliée par
  `armyPercent` ;
- leur unité APEX : une part (`unitPercent`) de leur attaque et de leur garde au jour 27 ;
- pas de héros, pas de bonus, pas de branche ;
- leur nom et leur bannière sont ceux de leur place ; leur lignée est tirée de la graine du monde
  (le hasard semé dit qui ils sont, jamais qui gagne, règle `B-25`).

Tous ces points sont des **choix de Claude** ; les chiffres sont réglés pour que les simulés se
placent au milieu des APEX humains mesurés par les robots.

## 10. Les alliances et les APEX sans alliance

- Le score d'une bannière est la somme des points de ses APEX humains (décision 4). Ce sont les
  APEX dont elle était l'alliance à la fermeture (22A).
- **Choix de Claude, le départage de deux bannières** : la somme des points, puis la bannière qui
  a l'APEX le mieux classé. Deux APEX n'ont jamais le même rang : il n'en faut pas davantage.
- Une bannière sans APEX humain n'est pas classée. Si aucune ne l'est, personne ne gagne le monde
  et le Hall of Fame le dit : « Aucune alliance n'a gagné le monde 2 cette saison ».
- Un APEX sans alliance a ses points, son rang et ses rencontres ; il ne fait gagner personne et
  peut être le meilleur APEX du Hall of Fame.

## 11. Le Hall of Fame et le podium

- **Qui y entre** (25A) : la bannière gagnante de chaque monde, avec ses APEX humains et leurs
  points, et le meilleur APEX du tournoi.
- **Combien de temps** (26B) : pour toujours. Table `palmares` (partie 4.2).
- **Comment il arrive au journal** : le serveur lit le Hall of Fame (`lire_palmares`, migration
  `20261215000006`, lue par l'index `palmares_recents`) au plus une fois par minute et par instance,
  pour tous les mondes (`HALL_OF_FAME_MS`, `packages/server/src/season.ts`), et le joint à la foule
  de chaque visite, dans un champ facultatif (`crowd.hallOfFame`) ; un appareil d'avant l'ignore
  (règle `C-16`). Une panne garde le dernier connu ; il ne part jamais avec une partie qu'on fige.
  Le moteur le relit (`readHallOfFame`, règle `C-01`) et l'interface le lit par
  `hallOfFame(state)`. La Gazette le montre dans sa rubrique, la dernière saison en tête, puis les
  mondes dans l'ordre : au plus vingt lignes (`HALL_OF_FAME_LINES`) et cinq APEX de la bannière
  gagnante par ligne (`HALL_OF_FAME_MEMBERS`). Une ligne :
  `{ seasonStart, world, winner: { banner, points, apexes, members } | null, champion }`, où
  `apexes` compte tous les APEX humains de la bannière et `members` (comme `champion`, nul sans
  APEX humain) est `{ name, species, lineage, banner, points, won, rank }` ; `species`, le nom d'espèce, est absent sans nom
  choisi (ADR 0228). Ni identifiant, ni place, ni
  instant d'un joueur (règle `C-09`).
- **Le podium de la saison ne change pas** (27B, décision 13) : il classe toujours les alliances
  par la puissance de leurs membres (`bannerKey`). Le Hall of Fame s'affiche à côté.
- **Ce que lit l'appareil** : la page du tournoi est servie après la fermeture, avec le podium.
  Le chemin `tournoi` (PR 2, limite de débit du podium) rend le classement du monde du joueur et
  ses rencontres, refaites par le moteur depuis les entrées gardées (`apexMeetings`, le coût d'un
  seul APEX). Il ne rend jamais l'entrée d'un autre humain, seulement les chiffres des combats
  (règle `B-18`), et aucun identifiant de compte (règle `C-09`). Sa réponse :
  `{ status: "done", tournament }`, où `tournament` est nul avant la fermeture ou sans partie
  dans la clôture ; `{ world, counted: false }` tant que le monde se compte ; sinon `{ world,
counted: true, simulated, standings, banners, hallOfFame, me, army, meetings }`. Chaque rencontre :
  l'adversaire, les points et les troupes restantes des deux camps, et les deux combats (le
  premier, le joueur attaque ; le second, il défend) avec la force, la garde et s'il l'a gagné ;
  enfin le troisième point, dit par le serveur et pris du moteur : `third: { mine, by }`, où
  `mine` dit s'il va au joueur et `by` pourquoi (`left` : ses troupes restantes valent plus ;
  `landing` : égalité, sorti des eaux le premier ; `slot` : même heure, plus petite place).
  L'écran ne le recalcule pas (règles `F-01`, `B-03`). `hallOfFame` est le Hall of Fame du
  monde, `{ winner: { banner, points, members } | null, champion, apexes: { humans, simulated } }`,
  relu par `readTournamentFame` au serveur comme sur l'appareil ; nul s'il est illisible.
  `army` est l'armée figée **du joueur seul**, à dessiner (ADR 0116 : « quand un APEX est dans
  l'armée, les cellules filles deviennent 2x plus petites ») : `{ lineage, cells: [{ troop, rank,
count }], hero: { id } | null }`, faite par le moteur (`apexArmy`) depuis sa propre entrée.
  Les sortes présentes seulement, dans l'ordre des sortes ; `rank` est celui de la sorte dans
  `data`. `id` nomme le héros (`heroId` de l'entrée), sans nom dans une entrée écrite avant l'ADR 0170
  (règle `B-20`). `army` est nulle si le joueur n'est pas APEX ou si son entrée est illisible.
  Jamais l'armée d'un autre (règle `B-18`) ; rien d'autre que ce qui se dessine.
- **Fait à l'écran (PR 4)** : la page du tournoi sur l'écran de fermeture, avec le Hall of Fame
  du monde à côté du podium ; la rubrique « Hall of Fame » de la Gazette, la dernière saison en
  tête ; l'annonce du tournoi sur la fiche de l'APEX et au journal des APEX. Chaque APEX se
  montre par sa planche en grand et par son icône d'unité dans une liste (ADR 0116). Sous « Votre
  APEX », le bloc « Ce qui est entré au tournoi » dessine `army`, figée à la fermeture : l'APEX
  en unité, le héros (son médaillon, sauf dans une entrée d'avant l'ADR 0170), puis les
  cellules filles par sorte, deux fois plus petites (`TroopIcon`, `small`), chacune avec son
  nombre.
- **Pas encore fait** :
  - la une du journal la semaine de la fermeture (point 3 de la partie 3) : pendant la fermeture,
    le jeu montre l'écran de fermeture et la Gazette ne s'ouvre pas ; c'est cet écran qui
    montre le vainqueur, à côté du podium ;
  - avant le palier 9, le Hall of Fame à côté du podium de la saison passée (point 4) : aucun
    écran ne montre encore ce podium pendant la saison suivante. Il faudra le faire avec lui ;
  - l'armée de l'adversaire dans une rencontre : le serveur ne la rend jamais (règle `B-18`) ;
    une rencontre ne montre que des valeurs (force, garde, ce qui reste).

## 12. Les mesures (règles `C-17`, `B-24`)

Sans donnée personnelle, écrites avec le Hall of Fame (champ `mesure` de `palmares`, faite par
`tournamentMeasure`, une ligne par monde et pour toujours).

**Faites** :

- par monde : APEX humains et simulés, si les simulés ont joué, rencontres jouées, points du
  vainqueur et écart avec le deuxième, bannières qui ont marqué, APEX sans alliance ;
- par lignée : APEX et points, pour voir si une lignée écrase les autres ;
- les rencontres à 3–0 et à 2–1, et combien de troisièmes points se sont départagés à égalité.

**Reste à faire** (une PR à part, avec son test) :

- la part de l'unité APEX et du héros dans la force. Une ligne par APEX humain ne tient pas dans la borne de `mesure` (16 Ko pour 500
  APEX) : la mesure sera faite par monde (part moyenne) ;
- ces chiffres dans ceux de la saison du chemin `stats`, qui ne lit pas encore `palmares`.

Avec les robots (`packages/bots`, PR 3), notés au journal d'équilibrage : les points de chaque
profil quand il est APEX, la part de l'unité et du héros dans la force, la place des simulés, et
**la mesure du plan** : le temps mort après que tout est au rang 20, profil par profil (ADR 0109).

## 13. Les tests

Le test d'abord (règle `C-10`).

**Moteur et données (PR 1)**

- une rencontre : même résultat sur dix appels et pour toute graine du monde (règle `B-25`) ;
  `meeting(b, a)` est le miroir de `meeting(a, b)` (test de propriété) ; toujours 3–0 ou 2–1 ; à
  égalité de force et de garde, la garde tient ; les troupes restantes départagées sans hasard ;
- les unités : la même valeur pour toutes les lignées et la même somme pour tous les rôles
  du héros (tests de `data`) ; l'unité APEX grandit avec les mutations et les évolutions ; le
  héros avec sa force et le Symbiosome, sans dépasser l'APEX ; pas de héros placé, pas d'unité ;
- l'entrée : nulle sans APEX ; elle compte les cellules en route ; elle ne modifie pas la partie ;
- le classement : ne dépend pas de l'ordre des entrées (test de propriété) ; la somme des points
  vaut trois fois le nombre de rencontres ; deux APEX n'ont jamais le même rang ; le départage à
  deux et à trois ;
- les alliances : la somme de leurs APEX humains ; un simulé ou un APEX sans alliance ne compte
  pour aucune ; aucun vainqueur sans APEX humain dans une alliance ;
- le seuil : 49 humains, les simulés jouent ; 50, non ; jamais sur une place tenue ;
- `takeLosses` en temps borné donne exactement le résultat d'avant (test de propriété) ;
- le budget : un monde plein sous un plafond mesuré (règle `B-22`).

**Serveur et base (écrits : `packages/server/src/tournament.test.ts`, `freeze.test.ts`,
`podium.test.ts`, `hall-of-fame.test.ts`, `router-closing.test.ts`, et
`supabase/tests/acces.sql`, sections 8 septies bis et ter)**

- l'entrée est écrite avec la partie figée, dans le même appel ; écrite deux fois, elle ne change
  pas (règles `B-05`, `B-06`) ; un lot rejoué ne double rien ;
- le compte du monde écrit le Hall of Fame une fois ; il survit à l'effacement de la saison ; la
  saison suivante le lit ; les entrées partent 30 jours après la fin (règle `B-13`) ;
- la lecture du tournoi : schéma (règle `B-02`), limite de débit (règle `B-08`), un seul monde
  (règle `B-14`), aucune entrée d'un autre humain ni identifiant (règle `B-18`) ; tout ce qui
  vient de la base est refait champ par champ, un champ inconnu ne passe pas (règle `C-01`) ;
- le Hall of Fame des saisons passées : la dernière saison en tête, borné, lu par son index,
  gardé une minute ; une panne ne coûte pas la visite ;
- `acces.sql` : RLS et droits des tables, droits d'appel des fonctions (règles `B-09`, `B-10`) ;
  la migration se rejoue sur une base vide (règle `B-11`).

Le tournoi n'a **aucun ordre nouveau** : aucune ouverture dans la table de déblocage.

## 14. Le découpage

**Ce qui s'est passé** : le tournoi a d'abord été prévu en quatre PR, ci-dessous. Après un refus
du gardien, Claude a décidé de le garder d'un seul tenant : les quatre parties arrivent sur
`main` en **un seul lot**, relu en entier par le gardien (`chef-de-projet`), pour que le moteur,
la base, les chiffres et l'écran ne soient jamais en ligne les uns sans les autres. Les numéros
de PR cités dans ce document désignent ces parties.

1. **Données et moteur** — `backend-senior`. `packages/data/src/tournament.ts` (chiffres
   provisoires et leur schéma) ; `packages/core/src/tournament*.ts` : la rencontre, l'unité APEX,
   le héros, l'entrée, le classement d'un monde, les alliances, le seuil des simulés, le départage ;
   `takeLosses` en temps borné. Aucune base, aucun serveur.
2. **Base et serveur** — `backend-senior`. L'entrée dans `frozenRow` ; la migration ; le tournoi
   au compte du monde ; le Hall of Fame ; la lecture ; la foule qui porte le Hall of Fame.
3. **Équilibrage** — `equilibrage`. Les robots jouent le tournoi ; les chiffres sont réglés et
   notés au journal ; la mesure du temps mort.
4. **Interface** — `interface-senior`, avec la session de la charte pour le dessin de l'APEX et
   du héros en unités. La page du tournoi, la rencontre, la une et la rubrique du journal, le Hall
   of Fame à côté du podium ; maquettes montrées au propriétaire avant de coder.

Le lot doit être en ligne avant la fermeture de la première vraie saison, qui commence
début janvier 2027. Le podium ne change pas (27B) : aucune PR ne le touche.

## 15. Les choix de Claude, à montrer au propriétaire

1. L'unité APEX vient de la puissance de la cellule ; chaque lignée a sa part d'attaque et de
   défense, même valeur pour toutes, la défense comptant plus que l'attaque (partie 5).
2. L'unité du héros vient de sa force et du Symbiosome ; son rôle règle le partage (partie 6).
3. Les troupes restantes se comptent en valeur, pas une à une (partie 7).
4. Troupes restantes égales : le premier sorti des eaux, puis la plus petite place (partie 7).
5. Pas de bonus de « sorte de proie » dans le tournoi (partie 7).
6. Trois ex aequo ou plus : les rencontres gagnées entre eux seuls (partie 8).
7. Un organisme simulé n'entre jamais au Hall of Fame (partie 8).
8. L'entrée des simulés : une seule sorte de cellule, une part de leurs courbes pour l'unité, pas
   de héros ni de branche (partie 9).
9. Le départage de deux bannières : l'APEX le mieux classé (partie 10).
