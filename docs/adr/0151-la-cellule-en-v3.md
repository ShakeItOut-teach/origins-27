# ADR 0151 — La Cellule en v3

Date : 2026-12-19 · État : acceptée, sauf trois choix refusés par le propriétaire (la lame claire,
le stade tiré de la zone, le lavis de la gravure ; § 1 et 2). Demandes et réponses du propriétaire
du 19/12/2026, rapportées par la session de coordination ; lot Cellule de la refonte totale,
branche `refonte-v3-cellule`.
Modifie l'ADR 0150 (le double filet de l'organite soulevé, l'encre du chantier). Change, dans la
charte v3 (`docs/identite/charte.md`, ADR 0138), les règles G-07, G-27 et G-51 pour la lame, la
§ 6 (la lame), la § 7 (la cellule et la lame) et le tableau des durées de la § 8.

Remplacé en partie par l'ADR 0170 (23/12/2026) : plus aucun compagnon ne tourne autour de la
cellule.
Modifié par l'ADR 0179 (24/12/2026) : la lame n'a plus de filet, l'eau est toute la page ; le prochain
pas et la file sont dans une rangée sous la lame ; le nom de l'organite visé (§ 2) a disparu de la lame.
Modifié par l'ADR 0284 (01/01/2027) : touchée, la cellule frissonne et ne récolte plus (§ 1 et § 4).
Complété par l'ADR 0292 (02/01/2027) : un organite construit bouge aussi dans son dessin (§ 2).

## Contexte

Ce qui n'est pas entre guillemets n'est pas de lui.

Le 19/12/2026, le propriétaire a écrit, mot pour mot :

> « je n'aime pas le tableau sur téléphone et comment c'est géré. Ton interface est pas bonne, et
> icones ne sont pas possibles à bouger avec un appuie long. »

> « les icones doivent être détourés, comme s'ils étaient dans l'eau de la plaque du microscope. Et
> on peut enlever le 10 micro m à cet endroit il peut aller ailleurs, plus bar par exemple à coté de
> fig 1. »

> « REPRENDS l'INTEGRALITE DE CE QUE L ON S EST DIT ET FAIS UNE REFONTE TOTALE COMME DEMANDE. […]
> là ya un mélange entre l'ancien et le nouveau c'est très laid. Les couleurs aussi. »

> « faut que tout ce que l'on fait soit épuré »

À la question « Au centre de la lame, quelle cellule garder ? », il a répondu « La gravure (v3) ».
Il a aussi gardé, parmi les propositions du prototype v3 (`refonte-ux\v3\`, hors du dépôt), « La
cellule respire » et « Le chantier vivant ». Les questions et leurs options ont été écrites par la
session de coordination, pas par lui.

Devant les captures de la première version de ce lot (une gravure de la cellule selon la zone,
lavée de sa teinte, sur une lame de verre claire quadrillée), il a écrit, le 19/12/2026, mot pour
mot :

> « Bon, je préfère l'ancienne cellule que celle proposée. J'aime aussi le fond type aquatique
> sombre, le quadrillage n'est qu'une surcouche du fond pas fofolle »

## Décision

### 1. La cellule : celle que dessine le jeu (sa réponse)

**Refusé par le propriétaire** : la gravure de la cellule au centre de la lame, son stade tiré de
la zone (bactérie, eucaryote, colonie, pluricellulaire) et le lavis de sa teinte posé sur la
gravure. Il préfère « l'ancienne cellule ». Les quatre gravures (`public/cellules/`), leur
composant et la table du stade sont retirés du jeu : plus rien ne les utilisait.

Au centre de la lame, sur les 4 × 4 cases du milieu, reste donc la cellule dessinée en direct
(PixiJS, `cell/draw.ts`), à la teinte du joueur, la même qu'en ligne. Elle perd le cercle gradué de
l'objectif, que la charte v3 ne veut plus (§ 2, G-46). Le composant `ui/CellLive.tsx` la pose sur
la lame ; il garde `data-testid="cell"` et le toucher qui récolte.

**La cellule respire (sa réponse)** : le dessin respire de lui-même, ses cils ondulent, son
cytoplasme tourne. **Touchée, elle frissonne** : elle penche de 2° d'un côté puis de l'autre, une
fois, en 0,7 s (`--dur-shiver`), en plus des ronds dans l'eau du dessin. « Réduire les
animations » coupe le frisson (bloc universel de `theme/app.css`) et fige le dessin (G-53). Cachée,
la cellule s'arrête (F-16, `game/liveView.ts`).

**Le Noyau** reste au cœur de la cellule : un bouton de 48 px, transparent, qui porte « Niv. N » sur
une étiquette (G-06), le minuteur de son chantier (G-07), « en file » si un autre attend. Un
toucher mène à sa page ; un appui long, le clic droit ou la touche Menu ouvrent le menu de la lame
(ADR 0150).

### 2. La lame : une eau sombre, sans grille (sa réponse)

**Refusé par le propriétaire** : la lame claire, éclairée par la lumière de sa zone, son verre,
son biseau et la grille d'une cellule de comptage (« le quadrillage n'est qu'une surcouche du fond
pas fofolle »).

La lame est **une eau sombre** (`--slide-water`) : la nuit de la charte teintée de mer, un peu plus
claire au milieu, où vit la cellule. C'est le choix le plus épuré : ni verre, ni biseau, ni grille,
ni trace de grille ; **un seul filet** la borde (G-46). Les cases (6 × 6) existent encore pour
placer les organites, mais ne se dessinent pas. Le même fond dans chaque zone.

- Le fond choisi : une coloration posée sur l'eau, en transparence (`--slide-gram`,
  `--slide-methylene`, `--slide-eosin`) ; sans coloration, rien.
- Dessus, le nom latin de l'espèce en italique, dans la police du texte, et la zone en capitales
  serrées, sans étiquette ni cadre.
- Ce qui s'y lit (niveau, minuteur, « en file », le nom de l'organite visé) est une étiquette : une
  pilule sur `--panel`, au filet (§ 6 de la charte).
- La lame est là dès le premier toucher, avant les organites, pour qu'on ne voie qu'une seule
  façon de montrer la cellule ; les organites la rejoignent à leur palier (F-03).

### 3. Les organites, dans l'eau (sa demande)

Détourés, ils flottent : 2 points et un degré, chacun à son rythme (`--dur-float`, 6,5 s). Leur
pastille ne flotte pas avec eux : un chiffre qu'on lit ne bouge pas (G-51). Sur la lame cachée,
ils s'arrêtent (F-16).

- Le niveau : une étiquette en bas à droite, une pilule sur `--panel`, au filet, en Plex Mono (G-06).
- **Le chantier vivant (sa réponse)** : l'encre monte dans l'esquisse pâle, de bas en haut, sans
  trait au bord ; le minuteur dessous (G-07), d'une seule unité arrondie au-dessus (« 45 s »,
  « 12 min », « 5 h », « 3 j » : `formatTimer`), pour tenir dans la case de l'organite sans toucher
  son voisin (F-10) ; le temps exact est dans sa fiche.
- Un autre chantier attend : « en file », une clé de texte.
- **Le prochain pas** : l'organite qu'il vise porte l'anneau du dégradé signature, qui pâlit et
  revient (`--dur-aim`), et son nom. L'anneau reste dans la case de l'organite. Sur la rangée du
  bas, le nom passe au-dessus. Sur la lame cachée, l'anneau s'arrête, comme celui du Noyau sur la
  cellule en petit (F-16).
- **Choisi ou soulevé : un seul anneau à l'accent** (relecture du gardien, point 7 ; G-46). Le
  double filet couleur d'os de l'ADR 0150 disparaît. G-07 le dit pour la lame.
- Le lavis d'un organite est posé comme celui de la cellule, sans mélange de couleurs.

### 4. Le menu, les réglages, le tableau, le prochain pas, la file

Tous sur la nuit de la charte v3 :

- **Le menu du noyau** : un panneau qui flotte (`--float`), des lignes séparées du filet. Échap et
  Tab le ferment et rendent le focus au bouton qui l'a ouvert. Le noyau et la case du noyau
  dans le tableau disent qu'ils ouvrent un menu (`aria-haspopup`), s'il est ouvert
  (`aria-expanded`) et leur touche (`aria-keyshortcuts`) (relecture du gardien, point 20). La
  cellule ne l'annonce pas : la toucher récolte, et seul le noyau ouvre le menu ; un lecteur
  d'écran qui entendrait « menu » sur elle se tromperait d'action.
- **Les réglages** (couleurs, fond) : un panneau sous le champ. Les quatre fonds, deux par rangée,
  montrent chacun leur teinte sur l'eau de la lame ; chacun est un bouton discret (G-10). Le
  nuancier est uni, sans dégradé (G-59).

  _Depuis le 22/12/2026, les réglages ne s'ouvrent plus sous le champ : une fiche par-dessus le bas
  de l'écran, la lame à sa taille (ADR 0152, décision 16)._

- **Le tableau** : quatre icônes par rangée, qui tiennent sur un téléphone sans défiler ; chacune
  dans son rond levé, le niveau sur sa pastille, le nom dessous. La marque « + » (possible
  maintenant) est sombre sur l'or (G-56, point 4 du gardien) ; « + » et « +N » viennent de clés de
  texte (F-07, point 18). On garde le « + » (point 6) ; la règle G-07 le dit désormais : « Prêt :
  le point or sur un onglet ; sur une case du tableau de la lame, le « + » sombre sur l'or ».

  _Depuis le 22/12/2026, la file ne montre que son chiffre, sans « + » ; seul le « + » de
  « possible maintenant » vient encore d'une clé de texte (ADR 0152, après la décision 12)._

- **Le prochain pas** : un bouton discret (G-10 : `button button-quiet`), transparent, dont le
  filet est le dégradé signature, parce que c'est l'action précieuse (charte § 3) ; le pictogramme
  dans son rond, « Prochain pas » en capitales, ce qu'il propose, un chevron.
- **La file des chantiers** : sobre, sans filet double ; son intitulé, puis une ligne par chantier.
  Elle se charge maintenant à la demande, avec la lame (F-15).

### 5. La légende

« Fig. 1. — Votre cellule, vue au microscope. · 10 µm » : une seule clé, `slide.caption`, avec la
place de l'échelle (`{s}`), qui garde son trait. L'astuce de l'appui long, au-dessus, est plus
petite et droite, pour rester discrète.

## Le poids

Premier chargement, mesuré par `pnpm build` puis `pnpm poids` : 351,6 Ko de code (plafond 375 Ko)
et 18,8 Ko de styles (plafond 20 Ko). La cellule dessinée se charge à la demande, comme avant ce
lot ; les quatre gravures de la cellule (163 Ko servis à part) quittent le dépôt. Les règles des
anciens emplacements d'organites (`.slot.is-ready`, `.slot-queue`, `.slot .plus`, l'animation
`beckon`) sont retirées de `theme/app.css`. Aucun plafond n'est relevé.

## Ce qu'on risque

- Les organites gravés, pâles, se détachent moins sur l'eau sombre que sur une lame claire : leur
  esquisse (pas encore bâtis) est cerclée d'un pointillé clair pour rester visible.
- Le compagnon tourne toujours autour de la cellule dessinée, dans les 4 × 4 cases du milieu.

## Conséquences

- Fichiers : `src/ui/CellLive.tsx` et `.css`, `src/cell/draw.ts` (sans cercle gradué),
  `src/game/slideLook.ts` (`stainOf`), `src/game/nucleusMenu.ts` (`menuTrigger`,
  `NucleusMenuShown`), `src/game/closeAway.ts`, `src/game/scrollHold.ts`, `src/game/text.ts`
  (`formatTimer`), `src/ui/CellSlots.tsx` et `.css`, `src/ui/Slide.*`, `src/ui/SlideLayer.*`,
  `src/ui/SlideOrganelle.tsx`, `src/ui/SlideTools.*`, `src/ui/SlideTable.*`,
  `src/ui/NucleusMenu.*`, `src/ui/NextStep.*`, `src/ui/BuildQueue.*`, `src/ui/SlideParts.tsx`,
  `src/ui/CellStage.tsx`, `src/ui/PigmentPicker.css`, `src/ui/TutorialLayer.css`, `src/App.tsx`,
  `src/theme/tokens.css`, `src/theme/app.css`, `src/theme/plate.css` ; les textes
  (`packages/data/src/i18n/fr/slide.ts`, `en/slide.ts`) ; la charte. Retirés : les gravures de
  la cellule (`public/cellules/`), `src/game/cellGravure.ts`, `src/ui/CellGravure.*`.
- Les tests : `ui/CellLive.test.ts`, `ui/CellSlots.test.ts`, `game/slideLook.test.ts`,
  `game/nucleusMenu.test.ts`, `game/closeAway.test.ts`, `game/scrollHold.test.ts`,
  `game/text.test.ts`, `ui/Slide.test.ts`, `ui/SlideTable.test.ts`, `ui/BuildQueue.test.ts`.
