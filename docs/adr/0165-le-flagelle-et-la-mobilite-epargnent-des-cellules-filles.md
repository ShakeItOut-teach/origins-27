# ADR 0165 — Décision du propriétaire : le Flagelle et la lignée Mobilité réduisent les pertes au combat

Date : 2026-12-23 · État : acceptée (questions et réponses du 23/12/2026). Ferme le premier point
resté ouvert de l'ADR 0112 (« Le Flagelle et la lignée de la Mobilité ne valent rien »).

## La question et la réponse

Question de Claude au propriétaire, le 23/12/2026, mot pour mot :

> « Le gène Flagelle. Il raccourcit les trajets de 20 %, mais au jour 17 ils sont déjà au plus court
> que le jeu permet : il ne sert donc presque à rien. C'est pareil pour la lignée Mobilité. A, mon
> conseil : ils réduisent les pertes au combat, −25 % pour le Flagelle et −20 % pour la lignée. B :
> on ne change rien. »

Sa réponse, mot pour mot :

> « Oui on peut faire la solution A. Mais de 15 et 10% respectivement »

Deuxième question de Claude, le même jour, mot pour mot :

> « Flagelle : le dessin A, avec des réductions de pertes qui se multiplient ? C'est mon conseil. »

Sa réponse, mot pour mot :

> « Flagelle dessin A, et étoiles dessinées pour l'avis »

Cette réponse choisit le dessin, sans parler de la multiplication. Claude lui a donc montré, le même
jour, ce qu'elle change pour un joueur sans le gène ni héros :

| Noyau | Survie | Morts sur 100, addition | Morts sur 100, multiplication |
| ----: | -----: | ----------------------: | ----------------------------: |
|    10 |      5 |                      57 |                            62 |
|    20 |      5 |                      37 |                            47 |
|    20 |      8 |                      25 |                            37 |

Troisième question de Claude, qui conseillait A, mot pour mot :

> « Pour les pertes au combat, choisissez-vous A, le nouveau calcul pour tous les joueurs, ou B,
> l'addition comme avant ? »

Sa réponse, mot pour mot (la fin parle de la carte) :

> « Validé pour le combat et les pertes. Ok 3 boutons »

**Le dessin A et la multiplication sont donc validés par lui.**

## Décision

- Le Flagelle : pertes au combat **−15 %**, au lieu de trajets −20 %.
- La lignée Mobilité : pertes au combat **−10 %**, au lieu de trajets −25 %.
- Les réductions de pertes se multiplient, pour tous les joueurs, au lieu de s'additionner.
- Le pictogramme du Flagelle : le dessin A, un fouet qui entoure trois cellules filles, au lieu d'une
  cellule qui nage.
- Rien d'autre ne change : les noms, la colonne et la ligne du Flagelle dans la grille, les prix, la
  lignée d'APEX que dessinent les gènes.

Ce qui suit est de Claude.

## Où l'effet joue

La statistique « Pertes au combat » (`losses`) existait déjà, pour la Survie, le Noyau et quatre
héros. Le moteur calcule d'abord les pertes du combat, puis en retire la part épargnée, sorte de
cellule par sorte, arrondie en dessous (`spareLosses`). Elle joue :

- à la chasse, gagnée ou perdue, contre une proie, un prédateur ou un Léviathan qu'on affronte ;
- en attaque, contre un organisme simulé ou un autre joueur ;
- en défense, tenue ou percée, contre les mêmes ;
- pour les renforts envoyés à un allié : ce sont les gènes de celui qui les envoie qui comptent ;
- au tournoi des APEX, en attaque et en défense, au pourcentage de l'entrée figée.

Elle ne joue pas pour la frappe d'un Léviathan sur la cellule, qui prend un dixième des cellules
filles, ni pour la famine : ce ne sont pas des combats. Elle ne change ni la force, ni l'issue, ni
le butin par survivante, ni les pertes de l'adversaire.

Les textes disent cela : « Vous perdez moins de cellules filles au combat, à la chasse comme en
attaque et en défense. », et pour la lignée « 10 % de pertes en moins au combat. » (le chiffre vient
des données).

## Le cumul

Les réductions de pertes **se multiplient**, comme l'entretien (ADR 0093) et les durées (ADR 0145) :
chacune s'applique à ce que les autres ont laissé (`COMPOUNDED`, `packages/core/src/stats.ts`). Le
total est arrondi au point le plus proche, puis s'arrête au plancher commun, −75 %
(`BALANCE.modifierFloorPercent`) : un quart des pertes au moins demeure, à l'arrondi près.

| Source                                              | Au plus haut |
| --------------------------------------------------- | -----------: |
| Noyau, 2 % par rang au-delà du premier              |        −38 % |
| Le même, au rang de plus de la terre ferme          |        −40 % |
| Survie, 5 % par niveau, huit niveaux                |        −40 % |
| Flagelle                                            |        −15 % |
| Lignée Mobilité                                     |        −10 % |
| Bonus propres de deux héros (Mosasaure, Cœlacanthe) |        −23 % |
| Tout réuni, sur la terre ferme                      |        −79 % |
| Ce que le jeu applique                              |        −75 % |

Les bonus propres des deux héros s'additionnent entre eux (`heroPercent`, −15 et −8 %), et leur somme
compte pour une seule source.

« −15 % » veut donc dire 15 % de morts en moins, à l'arrondi près, quoi que le joueur ait déjà. Entre
parenthèses, ce que donnait l'addition, la règle d'avant :

| Noyau | Survie |  Sans le gène |      Flagelle |  Et la lignée |
| ----: | -----: | ------------: | ------------: | ------------: |
|    16 |      0 | −30 % (−30 %) | −40 % (−45 %) | −46 % (−55 %) |
|    20 |      0 | −38 % (−38 %) | −47 % (−53 %) | −53 % (−63 %) |
|    20 |      3 | −47 % (−53 %) | −55 % (−68 %) | −60 % (−75 %) |
|    20 |      8 | −63 % (−75 %) | −68 % (−75 %) | −72 % (−75 %) |

Ce qu'il faut en savoir :

- **C'est une règle du moteur : elle touche aussi les joueurs sans le gène.** Qui a deux sources ou
  plus épargne moins qu'avant. Au Noyau 20 et à la Survie 8, sans gène ni héros, il reste 37 troupes
  perdues là où il en restait 25.
- **Chaque niveau de Survie sert**, sans héros de pertes : le plancher n'est jamais atteint. Avec
  l'addition, un joueur qui avait le gène et la lignée au Noyau 20 ne gagnait plus rien après la
  Survie 3.
- **Avec le gène, la lignée et un héros de pertes, le plancher peut encore être atteint.** Mosasaure
  seul y suffit : dès la Survie 7 au Noyau 21, à la Survie 8 au Noyau 20. Avec Mosasaure et Cœlacanthe, dès
  la Survie 7 au Noyau 20. S'il reste un niveau de Survie à acheter, sa fiche le dit alors,
  « Plancher atteint : le niveau suivant n'apporte rien de plus », sans promettre de suite. Le
  détail du Flagelle dit le total quand le plancher le coupe (« −71 % → −75 % », au Noyau 20 et à la
  Survie 8, avec ces deux héros).
- **La fiche de la lignée garde « 10 % de pertes en moins au combat » même là où le plancher la
  coupe.** Au Noyau 20 et à la Survie 8, avec Mosasaure seul, elle ferait passer de −73 à −76 % : le
  jeu s'arrête à −75 %.

La phrase « Plancher atteint : ce gène n'apporte rien de plus. » (ADR 0162) sert encore à
l'Essaimage, quand la durée des naissances est déjà au plancher.

## Les parties en cours

Aucune migration : la sauvegarde garde le nom des gènes, jamais leur effet. Un joueur qui a déjà le
Flagelle perd moins de cellules dès son prochain combat. Un groupe en route garde ses heures
d'arrivée et de retour, écrites au départ, et se bat avec le nouvel effet ; un combat déjà joué
garde ses pertes. Un site resté ouvert affiche l'ancien effet jusqu'à son rechargement ; le serveur
décide des pertes.

## Mesure

- Les robots ne prennent ni le Flagelle ni la lignée Mobilité (`packages/bots/src/genes.ts`) : leurs
  saisons sont identiques, avant et après. Détail au journal d'équilibrage du 23/12/2026.
- Le cumul multiplié, contre l'addition, sur neuf mondes et deux rythmes : sans le gène, la plupart
  des saisons sont les mêmes et trois mondes sur neuf bougent d'un jour au plus. Avec la lignée, le
  présent perd environ un dixième de troupes en plus et devient APEX dans quatre mondes au lieu de
  cinq. Tableau au journal.
- Pris au jour 17, l'ancien effet valait exactement zéro : les saisons avec lui et sans rien sont
  les mêmes, au point de puissance près.
- Ce qui se lira en ligne : la part des joueurs qui prennent le Flagelle à la ligne 3
  (`mutationShare`, ADR 0082 et 0162), et les pertes moyennes des attaques entre joueurs (`/stats`).
  Rien de nouveau à
  compter.

## Conséquences

- Les gènes ne raccourcissent plus aucun trajet. Restent le Noyau, les Cils, la Nage rapide, la
  Boussole, les Courants rapides de l'alliance, le compagnon et les héros.
- L'ADR 0096 (point 4), l'ADR 0112, `docs/specs/2026-11-24-palier-8-genes-et-lignees-design.md` et
  `docs/specs/2026-12-06-les-27-chemins-design.md` disent l'effet d'avant, avec un renvoi ici.
