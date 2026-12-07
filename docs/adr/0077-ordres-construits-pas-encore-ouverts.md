# ADR 0077 — Des ordres construits mais pas encore ouverts

Date : 2026-12-07 · État : acceptée (réponse du propriétaire du 07/12/2026). Proposée par le
backend (tâche RJ-04). Précise le contrôle de la règle B-23 ; ne change pas la règle.

## Contexte

La tâche RJ-04 du plan de rejouabilité (`docs/plans/2026-12-06-rejouabilite.md`) construit la
première fourche des 27 chemins (ADR 0069) : l'ordre « choisir sa branche » (`choosePath`),
ses effets, ses troupes. Elle demande aussi que **rien ne devienne visible ni jouable en ligne**
tant que la fourche n'est pas ouverte : l'ouverture viendra plus tard (RJ-09), quand l'écart
entre les branches sera réglé.

La règle B-23 dit que le palier d'une mécanique ne s'écrit que dans la table de déblocage
(`packages/data/src/unlocks.ts`), et que chaque ordre est refusé au palier qui précède le sien.
Son contrôle, un test de `data`, demandait que **chaque ordre appartienne à exactement un
palier**. Un ordre construit mais fermé n'a pas encore de palier : le mettre dans la table
l'ouvrirait en ligne ; ne pas l'y mettre faisait échouer le contrôle.

## Décision

1. Un ordre construit mais pas encore ouvert est écrit dans une liste à part,
   `UNOPENED_ORDERS` (`packages/data/src/unlocks.ts`), et **dans aucun palier** de la table.
2. Le contrôle de B-23 devient : chaque ordre appartient à exactement un palier, **ou** à
   `UNOPENED_ORDERS` ; jamais aux deux. Un test le vérifie.
3. Le moteur le refuse à tous (`locked`) : faute de palier, son palier vaut l'infini
   (`orderTier`). Le serveur applique le même moteur : il le refuse donc aussi.
4. Les robots et les tests peuvent le jouer en avance avec un aperçu (`preview: true` dans le
   contexte de `applyOrder`), au palier de son contenu (`BALANCE.paths.forks`). Le serveur ne
   passe jamais cet aperçu, et l'appareil non plus. Sans lui, un robot joue le jeu en ligne.
5. Le palier du contenu (celui de la fourche) vit dans `BALANCE`, comme celui d'un organite :
   c'est un contenu à l'intérieur d'une mécanique (B-23). Il n'ouvre rien tant que l'ordre n'est
   pas dans la table.
6. Ouvrir la mécanique, c'est retirer l'ordre de `UNOPENED_ORDERS` et le mettre dans le palier
   de la table qui a le même palier que son contenu (aujourd'hui le palier 7, jour 4). C'est un
   changement de la table, relu comme tel.

## Réponse du propriétaire

Le gardien a refusé RJ-04 tant que le propriétaire n'avait pas accepté ce changement de
contrôle (README des règles, « Changer une règle », étape 2). La question lui a été posée ainsi :
« Acceptez-vous qu'un ordre soit construit sur main avant d'être ouvert aux joueurs ? », avec
deux réponses proposées par nous, « Oui, j'accepte » et « Non, attendre ». Il a répondu, mot
pour mot :

> Oui, j'accepte

Il a accepté le principe tel qu'on le lui a présenté : un ordre construit sur main, refusé à
tous les joueurs tant qu'il n'est pas ouvert. Le détail ci-dessus (la liste `UNOPENED_ORDERS`,
l'aperçu des robots) est notre façon de le faire, pas ses mots.

## Fichiers de la barrière changés

- `docs/regles/backend.md` : la ligne « Contrôle » de B-23 dit où va un ordre construit mais pas
  encore ouvert (point 2 ci-dessus). La règle elle-même ne change pas.

## Conséquences

- La fourche du souffle peut être construite, testée et mesurée par les robots sans exister en
  ligne. Les troupes de branche ne naissent que pour qui a pris leur branche : sans ordre
  ouvert, personne ne les a, et l'écran ne les montre pas.
- Le contrôle de B-23 reste une machine : un ordre ajouté sans palier ni liste fait toujours
  échouer le test.
- Risque : une liste d'ordres fermés qui grossit et qu'on oublie. Elle est courte (un seul
  ordre) et chaque ordre fermé renvoie à la tâche qui l'ouvrira (RJ-09 pour `choosePath`).
