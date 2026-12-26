# ADR 0201 — Les Jonctions retirées, l'aide et les dons suivent les recherches de l'alliance

Date : 2026-12-25 · État : le retrait et les deux recherches sont **décidés par le propriétaire** ; le détail est **choix de
Claude, à confirmer** partout où c'est écrit. Branche `jonctions-retirees`, partie de `prochaine-version`. Sauvegarde :
version 41. Pas de migration de la base.
Change en partie l'ADR 0104 (les Jonctions, l'ambassade, l'ordre de changer de bannière), l'ADR 0125 (sa page), l'ADR 0176
(son rôle), l'ADR 0188 (son « ? »), l'ADR 0200 (ce que demande le niveau 4 des cellules filles). Suit l'ADR 0135, partie 6
(`RETIRED_ORGANELLES`), et l'ADR 0136 (le remboursement). Complète l'ADR 0038 et l'ADR 0203.
Changée en partie par l'ADR 0197 (25/12/2026) : le niveau 4 et la sortie des eaux demandent aussi le Spliceosome.

**Cette branche ne part pas en ligne seule** : voir « Équilibre ».

## Contexte

Le propriétaire, le 25/12/2026, mot pour mot :

> Donc on retire jonction et les aides etc dépendent de l'avancement des recherches de l'alliance maintenant

> « 37. Remplacer les Jonctions par le Spliceosome ? Oui mais qui arrive au bon moment. »

À la question 42, ouvrir « Dons généreux » et « Entraide vive » tout de suite, sans attendre le niveau 25 de l'alliance :

> « 42 oui »

Les Jonctions donnaient un don par jour et un point d'aide de plus par niveau, à chaque joueur séparément, et abritaient le
changement de bannière.

## Décision

1. **Le bâtiment Jonctions disparaît**, par le même mécanisme que l'Emballeur et l'Estomac. Il ne se voit plus, ne se bâtit
   plus, ses ordres sont refusés. Le Noyau, le niveau 4 des cellules filles et la sortie des eaux ne le demandent plus.
2. **Deux recherches d'alliance nouvelles**, ouvertes dès le début, sur la page des dons :

   | Recherche     | Par niveau              | Au niveau 5        |
   | ------------- | ----------------------- | ------------------ |
   | Dons généreux | 2 dons de plus par jour | 30 dons            |
   | Entraide vive | 2 points d'aide de plus | 30 % d'un chantier |

   Leurs paliers de points sont ceux des neuf autres.

3. **L'alliance s'ouvre comme avant**, au même palier. Changer de bannière ne demande plus de bâtiment.
4. **Tout le prix payé est rendu** : les niveaux bâtis, le chantier en cours, les chantiers de la file.

**Choix de Claude, à confirmer :**

5. **Les deux recherches sont dans la branche « Croissance ».** La spécification du 01/12 les mettait dans une branche
   « Symbiose » ; l'arbre en trois branches n'est pas encore dessiné, et une quatrième colonne pour quelques jours
   changerait la page deux fois.
6. **Dans chaque bannière, elles passent après les neuf autres.** L'ordre où les membres font monter les recherches est tiré
   au sort par monde et figé pour la saison. Les glisser dedans aurait changé l'ordre des neuf autres en pleine saison. À
   chaque niveau, les membres montent donc les neuf d'abord. Leurs points se partagent maintenant entre onze recherches : les
   neuf anciennes avancent un peu moins vite.
7. **Une alliance qui avait tout fini reprend par « Dons généreux ».**
8. **Le prix rendu est celui d'aujourd'hui**, avec les gènes et le Noyau que le joueur a maintenant : ce qu'il avait payé
   niveau par niveau n'est pas gardé. Les chantiers de la file rendent leur prix noté, au juste. Le niveau 1 offert
   par la version 24 est rendu lui aussi : un petit cadeau.
9. **Une saison déjà fermée n'est pas touchée** : son classement est figé.
10. **Le niveau 4 des cellules filles demande trois organites au lieu de quatre**, au niveau 12 : Centrosome, Réticulum,
    Récepteurs. La branche du Spliceosome y mettra le sien.
11. **L'organite garde son identifiant, son nom et son dessin dans le code**, comme les deux premiers retirés : les vieilles
    sauvegardes se relisent. Sa gravure quitte le site.

## Ce qui change pour un joueur

- L'aide d'un allié plafonne à 30 % au lieu de 39 %, et les dons à 30 par jour au lieu de 39 (40 et 40 avec le
  rang de la terre ferme). Au jour 10, chez les robots : 22 % et 22 dons, contre 33 % et 33 dons. En échange, rien à bâtir.
- La puissance baisse de ce que donnaient les niveaux des Jonctions, pour tous ceux qui en avaient. Le concours de la
  semaine n'y perd rien : sa base baisse d'autant.
- **Sortir des eaux demande 11 organites au rang 20 au lieu de 12**, jusqu'au Spliceosome. Compté dans `APEX_ORGANELLES` :
  quatorze organites, moins les trois retirés.
- Sur la cellule, sa place reste vide. Aucun autre organite ne bouge.

## La sauvegarde

La version 41 ajoute `donations` et `helping` aux recherches de l'alliance et retire les Jonctions. Une partie plus ancienne
lit les deux recherches à zéro. En version 41, une recherche absente est refusée : la sauvegarde est abîmée.

Le remboursement va aussi dans le cliché de la dernière présence, pour que le bilan du retour ne le raconte pas comme un
gain. Une fenêtre d'annulation ouverte sur les Jonctions se ferme. Si le chantier en cours part, le premier de la file
démarre, une fois tous les retraits faits. Relire deux fois ne rembourse qu'une fois.

Un site resté ouvert (C-16) : ses dons aux neuf recherches passent ; bâtir ou améliorer les Jonctions est refusé ; il ne sait
pas lire la version 41 et propose de recharger (R-06). Le serveur part avant le site (ADR 0180), donc le cas inverse n'existe
pas. Aucune colonne de la base ne contient une recherche d'alliance : tout est dans la partie du joueur, il n'y a rien à migrer.

### À mettre en ligne avant le 30/12/2026 à 15 h 54 UTC

À cette heure commence le jour 9 de la saison 2, celui où les alliances s'ouvrent, et les Jonctions avec elles. Avant, aucune partie
du serveur n'a ni l'une ni les autres : la relecture n'a rien à repartager ni à rembourser. Le nouveau serveur doit donc écrire la
version 41 ou une plus récente avant cette heure. Une partie écrite avant se relit juste, même des jours plus tard.

Si l'ancien serveur écrit encore après, deux corrections du code sont à faire **avant** la mise en ligne :

1. **Les points d'alliance en attente** (`readResearch`, `save-donations.ts`). La relecture d'une version plus ancienne que 41
   repartage entre onze recherches des points déjà comptés dans neuf : des recherches déjà montées perdraient un niveau. Il faut
   d'abord verser ces points jusqu'au `now` de la partie, dans l'ordre des neuf seules (`techOrder` sans `JOINED_TECHS`), poser
   `syncedAt` à ce `now`, puis ajouter les deux recherches à zéro. À faire dans `player.ts`, là où `worldSeed` et `now` sont connus.
2. **Le remboursement des Jonctions** (`save-organelles.ts`). Il arrive à l'heure de la dernière visite : la réserve peut
   dépasser son plafond, donc l'absence ne produit plus rien et les récoltes rentrées sont perdues ; une attaque peut aussi en
   prendre une part avant que le joueur l'ait vu. Il faut le garder à part jusqu'à la visite, par exemple dans un coffre de
   récompense, qui entre en entier et ne se pille pas. Déplacer l'appel après `advance` ne suffit pas : la partie relue est déjà à
   la version du moteur, et ses Jonctions sont effacées.

## Équilibre

Quarante saisons de robots, huit mondes par rythme, médiane (de la plus tôt à la plus tard). « Neutre » : un essai hors du
dépôt, avec un douzième bâtiment sans effet, au prix et à la place des Jonctions.

| Rythme               | Tout au rang 20, avant     | Après          | Avec un douzième bâtiment neutre |
| -------------------- | -------------------------- | -------------- | -------------------------------- |
| Dix visites par jour | 23 (22 à 24)               | 21,5 (20 à 22) | 24 (22 à 24)                     |
| Grand pilleur        | 23 (21 à 24)               | 20,5 (19 à 22) | 24 (22 à 25)                     |
| Quatre visites       | 22 (22 à 23)               | 20,5 (20 à 21) | 23 (22 à 23)                     |
| Deux visites         | 22,5 (22 à 23)             | 21,5 (21 à 22) | 24 (23 à 25)                     |
| Ne pille jamais      | après la fin (25 au mieux) | 24 (21 à 27)   | 27 (25 au mieux)                 |

**La saison finit un jour et demi à deux jours et demi plus tôt**, alors que le propriétaire veut « que le jeu finisse en 27
jours et las 23 ». La cause est le bâtiment en moins, pas les recherches : avec les deux recherches et les Jonctions
gardées, les dates ne bougent pas (23, 23, 22, 22). Un douzième bâtiment les ramène au jour 23 ou 24.

**Des contrôles d'équilibre sont donc rouges, et aucun n'a été touché** : trois tests de `packages/bots/src/human.test.ts`, et
treize sur trente dans `pnpm test:mondes`. Ils disent vrai. Cette branche attend celle du Spliceosome, qui rend un douzième
bâtiment ; les deux partent en ligne ensemble, et c'est leur somme qu'il faut remesurer. La liste est dans
`docs/equilibrage/journal.md`.

## Mesure (C-17)

`donationOne`, `donationMany` et `donationsGiven` (ADR 0203) comptent les dons à ces deux recherches comme aux neuf autres.
En plus, `givenToDonations` compte les dons donnés à « Dons généreux », et `givenToHelping` ceux donnés à « Entraide vive », par
jour et par palier, à chaque ordre accepté. Rapportés à `donationsGiven`, ils disent si les joueurs les choisissent. Les neuf
autres ne sont pas suivies une par une.

## Écarté

- **Garder les Jonctions sans effet jusqu'au Spliceosome** : les dates tiendraient, mais le joueur paierait un bâtiment pour
  rien, et on le lui rendrait quelques jours plus tard.
- **Relever un prix ou un niveau pour garder le jour 23** : c'est le travail du Spliceosome, et une décision du propriétaire.
- **Tirer au sort l'ordre des onze recherches** : voir le point 6.
