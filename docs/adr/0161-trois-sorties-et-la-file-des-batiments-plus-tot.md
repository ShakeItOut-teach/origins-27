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
2. **Un refus dit le chemin** (G-38). Toutes les places prises : `sortiesFull`, avec l'heure du
   prochain retour. Une sortie déjà en route vers cette cible : `sameTarget`, avec l'heure du sien.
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
   vaut si une seule sortie peut le recevoir ; sinon il est refusé (`whichSortie`). Un site resté
   ouvert avec l'ancien client continue donc de jouer (C-16).
10. **Le butin d'un duel gagné tient sa part de la réserve** tant qu'il est en route. Sans cela,
    deux duels gagnés ensemble prendraient chacun de quoi remplir la même réserve, et le second
    butin serait pris à un joueur pour être perdu (ADR 0124).

Il n'existe pas d'ordre pour accélérer une sortie : les accélérations ne servent qu'aux chantiers
et aux recherches. Rien n'est ajouté de ce côté.

### La partie enregistrée

`expedition`, `hunt`, `raid` et `taming` laissent la place à une seule liste, `sorties`, où chaque
sortie porte son `type`. La sauvegarde passe en version 34. Une partie en version 33 garde toutes
ses sorties en cours : celles d'une chasse ou d'une attaque reçoivent pour meneur le héros offensif
en place, celui qui comptait déjà. Une liste abîmée, ou deux sorties vers une même cible, est
refusée à la lecture.

Une partie avec une seule sortie de chaque sorte se joue exactement comme avant.

### La base

Une attaque contre un humain était reconnue par son attaquant et son heure de départ. Deux attaques
parties à la même milliseconde se seraient confondues : la place du défenseur entre dans la clé. Le
serveur écrit toutes les attaques en route d'un joueur en un seul appel, `noter_attaques`, dix au
plus (B-12) ; `noter_attaque` reste pour le serveur en ligne pendant la mise à jour (B-11). Chaque
combat reste joué une seule fois, par le serveur, à son heure.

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
   fiche dit combien de marches peuvent encore partir. La fiche se ferme quand tout est rentré.
4. **Chaque départ demande à `sortieRefusal`**, et à rien d'autre : l'écran ne compte pas les places
   (F-01). Places pleines : « la prochaine rentre dans… ». Cible déjà visée : la fiche montre la
   marche en route et son rappel. Plus une cellule fille au nid parce que toutes sont en route : le
   texte dit quand rentre le premier groupe, au lieu d'envoyer en produire.
5. **Un héros parti se dit à trois endroits** : sa place dans l'onglet Héros, sa fiche, et la fiche
   de départ d'une chasse ou d'une attaque, qui part alors sans son bonus. La force annoncée est
   celle du moteur, déjà sans ce bonus.
6. **Les trajets se dessinent ensemble**, un par marche. Au départ, un groupe est posé au bord de la
   cellule, du côté de sa cible : posés au centre, trois groupes se cachaient l'un l'autre.
7. **Frapper vise le combat qui se joue** : l'ordre nomme sa cible. Si deux chasses, ou deux
   attaques, se battent au même moment, l'écran montre celle que rend `fightingSortie`. Si une
   chasse et une attaque se battent ensemble, le bouton de la chasse et la bulle de l'attaque
   restent tous les deux ; seul le bandeau de texte de l'attaque s'efface, pour ne rien recouvrir.
8. **Le bandeau des frappes se charge à la demande**, dès qu'un groupe part au combat (F-15) : il
   n'est pas du premier écran, et le premier chargement garde sa place sous le plafond.

## Conséquences

- Trois récoltes rapportent plus qu'une : la saison va plus vite. Le propriétaire a demandé de ne
  pas mesurer avant. Les tests d'équilibre qui sortent de leur borne sont au journal d'équilibrage,
  sans qu'aucune borne ni aucun autre chiffre ait bougé.
- Le moteur donne à l'écran `sortieViews`, `sortieSlots`, `sortieTo`, `sortieRefusal`, `recallOrder`
  et `strikeOrder` ; les écrans ne refont aucun de ces calculs.
- Mettre en défense un héros parti reste accepté par le moteur : il ne défend qu'à son retour, et
  sa place le dit.
