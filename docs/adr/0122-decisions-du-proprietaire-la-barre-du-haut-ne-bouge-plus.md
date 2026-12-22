# ADR 0122 — Les décisions du propriétaire : la barre du haut ne bouge plus

Date : 2026-12-16 · État : acceptée (demande du propriétaire du 15/12/2026).
Remplace le point 1 de l'ADR 0097 : la place de la barre de défilement n'est plus gardée sur la
cellule et la goutte ; la barre de défilement de la page est cachée partout.

## Contexte

Le propriétaire a écrit, mot pour mot :

> « Il y a énormément de petits décalages de la barre d'outils du haut quand on change d'onglets
> qui se décalle de 1 mm par rapport à avant. Ca doit rester fixé partout. »

Claude a mesuré la position de chaque élément de la barre du haut sur les sept onglets, au
téléphone (375 px) et à l'ordinateur (1280 px). Au téléphone, rien ne bougeait. À l'ordinateur,
toute la barre se décalait de 7,5 px dès qu'on quittait la cellule ou la carte : la place de la
barre de défilement n'y était gardée que sur la cellule et la goutte (ADR 0097), et sur les autres
pages la largeur de l'écran changeait selon que la page dépassait ou non.

## Décision

1. **La barre de défilement de la page est cachée** (`html { scrollbar-width: none }`). La largeur
   de la page ne change plus d'un onglet à l'autre : la barre du haut ne bouge plus.
2. **Plus aucune place n'est gardée à la barre** (`scrollbar-gutter`) : l'océan, le voile des
   fiches et les autres calques plein écran vont d'un bord à l'autre, comme avant.
3. Un test (`theme/scrollbar.test.ts`, rangé le 22/12/2026 dans `theme/nativeControls.test.ts`)
   vérifie les deux : la page cache sa barre, et aucune règle de style ne garde de place à la barre.

## Lecture de Claude

- Claude a d'abord essayé de garder la place de la barre sur toutes les pages. La barre du haut ne
  bougeait plus, mais sur un ordinateur l'océan s'arrêtait 15 px avant le bord droit et laissait
  une bande de papier ; ses boutons de droite étaient rognés. Rien de ce qui est posé sur l'écran
  ne peut se peindre sur la place gardée. Le gardien l'a refusé : la charte dit « Sur la carte,
  l'océan prend tout l'écran ».
- Cacher la barre règle les deux. Mesure à l'ordinateur, dans un navigateur sans écran : la barre
  du haut est au même pixel sur les sept onglets, l'océan fait 1280 px sur 1280, et la page défile
  toujours (195 px sur l'onglet Évoluer). Photos et mesures dans `capture\barre-du-haut-v2`.
- La page défile toujours à la molette, au pavé tactile, aux flèches du clavier et au doigt. Au
  téléphone, rien ne change à l'œil : la barre n'y prend pas de place, elle se pose sur la page
  pendant qu'on fait défiler, et elle est maintenant cachée elle aussi.
- Les fiches et les listes qui défilent à l'intérieur gardent leur propre barre : seule celle de
  la page est cachée.
- Avant ce changement, les grains qui volent jusqu'au compteur sont passés tels quels de
  `theme/app.css` à `theme/motion.css`, la feuille du mouvement, dans un commit à part : la
  taille d'`app.css` est une dette qui ne peut que baisser (règle F-09).

## Ce que cela coûte

- Sur un ordinateur, il n'y a plus de barre à attraper à la souris pour descendre dans une longue
  page, ni de repère de la longueur de la page. Les gestes habituels (molette, pavé, clavier)
  restent.
- Un très vieux Safari (avant la version 18.2, fin 2024) réglé pour toujours montrer les barres
  ne sait pas la cacher : chez lui, la barre du haut peut encore bouger d'un onglet à l'autre.
