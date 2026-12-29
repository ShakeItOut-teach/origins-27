# ADR 0161 — Trois sorties en même temps, et la file des bâtiments dès les premiers bâtiments

Date : 2026-12-23 · État : Demandé par le propriétaire (23/12/2026). Ses mots sont entre
guillemets ; tout le reste est écrit par Claude, et dit comme tel.

Remplacé en partie par l'ADR 0173 (23/12/2026) : une recherche coûte 590 briques au niveau 1, au lieu
de 580.

Remplacé en partie par l'ADR 0170 (23/12/2026) : il n'y a plus d'apprivoisement (point 6, robots)
ni de compagnon au tournoi (la force du héros, T1-41) ; le héros du joueur y combat.

Remplacé en partie par l'ADR 0208 (26/12/2026) : dans la fiche d'envoi, un héros parti se dit par son
médaillon éteint dans la rangée, et non plus par la ligne « déjà en route ».

Remplacé en partie par l'ADR 0236 (29/12/2026) : la récolte automatique repart aussi seule, sans
retour, quand l'énergie est pleine (point 7) ; l'heure d'une place libre compte aussi la réserve
pleine (point 2).

Remplacé en partie par l'ADR 0197 (25/12/2026) : un prédateur donne 72, 210 ou 528 protéines, au lieu de 60, 175 ou 440.

## Ce que le propriétaire a dit

Le 23/12/2026, mot pour mot, dans l'ordre :

1. « Il y a plusieurs chantiers et plusieurs attaques possibles à la fois. Disons 4 chantiers et 3
   files d'attaques ou de récolte. »
2. « On pouvait déjà avant le faire avec les files d'attentes des bâtiments »
3. À la question « Est-ce que ce mélange vous va : la file des bâtiments ouverte plus tôt, et 3
   sorties en même temps ? » : « C'est une file d'attente pour les bâtiments. Les troupes peuvent
   partir ensemble »
4. « Non ne mesure pas. On priorise tout sur les changements que je t'annonce »

## Ce que Claude en a compris

- **Les bâtiments gardent une file d'attente** : un seul chantier avance, cinq places derrière.
  Quatre chantiers qui avancent ensemble ne sont pas construits : ses messages 2 et 3 parlent de
  la file d'attente qui existe déjà.
- **La file s'ouvre plus tôt. Il ne l'a pas dit mot pour mot** : la question le proposait, et sa
  réponse parle d'« une file d'attente pour les bâtiments » sans dire quand elle s'ouvre. L'ouvrir
  dès les premiers bâtiments est la lecture de Claude. Revenir au palier 4 tient en deux lignes de
  `packages/data` (`BALANCE.buildQueue.tier` et la table de déblocage).
- **Trois sorties de troupes en même temps**, récoltes, chasses et attaques mélangées comme le
  joueur veut.

## Décision, première partie : la file des bâtiments au palier 1

Choix de Claude, pas du propriétaire.

1. `BALANCE.buildQueue.tier` passe de 4 à 1. L'élément `buildQueue` et l'ordre `unqueue` passent au
   palier 1 avec `build`, dans la seule table de déblocage. La taille (5) et tout le reste ne
   bougent pas.
2. Le tuto « Enchaîner les chantiers » vient juste après « Construire un organite », dans son
   chapitre. Il montre une place libre ou le Noyau : au palier 1, améliorer n'est pas encore
   ouvert, seule une construction peut attendre derrière une autre. Sa récompense suit le chapitre,
   comme pour tous les tutos.
3. La vue en tableau de la lame garde son palier (4). Elle s'ouvrait avec la file des chantiers
   (ADR 0134, ADR 0150) ; elle s'ouvre maintenant avec le Stock, au même palier. La note de mise à
   jour du Plasmide suit la chasse, à ce palier aussi.
4. Ceci remplace l'ADR 0147, point 4, sur un détail : la file n'attend plus le palier 4. Le fait
   affiché par « À savoir » reste « un chantier à la fois », toujours vrai ; la file a son propre
   tuto juste après.

## Décision, deuxième partie : trois sorties en même temps

Le propriétaire a demandé trois sorties, attaques ou récoltes, qui partent ensemble. **Les règles
qui suivent sont des choix de Claude**, faits pour que ses trois sorties tiennent sans abus.

1. **Trois places au total** (`BALANCE.sorties.places`), ouvertes dès que la première sortie l'est.
   Une récolte, une chasse ou une attaque en prend une, de son départ à son retour, rappel compris.
   Le joueur les mélange librement.
2. **Un refus dit le chemin** (G-38). Toutes les places prises : `sortiesFull`, avec l'heure où une
   place se libère. Récolte automatique allumée, la récolte qu'elle relancera à son retour n'est pas
   comptée : sa place ne se libère pas, sauf s'il ne restera pas assez d'énergie pour repartir. Une
   sortie déjà en route vers cette cible : `sameTarget`, avec l'heure du sien.
3. **Jamais deux sorties vers la même cible.** La cible est donc l'identifiant d'une sortie : aucun
   numéro de plus à garder, à montrer ni à protéger.
4. **Les cellules parties ne servent plus ailleurs** : ni dans une autre sortie, ni en défense.
5. **Un héros n'est que dans une sortie à la fois.** Le héros offensif part avec la première chasse
   ou attaque ; la suivante part sans lui et sans son bonus de combat, jusqu'à son retour. La sortie
   retient qui la mène (`leader`) : changer de héros pendant le trajet ne change plus ce combat-là.
   Un autre héros, mis en place entre-temps, mène la sortie suivante. Un héros parti, mis en
   défense, n'y compte pas. Une récolte n'emmène pas de héros, comme avant.
6. **Un seul apprivoisement à la fois** (`alreadyTaming`) : une cellule n'a qu'un compagnon.
7. **La récolte automatique tient une place au plus** (`auto`). Elle ne relance qu'au retour d'une
   récolte, dans une place libre : elle n'en prend jamais une que le joueur utilise.
8. **Défendre un allié ne prend pas de place**, comme avant.
9. **Rappeler et frapper disent de quelle sortie ils parlent** : `cancelExpedition`, `cancelHunt`,
   `cancelRaid`, `strikeHunt` et `strikeRaid` acceptent `target`, facultatif. Sans `target`, l'ordre
   vaut si une seule sortie peut le recevoir ; sinon il est refusé (`whichSortie`). Un ordre parti
   d'un site resté ouvert avec l'ancien client est donc encore accepté ; à la réponse, en version 34,
   ce site propose de recharger (C-16). L'écran nomme la cible dès qu'il y a un doute : deux sorties
   de la même sorte, ou une récolte quand la récolte automatique est allumée. Sans cela, un rappel
   parti juste après le retour rappellerait la récolte que l'automatique vient de relancer.
10. **Le butin d'un duel gagné tient sa part de la réserve** tant qu'il est en route. Sans cela,
    deux duels gagnés ensemble prendraient chacun de quoi remplir la même réserve, et le second
    butin serait pris à un joueur pour être perdu (ADR 0124). Le pillage d'un organisme simulé qui
    rentre avant lui laisse cette part, et la récolte automatique ne vise pas une réserve que les
    récoltes en route vont déjà remplir (ADR 0099). Ces trois règles lisent `core/src/loot.ts`
    (`duelRoom`, `onTheWay`, `harvestRoom`), et les robots aussi.

Il n'existe pas d'ordre pour accélérer une sortie : les accélérations ne servent qu'aux chantiers
et aux recherches. Rien n'est ajouté de ce côté.

### La partie enregistrée

`expedition`, `hunt`, `raid` et `taming` laissent la place à une seule liste, `sorties`, où chaque
sortie porte son `type`. La sauvegarde passe en version 34. Une partie en version 33 garde toutes
ses sorties en cours : celles d'une chasse ou d'une attaque reçoivent pour meneur le héros offensif
en place, celui qui comptait déjà. Une liste abîmée, ou deux sorties vers une même cible, est
refusée à la lecture.

Une partie avec une récolte au plus, et une chasse ou une attaque au plus, se joue exactement comme
avant.

### La base

Une attaque contre un humain était reconnue par son attaquant et son heure de départ. Deux attaques
parties à la même milliseconde se seraient confondues : la place du défenseur entre dans la clé. Le
serveur écrit toutes les attaques en route d'un joueur en un seul appel, `noter_attaques`, dix au
plus (B-12) ; `noter_attaque` reste pour le serveur en ligne pendant la mise à jour (B-11). Chaque
combat reste joué une seule fois, par le serveur, à son heure, dans les limites que dit la cinquième
partie.

Ce que les autres voient d'un joueur ne change pas : ni ses sorties, ni leurs cibles (B-18).

### La mesure en ligne (C-17)

À chaque départ accepté, le serveur compte s'il est le seul dehors, le deuxième ou le troisième
(`sortieOne`, `sortieTwo`, `sortieThree`), par jour et par palier, sans nom de joueur. Le client ne
peut pas envoyer ces noms. Les refus sont déjà comptés par leur code.

## Décision, troisième partie : les écrans des trois sorties

Le propriétaire a dit : « Les troupes peuvent partir ensemble » et « 3 files d'attaques ou de
récolte ». Il n'a rien dit de l'allure des écrans. **Tout ce qui suit est un choix de Claude.**

1. **Un mot : la marche.** Une récolte, une chasse ou une attaque en route s'appelle « marche »
   quand on les compte ensemble. La carte disait déjà « Mes marches », et la règle G-34 écarte
   « sortie » et « expédition » des textes du jeu.
2. **Un bouton rond de la carte, « Mes marches »**, porte le compte des places prises, « 2/3 ». Il
   n'existe pas tant qu'aucune marche n'est en cours (F-03) : il arrive avec la première. Il est
   aussi dans l'en-tête de la carte en tableau.
3. **Sa fiche montre une ligne par marche**, la première à rentrer en tête : la cible, si elle va
   ou se bat, le temps avant le retour, et « Rappeler » tant que le moteur le permet. Toucher la
   ligne ouvre la cible. La marche de la récolte automatique porte l'icône du cycle. Le bas de la
   fiche porte le compte des places prises, « 2/3 », comme le bouton ; la voix dit combien de
   marches peuvent encore partir. La fiche se ferme quand tout est rentré. La phase d'une marche
   (elle va, elle se bat, elle rentre) vient du moteur, la même sur la carte, dans cette fiche et
   dans la fiche de la cible. Un combat dont le résultat tarde le dit : aucun retour n'est promis.
4. **Chaque départ demande à `sortieRefusal`**, et à rien d'autre : l'écran ne compte pas les places
   (F-01). Places pleines : « une place se libère dans… ». Cible déjà visée : la fiche montre la
   marche en route et son rappel. Plus une cellule fille au nid parce que toutes sont en route : le
   texte dit quand rentre le premier groupe, au lieu d'envoyer en produire. Toutes parties défendre un
   allié : elles rentrent après le combat, et le texte le dit.
5. **Un héros parti se dit à trois endroits** : sa place dans l'onglet Héros, sa fiche, et la fiche
   de départ d'une chasse ou d'une attaque, qui part alors sans son bonus. La force annoncée est
   celle du moteur, déjà sans ce bonus.
6. **Les trajets se dessinent ensemble**, un par marche. Au départ, un groupe est posé au bord de la
   cellule, du côté de sa cible : posés au centre, trois groupes se cachaient l'un l'autre.
   Le trajet reste jusqu'au retour, même si le gisement s'est vidé ou si le prédateur est parti. Une
   exception, à lever dans une autre branche : une chasse au Léviathan n'a pas de trajet sur la
   carte, seulement sa ligne dans « Mes marches ».
7. **Frapper vise le combat qui se joue** : l'ordre nomme sa cible. Si deux chasses, ou deux
   attaques, se battent au même moment, l'écran montre celle que rend `fightingSortie` : celle dont
   le combat finit en premier. Si une chasse et une attaque se battent ensemble, le bouton de la
   chasse et la bulle de l'attaque restent tous les deux ; seul le bandeau de texte de l'attaque
   s'efface, pour ne rien recouvrir.
8. **Le bandeau des frappes se charge à la demande**, dès qu'un groupe part au combat (F-15) : il
   n'est pas du premier écran, et le premier chargement garde sa place sous le plafond. S'il ne
   vient pas, sa panne s'ouvre en fiche, avec « Réessayer » (F-05).
   Le chef de la bannière et ses guerres viennent avec la fiche d'alliance, elle aussi chargée à la
   demande : une seule attente, et les bannières ne sont pas poussées vers le bas (G-51). Ils quittent
   ainsi le premier chargement, monté à 375,1 Ko avec le rapport de combat (ADR 0168), pour un
   plafond de 375.
9. **Deux retours à la suite se lisent l'un après l'autre.** Les notes de chasse font une file, la
   croix montre la suivante. Les pertes d'une réserve pleine s'additionnent par ressource : la
   récolte automatique, écran laissé ouvert, n'en fait pas une pile.
10. **« Mode absent » éteint dit pourquoi** : une attaque est en route, et quand rentre la dernière.

## Décision, quatrième partie : la fin revient au jour 23

La question posée au propriétaire, le 23/12/2026 : « Voulez-vous que je lance ce réglage des gains
et des prix, pour revenir au jour 23 ? » Sa réponse, mot pour mot, transmise par la session de
coordination : « aller fais donc ». Avant, il avait dit : « Garde le jour 23 » et « Je veux que le
jeu finisse en 27 jours et las 23 ». **Les valeurs ci-dessous sont un choix de Claude.**

### D'où venait l'écart

Mesuré avec les robots, dans neuf mondes. Le sucre des récoltes n'y est presque pour rien : moins de
0,3 % de ce que la cellule produit. L'énergie, elle, est partagée. Une deuxième récolte prend
celle d'une chasse, et une armée coupée en groupes pille avec un groupe plus petit.

- Le joueur qui ne pille jamais chasse 14 fois par jour au lieu de 18. Il a moins de protéines, donc
  moins de recherches, et met ses ressources dans ses organites : il finit un jour trop tôt.
- Le joueur présent rapporte 15 à 25 % de moins par attaque, des jours 6 à 21. Sa date varie plus
  d'un monde à l'autre : du jour 21 au jour 25.
- Le grand pilleur perd moins de cellules. Son armée est plus grosse, et son héros y pèse moins.

### Les valeurs

| Valeur                                                 | Avant        | Après        |
| ------------------------------------------------------ | ------------ | ------------ |
| Protéines d'un prédateur (`predators.levels`)          | 55, 160, 400 | 60, 175, 440 |
| Sucre d'un rival, par jour passé (`rivals.sugar`)      | 2200         | 2300         |
| Briques d'un rival, par jour passé (`rivals.bricks`)   | 1100         | 1150         |
| Sucre d'une recherche, au niveau 1 (`evolutions`)      | 300          | 400          |
| Briques d'une recherche, au niveau 1 (`evolutions`)    | 600          | 580          |
| Force d'un héros au tournoi, par gène (`hero.perGene`) | 600          | 900          |

Un seul prix bouge, celui des recherches ; il monte toujours de ×1,5 par niveau. Le premier jour ne
change pas : les prédateurs et les recherches arrivent au palier 7, et un rival porte autant qu'avant
au jour 1. La force du héros ne sert qu'au tournoi de fin de saison, et ne
touche ni les chances des héros ni leurs bonus.

Le premier réglage donnait aux rivaux 2420 de sucre et 1210 de briques, sans toucher aux recherches.
Après les corrections de la revue, deux mondes sur huit finissaient au jour 25 : la suite est dans « Le
prix des recherches ».

La force du héros n'était vérifiée que dans un monde. Elle l'est maintenant aussi dans les huit autres
(`mondes/equilibre.test.ts`, ADR 0145) : son unité seule doit peser 5 % ou plus, et 10 à 25 % avec ses
bonus. Voir « La force du héros ».

### Ce que ça donne

Le jour où tout est au rang 20, médiane de neuf mondes, et entre parenthèses le monde des tests :

| Joueur          | Avant les trois sorties | Trois sorties, sans réglage | Trois sorties, réglées |
| --------------- | ----------------------: | --------------------------: | ---------------------: |
| Présent         |                 22 (22) |                     23 (21) |                23 (23) |
| Grand pilleur   |                 23 (23) |                     23 (23) |                23 (23) |
| Quatre visites  |                 22 (21) |                     22 (21) |                22 (22) |
| Ne pille jamais |                 26 (26) |                     25 (24) |                27 (27) |

Le joueur présent finit au jour 23 ou 24 dans les neuf mondes. Dans un monde sur neuf (graine 6), celui
qui ne pille jamais n'a pas tout au rang 20 avant la fin de la saison ; il y en avait trois avec le
premier réglage.

### Le prix des recherches (T1-23)

**La cause.** Les briques décident de la fin : chaque matin, la réserve de la nuit paie les derniers
chantiers. Une recherche coûte deux fois plus de briques que de sucre, et le sucre dort (plus d'un
million en réserve au jour 23 dans la graine 8). Un joueur qui a beaucoup de protéines n'est jamais
arrêté dans ses recherches ; elles prennent alors ses briques, et ses derniers bâtiments attendent. Les
graines 6 et 8 sont dans ce cas : 209 et 207 niveaux de recherche au jour 21, contre 195 dans la graine
1, qui finit au jour 22. Sur 48 mondes, plus un joueur a de niveaux de recherche, plus il finit tard
(corrélation de 0,54).

Le correctif du robot (T1-23) n'est pas la vraie cause. Il évite de 7 à 38 ordres refusés au jour 4, sans
donner plus de chasses sur la saison (385 au lieu de 387 dans la graine 6). Il déplace seulement la
partie de la graine 6, qui était déjà au bord du jour 24. La graine 8 finit au jour 25 avec ou sans lui.

**Le réglage.** Les recherches se paient un peu plus en sucre et un peu moins en briques : 400 et 580 au
lieu de 300 et 600. Elles rendent aux bâtiments des briques, et donnent un emploi au sucre. Le sucre du
niveau 20 touche à son tour le plafond d'un prix (`research.maxPrice`, 839 000), comme les briques des
niveaux 19 et 20 : aucun niveau ne dépasse la réserve. Le butin des rivaux monte alors moins : 2300 et
1150, au lieu de 2420 et 1210. Avec les anciens 2420 et 1210, le grand pilleur sortait des eaux au jour
22 dans un monde (graine 7), un jour trop tôt.

**Ce que ce prix remplace.** Le 21/12/2026, le propriétaire avait répondu « D » (« Ne rien changer, et
accepter qu'un monde sur huit finisse au jour 25 ») à une question qui proposait aussi des recherches à
400 sucres et 550 briques (ADR 0145, « le monde 88 »). La question du 23/12, telle qu'elle est citée plus
haut, ne rappelait pas cette réponse. Claude lit « aller fais donc » comme la remplaçant pour le prix de
départ des recherches seulement. La borne d'un monde au plus au jour 25 reste.

| Les huit mondes, graines 1 à 8         | Avant                          | Après                          |
| -------------------------------------- | ------------------------------ | ------------------------------ |
| Présent                                | 22, 23, 23, 23, 24, 25, 23, 25 | 23, 24, 24, 23, 23, 23, 23, 24 |
| Grand pilleur                          | 23, 22, 22, 22, 23, 22, 22, 22 | 23, 23, 22, 23, 23, 24, 23, 22 |
| Présent au jour 25 (1 au plus)         | 2 mondes                       | aucun                          |
| Présent, réserve pleine (10 % au plus) | 8,3 % des visites              | 0,8 %                          |

**Cent mondes, pour ne pas régler sur huit** (les huit et 92 autres) : le présent finit au jour 25 dans
5 mondes au lieu de 11, au jour 21 dans 1 au lieu de 2, et au jour 22, 23 ou 24 dans tous les autres.
Le réglage divise donc le retard par deux ; il ne le supprime pas. Celui qui ne pille jamais ne gagne
rien : il finit avant le jour 25 dans 19 mondes sur cent, contre 15 avant.

### La force du héros (T1-41)

**La cause.** L'unité d'un héros au tournoi vaut la même chose pour tous : ses gènes et le rang du
Symbiosome, tous deux au maximum chez les deux joueurs en fin de saison. L'armée, elle, a grossi avec les
trois sorties : la part du héros a donc baissé, surtout chez le grand pilleur, qui a la plus grande armée.
Il n'y peut rien.

**Le réglage.** 900 par gène. Cette force ne sert qu'au tournoi de fin de saison. Les chances des héros,
leurs bonus et les combats de la saison ne changent pas.

| Médiane des huit mondes       | Borne       |    700 |    900 |
| ----------------------------- | ----------- | -----: | -----: |
| Unité seule, grand pilleur    | 5 % ou plus | 4,61 % | 5,38 % |
| Unité seule, présent          | 5 % ou plus | 5,89 % | 6,87 % |
| Unité et bonus, grand pilleur | 10 à 25 %   | 12,3 % | 12,9 % |
| Unité et bonus, présent       | 10 à 25 %   | 14,2 % | 15,1 % |

Avec 900, le grand pilleur est au-dessus de 5 % dans chacun des huit mondes (5,16 % au plus bas).

**L'affinité ne compte plus dans l'unité (T2-6).** Une espèce dans sa famille de prédilection avait une
unité ×1,5. À 900 par gène, elle valait 9 749 et dépassait l'APEX d'un Ankylosaure à 190 niveaux de
recherche (9 592), alors que le héros doit rester derrière son maître. L'affinité reste sur les bonus ;
l'unité vaut 6 500 au plus. Aucun robot n'a de héros dans sa famille de prédilection : les mesures
ci-dessus ne bougent pas, et la part des bonus d'un tel héros n'est pas mesurée. **Choix de Claude.**

**Pourquoi pas 1000.** Celui qui ne pille jamais et vient deux fois par jour a la plus petite armée : son
héros y pèse le plus. À 900, sa part totale monte à 24,8 % dans le pire des neuf mondes ; à 1000, elle
passe 25 % dans deux mondes (25,2 et 25,9 %), au-dessus de la borne de 25 % que Claude s'est donnée le
15/12/2026 pour le compagnon, l'APEX compté dans le total. Ce n'est pas le plafond du propriétaire
(ADR 0145), « sans l'APEX », qui porte sur les héros en place et que le moteur tient. Ce joueur ne sort
pas des eaux : on le fait entrer au tournoi comme s'il était APEX. La borne est donc une marge de
prudence.

### Pistes écartées

- **L'entretien des cellules de 9 à 10 et la charge d'une cellule de 65 à 70.** Deux valeurs
  seulement, et toutes les bornes tenaient. Mais 9 est un choix du propriétaire (« La B », ADR
  0093), gardé par deux tests qu'il aurait fallu changer. Une armée déjà au maximum aurait aussi
  mangé 11 % de plus en pleine saison.
- **Le prix des rangs 13 à 20 de 127 à 128 %, et le sucre et les briques des rivaux à
  +10 %.** Une borne cassait, et tout le monde payait plus cher.
- **Les récoltes** : charge réduite de 30 % ou énergie moins chère. De deux à huit bornes cassaient :
  la cause n'est pas là.

- **Pour le retard de la graine 6 et de la graine 8 (T1-23)**, le journal donne les mesures :
  - plus de briques chez les rivaux : le grand pilleur sort un jour trop tôt ;
  - moins de protéines chez eux : même défaut ;
  - des Jonctions moins chères : le présent finit au jour 21 dans un monde ;
  - un prix qui monte moins vite aux rangs 13 à 20 : celui qui ne pille jamais finit trop tôt ;
  - des rangs 13 à 20 plus courts (×1,25) : les huit mondes passaient, mais ×1,26 a l'accord du
    propriétaire (ADR 0145), et sur 48 mondes le retard ne baissait presque pas ;
  - 550 briques par recherche au lieu de 580 : la médiane tombe au jour 22.

### Ce qui reste vrai

Trois groupes ne font pas finir plus tôt qu'un seul. Un robot qui n'envoie qu'un groupe de chaque
sorte finit aussi au jour 23 en médiane. Trois groupes donnent plus de choix, plus de récoltes et
moins de pertes, mais ils partagent la même énergie et la même armée.

## Décision, cinquième partie : ce que la revue a fait corriger

Le 23/12/2026, avant la mise en ligne. **Tout est un choix de Claude**, sans règle de jeu nouvelle.

### Le moteur

- **Un trajet part et arrive à la milliseconde entière** (B-20). La moitié d'une durée impaire
  écrivait une demi-milliseconde, et la partie ne se relisait plus. Le départ arrondit vers le bas ;
  la relecture répare `arrivesAt` et `resolveAt` dans les parties déjà écrites, en version 33 comme
  en 34, et dans ces deux champs seulement.
- **Une sortie se relit dans l'ordre où elle s'écrit** (B-20) : une partie relue puis réécrite donne le
  même texte, pour tous les départs, avec chaque héros (`sortie-instants.test.ts`).
- **Un événement n'a qu'un identifiant** (B-01). « Une seule sortie par cible » se contournait en
  écrivant autrement le numéro d'un même Léviathan. L'identifiant reçu doit être celui du moteur.
- **Un héros parti n'enlève que ce qu'il emmène.** Une récolte et un renfort gardent son bonus de
  trajet ; ses bonus de récolte et de pertes comptent toujours à la maison. Seuls le départ d'un
  autre combat et la défense le perdent. Au tournoi, tout le monde est rentré : un héros en route,
  passé en défense, y compte.
- **Rappeler une récolte rend au gisement ce qu'elle avait pris**, comme la spécification du palier 3
  le dit : « le lieu reste intact ». Sans cela, un script qui part et rappelle vidait les gisements
  de tous sans dépenser d'énergie. Le moteur dit la quantité dans `expeditionCancelled` ; le serveur
  la rend dans la base par `rendre_gisement`, jamais pour un ordre rejoué, ni pour une récolte
  automatique, que la base n'avait pas comptée. Prise et retour s'écrivent après la réponse, dans la
  même limite que la tâche R-13.
- **Une récolte partie sous la mer rend tout, même si le joueur est devenu APEX en route.** Le
  double de la terre ferme ne se retire du butin que si les cellules sont parties après l'arrivée
  (`apex.endsAt`).
- **Une récolte en route d'une partie de la version 33 est tenue pour automatique si la récolte
  automatique y est allumée.** La version 33 ne disait pas qui l'avait lancée, et la base n'a jamais
  compté une récolte automatique : son rappel n'y rend donc rien. Une récolte lancée à la main, avec
  le réglage allumé, est dans le même cas jusqu'à son retour. Reste possible : un joueur qui éteint le
  réglage juste avant la mise en ligne, puis rappelle après.

### Les robots

- Un groupe parti apprivoiser, le robot chasse le prédateur suivant au lieu de redemander un
  apprivoisement refusé. Il saute aussi le gisement déjà en récolte, et compte ses groupes dehors.
- Ce premier changement faisait passer un monde (graine 6) du jour 24 au jour 25 pour le présent :
  deux mondes sur huit y étaient, et `mondes/equilibre.test.ts` en permet un. Il reste. Le prix des
  recherches le compense (quatrième partie), sans toucher à la borne.

### Les combats entre humains

- **Une visite joue tous les combats échus du joueur.** Elle lit dix lignes au lieu de trois : ses
  trois attaques et une attaque reçue ne tenaient pas dans trois, et le quatrième combat se jouait
  à une autre heure, contre une autre armée. Trois combats des autres au plus s'y ajoutent.
  Reste possible au-delà de dix combats du joueur échus d'un coup.
- **Contre une même cible, la première attaque arrivée se bat d'abord**, qui que ce soit qui ouvre le
  jeu. Une victoire donne un bouclier à la cible : l'ordre change donc le vainqueur. Seul le même
  défenseur compte ; étendre la priorité à toutes les parties touchées déplacerait le défaut.
- **Un combat qui échoue n'arrête pas les suivants** (B-28) : l'erreur va au journal. Une ligne
  empoisonnée garde pourtant sa place dans la file. La mettre de côté demande de compter ses essais
  dans la base : cela reste la tâche R-14 du plan de mise aux règles, pas faite ici.
- **Les parties s'écrivent par identifiant croissant** (B-29) : deux combats croisés ne se bloquent
  plus. **Un combat déjà réglé par une autre visite ne se retente pas**, et les parties d'un combat
  se lisent en un seul appel, quel que soit le nombre d'alliés (B-12).

## Conséquences

- Trois sorties changent l'équilibre : la quatrième partie le règle. Le propriétaire avait d'abord
  demandé de ne pas mesurer ; il a ensuite demandé le réglage.
- Le moteur donne à l'écran `sortieViews`, `sortieSlots`, `sortieTo`, `sortieRefusal`, `recallOrder`
  et `strikeOrder` ; les écrans ne refont aucun de ces calculs.
- Le commit `8455d7b9` de cette branche mêle un déplacement sans effet et un changement de comportement,
  contre la règle C-13 : il sort les ordres de chasse et d'attaque de `core/apply.ts` et la lecture des
  sorties de `core/player.ts` vers des fichiers neufs, et passe en même temps d'une sortie à trois et la
  sauvegarde de la version 33 à la 34. Question posée au propriétaire le 23/12/2026, mot pour mot :
  « Acceptez-vous de garder tel quel l'historique des étapes enregistrées du rapport de combat, du
  Centrosome, des petits défauts et des trois sorties ? » Sa réponse, mot pour mot : « 2. Oui » (la
  deuxième question du message). L'historique reste tel quel. **C'est un écart à C-13, accepté pour ce
  seul commit** dans cette branche ; la règle ne change pas pour les suivants.
- Mettre en défense un héros parti reste accepté par le moteur : il ne défend qu'à son retour, et
  sa place le dit.
