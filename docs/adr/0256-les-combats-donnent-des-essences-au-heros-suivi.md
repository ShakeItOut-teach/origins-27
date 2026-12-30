# ADR 0256 — Les combats donnent des essences au héros que le joueur suit

Date : 2026-12-28 · État : acceptée pour les quatre gains (accord du propriétaire du 28/12/2026) ; les points marqués « choix de Claude, à
confirmer » le restent. Branche `essences-au-combat`, partie de `prochaine-version` (sauvegarde 49). La règle, le serveur, la mesure et
l'écran.
**Change en partie** l'ADR 0135 et l'ADR 0173 (les essences ne viennent plus des coffres seulement). **S'appuie** sur les ADR 0018 (combats sans
hasard), 0080 (l'ennemi nouveau), 0139 (l'écran des héros), 0145 (25 % de l'armée au plus) et 0249 (la rancune des Spécimens, une autre règle).

## Contexte

Les essences d'un héros ne venaient que des coffres. Le propriétaire, mot pour mot, le 28/12/2026 :

> « On doit donc augmenter le drop des essences. Par exemple attaquer un nouvel ennemi devrait en donner. / Se venger d'un attaquant pourrait en
> donner plus des idées ? »

Question posée ensuite : « Es-tu d'accord pour ces quatre gains, versés au héros que le joueur choisit de suivre ? » Sa réponse :

> « Oui aux essences et oui à « Finir » pour les troupes »

La seconde moitié de la phrase répond à une autre question, sur les troupes.

## Décision

| Combat                                      | Essences | Par jour |
| ------------------------------------------- | -------- | -------- |
| se venger d'un attaquant dans les 24 heures | 4        | 1 fois   |
| vaincre le Léviathan                        | 3        | 1 fois   |
| battre un ennemi nouveau                    | 2        | 2 fois   |
| repousser une attaque                       | 1        | 2 fois   |

1. **Tout va au héros que le joueur suit.** Aucun tirage au sort, rien par troupe tuée, rien entre amis.
2. **Jamais deux fois pour le même rival**, sauf la vengeance.
3. Les nombres vivent dans `packages/data/src/fight-essences.ts`. Le schéma refuse un gain plus fort que la vengeance.

## Les choix de Claude, tous à confirmer

**Le héros suivi**

- **Il se choisit et se change à tout moment**, sans attente ni perte : les essences déjà versées restent au héros d'avant. L'ordre est `followHero`.
- **Sans héros choisi, les essences attendent**, sans limite de temps. Au premier choix, tout est versé.
- **Un héros déjà trouvé peut être suivi** : ses essences paient ses étoiles (ADR 0173).
- **Rien de trop** : un héros reçoit au plus de quoi atteindre cinq étoiles. Le surplus attend. Un héros plein ne peut plus être choisi.
- **Un Mythique ne se suit pas.** Ses 500 essences et « jamais un Mythique par les essences » restent vrais. C'est une donnée, `highestRarity`.

**Ce qui compte**

- **Une vengeance** : attaquer et battre celui qui vous a attaqué, qu'il ait gagné ou perdu. L'attaque doit **partir** dans les 24 heures ; le retour peut
  être plus tard. Perdue, elle peut se retenter. Gagnée et payée, elle est soldée. Gagnée un jour où la vengeance du jour est déjà
  payée, elle ne paie pas et **reste due** : la reprendre le lendemain paie, si le départ tient encore dans les 24 heures. S'il attaque à nouveau pendant
  le trajet, cette attaque-là reste à venger. Ne compter que les attaques subies aurait vidé la règle : un joueur présent en
  subit moins d'une par saison, et en repousse 43.
- **Une seule règle dit si une vengeance paiera** : `revengeDue`, dans `core`, lue par l'écran et par le robot. Elle compte au jour du **retour**, comme le
  moteur, et tient la place du jour pour prise dès qu'une autre vengeance est en route. Ainsi, rien n'est promis qui ne sera payé, sauf au bord du jour : attraper la bulle
  ou un combat humain réglé en retard décale un retour.
- **Le rival se reconnaît à la marque prise au départ** : si sa place change de joueur ou si la foule est illisible au retour, c'est bien lui qui est soldé.
- **Un héros suivi puis dévoré retrouve de la place** : les essences qui attendaient lui sont versées aussitôt.
- **Une attaque repoussée** : une fois par rival et par saison. Celle d'un humain doit valoir au moins la moitié de la défense, le seuil des
  combats « égaux » qui existe déjà (`evenForcePercent`). Celle d'un Spécimen compte toujours : il ne triche pas.
- **Un ennemi nouveau** : la définition du jeu (ADR 0080), celle de l'accélérateur gagné. Le troisième du jour ne paie pas, et ne paiera plus.
- **Le Léviathan** : la chasse gagnée, à son retour. Repousser sa frappe ne compte pas.
- **Un même combat peut payer deux gains** : se venger d'un ennemi nouveau donne 6.
- **Le jour** est le jour de saison du combat ou du retour, à l'instant exact. Une absence rattrapée d'un coup donne la même chose que le temps vécu.

**L'ouverture : palier 8, jour 5** (table des déblocages, ordre `followHero`). L'ennemi nouveau n'est reconnu qu'au palier 7, déjà chargé ; le
palier 8 est le plus léger. Avant, rien n'est gagné, noté ni montré (B-23).

**La triche**

- **Amis** : aucun gain, d'aucun côté, et l'attaque n'ouvre pas de vengeance. La base répond si les deux joueurs ont été amis **à un moment de la
  saison** : rompre avant d'attaquer ne sert à rien. La réponse vient avec chaque attaque due (`attaques_dues`, champ `friends`), sans appel de plus (B-12). Le serveur la pose
  sur l'attaque avant le combat, et cette vengeance-là est soldée sans être payée.
- **Attaque vide pour se faire repousser** : sous la moitié de la défense, ni « repoussée », ni vengeance ouverte.
- **Complices qui ne sont pas amis** : accepté et borné. Deux complices qui s'attaquent chaque jour gagnent chacun la vengeance du jour, 4 essences,
  comme un joueur honnête qui se venge d'un Spécimen. Le reste ne paie qu'une fois par rival.

**Le rapport** garde les gains par source, le héros qui les a reçus et la part qui attend. **La mesure d'usage** (C-17) compte les essences par source
(`essences:revenge`…), celles qui attendent un choix (`essences:waiting`), les choix (`hero:followed`) et les héros formés par les combats
(`hero:byFights`), en totaux par saison, sans le joueur.

## L'écran (choix de Claude, à confirmer)

**Suivre un héros**

- **Un bouton « Suivre » sur la fiche du héros**, sous ses essences : c'est là qu'elles se lisent. Une fois touché, la coche et « Suivi »
  prennent sa place, même taille, et rien ne bouge, que le héros soit trouvé ou à trouver.
- **Pas de bouton pour arrêter de suivre** : en suivre un autre suffit. Aucune confirmation, puisque rien ne se perd.
- **L'écran répond tout de suite**, sans attendre le serveur. S'il refuse, « Suivre » revient avec « Choix refusé. Réessayez. » :
  à côté du bouton pour un héros trouvé, sous les boutons pour un héros à trouver. S'il est caché, la fiche défile jusqu'à lui. Si le héros s'est rempli sur un autre appareil, la fiche dit qu'il a de quoi gagner toutes ses étoiles.
- **Un point jaune quand des essences attendent** : sur la Cellule, la porte de la collection, puis « Suivre ». Celui du chemin s'éteint au toucher (`game/followWait.ts`) et ne
  revient que si d'autres essences arrivent. La phrase de la collection dit combien attendent ; après le choix elle nomme le héros, à la même place.
- **Les quatre gains et leur compte du jour ouvrent le « ? » de la fiche**, avant les icônes, jamais dessus. Le Léviathan n'y paraît qu'au palier qui ouvre sa chasse (9).
- **Un Mythique** n'a ni bouton ni gains : son « ? » dit qu'il se trouve dans les coffres. Un héros plein dit d'en suivre un autre.

**Les combats**

- **La fiche d'un rival à punir** dit « Vengeance : encore 5 h 00, +4 essences ». « D'ici 5 h 00 » se lisait comme une heure de la journée.
- **Le rapport d'une attaque reçue** propose « Se venger : +4 essences » et le temps qui reste. Il ouvre la fiche du rival sur la carte ; rien ne part sans choisir ses troupes.
  Rien n'est proposé quand `revengeDue` ne doit rien, ni contre un rival qu'on ne peut pas attaquer maintenant : hors de portée, allié, au repos,
  à l'abri, trop faible ou trop attaqué. Dès qu'il se rouvre, la vengeance se propose à nouveau, si les 24 heures ne sont pas passées.
- **Ami, pas ami, on ne sait pas** : l'écran le demande à la page des amis. Un ami : rien n'est promis. Page pas encore arrivée ou en panne : le temps
  seul, jamais le gain. **Limite acceptée** : être attaqué, devenir amis puis rompre dans les 24 heures laisse la promesse à l'écran, alors que le
  combat ne paie rien. L'appareil ne connaît pas les amitiés finies, et la perte est de 4 essences au plus.
- **Le rapport** les montre sous le butin en une ligne, comme le bilan des coffres (G-60) : le médaillon du héros, l'icône des essences, le total. Le « ? » nomme l'icône, qui
  ressemble à celle des cellules filles. **La carte courte**, écrite en mots, garde une ligne par gain : la raison s'y lit.
- **Sans héros suivi**, les deux disent « Essences en attente au Symbiosome », puis les gains : c'est une absence dite.
- **« Rival », jamais « ennemi »** (G-34), aussi pour l'accélérateur gagné contre un nouveau rival.
- **Le « ? » d'un héros dit aussi ce qui ne paie pas** : un rival déjà repoussé, et l'attaque d'une espèce humaine sous la moitié de la défense.
- **Un ami** : une phrase sur sa fiche, dans la page Amis et sur sa fiche de rival. Cette dernière demande la page des amis, au plus une fois toutes les 30 secondes.

**La fête sans coffre.** Un héros formé par les combats a la fête des coffres (ADR 0139), sans l'œuf, avec « Formé par vos combats », la croix et un seul bouton. Un toucher la calme ;
une fois posée et lue, un toucher la ferme (G-17). Elle attend que les autres fenêtres soient fermées, et vient au retour du joueur s'il était absent. À fêter : les héros de `formed`, dans la
sauvegarde, moins ceux déjà fêtés sur cet appareil. Un héros sorti d'un coffre n'y est jamais. Au premier passage de la saison sur un appareil, les héros déjà formés sont tenus pour fêtés.
**Limites** : la fête se revoit une fois sur un autre appareil qui connaissait déjà la partie ; si l'appareil ne peut plus écrire, elle revient une fois à chaque chargement de la page.

Sur l'appareil, deux clés (F-19) : `o27.suivre-vu.v1` et `o27.fetes-vues.v1`, chacune liée à la partie et à la saison. Deux gestes comptés de plus : `revengeGo` et `heroFormed`.

**L'essai** : `node scripts/essais/essences-au-combat.cjs <adresse> [dossier] [langue] [scène] [largeur]`, trente-cinq scènes dans un vrai navigateur, à 320, 375, 412 et 1280 px, et à 360 px pour le refus. Le jeu se lance avec
`VITE_SERVER=on` ; le serveur est imité, et le site en ligne est bloqué.

## Sauvegarde 51

`heroes.essences`, `avenges`, `friend` et `foe` (la marque du rival humain) sur une attaque en route, `essences` sur un rapport : tous facultatifs, écrits seulement s'ils
existent. Dans `heroes.essences`, `formed` liste les héros formés par les combats cette saison, un nom par héros au plus : la fête s'y lit, sans la deviner. Une partie
plus ancienne ne change que de numéro ; ces champs y sont ignorés.

**La 50 est celle du début sans attente** (ADR 0236), sortie avant. Un essai fait passer une partie 49 et une partie 50 en 51 (`save-essences.test.ts`). **L'ennemi nouveau attend le palier de
tous les accélérateurs** (`allBoostsOpen`, palier 7), et non celui de l'ordre `useBoost` : l'heure offerte l'ouvre dès le palier 1. S'y fier aurait donné l'accélérateur et noté les rivaux six
paliers trop tôt.

La migration `20261228000001` ajoute un champ à la réponse de `attaques_dues` et ne touche aucune table. Elle passe avant le serveur, qui refuse une réponse sans ce champ ;
l'ancien serveur l'ignore.

## Mesures

Refaites le 29/12/2026 sur le jeu réuni : coffres de héros au concours (ADR 0262), début sans attente (ADR 0236), quête d'un organite au choix (ADR 0264). « Avant » est ce même jeu
sans les essences. Saisons entières, 576 parties : six rythmes sur huit mondes, puis trois rythmes sur trente-deux autres.

**Deux robots, deux questions.**

- **Le robot de référence** joue comme celui du jeu en ligne : il n'affronte qu'un Léviathan qui le menace, environ un par saison. Il mesure ce que les essences changent, y compris
  quand il préfère un rival à essences au plus riche. Les contrôles (`human.test.ts`, `deplacements.test.ts`, `pnpm test:mondes`) jouent avec lui.
- **Le chasseur** affronte en plus le Léviathan du jour, avec juste assez de troupes : 19 par saison. Il mesure ce que gagne un joueur assidu. C'est une option du robot,
  `dailyLeviathan`, éteinte par défaut.

Essences par saison :

| Rythme                     | robot de référence | chasseur | dont Léviathan | 100 essences, chasseur  |
| -------------------------- | ------------------ | -------- | -------------- | ----------------------- |
| grand pilleur (6 attaques) | 113                | 170      | 57             | 8 mondes sur 8, jour 18 |
| dix visites (2 attaques)   | 83                 | 138      | 57             | 8 sur 8, jour 20        |
| quatre visites (1 attaque) | 60                 | 112      | 57             | 7 sur 8, jour 25        |
| deux visites (2 attaques)  | 79                 | 128      | 57             | 8 sur 8, jour 22        |
| dix visites, jamais        | 21                 | 74       | 57             | jamais                  |
| une visite, jamais         | 21                 | 56       | 38             | jamais                  |

Le détail est dans `docs/equilibrage/journal.md`.

**L'objectif est tenu à moitié.** Le gros attaquant réunit bien 100 essences : le robot de référence dans 6 mondes sur 8, le chasseur dans tous. Le joueur normal en a plus que « la moitié » :
73 % du gros attaquant pour le robot de référence, 81 % pour le chasseur. Le Léviathan du jour est ouvert à tous : il resserre les écarts, et fait plus des deux tiers des essences de qui
n'attaque jamais.

**Former un Légendaire n'arrive presque jamais par les combats : les coffres sont passés avant.** Aucune des 288 parties avec essences n'en a formé un. Tous les robots ont leur premier Légendaire au
jour 9 au plus tard, le plus souvent dès les premiers jours (le garanti du 50ᵉ coffre). Les essences paient donc des étoiles, et peu : 0,3 à 0,4 de plus par saison, pour les deux robots, sur
quarante mondes. Avant la réunion, un robot qui étoile aussi ses Légendaires non placés en payait 0,5 de plus au mieux. Souvent l'ambre manque avant les essences, ou bien un Mythique tient la place, et il ne se
suit pas. Les contrôles de `human.test.ts` qui disent « les essences seules ne forment presque jamais un Légendaire » (ADR 0139, 0262) comptent celles des coffres, pas celles des combats.

**Ce qui tient.** Dans le même monde, le grand pilleur bat dix visites et quatre visites 80 fois sur 80, et reste toujours plus puissant, pour les deux robots. En croisant les huit mondes, il gagne
toutes ses rencontres sauf 1 sur 64 contre dix visites (2 pour le chasseur). Un héros pèse 19,3 % de l'armée au plus, comme sans les essences.

**Les dépassements viennent de la chasse, pas des essences.** Avec le chasseur, un contrôle passe sa limite sur les mondes que la CI joue ; d'autres la passent sur quarante mondes (plus bas). Le jeu sans aucune essence passe déjà la première dès que le robot chasse chaque jour :

| Contrôle                                                          | limite     | avant | avant, chasseur | essences, référence | essences, chasseur |
| ----------------------------------------------------------------- | ---------- | ----- | --------------- | ------------------- | ------------------ |
| heures de sucre pour traverser la zone 3, monde 27                | moins de 8 | 6,90  | **8,16**        | 6,30                | **8,27**           |
| jours à la première place, dix visites, au milieu des huit mondes | 9 sur 19   | 7,5   | 8,5             | 7,5                 | 8,5                |

La preuve : le chasseur qui ne suit aucun héros, donc ne dépense aucune essence, rejoue au chiffre près le chasseur du jeu sans essences, dans 24 saisons sur 24. Chasser chaque jour rapporte des
protéines, de l'énergie et un accélérateur, et retarde la fin : tout au rang 20 au jour 23,3 au lieu de 22,7 à dix visites (quarante mondes). La cause exacte n'est pas isolée.

La limite de « 4 jours à la première place » n'existe plus : ce contrôle se juge au milieu des huit mondes (ADR 0236), et les deux robots le tiennent sur les huit de la CI. Sur les quarante, pris huit par huit, le chasseur le passe dans deux lots sur cinq, avec les essences (12 et 10 jours) comme sans (11 et 10) ; le robot de référence, dans aucun.

**Choix de Claude, à confirmer par le propriétaire : les contrôles gardent le robot de référence.** Leurs limites ont été acceptées sur ses chiffres, et aucune ne bouge. Le chasseur se mesure à
part. **Ce que ce choix ne montre pas :** les essences donnent une raison de plus de chasser chaque jour, donc de vrais joueurs ressembleront au chasseur. Aucun contrôle automatique ne surveille
ses dates.

**Les fins tardives et précoces, quarante mondes.** Les bornes demandent « un monde sur huit au plus » (ADR 0145, 0240, 0247 et 0250), donc 5 sur 40, et aucun pour les deux dernières lignes :

| Mondes sur quarante où…                 | avant | essences, référence | avant, chasseur | essences, chasseur |
| --------------------------------------- | ----- | ------------------- | --------------- | ------------------ |
| le grand pilleur finit au jour 25       | 1     | 1                   | 6               | 5                  |
| le grand pilleur sort au jour 26        | 1     | 1                   | 7               | 5                  |
| le grand pilleur sort au jour 22        | 3     | 3                   | 0               | 0                  |
| dix visites finissent au jour 21        | 2     | 2                   | 0               | 1                  |
| dix visites finissent au jour 25        | 1     | 2                   | 2               | 3                  |
| dix visites finissent après le jour 25  | 1     | 1                   | 0               | 0                  |
| quatre visites finissent hors des dates | 0     | 0                   | 0               | 0                  |

Le chasseur passe donc la limite de 5 sans les essences (6 et 7) et l'atteint avec. Huit par huit, deux lots sur cinq ont 3 et 2 mondes où le grand pilleur finit au jour 25, pour 1 permis, et autant où il sort au jour 26, avec ou sans les essences.

**Les essences ne déplacent pas ces dates** : à chaque rythme, l'écart moyen est de 0,13 jour au plus, dans le hasard. Le monde où dix visites finissent au jour 26 (graine 120),
alors qu'aucun n'a le droit de finir après le jour 25 (ADR 0145), est le même avant et après ; il ne fait pas partie des huit que `pnpm test:mondes` joue. Avant la réunion, un robot depuis corrigé donnait 7, 8 et 6 mondes en retard, au lieu de 3, 3 et 1.
L'excès a disparu avec la correction : ce robot-là faisait passer les essences avant le butin même quand elles ne payaient aucune étoile.

**La borne des étoiles reste à 38 dans le monde 27.** Une première version de cette branche la passait de peu : ce joueur pouvait payer 39 étoiles. Question posée au propriétaire le
28/12/2026 : « Es-tu d'accord pour que cette limite passe de 38 à 39 étoiles de héros par saison ? » Sa réponse :

> « Oui pour les 39 étoiles et oui à la détection des robots »

La seconde moitié de la phrase répond à une autre question. **Cet accord n'a pas servi** (ADR 0236) : le classement ne donne plus de coffres de héros (ADR 0262), et ce joueur paie 34 étoiles,
avec ou sans les essences ; le chasseur, 36. Ce compte est celui du robot, qui suit surtout des Légendaires ; un joueur qui suit des héros moins rares, dont l'étoile coûte moins d'essences, peut
en payer quelques-unes de plus. Dans les huit autres parties : 33 à 39 étoiles avant, 34 à 41 après, 34 à 40 pour le chasseur.

**Une seule autre valeur proposée, pas codée : 3 essences pour une vengeance au lieu de 4.** Avec le robot d'avant la correction, elle donnait 160, 146, 108 et 150. Elle retire là où il y a trop,
mais la vengeance ne ferait alors qu'égaler le Léviathan, ce que le schéma refuse aujourd'hui. Elle n'atteint pas « la moitié » non plus, et aucune valeur seule ne le peut : les
plafonds par jour se remplissent avec deux attaques. Conseil de Claude : garder 4. Les essences ne retirent
aucune puissance. Ce qui en coûte, c'est de préférer un rival à essences au plus riche : à deux visites et deux attaques, le chasseur finit 1,5 % moins puissant sur quarante mondes (−2 152 ± 1 613), et 4,5 % sur les huit
premiers (−6 411 ± 2 528). Sans ce détour, la puissance est la même dans 310 parties sur 320, et l'écart moyen reste sous 0,1 % à chaque rythme. Passer à 3 n'y changerait rien : le robot classerait ses cibles dans le même ordre.

**Les lignées du tournoi ne bougent pas.** Leur contrôle a été rouge sur cette branche, 8 pour moins de 8 chez le grand pilleur : l'outil de mesure se trompait depuis le 23/12/2026 (ADR 0266). Corrigé, il donne 7, 7, 6,25 et 6,25
pour les quatre joueurs. Dans le même monde, sur quarante, les essences changent ce nombre de −0,05 ± 0,05 chez le grand pilleur.

## Ce qui reste ouvert

- **La confirmation du choix des contrôles** par le propriétaire.
- **L'essai de la base** ne tourne qu'en CI : la nouvelle `attaques_dues` n'a pas été jouée sur ce poste.
