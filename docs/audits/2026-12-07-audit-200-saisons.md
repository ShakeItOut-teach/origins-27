# Audit du 7 décembre 2026 : 200 saisons jouées par les robots

Demande du propriétaire, mot pour mot : « On peut faire tourner le jeu pour identifier les bugs
d'affichages, les fautes, les équilibrages, les forces et faiblaisses par rapport à la
concurrence (travian ou ROC ou ants), je dirais 200 fois la boucle pour vraiment bien identifier
tous les problèmes. Chercher ce qui est mal lisible, par exemple le coeur de la cellule qui se
cache dans le graphisme qui pourrait etre intégré. Rendre cela aussi plus armonieux et
personalisable notre cellule à l'intérieur. »

Base mesurée : `main` b233b26 (tutos et leur récompense, ADR 0070, compris).

## En bref

- **Rien ne casse.** 200 saisons de 27 jours, 120 premières sessions, 100 écrans : aucun
  plantage, aucune ressource négative, aucun « NaN », aucun texte coupé, aucune clé de texte
  brute à l'écran. Les 1 441 textes existent en français et en anglais.
- **Le problème n° 1 est l'enjeu.** Contre les organismes simulés, on ne perd jamais : aucun
  pillage perdu et aucune attaque subie en 200 saisons. Un joueur qui vient deux fois par jour
  sans jamais attaquer finit 4ᵉ sur 500.
- **Le cœur de la cellule se perd** pour deux raisons. La teinte de la cellule est tirée une
  fois pour toutes pour chaque joueur, sans qu’il la choisisse. Le noyau est rempli de la
  couleur du fond noir. Selon la teinte tirée, il se fond dans le cytoplasme, et l'étiquette « Niv. » est posée dessus. Des maquettes
  sont proposées à part : rien de visuel n'est changé sans l'accord du propriétaire.
- **Trois fautes corrigées** (apostrophes droites, une en français, deux en anglais). Un test
  les empêche désormais de revenir.

## Comment on a mesuré

| Boucle                   | Combien                                       | Outil                                                                            |
| ------------------------ | --------------------------------------------- | -------------------------------------------------------------------------------- |
| Saison entière, 27 jours | 200 (5 rythmes de joueur × 40 graines)        | `simulateHuman` (`packages/bots/src/human.ts`)                                   |
| Premières heures         | 120 (3 profils × 40 graines)                  | `simulate` (`packages/bots/src/simulate.ts`)                                     |
| Écrans                   | 100 (25 pages × téléphone/ordinateur × FR/EN) | navigateur sans fenêtre, partie du jour 20 (`scripts/video/partie-jour-20.json`) |
| Textes                   | 1 441 clés × 2 langues                        | relecture automatique et à l'œil des mots rares                                  |

Les cinq rythmes de joueur :

| Rythme     | Connexions par jour | Durée  | Attaques par jour | Particularité                  |
| ---------- | ------------------- | ------ | ----------------- | ------------------------------ |
| `dix`      | 10                  | 5 min  | 2                 | le joueur assidu               |
| `agressif` | 10                  | 5 min  | 6                 | pille beaucoup                 |
| `absent`   | 10                  | 5 min  | 2                 | ne vient plus après le jour 24 |
| `trois`    | 3                   | 5 min  | 1                 | le joueur occasionnel          |
| `deux`     | 2                   | 10 min | 0                 | le joueur paisible             |

Chaque graine change le joueur, son monde et sa place (`worldSeed = 1000 + 7 × graine`,
`slot = 13 × graine mod 500`). Les outils et les relevés bruts sont hors du dépôt, dans
l'atelier : `capture\audit\` (captures, `outil\parcours.cjs`, `outil\checks.js`,
`ecrans\controles.json`) et `research_notes\audit-200-saisons\` (relevés `*.jsonl`,
`synthese.json`, `analyse.cjs`).

Limite : les robots jouent seuls contre des organismes simulés. Ils ne disent rien de ce que de
vrais joueurs se feraient entre eux.

Mention du 28/12/2026 : le robot `simulateHuman` réglait sa nuit à 15 h de son heure au lieu de 23 h, et dormait sans elle. Les
saisons entières de cette page portent ce défaut : elles ne se comparent pas à celles du robot corrigé (journal d'équilibrage,
« La nuit du robot couvre son sommeil »).

## Les chiffres

Valeurs médianes sur 40 saisons par rythme.

| Rythme     | Puissance J1 | J9     | J18    | J27    | Rang final (sur 500) | Pillages gagnés / perdus | Attaques repoussées / subies | Chasses gagnées |
| ---------- | ------------ | ------ | ------ | ------ | -------------------- | ------------------------ | ---------------------------- | --------------- |
| `dix`      | 1 675        | 11 442 | 42 810 | 69 995 | 1 (1 à 6)            | 52 / 0                   | 41 / 0                       | 453             |
| `agressif` | 1 675        | 12 087 | 45 127 | 69 222 | 1 (1 à 3)            | 156 / 0                  | 41 / 0                       | 365             |
| `absent`   | 1 675        | 11 442 | 42 810 | 57 860 | 1 (1 à 5)            | 46 / 0                   | 41 / 0                       | 400             |
| `trois`    | 715          | 3 890  | 15 422 | 35 672 | 9 (2 à 52)           | 26 / 0                   | 41 / 0                       | 164             |
| `deux`     | 615          | 2 752  | 13 870 | 42 530 | 4 (1 à 20)           | 0 / 0                    | 39 / 0                       | 176             |

Les étapes, jour atteint (médiane, et combien de saisons l'atteignent) :

| Étape                            | `dix`      | `trois`    | `deux`     |
| -------------------------------- | ---------- | ---------- | ---------- |
| Première cellule de rang 2       | 5          | 5          | 5          |
| Compagnon apprivoisé             | 5          | 5          | 5          |
| Zone de minuit                   | 6          | 9          | 12         |
| Officier d'alliance              | 9          | 14         | 15         |
| Zone crépusculaire               | 12         | 12         | 13         |
| Toutes les évolutions au maximum | 18 (40/40) | jamais     | jamais     |
| Zone éclairée                    | 18         | 18         | 18         |
| Sortie des eaux                  | 22 (40/40) | 22 (40/40) | 22 (40/40) |
| Premier Léviathan vaincu         | 13 (21/40) | 13 (21/40) | 16 (19/40) |

Premières heures (robot `simulate`, médianes) :

| Profil   | Palier 2 | Palier 4 | Première mutation | Première chasse gagnée | Chasses gagnées / perdues |
| -------- | -------- | -------- | ----------------- | ---------------------- | ------------------------- |
| appliqué | 4 min    | 9 min    | 4 min             | 12 min                 | 120 / 0                   |
| débutant | 5 min    | 10 min   | 5 min             | 16 min                 | 120 / 72                  |
| absent   | 8,1 h    | 24,1 h   | 8,1 h             | 32,2 h                 | 43 / 0                    |

## Les constats, du plus grave au moins grave

### Grave

**G1. Contre l'ordinateur, on ne perd jamais.** En 200 saisons, soit 5 400 journées de jeu :
0 pillage perdu, 0 attaque subie, 0 cellule morte de faim. Chaque joueur repousse environ
41 attaques par saison sans jamais en subir une. Piller davantage ne rapporte rien : le
pilleur à 6 attaques par jour finit avec la même puissance que celui à 2 (69 222 contre
69 995), pour trois fois plus de pillages gagnés. Un combat dont l'issue est connue d'avance
n'est plus une décision.
_Piste :_ des organismes simulés qui gagnent parfois, avec un rapport qui dit pourquoi (« avec
40 cellules de plus à la maison, la défense tenait »). Ce texte existe déjà. Un butin de
pillage qui compte vraiment.

**G2. Le classement contre les organismes simulés ne mesure rien.** Le joueur paisible
(`deux`, deux connexions par jour, aucune attaque) finit 4ᵉ sur 500 en médiane. Le joueur
assidu est 1ᵉʳ du jour 11 au jour 27 dans les trois rythmes à dix connexions. C'était déjà le
constat n° 3 du 24 novembre (`docs/equilibrage/2026-11-24-saison-au-rythme-humain.md`).
Les organismes simulés ont été renforcés, mais pas assez : les joueurs grandissent par
multiplication, et eux par addition.
_Piste :_ une courbe des organismes simulés qui suit la médiane des vrais joueurs (monde
hybride, cap du 25/11).

**G3. Les chasses sont encore tirées au sort.** La règle B-25 et l'ADR 0018 l'interdisent :
« QUE DU TALENT et de la puissance ». Le robot débutant, qui ne touche pas la proie, perd
72 chasses sur 192 (37 %) par tirage (`hunt.ts`, `rng.int(100) < chance`). Le Léviathan tombe
dans 21 saisons sur 40, au jour 9 pour l'un et jamais pour l'autre, à rythme égal. La tâche
existe (R-27 du plan de mise aux règles) mais n'a pas été faite.

### Important

**I1. La date est le seul verrou de la progression.** Les 200 saisons sortent des eaux le
jour 22, toutes. La zone éclairée s'ouvre le jour 18 pour tous les rythmes, et la zone
crépusculaire le jour 12 ou 13. Le joueur assidu et le joueur paisible vivent le même
calendrier : jouer mieux ne fait arriver nulle part plus tôt. Travian et Rise of Kingdoms
datent aussi leurs grandes étapes, mais l'effort y donne une avance visible (rang dans la
course aux Merveilles, place dans le Royaume).

**I2. Le joueur assidu a fini ses évolutions au jour 18.** 90 niveaux d'évolution le jour 18,
puis plus rien à exprimer pendant 9 jours. Le joueur occasionnel n'y arrive jamais (57 à 79
niveaux). L'écart est sain. Mais il manque aux assidus un usage de fin de saison :
c'est la fenêtre « aller plus loin » voulue par le propriétaire (« ne jamais bloquer qui a les
ressources »).

**I3. La réserve est pleine en fin de saison.** La réserve des assidus plafonne à 80 327 dès
le jour 24. La partie du jour 21 affiche « Vacuole pleine » sous le sucre et sous les briques :
toute la production de ces heures-là est perdue.

**I4. L'énergie est le vrai mur des assidus.** Sur 40 saisons, le robot assidu a tenté
335 000 fois de chasser un prédateur sans énergie. C'est 8 fois plus que tous les refus faute
de ressources. Ce n'est pas un défaut : les points d'action de Rise of Kingdoms font la même
chose. Mais le joueur ne voit pas ce mur venir. Il faut le mesurer chez les vrais joueurs (voir
« Mesures proposées »).

**I5. Le cœur de la cellule se cache** (exemple du propriétaire). Trois causes :

1. la teinte de la cellule est tirée une fois pour toutes, à partir de la graine du joueur
   (`describeCreature`, `hue: rng.int(360)`, dans `packages/core/src/player.ts`). Elle ne
   change jamais, mais elle diffère d’un joueur à l’autre et personne ne la choisit : selon le
   tirage, le cytoplasme est clair ou très sombre ;
2. le noyau (`packages/client/src/cell/draw.ts`) est rempli de la couleur du fond noir (`PLATE.ground`), avec un lavis garance à
   30 %. Sur un cytoplasme sombre, il n'a presque plus de contraste. C'est le seul organite
   sans pictogramme dans la couronne ;
3. l'étiquette jaune « Niv. 2 » est accrochée sous le noyau et en mange le bord. Le grand rond
   de la Vacuole, juste à côté, attire l'œil davantage.

Captures : `capture\audit\ecrans\telephone-fr-tab-cell.jpg` (partie du jour 21, cytoplasme
violet nuit) et `capture\audit\debut\1-naissance.jpg` (une autre partie, neuve, au cytoplasme
brun garance). Les maquettes de l'intérieur de la cellule
sont l'objet d'un ADR à part, après le choix du propriétaire.

### Mineur (affichage)

| N°  | Constat                                                                                                                                                                                            | Où                              |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| M1  | La barre d'échelle « 10 µm » est posée sur l'étiquette de niveau de la Pouponnière. Son commentaire dit le contraire.                                                                              | ordinateur, onglet Cellule      |
| M2  | La flèche du guide (« Me montrer ») déborde sur les onglets voisins et barre les mots « Quêtes » et « Rivaux » (et « Défense » dans la barre des rubriques).                                       | téléphone, barre des onglets    |
| M3  | Sur l'océan, des médaillons de lieux se chevauchent : on ne voit plus lequel on touche.                                                                                                            | téléphone, onglet Carte         |
| M4  | « +50 » en vert-de-gris sur le papier foncé : contraste 4,3. La charte (§ 3) l'interdit : sur le papier foncé, texte à l'encre.                                                                    | Classement, récompense de ligue |
| M5  | « / 27 » (10,8 px) et « 10 µm » (10 px) sont sous 11 px.                                                                                                                                           | en-tête, cellule                |
| M6  | L'en-tête (objectif, ressources, prochaine ouverture) prend 325 px sur 812 au téléphone, sur chaque onglet.                                                                                        | téléphone, tous les onglets     |
| M7  | Le pictogramme de la Centrale (mitochondrie et hexagone) se lit comme un œil.                                                                                                                      | couronne de la cellule          |
| M8  | La barre des rubriques est en haut dans « Évoluer », en bas dans « Carte » (voulu dans le code : `docked`, mais déroutant).                                                                        | onglets Carte et Évoluer        |
| M9  | Une espace simple, et non insécable, précède 226 signes ; : ! ? » (dont 193 deux-points) et suit 19 « , comptés dans les 1 441 textes français. Le signe peut se retrouver seul en début de ligne. | tous les textes français        |

### Fautes

Corrigées dans cet audit :

- `label.newcomer` (FR) : « jusqu'au », « n'attaquez » écrits avec l'apostrophe droite ;
- `battle.line.guard` (EN) : « organism's » ;
- `gesture.foeAtSeen` (EN) : « side's ».

Les deux textes que voit le joueur, après correction, au téléphone (375 × 812) et à
l'ordinateur (1280 × 800), dans la partie d'essai locale :

- `label.newcomer`, onglet Rivaux, rubrique Défense, partie au jour 2 (palier 5) :
  `capture\audit\f10\telephone-fr-label-newcomer.jpg` et
  `capture\audit\f10\ordinateur-fr-label-newcomer.jpg` ;
- `battle.line.guard`, rapport d'un pillage repoussé, en anglais :
  `capture\audit\f10\telephone-en-battle-line-guard.jpg` et
  `capture\audit\f10\ordinateur-en-battle-line-guard.jpg`.

`gesture.foeAtSeen` n'apparaît que dans les statistiques du gardien, en anglais.

Un test (`packages/data/src/data.test.ts`, « l'apostrophe est typographique ») refuse
désormais toute apostrophe droite dans les textes. Il a trouvé la troisième, que la relecture
avait manquée.

Les 903 mots français qui n'apparaissent qu'une fois ont été relus un par un : aucune autre
faute. L'anglais suit l'orthographe britannique (« defences », « centre ») de façon constante.

## Origins 27 face à Travian, Rise of Kingdoms et The Ants

Ce que l'on compare : la boucle (ce que l'on fait à chaque visite), le rythme, la lisibilité et
ce qui fait revenir. Sources générales : `docs/veille/2026-11-25-bilan-jeux-comparables.md`
et ses notes dans `research_notes\Bilan des jeux comparables\`.

| Sujet                 | Travian                                                                            | Rise of Kingdoms                                                           | The Ants: Underground Kingdom                                 | Origins 27 aujourd'hui                                                                    |
| --------------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Premières minutes     | lentes : un village, des champs, des files d'attente                               | guidées pas à pas, un combat contre des barbares dès les premières actions | guidées, une reine à choisir parmi trois rôles                | **plus rapides** : palier 4 en 9 min, première chasse gagnée en 12 min                    |
| Boucle d'une visite   | bâtir, entraîner, piller ou se défendre                                            | bâtir, rechercher, envoyer des marches, aider l'alliance                   | bâtir, faire éclore, récolter, aider la guilde                | bâtir, exprimer une évolution, chasser, piller, récolter : **aussi riche**                |
| Rythme                | une manche de 250 jours, ou de 35 jours en vitesse x10                             | permanent, avec des saisons de KvK de 8 semaines et plus                   | permanent, défis du jour sur un calendrier fixe de la semaine | **27 jours** : le bon format, déjà connu du genre                                         |
| Enjeu des combats     | réel : on perd des troupes et des ressources, la nuit compte                       | réel : hôpitaux, défaites, alliances adverses                              | réel, mais plus paisible au quotidien                         | **aucun** contre l'ordinateur (G1)                                                        |
| Le hasard             | l’issue se lit dans les forces (Tribal Wars, voisin, ajoute un « facteur chance ») | l’issue se lit dans les forces et les commandants                          | l’issue se lit dans les forces                                | voulu sans hasard (ADR 0018), **mais les chasses tirent encore** (G3)                     |
| Lisibilité de l'écran | chiffres partout, peu d'images                                                     | très lisible, beaucoup de pastilles et de flèches                          | colonie en coupe très lisible : chaque salle a sa forme       | **très beau, propre** (aucun débordement sur 100 écrans), mais **le cœur se perd** (I5)   |
| Ce qui fait revenir   | la peur d'être pillé, l'alliance, la course aux Merveilles                         | l'alliance (aide sur les chantiers, cadeaux), les événements datés         | la guilde obligatoire, les défis du jour                      | quêtes du jour, coffres, alliance, calendrier : **mais ni peur ni rival humain** (G1, G2) |
| Personnaliser         | le nom, le peuple                                                                  | le commandant, l'apparence de la cité                                      | la reine, l'apparence du nid                                  | le nom latin de l'espèce, les mutations visibles ; **la couleur est tirée au sort** (I5)  |
| L'argent              | or pour accélérer                                                                  | très présent, critiqué                                                     | très présent, critiqué                                        | **aucun achat** : un argument fort à mettre en avant                                      |

**Nos forces.** Une entrée plus rapide que les trois. Une saison de 27 jours, format court que
le genre connaît (Travian x10 : 35 jours). Une identité visuelle à part : aucun des trois
ne ressemble à un atlas gravé. Pas d'achat qui fait gagner. Un écran propre, sans débordement,
en deux langues.

**Nos faiblesses.** Personne en face : les trois concurrents tiennent leurs joueurs par la peur
de perdre et par l'alliance de vraies personnes. Chez nous, on ne perd pas (G1), le rang ne dit
rien (G2) et la date décide de tout (I1). La cellule, qui est notre image, ne se laisse pas
encore approprier : la couleur est tirée au sort, le noyau ne se voit pas, rien ne se choisit.
The Ants montre qu'un nid que l'on arrange soi-même fait revenir.

## Ce qu'il faut faire, dans l'ordre

| Ordre | Quoi                                                                                                    | Qui                                          |
| ----- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| 1     | Faire R-27 : plus de tirage dans les chasses (G3, règle B-25)                                           | `backend-senior`                             |
| 2     | Des organismes simulés qui gagnent parfois, et une courbe qui suit les vrais joueurs (G1, G2)           | `equilibrage`                                |
| 3     | Le cœur de la cellule et sa personnalisation (I5), après le choix du propriétaire                       | `interface-senior`                           |
| 4     | Une avance visible pour qui joue mieux : zones ouvertes plus tôt aux assidus, ou un rang de course (I1) | `equilibrage`, à décider par le propriétaire |
| 5     | Les petits défauts d'affichage M1 à M5                                                                  | `interface-senior`                           |
| 6     | Une réserve et des évolutions de fin de saison pour les assidus (I2, I3)                                | `equilibrage`                                |

## Mesures proposées

Le propriétaire veut des statistiques sur tout. Ces mesures répondent aux questions que les
robots ne peuvent pas trancher :

1. **Minutes à énergie pleine** par joueur et par jour : le mur de l'énergie (I4) est-il vécu ?
2. **Ressources perdues réserve pleine**, par jour de saison (I3).
3. **Combats perdus contre l'ordinateur**, en part des combats, par jour (G1) : doit sortir de 0.
4. **Écart de jour d'arrivée** dans chaque zone entre le premier quart et le dernier quart des
   joueurs (I1) : aujourd'hui 0 jour pour la sortie des eaux.
5. **Touchers sur le noyau** et **ouvertures de la fiche du Noyau** avant et après la nouvelle
   cellule (I5).
6. **Choix de personnalisation** : quelle teinte, quelle forme, combien de joueurs changent leur
   cellule, et s'ils reviennent plus souvent ensuite.
