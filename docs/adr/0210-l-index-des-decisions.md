# ADR 0210 — L'index des décisions, et les renvois contrôlés par la machine

Date : 2026-12-26 · État : accepté par le propriétaire (26/12/2026) ; la façon de le faire est un choix
de Claude. Complète la règle C-15.

Fichiers de la barrière touchés :

- `scripts/regles` : le contrôle des renvois (`controles/decisions.cjs`), l'index (`decisions.cjs`) et
  leurs essais ;
- `docs/regles/communes.md` (dossier `docs/regles`) : la règle C-15 ;
- `package.json` : la commande `pnpm decisions`, et les essais ajoutés à `pnpm regles:essais`.

## Contexte

Un ami développeur du propriétaire a conseillé des pages courtes, un index des décisions et un plafond
de lecture. Le 26/12/2026, Claude a proposé au propriétaire « l'index des décisions et la charte plus
courte », en deux temps : « D'abord l'index et les décisions périmées, sans risque. Ensuite la charte,
à raccourcir avec plus de soin. » Il a répondu, mot pour mot :

> « 1 et 2 oui »

Le « 1 » portait sur les règles du poste, hors du dépôt. Cet ADR ne fait que le premier temps du « 2 ».

Ce qui a été mesuré le 26/12/2026 sur `main` : 200 décisions, plus de 215 000 mots, aucun index. Dans
32 cas, l'en-tête d'une décision disait en changer une autre, et l'ancienne n'en disait rien. Exemple :
l'ADR 0014 (« Atlas ») se lisait encore comme valable, une semaine après la charte v3.

## Décision

1. **`pnpm decisions` écrit l'index** : numéro, date, titre et, s'il y a lieu, ce qui a changé ou
   remplacé la décision. `pnpm decisions carte océan` ne garde que celles qui parlent de ces mots, le
   titre d'abord, le texte ensuite, sans tenir compte des accents ni des majuscules.
2. **L'index n'est pas un fichier du dépôt.** Il se fabrique à la demande : il ne peut pas être en
   retard, et deux branches qui ajoutent chacune une décision ne se gênent pas.
3. **La machine contrôle les renvois.** Quand l'en-tête d'un ADR dit qu'il remplace, change ou modifie
   un ADR plus ancien, l'en-tête de l'ancien doit citer le nouveau. Sinon `pnpm regles` refuse, et dit
   quel fichier compléter. Elle contrôle aussi que l'en-tête porte une date et un état.
4. **Les 32 renvois manquants sont écrits**, sans dette, plus six que la machine ne voit pas
   (ADR 0041, 0062, 0068, 0079, 0147 et 0150). Rien d'autre ne change dans ces décisions.
5. **« Proposé » sur `main` veut dire « en vigueur, choisi par un agent »** : la décision est appliquée,
   le propriétaire ne l'a pas tranchée lui-même. On ne réécrit pas ces états : dire « acceptée » lui
   prêterait un accord qu'il n'a pas donné.

## Ce que la machine ne voit pas

- Un changement dit seulement dans le corps d'un ADR, ou avec un autre verbe (« complète »,
  « précise ») : cela reste au gardien.
- Le sens du renvoi : elle voit que l'ancien cite le nouveau, pas que la phrase est juste.

## Conséquences

- Une branche qui ajoute une décision en changeant une autre complète l'ancienne dans le même
  changement. Celles qui sont en cours l'apprennent en reprenant `main`.
- La charte plus courte est un chantier à part.
