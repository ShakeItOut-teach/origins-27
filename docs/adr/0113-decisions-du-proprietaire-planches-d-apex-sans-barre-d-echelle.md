# ADR 0113 — Les décisions du propriétaire : les planches d'APEX sans barre d'échelle

Date : 2026-12-15 · État : décision du propriétaire du 15/12/2026. Elle modifie la charte (§ 7,
« Une planche d'APEX ») et complète l'ADR 0065 (les gravures des lignées).

## Contexte

Le propriétaire a écrit, à propos de la page de présentation, mot pour mot :

> « les APEX ne sont pas ceux du jeu, il faut les remplacer !! »

La page montrait les anciennes planches SVG de `scripts/make-plates.cjs`. Le jeu montre les
gravures choisies par le propriétaire (`packages/client/public/apex/`, ADR 0065). Les anciennes
planches portaient une barre d'échelle en mètres, comme le demandait la charte (§ 7). Les gravures
du jeu n'en ont pas, et leur échelle n'est mesurée nulle part.

Claude lui a posé la question suivante (ses mots, pas ceux du propriétaire) :

> Faut-il garder une barre d'échelle sous chaque dinosaure ? Réponds « Pas de barre » (la taille
> reste écrite en dessous) ou « Garder la barre ».

Il a répondu, mot pour mot :

> « Pas de barre »

Ce qui n'est pas entre guillemets n'est pas de lui.

## Décision

1. **Une planche d'APEX n'a plus besoin de barre d'échelle.** Elle garde son numéro, son nom, son
   nom latin, sa figure et les faits réels. La longueur de l'animal reste écrite dans ces faits
   (« ≈ 12 m »). La charte (§ 7) le dit maintenant. Les anciennes planches SVG du film gardent
   la leur.
2. **La page de présentation montre les gravures du jeu** (`/apex/<lignée>.webp`), en français et
   en anglais. Elle est fabriquée par `scripts/make-presentation.cjs`, et un test
   (`packages/client/src/game/apexFigure.test.ts`) vérifie que les deux pages montrent les mêmes
   APEX que le jeu.

## Conséquences

- Les anciennes planches SVG (`public/planches/`) ne servent plus qu'au film de présentation. Le
  film montre encore ces anciennes planches. Le propriétaire n'a pas encore dit si sa remarque
  vaut aussi pour le film.
- Le jeu montrait déjà ces gravures sans barre (fiche de la lignée, Muséum, écran de fermeture) :
  rien n'y change.
