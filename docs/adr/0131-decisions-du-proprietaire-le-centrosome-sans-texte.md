# ADR 0131 — Les décisions du propriétaire : le Centrosome sans texte

Date : 2026-12-16 · État : acceptée (demande du propriétaire du 15/12/2026) ; ce qui est marqué
« Lecture de Claude » est une proposition de notre part, pas de lui. Changée en partie par
l'ADR 0163 (points 1 et 2 : des cases à la place des lignes, leur nom écrit, un curseur et un
nombre à taper à la place des lots ; point 3 : l'armée d'abord, du plus haut
niveau au plus bas, la plus forte attaque d'abord à niveau égal ; points 4 et 5 : les niveaux fermés
se montrent d'un toucher), et par l'ADR 0200 (point 4 : le palier 4).
Change en partie l'ADR 0087 (points 2, 3 et 4), l'ADR 0096 (points 4, 6 et 7), l'ADR 0103
(point 1 : le nombre est celui du lot choisi) et l'ADR 0107 (point 4 : celles qui attendent ;
le geste `troopSheet`).

## Contexte

Le Centrosome fait naître les cellules filles. Depuis l'ADR 0096, chaque ligne portait son nom,
la proie qu'elle frappe plus fort, en mots, son prix, combien on en a et « +1 » ; la toucher
dépliait sa fiche dessous (attaque, défense, ce qu'elle porte, ce qu'elle mange, le temps de
naître, et une phrase sur la vitesse). Les cellules d'un niveau pas encore recherché n'avaient
pas de ligne : une seule phrase, sous la liste, disait le chemin du niveau suivant.

Le 15/12/2026, le propriétaire a écrit, mot pour mot :

> « Enlève le texte sur la vitesse, garde attaque défense et temps, cout et quantité déjà
> possédée. Tout ceci doit tenir dans 2 lignes max et ne plus développer l'onglet quand on clique
>
> Ordonne pour toutes en onglets, pas possibles à ouvrir si l'on a pas atteint le niveau de
> centrosome requis et de recherches faite pour les débloquer, cela donne du mystère.
> Mets un petit cadenas dessus et un son bloqué quand on clic pour voir les onglets impossibles à
> ouvrir. Laisse un point d'interrogation et explique ce qui est requis pour ouvrir. »

Ce qui n'est pas entre guillemets n'est pas de lui.

## Décision

1. **Deux lignes par cellule fille** (`ui/TroopLine.tsx`). La première : sa silhouette, son nom,
   et combien on en a (le signe de la couvée), à droite. La seconde, en signes et en chiffres :
   son attaque, sa défense, son temps de naître, et son prix à droite. Plus de phrase sur la
   vitesse. Chaque chiffre est dit au lecteur d'écran par une image nommée (« Attaque : 4 »),
   d'une clé à trou (F-07, F-11).
2. **Toucher une ligne la choisit ; rien ne se déplie** (`TroopStats.tsx` disparaît). La barre du
   bas, collée, montre la cellule choisie et la fait naître.
3. **Toutes à la suite, du niveau 1 au niveau 5** (`byLevel`, `game/centrosomeView.ts`), dans
   l'ordre du niveau de leur silhouette (ADR 0107).
4. **Les niveaux encore fermés suivent, sous cadenas** (`ui/ClosedLevel.tsx`), dès que la
   recherche des niveaux existe pour le joueur (palier 8, F-03) ; le moteur dit lesquels
   (`closedRanks`, `core/src/closed-ranks.ts`). Leurs silhouettes sont grises, chacune sous un
   petit cadenas gravé, sur le papier foncé cerclé de pointillés de ce qui est fermé (G-07, G-12),
   avec leur étiquette de niveau (G-06) ; ni nom ni ce qu'elles valent : le mystère reste. Une
   silhouette touchée est un bouton éteint (`aria-disabled`) : elle sonne **`refuse`** (G-22).
   L'ADR tranche ce seul cas : un ordre refusé reste la question 5 de l'ADR 0100, toujours ouverte.
5. **Ce qui est requis pour ouvrir se lit sous chaque niveau fermé**, sans rien toucher (règles
   F-03 et G-13 : un bouton éteint dit ce qui manque) : « Il vous manque : » et les organites à
   monter, chacun un lien vers sa fiche (ADR 0104), puis « Cellules filles de niveau 3 : recherche
   au Réticulum », un lien vers la recherche ; quand elle est lancée, le temps qui reste.
6. **Un « ? »** (`ui/CentrosomeHelp.tsx`) qui explique ce qui est requis pour ouvrir un niveau
   fermé : monter les organites nommés sous lui, puis lancer la recherche de son niveau au
   Réticulum. Il n'en parle que tant qu'un niveau reste fermé (F-03).

## Lecture de Claude (proposition, pas de lui)

- **Le « ? » en tête, pour tous les signes.** Il est posé en tête du Centrosome, et il dit aussi
  ce que veut dire chaque signe, ce que coûte l'entretien, et comment choisir et faire naître :
  sans mots sur les lignes, c'est là qu'on les apprend. Il ne parle que de ce que l'écran montre
  (F-03) : la défense avec les rivaux. Le cadenas qu'il montre est celui d'une cellule fille
  vraiment fermée pour ce joueur.
- **Le filet garance.** Une silhouette touchée marque son niveau d'un filet garance à gauche, et
  ce qui lui manque passe à l'encre : on voit tout de suite où lire.

- **« Ordonne pour toutes en onglets ».** Nous l'avons lu comme : une ligne par cellule fille,
  toutes à la suite, les fermées comprises. L'autre lecture serait de vrais onglets, un par
  niveau, ceux des niveaux non atteints sous cadenas. Nous ne l'avons pas prise : au téléphone,
  cinq onglets de plus au-dessus d'une liste font une rangée de plus et cachent les cellules
  qu'on a. S'il voulait de vrais onglets, la liste par niveau s'y prête : chaque niveau deviendrait
  un onglet.
- **Un niveau fermé est une ligne, pas quatre.** Ses quatre silhouettes se suivent sur la même
  ligne, sous leur cadenas, et ce qui manque est écrit une fois, dessous : c'est le même pour
  les quatre. Quatre lignes répéteraient quatre fois la même phrase.
- **Le niveau acquis par la recherche, pas le niveau du Centrosome.** Le moteur ouvre une cellule
  fille par la recherche de son niveau au Réticulum, et cette recherche demande des organites à
  un certain niveau (`rankNeeds`), le Centrosome parmi d'autres selon le niveau. C'est ce
  qu'écrit la ligne « Il vous manque : … ». Rien n'est changé dans la table de déblocage.
- **Les cellules des 27 chemins** n'ont pas de cadenas : leur branche les ouvre, et seulement à
  qui l'a prise (ADR 0112) ; tant qu'elle ne l'est pas, elles n'existent pas à l'écran.
- **Les lots « +1 », « +10 », « +100 », « Max »** dans la barre du bas, et un seul bouton
  « Naître × n ». Le champ où l'on écrivait un nombre et le « +1 » de chaque ligne disparaissent :
  une ligne tient alors en deux lignes, et l'on choisit d'un pouce. Le lot choisi reste le même
  d'une cellule fille à l'autre. « Max » fait naître ce que permet le moteur (`maxTrainable`),
  et au moins une : sans rien en poche, le bouton dit ce qui manque au lieu de se taire.
  Une naissance en cours n'éteint pas « Naître » : le lot s'ajoute à la file (ADR 0096).
- **En tête, la force de toutes** : le nombre, l'attaque et la défense de toutes les cellules
  filles, à la maison et en sortie, comptés par le moteur (`troopForce`, `aliveParty`,
  `core/src/troop-force.ts`), puis ce qu'elles mangent par heure. La ligne d'une cellule fille
  compte aussi celles qui sont en sortie, comme la tête : la somme des lignes est le nombre d'en
  tête.
- **Ce qu'elle porte et ce qu'elle mange seule** ne sont plus sur la ligne : il ne les a pas
  gardés. Ce que mange un lot reste dans la barre (ADR 0103) ; ce qu'elle porte se lit au
  pillage. La proie qu'elle frappe plus fort et la phrase de son rôle passent dans la barre, pour
  la cellule choisie.
- **Les signes.** Trois dessins gravés neufs (`game/glyphsTroopStats.ts`) : l'attaque, une pointe
  qui perce une membrane ; le temps de naître, une montre de poche (retirée par l'ADR 0163, qui
  montre le temps par l'icône au trait) ; le nombre qu'on en a, une
  couvée de trois cellules. La défense reprend l'écu de la rubrique Défense (celui de la garde
  des rivaux) ; le cadenas, celui des gènes fermés. Le prix garde les signes des ressources.

## Ce que cela change dans les autres ADR

- **ADR 0087**, point 2 : la ligne n'a plus le « ×2 » en mots, ni « +1 » ; elle a l'attaque, la
  défense et le temps de naître. Point 3 : la barre n'a plus de champ ni « Max · n » ; elle a les
  quatre lots et « Naître × n ». Point 4 : l'explication de l'entretien passe dans le « ? ».
- **ADR 0096**, point 4 : plus de fiche dépliée, plus de phrase sur la vitesse. Point 6 : ce
  qu'une cellule mange seule ne se lit plus ; la tête garde l'entretien de toutes, par heure.
  Point 7 : la tête montre aussi l'attaque et la défense de toutes ; « Faire naître » n'a plus
  d'intertitre ; les cellules fermées sont sous cadenas, à la suite (il n'y avait plus de
  « Fermées · n » depuis l'ADR 0112).
- **ADR 0103**, point 1 : l'entretien ajouté est celui du lot choisi (+1, +10, +100 ou Max),
  au lieu du nombre écrit ; la famine se calcule sur ce lot.
- **ADR 0107**, point 4 : les silhouettes immobiles sont celles des niveaux fermés, grises, sous
  cadenas. Le geste `troopSheet` compte désormais une cellule fille choisie d'un toucher.

## Ce que cela coûte

- Les mots disparaissent de la ligne : il faut le « ? » pour apprendre les signes la première
  fois. Il est en tête, et chaque chiffre reste dit au lecteur d'écran.
- Au palier 8, trois niveaux fermés prennent de la place sous la liste : environ un écran de
  téléphone, avec ce qui manque à chacun.
- Le nombre libre (taper 37) n'existe plus : 37 cellules, c'est « +10 » trois fois et « +1 »
  sept fois, ou « Max ».
- Trois dessins de plus à tenir dans la charte.

## Mesure (règle C-17)

- `lockedTroops` : une cellule fille fermée touchée. Beaucoup de touchers diront que le mystère
  attire, ou que le cadenas ne se comprend pas.
- `foldHelpCentrosome` : le « ? » du Centrosome ouvert. Beaucoup d'ouvertures diront que les
  signes ne se lisent pas seuls.
- `birthLotTen`, `birthLotHundred`, `birthLotMax` : les lots lancés. On saura si « +1 » suffit,
  ou si les gros lots servent.
- `troopSheet` reste : une cellule fille choisie.

## Conséquences

- Les textes neufs sont dans `packages/data/src/i18n/fr/centrosome.ts` et `en/centrosome.ts`.
  Les anciennes clés de la fiche (`centro.stat.*` sauf `eatsValue`, `centro.make.title`), du
  champ et des boutons (`action.train*`) et `label.troops` disparaissent.
- `ui/RankPath.tsx` disparaît : le chemin de chaque niveau fermé est écrit sous lui
  (`levelPathText`).
- Le son `refuse` entre dans `CUES` ; tout bouton marqué `aria-disabled` le joue au lieu du clic
  (`buttonCue`, `sound/useSound.ts`).
- Rien ne change dans le moteur pour les règles, ni côté serveur, ni dans l'équilibrage ou la table
  de déblocage : `troopForce` et `closedRanks` ne font que compter ce que le moteur sait déjà.
