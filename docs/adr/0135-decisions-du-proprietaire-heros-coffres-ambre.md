# ADR 0135 — Les décisions du propriétaire : les héros, leurs coffres et l'ambre

Date : 2026-12-19 · État : accepté pour les héros, les coffres, l'ambre et les cinq tâches du jour
(décisions du propriétaire du 19/12/2026, transmises par la session qui coordonne la refonte) ;
**en attente** pour le retrait de l'Emballeur et de l'Estomac (partie 6). Les chiffres marqués
« à valider » sont des propositions de Claude, pas des décisions du propriétaire.

Elle complète l'ADR 0018 (combats sans hasard), l'ADR 0069 (rejouabilité, tout repart à zéro),
l'ADR 0108 (décision 3, le compagnon devient le héros ; plan BP-07) et l'ADR 0134 (les cinq
onglets, dont « Héros », du même lot de refonte).

## Contexte

Le propriétaire veut des héros, tirés de coffres que l'on gagne en jouant. Ses mots, tels que
la session de coordination les a relayés :

- les coffres : « 100 coffres, un héros garanti, le reste c'est des 3 cellules de tel héros.
  Jamais un héros plus fort que commun dès le premier opening. » ;
- les cellules et les chances : « 100 pour un légendaire, 500 pour le mythique. Chance
  d'obtention de ce mythique 0.002 %, légendaire 0.01 %, 0.1 % pour les paliers inférieurs et les
  basiques du 1 %. Pour le reste c'est du fragment qui donne du mythique à 5 %, le légendaire à
  7 % et le reste ça se répartit. » ;
- la force : « le héros est à 1/10e de ce qu'il devrait être » (un héros neuf ne donne qu'une
  petite part de ce qu'il donnera monté) ;
- dévorer un héros, à 25 % : « c'est pas mal » ;
- l'ambre : « On la trouve sur les PNJ/PVE et en tuant des troupes ennemies, grossièrement plus
  sur les ennemis PVP d'ailleurs que sur le PVE. » ;
- les tâches du jour : « 5 à faire, 1 coffre » chacune, « et pour toutes les tâches faites, ça
  donne 1 coffre supp » ;
- la saison suivante : « Non, tout repart à zéro » ;
- les organites en trop : « trop de bâtiments, pas besoin d'un qui va dans l'océan, d'un qui
  allait dans la goutte ».

Les autres décisions relayées : les héros sont des animaux aquatiques préhistoriques « qui nous
parlent » ; le hasard n'est que dans les coffres, les combats restent sans hasard (ADR 0018) et le
bonus d'un héros est connu et entre dans la prévision ; le tirage vient de la graine du serveur,
jamais du client ; un coffre ne s'achète jamais ; deux places, une offensive et une défensive ;
les héros de mouvement sont « un choix parmi les héros », sans troisième place ; six raretés ;
un doublon fait monter les étoiles, jusqu'à 5.

## Décisions

### 1. Quatorze héros, six raretés, deux places

| Rareté     | Héros                                 | Rôle                            |
| ---------- | ------------------------------------- | ------------------------------- |
| Commun     | Ammonite, Limule, Bothriolepis        | défense                         |
| Peu commun | Cœlacanthe, Tiktaalik, Archelon       | mixte, mixte, défense           |
| Rare       | Hélicoprion, Ichtyosaure, Plésiosaure | attaque, **mouvement**, attaque |
| Épique     | Dunkleosteus, Basilosaurus            | attaque, **mouvement**          |
| Légendaire | Liopleurodon, Mosasaure               | attaque                         |
| Mythique   | Mégalodon                             | attaque                         |

Les identifiants sont `heros-<nom>` (`packages/data/src/heroes.ts`). **Claude a choisi** les deux
héros de mouvement (l'Ichtyosaure, le plus rapide des reptiles marins ; le Basilosaurus) : à
valider.

- Place offensive : un héros d'attaque, mixte ou de mouvement. Place défensive : un héros de
  défense, mixte ou de mouvement. Un héros n'occupe qu'une place.
- Un héros en place ajoute sa force (en dixièmes de pour cent) à l'attaque (place offensive) ou à
  la défense (place défensive) ; un héros de mouvement raccourcit les trajets de la moitié de sa
  force. Il ajoute aussi son **bonus propre** (une statistique, un pourcentage). Tout passe par
  `modifierPercent` du moteur : la prévision et le combat lisent le même chiffre, sans hasard.
- La force : base de la rareté + par niveau + par étoile + ce qu'il a dévoré.
- Un premier héros gagné prend seul une place libre qui lui va ; `assignHero` le déplace.

### 2. Les coffres

- **Dix coffres d'arrivée** à la naissance : rien que du Commun, et le premier donne forcément un
  héros entier. Jamais mieux que Commun à l'arrivée.
- Un coffre ordinaire donne un héros entier avec la chance du propriétaire : Mythique 0,002 %,
  Légendaire 0,01 %, Épique, Rare et Peu commun 0,1 %, Commun 1 %. Sinon, **3 cellules** d'un héros :
  Mythique 5 %, Légendaire 7 % (chiffres du propriétaire), puis Épique 11 %, Rare 18 %,
  Peu commun 25 %, Commun 34 % (**à valider** : « le reste ça se répartit »).
- Cellules pour réunir un héros : Légendaire 100, Mythique 500 (propriétaire) ; Commun 10,
  Peu commun 20, Rare 40, Épique 70 (**à valider**). Les cellules d'un héros déjà là le font monter
  d'une étoile ; à 5 étoiles, un doublon donne de l'ambre.
- **Le garanti** : au centième coffre sans héros Peu commun ou mieux, ce héros est garanti.
  Proposition de Claude, **à valider** : Peu commun 70 %, Rare 25 %, Épique 5 %, jamais Légendaire
  ni Mythique (pour que ces deux-là restent les chiffres du propriétaire).
- Le tirage d'un coffre est fixé par la graine de la partie et le numéro du coffre : le serveur et
  l'appareil trouvent le même, l'ordre ne le change pas, le client n'envoie que « ouvrir ».
- On ouvre jusqu'à 10 coffres d'un coup. Un coffre ne s'achète pas : aucun ordre, aucun prix.

### 3. Les tâches du jour : cinq, et un coffre chacune

Les quêtes du jour passent de 3 à **5** (`BALANCE.quests.perDay`), plus le défi. Chaque tâche
réclamée donne 1 coffre de héros, et la cinquième 1 de plus : **6 coffres par jour**. Une tâche
non réclamée à minuit donne son coffre quand même (comme ses récompenses, déjà rangées). Le défi
garde sa récompense d'avant, sans coffre de héros.

### 4. L'ambre, et ce qu'on en fait

- Gagnée au combat : chasse gagnée 5, pillage gagné 15, attaque repoussée 10, plus 1 ambre par
  5 cellules ennemies tuées (pillage et défense). **À valider.** Le pillage vise aussi bien les
  rivaux simulés que les autres joueurs : la différence « plus sur les ennemis PVP » tient pour
  l'instant à la défense (seuls des joueurs attaquent) et aux cellules tuées. Distinguer le
  pillage d'un joueur de celui d'un rival est un chiffre de plus à décider.
- `levelUpHero` : niveau × l'ambre par niveau de la rareté (Commun 10 … Mythique 60), jusqu'au
  niveau 30. **À valider.**
- `devourHero` : le dévoreur garde 25 % de la force du dévoré, qui disparaît (étoiles et
  cellules comprises). L'écran demandera une confirmation en deux temps (règle F-13).
- Monter et dévorer s'ouvrent au palier 4, avec les troupes (l'ambre vient des combats) ; ouvrir
  et placer, dès le palier 0. La table de déblocage est la même pour le moteur, le serveur et
  l'écran.

### 5. La saison suivante : tout repart à zéro

Une partie neuve a ses dix coffres d'arrivée et aucun héros (`createPlayer`). Une partie
d'avant les héros (sauvegarde en version 26) reçoit, à la relecture, ce qu'une partie neuve
reçoit : dix coffres d'arrivée. Rien n'est effacé.

### 6. L'Emballeur et l'Estomac : retrait préparé, pas encore sorti

Le retrait est écrit (ne plus bâtir ni améliorer, plus d'effet, plus demandés par le Noyau, les
rangs de cellules filles ni l'APEX ; niveaux gardés dans la partie, identifiants gardés), mais il
**ne sort pas dans ce changement** : mesuré par les robots, il casse le rythme de la saison
(tout au rang 20 dès le jour 22 au lieu de 25 à 27, réserve pleine à 58 % des connexions au lieu
de 10 % au plus, ADR 0080 et 0108). Deux bâtiments de moins, ce sont deux puits de ressources de
moins. Rééquilibrer est le travail de l'agent `equilibrage`, et aucun seuil n'est baissé pour
le faire passer. Le travail est gardé sur la branche `retrait-emballeur-estomac` (voir le compte
rendu de ce lot).

La session de coordination a relayé une réponse du propriétaire autorisant à effacer leurs
données (« efface », 19/12/2026). Un message d'agent ne vaut pas l'accord du propriétaire pour
effacer des données de joueurs (règle du dépôt) : rien n'est effacé ici. Si le propriétaire le
confirme lui-même, l'effacement sera un changement à part, avec sa migration testée.

### 7. Le compagnon

Le compagnon reste tel qu'il est cette saison : `tamePredator` et son effet ne changent pas, et
une partie en cours garde le sien. Les héros remplacent la décision 3 de l'ADR 0108 (BP-07 : « le
compagnon devient le héros ») par une autre voie : le héros ne vient plus du compagnon mais des
coffres. Retirer l'apprivoisement se fera avec l'écran des héros, dans le lot d'interface, pour
que le joueur ne perde jamais un bouton sans en avoir un autre.

## Ce que donne une saison (simulation, à valider)

Mesuré avec le moteur (400 joueurs, tirages réels de `openHeroChests`), pour 172 coffres en
27 jours (10 d'arrivée + 6 par jour) :

| Rareté     | A au moins un héros en fin de saison  | Coffres en moyenne pour le premier |
| ---------- | ------------------------------------- | ---------------------------------- |
| Commun     | 100 %                                 | 10 (arrivée)                       |
| Peu commun | 100 %                                 | 71 (souvent le garanti du 100ᵉ)    |
| Rare       | 49 %                                  | 163                                |
| Épique     | 17 %                                  | 315                                |
| Légendaire | 1 %                                   | 885 (≈ 5 saisons)                  |
| Mythique   | 0 % (0,3 % attendu par tirage direct) | 3 362 (≈ 19 saisons)               |

Avec la remise à zéro à chaque saison, un Légendaire se voit chez environ 5 joueurs sur 500 et
un Mythique chez 1 ou 2 par serveur, presque toujours par chance pure. C'est fidèle aux chiffres
donnés ; si le propriétaire veut qu'un joueur assidu touche un Légendaire dans la saison, il faut
baisser ses 100 cellules ou monter ses 7 %. Le robot « dix connexions par jour » ouvre environ
4 coffres par jour (il ne finit pas toutes ses tâches) : 109 coffres sur la saison.

Mesuré aussi par les robots : un bonus propre qui grossit la récolte ou le butin, sur un héros
Peu commun, remplit la réserve trop souvent (22 connexions sur 180 au lieu de 18 au plus,
ADR 0080). Les bonus propres de récolte, de butin et de chasse commencent donc au Rare ; les
Peu commun prennent les pertes, les trajets et la réserve (test `heroes.test.ts` de `data`).
Les trois Commun sont des héros de défense : un joueur n'a pas de héros offensif avant son
premier Peu commun (vers le 70ᵉ coffre). C'est le choix des rôles, à revoir si le propriétaire
veut un héros d'attaque dès l'arrivée.

## Conséquences

- Moteur : `heroes.ts`, `hero-chests.ts`, `hero-orders.ts`, `amber.ts`, `save-heroes.ts`,
  `heroes-api.ts` ; la sauvegarde passe en version 27 (la forme de l'état change : rien en
  base, l'état est un seul champ JSON ; aucune migration SQL). Les événements `heroChestOpened`,
  `heroGained`, `heroLeveled`, `heroDevoured`, `heroChestsEarned`.
- Ordres : `openHeroChest`, `assignHero`, `levelUpHero`, `devourHero`, bornés par leur schéma et
  essayés par le serveur (`packages/server/src/heroes.test.ts` : accepté, mal formé, rejoué,
  deux ouvertures simultanées, fermé avant son palier). Chaque ordre est déjà compté par
  `noter_ordre` (type, palier, jour, accepté), comme les autres (règle C-17).
- Robots : ils ouvrent leurs coffres, placent leur meilleur héros, le font monter avec l'ambre ;
  ils ne dévorent pas.
- Les empreintes figées du rattrapage des naissances (`births.test.ts`) ont été refaites une fois,
  pour les cinq tâches : avec trois tâches, elles redonnent exactement celles d'avant.
- Interface : rien dans ce changement ; l'écran des héros vient au lot suivant.
