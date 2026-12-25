# ADR 0196 — Le Centrosome : la grande troupe

Date : 2026-12-25 · État : acceptée (demande et réponses du propriétaire du 25/12/2026) ; ce qui est
marqué « Choix de Claude, à confirmer » est une proposition de notre part, pas de lui.
Change en partie l'ADR 0163 (points 1, 2, 4, 6 et 7), l'ADR 0082 (le texte d'« Annuler »), l'ADR 0096
(la place de la file) et l'ADR 0103 (où se lit l'entretien). Le reste de ces décisions tient : rien ne
bouge, le curseur, la dernière troupe retenue, chaque refus et son chemin. Fait suite à l'ADR 0195, qui
a mis le bouton de niveau dans la tête.

## Contexte

Sa demande, mot pour mot :

> « J'ai remarqué un changement dans certains bâtiment on peut toujours directement cliquer sur le
> "lvl up" et sur d'autres il faut cliquer sur un lien puis ... Lvl up. Mettons le bouton lvl up
> toujours au même endroit dans tous les bâtiments et sans lien en plus à cliquer. Mon plus gros
> problème reste encore le centrosome. »

Deux propositions dessinées lui ont été montrées, avec les vrais prix et les vraies durées du jeu. Ses
réponses, mot pour mot :

> « 1 les grandes troupes. »

> « Le annuler marque juste "annuler" »

> « 27 ok »

> « 28 ne bloquons pas le jour 5 mais bien seulement par les ressources nécessaires et le temps. Donc
> dès que les T2 sont recherchées le bâtiment s'ouvre possiblement à construire »

> « Ok pour le placement »

> « 29 vers le supérieur. Seulement +1. »

> « On peut y proposer un bouton "lvl max" et lui compte toutes les évolutions du spliceosome que la
> troupe doit faire jusqu'au niveau qu'elle atteint. Ex T1 à T3 = prix T2 + prix T3 et temps
> additionnés aussi (3x leur temps) »

> « 30 Et garde cette regle »

Ses souhaits du 21/12/2026 valent toujours (notés le jour même par la session qui les a reçus, ADR 0163 :
ses choix, pas ses phrases) : son armée d'abord ; le nombre voulu tapé au clavier numérique du téléphone ;
la dernière troupe créée retenue ; « +1 » gardé ; « +10 » et « +100 » retirés ; les anciennes troupes
cachées, mais trouvables d'un toucher. Son choix du 23/12/2026 aussi, mot pour mot :

> « Okay pardon, B pour qu'il ne bouge »

Les réponses 28, 29 et 30 parlent du Spliceosome, un bâtiment à venir qui a son propre chantier : rien
à l'écran ne l'annonce ni ne lui garde de place (F-03).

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
   Aucune phrase à l'écran ne le raconte, « ? » compris : l'aide de l'ADR 0163 perd cette ligne.
6. **La file tient sur une ligne** (`ui/BirthQueue.tsx`) : les lots, puis le temps qui reste. Un
   toucher la déplie à la place de la troupe, avec le temps et l'heure de fin de chaque lot.
7. **Les totaux de l'armée sont derrière le « ? »** : combien en tout, leur attaque, leur défense, ce
   qu'elles mangent.
8. **« +1 » reste ; « +10 » et « +100 » ne reviennent pas.**
9. **Rien ne bouge** (son choix de B) : la
   troupe, les rôles, les niveaux, la file, le panneau et ses boutons gardent leur place pour toutes
   les troupes et dans tous les états. La place de la file est gardée même quand rien ne naît.

## Choix de Claude, à confirmer

- **« +1 » est un petit bouton à gauche de « Naître »** : il en fait naître une seule, tout de suite,
  sans changer le nombre réglé ; deux touchers font deux ordres (ADR 0096). La planche ne le dessinait
  pas.
- **Le double toucher sur « Naître » n'envoie qu'un ordre**, quel que soit le nombre : pour en
  faire une à la fois, il y a « +1 ».
- **Le nombre proposé garde un dixième de chaque réserve**, comme « Max » avant lui ; le clavier va plus
  loin, jusqu'à tout ce qui est payable. Le « ? » le dit.
- **Tant qu'un seul niveau est ouvert** et qu'aucun autre ne se voit, les cases portent le nom des
  troupes, et la rangée des niveaux n'existe pas (F-03).
- **Un niveau fermé se choisit** : sa silhouette grise sous un cadenas, son niveau, ce qui manque ; le
  chemin vers le Réticulum prend la place du curseur, et « Naître » s'éteint. Ce chemin remplace la
  ligne « Recherche militaire ».
- **Les rôles** sont Attaque, Défense, Vitesse et Transport, toujours dans cet ordre, tirés des dessins
  de l'ADR 0107. Qui a pris une branche (« Soufre », « Colonie »…) a une cinquième case, « Branche », pour
  ses troupes à elle : rangées avec les autres, elles tomberaient deux au même niveau.
- **L'entretien ajouté** par la naissance se lit à côté du prix, au corail avec le signe de la famine
  quand la production ne suivrait plus.
- **Sur un écran de 320 px**, un grand nombre s'abrège (« Naître × 368k ») et se dit en entier au
  lecteur d'écran ; un niveau dont le nombre ne tient plus à côté des naissances ne garde que « + ».
- **Sur un écran de 320 px, quand le bouton de niveau dit une longue raison** (Vacuole trop petite,
  famine, réticulum à bâtir) ou qu'un chantier avance, la vue du haut défile : le panneau du bas, lui,
  reste à sa place.
- **Clavier du téléphone ouvert**, la file et le bouton de niveau se retirent, sur tous les téléphones
  (l'ADR 0195 ne repliait le bouton qu'à 700 px de haut au plus) ; à 700 px de haut au plus, la proie
  visée aussi ; sous 360 px de large, ou à 560 px de haut au plus, toute la vue du haut.
- **Un nombre de cinq signes et plus** (« 2,81k », « 1,23M ») s'écrit un cran plus petit dans la case
  de son rôle, pour y tenir.
- **La raison du bouton de niveau éteint** (ADR 0195) reste sous la tête, au-dessus de la troupe.

## Mesure (C-17)

- `birthOffered` : une naissance lancée au nombre proposé, sans rien régler ; `birthOne` : avec
  « +1 ». `birthTyped`, `birthSlid` et `birthLast` ne changent pas.
- `oldTroops` : une troupe d'un niveau dépassé choisie ; `lockedTroops` : un niveau fermé touché ;
  `troopSheet` : toute troupe choisie.
- `birthLotMax` et `closedTroops` ne sont plus envoyés ; leurs noms restent dans la liste (C-16).

## Conséquences

- `TroopTiles`, `TroopTile`, `TroopLine`, `ArmyFolds` et `ClosedLevel` sont retirés, avec leurs
  textes et leurs styles (C-04).
- Le curseur commun (`ui/TroopSlider.tsx`) garde sa taille de ligne pour l'envoi au combat ; sa grande
  taille n'est plus que la piste et le nombre.
- Les textes de cette page (`@o27/data/centrosome`, `game/centrosomeText.ts`) ne sont plus dans le
  premier chargement : ils viennent avec elle (F-15), comme les notes de mise à jour (ADR 0183).
  374,4 Ko avant, 372,6 Ko après, pour un plafond de 375 Ko.
- Le moteur, les prix, les durées et la sauvegarde ne changent pas.
- La charte (§ 7, G-05, G-06, G-07) décrit cet écran.

## Ce qu'on vérifie

- `packages/client/src/game/army.test.ts` : les rôles, les niveaux, la troupe de l'ouverture.
- `packages/client/src/game/centrosomeView.test.ts` : le nombre proposé, la faim, l'aide, les gestes.
- `packages/client/src/ui/CentrosomePanel.test.ts` et `CentrosomeWiring.test.ts` : ce que dit chaque
  état, et chaque toucher.
- `packages/client/src/firstLoad.test.ts` : la page et ses textes ne viennent qu'à son ouverture.
- `scripts/essais/centrosome-fixe.cjs`, au navigateur, à 320 × 568, 375 × 812 et 1280 × 800 : tous les
  états, aucune pièce qui bouge, rien de coupé, « Annuler » qui rend tout ; et à 667 × 330.
