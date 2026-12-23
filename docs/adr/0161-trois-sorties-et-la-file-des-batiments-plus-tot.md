# ADR 0161 — Trois sorties en même temps, et la file des bâtiments dès les premiers bâtiments

Date : 2026-12-23 · État : Demandé par le propriétaire (23/12/2026). Ses mots sont entre
guillemets ; tout le reste est écrit par Claude, et dit comme tel.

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
| Sucre d'un rival, par jour passé (`rivals.sugar`)      | 2200         | 2420         |
| Briques d'un rival, par jour passé (`rivals.bricks`)   | 1100         | 1210         |
| Force d'un héros au tournoi, par gène (`hero.perGene`) | 600          | 700          |

Aucun prix ne bouge. Le premier jour non plus : les prédateurs arrivent au palier 7, et un rival
porte autant qu'avant au jour 1. La force du héros ne sert qu'au tournoi de fin de saison, et ne
touche ni les chances des héros ni leurs bonus.

Chaque valeur est nécessaire. Sans les protéines, six bornes cassent ; sans les briques, deux ; sans
les rivaux, une ; sans la force du héros, une.

La force du héros n'était vérifiée que dans un monde. Elle l'est maintenant aussi dans les huit autres
(`mondes/equilibre.test.ts`, ADR 0145). La part de son unité seule, en médiane, avec 600 puis 700 par
gène : 5,45 % puis 5,95 % chez le présent, 4,18 % puis 4,57 % chez le grand pilleur. Sa part totale
reste entre 10 et 25 % dans les deux cas. À 600, la médiane du grand pilleur passe sous 5 % : 700 est
donc gardé. **Reste ouvert :** à 700 elle y est encore. Seul le monde des tests (5,15 %) tient la borne
de 5 % pour lui. Le test des huit mondes garde le même seuil et échoue sur ce point : monter
encore la force du héros, ou accepter moins chez lui, est un choix d'équilibrage à faire.

### Ce que ça donne

Le jour où tout est au rang 20, médiane de neuf mondes, et entre parenthèses le monde des tests :

| Joueur          | Avant les trois sorties | Trois sorties, sans réglage | Trois sorties, réglées |
| --------------- | ----------------------: | --------------------------: | ---------------------: |
| Présent         |                 22 (22) |                     23 (21) |                23 (23) |
| Grand pilleur   |                 23 (23) |                     23 (23) |                22 (23) |
| Quatre visites  |                 22 (21) |                     22 (21) |                22 (21) |
| Ne pille jamais |                 26 (26) |                     25 (24) |                26 (26) |

Le joueur présent finit au jour 23 dans le monde des tests et en médiane, du jour 22 au jour 25
selon le monde. Deux mondes sur neuf finissent au jour 25, un de plus que la borne de l'ADR 0145 (un
sur huit) ne le permet : voir la cinquième partie. Dans trois mondes sur neuf, celui qui ne pille
jamais n'a pas tout au rang 20 avant la fin de la saison ; avant les trois sorties, il y arrivait
partout, au jour 27 au plus tard.

### Pistes écartées

- **L'entretien des cellules de 9 à 10 et la charge d'une cellule de 65 à 70.** Deux valeurs
  seulement, et toutes les bornes tenaient. Mais 9 est un choix du propriétaire (« La B », ADR
  0093), gardé par deux tests qu'il aurait fallu changer. Une armée déjà au maximum aurait aussi
  mangé 11 % de plus en pleine saison.
- **Le prix des rangs 13 à 20 de 127 à 128 %, et le sucre et les briques des rivaux à
  +10 %.** Une borne cassait, et tout le monde payait plus cher.
- **Les récoltes** : charge réduite de 30 % ou énergie moins chère. De deux à huit bornes cassaient :
  la cause n'est pas là.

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

### Les robots

- Un groupe parti apprivoiser, le robot chasse le prédateur suivant au lieu de redemander un
  apprivoisement refusé. Il saute aussi le gisement déjà en récolte, et compte ses groupes dehors.
- **Reste ouvert :** les dates ne bougent pas en médiane (présent au jour 23, grand pilleur au jour
  22), mais ce premier changement fait passer un monde (graine 6) du jour 24 au jour 25 pour le
  présent. Deux mondes sur huit y sont alors, et `mondes/equilibre.test.ts` en permet un. Retiré,
  la graine 6 revient au jour 24 ; retirer à sa place une des corrections du trajet, de la récolte
  automatique ou de la réserve ne change aucune date. Ni la borne ni les chiffres du jeu ne sont touchés :
  la suite est à décider.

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
- Mettre en défense un héros parti reste accepté par le moteur : il ne défend qu'à son retour, et
  sa place le dit.
