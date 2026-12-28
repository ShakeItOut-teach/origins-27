# ADR 0200 — Les troupes de niveau 2 n'attendent plus aucun jour

Date : 2026-12-25 · État : acceptée pour la règle, le palier 4 et la phrase du Réticulum ; les autres choix de Claude
restent à confirmer. Branche `troupes-sans-jour`, partie de `prochaine-version`. Complète l'ADR 0104 (décision 6B) et
l'ADR 0112. Change l'ADR 0131 (point 4) et l'ADR 0196 (le Transport fermé, le niveau unique) : le palier 4, plus le palier 8 ; l'ADR 0142 et
l'ADR 0145 (la sortie du grand pilleur du monde 77, graine 7) et l'ADR 0176 (point 6 : la phrase du Réticulum). Ni migration, ni format de partie, ni prix, ni durée, ni niveau demandé.
Changée en partie par l'ADR 0201 (25/12/2026) : le niveau 4 n'attend plus les Jonctions ni leur jour 9.
Changée en partie par l'ADR 0240 (28/12/2026) : dans un monde sur huit au plus, celui où le grand pilleur a tout au rang 20 au jour 25, il peut
sortir des eaux au jour 26.
Changée en partie par l'ADR 0250 (28/12/2026) : la sortie au jour 22 n'est plus réservée au monde 77, elle vaut dans un monde sur huit au plus.
Changée en partie par l'ADR 0236 (28/12/2026) : avec l'heure offerte, les organites du niveau 2 peuvent être prêts dès 1 h 32 (voir « La première heure »).

## Contexte

La recherche du niveau 2 des cellules filles et le Réticulum, où elle se lance, étaient au palier 8, donc au jour 5, même
pour qui avait les organites et les ressources bien avant.

Le propriétaire a tranché le 25/12/2026, mot pour mot :

- « ne bloquons pas le jour 5 mais bien seulement par les ressources nécessaires et le temps. Donc dès que les T2 sont
  recherchées le bâtiment s'ouvre possiblement à construire » ;
- à la question « La recherche des troupes T2 attend aujourd'hui le jour 5. La laisser ainsi ? » : « non c'est trop long si on
  est actif on est sans possibilité de monter nos troupes » ;
- à la question 43, « Il reste un petit verrou : la recherche des T2 ouvre au jour 2, en même temps que les rivaux. A. Garder
  le jour 2. La fin de saison reste au jour 23. B. Aucun jour. Les T2 arrivent dès le jour 1 vers 14 h. Mais dans un monde sur
  huit, un gros pilleur sort de l'eau au jour 22, alors que vous vouliez garder le jour 23. » : « 43 B ». Claude conseillait A.

## Décision

1. **Le Réticulum, sa recherche (`researchRank`), les cellules filles de niveau 2 à 5 et leur élément d'écran (`rank2Troops`)
   passent du palier 8 au palier 4**, celui des premières cellules filles, qui s'ouvre en jouant : cinq récoltes sur la carte,
   aucun jour. Il ne reste ensuite que les organites au niveau 4, 200 / 200 / 50 et une heure de recherche, que le Réticulum au
   niveau 4 ramène à 37 min 30.
2. **Les niveaux 3 à 5 suivent.** Ils n'avaient plus de date à eux ; laissés au palier 8, on aurait pu rechercher le niveau 3
   sans pouvoir faire naître ses cellules.
3. **La grille des gènes et la recherche militaire (`drill`) gardent le jour 5.** Pour la recherche militaire, c'est un **choix
   de Claude, à confirmer** : avancée elle aussi, elle ne rend personne plus fort au jour 5 (journal, mesuré avec le niveau 2
   au palier 5), et ce serait deux nouveautés à la fois (règle n° 1).
4. **À l'écran**, la rubrique « Cellules filles » de l'onglet Évoluer, les niveaux fermés du Centrosome et leur chemin suivent
   `rank2Troops`. L'arbre de la recherche militaire attend toujours `militaryResearch` : avant, ni la page ni
   le Centrosome ne disent « Recherche militaire », et le seul « ? » de la page nomme le prix du niveau, et les gains
   du Réticulum à qui vient de lui (G-60). Un organite encore fermé que demande un niveau n'est pas nommé (F-03) : l'écran dit
   seulement le jour où il s'ouvre : « Pas avant le jour 9. » **Avant les rivaux, il dit aussi la chasse qui les ouvre** :
   « Pas avant le jour 2 et une chasse gagnée. » Le niveau 3 demande la Paroi, qui vient avec eux ; sans cette phrase, un
   joueur au niveau 2 lirait une liste où il manque un nom. L'écran ne demande que ce qui manque encore (`tierWait`,
   `core/src/unlock.ts`) : une chasse gagnée ne se demande plus, un jour passé ne s'annonce plus, et sans chasse après le
   jour 2 il dit « Pas avant une chasse gagnée. » Les trois phrases valent pour un organite comme pour plusieurs, le jour
   étant celui du dernier ; elles tiennent sur une ligne à 320 px. **Phrases de Claude, à confirmer.** La règle du moteur ne
   change pas.
   **Le Centrosome de l'ADR 0196 montre donc ses rôles et ses cinq niveaux dès le palier 4**, plus au palier 8 : le
   Transport y est sous un cadenas, et l'état « un seul niveau, les cases au nom des troupes » est retiré. La phrase
   de l'organite encore fermé prend la place du prix, juste au-dessus de « Naître » éteint : à côté de la grande troupe, un
   téléphone de 320 px la cachait sous les organites à monter. **Place choisie par Claude, à confirmer.**
   **Avant les rivaux, le rôle « Défense » s'écrit « Blindage »** (« Armour ») : la défense n'existe pas encore à l'écran
   (F-03). Il redevient « Défense » au palier 5. **Choix de Claude, à confirmer.**
5. **Le tuto du niveau 2 vient au chapitre 4, et seulement quand sa recherche peut partir** (`tutorialTimely`). « Peut partir »
   se demande au moteur : organites au niveau et ressources en main. Il est fait dès que la recherche court ou que le niveau 2
   est acquis (`tutorialGoal`). **Choix de Claude, à confirmer.** Voir « La première heure ».
6. **Une note de nouveauté** (`strongerSooner`) le dit aux joueurs. Celle de l'arrivée du Réticulum suit son nouveau palier et
   dit « les recherches », les évolutions n'étant pas encore ouvertes à ce palier (F-03).
7. **La fiche du Réticulum dit « Accède aux cellules filles plus puissantes. »** (« Gives access to more powerful daughter
   cells. »), à la place de « Ouvre la recherche militaire. » (ADR 0176, point 6). À la question 45, qui proposait « Ouvre des
   cellules filles plus fortes. », le propriétaire a répondu le 25/12/2026 : « Pas "ouvre", mais accède aux cellules filles plus
   puissantes ». Les notes du Réticulum disent « plus puissantes » elles aussi.
8. **Rien n'est retiré à personne.** Une partie en cours aux paliers 4 à 7 gagne l'accès. `formerTier` reste à 8 : il ne sert
   qu'à relire les parties d'avant la version 26. De même, une partie d'avant la version 24 reçoit toujours le Réticulum à
   partir du palier 8, celui de l'époque (`FORMER_TIERS`, `packages/core/src/save-organelles.ts`).

### Le seuil accepté

Le grand pilleur du monde de graine 7 (monde 77, place 10) a tout au rang 20 au jour 21 et sort des eaux au jour 22, au lieu du
23 au plus tôt. La réponse « 43 B » accepte **ce cas et lui seul** : `packages/bots/mondes/saison.ts` le nomme
(`SEED_WHOSE_RAIDER_LANDS_ON_DAY_22`). Les sept autres mondes gardent « jour 23 à 25 », et le monde 27 de `human.test.ts` ne
bouge pas. Aucun autre seuil ne casse.

### La première heure

Le palier 4 ouvre déjà les cellules filles, la chasse, les quêtes, les coffres, les héros et la récolte automatique, sept à dix
minutes après l'arrivée. Vérifié :

- **le tuto du niveau 2 n'y tombe pas** : en jouant dix heures sans pause, les organites demandés sont prêts au plus tôt après
  2 h 06, et entre 2 h 34 et 3 h 10 dans sept mondes sur huit (depuis l'ADR 0236 : entre 1 h 32 et 2 h 50). Un test le garde pour la première heure
  (`first-session.test.ts`). Le robot très présent, à dix visites par jour, peut lancer la recherche 6 h 24 après son arrivée ;
- **les notes ne s'ouvrent jamais d'elles-mêmes** : elles se lisent dans Profil, Réglages, « Nouveautés ». Celles du Réticulum y
  sont dès le palier 4 (F-03), sans rien annoncer ;
- **ce qui change quand même dans la première heure** : le Réticulum prend sa case dans la cellule, le Centrosome montre les
  niveaux fermés sous un cadenas et le chemin vers leur page, l'onglet Évoluer s'ouvre sur « Cellules filles », devant « Gènes »,
  et la carte « prochain pas » propose de bâtir le Réticulum (180 ATP,
  480 lipides), au même titre que les autres organites neufs. L'aide montre aussi le tuto du niveau 2, avec « Commencer », et la
  pastille de la bouée le compte jusqu'à ce qu'on ouvre l'aide (ADR 0137). Les vingt premières minutes sont identiques dans les huit
  mondes. Ensuite, le joueur qui suit cette carte monte son Noyau au niveau 4 plus tard : 49 minutes au lieu de 43, et 58 au lieu de
  39, dans les deux mondes qui l'atteignent en une heure.

### Le robot dépense ses accélérateurs sur les recherches courtes

**Choix de Claude, à confirmer.** Les robots ne dépensaient un accélérateur que sur une recherche de plus de 20 minutes. Un
Réticulum bâti tôt raccourcit les évolutions sous ce seuil : le robot n'en lançait plus qu'une par visite et gardait 170
accélérateurs en réserve. Un bâtiment qui accélère le rendait plus faible, ce qu'aucun joueur ne subirait.
`boostTarget` (`packages/bots/src/habits.ts`) garde l'ordre d'avant et ajoute, en dernier, une recherche de plus de 8 minutes,
le seuil des chantiers.

Ce que cela change à la preuve, sans détour :

- avec l'ancien robot, la nouvelle règle casse 5 seuils sur les huit mondes au palier 4, et 7 au palier 5 ;
- avec le nouveau robot, au palier 4, il n'en casse qu'un, celui que le propriétaire a accepté, et aucun dans le monde 27 ;
- avec le nouveau robot et l'ancienne règle, les huit mondes tiennent, mais le monde 27 en casse deux (tout au rang 20 au jour
  21 au lieu de 22 ; une lignée gagne ses huit rencontres). Ces seuils sont donc au bord : un jour d'écart dans un monde
  est à la portée de n'importe quel changement.

### Écarté

- **Le palier 5, au jour 2 avec les rivaux** : tous les seuils tenaient, mais il restait un jour. Le propriétaire a choisi
  l'autre branche de la question 43.
- **Retirer `minDay: 5` du palier 8** : le palier 7 le retient au jour 4, et les gènes s'ouvriraient avec.
- **Monter le niveau, le prix ou la durée au palier 4** : au moins un seuil casse à chaque essai, le même dans presque tous
  (journal).

## Contrôles

- `core/src/troop-ranks.test.ts` : au jour 1, recherche, niveau acquis, naissance ; aucun palier jusque-là ne demande un jour ; la
  recherche militaire reste fermée.
- `core/src/unlock.test.ts` : ce qui manque encore pour atteindre un palier.
- `server/src/progression.test.ts` : les mêmes ordres par le serveur au jour 1 ; refusés au palier d'avant.
- `client/src/game/rankResearch.test.ts` : les trois phrases de l'organite encore fermé, en français et en anglais.
- `client/src/ui/ResearchView.test.ts`, `CentrosomePanel.test.ts`, `game/research.test.ts` : ce qui se montre à chaque palier, et
  les phrases de l'organite encore fermé.
- `scripts/essais/centrosome-fixe.cjs` : au palier 4, au jour 1, choisir un niveau fermé ne déplace rien ; la phrase tient sur une
  ligne et ne touche ni le chemin ni les boutons, en français et en anglais.
- `client/src/game/useTutorial.test.ts` : le tuto du niveau 2 laisse passer les suivants tant qu'un organite ou
  une ressource manque ; le niveau 2 acquis avant lui, il est fait et récompensé.
- `bots/src/first-session.test.ts` : une heure sans pause, dans huit mondes, sans que la recherche puisse partir.
- `bots/src/habits.test.ts` : l'ordre des accélérateurs. `pnpm test:mondes` : les fourchettes, avec le seul cas accepté.
- Mesures et moyen de les rejouer : `docs/equilibrage/journal.md`, au 25/12/2026.

## À surveiller

- **Un joueur à une ou deux visites se fait distancer plus tôt.** À deux visites, sa défense est plus basse toute la première
  semaine (533 au lieu de 735 au jour 5) : il paie le Réticulum et des cellules plus chères. L'armée du très présent vaut huit
  fois sa défense au jour 4, contre trois avant. La règle des 50 % de puissance le protège : l'attaque du très présent est permise
  dans 4 mondes sur 8 au jour 3 (8 avant), dans aucun aux jours 4 à 6, dans 1 au jour 7 (6 avant). Quand elle a lieu au jour 3, il
  perd 86 % de ses cellules au lieu de 41 %. Sa puissance de fin de saison monte d'un tiers. À une visite, il n'est jamais
  attaquable par le très présent ; sa défense baisse au jour 3 (140 au lieu de 197) et se rattrape au jour 5.
- **Les niveaux 3 et 4 gardent un jour de fait**, par leurs organites : la Paroi (jour 2) pour le niveau 3, les Récepteurs (jour 2)
  et les Jonctions (jour 9) pour le niveau 4. Rien ne change là.
- Avec un robot qui se sert de la recherche militaire, deux seuils cassent, avec l'ancienne règle comme avec le niveau 2 au
  palier 5 (journal) ; ce n'est pas mesuré au palier 4. Les robots du dépôt ne s'en servent pas, et aucune fourchette ne la
  mesure.
