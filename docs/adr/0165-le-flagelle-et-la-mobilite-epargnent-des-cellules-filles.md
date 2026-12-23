# ADR 0165 — Décision du propriétaire : le Flagelle et la lignée Mobilité réduisent les pertes au combat

Date : 2026-12-23 · État : acceptée (question et réponse du 23/12/2026). Ferme le premier point
resté ouvert de l'ADR 0112 (« Le Flagelle et la lignée de la Mobilité ne valent rien »).

## La question et la réponse

Question de Claude au propriétaire, le 23/12/2026, mot pour mot :

> « Le gène Flagelle. Il raccourcit les trajets de 20 %, mais au jour 17 ils sont déjà au plus court
> que le jeu permet : il ne sert donc presque à rien. C'est pareil pour la lignée Mobilité. A, mon
> conseil : ils réduisent les pertes au combat, −25 % pour le Flagelle et −20 % pour la lignée. B :
> on ne change rien. »

Sa réponse, mot pour mot :

> « Oui on peut faire la solution A. Mais de 15 et 10% respectivement »

## Décision

- Le Flagelle : pertes au combat **−15 %**, au lieu de trajets −20 %.
- La lignée Mobilité : pertes au combat **−10 %**, au lieu de trajets −25 %.
- Rien d'autre ne change : les noms, le dessin, la colonne et la ligne du Flagelle dans la grille,
  les prix, la lignée d'APEX que dessinent les gènes.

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

Les sources **s'additionnent**, puis s'arrêtent au plancher commun des réductions, −75 %
(`BALANCE.modifierFloorPercent`) : un quart des pertes au moins demeure, à l'arrondi près.

| Source                                              | Au plus haut |
| --------------------------------------------------- | -----------: |
| Noyau, 2 % par rang au-delà du premier              |        −38 % |
| Le même, au rang de plus de la terre ferme          |        −40 % |
| Survie, 5 % par niveau, huit niveaux                |        −40 % |
| Flagelle                                            |        −15 % |
| Lignée Mobilité                                     |        −10 % |
| Bonus propres de deux héros (Mosasaure, Cœlacanthe) |        −23 % |
| Somme                                               |       −128 % |
| Ce que le jeu applique                              |        −75 % |

**Jamais zéro perte dans un grand combat, mais le plancher est atteint**, et il l'était déjà avant :
Noyau 20 et Survie 8 font −78 % à eux seuls. Ce que cela donne :

| Noyau | Survie | Sans le gène | Flagelle | Et la lignée |
| ----: | -----: | -----------: | -------: | -----------: |
|    16 |      0 |        −30 % |    −45 % |        −55 % |
|    20 |      0 |        −38 % |    −53 % |        −63 % |
|    20 |      3 |        −53 % |    −68 % |        −75 % |
|    20 |      8 |        −75 % |    −75 % |        −75 % |

Deux effets de l'addition, à connaître :

- 15 points retirés à ce que le Noyau a laissé pèsent plus que 15 % : au Noyau 20, le Flagelle évite
  environ un quart des morts restantes (de 62 à 47 pour cent), la lignée ensuite un cinquième ;
- un joueur qui a le gène et la lignée au Noyau 20 n'a plus rien à gagner après la Survie 3. Les
  niveaux 4 à 8 (74 400 sucre, 49 600 briques, 9 920 protéines) ne lui donnent rien : la fiche de la
  Survie le dit alors, « Plancher atteint : le niveau suivant n'apporte rien de plus », sans promettre
  de suite.

**Reste ouvert, à trancher par le propriétaire.** Claude conseille que les pertes se multiplient,
comme les durées et l'entretien (ADR 0093, ADR 0145) : « −15 % » voudrait alors dire exactement 15 %
de morts en moins, et chaque niveau de Survie servirait encore. C'est une règle du moteur, elle
toucherait aussi les joueurs sans le gène : elle n'est pas dans ce changement.

La phrase « Plancher atteint : ce gène n'apporte rien de plus. » (ADR 0162) sert donc encore : au
Flagelle, dès le Noyau 19 avec la Survie 8. Le code reste.

## Les parties en cours

Aucune migration : la sauvegarde garde le nom des gènes, jamais leur effet. Un joueur qui a déjà le
Flagelle perd moins de cellules dès son prochain combat. Un groupe en route garde ses heures
d'arrivée et de retour, écrites au départ, et se bat avec le nouvel effet ; un combat déjà joué
garde ses pertes. Un site resté ouvert affiche l'ancien effet jusqu'à son rechargement ; le serveur
décide des pertes.

## Mesure

- Les robots ne prennent ni le Flagelle ni la lignée Mobilité (`packages/bots/src/genes.ts`) : leurs
  saisons sont identiques, avant et après. Détail au journal d'équilibrage du 23/12/2026.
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
