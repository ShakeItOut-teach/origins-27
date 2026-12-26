# ADR 0196 — Le Centrosome : la grande troupe

Date : 2026-12-25 · État : acceptée (demande et réponses du propriétaire du 25/12/2026) ; ce qui est
marqué « Choix de Claude, à confirmer » est une proposition de notre part, pas de lui.
Changé en partie par l'ADR 0200 (25/12/2026) : ses rôles et ses cinq niveaux se montrent dès le palier 4,
plus au palier 8 ; l'état d'un seul niveau est retiré ; la phrase d'un organite encore fermé prend la
place du prix d'un niveau fermé.
Change en partie l'ADR 0163 (points 1, 2, 4, 6 et 7), l'ADR 0082 (le texte d'« Annuler »), l'ADR 0096
(la place de la file), l'ADR 0103 (où se lit l'entretien) et l'ADR 0107 (point 2 : l'étiquette du
niveau au coin de chaque silhouette). Le reste de ces décisions tient : rien ne bouge, sauf le cas dit
au point 9, le curseur, la dernière troupe retenue, chaque refus et son chemin. Fait suite à
l'ADR 0195, qui a mis le bouton de niveau dans la tête.

## Contexte

Sa demande, mot pour mot, sur la place du bouton de niveau et sur le Centrosome :

> « J'ai remarqué un changement dans certains bâtiment on peut toujours directement cliquer sur le
> "lvl up" et sur d'autres il faut cliquer sur un lien puis ... Lvl up. Mettons le bouton lvl up
> toujours au même endroit dans tous les bâtiments et sans lien en plus à cliquer. Mon plus gros
> problème reste encore le centrosome. »

Deux propositions dessinées lui ont été montrées, avec les vrais prix et les vraies durées du jeu, puis
des questions numérotées, le 25/12/2026 à 04:11 UTC. Les questions sont de Claude, résumées ici par la
session qui les a posées ; les réponses sont à lui, mot pour mot.

- Question 26, « Centrosome « La grande troupe ». », et le choix entre les deux propositions :

> « 1 les grandes troupes. »

Dans la même réponse, sur le mot que porte le bouton « Annuler » de la proposition :

> « Le annuler marque juste "annuler" »

- Question 27, « bouton de niveau juste sous le nom, dans les 12 bâtiments, sans lien. » (ADR 0195) :

> « 27 ok »

- Question 28, « Spliceosome ouvert après la première recherche de troupe de niveau 2, à gauche du
  Centrosome. » « Ok pour le placement » répond à la place du Spliceosome, à gauche du Centrosome :

> « 28 ne bloquons pas le jour 5 mais bien seulement par les ressources nécessaires et le temps. Donc
> dès que les T2 sont recherchées le bâtiment s'ouvre possiblement à construire »

> « Ok pour le placement »

- Question 29, « amélioration directe au meilleur niveau débloqué. » :

> « 29 vers le supérieur. Seulement +1. »

Une idée qu'il ajoute, sans qu'on la lui ait demandée :

> « On peut y proposer un bouton "lvl max" et lui compte toutes les évolutions du spliceosome que la
> troupe doit faire jusqu'au niveau qu'elle atteint. Ex T1 à T3 = prix T2 + prix T3 et temps
> additionnés aussi (3x leur temps) »

- Question 30, « ne payer que la différence de prix entre les deux troupes. » :

> « 30 Et garde cette regle »

Sur ce que rend « Annuler » : à la question 38, « Moitié du prix rendue après la première minute ? », qui
parlait du Spliceosome, il a répondu « Oui ». Il a ajouté ensuite, sans qu'on lui ait proposé de phrase :

> « Pas besoin d'expliquer cela avec une phrase. Les joueurs le découvriront s'ils annulent dans ce
> bâtiment et c'est comme ça »

Ses souhaits du 21/12/2026 valent toujours (notés le jour même par la session qui les a reçus, ADR 0163 :
ses choix, pas ses phrases) : son armée d'abord ; le nombre voulu tapé au clavier numérique du téléphone ;
la dernière troupe créée retenue ; « +1 » gardé ; « +10 » et « +100 » retirés ; les anciennes troupes
cachées, mais trouvables d'un toucher.

Son choix du 23/12/2026 aussi. Deux maquettes lui étaient montrées : A, une liste où la troupe touchée
s'ouvre sur place ; B, toute l'armée en haut et la troupe choisie en grand, en bas, dans un panneau fixe.
La question, mot pour mot (ADR 0163) : « Centrosome : A ou B ? » Il a d'abord dit A, puis :

> « Okay pardon, B pour qu'il ne bouge »

Question 46, le 25/12/2026, mot pour mot : « acceptez-vous cette petite descente ? » Juste avant, Claude
disait : « la grande troupe descend de 10 à 40 pixels », soit « Il manque une ressource pour améliorer :
10 pixels », « Un chantier est en cours : 29 pixels », « La Vacuole est trop petite : 40 pixels », et
« Les niveaux, les rôles et le bouton « Naître » ne bougent pas ». Sa réponse, mot pour mot :

> « Oui pour le centrosome »

Elle ne porte que sur cette descente (point 9).

Les réponses 28, 29 et 30, « Ok pour le placement » et « lvl max » parlent du Spliceosome, un bâtiment à
venir qui a son propre chantier : rien à l'écran ne l'annonce ni ne lui garde de place (F-03).

## Décision

1. **Une seule troupe, en grand** (`ui/TroopStage.tsx`) : son dessin, son nom, combien on en a,
   celles qui vont naître, son attaque, sa défense, la proie qu'elle frappe plus fort.
2. **On la choisit par son rôle, puis par son niveau** (`ui/ArmyPicker.tsx`, `armyLines` dans
   `game/army.ts`) : une case par rôle, puis la rangée des niveaux de ce rôle, chacun avec le nombre
   qu'on en a. Les cases ne montrent que la plus forte de chaque rôle, avec toute l'armée de ce rôle ;
   les anciennes troupes sont les niveaux plus bas, à un toucher, sans repli à ouvrir.
3. **Le nombre est déjà au plus grand** à l'ouverture, après chaque naissance et à chaque troupe
   choisie. On le change au curseur, ou on le tape : le clavier à chiffres s'ouvre. « Max » n'a plus
   de bouton.
4. **« Naître × n » porte sa durée.** Refaire la même troupe est un seul toucher : le Centrosome
   s'ouvre sur la dernière qu'on a fait naître (ADR 0163, point 5).
5. **« Annuler », et rien d'autre.** Le bouton paraît dès l'ordre donné, à droite de la file, à la
   place du temps qui reste. Il rend tout ce que la naissance a coûté (`undoStart`, ADR 0082), tant
   qu'une minute n'est pas passée et qu'aucune cellule du lot n'est née ; ces règles ne changent pas.
   Le bouton ne porte que son mot.
6. **La file tient sur une ligne** (`ui/BirthQueue.tsx`) : les lots qui tiennent, puis « … »
   s'il en reste, puis le temps de toute la file. Un nombre ne s'y coupe jamais : faute de place, c'est
   le temps qui disparaît (ADR 0197, point 18). Tant qu'on peut annuler, le lot qu'« Annuler » retire,
   le dernier, passe en premier. Un toucher la déplie à la place de la troupe, dans l'ordre des
   naissances, avec le temps et l'heure de fin de chaque lot ; vidée, elle se replie d'elle-même.
7. **Les totaux de l'armée sont derrière le « ? »** : combien en tout, leur attaque, leur défense, ce
   qu'elles mangent.
8. **« +1 » reste ; « +10 » et « +100 » ne reviennent pas.**
9. **Rien ne bouge** (son choix de B) : les rôles, les niveaux, la file, le panneau et ses boutons
   gardent leur place pour toutes les troupes et dans tous les états (à 320 px, sous une longue raison ou
   un chantier, la vue du haut défile : voir plus bas) ; la place de la file est gardée même quand rien
   ne naît. La grande troupe garde la sienne d'une troupe à l'autre et d'une naissance à l'autre. Elle
   ne descend que dans deux cas, à toutes les tailles : la tête dit la raison d'un bouton de niveau
   éteint (ADR 0195), ou un chantier du Centrosome avance ; de 10 à 40 px à 375 × 812. Il a
   accepté cette exception (question 46).

## Choix de Claude, à confirmer

- **Aucune phrase sur ce que rend « Annuler »**, « ? » compris : l'aide de l'ADR 0163 perd cette ligne.
  Sa phrase parlait du Spliceosome ; l'étendre au Centrosome est un choix de Claude.
- **Le niveau se lit dans la rangée des niveaux** (« Niv. 3 »), pas au coin de la grande troupe ni des
  rôles, où l'ADR 0107 (point 2) le mettait. Tant qu'un seul niveau existe, il ne se dit pas.
- **Un rôle encore fermé se montre** : au palier 8, avant la recherche du niveau 2, le Transport a déjà sa
  case, grise, sous un cadenas. Les quatre rôles gardent ainsi leur place, et on voit ce qui attend.
- **« +1 » est un petit bouton à gauche de « Naître »** : il en fait naître une seule, tout de suite,
  sans changer le nombre réglé ; deux touchers font deux ordres (ADR 0096). La planche ne le dessinait
  pas.
- **Le double toucher sur « Naître » n'envoie qu'un ordre**, quel que soit le nombre : pour en
  faire une à la fois, il y a « +1 ».
- **Le nombre proposé garde un dixième de chaque réserve**, comme « Max » avant lui ; le clavier va plus
  loin, jusqu'à tout ce qui est payable. Le « ? » le dit.
- **Tant qu'un seul niveau est ouvert** et qu'aucun autre ne se voit, les cases portent le nom des
  troupes, et la rangée des niveaux n'existe pas (F-03).
- **Un niveau fermé se choisit** : sa silhouette grise sous un cadenas, son niveau, et les deux premiers
  organites qui manquent, chacun un lien vers sa fiche ; le chemin vers le Réticulum prend la place du
  curseur, et « Naître » s'éteint. Ni son nom, ni sa force, ni son prix, ni sa durée (ADR 0131). Ce
  chemin remplace la ligne « Recherche militaire ».
- **Les rôles** sont Attaque, Défense, Vitesse et Transport, toujours dans cet ordre, tirés des dessins
  de l'ADR 0107. Qui a pris une branche (« Soufre », « Colonie »…) a une cinquième case, « Branche », pour
  ses troupes à elle : rangées avec les autres, elles tomberaient deux au même niveau.
- **L'entretien ajouté** par la naissance se lit à côté du prix, au corail avec le signe de la famine
  quand la production ne suivrait plus.
- **Dès 10 000**, un nombre s'abrège (« Naître × 368k ») et se dit en entier au lecteur d'écran ; un
  niveau dont le nombre ne tient plus à côté des naissances ne garde que « + ».
- **Sur un écran de 320 px, quand le bouton de niveau dit une longue raison** (Vacuole trop petite,
  famine, réticulum à bâtir) ou qu'un chantier avance, la vue du haut défile : le panneau du bas, lui,
  reste à sa place.
- **Clavier du téléphone ouvert**, le bouton de niveau se retire sur tous les téléphones (l'ADR 0195 ne le
  repliait qu'à 700 px de haut au plus). À partir de 480 px de haut, la file se retire aussi ; à 700 px
  de haut au plus, la proie visée ; sous 360 px de large, ou à 560 px de haut au plus, toute la vue du
  haut. Sous 480 px de haut, le téléphone est couché : la fiche défile et garde tout.
- **Un nombre de cinq signes et plus** (« 9 999 », « 12,3k ») s'écrit un cran plus petit dans la case
  de son rôle, pour y tenir.
- **La raison du bouton de niveau éteint** (ADR 0195) reste sous la tête, au-dessus de la troupe.

## Mesure (C-17)

- `birthOffered` : une naissance lancée au nombre proposé, sans rien régler ; `birthOne` : avec
  « +1 ». `birthTyped`, `birthSlid` et `birthLast` ne changent pas.
- `birthsOpen` : la file des naissances dépliée ; la replier ne compte rien.
- `oldTroops` : une troupe d'un niveau dépassé choisie ; `lockedTroops` : un niveau fermé touché ;
  `troopSheet` : toute troupe choisie. Avant cette mise en ligne, `oldTroops` comptait les anciennes
  troupes dépliées : le total sur 30 jours mêle les deux pendant un mois.
- `birthLotMax` et `closedTroops` ne sont plus envoyés ; leurs noms restent dans la liste (C-16).

## Conséquences

- `TroopTiles`, `TroopTile`, `TroopLine`, `ArmyFolds` et `ClosedLevel` sont retirés, avec leurs
  textes et leurs styles (C-04).
- Le curseur commun (`ui/TroopSlider.tsx`) garde sa taille de ligne pour l'envoi au combat ; sa grande
  taille n'est plus que la piste et le nombre.
- Les textes de cette page (`@o27/data/centrosome`, `game/centrosomeText.ts`) ne sont plus dans le
  premier chargement : ils viennent avec elle (F-15), comme les notes de mise à jour (ADR 0183).
  374,4 Ko avant, 372,6 Ko après, pour un plafond de 375 Ko ; avec les textes du gardien à part (ADR 0202),
  360,9 Ko.
- Le moteur, les prix, les durées et la sauvegarde ne changent pas.
- La charte (§ 7, G-05, G-06, G-07) décrit cet écran.

## Ce qu'on vérifie

- `packages/client/src/game/army.test.ts` : les rôles, les niveaux, la troupe de l'ouverture.
- `packages/client/src/game/centrosomeView.test.ts` : le nombre proposé, la faim, l'aide, les gestes.
- `packages/client/src/ui/CentrosomePanel.test.ts` et `CentrosomeWiring.test.ts` : ce que dit chaque
  état, et chaque toucher.
- `packages/client/src/firstLoad.test.ts` : la page et ses textes ne viennent qu'à son ouverture.
- `scripts/essais/centrosome-fixe.cjs`, au navigateur, à 320 × 568, 375 × 812 et 1280 × 800 : tous les
  états, « Mots simples » compris, aucune pièce qui bouge sauf la grande troupe aux deux cas du point 9,
  rien de coupé, « Annuler » qui rend tout ; et à 667 × 330.
