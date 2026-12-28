# Les 27 chemins — conception détaillée (RJ-01)

Date : 2026-12-06 · État : **Validée par le propriétaire (ADR 0069)** · Décisions : ADR 0066,
ADR 0069 · Plan : `docs/plans/2026-12-06-rejouabilite.md`, tâche RJ-01

> **Ce que le propriétaire a tranché le 2026-12-06 (ADR 0069).** Ni A ni B (partie 12) : les
> trois fourches sont faites, chacune complète, sans date (« si ça va après janvier tant pis »).
> Le contre vaut aux trois fourches (partie 6). Les fourches ouvrent aux jours 4, 9 et 17.
> « Magnétosomes » (la Boussole), aucun malus, les noms des troupes et des espèces, et la fin du
> tirage « dormante / favorisée » : comme proposé. Les chiffres restent des estimations, à
> régler dans le vrai moteur (RJ-04, RJ-09). Les parties 12 et 17 gardent la question telle
> qu'elle a été posée.

Comment la lire :

- Seules les phrases **entre guillemets présentées comme écrites par le propriétaire** (« Le
  propriétaire a écrit », « il a répondu ») sont de lui, mot pour mot (ADR 0066). Tout le reste
  est notre proposition : les noms, les chiffres, le calendrier, le contre, et les phrases
  d'écran proposées entre guillemets.
- Chaque chiffre repris du dépôt cite son fichier et sa ligne (relevés au commit `172e6ce`).
- Quand elle a été écrite, rien de ce qui est décrit ici n'était codé. Depuis, les trois
  fourches, souffle (RJ-04), perception (RJ-07) et corps (RJ-08), sont construites dans le
  moteur, fermées en ligne (ADR 0077) ; l'adaptation des organismes au corps ne l'est pas
  (partie 9). Les chiffres « mesurés » de la partie 15
  sont des **estimations** faites avec les robots joueurs et un modèle de combat hors du dépôt ;
  les mesures dans le vrai moteur sont dans le journal d'équilibrage. Ce qui
  annonce un test ou un contrôle dit qu'il est **à construire** (RJ-04, RJ-07, RJ-08).

## 0. En bref

- Trois fois dans la saison, la cellule arrive à une **fourche** : jour 4 (respirer), jour 9
  (percevoir), jour 17 (le corps). Le joueur prend une branche sur trois, pour toute la saison.
- Chaque branche ouvre **un effet**, **une troupe** et **un caractère dessiné** sur la cellule ;
  elle ferme les deux autres, et avec elles 18 des 27 espèces possibles (puis 6, puis 2).
- À chaque fourche, les trois branches **se contrent en cercle** : contre la branche qu'elle
  bat, une troupe de branche compte double ; contre celle qui la bat, moitié. Pas de tirage.
  La branche de chacun se voit sur sa cellule : il suffit de regarder avant d'attaquer.
- Au bout, l'espèce est l'une des 27 (un nom par chemin). Le Muséum garde l'**herbier**.
- **Pour janvier**, deux solutions étaient proposées (partie 12). Le propriétaire n'a pris ni
  l'une ni l'autre : les trois fourches, sans date (ADR 0069).

## 1. D'où l'on part

Le propriétaire a écrit, le 06/12/2026 : « Il nous faut un vrai concept qui fera qu'un joueur
même s'il recommence une partie de 0, il est content, il va devoir re découvrir des choses,
des chemins, des troupes, des combos. » (ADR 0066). Sous « 3. Les 27 chemins (recommandé) »,
il a répondu « Oui » (ADR 0066).

Ce qu'il a vu, et qui n'est que notre proposition (ADR 0066, décision 4) : trois fourches aux
jours 4, 10 et 16 ; Photosynthèse, Chimiosynthèse, Fermentation ; Flagelle, Ocelle,
Pseudopodes ; Coque, Colonie, Grand prédateur, où la Coque arrête le Grand prédateur, le Grand
prédateur dévore la Colonie et la Colonie submerge la Coque ; neuf troupes ; des combos ; l'herbier.
Cette spécification garde tout cela, et **corrige trois points**, chacun dit à sa place :

1. les jours 10 et 16 deviennent **9 et 17**, pour tenir la table de déblocage unique (partie 3) ;
2. la branche « Flagelle » devient **« Magnétosomes » (mot simple : Boussole)**, parce qu'un gène
   s'appelle déjà Flagelle (`flagellum`, `packages/data/src/ids.ts:32` ; trajets −20 %,
   `packages/data/src/balance.ts` ; pertes au combat depuis l'ADR 0165) : deux « Flagelle » dans le même jeu tromperaient ;
3. le contre existe **à chaque fourche**, pas seulement au corps (partie 6) : c'est la même
   règle trois fois, apprise une fourche après l'autre. Tranché : le propriétaire a choisi
   « Aux trois » (ADR 0069, décision 4).

Ce que l'ancien jeu apportait, et que l'on garde (relevé de `memoire-ancien-jeu`, branche
`archive/brouillon-v1`) : les fourches exclusives (`js/03-regles.js:67-68`, `79-80`), la
fermeture définitive de l'autre branche et de sa suite (`js/11-moteur.js:139-142`), le cycle
« bat / craint » avec **×2 et ×½** (`js/03-regles.js:60-62`, `js/05-troupes.js:74`), un dessin
sur la cellule pour certaines branches (Photosynthèse, Flagelle, Toxines, Harpon, Pili,
`js/19-carte.js:173-193` ; la Chimiosynthèse et l'Ocelle n'en avaient pas), et des rivaux qui
s'adaptent (`js/12-evenements.js:59-64`), refaits ici par la graine, jamais par `Math.random`.
Nous allons plus loin que l'ancien jeu : un dessin pour **chacune** des neuf branches.

Attention à un nom : dans l'ancien jeu, les Magnétosomes étaient la suite de l'**Ocelle**
(`js/03-regles.js:82`), pas du Flagelle. Ici, ils deviennent une branche à part, sœur de
l'Ocelle.

## 2. Le principe

- Une fourche s'ouvre quand le joueur atteint son palier (partie 3). Elle reste ouverte tant
  qu'il n'a pas choisi : **aucune date limite**, aucun choix fait à sa place (partie 8).
- L'écran de la fourche montre les trois branches côte à côte : l'effet, la troupe, le
  caractère, la branche qu'elle bat et celle qui la bat, et ce que le choix **ferme**
  (« Vous fermez la Chimiosynthèse et la Fermentation, leurs troupes et 18 espèces »).
- Le choix est **sans retour pour toute la saison**. Il ne coûte rien. On repart de zéro à la
  saison suivante, comme tout le reste.
- Les fourches se suivent : la deuxième ne s'offre qu'après le premier choix, la troisième
  qu'après le deuxième. Un seul choix à la fois.
- Une branche fermée **n'existe plus à l'écran** : sa troupe disparaît du Centrosome et
  l'ordre qui la ferait naître est refusé, avec le chemin dans le refus (« Fermée : vous avez
  pris la Fermentation au jour 4 »).

## 3. Le calendrier et la table de déblocage (B-23)

Les jours 10 et 16 que le propriétaire a vus tombent entre deux paliers : le palier 9 s'ouvre
au jour 9 (`packages/data/src/unlocks.ts`), le palier 10 au jour 13, le palier 11
au jour 17. La règle B-23 veut que le palier d'une mécanique ne s'écrive que dans la
table de déblocage, et que `BALANCE` ne porte un palier que pour un contenu, jamais plus bas
que celui de sa mécanique. Trois façons de faire :

| Façon                                              | Jours        | Pour                                                                      | Contre                                                                                  |
| -------------------------------------------------- | ------------ | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| **Fourches sur les paliers 7, 9 et 11 (proposée)** | **4, 9, 17** | B-23 tenue sans rien renuméroter ; chaque jour à un jour de ce qu'il a vu | le palier 9 est déjà chargé (événements, alliances, Gazette)                            |
| Fourches sur les paliers 7, 10 et 11               | 4, 13, 17    | palier 10 léger (seuls les rangs supérieurs)                              | jour 13 à trois jours de ce qu'il a vu ; deux fourches en quatre jours                  |
| Nouveaux paliers aux jours 10 et 16                | 4, 10, 16    | les jours vus                                                             | renumérote les paliers 10 à 12 : sauvegardes, tests, `MAX_RELEASED_TIER` (`unlocks.ts`) |

**Jours 4, 9 et 17**, choisis par le propriétaire (ADR 0069, décision 5). Raisons :

- **Jour 9.** C'est le creux connu de la saison : « Il reste le creux du jour 9 (dix connexions
  sans pouvoir rien payer) » (`docs/specs/2026-11-25-palier-12-design.md`, mesure). Une
  fourche gratuite et une troupe neuve à faire naître y donnent quelque chose d'utile à faire.
- **Jour 17.** La crise de saison commence au jour 19 et s'annonce deux jours avant
  (`BALANCE.crisis.day` 19, `warningDays` 2, `packages/data/src/events.ts`) : le
  joueur choisit son corps le jour où il apprend quelle crise arrive. C'est aussi le jour de la
  fiche d'espèce (`unlocks.ts`) : le nom du chemin se complète ce jour-là.
- **Jour 4.** Comme vu par le propriétaire, avec les évolutions (`unlocks.ts`). C'est un
  jour chargé (puissance, classements, ligues, concours, prédateurs, évolutions) : la fourche
  doit en être le titre, et la mesure dira combien de temps les joueurs mettent à choisir.

Dans la table (`packages/data/src/unlocks.ts`), une seule ligne change :

- palier 7 : `ui` reçoit `pathFork` (l'écran de la fourche et le caractère sur la cellule) et
  `pathCounter` (les ×2 et ×½ dans les écrans de combat) ; `orders` reçoit `choosePath`.

Les trois fourches sont un contenu de cette mécanique, comme un organite : leur palier s'écrit
dans `BALANCE.paths.forks` (7, 9, 11), jamais plus bas que 7. Chaque troupe de branche porte
son palier (`tier`), comme toutes les troupes. La solution A (partie 12) aurait mis `pathCounter` au
palier 11 ; elle n'a pas été retenue (ADR 0069) : il reste au palier 7.

## 4. Les neuf branches

Identifiants proposés pour `packages/data/src/ids.ts` : `PATH_FORKS = ["breath", "sense",
"body"]` ; `PATH_IDS = ["photosynthesis", "chemosynthesis", "fermentation", "magnetosomes",
"ocellus", "pseudopods", "shell", "colony", "greatPredator"]`. Chaque effet passe par une
statistique qui existe (`STAT_IDS`, `ids.ts:57-73`) et s'ajoute aux autres bonus comme eux
(`modifierPercent`, `packages/core/src/stats.ts`), sauf les cinq effets marqués
**règle nouvelle**, à écrire par `backend-senior` (partie 16).

Les zones sont celles de l'océan : 0 les abysses (ouverte au jour 1), 1 minuit (jour 6),
2 crépusculaire (jour 12), 3 éclairée (jour 18) (`packages/data/src/ocean.ts:114`, `123`,
`132`, `141`).

### Fourche 1 — Respirer (jour 4, palier 7)

| Branche (mot simple)    | Effet                                                                                                                                                                                         | Caractère sur la cellule  | Troupe    |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | --------- |
| Photosynthèse (Lumière) | sucre produit **+3 %, +4 % par zone** : 3 / 7 / 11 / 15 % des abysses à la zone éclairée (règle nouvelle : un bonus qui suit la zone)                                                         | chloroplastes verts       | Diatomée  |
| Chimiosynthèse (Soufre) | sucre produit **+18 %, −5 % par zone** : 18 / 13 / 8 / 3 %                                                                                                                                    | globules de soufre jaunes | Beggiatoa |
| Fermentation (Sans air) | sucre produit **+8 %** partout ; **ne perd rien sans air** : ni les −30 % d'une zone anoxique (`BALANCE.events.anoxia`, `packages/data/src/events.ts`), ni la crise anoxique (règle nouvelle) | bulles de gaz             | Metopus   |

Ce que chaque branche dit au joueur : la Chimiosynthèse est forte tout de suite, dans les
profondeurs ; la Photosynthèse grandit en remontant vers la lumière ; la Fermentation est
régulière et tient quand l'air manque. Une formule à deux nombres par branche
(`percent`, `perZonePercent`), pas un tableau.

### Fourche 2 — Percevoir (jour 9, palier 9)

| Branche (mot simple)     | Effet                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Caractère                           | Troupe           |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ---------------- |
| Magnétosomes (Boussole)  | trajets **−20 %** (`travelTime`) : attaques, chasses, renforts et récoltes lointaines ; les chasses de proies comptent la branche seule (`pathTravelMs`, `packages/core/src/paths.ts`), pas les Cils ni le Noyau                                                                                                                                                                                                                                                                                                 | chaîne de perles noires (magnétite) | Nauplius         |
| Ocelle (Œil)             | espionne **avec deux niveaux de plus** et déjoue de même les espions (règle nouvelle : `spyPower`, `packages/core/src/spy.ts`) ; **voit venir les attaques** 30 minutes avant au lieu de 10 (règle nouvelle : `warningMinutes`, `packages/core/src/paths.ts`), sans bloquer la cellule plus tôt : on ne se déplace plus dans les 10 dernières minutes, comme tout le monde (`attackImminent`, `packages/core/src/protection.ts`), sauf pour changer de zone, refusé dès l'annonce (ADR 0243) ; défense **+15 %** | tache oculaire rouge                | Érythropsidinium |
| Pseudopodes (Englobeuse) | butin porté **+25 %** (`carry`) ; protéines de chasse **+15 %** (`huntProteins`)                                                                                                                                                                                                                                                                                                                                                                                                                                 | lobes mouvants                      | Foraminifère     |

### Fourche 3 — Le corps (jour 17, palier 11)

| Branche         | Effet                                                                                                                              | Caractère                                   | Troupe          |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | --------------- |
| Coque           | défense **+15 %**                                                                                                                  | thèque de plaques de craie, percée de pores | Coccolithophore |
| Colonie         | entretien de toutes les cellules filles **−2 %** (`upkeep`)                                                                        | cellules sœurs reliées autour de la cellule | Volvox          |
| Grand prédateur | attaque **+15 %** ; butin des attaques gagnées **+25 %**, sauf sur une espèce humaine (ADR 0129) (`wonLootPercent`, `pathWonLoot`) | couronne de peignes et bouche               | Cténophore      |

**Réglé par RJ-09 (ADR 0079, journal d'équilibrage).** La Colonie passe de −10 % à **−2 %**
d'entretien : les bonus d'entretien s'additionnaient alors (Noyau, Frugalité, entretien partagé de
l'alliance, Dormance ; ils se multiplient depuis l'ADR 0093) et faisaient déjà plus de −50 % au jour
17 ; ses points se retiraient d'un entretien déjà réduit et l'allégeaient de 22 à 26 %, une avance
sans risque de 25 à 35 points de puissance. Le Grand prédateur garde son attaque +15 % : aucun
chiffre de `data` ne le rendait plus payant pour qui attaque. La règle qu'il fallait est construite,
fermée en ligne comme sa fourche (partie 16, point 9) : le butin de ses attaques gagnées grandit de
25 %. Dans chaque fourche, les troupes de branche pèsent autant dans la puissance (attaque +
défense, à 2 points près) : la Guetteuse passe de 4/11 à 3/7, la Verrière de 1/4 à 1/5 (partie 5).

Au corps, la branche n'a qu'un nom, le même à l'écran et dans les termes de la biologie
(`packages/data/src/i18n/fr/paths.ts`) ; la troupe a son mot simple à l'écran (Cuirassée de
craie, Sphère, Peigne) et son nom savant à part (`packages/data/src/i18n/science-fr.ts`). « Cuirassée
de craie » ressemble au nom de la troupe de rang 1 « Cuirassée » (`armored`) : gardé tel que la
spécification le donne. Les maquettes (RJ-02) ne l'ont pas tranché : la question reste ouverte
(ADR 0081), elle sera posée avec les captures de l'écran des fourches (RJ-05).

La troupe de la branche Englobeuse s'appelait aussi « Englobeuse » : elle s'appelle désormais
« Pêcheuse » (ADR 0081). La branche garde son nom.

Les dessins de corps doivent se distinguer des traits de mutation proches : Plaques de
cuirasse (`plates`), Essaimage (`swarm`), Voracité (`mouth`) (`ids.ts:40-53`). La cellule
reste toujours visible sous son caractère.

### Ce que ferme un choix

Fermer une branche, c'est perdre pour la saison son effet, sa troupe, son caractère, et les
espèces qui passaient par elle : 18 des 27 après la première fourche, 6 des 9 restantes après
la deuxième, 2 des 3 après la troisième. L'écran de la fourche le dit avant le choix.

**Pas de malus.** L'ancien jeu ajoutait un petit malus à chaque branche (−10 % ailleurs,
`js/03-regles.js:67-68`). Nous ne le reprenons pas : la fermeture coûte déjà deux branches, et
un malus de plus serait un chiffre de plus à expliquer. Tranché : aucun malus (ADR 0069,
décision 7).

**Pas de suite de voie.** L'ancien jeu fermait aussi la suite de la branche (son niveau
d'après, `js/03-regles.js:69-70`, `81-82`). Ici, la suite d'une voie, c'est la fourche
suivante : chaque espèce est un chemin de trois choix.

## 5. Les neuf troupes

Une troupe de branche se fait naître comme les autres, sans gène : la branche tient lieu de
gènes. Elle appartient au rang de sa fourche et en a l'entretien, le temps et le prix. Les
chiffres en regard sont ceux des troupes du même rang (`packages/data/src/troops.ts`). Attaque / défense / charge, entretien par cellule, prix en sucre / briques /
protéines, durée de naissance, sorte de proie contre laquelle elle compte double.

### Rang 2 — fourche 1 (palier 7, jour 4)

| Troupe (mot simple)                          | Att. | Déf. | Charge | Entr. | Prix        | Durée | Forte contre |
| -------------------------------------------- | ---- | ---- | ------ | ----- | ----------- | ----- | ------------ |
| **Diatomée** (Verrière) — Photosynthèse      | 1    | 5    | 3      | 2     | 60 / 50 / 2 | 60 s  | `aggressive` |
| **Beggiatoa** (Filament) — Chimiosynthèse    | 4    | 2    | 1      | 2     | 90 / 30 / 4 | 60 s  | `soft`       |
| **Metopus** (Cilié des vases) — Fermentation | 3    | 3    | 2      | 2     | 70 / 40 / 3 | 50 s  | `fleeing`    |
| Venimeuse `toxic`                            | 4    | 1    | 1      | 2     | 90 / 30 / 4 | 60 s  | `soft`       |
| Gardienne `guardian`                         | 2    | 5    | 1      | 2     | 60 / 60 / 4 | 60 s  | `aggressive` |
| Éclaireuse `scout`                           | 3    | 1    | 2      | 2     | 80 / 30 / 4 | 50 s  | `fleeing`    |
| Porteuse `carrier`                           | 1    | 2    | 6      | 2     | 70 / 50 / 2 | 60 s  | personne     |

Elles s'ouvrent au jour 4. Les cellules filles de niveau 2 s'ouvrent dès le palier 4, sans
aucun jour (ADR 0200), selon les organites et la recherche du joueur : la fourche ne donne donc plus
forcément sa première troupe neuve.

### Rang 3 — fourche 2 (palier 9, jour 9)

| Troupe (mot simple)                         | Att. | Déf. | Charge | Entr. | Prix           | Durée | Forte contre |
| ------------------------------------------- | ---- | ---- | ------ | ----- | -------------- | ----- | ------------ |
| **Nauplius** (Larve nageuse) — Magnétosomes | 8    | 2    | 5      | 3     | 200 / 90 / 12  | 110 s | `fleeing`    |
| **Érythropsidinium** (Guetteuse) — Ocelle   | 3    | 7    | 3      | 3     | 160 / 160 / 12 | 150 s | `aggressive` |
| **Foraminifère** (Pêcheuse) — Pseudopodes   | 6    | 4    | 9      | 3     | 190 / 120 / 10 | 150 s | `soft`       |
| Rotifère `rotifer`                          | 9    | 2    | 2      | 3     | 220 / 90 / 12  | 150 s | `soft`       |
| Tardigrade `tardigrade`                     | 4    | 12   | 2      | 3     | 160 / 160 / 12 | 150 s | `aggressive` |
| Copépode `copepod`                          | 7    | 2    | 5      | 3     | 200 / 90 / 12  | 120 s | `fleeing`    |
| Salpe `salp`                                | 2    | 5    | 14     | 3     | 180 / 140 / 8  | 150 s | personne     |

Elles s'ouvrent au jour 9, avec la branche. Les troupes de rang 3 à gènes ne s'ouvrent plus au
jour 13 (palier 10) : depuis le lot 3 (ADR 0104, décision 6B ; ADR 0106, 0108, 0200), elles sont
du palier 4 et viennent avec le niveau 3 des cellules filles, recherché au Réticulum
(`TROOP_RANKS`, `packages/data/src/progression.ts`). Selon ses organites, un joueur peut l'avoir
avant le jour 9 ; la troupe de la perception n'est alors plus la seule de rang 3. Le risque d'une
puissance un peu plus haute entre les jours 9 et 13 (partie 15) ne dépend plus de la date.

### Rang 4 — fourche 3 (palier 11, jour 17)

| Troupe (mot simple)                              | Att. | Déf. | Charge | Entr. | Prix           | Durée | Forte contre       |
| ------------------------------------------------ | ---- | ---- | ------ | ----- | -------------- | ----- | ------------------ |
| **Coccolithophore** (Cuirassée de craie) — Coque | 6    | 24   | 4      | 5     | 380 / 380 / 30 | 300 s | le contre du corps |
| **Volvox** (Sphère) — Colonie                    | 14   | 14   | 6      | 5     | 450 / 300 / 25 | 240 s | le contre du corps |
| **Cténophore** (Peigne) — Grand prédateur        | 22   | 6    | 4      | 5     | 540 / 220 / 30 | 300 s | le contre du corps |
| Chétognathe `chaetognath`                        | 20   | 4    | 4      | 5     | 520 / 220 / 30 | 300 s | `soft`             |
| Ostracode `ostracod`                             | 8    | 26   | 4      | 5     | 380 / 380 / 30 | 300 s | `aggressive`       |
| Krill `krill`                                    | 15   | 4    | 11     | 5     | 480 / 220 / 30 | 300 s | `fleeing`          |
| Larvacé `larvacean`                              | 4    | 10   | 30     | 5     | 420 / 320 / 20 | 300 s | personne           |

Les troupes du corps ne comptent double contre **aucune sorte de proie** (`STRONG_AGAINST`
à `null`, comme la Porteuse) : leur force, c'est le contre du corps (partie 6). Elles valent
autant que les troupes de rang 4 à gènes à entretien égal, à quelques points près.

Les neuf troupes demandent neuf gravures, faites par le propriétaire avec son compte, comme
celles des APEX (ADR 0065 ; RJ-02 écrit les messages).

## 6. Le contre entre branches

### La règle

À chaque fourche, les trois branches forment un cercle : chacune en bat une et craint l'autre.

| Fourche   | Qui bat qui                                                   | Pourquoi (une phrase pour l'écran)                                                                                                          |
| --------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Respirer  | Photosynthèse → Fermentation → Chimiosynthèse → Photosynthèse | « L'oxygène de la lumière empoisonne ceux qui vivent sans air. » « Sans air, le soufre ne se brûle plus. » « Le soufre éteint la lumière. » |
| Percevoir | Ocelle → Magnétosomes → Pseudopodes → Ocelle                  | « L'œil voit venir le nageur. » « Le nageur échappe à l'englobeuse. » « L'englobeuse avale l'œil, qui ne bouge pas. »                       |
| Le corps  | Coque → Grand prédateur → Colonie → Coque                     | « La Coque arrête le Grand prédateur. » « Le Grand prédateur dévore la Colonie. » « La Colonie submerge la Coque. »                         |

Le cercle du corps est celui que le propriétaire a vu. Les deux autres sont nouveaux : ils
appuient sur de la vraie biologie (la Grande Oxydation, le soufre qui bloque la photosynthèse,
les bactéries du soufre qui ont besoin d'oxydant).

Dans un combat, **chaque troupe de branche** compte :

- **×2** si sa branche bat la branche de l'adversaire **à la même fourche** ;
- **×½** si elle la craint ;
- **×1** si c'est la même branche, ou si l'adversaire n'a pas encore choisi à cette fourche.

En attaque, cela s'applique à l'attaque de la troupe ; en défense, à sa défense. Les deux
camps sont touchés dans le même combat : quand une Colonie attaque une Coque, ses Volvox
comptent double et les Coccolithophores d'en face comptent moitié. Les autres troupes (rangs
1 à 5 à gènes) ne sont pas touchées. Rien n'est tiré au sort : à forces et branches égales,
même issue (règle B-25 ; le test « même combat, trois graines, même issue » est construit
par RJ-04 : `packages/core/src/paths-combat.test.ts`, pillage, attaque subie et duel).

### Pourquoi ×2 et ×½

- C'est le multiplicateur que le jeu emploie déjà contre les proies (`BALANCE.hunt.strongMultiplier`
  2, `packages/data/src/balance.ts` ; `attackEach`, `packages/core/src/battle.ts`) et celui de l'ancien
  jeu, avec son ×½ (`js/05-troupes.js:74`). Le joueur n'apprend qu'une idée : double ou moitié.
- Il ne touche que les troupes de branche : le contre pèse ce que le joueur a choisi d'y mettre.
  Avec la moitié de ses cellules du rang dans sa troupe de branche, le contre déplace le
  rapport des forces de **15 à 40 %** au corps, de **10 à 20 %** à la deuxième fourche, et de
  **30 à 100 %** à la première, où le rang 2 fait presque toute l'armée (partie 15). Un ×1,5
  serait deux fois plus faible, à peine visible ; un ×3 déciderait seul des combats du début.
- Données : `BALANCE.paths.counter = { strongPercent: 200, weakPercent: 50 }` et, par fourche,
  l'ordre du cercle (`cycle`, trois branches : chacune bat la suivante, la dernière bat la
  première). Deux nombres et trois listes.
- Les cellules gardent des valeurs entières (RJ-04) : la force ou la défense d'une cellule de
  branche est multipliée puis **arrondie au-dessus**, cellule par cellule. Le ×½ d'une Diatomée
  (force 1) vaut donc encore 1, jamais 0 (`troopAttack`, `troopDefense`, `battle.ts`).

### À quoi il s'applique

| Combat                                                                              | Le contre s'applique ?                                                   |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Attaque d'un humain contre un humain (`resolveDuel`, `packages/core/src/versus.ts`) | oui, des deux côtés                                                      |
| Renforts d'un allié                                                                 | oui, en défense, selon la branche de l'allié contre celle de l'attaquant |
| Attaque d'un organisme simulé (pillage)                                             | oui, du côté du joueur, contre la branche de l'organisme (partie 9)      |
| Attaque reçue d'un organisme simulé                                                 | oui, sur la défense du joueur                                            |
| Chasse d'une proie, d'un prédateur, du Léviathan                                    | non : les proies n'ont pas de branche ; la sorte de proie seule compte   |

### Avec `STRONG_AGAINST`

`STRONG_AGAINST` (`packages/data/src/troops.ts`) donne ×2 à une troupe contre une sorte
de proie. Un organisme ou un humain a aussi une sorte, tirée par la graine de sa place
(`packages/core/src/rivals.ts:125`), et l'attaque la compte déjà (`partyPower`,
`packages/core/src/hunt.ts` ; `raidForce`, `rivals.ts`). Proposé : **jamais deux
multiplicateurs sur la même cellule.** Contre un adversaire qui a choisi à la fourche d'une
troupe de branche, c'est le contre de branche qui compte pour elle, à la place de sa sorte de
proie. Contre une proie, c'est la sorte de proie. Les troupes à gènes gardent leur sorte
partout. Ainsi aucune cellule ne compte ×4 ni ×¼.

### Lisible avant l'attaque

- Les branches d'un organisme ou d'un humain **se voient sur sa cellule et sur sa fiche**, sans
  espionner (la cellule n'est jamais cachée). Il faut seulement la regarder.
- L'écran d'attaque montre, ligne par ligne, le multiplicateur de chaque troupe : ×2 en vert,
  ×½ en rouge, comme le « fort contre » d'aujourd'hui (`BattleTroop.strong`,
  `attackTroops`, `battle.ts`, qui gagnerait un `weak` ; pas encore fait : RJ-05).
- Combien l'adversaire a de troupes de branche, c'est l'espionnage qui le dit (Récepteurs ;
  seuils `BALANCE.rivals.spy.reveal`, `packages/data/src/rivals.ts`). L'Ocelle espionne avec deux niveaux de
  plus et déjoue mieux les espions.

## 7. Les combos

Aucune règle de plus : les combos naissent des effets ci-dessus, et chacun se chiffre. Les
deux premiers sont les exemples que le propriétaire a vus.

| Combo                         | Ce qui se passe                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Fermentation + Coque**      | Pendant la crise anoxique (un monde sur trois ; le monde 27 des robots la tire), les mieux classés perdent jusqu'à 25 % de production (`maxMalusPercent`, `packages/data/src/events.ts` ; `effectFor`, `crisis.ts`). Les robots perdent 24 % de sucre le jour 19 : leur armée a faim et fond (de 370 à 156 Venimeuses, graine 1). La Fermentation ne perd rien et nourrit toute son armée ; la Coque la défend (+15 %, ×2 contre un Grand prédateur). C'est l'espèce qui tient la zone sans air. |
| **Ocelle + Grand prédateur**  | L'Ocelle voit les troupes exactes de sa cible là où un autre se ferait déjouer (deux niveaux d'espion de plus). Le Grand prédateur choisit une Colonie (rapport des forces +38 %) et évite une Coque (−33 %) : il ne se trompe plus de proie.                                                                                                                                                                                                                                                    |
| Chimiosynthèse + Magnétosomes | Fort dès le jour 4 dans les profondeurs (+18 % de sucre), et des trajets 20 % plus courts : le pillard du début de saison.                                                                                                                                                                                                                                                                                                                                                                       |
| Photosynthèse + Colonie       | +15 % de sucre en zone éclairée et −2 % d'entretien : quelques cellules de plus à nourrir pendant la course à l'APEX (jour 21).                                                                                                                                                                                                                                                                                                                                                                  |
| Pseudopodes + Grand prédateur | Attaque +15 % et butin +25 % : le pilleur de fin de saison.                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Fermentation + Pseudopodes    | Une zone anoxique affaiblit la garde des organismes de 30 % (`guardPercent`, `packages/data/src/events.ts`) et la production de tous ; la Fermentation y produit à plein et y pille plus.                                                                                                                                                                                                                                                                                                        |

Les combos sont à vérifier sur les 27 espèces par la mesure de RJ-04 (partie 13).

## 8. Le joueur arrivé tard, et celui qui ne choisit pas

- **Arrivé tard.** Il passe les paliers 0 à 5 à son rythme, puis les dates déjà passées ne le
  retiennent plus (`docs/specs/2026-11-24-calendrier-organites-evolutions-design.md`,
  partie 1). Chaque fourche s'ouvre dès qu'il atteint son palier, puis la suivante dès qu'il a
  choisi. Un joueur arrivé au jour 20 voit donc ses trois fourches à la suite, une à la fois.
- **Jamais bloqué.** Choisir ne coûte rien ; aucune fourche n'attend une date que le joueur a
  déjà passée ; aucun plafond daté.
- **Qui ne choisit pas.** Rien n'est choisi à sa place et rien ne se ferme. Tant qu'il n'a pas
  choisi : pas d'effet, pas de troupe de branche, pas de caractère, et le contre compte ×1 pour
  et contre lui à cette fourche. Le conseiller « que faire ? » le mène à la fourche. Tout le
  reste du jeu continue.
- **Fin de saison sans tous ses choix.** L'herbier garde un chemin inachevé (« deux branches
  sur trois ») ; ce n'est pas une des 27 espèces.
- **Un joueur qui dort** au jour d'une fourche ne perd rien : elle l'attend.

## 9. Les rivaux simulés et les robots joueurs

### Les organismes simulés (500 places par monde)

- **Leurs trois branches viennent de la graine**, comme leur nom et leur sorte : une suite
  tirée à part (sel nouveau dans `cellRng`, `rivals.ts`), pour ne déplacer **aucun** tirage
  existant (noms, sortes, tempéraments restent les mêmes, C-16). Chaque branche se voit à
  partir du jour de sa fourche, pas avant.
- **Ils s'adaptent au corps, par la graine.** À partir du jour 17, toutes les 12 heures (comme
  les 720 minutes de l'ancien jeu), un organisme sur quatre, choisi par la graine et
  l'époque, prend le corps qui bat **le corps le plus choisi par les humains de son monde** à
  l'époque précédente (compté par le serveur) ; à défaut d'humains, celui qui bat
  le corps du joueur. Les autres gardent leur corps de graine. La Gazette l'annonce (« Les
  rivaux s'adaptent : les Coques gagnent l'océan »). Conséquence voulue : le corps le plus
  pris devient un peu moins sûr, ce qui empêche une branche de dominer.
- **Ce qui fixe le corps d'un organisme pour une époque** est un compte **enregistré par le
  serveur** à la fin de l'époque précédente, pas la foule du moment : tous les joueurs du monde
  voient le même corps pendant douze heures. **Une attaque déjà partie garde le corps vu au
  départ** : un ×2 lu avant l'attaque ne devient pas ×½ à l'arrivée (lisible avant l'attaque).
  Le détail est à régler par `backend-senior` dans RJ-04.
- Leur force ne change pas : leurs gardes et leurs attaques suivent toujours le jour et la
  zone. Seules les troupes de branche du joueur sentent leur branche.
- La graine décide qui s'adapte et quand, jamais l'issue d'un combat (B-25).
- **Où on en est (RJ-08).** Le corps d'un organisme est construit : tiré dans la même suite que
  son souffle et sa perception, après eux, il se voit à partir du jour 17 (`organismPaths`,
  `packages/core/src/paths.ts`) ; aucun autre tirage ne bouge (empreintes `DRAWS_DIGEST`,
  `BREATH_DIGEST`, `SENSE_DIGEST`, `packages/core/src/paths.test.ts`). Un pillage garde ce
  qu'il a vu au départ (`raid.startedAt`, `packages/core/src/rivals.ts`). **L'adaptation n'est
  pas construite** : elle ne tient pas dans le moteur sans une donnée du serveur. Le corps le plus
  choisi par les humains d'un monde, à l'époque précédente, n'est compté nulle part : la foule que
  le serveur passe au moteur (`HumanCard`) ne porte pas encore les branches, et la règle veut un
  compte arrêté à la fin de l'époque, pas la foule du moment. Le seul cas que le moteur saurait
  calculer seul, « à défaut d'humains, celui qui bat le corps du joueur », donnerait à chaque
  joueur des organismes tournés contre lui, différents de ceux de ses voisins, et les robots
  (sans foule) mesureraient une règle que le jeu en ligne n'aurait pas. Ce qui manque : un compte
  par monde et par époque de douze heures, écrit par le serveur (avec sa purge, B-13), ou la
  vitrine `paths` des humains avec l'heure de chaque choix ; puis ce compte passé au moteur
  comme la foule. La partie pure (un organisme sur quatre, choisi par la graine et l'époque, dans
  une suite à part) se construit avec lui, pas avant.

### Les robots joueurs (`packages/bots/src/human.ts`)

- **Leur choix vient de leur graine** : les trois chiffres de la graine en base 3 donnent la
  branche de chaque fourche. Les graines 0 à 26 jouent ainsi les 27 espèces, une chacune.
- **Un robot « adaptatif »** (nouveau profil) choisit son corps au jour 17 : celui qui bat le
  corps le plus fréquent parmi ses vingt cibles à portée (`reachableRivals`). Pas encore
  construit (RJ-08) : les robots prennent leur corps par leur graine, pour couvrir les 27 espèces.
- **Ils font naître leur troupe de branche** pour la moitié de leurs naissances au rang de la
  fourche (aujourd'hui ils prennent la troupe à gènes du plus haut rang,
  `train`, `packages/bots/src/human.ts`). C'est cette moitié que le modèle de la partie 15
  suppose. À la perception, la troupe de branche (rang 3) remplace aussi une naissance de rang 2
  sur deux (`withPathTroop`, `packages/bots/src/paths.ts`). Au corps, de même, la troupe de
  branche (rang 4) remplace aussi une naissance de rang 3 sur deux. Depuis le lot 3, les rangs 3
  à 5 se recherchent au Réticulum, souvent avant la branche : la plus haute branche prise
  remplace aussi, une fois sur deux, une naissance d'un rang plus haut que le sien. Sans cela, le
  robot qui a déjà un rang plus haut ne ferait jamais naître sa troupe de branche.
- Avec la fin du tirage (RJ-03), ils n'expriment plus « la favorisée d'abord »
  (`human.ts`) mais la moins avancée.

## 10. Les liens avec le reste du jeu

- **Gènes, mutations, lignées.** Inchangés. Une branche n'est pas un gène : elle ne compte dans
  aucune famille (`GENE_FAMILIES`, `ids.ts:219`), n'ouvre aucune lignée, ne change pas l'offre de
  mutations. Les troupes de branche ne demandent aucun gène. Mêler les familles reste le jeu des
  gènes ; choisir un chemin est un autre jeu, à côté.
- **La crise.** Deux gènes de la bonne famille divisent toujours le malus par deux
  (`adaptedGenes`, `packages/data/src/events.ts`). La Fermentation l'annule, mais seulement
  pour la crise
  anoxique : contre la glaciation et la météorite, elle ne fait rien.
- **Les évolutions de la recherche.** Sans le tirage (RJ-03), les douze s'expriment toutes, sans
  bonus de saison. Aucune branche ne renforce une évolution : ce serait refaire la « favorisée »
  autrement. Les fourches remplacent ce tirage : confirmé par le propriétaire (ADR 0069,
  décision 9).
- **Les neuf lignées de l'APEX.** Inchangées : la lignée qui sort des eaux suit toujours la
  famille de gènes la plus travaillée, puis la seconde (`packages/core/src/apex.ts:19-60` ;
  `APEX_LINEAGES`, `ids.ts:182-192`), et leurs gravures sont faites (ADR 0065). Le chemin et la
  lignée se croisent : 27 espèces × 9 lignées font 243 planches possibles dans l'herbier.

## 11. Les 27 espèces et l'herbier

Le nom se bâtit d'une formule, pas d'un tableau rempli à la main : **genre** = racine du
souffle + fin du corps ; **épithète** = la perception.

| Souffle        | Racine  | Corps           | Fin     | Perception   | Épithète                   |
| -------------- | ------- | --------------- | ------- | ------------ | -------------------------- |
| Photosynthèse  | Chloro- | Coque           | -theca  | Magnétosomes | _magnetica_ / _magneticus_ |
| Chimiosynthèse | Thio-   | Colonie         | -coenia | Ocelle       | _oculata_ / _oculatus_     |
| Fermentation   | Zymo-   | Grand prédateur | -phagus | Pseudopodes  | _vorax_                    |

En mots simples : « Coque », « Colonie », « Grand prédateur », suivi de « verte » (lumière),
« soufrée » (soufre) ou « des vases » (sans air), puis « à boussole », « à l'œil » ou « vorace ».

| Souffle \ corps | Coque (perception : Boussole, Œil, Vorace)                          | Colonie                                                                | Grand prédateur                                                          |
| --------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Photosynthèse   | _Chlorotheca magnetica_, _Chlorotheca oculata_, _Chlorotheca vorax_ | _Chlorocoenia magnetica_, _Chlorocoenia oculata_, _Chlorocoenia vorax_ | _Chlorophagus magneticus_, _Chlorophagus oculatus_, _Chlorophagus vorax_ |
| Chimiosynthèse  | _Thiotheca magnetica_, _Thiotheca oculata_, _Thiotheca vorax_       | _Thiocoenia magnetica_, _Thiocoenia oculata_, _Thiocoenia vorax_       | _Thiophagus magneticus_, _Thiophagus oculatus_, _Thiophagus vorax_       |
| Fermentation    | _Zymotheca magnetica_, _Zymotheca oculata_, _Zymotheca vorax_       | _Zymocoenia magnetica_, _Zymocoenia oculata_, _Zymocoenia vorax_       | _Zymophagus magneticus_, _Zymophagus oculatus_, _Zymophagus vorax_       |

Par exemple, Fermentation, Ocelle et Coque : _Zymotheca oculata_, la « Coque des vases à
l'œil ». Les racines ne reprennent pas celles du nom d'espèce actuel (`Photo`, `Chemo`…,
`packages/core/src/species.ts:12-17`) : le nom d'espèce de la saison (gènes, zone, bannière)
reste ce qu'il est ; le nom de chemin s'y ajoute. Noms inventés : vérifier, avant de les
graver, qu'aucun n'est un genre réel.

**L'herbier** (RJ-06). La planche de fin de saison (`museumPlate`,
`packages/core/src/museum.ts:29-44`, écrite par la clôture dans la table `planches`) gagne le
chemin : les trois branches et le jour de chaque choix. L'herbier d'un joueur, c'est ses
planches de toutes les saisons, rangées en grille de 27 cases : une espèce menée au bout
(trois choix faits avant la fermeture) remplit sa case, avec la saison, le rang, la lignée
d'APEX si elle est sortie des eaux ; une case jamais remplie reste « inédite ». Le Muséum
montre aussi, saison par saison, combien de joueurs ont mené chaque espèce (un compte, sans
nom).

## 12. Pour janvier : deux solutions, à égalité

> **Non retenu (ADR 0069).** Le propriétaire a écrit « si ça va après janvier tant pis, ne te
> préoccupe plus du temps de travail, juste faisons le ». Les trois fourches sont faites ; elles
> sortent ensemble (notre lecture, ADR 0069 ; plan, RJ-09). La partie reste ici comme la question a été posée.

La page que nous lui avons montrée annonçait pour janvier la première fourche et le contre
entre branches (nos mots, rappelés dans l'ADR 0066, « Ce qui reste à trancher »). Or le contre montré porte sur le corps, au jour 16 sur la page (17 dans cette proposition). Deux façons de tenir la
promesse. Les deux livrent la fourche du jour 4 complète (effets, trois troupes, caractères,
écran) ; l'herbier (RJ-06) peut venir après janvier dans les deux cas.

|                                                     | **A — livrer aussi la fourche du corps**                                                                                          | **B — un contre à la fourche du jour 4**                                                                                                                    |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ce qui part en janvier                              | fourches 1 (jour 4) et 3 (jour 17) ; la fourche 2 vient après janvier                                                             | fourche 1 (jour 4) avec son cercle Photosynthèse → Fermentation → Chimiosynthèse                                                                            |
| Le contre                                           | celui que le propriétaire a vu : Coque, Grand prédateur, Colonie, au jour 16 sur la page (17 ici)                                 | dès le jour 4, sur les troupes de rang 2                                                                                                                    |
| Troupes et gravures                                 | 6 troupes, 6 gravures                                                                                                             | 3 troupes, 3 gravures                                                                                                                                       |
| Ce qu'il faut en plus de B                          | 3 troupes de rang 4, 3 caractères, l'adaptation des rivaux, deux écrans de fourche, la fourche 3 sans la 2 dans l'ordre des choix | —                                                                                                                                                           |
| Travail (estimation)                                | environ 3 semaines                                                                                                                | environ 2 semaines                                                                                                                                          |
| Espèces en janvier                                  | 9 (souffle × corps), un nom à deux parties ; la perception s'insère ensuite                                                       | aucune espèce : un souffle seulement ; les 27 viennent avec les fourches 2 et 3                                                                             |
| Ce que le joueur vit                                | un choix économique au jour 4, puis au jour 17 le choix qui décide des combats de fin de saison, pendant la course à l'APEX       | un choix au jour 4 qui pèse tout de suite dans les combats (rapport des forces de −45 à +98 %, partie 15), puis s'efface quand les rangs 3 à 5 font l'armée |
| Risque                                              | deux gros écrans pour janvier ; un jour 17 qui se vit avant d'avoir appris le contre ailleurs                                     | un contre fort tôt dans la saison, quand les joueurs découvrent encore le jeu ; un contre qui ne compte presque plus après le jour 17                       |
| Si l'on prend le contre à chaque fourche (partie 6) | la fourche 1 reçoit son cercle plus tard, ou dès janvier (A + B)                                                                  | la règle est déjà celle de toutes les fourches                                                                                                              |

Les durées sont des estimations de l'agent, à revoir avec `backend-senior` et
`interface-senior`.

## 13. Les mesures (C-17)

Toutes par monde et par jour, en nombres agrégés, **sans donnée personnelle** (pas de nom, pas
d'identifiant de joueur dans le relevé) :

- **Choix :** combien de joueurs prennent chaque branche, à chaque fourche ; le délai entre
  l'ouverture de la fourche et le choix (médiane, et part de joueurs encore sans choix après
  24 et 72 heures).
- **Contre :** pour chaque paire (branche de l'attaquant, branche du défenseur) et chaque
  fourche : combats, victoires de l'attaque, rapport moyen des forces, pertes moyennes. C'est
  la matrice des victoires (RJ-04, RJ-08).
- **Lecture avant l'attaque :** part des attaques précédées d'un espionnage de la même cible,
  selon la branche de perception (RJ-07). Notée par le serveur sans table nouvelle : une attaque
  d'un joueur qui a pris sa perception compte sous `sendRaid:<branche>:spied` (un rapport
  d'espionnage de la cible encore valable) ou `sendRaid:<branche>:blind` ; sans perception, sous
  `sendRaid`, comme avant.
- **Attaques par corps (RJ-09) :** une attaque d'un joueur qui a pris son corps le dit à la fin
  de sa clé, `sendRaid:<perception>:spied:<corps>` ou `…:blind:<corps>`, sans rien renommer :
  on compte ainsi les attaques des joueurs du Grand prédateur, jour par jour. Le butin de plus
  qu'ils rangent (partie 16, point 9) n'est pas encore compté à part (plan, RJ-09).
- **Troupes :** naissances de chaque troupe de branche, et sa part dans l'armée, par jour.
- **Puissance :** puissance médiane par branche et par jour (l'écart entre branches).
- **Espèces prises :** notées par le serveur sans table nouvelle. Le choix du corps, la dernière
  fourche, compte sous `choosePath:<corps>:<souffle>:<perception>` (par exemple
  `choosePath:shell:fermentation:ocellus`) : chaque corps, et chacune des 27 espèces, jour par
  jour, sans nom ni identifiant (`packages/server/src/community.ts`). Les duels gardent les
  branches des deux camps aux trois fourches (`settledDuel`, `packages/server/src/war.ts`) :
  la matrice des victoires du corps en vient.
- **Espèces :** les 27 espèces menées au bout ; d'une saison à l'autre, le nombre d'espèces
  différentes par joueur et la part de joueurs qui reviennent selon leur chemin (RJ-06).
- **Rivaux :** part des organismes de chaque corps, époque par époque (l'adaptation marche-t-elle ?).

## 14. La compatibilité (C-16, B-20)

- **Sauvegardes.** L'état gagne `paths` (une branche par fourche, `null` tant que non choisie)
  et une troupe par branche dans `troops` : la version de sauvegarde monte d'un cran à chaque
  lot. RJ-04 l'a montée à 16 pour la fourche du souffle (la 15 est celle de la teinte choisie, ADR 0075) (`SAVE_VERSION`,
  `packages/core/src/save-version.ts` ; `save-paths.ts`), RJ-07 à 17 pour la perception, RJ-08 à
  18 pour le corps. Une sauvegarde d'avant se relit avec `null` et zéro troupe de branche ; les
  exemples figés `SAVE_V16`, `SAVE_V17` et `SAVE_V18` sont dans les tests (B-20). Pour qu'une partie sans branche se
  réécrive à l'identique, `paths` n'est écrit qu'une fois une branche prise, une fourche n'y est
  écrite qu'une fois tranchée, et une troupe de branche à zéro n'est pas écrite. Une sauvegarde
  de la version 16 qui porterait la perception, ou une perception sans souffle, est refusée ; de
  même une sauvegarde de la version 17 qui porterait le corps, ou un corps sans perception.
- **Mondes déjà ouverts.** Mis en ligne en pleine saison, rien n'est retiré : chaque joueur voit
  s'ouvrir, une à une, les fourches des paliers qu'il a déjà atteints, et choisit à son rythme.
  Les branches des organismes viennent d'une suite tirée à part : aucun nom, aucune sorte, aucun
  gisement ne bouge. L'adaptation ne commence qu'au jour 17 du monde.
- **Pages restées ouvertes.** Une page d'avant reçoit une partie de la version suivante : elle propose de
  recharger, sans boucler (règle C-16, mécanisme existant de `isNewerSave`,
  `save-version.ts:12-16`). Elle n'envoie jamais `choosePath`.
- **Nouveau site, ancien serveur.** Le site ne montre la fourche que si la partie reçue est de
  la version 16 ou plus (17 ou plus pour la perception, 18 ou plus pour le corps) (`paths` n'y est écrit qu'après un choix : sa présence ne suffit pas) ;
  un refus de `choosePath` par un serveur qui ne le connaît pas propose de recharger
  plus tard, sans réessayer en boucle.
- **La foule.** La vitrine d'un humain (`HumanCard`, `packages/core/src/types/crowd.ts:8-37`)
  gagne un champ facultatif `paths`, comme `x` et `y` : un ancien appareil l'ignore ; sans lui,
  le nouvel appareil prévoit le combat sans contre et dit « à vérifier : espionnez » ; le
  serveur, qui lit les deux parties, fait foi.
- **Les planches du Muséum.** Une planche d'avant n'a pas de chemin : l'herbier l'affiche
  « chemin inconnu », sans erreur.
- **Le tirage des évolutions** se retire dans RJ-03, avec sa propre compatibilité (le refus
  `"dormant"` encore compris dans les deux sens).

## 15. Ce que disent les robots (estimation)

**Une estimation, pas une mesure du jeu** : la mécanique n'est pas codée. Méthode, détail et
commandes dans `docs/equilibrage/journal.md` (entrée du 2026-12-06). En bref :

- **Souffle.** `simulateHuman` (`packages/bots/src/human.ts`) a joué la saison entière, graine
  du monde 27, graines 1 à 8, avec la production de sucre de la Mitochondrie retouchée en
  mémoire pour imiter chaque branche (aucun fichier du dépôt changé).
- **Contre.** Un modèle de combat rejoue, jour par jour, chaque attaque entre deux robots
  « dix connexions » de graines différentes (56 paires), avec leurs vraies armées, en passant
  la moitié des cellules du rang de la fourche à la troupe de branche.

Ce qui en sort (chiffres complets dans le journal) :

| Fourche                  | Effet du contre sur le rapport des forces | Bilan des branches (victoires en attaque + attaques repoussées, sur 200)                          |
| ------------------------ | ----------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Respirer (jours 4 à 12)  | −45 % à +98 %                             | Photosynthèse 101, Chimiosynthèse 100, Fermentation 99                                            |
| Percevoir (jours 9 à 16) | −14 % à +19 %                             | Magnétosomes 91, Ocelle 109, Pseudopodes 100 (le gain des trajets et du butin n'y est pas compté) |
| Le corps (jours 17 à 27) | −33 % à +40 %                             | Coque 104, Colonie 103, Grand prédateur 94                                                        |

Le souffle, en puissance gagnée sur la même saison sans branche (robots « dix connexions »,
médiane des 8 graines) :

| Souffle        | Jours 4 à 8 | Jours 9 à 16 | Jours 17 à 21 | Jours 22 à 27 | Moyenne de la saison | Sortie des eaux   |
| -------------- | ----------- | ------------ | ------------- | ------------- | -------------------- | ----------------- |
| Photosynthèse  | +1,7 %      | +3,4 %       | +5,8 %        | +5,3 %        | +3,9 %               | jour 22 (8 sur 8) |
| Chimiosynthèse | +4,7 %      | +3,4 %       | +0,9 %        | −0,3 %        | +2,3 %               | jour 22 (8 sur 8) |
| Fermentation   | +2,6 %      | +3,2 %       | +9,4 %        | −1,2 %        | +3,7 %               | jour 22 (8 sur 8) |

Aucune branche ne domine et aucune ne mène toute la saison : la Chimiosynthèse mène au début,
la Photosynthèse à la fin, la Fermentation le jour de la crise anoxique (+18 % au jour 19,
l'armée ne meurt pas de faim). **La cible « écart entre deux souffles sous 6 points » n'est
tenue qu'en début de saison** : 3,0 points aux jours 4 à 8, 0,2 aux jours 9 à 16. Elle ne l'est
pas ensuite : 8,5 points aux jours 17 à 21 (Fermentation +9,4 contre Chimiosynthèse +0,9 ; la
crise du jour 19 y pèse, mais son effet dure les jours 20 et 21) et 6,5 points aux jours 22 à
27 (Photosynthèse +5,3 contre Fermentation −1,2). La Chimiosynthèse finit aussi un peu en
dessous sur la saison (+2,3 % contre +3,9 %). Ces trois écarts sont à régler dans RJ-04 avec
le vrai moteur, une chose à la fois.

## 16. Les règles nouvelles (à passer à `backend-senior`)

Ce que les données ne savent pas dire aujourd'hui, et que le moteur devra apprendre (RJ-04) :

1. l'ordre `choosePath` (fourche, branche), refusé avant le palier de la fourche, après un
   premier choix à cette fourche, et avant le choix de la fourche précédente ;
2. une troupe ouverte par une branche (et non par des gènes) ; refusée si la branche est fermée ;
3. un bonus qui suit la zone (`percent` + `perZonePercent` × zone) ;
4. l'immunité de la Fermentation à l'anoxie (événement de zone et crise anoxique) ;
5. l'espionnage de l'Ocelle (deux niveaux de plus, en attaque et pour déjouer) et son alerte
   de 30 minutes ;
6. le contre de branche dans `resolveDuel`, les pillages, les attaques reçues et les renforts,
   avec la règle « jamais deux multiplicateurs » ;
7. les branches des organismes simulés (suite tirée à part) et leur adaptation par époque ;
8. le chemin dans la vitrine, la planche et le compte des espèces du Muséum.

Proposées par RJ-09 (ADR 0079) :

9. **construit le 2026-12-08, fermé en ligne** (branche `rj-09-grand-predateur`) : le butin
   d'une attaque **gagnée** (pillage d'un organisme ; plus un duel depuis l'ADR 0129) plus grand
   d'un pourcentage de branche pour le Grand prédateur, +25 % (`wonLootPercent`, une estimation
   à régler par la mesure). La fonction de branche `pathWonLoot` (`packages/core/src/paths.ts`)
   n'est lue qu'au retour du groupe (`raidBack`, `packages/core/src/loot.ts`), qui range aussi
   le butin d'un duel, sans bonus depuis l'ADR 0129 : jamais en défense, en récolte, en chasse,
   ni sur une attaque perdue. Le bonus grandit ce que le groupe prend à la cible ; la charge des
   survivantes puis la place en réserve restent des limites. Dans un duel, la cible ne perd pas
   davantage : elle perd ce que prend le groupe, sous son plafond de la semaine, et depuis
   l'ADR 0129 l'attaquant range ce qu'il a pris, sans bonus. Le bonus lit la branche **au retour
   du groupe** : un pillage parti avant le choix du corps et rentré après en profite. Ce qui est
   rangé compte dans `lootTaken`, donc le classement « Pillards » compte aussi ce bonus (pris
   aux rivaux simulés seulement). Il ne vaut que si le joueur a la place de ranger ce butin :
   les robots, réserves pleines dès le jour 17, n'en tirent rien (journal) ;
10. **construit le 2026-12-11, étendu à toutes les réductions d'entretien** (ADR 0093, branche
    `regle-entretien`) : le pourcentage de la Colonie se retire de l'entretien **déjà réduit**
    par les autres, au lieu de s'y additionner ; son chiffre dit ce qu'il fait, plancher compris.
    Sans le tirage de saison (RJ-03), la pile d'entretien des robots touchait le plancher de
    −75 % vers le jour 15 : la Colonie n'y ajoutait plus rien, et Sobriété pesait le plus lourd
    des évolutions, pour la même raison (journal d'équilibrage, entrée du 10/12/2026). Le
    propriétaire a répondu « Règle, mesurée d'abord », puis « La B » : pour l'entretien
    seulement, chaque source (Noyau, Dormance, Sobriété, alliance, Colonie…) compte pour une
    réduction, et elles se multiplient (`compoundPercent`, `packages/core/src/stats.ts`) ; le
    plancher de −75 % reste, appliqué après ; l'entretien de base passe de 15 à 9, Sobriété de
    −3 à −2 % par niveau. Les durées et les coûts gardent l'addition.

Où on en est (RJ-04, RJ-07, RJ-08, RJ-09) : les points 1 à 6 sont construits pour les trois
fourches, fermés en ligne ; le point 7, pour les branches des organismes aux trois fourches ; leur
adaptation au corps attend une donnée du serveur (partie 9) ; le point 9 est construit, fermé en
ligne ; le point 10 est construit (ADR 0093) ; le point 8 reste à faire.

## 17. Ce qui reste à trancher par le propriétaire

> **Tranché le 2026-12-06 (ADR 0069)** : 1, ni A ni B, tout est fait sans date ; 2, le contre
> aux trois fourches ; 3, les jours 4, 9 et 17 ; 4 à 7, comme proposé.

1. **Pour janvier : A ou B** (partie 12).
2. **Le contre à chaque fourche** (proposé) ou **au corps seulement** (comme la page).
3. **Les jours 4, 9 et 17** au lieu de 4, 10 et 16.
4. **« Magnétosomes » (Boussole)** au lieu de « Flagelle », déjà pris par un gène.
5. **Pas de malus** par branche, contrairement à l'ancien jeu.
6. Les noms des neuf troupes et des 27 espèces.
7. Le tirage « dormante / favorisée » remplacé par les fourches (lecture de l'ADR 0066,
   décision 3), à voir sur les maquettes (RJ-02).

## 18. Limites connues

- Chiffres jamais joués : ni par de vrais joueurs ni par les robots dans le vrai moteur.
- Le modèle de combat ignore la sorte de proie, les renforts, l'accélérateur de frappe et le
  butin ; il suppose que tout le monde met la moitié de son rang dans sa troupe de branche.
- Entre robots, l'attaque gagne presque toujours (rapport des forces de 1 à 4 à armées égales,
  partie 15) : c'est le jeu d'aujourd'hui, pas un effet des branches. Le contre change les
  marges et les pertes plus souvent que l'issue.
- Les troupes de rang 3 au jour 9 avancent un peu la montée en puissance de tous. Les organismes
  simulés n'en ont pas : leur force suit une courbe (B-26), que la perception ne change pas. Ce
  que les robots y gagnent est mesuré dans le journal d'équilibrage (RJ-07).
- L'adaptation des rivaux demande que le serveur enregistre, à chaque époque, le corps le plus
  choisi par les humains du monde : rien de tel n'existe aujourd'hui (partie 9 ; plan, RJ-08).
