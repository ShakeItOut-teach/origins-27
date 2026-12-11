# ADR 0074 — Les décisions du propriétaire : le cœur de la cellule en médaillon

Date : 2026-12-07 · État : acceptée (choix du propriétaire du 07/12/2026).

## Contexte

L'audit des 200 saisons (`docs/audits/2026-12-07-audit-200-saisons.md`) a relevé que le noyau,
le cœur de la cellule, se perdait dans le dessin : les grains du cytoplasme, les organites et
une Vacuole qui grossit sans fin venaient se poser dessus. Le propriétaire l'avait dit
lui-même : « le coeur de la cellule qui se cache dans le graphisme ».

Trois maquettes lui ont été montrées le même jour : A, un noyau de papier clair ; B, un noyau
sombre en médaillon ; C, des fils du noyau vers chaque organite. Avec elles, une
personnalisation (teinte, forme du noyau, motif du cytoplasme). Il a répondu, en reprenant la
légende de la maquette :

> « B. Le médaillon. Le noyau reste sombre, cerné d'un double filet gradué, comme l'objectif du
> microscope. lui »

Ce qui n'est pas entre guillemets n'est pas de lui.

## Décision

1. **Le noyau devient un médaillon** : il reste sombre, cerné d'os, éclairé de l'intérieur par
   son nucléole, et entouré d'un double filet gradué (48 graduations, une longue toutes les
   quatre), comme l'objectif du microscope. Le dessin est celui de la maquette B, sans rien
   d'autre.
2. **Une clairière** autour du médaillon : aucun grain de cytoplasme ne se pose plus près du
   centre qu'un tiers environ du rayon de la cellule (`CORE.clearing`), et les organites
   s'écartent un peu plus du centre (`CORE.spread`).
3. **La Vacuole ne dépasse plus le noyau** : elle grossit encore avec son niveau, jusqu'au
   niveau 10, puis garde sa taille (`vacuoleScale`). Son niveau reste écrit sur son médaillon
   de la couronne : on le voit toujours.
4. **Rien d'autre ne change.** Les maquettes A et C ne sont pas gardées. La personnalisation
   (teinte, forme, motif) n'a pas été choisie : la teinte reste celle tirée une fois par joueur,
   le noyau reste rond, le cytoplasme garde ses grains. Elle fera l'objet d'une décision à part
   si le propriétaire la demande. Depuis l'ADR 0095, le cytoplasme est fait de vésicules et la
   clairière passe de 0,36 à 0,40.

## Conséquences

- `packages/client/src/cell/core.ts` dessine le cœur ; ses règles pures (clairière, taille de
  la Vacuole, graduations) sont testées dans `core.test.ts`. Les gestes de la gravure (ombre
  portée, volume) passent de `draw.ts` à `engrave.ts`, sans changer.
- Seul le dessin change : ni l'état du joueur, ni le moteur, ni les sauvegardes.
- Le réglage de maquette `o27.maquette.cellule` de la branche `cellule-coeur` ne vient pas sur
  main ; cette branche est abandonnée.
