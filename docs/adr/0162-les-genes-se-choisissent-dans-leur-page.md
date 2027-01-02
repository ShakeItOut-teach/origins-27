# ADR 0162 — Décision du propriétaire : les gènes se choisissent dans leur page

Date : 2026-12-23 · État : acceptée (demande et réponse du propriétaire du 23/12/2026).
Remplace, dans la conception des gènes en grille
(`docs/specs/2026-12-15-genes-en-grille-design.md`), le point 1 du § 1 : la fenêtre du palier 2
ne fait plus choisir. Le reste de l'ADR 0112 (deux gènes par ligne, le prix, les deux traits, la
confirmation, l'annonce de l'APEX) ne change pas.

## Ce que le propriétaire a dit

Le 23/12/2026, devant une capture de la fenêtre « Choisissez ce qu'elle devient. », mot pour mot :

> « On choisi quand on est dans les recherches des gènes pas à ce moment. On ne voit pas
> l'impact. Ça annonce juste l'ouverture de l'onglet, et là on nous dit de choisir deux gènes et
> sur cela impact notre mutation futur et que c'est non réversible. »

Claude lui a ensuite demandé si chaque gène devait montrer vers quel APEX il pousse, ou si l'APEX
restait une surprise jusqu'à la dernière ligne, où sa fenêtre l'annonce déjà (ADR 0112). Sa
réponse, mot pour mot :

> « Surprise »

## Décision

1. **Au palier 2, une fenêtre annonce seulement que les gènes sont ouverts.** Un bouton mène à la
   rubrique Gènes. Aucun gène n'y est montré ni nommé.
2. **Dans la rubrique, avant de toucher un gène**, la page dit de choisir deux gènes, que ce choix
   décide de la mutation future, l'APEX, et qu'il est définitif. La confirmation en deux temps
   reste (F-13).
3. **L'impact de chaque gène se voit avant de choisir** : son effet, en icône et en chiffre, sous
   lui.
4. **L'APEX reste une surprise** : la page dit que le choix en décide, jamais lequel ni comment.

## Ce qui est de Claude

Le propriétaire n'a pas donné ces détails ; ils sont la lecture de Claude.

- **Le mot APEX au palier 2.** Les familles de gènes ne se montrent qu'à leur palier (`genome`,
  F-03). L'APEX, lui, est nommé dès l'arrivée dans le jeu comme objectif de la saison : le dire ici
  n'ouvre rien en avance. Aucune famille ni lignée n'est nommée avant son palier.
- **Quand la fenêtre se montre.** Quand la première ligne est payable, hors de la rubrique Gènes,
  et quand rien d'autre n'est ouvert : ni fiche, ni bandeau, ni « À savoir » (G-18). Fermée, ou la
  rubrique visitée, elle ne revient pas de la visite. À la visite suivante elle revient tant que
  la ligne n'est pas prise, car le palier 3 dépend de ce choix. Le souvenir vaut pour une saison :
  une page restée ouverte d'une saison à l'autre l'annonce de nouveau.
- **Le tuto attend la fenêtre**, puis montre soit le premier gène (le bouton touché), soit le
  chemin, Plus puis la porte Gènes (la fenêtre fermée). Il ne passe plus au-dessus d'une fenêtre.
- **Les chiffres viennent de `BALANCE.mutations`** (B-24), avec les icônes déjà posées sur les
  effets des évolutions (`STAT_ICONS`, G-04). Les phrases qui écrivaient « un quart » le perdent :
  celle de la Voracité disait un quart quand le jeu donne 35 %.
- **Une ligne fermée ne montre aucun chiffre, ni dans la grille ni dans le détail** (F-03) : certains
  parlent de choses pas encore ouvertes. Toucher un de ses gènes dit sa phrase et quand sa ligne
  s'ouvre. Un gène écarté garde son chiffre dans son détail.
- **Le détail dit quand un gène n'apporte plus rien.** Les réductions du moteur s'arrêtent à un
  plancher (`BALANCE.modifierFloorPercent`). Un gène à prendre qui y mène montre le total avant et
  après ; un gène qui n'y change rien le dit. Le chiffre propre du gène reste dans la grille. L'effet
  des gènes ne change pas.
- **Le détail du gène touché est sous sa ligne**, et non plus sous toute la grille, où le bouton
  collé en bas le cachait au téléphone. Sur une ligne déjà prise, il reste sous la grille, pour ne
  pas couper les deux traits.
- **Le prix se range à côté de ce qui reste à toucher**, sur une ligne : au téléphone, les chiffres de
  la deuxième ligne de gènes passaient sinon sous le bouton.
- **La part des espèces par gène (QV-18)** vivait dans la fenêtre : elle est dans le détail du gène
  touché. Le serveur la donne à chaque ouverture de la rubrique, si une ligne est à choisir : son
  palier est atteint et ses gènes ne sont pas pris, même si le prix ou un organite manque
  (`choosableRow`). La ligne prise, elle ne se montre plus.
- **Cette part se compte par ligne.** Elle se montrait pour la première ligne seulement ; elle se
  montre maintenant aux trois. Le serveur la divise donc par les joueurs qui ont pris cette ligne
  (les gènes pris de la ligne, divisés par le nombre de gènes par ligne), et ne rend rien pour une
  ligne prise par moins de `MUTATION_SHARE.minPlayers` joueurs (ADR 0082). Depuis que les premiers gènes se
  prennent un par un (ADR 0279), qui n'en a pris qu'un compte pour un joueur entier : deux compteurs
  par ligne notent le gène pris seul et celui qui le complète. La forme de la réponse et
  la base ne changent pas.
- **Le « ? » de la rubrique ouvre la légende des icônes**, avec la règle qu'il disait déjà (G-60).
- **La bulle d'un tuto ouverte d'elle-même se referme si elle recouvre la consigne**, comme elle
  se refermait déjà sur l'élément montré. Sinon, à l'ordinateur, elle cachait la phrase que le
  propriétaire demande de lire. Ouverte d'un toucher, elle reste.

## La mesure (C-17)

`genesOpen` : l'annonce montrée (une annonce en panne ne compte pas). `genesOpenGo` : la page
ouverte depuis l'annonce. Leur écart dit combien de joueurs la ferment. `geneGrid`,
`geneRowConfirm` et `mutationShare` restent ; `mutationShare` se compte à l'ouverture de la
rubrique où une part se montre, pas gène par gène.

## Conséquences

- Rien ne change dans le moteur, la base, les prix ni la table de déblocage ; au serveur, seul le
  calcul de la part des espèces change. Un site resté
  ouvert garde l'ancienne fenêtre et envoie le même ordre `chooseGenes` (C-16). Une partie en cours
  au palier 2 voit l'annonce à sa prochaine visite, ou trouve la porte Gènes dans Plus.
- La fenêtre de choix, ses cartes, leurs styles et le texte « Choisissez ce qu'elle devient. »
  disparaissent.
