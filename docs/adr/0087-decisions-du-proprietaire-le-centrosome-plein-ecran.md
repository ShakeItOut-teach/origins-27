# ADR 0087 — Les décisions du propriétaire : le Centrosome plein écran

Date : 2026-12-09 · État : acceptée (demande du propriétaire du 09/12/2026) · changée en partie
par l'ADR 0131 (points 2, 3 et 4 : une ligne sans « +1 » ni mots, la barre aux quatre lots et
« Naître × n », l'explication de l'entretien dans le « ? ») et par l'ADR 0163 (point 2 : des cases,
l'armée d'abord ; point 3 : un panneau fixe, un curseur, un nombre à taper et « Max » ; le texte de
l'organite est dans le « ? ») et par l'ADR 0195 (point 4 : « Améliorer » est dans la tête, sous le nom)

## Contexte

Depuis le 08/12/2026, la fiche d'un organite ne monte pas plus haut que la moitié de l'écran.
L'ADR 0086 a gardé le bouton « Améliorer » et son prix collés en bas de ces fiches. Il notait
que le Centrosome restait à part : il liste toutes les cellules filles (dix-neuf au palier 8),
et chacune portait ses quatre boutons sur trois lignes. Il fallait défiler longtemps dans une
demi-fiche.

Le propriétaire a répondu, le 09/12/2026 : « Exception pour le centrosome il faut que cela
ouvre une fenêtre complète. Ya trop de choses à lire dessus. Que l'on puisse voir beaucoup de
lignes et choisir ses troupes. Ce n'est pas possible tel quel. »

Ce qui n'est pas entre guillemets n'est pas de lui.

## Décision

1. **Le Centrosome bâti s'ouvre sur tout l'écran** (`.organelle-sheet.is-full`), décidé par `game/sheetShape.ts`. C'est
   l'exception à la demi-fiche. Au Centrosome à bâtir, il n'y a pas encore de cellules filles :
   sa fiche garde la demi-hauteur.
2. **Une ligne par cellule fille** (`ui/TroopLine.tsx`) : son signe, son nom, ce contre quoi
   elle frappe double, son prix à l'unité, combien on en a, et « +1 ». Une cellule pas encore
   ouverte dit sur sa ligne combien de gènes il manque, et de quelle famille. Au téléphone
   (375 px), on voit sept lignes d'un coup ; il en tenait deux.
3. **Toucher une ligne choisit la cellule fille.** Ses autres boutons attendent dans une barre
   collée en bas (aujourd'hui `ui/TroopTray.tsx`) : le nombre qu'on écrit avec « Naître », « Max », le prix
   du lot et ce qui manque. Une cellule fermée y dit comment l'ouvrir, avec « Voir les gènes ».
   Sans choix, c'est la première cellule qu'on peut faire naître. Une naissance en cours s'y lit
   aussi, avec « Annuler ».
4. **Ce qui se lit une fois va après la liste**, pour qu'elle commence plus haut :
   l'explication de l'entretien (la famine, elle, reste en haut, en garance), le bouton
   « Améliorer » du Centrosome et son prix (`SheetAction` non collé, `pinned={false}`), puis le
   texte du Centrosome.
5. **Le prix d'un lot vient du moteur** (`trainingCost` dans `core`), le même que celui
   qu'encaisse l'ordre `trainTroop`.

## Lectures de notre part (proposition, pas de lui)

- Le bouton « Améliorer » du Centrosome demande maintenant de descendre sous la liste. Nous
  avons préféré la liste en haut : c'est ce qu'il a demandé pour cette fenêtre. S'il veut
  « Améliorer » visible dès l'ouverture, il peut aller sous le titre, au prix de deux lignes de
  cellules filles.
