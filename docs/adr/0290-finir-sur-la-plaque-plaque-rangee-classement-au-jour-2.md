# ADR 0290 — Décisions du propriétaire : « Finir » sur la plaque, la plaque rangée, le classement au jour 2

Date : 2027-01-02 · État : décidé par le propriétaire (02/01/2027) ; ce qui n'est pas entre guillemets
est de Claude, et reste à lui confirmer. Change en partie l'ADR 0289 (« Finir » est codé ; le classement
s'ouvre au jour 2), l'ADR 0179 (ce qui se lit sur l'eau : le minuteur, ou le bouton « Finir »),
l'ADR 0182 (la place du minuteur, calculée aussi pour un bouton) et l'ADR 0250 (la première ligue réglée).

## Contexte

Trois réponses du propriétaire, le 02/01/2027, mot pour mot. Au choix entre A, le temps restant devient le bouton
« Finir 35 min », et B, un petit rond à côté du bâtiment :

> « Finiar A »

Sur la place des bâtiments :

> « Pré range les bâtiments par section : troupes, héros, production »

À la proposition de montrer la place sur 500 à la fin du guide, en sachant que le classement s'ouvrait au jour 4 :

> « Non le classement s'ouvre au jour 2(après le 1) »

## Décision

1. **« Finir » sur la plaque.** Quand les accélérateurs suffisent pour finir le chantier, son minuteur devient une
   pilule blanche : le double chevron, « Finir », le temps qui reste. Elle a 44 px au doigt, 32 à l'œil. C'est le même
   choix, le même ordre et la même dépense que « Finir » dans la fiche (`core/boost.ts`). S'ils ne suffisent pas, le
   minuteur reste un minuteur : aucun bouton éteint. Pendant qu'on tient un organite ou qu'on choisit une couleur,
   le minuteur revient. Un refus du serveur ouvre la fiche de l'organite, qui dit pourquoi. Pendant le guide, à l'étape
   qui demande de finir, il répond comme le bouton de la fiche ; aux autres étapes, seul ce qui est entouré répond.
   Il ne répond pas pendant les 0,4 s qui suivent son arrivée : le second toucher d'un double toucher sur « Améliorer » tombe
   parfois sur lui quand la fiche se ferme, et dépensait les accélérateurs (relecture du 02/01/2027).
2. **Sa place.** Il se pose comme le minuteur, du côté où il ne couvre ni un autre organite, ni un niveau, ni une
   pastille, ni l'organite en chantier. Sur les petits écrans il peut mordre sur le bord de la cellule.
3. **La plaque rangée.** Les places d'origine font trois groupes, avec un vide entre deux, sans trait ni titre :

   | Groupe     | Où       | Organites                                                                     |
   | ---------- | -------- | ----------------------------------------------------------------------------- |
   | Production | à gauche | Mitochondrie, Réticulum lisse, Vacuole                                        |
   | Héros      | à droite | Plasmide, Symbiosome, Paroi                                                   |
   | Troupes    | en bas   | Spliceosome, Centrosome, Réticulum rugueux, Cils, puis le Récepteur, à gauche |

   Le Symbiosome est la maison des héros. Trois organites n'ont pas de groupe à eux et vont au plus proche : le
   Plasmide (les gènes) et la Paroi (la défense, où sert le héros défenseur) à côté du Symbiosome ; le Récepteur
   (l'espionnage) après les troupes, parce qu'il prépare leurs attaques. Les Cils raccourcissent les trajets des troupes, le
   Réticulum rugueux ouvre les troupes plus fortes. Les organites retirés gardent une place dans les vides.

4. **Qui a déjà déplacé un organite ne voit rien bouger.** Un seul déplacement garde la place de tous ceux qu'il
   voyait. Seul un organite qui s'ouvre plus tard prend la place neuve, ou la plus proche qui soit libre. Qui n'a rien déplacé
   voit la plaque rangée.
5. **Le classement au jour 2.** La puissance, le classement et les ligues s'ouvrent au minuit qui commence le jour 2 de la
   saison. Le reste garde son jour : l'océan au jour 3 ; le concours, les prédateurs et les évolutions au jour 4. Un joueur
   arrivé tard passe d'abord les paliers 0 à 5.
6. **Un demi-palier.** La table de déblocage reçoit la ligne 5,5 : un jour, trois éléments d'écran, aucun ordre. La
   partie gardée ne retient que des paliers entiers ; `openTier` (`core/unlock.ts`) ajoute le demi-palier quand le palier 5 est
   ouvert et que le jour est venu. Moteur, serveur, robots et écrans lisent la même ligne. Un lecteur qui regarderait encore
   le palier gardé verrait le classement au jour 3, jamais trop tôt. Ni renumérotation, ni version de sauvegarde, ni
   migration. Un essai interdit à un demi-palier de porter une condition ou un ordre.

## Conséquences

- La première récompense de ligue tombe au minuit qui finit le jour 2, au lieu du jour 4 : deux de plus par saison. Trois
  des 48 empreintes figées de `births.test.ts` changent pour cela seulement ; avec l'ancien palier, le code redonne les anciennes.
- L'onglet Saison arrive au jour 2 avec la seule page du classement, sans rangée ; le concours l'y rejoint au jour 4.
- Le tuto du classement passe avant celui de l'océan, et la table des chapitres gagne « Le classement » ; le chapitre du jour 4
  s'appelle « Le concours ».
- Le guide finit le plus souvent au jour 1 : sa fenêtre de fin ne dit toujours pas la place. Rien n'y change.
- Le classement ne parle que de ce qui est ouvert : son « ? » ne compte les zones qu'au jour 3 et les évolutions qu'au
  jour 4, et la fin de son tuto ne nomme plus le concours.
- Trois vieilles notes de nouveautés qui nomment le concours ou les évolutions attendent maintenant le jour 4.
- Un geste de plus à compter, « Finir » sur la plaque (C-17).
- Une heure offerte au départ fait paraître « Finir » dès le premier chantier, comme dans la fiche.

## Écarté

- Renuméroter les paliers pour glisser le classement avant l'océan : toutes les parties gardées seraient à convertir.
- Passer le classement au palier 6 : il ouvre au jour 3, avec l'océan.
- Un bouton éteint sans accélérateur : un refus permanent posé sur la cellule.
- Demander une confirmation avant de finir : la fiche n'en demande pas, et le chantier peut coûter plusieurs heures
  d'accélérateurs dans les deux cas.
