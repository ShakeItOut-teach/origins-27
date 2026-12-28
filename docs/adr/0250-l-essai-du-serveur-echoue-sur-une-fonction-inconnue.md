# ADR 0250 — L'essai de la fonction du serveur échoue quand la fausse base ne connaît pas une fonction

Date : 2026-12-28 · État : acceptée (choix de Claude, agent `tests-qualite`, sur demande de la
session qui coordonne ; à confirmer à la revue).
Branche `claude/o27-essai-serveur-fonctions`, partie de `main` (`ce61aa81`).

Complète l'ADR 0133 (`pnpm check` lance l'essai de la fonction du serveur) et l'ADR 0011 (le
serveur se teste hors de Supabase).

## Contexte

Pendant `pnpm check`, l'essai `pnpm server:try` (`scripts/try-function.cjs`) écrivait cinq fois
`Error: fonction inattendue : …` (trois fois `sanction_a_voir`, une fois `purger_signalements`,
une fois `purger_sanctions`), puis finissait en « toutes les routes répondent » avec le code 0.

La cause : ces trois fonctions de la base sont nées avec le signalement de la triche et ses
sanctions (migrations `20261203000021_signalements_triche.sql` et
`20261204000001_sanctions_triche.sql`). Le serveur les appelle à chaque `/etat` (la sanction pas
encore vue) et dans la purge qui suit une visite. La fausse base de l'essai, une liste écrite à la
main, n'a pas suivi : elle refusait ces appels. Le serveur rattrape une panne de la base à ces
deux endroits, la journalise et continue, comme il le doit en ligne. L'essai ne regardait que les
réponses des routes : il ne voyait donc rien.

Le 18/12/2026 (ADR 0133), une fonction inconnue de la fausse base avait fait échouer la CI, parce
qu'elle cassait une route. Une fonction appelée là où le serveur tolère la panne passait, elle,
sans bruit : l'essai ne prouvait plus que la fonction assemblée parle à toute la base.

## Décision

1. **La fausse base note chaque appel qu'elle ne connaît pas** : fonction (`rpc`), table
   (`from`) ou liste (`in`). Elle le refuse toujours, comme avant.
2. **Un essai de plus, le dernier** : une fois finies toutes les routes et toutes les tâches de
   fond (`waitUntil`), « la fausse base connaît chaque fonction, table et liste que le serveur lui
   demande » échoue s'il y a eu un seul appel inconnu, et nomme chacun. `pnpm server:try` sort
   alors avec le code 1, donc `pnpm check`, le crochet avant le push et la CI aussi.
3. **La fausse base connaît les trois fonctions** : `purger_signalements` et `purger_sanctions`
   répondent qu'elles n'ont rien purgé ; `sanction_a_voir` rend un avertissement.
4. **Un essai du comportement** : la sanction pas encore vue accompagne la réponse de `/etat`,
   lue pour ce joueur et cette saison, dans la fonction assemblée telle qu'elle part en ligne.

Ce qui change pour un agent : un serveur qui appelle une fonction nouvelle de la base doit
l'ajouter à la fausse base de `scripts/try-function.cjs`, sinon `pnpm check` échoue.

## Ce qui a été essayé

- Avant la correction, avec l'essai du point 2 seul : `ECHEC`, qui nomme `sanction_a_voir`,
  `purger_signalements` et `purger_sanctions`, code 1.
- Après : 64 essais `OK`, aucune ligne `Error`, code 0.
- Contre-épreuves : sans `sanction_a_voir` dans la fausse base, les essais des points 2 et 4
  échouent ; une base qui ne rend aucune sanction fait échouer le point 4 ; sans
  `purger_sanctions`, le point 2 échoue et la nomme.

## Ce qui n'est pas couvert

Des routes du serveur ne sont pas jouées par l'essai, et la fausse base ne connaît pas leurs
fonctions : `lire_tournoi`, `reprendre_partie`, `juger_signalement`, `ecarter_signalement`,
`lire_triche_et_amis`, `noter_marque`, `voir_sanction`. Le point 2 ne les voit que le jour où une
route jouée les appelle. Les essais de `packages/server` (fausse base `fake-db.ts`, qui refuse
déjà toute fonction qu'on ne lui a pas apprise) couvrent ces routes.

## Fichiers

- `scripts/try-function.cjs` : la note des appels inconnus, l'essai final, les trois fonctions,
  l'essai de la sanction.
