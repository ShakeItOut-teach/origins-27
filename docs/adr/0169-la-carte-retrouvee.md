# ADR 0169 — La carte retrouvée : la goutte de près, l'océan vu d'en haut

Date : 2026-12-23 · État : proposé (branche `carte-retrouvee`), attend que le propriétaire voie les
images. Remplace, dans l'ADR 0143, les points 1, 2, 7 (la carte du seuil), 8 (le menu), 10, 11, 16
et 17. Reprend le fonctionnement des ADR 0063, 0090, 0091 et 0130. Change la charte v3 :
G-05, G-19, G-27, G-29 et la partie « La carte ».

## Ce que le propriétaire a dit

Le 23/12/2026, mot pour mot :

> « La carte du monde est non praticable. Garde l'ancienne façon de fonctionner, là je ne m'y
> retrouve pas »

Ce qui n'est pas entre guillemets n'est pas de lui.

## La cause

La coupe déroulait l'océan rond en bandes posées l'une sur l'autre. Une case n'y était plus à sa
place : deux voisins de l'océan pouvaient se retrouver loin, et une cible était poussée à côté de
sa case pour ne pas en toucher une autre. Elle ne montrait de près que sept êtres sur des centaines.
Le tableau et le déménagement se cachaient derrière un appui long.

## Décision

1. **Deux vues, un bouton pour passer de l'une à l'autre.** La goutte, de près : la cellule au
   centre, les lieux et les proies autour, du côté et à la distance que donne le moteur. L'océan,
   vu d'en haut, une fois ouvert : chaque rival, gisement et prédateur à **sa vraie case**. Avant le
   palier de l'océan, ni l'océan ni son bouton n'existent (F-03). La dernière vue est retenue sur
   l'appareil (`o27.carte.v1`, F-19).
2. **Les gestes d'avant.** Un doigt glisse dans tous les sens, deux doigts ou la molette grossissent
   autour du point tenu, + et − font pareil, un bouton ramène à sa cellule, en se rapprochant s'il
   le faut pour qu'elle soit au milieu. Toucher un être ouvre
   sa fiche. Toucher sa cellule dans l'océan ramène à la goutte ; dans la goutte, à la lame.
3. **On se repère.** Une grille discrète, les coordonnées au bord haut et au bord gauche, les
   cercles des zones avec leur nom et leur profondeur, ou le jour où elles s'ouvrent. Une ligne en
   bas dit la zone, la profondeur et la case de sa cellule. Un nom de zone ou d'eaux riches ne
   s'écrit jamais sur un être ni sur une case marquée (`game/oceanNames.ts`).
4. **Personne n'est déplacé ni retiré.** De près, un être a sa gravure dans l'anneau de son camp et
   son nom. Deux anneaux ne se chevauchent jamais : le plus proche de la cellule garde le sien,
   l'autre reste un point, à sa case, et se touche aussi. Grossir le dresse. La cible d'une sortie
   passe avant toutes les autres. Trop loin pour un doigt (une case sous 8 points d'écran), tout
   est point, et la ligne du bas le dit. La forme du point dit le camp (G-57).
5. **Une sortie se voit toujours.** Un pointillé part de la cellule, le groupe avance dessus, le
   temps restant est écrit sous le nom de la cible (sur le trajet, vu de loin). Une cible absente
   de la vue y entre le temps de la sortie : un rival attaqué avant l'ouverture de l'océan dans la
   goutte, le Léviathan à sa case dans l'océan, un lieu ou une proie de la goutte près de la
   cellule dans l'océan (`game/mapTrips.ts`).
6. **Aucun geste caché.** Le menu par appui long disparaît, sur la cellule comme sur l'eau. Le
   tableau a son bouton. Pour déménager, on touche une case libre ou on l'écrit dans « Aller à »,
   puis « Se déplacer ici ». La remontée a son bouton dans l'océan ; la carte du seuil disparaît.
7. **L'habit reste celui de la charte v3** : eaux sombres par zone (`--cut-water-*`), icônes au
   trait, gravures, étiquettes. Rien de l'Atlas. La grille est le seul trait de décor, parce
   qu'elle sert à se repérer.
8. **Le reste de l'ADR 0143 ne change pas** : les fiches, la prévision, les trois couleurs, les
   icônes et leur « ? », les calques, les événements de zone hors de la carte.

## Dessiner sans fatiguer le téléphone (F-16)

L'eau, la grille, les cercles et les points sont peints sur une toile ; les coordonnées sur une
seconde, devant les êtres. Les êtres qu'on touche sont des boutons posés sur une couche que la caméra
déplace d'un bloc. Rien n'est peint quand rien ne bouge. La liste des êtres n'est refaite qu'à la
minute, ou quand la case, la zone ou les calques changent (`game/useSteady.ts`). Seuls les êtres de
l'écran et de ses abords ont un bouton et une cible calculée. PixiJS ne revient pas : la carte
reste chargée à la demande.

## Ce qui est écarté

- **Remettre l'ancien code tel quel** : il dessinait en PixiJS et portait l'Atlas crème et doré, que
  le propriétaire refuse de mélanger au style d'aujourd'hui.
- **Garder la coupe à côté** : trois vues pour un seul océan, et celle où il ne se retrouve pas.
- **Regrouper les êtres serrés en une pastille chiffrée**, comme la coupe dézoomée : on ne sait plus
  où est chacun.

## Ce qui disparaît

`ui/OceanCut.tsx`, `ui/CutBand.tsx`, `ui/CutControls.tsx`, `ui/CutCrowd.tsx`, `ui/CutDepth.tsx`,
`ui/CutLame.tsx`, `ui/CutMarks.tsx`, `ui/CutMenu.tsx`, `ui/CutMine.tsx`, `ui/CutRuler.tsx`,
`ui/CutSeuil.tsx`, `ui/CutTrips.tsx`, `ui/CutYou.tsx`, `game/cutCrowd.ts`, `game/cutLayout.ts`,
`game/cutMemory.ts`, `game/cutMenu.ts`, `game/cutScene.ts`, `game/cutSeeThrough.ts`,
`game/cutZoom.ts`, `game/useCut.ts`, `game/useCutCamera.ts`, `game/useCutView.ts`,
`game/useWaterHold.ts`, leurs styles, leurs textes et leurs tests. La clé `o27.coupe.v1` n'est plus
lue. Les gestes mesurés `cutMenu…` et `cutPickCell` deviennent `mapOcean`, `mapDrop`, `mapTable` et
`mapPickCell`.

## Aucune règle de jeu ne change

Ni le moteur, ni le serveur, ni la table de déblocage, ni un chiffre d'équilibrage.

## Comment c'est vérifié

- `game/worldView.test.ts` : le point tenu reste sous le doigt, on ne sort pas de l'océan.
- `game/mapLabels.test.ts`, `game/dropLayout.test.ts` : aucun chevauchement.
- `game/mapBeings.test.ts` : personne ne disparaît, dressé ou point.
- `game/oceanNames.test.ts` : les noms des eaux laissent la place aux êtres.
- `game/mapTrips.test.ts` : le Léviathan et l'attaque d'avant l'océan.
- `ui/MapView.test.ts`, `ui/MapHeld.test.ts`, `ui/MapLayers.test.ts` : les deux vues, chaque être à
  sa case, les fiches devant les onglets.
- `ui/TargetForecast.test.ts`, `ui/CutMomentCard.test.ts` : la prévision et la remontée, reprises
  des essais de la coupe.
- `scripts/essais/carte.cjs` : les captures aux trois tailles, et l'échec si deux anneaux ou deux
  noms se chevauchent, si un bouton est trop petit ou si un trajet manque.
