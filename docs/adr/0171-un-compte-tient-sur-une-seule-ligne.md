# ADR 0171 — Un compte tient sur une seule ligne

Date : 2026-12-23 · État : demande du propriétaire du 23/12/2026. Elle complète la règle G-35 de la
charte et la règle F-14, comme l'ADR 0118 l'avait fait pour la ponctuation.

## Contexte

Le propriétaire a envoyé une capture de la bulle du tuto, où « 2 / 2 » se coupait en deux lignes, et
a écrit, mot pour mot :

> « Aligné moi ces chiffres. Regarde ailleurs si ça se reproduit et corrigé cela que ce soit 2/2 sur
> la même ligne »

Ce qui n'est pas entre guillemets n'est pas de lui.

Le compte se coupait parce que ses textes avaient une espace ordinaire de chaque côté de la barre.

## Décision

1. **G-35 (`docs/identite/charte.md`) demande qu'un compte reste sur une seule ligne**, en français
   comme en anglais. Il s'écrit de deux façons : avec une espace insécable de chaque côté de la
   barre (« 2 / 2 », « 3 / h »), ou collé, sans aucune espace, dans une pastille, une étiquette ou
   un compteur serré (« 7/10 », « 3/4 »). Jamais d'espace ordinaire à côté de la barre.
2. **La machine le contrôle** : `packages/data/src/charte.test.ts` refuse une espace ordinaire à côté
   d'une barre dans les textes du jeu des deux langues.
3. **La règle F-14 (`docs/regles/interface.md`) nomme ce contrôle** dans la liste de ce que la
   machine vérifie pour G-35.

## Conséquences

- Un texte neuf qui pourrait se couper fait échouer `pnpm check`.
- Un compte écrit hors des textes, dans le code d'un écran, reste au gardien.
