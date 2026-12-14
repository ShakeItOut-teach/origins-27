# ADR 0098 — Les décisions du propriétaire : lire et trouver sans chercher

Date : 2026-12-13 · État : acceptée (retours du propriétaire du 13/12/2026, après une partie)

## Contexte

Le propriétaire a joué et envoyé une liste de remarques, avec une capture de la cellule au
microscope barrée de longs traits droits. Cet ADR garde ses mots tels qu'il les a écrits. Ce qui
n'est pas entre guillemets n'est pas de lui.

Ce travail a été fait le 13/12 dans une seule branche, que le gardien a refusée parce qu'elle
mêlait trop de sujets. Il arrive sur `main` en petits morceaux : chaque point de cet ADR est
ajouté avec le changement qui le met en œuvre, et seulement à ce moment-là.

Ses mots, pour ce qui est tranché ici :

> « Ya un bug d'affichage avec la goutte d'après le screen, d'où ça vient ? »

## Décision

1. **Les longs traits sur la cellule étaient un défaut de dessin, pas de la goutte.** Dans
   PixiJS 8, `moveTo` puis `arc` pose deux fois le premier point de l'arc. Le trait part d'un
   segment de longueur nulle, son épaisseur se calcule en divisant par zéro et ne vaut plus un
   nombre (8 sommets ainsi sur un arc, mesuré avec le code même de PixiJS). Un ordinateur jette
   ce morceau ; beaucoup de téléphones le tirent jusqu'au coin en haut à gauche de la planche.
   Les arcs se tracent désormais point par point (`client/src/cell/arc.ts`), et un test refuse
   tout `.arc(` dans les planches.

## Mesure (règle C-17)

Un correctif de dessin n'est pas une mécanique nouvelle : rien de nouveau n'est compté.
