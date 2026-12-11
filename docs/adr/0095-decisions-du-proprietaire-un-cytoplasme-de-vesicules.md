# ADR 0095 — Les décisions du propriétaire : un cytoplasme de vésicules

Date : 2026-12-11 · État : acceptée (choix du propriétaire du 11/12/2026)

## Contexte

L'ADR 0074 avait laissé de côté la forme du noyau et le motif du cytoplasme. Le 11/12/2026, le
propriétaire a demandé : « travaillons la dessus ». Une planche lui a été montrée, sur le
médaillon de l'ADR 0074, dans le vrai jeu : six formes de noyau (F1 à F6) et six motifs du
cytoplasme, M1 pointillé (celui d'alors), M2 écailles, M3 stries, M4 hachures, M5 vésicules,
M6 ondes (artefact « Forme du noyau et motif de la cellule », captures dans
`capture\coeur-forme-motif\`, hors du dépôt).

Il a demandé : « la plus proche du réel serait laquelle ? ». Il lui a été répondu que le noyau
rond ou ovale et le cytoplasme en grains (M1) ou en vésicules (M5) sont les plus fidèles au
microscope, le cytoplasme d'une amibe paraissant souvent mousseux, plein de petites bulles.
Il a répondu, mot pour mot :

> « m5 alors »

Ce qui n'est pas entre guillemets n'est pas de lui.

## Décision

1. **Le cytoplasme de toutes les cellules est fait de vésicules** : de petites bulles vides,
   tracées d'un trait d'os, à la place des grains pleins. Elles sont tirées comme les grains
   d'avant, au même endroit, serrées vers le bord, et suivent le même lent courant
   (`cell/draw.ts`). Leur rayon est celui du grain qu'elles remplacent, multiplié par
   `CORE.vesicle` (`cell/core.ts`).
2. **Elles restent hors du médaillon, même quand le noyau se balance.** Le noyau s'écarte du
   centre de la cellule jusqu'à `CORE.drift` (3 % de son rayon) sur chaque axe, alors que les
   vésicules tournent autour du centre fixe. Pour que la plus grosse, au bord de la clairière, ne
   morde jamais le double filet, la clairière de l'ADR 0074 passe de 0,36 à 0,40 du rayon de la
   cellule : environ 7 vésicules sur 240, en moyenne, ne se
   dessinent plus près du centre.
   Ce qui est garanti, et que le test garde (`cell/core.test.ts`) : entre la plus grosse vésicule
   et le filet extérieur, au pire du balancement, il reste les deux demi-traits et au moins un
   demi-pixel de papier, pour toute cellule d'au moins 80 px de rayon (un téléphone de 360 px
   de large en donne environ 86). Avant ce changement, les grains pleins mordaient déjà le filet
   d'un point au plus ; ce n'est plus le cas.
3. **Rien d'autre ne change** : le noyau reste rond, dans son médaillon ; les organites, la
   teinte et les taches de pigment ne bougent pas. La planche gravée de la page de titre (`public/planches`),
   une illustration à part, ne change pas non plus.

## Ce qui reste ouvert

- La spécification du palier 7 (`docs/specs/2026-11-24-palier-7-puissance-et-predateurs-design.md`)
  parle encore d'un « cytoplasme granuleux » : elle décrit le dessin d'alors, cet ADR la remplace
  sur ce point.

- La forme du noyau (F2 à F6) n'est pas choisie : le noyau reste rond.
- Le propriétaire n'a pas demandé que le motif se choisisse par joueur : le même vaut pour
  tous. Un choix par joueur demanderait un ordre et une sauvegarde nouveaux, et sa décision.

## Mesure

Rien à compter (règle C-17) : aucun geste ni écran nouveau, seulement le dessin de la cellule.
