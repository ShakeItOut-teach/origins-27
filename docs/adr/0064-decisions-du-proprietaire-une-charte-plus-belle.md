# ADR 0064 — Les décisions du propriétaire : une charte plus belle

Date : 2026-12-05 · État : acceptée (accord du propriétaire du 05/12/2026)

## Contexte

Le 04/12/2026, le propriétaire a écrit, mot pour mot :

> « Entre gemini et chat gpt, essaie d'améliorer la charte graphique actuelle pour la rendre
> tout autant cohérente qu'avant mais plus belle »

Il avait fait faire deux propositions avec ses comptes gratuits, rangées hors du dépôt :

- ChatGPT (`media\charte-chatgpt\`) : un texte (`LISEZ-MOI.txt`) et deux gravures, une
  bactérie et une cellule primitive, sur fond transparent.
- Gemini (`media\charte-gemini\`) : trois maquettes, dix icônes, une bactérie et deux
  nautiles. Le fond « transparent » de ces images est un faux damier, dessiné dans l'image.

La charte en place est l'identité « Atlas » (ADR 0014, `docs/identite/charte.md`).

Les visuels lui ont été montrés avant toute mise en ligne, le 05/12/2026, dans l'artefact privé
« Charte plus belle » (sources et captures hors du dépôt, dans `capture\charte-plus-belle\`) :
la cellule, la carte, un rapport, une fiche d'organite et la page « Votre espèce », avant et
après, au téléphone (375 points) et sur ordinateur, sur une partie du jour 21
(`scripts/video/partie-jour-20.json`) ; puis les effets en mouvement. Les captures « après »
ont été refaites une fois les onglets en ligne (ADR 0062), sur l'écran réel. Question posée :
« Je mets cette charte plus belle en ligne ? ». Sa réponse :

> « Oui, en ligne »

Cet ADR garde ses mots tels qu'il les a écrits. Ce qui n'est pas entre guillemets n'est pas de
lui.

## Décision

1. **Le papier patiné.** Toutes les surfaces de papier portent un grain très fin et quelques
   taches larges, à peine visibles (`--paper-grain`). C'est une texture dessinée par le
   navigateur (un petit dessin SVG écrit dans le jeton), pas une image à charger.
2. **La couronne graduée.** Autour de la planche noire de la cellule et de la goutte, sur le
   papier, une couronne à l'encre : un trait fin tous les 2°, un trait long tous les 10°. Elle
   passe sous les boutons. Au téléphone, la planche passe de 92 % à 89 % de la largeur, pour
   que la couronne tienne autour.
3. **Les légendes de figure.** Sous la cellule : « Fig. 1. — Votre cellule, vue au
   microscope. » (en anglais : « Fig. 1. — Your cell, under the microscope. »).
4. **Les filets doubles** sous la bande du haut de l'écran et en haut de chaque fiche.
5. **Le bouton éteint** a un filet en pointillé ; il dit toujours ce qui manque. Le bouton
   touché descend d'un point.
6. **Les pictogrammes des onglets** gardent leur dessin (un dessin, un rôle) ; quatre d'entre
   eux reçoivent deux ou trois hachures d'ombre en bas à droite.
7. **Deux figures gravées** sur la page « Votre espèce » : l'ancêtre (une bactérie) et la lignée
   (une cellule à noyau), les deux gravures de ChatGPT, nettoyées (fond retiré, liserés de
   couleur effacés), 400 × 400 points en WebP (30 et 50 Ko), dans
   `packages/client/public/figures/`. Elles ne se chargent qu'à l'ouverture de la page.
8. **Chaque effet a sa durée et sa courbe**, en jetons : toucher un bouton 0,1 s, une
   apparition 0,3 s, une attaque reçue 0,42 s, un coffre 0,85 s, un niveau 0,9 s, une
   victoire 1,2 s. L'attaque reçue fait bouger la planche de 3 points, une fois, cerclée de
   garance. L'alerte (attaque en route, crise) devient un double filet garance fixe au bord de
   l'écran, au lieu d'un halo qui clignotait. Rien ne grossit, rien ne rebondit.
   « Réduire les animations » coupe chacun de ces effets.

La charte (`docs/identite/charte.md`, § 5 à 8 et 11) dit tout cela en détail.

## Lectures de notre part (proposition, pas de lui)

- **Ce qui est gardé des deux propositions** : des effets qui ont chacun leur durée (attaque
  reçue, montée de niveau, victoire, coffre), un bouton éteint qui dit ce qui manque, des
  pictogrammes gravés (un par rôle), des illustrations gravées pour les pages.
- **Ce qui est écarté**, pour rester « tout autant cohérente qu'avant » :
  - les polices chargées depuis Google (la charte veut des polices embarquées) ;
  - les ombres sous les fiches posées sur le papier (sur le papier, jamais d'ombre) ;
  - le texte en 14 points (il reste à 17) ;
  - un tremblement fort, un flash, un zoom à 110 % (rien ne rebondit, rien ne clignote) ;
  - les dinosaures absents du jeu (spinosaure, carnotaure, giganotosaure, allosaure) ;
  - les icônes et les nautiles de Gemini : le faux damier est dessiné jusque dans les formes
    (dans l'engrenage, la poignée de main, le bouclier), on ne peut pas le retirer sans
    abîmer le trait ; à 24 points ils sont illisibles, et leur style n'est pas celui de
    l'atlas. Les pictogrammes restent dessinés à la main, dans le code.
- **La cellule reste dessinée en direct.** Une image fixe ne la remplace jamais : elle vit,
  elle montre ses organites et leurs niveaux.

## Conséquences

- Deux feuilles de style nouvelles, pour garder `app.css` sous sa taille (règle F-09) :
  `theme/plate.css` (la couronne, la légende) et `theme/motion.css` (les effets). La file des
  constructions sous la cellule devient un composant (`ui/BuildQueue.tsx`), ce qui raccourcit
  `App.tsx`. La dette des deux fichiers baisse (`docs/regles/dette.json`).
- Aucune couleur nouvelle : l'ombre intérieure de la planche devient un jeton
  (`--plate-shade`), la couronne est à l'encre.
- Le premier chargement ne grossit presque pas (code 243,8 Ko sur 375, styles 15,7 Ko sur 20) :
  les figures ne font pas partie du premier chargement (règle F-15).
- L'artefact « Design System » devra suivre la charte ; en cas d'écart, la charte fait foi.
