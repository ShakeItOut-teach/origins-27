# Le tournoi des APEX — conception (BP-05)

Date : 2026-12-15 · État : **proposition, à valider par le propriétaire** · Décisions : ADR 0111
(le tournoi), ADR 0106 et 0108 (l'APEX pour les assidus, le joueur présent au jour 27),
ADR 0018 et règle `B-25` (aucun hasard dans un combat) · Plan :
`docs/plans/2026-12-14-batiments-et-progression.md`, lot BP-05 · Branche : `tournoi-des-apex`

Comment la lire :

- Seules les phrases **entre guillemets présentées comme écrites par le propriétaire** sont de
  lui, mot pour mot. Tout le reste est une proposition de Claude.
- Ce que l'ADR 0111 ne tranche pas est marqué **Proposition de Claude, à valider par le
  propriétaire**, avec deux ou trois options lettrées et une recommandation. Les mêmes
  questions sont reprises, numérotées, à la partie 14.
- Les fichiers cités ont été relus au commit `edcd12c5`. Rien de ce qui est décrit ici n'est
  codé. Chaque test ou contrôle annoncé est **à construire** dans ce lot.
- Aucun chiffre d'équilibrage n'est fixé ici : ils iront dans `packages/data`, réglés par les
  robots et notés au journal d'équilibrage (règle `B-24`).

## 0. En bref

Le jour 27, chaque APEX d'un monde affronte chaque autre APEX de ce monde, une fois, sans hasard.
Il combat avec lui-même (une unité nouvelle, la « bête » de sa lignée), ses cellules filles et
les bonus de son héros (le compagnon), tels qu'ils étaient au moment où il est entré dans le
tournoi. Chaque combat gagné rapporte des points. Le score d'une bannière est la somme des points
de ses APEX. À la fermeture, la bannière au plus grand score gagne le monde : elle entre au Hall
of Fame, avec le meilleur APEX du tournoi. Le Hall of Fame est gardé hors des tables de saison et
s'affiche dans le journal de la saison, puis dans celui de la saison suivante.

Le cœur technique : le serveur ne garde que les **entrées** (l'armée figée de chaque APEX). Un
combat est une fonction pure de deux entrées : le moteur le recalcule à l'identique partout, et le
classement se déduit de la liste des entrées. Il n'y a donc rien à « jouer » dans une file, ni
de combat qui puisse se perdre ou compter deux fois.

## 1. Ce que le propriétaire a décidé

Mot pour mot (ADR 0111, cahier du 14/12/2026) :

> « on organise un tournois entre les APEX des joueurs pour faire gagner à une alliance le server.
> Celle qui à les meilleurs score dans ces tournois de combats automatiques, gagnent le server et
> seront dans le HALL OF FAME du journal et du journal du prochain server. »

Puis, le 15/12, devant les options de Claude :

- tous contre tous, avec : « oui, apex + troupes + héros » ;
- le tournoi le jour 27 seulement : « oui » ;
- le score d'une alliance, la somme de tous ses APEX : « oui » ;
- l'armée figée à l'entrée dans le tournoi : « oui ».

Et, sur l'APEX sans alliance (cahier du 14/12, question 9) : « Il peut ». L'ADR 0111 en tire : il
joue pour lui seul, peut entrer au Hall of Fame, sans faire gagner d'alliance.

## 2. Ce qui existe aujourd'hui (relu dans le code)

**Un « serveur » pour le propriétaire, c'est un monde.** Dans le code, un monde a 500 places
(`BALANCE.world.organisms`, `packages/data/src/balance.ts`) ; le 501e joueur d'une saison ouvre
le monde suivant de la même saison (`prendre_place`, migration
`20261130000005_un_monde_de_500_places.sql`, ADR 0022). Les six bannières (`BANNER_IDS`,
`packages/data/src/ids.ts`) existent dans chaque monde : un organisme simulé se range sous la
sienne par `bannerOf(worldSeed, slot)` (`packages/core/src/banners.ts`). Le propriétaire a décidé
que « deux mondes ne peuvent et ne pourront jamais communiquer » (ADR 0023, décision 5). Une
alliance ne peut donc gagner que son monde, et un APEX ne peut affronter que ceux de son monde.
« Le serveur suivant » est alors la saison suivante, qui ouvre ses propres mondes. Lecture à
confirmer : question 21.

**L'APEX** (`packages/core/src/apex.ts`) : avec ses quatorze organites au niveau 20, depuis la
dernière zone, le joueur sort des eaux (`leaveWater`, 24 h, payé d'avance). À la fin
(`apexLand`, appelé par `advance` à l'heure `apex.endsAt`), sa place est fixée et sa lignée est
tirée de ses gènes (`apexLineage` : neuf lignées, famille la plus forte puis la seconde, sans
hasard). L'état garde `apex: { endsAt, place }` (`packages/core/src/types/state.ts`).

**Les organismes simulés qui sortent des eaux** : `BALANCE.apex.simulated = { firstDay: 25,
perDay: 12 }`. Le premier prend pied au début du jour 25, puis un toutes les deux heures, dans
l'ordre de leur ambition (`arrivalOf`, `apexArrivals`). À la fin du jour 27, cela fait 36
organismes simulés sortis dans chaque monde, moins les places tenues par des humains. Aujourd'hui
ils ne servent qu'à compter la place d'arrivée des humains ; ils n'ont ni lignée ni armée.

**Le journal (la Gazette)** (`packages/core/src/gazette.ts`) : `paper.apexes` liste les APEX
humains du monde, d'après leurs vitrines (`HumanCard.apex`, `packages/core/src/crowd.ts`), le
premier arrivé d'abord. Les APEX du jour font la une. Le journal s'ouvre au palier 9
(`UNLOCKS`, `packages/data/src/unlocks.ts`).

**Le combat sans hasard** (`resolveDuel`, `packages/core/src/versus.ts`) :

- la force de l'attaquant : `raidForce` (`packages/core/src/rivals.ts`), la somme de ce que vaut
  chaque cellule à l'attaque (`troopAttack`, `packages/core/src/battle.ts` : sa puissance,
  doublée contre la bonne sorte de proie, ou le contre des 27 chemins si elle est d'une branche),
  puis le bonus d'attaque `modifierPercent(state, "attack")` ;
- la garde du défenseur : `defenseParts` (cellules, membrane et Paroi, bonus de défense), plus les
  voisins de sa bannière (`reinforcements`) et les renforts venus à temps ;
- l'issue : `raidWins(force, garde)` — il faut être plus fort ; **à égalité, la garde tient** ;
- les pertes : `combatLossPercent`, d'autant plus faibles qu'on était fort.

**Les rangs des troupes** (`packages/core/src/troop-ranks.ts`) : un rang ouvre la naissance des
cellules de ce rang ; leur valeur vient de `BALANCE.troops` (`power`, `defense`). Un APEX a
forcément tous ses organites au niveau 20, donc, en pratique, tous les rangs qu'il a recherchés.

**Le héros, c'est le compagnon** (`packages/core/src/companion.ts`) : apprivoisé, il grandit par
les gènes qu'on lui partage et donne un bonus en pourcentage à une statistique (attaque,
défense, trajets, sucre), avec une faiblesse. Le Symbiosome (`symbiosomePercent`,
`packages/core/src/buildings.ts`) ajoute de l'attaque à toute l'armée tant qu'un compagnon la
mène. Les deux entrent déjà dans `modifierPercent`. Le héros qui grandit par les combats (BP-07,
ADR 0108, décision 3) n'est pas encore construit.

**La puissance de la cellule** (`cellPower`, `packages/core/src/power.ts`) : niveaux des
organites, mutations, niveaux d'évolution, zone. Chez deux APEX, seuls les mutations et les
évolutions la font différer : les organites sont tous au niveau 20 et la zone est la dernière.

**La fin de saison** : la fermeture `F = début + 27 × 24 h` (`seasonEndOf`,
`packages/core/src/unlock.ts`). Après `F`, chaque requête fige un lot de parties
(`packages/server/src/freeze.ts`, table `fins_de_saison`, migration
`20261203000003_figer_les_parties.sql`), puis compte un monde (`worldTally`,
`packages/core/src/season-podium.ts` ; `packages/server/src/podium.ts` ; migration
`20261203000012_compter_le_podium.sql`). Le podium de la saison classe aujourd'hui les
bannières par **la puissance additionnée de leurs membres humains** (`bannerKey`) ; le tournoi
change cela (question 27). La table `podiums` (une ligne par saison, sans identifiant de joueur)
survit à l'effacement des tables de saison : c'est aujourd'hui la seule trace qui passe d'une
saison à la suivante.

**Le Hall of Fame n'existe pas.** Le mot n'apparaît que dans l'ADR 0111 et le plan.

## 3. Ce que voit et vit le joueur

Les phrases d'écran ci-dessous sont des exemples ; les textes définitifs iront dans
`packages/data` (français et anglais) et suivront la charte (règles G-01 à G-59).

1. **Jours 25 et 26.** L'APEX qui a pris pied sur la terre ferme lit, sur la fiche de l'APEX :
   « Le tournoi des APEX : le jour 27. Votre armée y entrera telle qu'elle sera à son
   ouverture. » Il sait qu'il a jusque-là pour faire naître des cellules et soigner son héros.
2. **Le jour 27 s'ouvre** (option 17A). Chaque APEX déjà sorti entre dans le tournoi : son armée
   est figée. Le journal met le tournoi à la une : « Le tournoi des APEX est ouvert : 18 APEX,
   Abysses mène. »
3. **Pendant le jour 27.** Chaque fois qu'un nouvel APEX prend pied sur la terre ferme, il entre
   à son tour et affronte tous ceux qui sont déjà là. Le joueur voit le classement bouger : les
   bannières, puis les APEX, avec leurs points. Sa propre page du tournoi liste ses combats, un
   par adversaire, avec l'issue et le détail (sa force, la garde d'en face, ce que valent son
   unité APEX et son héros). Le joueur présent, qui prend pied au jour 27 (ADR 0108, 12A), entre
   ce jour-là et combat tout de suite contre tous ceux qui l'attendaient.
4. **Ce qui ne change pas.** Le reste de la partie continue jusqu'à `F` : pillages, chantiers,
   naissances. Rien de tout cela ne change le tournoi (décision 5 de l'ADR 0111). Un combat du
   tournoi ne coûte aucune cellule à la partie (question 24).
5. **La fermeture (`F`).** Le tournoi s'arrête avec la saison. La page de fermeture et le podium
   disent : « Abysses gagne le monde 1 : 214 points, 9 APEX. Meilleur APEX : Tyrannosaure de
   Velum, 31 points. » La bannière gagnante et le meilleur APEX entrent au Hall of Fame.
6. **La saison suivante.** Le journal a une rubrique « Hall of Fame » : les vainqueurs de la
   saison passée, monde par monde (question 26). Le journal s'ouvre au palier 9 : avant, le Hall
   of Fame se lit sur la page de la saison passée, à côté du podium.

Un joueur qui n'est pas APEX voit le tournoi dans le journal (comme il y voit déjà les APEX du
jour), sans page de combats à lui.

## 4. Le modèle

### 4.1 L'entrée : ce qui est figé

Une entrée est la photo de l'APEX à l'instant où il entre dans le tournoi. Elle contient tout
ce qu'il faut pour calculer ses combats, et rien de plus :

| Champ            | Ce que c'est                                                                                 |
| ---------------- | -------------------------------------------------------------------------------------------- |
| `slot`, `name`   | sa place et le nom de son espèce (fabriqué par le jeu)                                       |
| `lineage`        | sa lignée (`apexLineage`)                                                                    |
| `banner`         | sa bannière à l'entrée, ou `null` sans alliance (question 22)                                |
| `at`             | l'instant de l'entrée ; `landedAt`, l'instant où il a pris pied                              |
| `troops`         | ses cellules filles, à la maison et en route (chasse, pillage, renforts), comme `troopPower` |
| `paths`          | ses branches des 27 chemins (`chosenPaths`) : le contre se calcule paire par paire           |
| `attackPercent`  | `modifierPercent(state, "attack")` : Noyau, lignée, évolutions, héros, Symbiosome, alliance… |
| `defensePercent` | `modifierPercent(state, "defense")`                                                          |
| `wall`           | la membrane et la Paroi (`defenseParts(state).wall`)                                         |
| `unit`           | l'attaque et la défense de l'unité APEX (partie 6)                                           |
| `hero`           | l'espèce et la forme du compagnon, pour l'écran seulement (ses effets sont dans les %)       |

Les voisins de la bannière (`reinforcements`) et les renforts envoyés ne comptent pas : chaque
APEX combat seul, avec sa propre armée. Les cellules en formation non plus : elles ne sont pas
nées.

### 4.2 Où c'est gardé

**Dans la partie du joueur.** Entrer dans le tournoi est un événement daté, résolu par `advance`
à son heure, une seule fois, comme la fin de la sortie des eaux : quand le temps franchit
l'instant d'entrée, le moteur écrit `state.tournament = { at, entry }` et l'événement
`tournamentEntered`. L'entrée ne bouge plus ensuite. La forme de l'état change : **la version de
sauvegarde monte d'un cran** (26 aujourd'hui, `packages/core/src/save-version.ts` ; ce sera la
suivante de `main` au moment du lot). `deserializeState` relit une partie d'avant avec
`tournament: null`, et un exemple figé de la nouvelle version rejoint les tests (règle `B-20`).
L'objet est petit et unique : la taille de l'état reste bornée (règle `B-21`).

**Dans la base, une table `tournoi_entrees`** : une ligne par APEX et par saison, la copie de
l'entrée. C'est elle que le serveur lit pour le classement d'un monde. Elle est écrite dans le
même appel que la partie (règle `B-06`) : quand la partie écrite porte une entrée que la table
n'a pas encore, la fonction d'écriture l'ajoute ; si elle l'a déjà, rien ne change (rejouable,
règle `B-05`).

**Les APEX qui ne viennent pas le jour 27.** Leur entrée ne doit pas attendre leur retour. Comme
le lot à figer de la fermeture, chaque visite et chaque ordre du jour 27 prend d'abord un petit
lot d'entrées dues dans le monde du joueur : la base rend les parties dont l'instant d'entrée
est passé et qui n'ont pas encore d'entrée ; le moteur avance chacune jusqu'à cet instant (avec
la foule du monde, comme `frozenRow`) ; le serveur écrit la partie et son entrée, avec le
contrôle de version. Une partie qui a bougé entre-temps est reprise au lot suivant. Une ligne
qui échoue plusieurs fois est mise de côté sans bloquer les autres (règle `B-28`). Une panne
ici est écrite au journal et ne fait jamais échouer la requête du joueur.

**Les organismes simulés ne sont gardés nulle part** : leur entrée est une courbe de `data`
calculée par le moteur depuis la graine du monde (partie 8, règle `B-26`).

**Le Hall of Fame** : une table `palmares`, décrite partie 10.

### 4.3 La migration

Une migration nouvelle, datée après toutes les autres (règle `B-11`). Aucun chiffre
d'équilibrage dedans : tailles de lot, essais et jour du tournoi arrivent en paramètres depuis
`data` (règle `B-03`).

- **`tournoi_entrees`** `(saison, joueur)` clé primaire ; `monde`, `place`, `due_le` (l'instant
  d'entrée prévu, connu dès le lancement de la sortie des eaux), `entree jsonb` (nulle tant
  qu'il n'est pas entré), `essais`, `reservee_jusqu_a`. Index sur `(saison, monde, due_le)` pour
  les entrées dues, et sur `(saison, monde)` où `entree` n'est pas nulle pour le classement.
  RLS activée, tous les droits retirés (règle `B-09`). Effacée 30 jours après la fin de la
  saison, avec les autres tables de saison, par `effacer_saisons_finies` (règle `B-13`) — à
  confirmer par le propriétaire (question 28) ; effacée aussi avec le compte du joueur et
  suivie par `transferer` (règle `C-09`).
- **La ligne est créée quand la sortie des eaux est lancée** : la fonction qui écrit la partie
  reçoit un paramètre nouveau, avec une valeur par défaut, `p_tournoi_du` (l'instant d'entrée
  prévu) puis `p_tournoi_entree` (l'entrée faite). Le serveur déjà en ligne continue d'appeler
  l'ancienne forme sans rien casser (règle `C-16`). Les APEX sortis avant la mise en ligne de ce
  lot reçoivent leur ligne à leur prochaine écriture, ou par le lot des entrées dues.
- **`prendre_entrees_dues`** (saison, joueur, taille du monde, lot, essais, durée de réserve,
  maintenant) : dans le monde du joueur, les lignes dont `due_le` est passé et sans entrée,
  prises sans attendre celles qu'un autre traite (`skip locked`), par joueur croissant
  (règle `B-29`).
- **`lire_tournoi (saison, monde)`** : les entrées d'un monde, au plus la taille d'un monde
  (règles `B-12`, `B-14`).
- **`palmares`** : partie 10. Écrite par `ecrire_monde_compte`, qui reçoit un paramètre nouveau
  avec une valeur par défaut.
- Chaque fonction : `security definer`, `search_path` vide, tables nommées en entier, droit
  d'appel retiré à tous puis donné au seul rôle du serveur (règle `B-10`). Le plan d'exécution
  de chaque lecture nouvelle est joint à la PR (règle `B-12`).

## 5. Les combats : quand, et par qui

**Proposition de Claude, à valider par le propriétaire (question 17) : le moment de l'entrée.**

- **A (recommandé).** Automatique. L'APEX déjà sorti des eaux entre au début du jour 27 ;
  celui qui prend pied pendant le jour 27 entre à cet instant. Chacun sait d'avance quand son
  armée sera figée, personne n'est oublié, et le tournoi vit pendant toute la journée.
- **B.** Le joueur choisit : un bouton « Entrer dans le tournoi » le jour 27 ; qui n'a pas
  appuyé entre de lui-même à la fin du jour. Plus de contrôle, mais chacun attendra la dernière
  minute pour grossir son armée et voir celle des autres : le tournoi se jouerait en un instant,
  à la fermeture. C'est aussi un ordre nouveau (partie 12).
- **C.** Tout à la fermeture : chaque APEX est figé à `F` et tous les combats sont calculés avec
  la clôture. Le plus simple, mais rien ne se passe pendant le jour 27.

**Quand un combat a lieu.** Chaque paire combat une fois, au moment où le second des deux entre.
Ce moment ne sert qu'à raconter (« à 14 h, le Ptérosaure de Kalyx a battu… ») : l'issue ne dépend
que des deux entrées, qui ne bougent plus.

**Qui le calcule.** Le moteur, toujours : `tournamentBout(one, other)` est une fonction pure de
deux entrées, sans horloge ni graine. Même entrée, même issue, sur le serveur comme sur
l'appareil (règles `B-03`, `B-19`, `B-25`). Le serveur ne garde pas les combats : il garde les
entrées, et le classement se déduit de leur liste (`tournamentStandings(entries)`). Ce choix
retire trois risques : un combat perdu dans une file, un combat compté deux fois, deux APEX qui
entrent à la même seconde et se manquent.

**Le coût.** Au plus 500 humains et 36 simulés par monde, soit environ 143 000 paires. Chaque
combat est une poignée d'additions ; le classement d'un monde est gardé en mémoire de calcul,
avec pour clé le monde et la liste exacte des entrées (empreinte), et une taille bornée (règle
`B-30`). Si la mesure le demande, chaque entrée peut préparer d'avance sa force contre chaque
combinaison de branches adverses : une paire coûte alors deux comparaisons. On mesure avant
d'optimiser ; un test de budget borne le pire cas (règle `B-22`).

**Ce que voit l'appareil.** Le serveur rend le classement et les combats du joueur (partie 9) ;
il ne rend jamais l'entrée d'un autre humain : sa composition d'armée renseignerait un pillage
réel encore possible le jour 27 (règle `B-18`).

## 6. La force de l'APEX comme unité

L'APEX est « une unité à part entière » (ADR 0111, décision 2). Elle n'existe pas encore. Elle
se calcule depuis l'existant, sans hasard :

```
base         = cellPower(state)                  // organites, mutations, évolutions, zone
unit.attack  = floor(base × lignée.attackPercent / 100)
unit.defense = floor(base × lignée.defensePercent / 100)
```

- **Les niveaux** : tous les APEX ont leurs organites au niveau 20 et la dernière zone. Ce qui
  les distingue, ce sont les mutations choisies et les niveaux d'évolution du Plasmide : l'unité
  récompense ce que le joueur a travaillé, sans qu'aucun chiffre nouveau ne mesure la cellule.
- **La lignée** donne le caractère : une table de `data`, une ligne par lignée, avec
  `attackPercent` et `defensePercent`. Le Tyrannosaure frappe fort, l'Ankylosaure tient, le
  Ptérosaure est entre les deux… Le schéma de `data` impose **la même somme pour toutes les
  lignées** : aucune n'est meilleure, elles sont différentes (règle `B-24`).
- **Les bonus** : l'unité s'ajoute à l'armée avant les pourcentages d'attaque et de défense ;
  le héros et le reste la renforcent donc comme les cellules.
- **Les 27 chemins** : l'unité n'a pas de branche ; le contre ne la touche pas, comme la Paroi.
- **Le poids** : cible proposée pour l'équilibrage, l'unité vaut entre un cinquième et un tiers
  de la force d'un APEX au jour 27. Les chiffres sont réglés par l'agent `equilibrage` avec les
  robots, puis notés au journal.

**Proposition de Claude, à valider par le propriétaire (question 23) : le héros.**

- **A (recommandé).** Le héros compte par ses bonus, figés à l'entrée : ils sont déjà dans
  l'attaque et la défense de l'armée. Quand le héros grandira par les combats (BP-07), ses bonus
  grandiront et le tournoi en profitera sans rien changer ici. La page du combat le montre, avec
  ce qu'il apporte.
- **B.** Le héros combat aussi comme une unité, avec sa propre force. Il faudrait inventer cette
  force avant BP-07, puis la refaire avec lui.

## 7. Un combat, ses points, le départage

**Proposition de Claude, à valider par le propriétaire (question 18) : le combat d'une paire et
ses points.**

- **A (recommandé).** Deux assauts, comme deux combats du jeu : X attaque Y, puis Y attaque X.
  Un assaut est gagné si la force de l'attaquant dépasse la garde d'en face ; à égalité, la
  garde tient (`raidWins`). Chaque assaut gagné rapporte 1 point : 2 à 0, 1 à 1 ou 0 à 0. C'est
  le combat que le joueur connaît déjà ; une armée bâtie pour défendre marque aussi.
  - force de X : l'attaque de ses cellules contre les branches de Y, plus `unit.attack`, le tout
    multiplié par `(100 + attackPercent) / 100` ; chaque cellule vaut sa puissance de base, ou
    le contre de sa branche (pas de bonus de « sorte de proie » : un APEX n'est pas une proie) ;
  - garde de Y : la défense de ses cellules contre les branches de X, plus `wall` et
    `unit.defense`, le tout multiplié par `(100 + defensePercent) / 100`.
- **B.** Une seule comparaison : la valeur totale (attaque + défense) de chacun. Le plus fort
  marque 2 points, 1 chacun à égalité. Plus simple, mais l'attaque et la défense se confondent.
- **C.** Comme A, mais le gagnant d'un assaut marque selon l'écart (1 à 3 points). Moins
  d'égalités, mais un barème plus dur à expliquer.

**Proposition de Claude, à valider par le propriétaire (question 24) : les pertes.**

- **A (recommandé).** Aucune. Chaque combat repart de l'armée figée entière, et la partie ne perd
  aucune cellule. Sinon l'ordre des combats changerait les résultats.
- **B.** Les cellules perdues dans un combat manquent aux suivants. Le premier entré serait usé
  par tous les autres : injuste et dépendant de l'ordre.

**Proposition de Claude, à valider par le propriétaire (question 19) : le départage, sans
hasard.**

Pour les APEX :

- **A (recommandé).** Les points ; puis la force de l'armée figée (attaque plus défense, sans
  contre) ; puis le premier à avoir pris pied sur la terre ferme ; puis la plus petite place.
  Deux APEX n'ont jamais la même clé.
- **B.** Les points ; puis le premier sur la terre ferme ; puis la plus petite place.
- **C.** Les points ; puis le combat entre les deux ; puis la force. Ne marche pas à trois
  ex aequo qui se sont battus en rond.

Pour les bannières (quelle que soit l'option) : la somme des points ; puis le meilleur de ses
APEX, par la clé ci-dessus ; puis l'ordre des bannières (`BANNER_IDS`). Une bannière sans APEX
n'est pas classée. S'il n'y a aucun APEX humain dans une alliance, personne ne gagne le monde et
le Hall of Fame le dit (« Aucune alliance n'a gagné le monde 2 cette saison »).

Comme pour le podium, chaque classement est une clé texte de largeur fixe fabriquée par le
moteur (`digits`, `packages/core/src/season-result.ts`) : la base ne fait que trier.

## 8. Les organismes simulés

**Proposition de Claude, à valider par le propriétaire (question 20) : leur place dans le
tournoi.**

- **A.** Ils n'y sont pas : humains seulement. Dans un monde où trois humains sont APEX, le
  tournoi n'aurait que trois combats, et un APEX seul gagnerait sans combattre.
- **B (recommandé).** Ils sont des adversaires : chaque APEX humain les affronte aussi, et
  marque des points contre eux. Mais leurs points ne comptent pour aucune bannière, et ils
  n'entrent pas au Hall of Fame. Le tournoi a toujours au moins 36 adversaires, et ce sont les
  joueurs qui font gagner leur alliance.
- **C.** Ils sont adversaires et comptent pour leur bannière. Avec 36 simulés contre une poignée
  d'humains, ce seraient eux qui feraient gagner le monde.

Avec B, l'entrée d'un organisme simulé est une courbe de `data`, calculée par le moteur, sans
état (règle `B-26`) : il entre à son heure d'arrivée sur la terre ferme (`arrivalOf`, ou le
début du jour 27 s'il est arrivé avant) ; sa force suit les courbes d'attaque et de garde des
organismes (`rivalStats`, `BALANCE.rivals`) au jour 27, multipliées par un pourcentage APEX de
`data` réglé pour qu'ils se placent au milieu des APEX humains mesurés par les robots. Sa lignée
est tirée de la graine du monde : le hasard semé décide qui il est, jamais qui gagne
(règle `B-25`). Une place tenue par un humain n'a pas d'organisme simulé.

## 9. Les alliances et les APEX sans alliance

- Le score d'une bannière est la somme des points de ses APEX humains (ADR 0111, décision 4).
- Un APEX sans alliance (`state.alliance === null` à l'entrée) a son score, son rang et ses
  combats ; il ne fait gagner personne. Il peut entrer au Hall of Fame comme meilleur APEX.

**Proposition de Claude, à valider par le propriétaire (question 22) : quelle alliance compte.**

- **A (recommandé).** Celle de l'entrée, figée avec l'armée. Personne ne peut rejoindre la
  bannière qui mène, le jour 27, pour lui apporter ses points.
- **B.** Celle de la fin du jour 27. Un APEX pourrait changer de camp à la dernière heure.

**Ce que rend le serveur.** Un chemin nouveau, `tournoi`, en lecture : le classement des
bannières, celui des APEX du monde (nom d'espèce, lignée, bannière, points, rang, humain ou
simulé), et les combats du joueur, chacun avec son détail (force, garde, unité APEX, héros,
pourcentages ; pas la liste des cellules d'en face). Il a son schéma (règle `B-02`), sa limite de
débit dans `RATE_LIMITS` (règle `B-08`), un nombre fixe d'appels à la base (règle `B-12`), aucun
identifiant de compte (règles `B-18`, `C-09`). Le journal du jour 27 lit ce chemin pour sa une.
Il répond aussi après `F`, pendant la semaine de la fermeture.

## 10. Le Hall of Fame

**Le modèle.** Une table `palmares`, une ligne par saison et par monde, écrite une fois, quand la
clôture compte le monde (`ecrire_monde_compte`, dans le même appel). Le classement final est
calculé par le moteur depuis les entrées du monde, lues avec ses parties figées. La ligne garde :
la bannière gagnante, ses points, ses APEX humains (nom d'espèce, lignée, points, au plus la
taille d'un monde, montrés les dix premiers), le meilleur APEX humain du tournoi, le nombre
d'APEX humains et simulés. **Aucun identifiant de joueur** : les noms sont ceux des espèces,
fabriqués par le jeu, comme sur le podium (règle `C-09`). Comme `podiums`, elle ne part pas avec
les tables de saison. Elle grandit d'une ligne par monde et par saison ; sa règle de garde est
écrite dans la migration (règle `B-13`, question 26).

**Proposition de Claude, à valider par le propriétaire (question 25) : qui y entre.**

- **A (recommandé).** La bannière gagnante, avec ses APEX, et le meilleur APEX humain du tournoi,
  qu'il ait une alliance ou non.
- **B.** La bannière gagnante et les trois meilleurs APEX humains.
- **C.** La bannière gagnante seulement ; un APEX sans alliance n'y entre que s'il est le
  meilleur du tournoi.

**Proposition de Claude, à valider par le propriétaire (question 26) : le journal du serveur
suivant.**

- **A.** La saison suivante seulement : chaque monde de la saison suivante montre, dans son
  journal, les vainqueurs de tous les mondes de la saison passée.
- **B (recommandé).** Pour toujours : le journal a une rubrique « Hall of Fame », la dernière
  saison en tête, puis les précédentes (au plus vingt lignes à l'écran). C'est quelques lignes
  par saison, sans donnée personnelle.
- **C.** La première semaine de la saison suivante seulement.

**Comment il arrive au journal.** Le serveur lit le Hall of Fame (`lire_palmares`, borné) avec la
foule du monde, gardée une minute par monde (`packages/server/src/season.ts`), et le donne au
moteur dans un champ facultatif de la foule (`crowd.hallOfFame`) : un appareil d'avant l'ignore
(règle `C-16`). La Gazette le montre dans sa rubrique.

**Proposition de Claude, à valider par le propriétaire (question 27) : le podium de la saison.**

- **A (recommandé).** La partie « alliances » du podium montre le vainqueur du tournoi de chaque
  monde, à la place de la puissance additionnée (`bannerKey`). Le propriétaire a dit comment une
  alliance gagne : c'est le tournoi.
- **B.** Le podium garde la puissance additionnée, et le Hall of Fame s'affiche à côté.

**Les récompenses.** Aucune ressource : la saison ferme quelques heures après. La mention
gravée sur la planche des membres (spécification de fin de saison, partie 8.1) reprend le
tournoi à l'étape des médailles.

## 11. Les mesures (règles `C-17`, `B-24`)

Sans donnée personnelle. Écrites avec le Hall of Fame (un champ `mesure` de la ligne
`palmares`) et dans les chiffres de la saison du chemin `stats` :

- par monde : nombre d'APEX humains et simulés entrés ; heure d'entrée des humains (par heure du
  jour 27) ; nombre de combats ; points du vainqueur et écart avec le deuxième ; nombre de
  bannières qui ont marqué ; APEX humains sans alliance ;
- par APEX humain : lignée, points, rang, part de l'unité APEX dans sa force, héros adulte ou
  non (une ligne par entrée, sans joueur) ;
- par lignée : points moyens, pour voir si une lignée écrase les autres ;
- la présence : visites des APEX le jour 27, comparées au jour 26.

Avec les robots (`packages/bots`), avant et après, notés au journal d'équilibrage :

- les points de chaque profil (grand pilleur, présent, récolteur…) quand il est APEX ;
- la part de l'unité APEX et du héros dans la force (cible partie 6) ;
- les organismes simulés au milieu du classement (partie 8) ;
- **la mesure à reprendre du plan** : le temps mort après que tout est au rang 20, profil par
  profil, et ce qui occupe ces connexions (ADR 0109).

## 12. Les tests

Le test d'abord (règle `C-10`). Ceux qui touchent au serveur passent par un vrai appel du
serveur, avec sa base de test, pas seulement par le moteur.

**Moteur (`packages/core`)**

- un combat : même issue avec trois graines différentes et dans les deux sens (règle `B-25`) ;
  `bout(x, y)` est le miroir de `bout(y, x)` ; à égalité, la garde tient ;
- le classement ne dépend pas de l'ordre des entrées (test de propriété) ; deux APEX n'ont
  jamais la même clé ; une bannière sans APEX n'est pas classée ; un APEX sans alliance ne compte
  pour aucune ;
- l'entrée est prise à son heure, une seule fois, par `advance` ; une naissance, une perte ou un
  changement de bannière après l'entrée ne la change pas ; un APEX qui prend pied pendant le jour
  27 entre à cet instant ; aucune entrée avant le jour 27 ni après `F` ;
- l'unité APEX : la même somme pour toutes les lignées (test de `data`) ; elle grandit avec les
  mutations et les évolutions ;
- les organismes simulés : entrée tirée des courbes, la même sur deux appels ; aucune sur une
  place tenue par un humain ;
- la relecture : un exemple figé de la version d'avant se relit avec `tournament: null` ;
  sérialiser puis relire redonne la même partie (règle `B-20`) ;
- le budget : le classement d'un monde plein (500 humains, 36 simulés) sous un plafond mesuré
  (règle `B-22`) ; la mémoire de calcul donne le même résultat vidée (règle `B-30`).

**Serveur (`packages/server`, `supabase/tests`)**

- l'entrée est écrite dans le même appel que la partie ; écrite deux fois, elle ne change pas
  (règles `B-05`, `B-06`) ;
- un ordre envoyé le jour 27 après l'heure d'entrée : l'entrée garde l'armée de l'heure d'entrée,
  pas celle d'après l'ordre ;
- deux requêtes en même temps prennent le même lot d'entrées dues : chaque entrée n'est écrite
  qu'une fois ; une partie qui a bougé est reprise ; une ligne illisible est mise de côté sans
  bloquer les autres (règles `B-06`, `B-28`, `B-29`) ;
- le chemin `tournoi` : entrée invalide et corps trop gros refusés (règle `B-02`), limite de
  débit (`limits.test.ts`, règle `B-08`), aucun identifiant de compte ni entrée d'un autre humain
  dans la réponse (règle `B-18`), un seul monde lu (règle `B-14`) ;
- la clôture : le Hall of Fame est écrit avec le décompte du monde ; il survit à l'effacement de
  la saison ; la saison suivante le lit ;
- la base : RLS et droits des tables nouvelles, droits d'appel des fonctions, effacement des
  entrées 30 jours après la fin (`acces.sql`, règles `B-09`, `B-10`, `B-13`) ; la migration se
  rejoue sur une base vide (règle `B-11`).

**Si l'option 17B est choisie**, l'ordre nouveau « entrer dans le tournoi » a en plus : son test
serveur, son test « ordre rejoué », son refus avant le palier de l'APEX, hors du jour 27 et après
`F`, et il attend dans `UNOPENED_ORDERS` jusqu'à son ouverture (règle `B-23`, ADR 0077).

## 13. Le découpage

Chaque PR fait une chose et passe par le gardien (`chef-de-projet`).

1. **Données et moteur** — `backend-senior`. `BALANCE.tournament` et son schéma (jour, points,
   unité par lignée, pourcentage des simulés : chiffres provisoires), textes FR et EN ;
   `packages/core/src/tournament.ts` (entrée, combat, unité) et
   `packages/core/src/tournament-standings.ts` (classements, clés, simulés) ; l'entrée dans
   `advance`, la version de sauvegarde. Commits : `feat(data): …`, `feat(core): …`.
2. **Base et serveur** — `backend-senior`. La migration ; l'écriture de l'entrée avec la partie ;
   le lot des entrées dues ; le chemin `tournoi` ; le Hall of Fame à la clôture ; la foule qui
   le porte ; les tests serveur et SQL. Commits : `feat(db): …`, `feat(server): …`.
3. **Équilibrage** — `equilibrage`. Les robots jouent le tournoi ; les chiffres de l'unité, des
   lignées et des simulés sont réglés et notés au journal ; la mesure du temps mort (BP-05).
   Commit : `chore(equilibrage): …`.
4. **Interface** — `interface-senior`, avec la session de la charte pour le dessin de l'APEX en
   unité. La une et la rubrique du journal, la page du tournoi, le détail d'un combat, la fiche
   de l'APEX, le Hall of Fame ; maquettes montrées au propriétaire, téléphone et ordinateur,
   avant de coder. Commit : `feat(client): …`.
5. **Mesures** — avec la PR 2 : le champ `mesure` du Hall of Fame et les chiffres de `stats`.

Les PR 1 et 2 doivent être en ligne avant le jour 27 de la première vraie saison (début janvier
2027). La PR 4 peut suivre de près ; sans elle, le tournoi se joue mais ne se voit pas.

## 14. Les questions au propriétaire

17. **Quand un APEX entre-t-il dans le tournoi ?** A : tout seul, au début du jour 27, ou à
    l'instant où il prend pied ce jour-là (recommandé). B : quand il appuie sur un bouton le
    jour 27, sinon à la fin du jour. C : tous à la fermeture, d'un coup.
18. **Comment se joue un combat, et combien rapporte-t-il ?** A : chacun attaque l'autre une
    fois ; chaque attaque réussie vaut 1 point (recommandé). B : on compare la force totale ;
    2 points au plus fort, 1 chacun à égalité. C : comme A, mais les points suivent l'écart.
19. **Deux APEX ont autant de points : qui passe devant ?** A : l'armée la plus forte, puis le
    premier sorti des eaux, puis la plus petite place (recommandé). B : le premier sorti des
    eaux, puis la plus petite place. C : celui qui a gagné leur combat, puis l'armée la plus
    forte.
20. **Les organismes simulés jouent-ils le tournoi ?** A : non, seulement les joueurs. B : oui,
    comme adversaires, mais leurs points ne comptent pour aucune alliance (recommandé). C : oui,
    et leurs points comptent pour leur bannière.
21. **« Le serveur », c'est quoi ?** A : un monde de 500 organismes ; chaque monde a son tournoi
    et son vainqueur (recommandé). B : toute la saison, tous les mondes ensemble (impossible
    sans faire se rencontrer des mondes, ce que vous avez exclu).
22. **Quelle alliance reçoit les points d'un APEX ?** A : celle qu'il a en entrant dans le
    tournoi (recommandé). B : celle qu'il a à la fin du jour 27.
23. **Que fait le héros dans le tournoi ?** A : ses bonus renforcent l'armée, figés à l'entrée ;
    ils grandiront avec le lot du héros (recommandé). B : il combat aussi comme une unité à lui.
24. **Un combat du tournoi fait-il perdre des cellules ?** A : non, chaque combat repart de
    l'armée entière et la partie ne perd rien (recommandé). B : oui, les pertes s'ajoutent de
    combat en combat.
25. **Qui entre au Hall of Fame ?** A : l'alliance gagnante avec ses APEX, et le meilleur APEX du
    tournoi (recommandé). B : l'alliance gagnante et les trois meilleurs APEX. C : l'alliance
    gagnante seulement, plus l'APEX sans alliance s'il est le meilleur.
26. **Combien de temps le Hall of Fame reste-t-il dans le journal ?** A : toute la saison
    suivante. B : pour toujours, la dernière saison en tête (recommandé). C : la première
    semaine de la saison suivante.
27. **Le podium de la saison change-t-il ?** A : les alliances du podium sont les vainqueurs du
    tournoi, monde par monde (recommandé). B : le podium garde la puissance des alliances, et le
    Hall of Fame s'ajoute à côté.
28. **Les armées figées du tournoi sont-elles effacées 30 jours après la fin de la saison, comme
    les autres données de saison ?** A : oui (recommandé ; le Hall of Fame, lui, reste). B : non,
    gardées plus longtemps.

## 15. Risques et ce qui reste hors du lot

- **Peu d'humains par monde** : sans les simulés (20A), le tournoi pourrait n'avoir que deux ou
  trois APEX. 20B l'évite.
- **Le grand pilleur** arrive au jour 25 avec une très grosse armée : il risque de gagner tous
  ses combats. C'est voulu (« le talent et la puissance ») ; la mesure par profil le montrera,
  et le lot du héros (BP-07) le renforcera encore.
- **La place parmi les humains** (BP-04b) n'est pas nécessaire au tournoi : l'entrée et le
  départage utilisent l'instant d'arrivée, pas la place.
- **Les entrées dues** écrivent la partie d'un joueur absent, comme la fermeture le fait déjà :
  le contrôle de version protège ses propres ordres (règle `B-06`).
- **Hors du lot** : les médailles et la mention sur la planche (étape B de la fin de saison) ;
  le héros qui grandit (BP-07) ; un tournoi entre mondes (exclu par l'ADR 0023).
