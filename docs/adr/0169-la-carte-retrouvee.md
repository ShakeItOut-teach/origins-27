# ADR 0169 — La carte retrouvée : la goutte, puis l'océan vu d'en haut

Date : 2026-12-23 · État : accepté. Remplace, dans l'ADR 0143, les points 1, 2, 7 (la carte du seuil), 8 (le menu), 10, 11, 16
et 17, et, en partie, les points 6 (où s'écrit le temps, `ui/MapTrips.tsx`), 13 (le menu, « Aller à »,
la place du « ? », les cartes du seuil) et 15 (les gestes du menu). Reprend le fonctionnement des ADR 0063, 0090, 0091 et 0130. Change la charte v3 :
G-05, G-19, G-27, G-29 et la partie « La carte ». Précisé par l'ADR 0181 : au point 5, le groupe nage
sur une route qui contourne les lieux.

## Ce que le propriétaire a dit

Le 23/12/2026, mot pour mot :

> « La carte du monde est non praticable. Garde l'ancienne façon de fonctionner, là je ne m'y
> retrouve pas »

Le même jour, devant les images d'une première version qui gardait la goutte et l'océan avec un bouton
pour passer de l'une à l'autre :

> « On est d'accord que la goutte disparaît une fois l'océan s'ouvre ? »

Il l'avait déjà dit (ADR 0143) : « la goutte devient l'océan quand celui ci s'ouvre au joueur ».

Et sur les boutons posés au bord de la carte, à la question : garder visibles le changement de vue,
« remonter » et le « ? », et ranger « Aller à » et le tableau dans le « ? », avec leurs noms écrits ?

> « Ok 3 boutons »

Le changement de vue est parti avec la goutte : il en reste deux en haut à droite.

Puis, devant six images de la version suivante, à la question : « Est-ce que cette carte vous
convient, pour que je corrige ces deux défauts et que je la fasse relire ? » (un repère de la grille
qui cache en partie un voisin au bord gauche ; de loin, sa cellule qui cache le début du nom d'une
zone) :

> « Oui la carte me convient, corrige les deux défauts »

Ce qui n'est pas entre guillemets n'est pas de lui.

## La cause

La coupe déroulait l'océan rond en bandes posées l'une sur l'autre. Une case n'y était plus à sa
place : deux voisins de l'océan pouvaient se retrouver loin, et une cible était poussée à côté de
sa case pour ne pas en toucher une autre. Elle ne montrait de près que sept êtres sur des centaines.
Le tableau et le déménagement se cachaient derrière un appui long.

## Décision

1. **Une seule vue à la fois.** Avant l'océan, la goutte : la cellule au centre, les lieux et les
   proies autour, du côté et à la distance que donne le moteur. L'océan ouvert, l'océan seul, vu d'en
   haut : chaque rival, gisement et prédateur à **sa vraie case**. La goutte ne revient plus : ni
   bouton, ni vue retenue. Avant le palier de l'océan, rien de lui n'existe à l'écran (F-03). La carte
   « La goutte devient l'océan » s'ouvre par-dessus la goutte ; la fermer montre l'océan.
2. **Les gestes d'avant.** Un doigt glisse dans tous les sens, deux doigts ou la molette grossissent
   autour du point tenu, + et − font pareil, « ma cellule » ramène à la vue de départ. Toucher un
   être ouvre sa fiche. Toucher sa cellule mène à la lame.
3. **On se repère.** Une grille discrète, les coordonnées au bord haut et au bord gauche, les
   cercles des zones avec leur nom et leur profondeur, ou le jour où elles s'ouvrent. Une ligne en
   bas dit la zone, la profondeur et la case de sa cellule. Un nom de zone ou d'eaux riches ne
   s'écrit jamais sur un être ni sur une case marquée (`game/oceanNames.ts`).
4. **Personne n'est déplacé ni retiré.** De près, un être a sa gravure dans l'anneau de son camp et
   son nom. Deux anneaux ne se chevauchent pas : le plus proche de la cellule garde le sien,
   l'autre reste un point, à sa case, et se touche aussi. Une exception : la cible d'une sortie garde
   toujours son anneau, à sa vraie case ; trop près de la cellule ou d'une autre cible visée, leurs
   anneaux peuvent se recouvrir. Sur un téléphone, même au plus près, une case d'écart ne suffit pas à
   les séparer. Une autre exception, sur un petit écran, est acceptée plus bas. Grossir en dresse la plupart ; sur un
   téléphone, deux êtres à une case l'un de l'autre restent serrés, et le point se touche. Il est peint
   devant les anneaux et s'ouvre si le doigt est plus près de lui que du centre de l'anneau ; au clavier
   et à la voix, c'est un bouton qui dit son nom et son camp (`ui/OceanTouch.tsx`). Le contrôle de F-11 dans
   `eslint.config.js` refuse désormais aussi un `<canvas>` qu'on clique. La cible d'une sortie
   passe avant toutes les autres. Trop loin pour un doigt (une case sous 8 points d'écran), tout
   est point, et la ligne du bas le dit. La forme du point dit le camp (G-57).
5. **Une sortie se voit toujours.** Un pointillé part de la cellule, le groupe avance dessus, le
   temps restant est écrit sous le nom de la cible. Vu de loin, ou si la cible est hors de l'écran
   ou n'a pas la place d'un nom, il est sur le trajet, à l'écran, hors des boutons (`game/tripTime.ts`).
   Sur un écran serré, il peut alors passer devant un nom, mais pas devant la cellule du joueur s'il y a la place : il se lit, et glisser la vue découvre le nom. Le groupe part à 64 points
   du centre de la cellule, s'arrête à 36 de la cible, et passe sous l'une et l'autre. Une cible absente
   de la vue y entre le temps de la sortie : un rival attaqué avant l'ouverture de l'océan, dans la
   goutte puis près de la cellule ; le Léviathan, à sa case (`game/mapTrips.ts`).
6. **Aucun geste caché.** Le menu par appui long disparaît, sur la cellule comme sur l'eau. Pour
   déménager, on touche une case libre ou on l'écrit dans « Aller à », puis « Se déplacer ici ».
   La remontée a son bouton dans l'océan ; la carte du seuil disparaît.
   À droite, « remonter » et le « ? » en haut, + et − en bas ; à gauche, les sorties, « ma cellule »
   et la récolte automatique. « Voir en tableau » et « Aller à… » sont en tête du « ? » ouvert, leur
   nom écrit à côté de l'icône, qui n'est donc plus nommée une seconde fois dans la liste. Revenir du
   tableau rend le focus au « ? ».
7. **L'habit reste celui de la charte v3** : eaux sombres par zone (`--cut-water-*`), icônes au
   trait, gravures, étiquettes. Rien de l'Atlas. La grille est le seul trait de décor, parce
   qu'elle sert à se repérer.
8. **Le reste de l'ADR 0143 ne change pas** : les fiches, la prévision, les trois couleurs, les
   icônes et leur « ? », les calques, les événements de zone hors de la carte.

## Les lieux et les proies, une fois l'océan ouvert

Le moteur garde les six lieux et les trois proies après l'ouverture, et entre le palier 6 et le
palier 7 les proies sont la seule chasse. Ils vivent donc autour de la cellule, dans l'océan. Mais
le moteur ne leur donne qu'un côté et une distance (proche, moyenne, lointaine), pas une case.

- **Un être qui a une vraie case la garde.** Lieux et proies prennent la place libre la plus proche
  de leur côté et de leur distance (`game/nearSpots.ts`, qui place aussi la goutte), sans toucher un anneau, un nom, un point,
  une coordonnée ni un bouton (sauf l'écart accepté plus bas) ; faute de place, une coordonnée s'efface avant leur propre nom,
  mais après le nom, puis l'anneau, d'un autre être. Deux d'entre eux échangent leur place si cela remet le côté et l'ordre.
- **Serrés, c'est l'autre qui cède.** Quand la place manque, un rival perd son nom, puis son anneau,
  et reste un point à sa case, qui se touche. Si rien ne suffit (souvent à 320 px, très rarement
  à 375), le lieu ou la proie perd son nom, jamais sa place. Le point n'est jamais dessous.
- **Un écart accepté : deux dessins peuvent se toucher.** Sur un petit écran, avec deux ou trois sorties
  en cours, il arrive que plus aucune place ne soit libre. L'être est alors posé là où il devrait
  être, sans vérifier que l'eau est libre (`game/nearSpots.ts`), dans la goutte comme dans l'océan, et son
  dessin peut en toucher ou en couvrir un autre, ou un bouton. Mesuré dans la goutte sur 500 places de
  joueur, avec trois sorties : 14 sur une carte de 320 × 411 points, 7 à 375 × 396, aucune dès 375 × 450. Avec deux
  sorties : 2, 1 et aucune. La question du 24/12/2026 : « Un être qui n'a pas la place de s'afficher.
  A : il devient un petit point que l'on peut toucher. B : on laisse comme aujourd'hui. » Sa réponse :
  « 6 b ».
- **La vue de départ est réglée pour eux** (`game/nearCamera.ts`) : une case y fait environ 26
  points d'écran, soit 14 cases de large sur un petit téléphone au lieu de 20. Elle se décale d'au
  plus 72 points dans chaque sens et change un peu de grossissement ; un nom qui passerait encore sous un bouton ou sous la ligne du bas
  s'écrit de l'autre côté de son anneau, ou se tait (la fiche et la voix le disent).
- **Un peu dézoomés, un nom qui toucherait un voisin se tait** ; aucun anneau ne mord sur celui d'un
  lieu ou d'une proie jusqu'au repli, à 86 % du départ, sauf l'écart accepté ci-dessus.
- **Plus loin, ils se fondent dans la cellule.** Un point dirait une case qu'ils n'ont pas. « Ma
  cellule » les ramène. Une sortie en cours vers l'un d'eux reste dessinée.
- **Visés, leur étiquette dit le temps à la place du nom**, qui reste dit à voix haute : elle garde
  ainsi sa taille et ne touche rien de plus. L'icône de l'aller, du combat ou du retour est en pastille sur
  l'anneau ; au combat, sans temps à dire, le nom revient. La goutte fait de même pour une sortie ou
  un repos, l'icône à côté du temps.

Ce qui reste imparfait, mesuré sur 42 places de joueur à trois moments de la saison : sur un écran de
412 px, un lieu est en moyenne à 20 ou 45 degrés de son côté ; sur 375 px, à 35 ou 60. Une paire sur
dix n'est pas dans l'ordre des distances. La fiche et le tableau disent le vrai temps de trajet.

Les tutos, la récolte automatique et les objectifs mènent toujours à une cible visible : une cible
hors de l'écran ne reçoit plus l'anneau du tuto (`data-away`), qui passe alors à « ma cellule » pour
un lieu ou une proie, au tableau pour un gisement ou un prédateur. La récolte automatique a son
bouton dans l'océan aussi. Les textes qui disaient « dans la goutte » disent « sur la carte ».

## Rien ne se cache : le repère cède

Les repères de la grille et les noms de zones vus de loin étaient posés sans regarder ce qu'il y
avait dessous. Mesuré sur 48 vues de départ à 375 px : 72 repères sur un être ou son nom, 13 sur
un bouton ; vus de loin, 183 noms de zones passaient sur la cellule. Il n'y en a plus aucun, aux
quatre largeurs essayées. L'ordre, du plus fort au plus faible (`game/oceanLabels.ts`) :

1. un être, son nom, votre cellule, une case marquée, un bouton ; les lieux et les proies, eux, font
   place à la case d'un déménagement en route et à son heure ;
2. le nom d'une zone ou d'eaux riches. De loin, il glisse le long de son cercle jusqu'à la première
   place libre, entière à l'écran ; s'il n'y en a pas, il se tait ;
3. le repère de la grille et la ligne du bas, qui s'effacent. La ligne revient dès que l'eau est
   libre dessous, et reste lue par un lecteur d'écran.

Deux noms de zones ne se recouvrent pas non plus, et le nom d'un être ne se pose plus sur un être
resté en point : il change de côté ou se tait. Une exception, vue de loin : les êtres y sont des
centaines de points, un repère ou un nom de zone peut passer dessus, sinon plus rien ne serait écrit.

## Dessiner sans fatiguer le téléphone (F-16)

L'eau, la grille et les cercles sont peints sur une toile ; les coordonnées et, de près, les points
sur une seconde, devant les êtres. Les êtres qu'on touche sont des boutons posés sur une couche que la caméra
déplace d'un bloc ; à l'arrêt, rien n'est repeint. Rien n'est peint quand rien ne bouge. La liste des êtres n'est refaite qu'à la
minute, ou quand changent la case, la zone, le palier, la bannière du joueur, ce qu'il a pris dans un
gisement ou la foule (`game/mapBeings.ts`, `game/useSteady.ts`). La place des lieux et des proies est
refaite avec elle, et aussi quand une sortie part ou finit, quand un déménagement change, ou quand
l'écran change de taille, de boutons ou de langue. Les calques filtrent la liste sans replacer les
lieux ni les proies. Seuls les êtres de l'écran et de ses abords ont un bouton et une
cible calculée. Du fond vers le joueur : l'eau, le trajet et son groupe, les cibles, la cellule, les
marques et le temps d'une sortie, les points et les repères, les outils, la légende ouverte
(`--layer-cut-*`). PixiJS ne revient pas : la carte reste chargée à la demande.

## Ce qui est écarté

- **Remettre l'ancien code tel quel** : il dessinait en PixiJS et portait l'Atlas crème et doré, que
  le propriétaire refuse de mélanger au style d'aujourd'hui.
- **Garder la coupe à côté** : trois vues pour un seul océan, et celle où il ne se retrouve pas.
- **Un bouton entre la goutte et l'océan** : c'était la première version ; sa
  question du 23/12/2026 la retire.
- **Donner une case aux lieux et aux proies** : ce serait une règle de jeu, elle appartient au moteur.
- **Regrouper les êtres serrés en une pastille chiffrée**, comme la coupe dézoomée : on ne sait plus
  où est chacun.

## Ce qui disparaît

`ui/OceanCut.tsx`, `ui/CutBand.tsx`, `ui/CutControls.tsx`, `ui/CutCrowd.tsx`, `ui/CutDepth.tsx`,
`ui/CutLame.tsx`, `ui/CutMarks.tsx`, `ui/CutMenu.tsx`, `ui/CutMine.tsx`, `ui/CutRuler.tsx`,
`ui/CutSeuil.tsx`, `ui/CutTrips.tsx`, `ui/CutYou.tsx`, `game/cutCrowd.ts`, `game/cutLayout.ts`,
`game/cutMemory.ts`, `game/cutMenu.ts`, `game/cutScene.ts`, `game/cutSeeThrough.ts`,
`game/cutZoom.ts`, `game/useCut.ts`, `game/useCutCamera.ts`, `game/useCutView.ts`,
`game/useWaterHold.ts`, leurs styles, leurs textes et leurs tests. La clé `o27.coupe.v1` n'est plus
lue. « Déménager vers les eaux riches » part avec le menu : on touche une case de ces eaux, peintes et
nommées. La carte compte désormais `mapTable` et `mapPickCell` ; `cutMenu`, `cutMenuTable`,
`cutMenuCut`, `cutMenuMove` et `cutPickCell` restent dans la liste et gardent leur nom, pour les
sites encore ouverts et les totaux déjà comptés (C-16). La clé
`o27.carte.v1` ne retient que la zone et l'ouverture de l'océan, pour leurs moments.

## Aucune règle de jeu ne change

Ni le moteur, ni le serveur, ni la table de déblocage, ni un chiffre d'équilibrage.

## Comment c'est vérifié

- `game/worldView.test.ts` : le point tenu reste sous le doigt, on ne sort pas de l'océan.
- `game/mapLabels.test.ts`, `game/dropScene.test.ts` : aucun chevauchement, ni dans l'océan (sauf une
  cible visée, toujours dressée) ni dans la goutte, dès 320 px, dans les cas essayés : l'écart accepté
  avec deux ou trois sorties n'en fait pas partie.
- `game/nearGround.test.ts` : à quatre tailles d'écran, les neuf lieux et proies sont là, ne se
  touchent pas, ne passent sous aucun bouton, et aucun autre être ne quitte sa case.
- `game/mapBeings.test.ts` : personne ne disparaît, dressé ou point.
- `game/oceanNames.test.ts` : les noms des eaux laissent la place aux êtres et entre eux.
- `game/oceanLabels.test.ts` : à quatre largeurs et cinq places de joueur, ce qui est peint sur la
  toile ; aucun repère sur un être, un nom ou un bouton, aucun nom de zone sous la cellule de loin,
  la ligne du bas qui s'efface.
- `game/mapTrips.test.ts` : le Léviathan et l'attaque d'avant l'océan.
- `ui/MapView.test.ts`, `ui/MapHeld.test.ts`, `ui/MapLayers.test.ts` : une seule vue à la fois,
  chaque être à sa case, les fiches devant les onglets.
- `ui/PreySheet.test.ts`, `ui/SendDock.test.ts` (ADR 0174), `ui/CutMomentCard.test.ts` : la prévision
  et la remontée, reprises des essais de la coupe.
- `scripts/essais/carte.cjs` : les captures aux trois tailles, et l'échec si deux anneaux ou deux
  noms se chevauchent, si un bouton est trop petit, si un trajet manque, si un nom
  passe sous un bouton au départ, si un lieu ou une proie ne se touche pas, si un être resté en point
  n'ouvre pas sa propre fiche, si la carte est repeinte à l'arrêt, ou si le combat, le retour, le
  repos, un déménagement en route ou un « Aller à » refusé manque à l'écran.
