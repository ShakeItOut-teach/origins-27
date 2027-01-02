# Le Noyau, « hôtel de ville » de la cellule — conception

Date : 2026-11-26 · État : **demandé par le propriétaire** (« notre noyau […] devienne un peu
notre hôtel de ville […], cher à upgrader, qu'il augmente un peu toutes les stats et qu'il
bloque l'évolution des bâtiments », puis « Oui, construis »).

> **Changé en partie par les ADR 0279 et 0284 (01/01/2027).** Les améliorations apparaissent au palier
> 1, avec deux organites ; le Noyau au niveau 2 ouvre le palier 2.

## Les règles

- **Le Noyau est là dès le départ, au niveau 1.** On le touche dès que la cellule a ses
  emplacements ; on le monte dès que les améliorations apparaissent (palier 2). Une partie
  d'avant reçoit son Noyau au niveau 1.
- **Il commande la cellule** : aucun organite ne monte plus haut que lui. Seule la Vacuole peut
  avoir un niveau d'avance (`BALANCE.nucleusRule.storageAhead`), sinon la réserve ne pourrait
  pas contenir le prix du Noyau suivant et le joueur serait bloqué. Un test vérifie, jusqu'au
  niveau 20, que la réserve contient toujours ce prix.
- **Un Noyau en chantier ou en file compte déjà** : on peut mettre derrière lui l'organite
  qu'il débloque.
- **Il donne un peu à tout** : +2 % par niveau au-delà du premier sur toutes les statistiques ;
  −2 % sur les durées, les coûts, l'entretien et les pertes (`statPercentPerLevel`).
- **Il coûte cher** : ses prix étaient déjà trois à sept fois ceux des premiers organites.
  Sauf ses premiers rangs (ADR 0140) : le rang 2 coûte 120 ATP et 40 lipides et se bâtit en
  90 s, pour monter dans les dix premières minutes ; les rangs 3 et 4 rejoignent en progression
  régulière le prix et la durée du rang 5, qui ne changent pas, pas plus que ceux d'après.
- **Les évolutions** qu'il exprime à partir du palier 7 ne changent pas.
- Un organite déjà plus haut que le Noyau dans une partie en cours garde son niveau ; il attend
  que le Noyau le rattrape.
- Aucun plafond daté (règle du propriétaire du 25/11/2026) : le Noyau s'achète.

## La rotation des organites (lot 3)

Depuis le lot 3 (ADR 0104, où le propriétaire écrit : « pour monter ce coeur de la cellule, il
faut au moins 6 (+ ou - 1) bâtiments au bon niveau, et cela fait une rotation » ; ADR 0106,
0108), le Noyau ne demande plus seulement son prix :

- **Pour monter le Noyau au rang r, les organites de la ligne r doivent être bâtis au rang
  r − 1.** Un chantier ou une file ne compte pas pour eux ; pour le Noyau, si : la ligne
  demandée est celle du rang qui suit le Noyau prévu, chantiers compris.
- **Un organite que le palier du joueur n'a pas encore ouvert est ignoré** : la rotation n'est
  jamais une date déguisée.
- Les rangs 2 à 6 ne demandent que les quatre organites du tout début ; 4 à 7 organites dès le
  rang 9 (l'Emballeur et l'Estomac retirés, ADR 0135 ; le Spliceosome à la place des Jonctions, une fois la première
  recherche de cellules filles finie, ADR 0197) ; la ligne change à chaque rang. Au-delà du rang 13, deux lignes tournent : A aux rangs
  pairs, B aux rangs impairs.
- La table est dans `data` (`NUCLEUS_ROTATION`, `packages/data/src/progression.ts`) ; le
  moteur la lit (`nucleusNeeds`, `packages/core/src/rotation.ts`), le serveur la rejoue, les
  robots montent d'abord ce que le refus nomme.

| Rang du Noyau  | Organites demandés au rang d'avant                                               |
| -------------- | -------------------------------------------------------------------------------- |
| 2              | Centrale, Réserve, Cils                                                          |
| 3              | Centrale, Réserve, Fabrique                                                      |
| 4              | Centrale, Cils, Fabrique                                                         |
| 5              | Réserve, Cils, Fabrique                                                          |
| 6              | Centrale, Réserve, Cils, Fabrique                                                |
| 7              | Centrale, Fabrique, Pouponnière, Plasmide                                        |
| 8              | Réserve, Cils, Fabrique, Pouponnière, Plasmide                                   |
| 9              | Centrale, Fabrique, Pouponnière, Paroi, Récepteurs, Plasmide                     |
| 10             | Centrale, Réserve, Cils, Paroi, Plasmide                                         |
| 11             | Réserve, Fabrique, Pouponnière, Récepteurs                                       |
| 12             | Centrale, Cils, Paroi, Réticulum, Symbiosome, Plasmide                           |
| 13             | Réserve, Fabrique, Pouponnière, Récepteurs, Plasmide, Réticulum                  |
| 14, 16, 18, 20 | A : Centrale, Cils, Paroi, Symbiosome                                            |
| 15, 17, 19     | B : Réserve, Fabrique, Pouponnière, Récepteurs, Plasmide, Réticulum, Spliceosome |

## À l'écran

- La fiche du Noyau dit son rôle et son bonus (« +N % à tout »).
- Un organite bloqué ne montre ni prix ni bouton, mais « Le Noyau commande la cellule :
  montez-le d'abord au niveau N », avec un lien qui ouvre le Noyau.
- Un Noyau que sa rotation retient est refusé (`needsOrganelle`) avec ce qui manque : « Il vous
  manque : Centrale 8, Pouponnière 8, … », chaque organite en lien vers sa fiche, qui le monte.

## Plus tard, si on le décide

Des conditions entre les autres organites (par exemple Vacuole 6 demande Paroi 3), une tous les
cinq niveaux, toujours avec un bouton qui mène à l'organite demandé. Le Noyau a les siennes
depuis le lot 3 (la rotation, plus haut).
