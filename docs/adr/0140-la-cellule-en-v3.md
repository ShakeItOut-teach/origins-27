# ADR 0140 — La Cellule en v3

Date : 2026-12-19 · État : proposée (demandes et réponses du propriétaire du 19/12/2026,
rapportées par la session de coordination ; lot Cellule de la refonte totale, branche
`refonte-v3-cellule`). Les choix marqués « choix de Claude » attendent sa validation.
Modifie l'ADR 0134 (§ 7 : la cellule n'est plus dessinée en direct sur la lame) et l'ADR 0137 (le
double filet de l'organite soulevé, l'encre du chantier). Change, dans la charte v3
(`docs/identite/charte.md`, ADR 0138), la règle G-27 et la règle G-07 pour la lame, la phrase de la
§ 7 sur la cellule dessinée en direct, et le tableau des durées de la § 8.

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

## Décision

### 1. La cellule : la gravure de son stade (sa réponse)

Au centre de la lame, la cellule dessinée en direct (PixiJS) laisse la place à la gravure faite
par le propriétaire pour le prototype v3. Quatre gravures, fond retiré, réduites à 400 points de
large en WebP (26 à 50 Ko), dans `packages/client/public/cellules/`, chargées à part du premier
écran (règle F-15). Le composant est `ui/CellGravure.tsx` ; il garde `data-testid="cell"`, le
toucher qui récolte, et le nom dit à voix haute.

**Le stade suit la zone — choix de Claude, pris du prototype.** Le jeu ne connaît pas de « stade ».
Le prototype v3 (`refonte-ux\v3\app.js`, `FORME`) en tirait un de la zone ; on garde le sien :

| Zone                    | Gravure         |
| ----------------------- | --------------- |
| Abysses, zone de minuit | bactérie        |
| Zone crépusculaire      | eucaryote       |
| Zone éclairée           | colonie         |
| Terre ferme             | pluricellulaire |

Ce n'est pas une règle de jeu : rien n'en dépend (`src/game/cellGravure.ts`).

**La cellule respire (sa réponse)** : elle se resserre d'un souffle, 97,5 %, puis revient, en
5,5 s (`--dur-breathe`). Jamais plus grande qu'elle-même (G-52). **Touchée, elle frissonne** :
elle penche de 2° d'un côté puis de l'autre, une fois, en 0,7 s (`--dur-shiver`). « Réduire les
animations » coupe les deux (bloc universel de `theme/app.css`, G-53). En petit, sur un autre
onglet, elle ne respire qu'à l'ordinateur, où on la voit (F-16).

**Le lavis de sa teinte — choix de Claude, à valider.** Le pigment du joueur (les six de l'ADR 0075) est posé sur la gravure, à 40 %, découpé à sa forme : la cellule garde son trait et prend sa
couleur. Ce n'est pas un mélange de couleurs (`mix-blend-mode`), pour qu'aucune animation ne porte
sur une forme mélangée (G-54).

**Le Noyau** reste au cœur de la gravure : un bouton de 48 px, transparent, qui porte « Niv. N » sur
une pastille sombre (G-06), le minuteur de son chantier (G-07), « en file » si un autre attend.
Un toucher mène à sa page ; un appui long, le clic droit ou la touche Menu ouvrent le menu de la
lame, comme sur la cellule elle-même (ADR 0137).

**Ce que perd la lame** : la cellule dessinée en direct montrait l'animal compagnon qui tourne
autour, les traits des mutations et les décors des chantiers et des recherches. La gravure ne les
montre pas. La cellule dessinée en direct (`cell/CellCanvas.tsx`, `cell/draw.ts`,
`cell/scene.ts`) reste, chargée à la demande, sur l'écran de la saison finie
(`ui/ClosedSeason.tsx`), et `cell/scene.ts` sert encore à `ui/SeasonGate.tsx`.

### 2. La matière de la lame — choix de Claude, pris du prototype

**Une lame claire.** Le prototype v3 pose la lame sur une lumière moyenne, teintée par zone. On
la garde : la lame est le seul objet clair du jeu, le reste est la nuit. La règle G-27 disait « la
planche noire pour ce qui vit » ; elle dit désormais, pour la cellule, « la lame de verre éclairée
par la lumière de sa zone ». Ce qui s'y lit (niveau, minuteur, « en file », le nom de l'organite
visé) est posé sur une pastille sombre (`--slide-pill`), pour le contraste (G-56).

- La lumière : un jeton par zone (`--slide-field-0` à `--slide-field-4`), plus sombre au bord.
- Le fond choisi : une coloration posée par-dessus, en transparence (`--slide-gram`,
  `--slide-methylene`, `--slide-eosin`) ; sans coloration, rien.
- Le verre : son biseau, plus clair en haut à gauche (G-28), et son reflet, fixes (G-30).
- La grille d'une cellule de comptage : trois traits serrés à chaque case de la grille (6 × 6), un
  trait fin au quart. C'est un dessin de la lame, pas un filet d'interface : G-46 ne s'y applique
  pas.
- L'étiquette dépolie : le nom latin de l'espèce et la zone. **Dans la police du texte, en
  italique** — choix de Claude : l'écriture à la main du prototype n'est pas une des trois polices
  permises (G-39), et une police de plus coûterait du poids.
- La lame est là dès le premier toucher, avant les organites, pour qu'on ne voie qu'une seule
  façon de montrer la cellule ; les organites la rejoignent à leur palier (F-03).

### 3. Les organites, dans l'eau (sa demande)

Détourés, ils flottent : 2 points et un degré, chacun à son rythme (`--dur-float`, 6,5 s). Leur
pastille ne flotte pas avec eux : un chiffre qu'on lit ne bouge pas (G-51). Sur la lame cachée,
ils s'arrêtent (F-16).

- Le niveau : une pastille sombre en bas à droite, en Plex Mono (G-06).
- **Le chantier vivant (sa réponse)** : l'encre monte dans l'esquisse pâle, de bas en haut, sans
  trait au bord ; le minuteur dessous (G-07).
- Un autre chantier attend : « en file », une clé de texte.
- **Le prochain pas** : l'organite qu'il vise porte l'anneau du dégradé signature, qui pâlit et
  revient (`--dur-aim`), et son nom. Sur la rangée du bas, le nom passe au-dessus.
- **Choisi ou soulevé : un seul anneau à l'accent** (relecture du gardien, point 7 ; G-46). Le
  double filet couleur d'os de l'ADR 0137 disparaît. G-07 le dit pour la lame claire.
- Le lavis d'un organite est posé comme celui de la cellule, sans mélange de couleurs.

### 4. Le menu, les réglages, le tableau, le prochain pas, la file

Tous sur la nuit de la charte v3 :

- **Le menu du noyau** : un panneau qui flotte (`--float`), des lignes séparées du filet. Échap et
  Tab le ferment et rendent le focus au bouton qui l'a ouvert. Le noyau, la cellule et la case du
  noyau dans le tableau disent qu'ils ouvrent un menu (`aria-haspopup`), s'il est ouvert
  (`aria-expanded`) et leur touche (`aria-keyshortcuts`) (relecture du gardien, point 20).
- **Les réglages** (couleurs, fond) : un panneau sous le champ. Les quatre fonds, deux par rangée,
  montrent chacun leur teinte sur la lumière de la zone. Le nuancier est uni, sans dégradé (G-59).
- **Le tableau** : quatre icônes par rangée, qui tiennent sur un téléphone sans défiler ; chacune
  dans son rond levé, le niveau sur sa pastille, le nom dessous. La marque « + » (possible
  maintenant) est sombre sur l'or (G-56, point 4 du gardien) ; « + » et « +N » viennent de clés de
  texte (F-07, point 18). On garde le « + » (point 6) ; la règle G-07, qui parle d'un point or,
  sera alignée par le lot de la charte.
- **Le prochain pas** : une carte de la nuit bordée d'un fin trait du dégradé signature, le
  pictogramme dans son rond, « Prochain pas » en capitales, ce qu'il propose, un chevron.
- **La file des chantiers** : sobre, sans filet double ; son intitulé, puis une ligne par chantier.
  Elle se charge maintenant à la demande, avec la lame (F-15).

### 5. La légende

« Fig. 1. — Votre cellule, vue au microscope. · 10 µm » : une seule clé, `slide.caption`, avec la
place de l'échelle (`{s}`), qui garde son trait. L'astuce de l'appui long, au-dessus, est plus
petite et droite, pour rester discrète.

## Le poids

Premier chargement, mesuré par `pnpm build` puis `pnpm poids` (octets compressés ; `pnpm poids` dit
351,7 Ko de code et 19,4 Ko de styles) :

|        | avant          | après          | plafond |
| ------ | -------------- | -------------- | ------- |
| Code   | 359 579 octets | 360 113 octets | 375 Ko  |
| Styles | 19 346 octets  | 19 904 octets  | 20 Ko   |

Les styles montent de 558 octets (la gravure, le noyau, le verre de la lame, ses jetons), le code
de 534. La file des chantiers, chargée à la demande, libère sa feuille ; les règles des anciens
emplacements d'organites (`.slot.is-ready`, `.slot-queue`, `.slot .plus`, l'animation `beckon`)
sont retirées de `theme/app.css`. Les gravures de la cellule ne sont pas dans le paquet : le
navigateur les demande à part. Aucun plafond n'est relevé.

## Ce qu'on risque

- La lame claire tranche sur la nuit : c'est voulu (le monde est gravé, l'interface est la nuit),
  mais c'est au propriétaire de le dire en jouant.
- Un joueur dont la cellule n'est pas une bactérie aux Abysses ne la verra pas changer avant de
  changer de zone : le stade n'est qu'un dessin, pas un progrès.
- Le compagnon et les mutations ne se voient plus sur la lame.

## Conséquences

- Fichiers : `packages/client/public/cellules/` (quatre gravures), `src/game/cellGravure.ts`,
  `src/game/slideLook.ts` (`fieldOf`, `stainOf`), `src/game/nucleusMenu.ts` (`menuTrigger`,
  `NucleusMenuShown`), `src/game/closeAway.ts`, `src/game/scrollHold.ts`, `src/ui/CellGravure.tsx`
  et `.css`, `src/ui/CellSlots.tsx` et `.css`, `src/ui/Slide.*`, `src/ui/SlideLayer.*`,
  `src/ui/SlideOrganelle.tsx`, `src/ui/SlideTools.*`, `src/ui/SlideTable.*`,
  `src/ui/NucleusMenu.*`, `src/ui/NextStep.*`, `src/ui/BuildQueue.*`, `src/ui/SlideParts.tsx`,
  `src/ui/CellStage.tsx`, `src/ui/PigmentPicker.css`, `src/ui/TutorialLayer.css`, `src/App.tsx`,
  `src/theme/tokens.css`, `src/theme/app.css`, `src/theme/plate.css` ; les textes
  (`packages/data/src/i18n/fr/slide.ts`, `en/slide.ts`) ; la charte.
- Les tests : `game/cellGravure.test.ts`, `game/slideLook.test.ts`, `game/nucleusMenu.test.ts`,
  `game/closeAway.test.ts`, `game/scrollHold.test.ts`, `ui/CellGravure.test.ts`,
  `ui/Slide.test.ts`, `ui/SlideTable.test.ts`, `ui/BuildQueue.test.ts`.
- À valider par le propriétaire : le lavis de sa teinte sur la cellule ; le stade tiré de la zone ;
  la lame claire.
