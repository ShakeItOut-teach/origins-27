# ADR 0200 — Les troupes de niveau 2 n'attendent plus le jour 5

Date : 2026-12-25 · État : acceptée pour la règle, les choix de Claude restent à confirmer. Branche `troupes-sans-jour`,
partie de `prochaine-version`. Complète l'ADR 0104 (décision 6B) et l'ADR 0112. Change
l'ADR 0131 (point 4 : le palier 5, plus le palier 8) et l'ADR 0176 (point 6 : la phrase du Réticulum). Ni migration, ni
format de partie, ni prix, ni durée, ni niveau demandé.

## Contexte

La recherche du niveau 2 des cellules filles et le Réticulum, où elle se lance, étaient au palier 8, donc au jour 5, même
pour qui avait les organites et les ressources dès le jour 2.

Le propriétaire a tranché le 25/12/2026, mot pour mot :

- « ne bloquons pas le jour 5 mais bien seulement par les ressources nécessaires et le temps. Donc dès que les T2 sont
  recherchées le bâtiment s'ouvre possiblement à construire » ;
- à la question « La recherche des troupes T2 attend aujourd'hui le jour 5. La laisser ainsi ? » : « non c'est trop long si on
  est actif on est sans possibilité de monter nos troupes ».

## Décision

1. **Le Réticulum, sa recherche (`researchRank`), les cellules filles de niveau 2 à 5 et leur élément d'écran (`rank2Troops`)
   passent du palier 8 au palier 5**, celui des rivaux : première chasse gagnée, jour 2 au plus tôt. Il ne reste ensuite que
   les organites au niveau 4, 200 / 200 / 50 et une heure de recherche. **Palier 5 et non 4 : choix de Claude, à
   confirmer.** Voir « Ce qui reste d'une date ».
2. **Les niveaux 3 à 5 suivent.** Ils n'avaient plus de date à eux ; laissés au palier 8, on aurait pu rechercher le niveau 3
   sans pouvoir faire naître ses cellules.
3. **La grille des gènes et la recherche militaire (`drill`) gardent le jour 5.** Pour la recherche militaire, c'est un **choix
   de Claude, à confirmer** : ouverte avec le niveau 2, elle ne rend personne plus fort au jour 5 (tableau du journal), et ce
   serait deux nouveautés à la fois (règle n° 1).
4. **À l'écran**, la rubrique « Cellules filles » de l'onglet Évoluer, le lien du Centrosome et les niveaux sous cadenas suivent
   `rank2Troops`. L'arbre de la recherche militaire attend toujours `militaryResearch` : avant, ni la page ni
   le lien du Centrosome ne disent « Recherche militaire », et le seul « ? » de la page nomme le prix du niveau, et les gains du Réticulum à qui vient de lui (G-60). Un
   organite encore fermé que demande un niveau n'est pas nommé : l'écran dit seulement le jour où il s'ouvre (F-03). La règle
   du moteur ne change pas.
5. **Le tuto du niveau 2 vient au chapitre 5, et seulement quand sa recherche peut partir** (`tutorialTimely`). Lancé plus tôt,
   il resterait affiché un jour entier et retiendrait ceux de l'océan. « Peut partir » se demande au moteur : organites au
   niveau et ressources en main. Il est fait dès que la recherche court ou que le niveau
   2 est acquis (`tutorialGoal`). **Choix de Claude, à confirmer.**
6. **Une note de nouveauté** (`strongerSooner`) le dit aux joueurs. Celle de l'arrivée du Réticulum suit son nouveau palier et
   dit « les recherches », les évolutions n'étant pas encore ouvertes à ce palier (F-03). Elle annonce « des cellules filles plus
   fortes », plus la recherche militaire, fermée jusqu'au palier 8. **La fiche du Réticulum aussi** : « Ouvre des cellules
   filles plus fortes. » (« Opens stronger daughter cells. ») remplace « Ouvre la recherche militaire. », la phrase que le
   propriétaire a acceptée à l'ADR 0176 (point 6). **Phrase de Claude, à confirmer par le propriétaire.**
7. **Rien n'est retiré à personne.** Une partie en cours aux paliers 5 à 7 gagne l'accès. `formerTier` reste à 8 : il ne sert
   qu'à relire les parties d'avant la version 26.

### Le robot dépense ses accélérateurs sur les recherches courtes

**Choix de Claude, à confirmer.** Les robots ne dépensaient un accélérateur que sur une recherche de plus de 20 minutes. Un
Réticulum bâti tôt raccourcit les évolutions sous ce seuil : le robot n'en lançait plus qu'une par visite et gardait 170
accélérateurs en réserve. Un bâtiment qui accélère le rendait plus faible, ce qu'aucun joueur ne subirait.
`boostTarget` (`packages/bots/src/habits.ts`) garde l'ordre d'avant et ajoute, en dernier, une recherche de plus de 8 minutes,
le seuil des chantiers. **Aucun seuil de test ne bouge.**

Ce que cela change à la preuve, sans détour :

- avec l'ancien robot, la nouvelle règle casse 7 seuils sur les huit mondes au palier 5, et 5 au palier 4 ;
- avec le nouveau robot, la nouvelle règle les tient tous, dans les huit mondes et dans le monde 27 ;
- avec le nouveau robot et l'ancienne règle, les huit mondes tiennent, mais le monde 27 en casse deux (tout au rang 20 au jour
  21 au lieu de 22 ; une lignée gagne ses huit rencontres). Ces seuils sont donc au bord : un jour d'écart dans un monde
  est à la portée de n'importe quel changement.

### Ce qui reste d'une date

Le palier 5 s'ouvre au jour 2. Un joueur très présent a le niveau 2 au jour 2 à 12 h 25, au lieu du jour 5 à 9 h 06. Au palier
4, il l'aurait au jour 1 à 14 h 02. Au palier 4, des seuils cassent dans tous les réglages essayés. Chaque nombre compte des
attentes de test cassées, monde par monde, comme dans le tableau « Réglages essayés au palier 4 » du journal :

- tel quel, à 2 heures ou à 3 heures : 1, le grand pilleur du monde de graine 7 sort des eaux au jour 22, un jour avant la
  fourchette ;
- organites au niveau 5, 6, 7 ou 8 : 3, 2, 4 et 2, dont le même ;
- prix doublé : 4, dont le même ;
- prix quadruplé : 4, dont le récolteur qui a tout au jour 24, avant le pilleur.

Le palier 4 est aussi celui des troupes, de la chasse, des
quêtes, des héros et de la récolte automatique, dans la première heure de jeu.

Ouvrir au palier 4 demanderait donc au propriétaire d'accepter le jour 22 pour le grand pilleur.

### Écarté

- **Retirer `minDay: 5` du palier 8** : le palier 7 le retient au jour 4, et les gènes s'ouvriraient avec.
- **Déplacer un seuil** : cela revient au propriétaire.
- **Monter le niveau, le prix ou la durée au palier 5** : rien ne le demande, tout tient sans.

## Contrôles

- `core/src/troop-ranks.test.ts` : au jour 2, recherche, niveau acquis, naissance ; la recherche militaire reste fermée.
- `server/src/progression.test.ts` : les mêmes ordres par le serveur au jour 2 ; refusés au palier d'avant.
- `client/src/ui/ResearchView.test.ts`, `CentrosomePanel.test.ts`, `game/research.test.ts` : ce qui se montre à chaque palier.
- `client/src/game/useTutorial.test.ts` : le tuto du niveau 2 laisse passer celui de l'océan tant qu'un organite ou
  une ressource manque ; le niveau 2 acquis avant lui, il est fait et récompensé.
- `bots/src/habits.test.ts` : l'ordre des accélérateurs. `pnpm test:mondes` : les fourchettes, inchangées.
- Mesures et moyen de les rejouer : `docs/equilibrage/journal.md`, au 25/12/2026.

## À surveiller

- Un joueur à une ou deux visites se fait distancer plus tôt : dès le jour 4, l'armée du très présent vaut sept fois sa
  défense, contre trois avant (journal). La règle des 50 % de puissance le protège en partie. Pour le joueur à deux visites, l'attaque du
  très présent est permise dans 7 mondes sur 8 au jour 3, avec 57 % de pertes au lieu de 41 % ; dans aucun aux jours 4 et 5 ; dans
  3 sur 8 au jour 7, contre 6 avant, avec 90 % de pertes. Le joueur à une visite n'est jamais attaquable par le très présent.
- Avec un robot qui se sert de la recherche militaire, un ou deux seuils cassent, avant comme après ce changement : les robots
  du dépôt ne s'en servent pas, et aucune fourchette ne la mesure.
