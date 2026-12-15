# ADR 0119 — Les décisions du propriétaire : le verdict du gardien se garde pour un changement identique

Date : 2026-12-15 · État : décision du propriétaire du 15/12/2026. Elle complète la règle C-14
(rien ne sort sans le gardien).

## Contexte

Le propriétaire a écrit, mot pour mot :

> « J'ai besoin d'honnêteté, on consomme une quantité folle de tokens je cherche à comprendre
> pourquoi, comment optimiser cela sans que le code descende en qualité »

Claude lui a proposé quatre réglages (ses mots, pas ceux du propriétaire). Le deuxième était :

> Garder le verdict quand le changement n'a pas bougé. Si une branche est seulement remise à jour
> sur main et que son contenu est identique à l'octet, un programme le prouve et le verdict reste
> valable. Les tests complets tournent quand même avant la mise en ligne. Le gardien relit
> toujours tout changement réel.

Il a répondu, mot pour mot :

> « Oui, les quatre »

Ce qui n'est pas entre guillemets n'est pas de lui.

Un verdict nomme l'arbre exact qui a été relu. Quand `main` avance pendant qu'une branche attend
son envoi, la branche doit être remise à jour, son arbre change, et le verdict tombe, même si le
changement n'a pas bougé d'un octet. L'accroche de la page de présentation (ADR 0114) a ainsi été
relue une troisième fois en entier, environ 184 000 tokens, pour conclure que rien n'avait changé.

## Décision

1. **`pnpm gardien reporte <verdict>` garde un verdict** pour la même branche remise à jour sur
   `main`, à deux conditions que la machine vérifie (`scripts/regles/gardien.cjs`) :
   - le changement d'aujourd'hui (`origin/main..HEAD`) est identique à celui qui a été relu, octet
     pour octet, y compris les trois lignes autour de chaque morceau. Seuls les numéros de ligne
     et les empreintes `index` peuvent différer, parce qu'ils dépendent de la base ;
   - `main` n'a touché à aucun des fichiers que le changement modifie, depuis la base relue.
     Chacun de ces fichiers est donc celui que le gardien a lu.
2. **Les contrôles tournent toujours** : la commande relance `pnpm check` avant d'inscrire quoi
   que ce soit, comme `pnpm gardien bon`. Le crochet avant le push et la CI restent les mêmes.
3. **Le nouveau verdict dit d'où il vient** : il nomme le verdict gardé, l'ADR 0119, et reprend le
   résumé de la relecture d'origine.
4. **Sinon, le gardien relit.** Un octet de plus dans la branche, ou un seul fichier du changement
   touché par `main`, et la commande refuse en disant pourquoi.

## Ce que l'on accepte de perdre

Le gardien ne relit pas le reste de `main` à la lumière du changement. Un changement arrivé
ailleurs sur `main` peut rendre faux un texte de la branche sans toucher à ses fichiers (par
exemple, une durée de saison changée dans les données alors que la page de présentation la cite).
`pnpm check` arrête ce que les tests savent voir ; pour le reste, ce risque est accepté. Quand un
changement de `main` concerne visiblement le sujet de la branche, on demande quand même la
relecture (`pnpm gardien bon`).

## Ce qui change dans le dépôt

- `scripts/regles/gardien.cjs` : la commande `reporte`, et les fonctions pures `sansBase` et
  `raisonsDeRelire`, essayées dans `scripts/regles/regles.test.cjs`.
- `docs/regles/communes.md` (règle C-14), `CLAUDE.md` et `.claude/agents/chef-de-projet.md` disent
  quand un verdict se garde.

## Vérifié sur un cas réel

Pour l'accroche, entre le verdict `e5fe53c5` (base `0e00f7bb`) et la branche remise à jour
`49812ae3` (base `958c854d`), `raisonsDeRelire` ne trouve aucune raison de relire : la troisième
relecture aurait été évitée. Comparés l'un à l'autre, deux changements différents (les APEX de la
page et l'accroche) donnent deux raisons de relire.
