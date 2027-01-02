# ADR 0179 — La Cellule : l'eau d'un bord à l'autre, qui ne rétrécit plus

Date : 2026-12-24 · État : acceptée pour l'eau sur toute la page et ce que montraient les images
(propriétaire) ; les choix marqués « Claude » plus bas restent à confirmer par lui.
Modifie l'ADR 0098 (point 8 : la file en détail sous la cellule), l'ADR 0134 (la file et le prochain pas
montrent la gravure de l'organite, plus son pictogramme), l'ADR 0149 (décisions 2 à 5 : la lame carrée,
la file qui la serre), l'ADR 0151 (le filet de la lame ; le prochain pas et la file en liste ; § 2, le
nom de l'organite visé), l'ADR 0152 (décision 15, la pastille réunie ;
décision 17, sans objet) et l'ADR 0182 (§ 7, les pastilles). Change la § 6, la § 7 et les règles
G-01, G-04, G-05 et G-07 de la charte (`docs/identite/charte.md`).
Remplacé en partie par l'ADR 0278 (01/01/2027) : un organite a partout la même image, sa gravure, plus de pictogramme.

Changée en partie par l'ADR 0244 (28/12/2026) : la fiche de la file montre aussi, en tête, le chantier en
cours et les boutons des accélérateurs ; le bouton de la file paraît dès qu'un chantier avance, même
quand rien n'attend.

Changée en partie par l'ADR 0290 (02/01/2027) : le minuteur devient le bouton « Finir » quand les
accélérateurs suffisent ; les organites partent rangés par section.

## Contexte

Ce qui n'est pas entre guillemets n'est pas de lui.

Le 24/12/2026, le propriétaire a écrit, mot pour mot :

> « J'aimerais bien que la plaque tienne sur toute la largeur de mon écran. »

La lame était un carré, dans une page qui ne défile pas (ADR 0149). La file des chantiers et le
prochain pas prenaient leur place dessous, et la lame perdait la leur. Mesuré, avec quatre chantiers en
file : le carré passait de 380 à 360 px à 412 × 900, de 343 à 204 px à 375 × 667, de 268 à 114 px à
320 × 568.

Deux compositions lui ont été montrées en images. La question, mot pour mot : « Plaque sur toute la
largeur. A : avec un cadre. B : toute la page devient l'eau (mon conseil) ». Sa réponse, mot pour
mot : « Vraies moyennes, toute la page devient l'eau, oui au reste ».

Le 25/12/2026, il a confirmé, mot pour mot : « Je valide l'eau partout sur la plaque ». Cette phrase
porte sur l'eau. La question de la file rangée en bas, avec un toucher de plus pour son détail, lui est
posée à part : il n'y a pas encore répondu.

## Décision

### 1. L'eau est toute la page (propriétaire)

L'eau sombre (`--slide-water`) va d'un bord à l'autre de l'écran, de l'en-tête à la barre des onglets,
sans cadre. À l'ordinateur, elle va du rail des onglets au bandeau des nouvelles, et passe dessous.
Elle reste derrière le tableau. Le fond choisi par le joueur s'y pose de la même façon.

### 2. Elle ne rétrécit plus (propriétaire)

La plaque prend toute la place entre la ligne du nom et le dessous, en largeur comme en hauteur : elle
n'est plus carrée. Le dessous a une hauteur gardée, file ou pas. Un chantier qui entre en file, ou qui
en sort, ne change donc plus rien à la plaque. Seules la taille de l'écran et la hauteur de l'en-tête
comptent.

Une place reste une part de la plaque (ADR 0182) : les dispositions rangées avant restent valables, et
s'étirent avec l'eau.

### 3. Les tailles (choix de Claude, à confirmer)

- L'organite garde un sixième du petit côté, avec un **plafond de 96 px** (deux fois `--touch`). La
  cellule en fait quatre : 384 px au plus. La plaque s'arrête à 768 px de côté, au milieu de l'eau. À
  l'ordinateur, l'eau occupe la page sans que la cellule devienne démesurée.
- Le minuteur passe de 12 à 13 px, dans une pastille de 23 px de haut.

### 4. Le dessous (choix de Claude, d'après les images acceptées, à confirmer)

- Une ligne de 32 px : la légende « Fig. 1 » et son « ? ».
- Une rangée de 48 px (44 px sous 360 px de large) : **la file des chantiers à gauche**, une gravure de 40 px et son niveau visé par
  chantier, dans l'ordre ; **le prochain pas à droite**, une pilule à l'anneau signature.
- Toute la file est un seul bouton. Il ouvre une fiche : par chantier, le rang, l'organite, le niveau, le
  coût, la durée, l'heure de fin, et le bouton qui retire le dernier. Avant, cette liste était dans la
  page : son détail demande un toucher de plus (**à confirmer**, la question lui est posée).
- **Sur un écran de moins de 660 px de haut**, la légende « Fig. 1 » se tait, et le « ? » va au bout de la
  rangée. Là, ou sous 371 px de large, le prochain pas est un rond : son niveau est au coin, son double
  chevron se tait, et sa ligne du « ? » avec lui (G-60). Sur ces écrans et sous 412 px de large, l'icône
  de la file fait de même quand quatre chantiers ou plus prennent la place.

### 5. Sur l'eau, il ne reste que le minuteur (choix de Claude, à confirmer)

La file et le nom de l'organite visé se lisent dans la rangée. Ils quittent donc l'eau : plus de pastille de file,
plus de pastille réunie, plus de nom visé. Un seul chantier avance à la fois : une seule pastille flotte,
celle de son minuteur. L'organite visé garde son anneau, et le lecteur d'écran dit toujours le temps qui
reste et les chantiers en file.

**Ceci remplace la décision 15 de l'ADR 0152**, à laquelle le propriétaire avait répondu « Oui » : le
minuteur et la file en une seule pastille. Les images qu'il a acceptées montraient la file dans la
rangée ; Claude y lit que la pastille réunie n'a plus lieu d'être. La question ne lui a pas été posée
sous cette forme.

Le minuteur cherche sa place autour de son organite (`game/slideMarks.ts`). Il évite les autres
organites, le niveau de chacun, leurs points et leurs nombres d'attente, et le médaillon du Noyau. En
chantier, il prend la place du niveau de son organite : ce niveau-là ne compte pas.

### 6. Ce qu'on mesure (C-17)

Deux gestes nouveaux : `queueSheet`, la fiche de la file ouverte ; `legendQueue`, son « ? » ouvert.

## Avant, après

Palier 9, un chantier, deux en file. « Gênées » : poses au hasard, sur 14, après lesquelles une pastille
touche quelque chose.

| Écran      | Organite avant | Organite après | Gênées avant | Gênées après |
| ---------- | -------------- | -------------- | ------------ | ------------ |
| 320 × 568  | 30 px          | 51 px          | 11           | 0            |
| 375 × 667  | 46 px          | 60 px          | 4            | 0            |
| 375 × 812  | 54 px          | 60 px          | 0            | 0            |
| 412 × 900  | 60 px          | 66 px          | 0            | 0            |
| 1280 × 800 | 79 px          | 95 px          | 0            | 0            |

À 320 × 568, quand les réserves ont cinq chiffres, l'en-tête prend une ligne de plus : l'organite fait
alors 47 px.

## Ce qu'on vérifie

- `game/slideMarks.test.ts` : le minuteur de tout chantier, à la disposition d'origine, sur l'eau de six
  écrans et d'organites de 40 à 82 px, ne couvre rien, ni le niveau d'un voisin ; treize organites posés
  au hasard.
- `game/slideLayout.test.ts` : le plafond ; une disposition gardée se remontre à l'identique sur quatre
  eaux de formes différentes.
- `ui/SlideSheet.test.ts` : la feuille et le calcul ont la même mesure et le même plafond.
- `ui/CellStage.test.ts` : l'eau bord à bord, la plaque qui n'est plus carrée, la place du dessous gardée.
- `ui/BuildQueue.test.ts`, `ui/QueueSheet.test.ts`, `game/cellFacts.test.ts` : la rangée, la fiche, et
  chaque « ? » qui nomme les icônes de son écran.
- `scripts/essais/cellule-fixe.cjs`, dans un vrai navigateur, à la main : huit écrans, la page qui ne
  défile pas, la plaque au même endroit et à la même taille avec quatre chantiers en file que sans, le
  « ? » qui s'ouvre au toucher, quatre chantiers et le prochain pas qui ne se touchent pas de 375 à
  400 px de large, et, à partir de 660 px de haut, l'organite du bas qui se voit, fiche des couleurs
  ouverte. En dessous, l'essai écrit ce qui reste caché, sans échouer (« À confirmer », point 6).
- `scripts/essais/deplacer-organite.cjs` : le glisser au doigt sur cinq écrans, puis le Noyau en chantier
  avec sa file. L'essai échoue s'il ne lit aucun minuteur.

## Conséquences

- **LP-01** (`docs/plans/2026-12-22-lame-petits-telephones.md`) est fait : l'organite ne descend plus
  sous 40 px, même à 320 × 568.
- Des organites serrés exprès peuvent encore ne laisser aucune eau au minuteur. Sur 200 dispositions au
  hasard de treize organites : au plus 4 % à 320 × 568, 1 % ailleurs.
- Le détail de la file demande un toucher de plus qu'avant.

## À confirmer par le propriétaire

1. La file des chantiers dans la rangée du bas, et le toucher de plus pour son détail (§ 4, § 5). Le
   13/12/2026, il avait demandé, mot pour mot : « Voir le détail de ce qu'il y a dans ma file des
   bâtiments. » (ADR 0098).
2. La légende « Fig. 1 » cachée sous 660 px de haut (§ 4).
3. Le prochain pas en rond sous 660 px de haut ou sous 371 px de large (§ 4).
4. Les plafonds de l'ordinateur : 96 px par organite, 768 px pour la plaque (§ 3).
5. Le minuteur à 13 px (§ 3).
6. Sous 660 px de haut, il ne reste que 60 à 64 px sous la plaque, moins qu'une croix et une rangée de
   pastilles : la fiche des couleurs, une fois un organite choisi, cache le bas des organites de la
   rangée du bas. Mesuré : 45 px sur 47 à 320 × 568, 41 px sur 57 à 360 × 640. À partir de 660 px de
   haut, tablette et ordinateur compris, elle n'en cache rien. Le régler demande un autre dessin.
