# ADR 0253 — L'essai de la fonction du serveur échoue quand la fausse base ne connaît pas une fonction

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
sans bruit : l'essai ne prouvait plus que la fonction assemblée parle à la base sur les chemins
qu'il parcourt.

## Décision

1. **La fausse base note chaque appel qu'elle ne connaît pas**, et le refuse toujours :
   - une fonction (`rpc`) qui n'est pas dans sa liste ;
   - une table (`from`) autre que `saisons`, `etats_joueur` et `ordres`, dès `from()` ;
   - une liste (`in`) autre que `etats_joueur.joueur` ;
   - une lecture de lignes attendue sans `maybeSingle()` ni liste demandée par `in()`.
2. **Un essai de plus, le dernier** : une fois finies toutes les routes et toutes les tâches de
   fond (`waitUntil`), « la fausse base connaît chaque fonction, table et liste que le serveur lui
   demande » échoue s'il y a eu un seul appel inconnu, et nomme chacun. `pnpm server:try` sort
   alors avec le code 1, donc `pnpm check`, le crochet avant le push et la CI aussi.
3. **La fausse base connaît les trois fonctions** : `purger_signalements` et `purger_sanctions`
   répondent qu'elles n'ont rien purgé ; `sanction_a_voir` rend un avertissement.
4. **Un essai du comportement** : la sanction pas encore vue accompagne la réponse de `/etat`,
   lue pour ce joueur et cette saison, dans la fonction assemblée telle qu'elle part en ligne.
5. **La marque anti-triche est jouée** : la visite de `/etat` porte un en-tête
   `cf-connecting-ip`, la fausse base connaît `noter_marque`, et un essai vérifie ce qui lui est
   donné : ce joueur, un jour au format date, une marque de 64 signes hexadécimaux égale à
   l'empreinte HMAC-SHA-256 de l'adresse faite avec la clé `IP_MARK_KEY`, sans l'adresse en
   clair, une durée de garde positive, cette saison.

Ce qui change pour un agent : si une route ou un chemin **que l'essai parcourt** appelle une
fonction ou lit une table que la fausse base de `scripts/try-function.cjs` ne connaît pas,
`pnpm check` échoue. Sur une route ou un chemin que l'essai ne parcourt pas, rien ne change :
seuls les essais de `packages/server` voient l'oubli.

## Ce qui a été essayé

- Avant la correction, avec l'essai du point 2 seul : `ECHEC`, qui nomme `sanction_a_voir`,
  `purger_signalements` et `purger_sanctions`, code 1.
- Après : 68 essais `OK`, aucune ligne `Error`, code 0.
- Contre-épreuves, chacune vue en échec puis retirée :
  - sans `sanction_a_voir` dans la fausse base, les essais des points 2 et 4 échouent ; une base
    qui ne rend aucune sanction fait échouer le point 4 ; sans `purger_sanctions`, le point 2
    échoue et la nomme ;
  - le serveur qui lit une table inconnue en liste, sans `maybeSingle()` (`loadMany` de
    `packages/server/src/repositories.ts` sur `etats_inconnus`) : le point 2 échoue et nomme
    `table inattendue : etats_inconnus` ;
  - le même `loadMany` sur `etats_joueur` sans `.in()` : le point 2 échoue et nomme
    `lecture de liste inattendue : etats_joueur`. Avec la fausse base d'avant, le point 2 ne le
    notait pas ;
  - sans la ligne `address:` de `supabase/functions/jeu/index.ts`, l'essai du point 5 échoue ;
    sans `noter_marque` dans la fausse base, le point 2 échoue et la nomme.

## Ce qui n'est pas couvert

L'essai ne voit que ce qu'il parcourt. La liste ci-dessous a été relevée le 28/12/2026 en
croisant les fonctions des migrations avec les noms écrits dans `packages/server/src`. Elle
n'est pas fermée, et elle bougera avec le serveur.

- **Routes que l'essai ne joue pas** : `reprendre` (`reprendre_partie`), `triche`
  (`lire_triche_et_amis`, `juger_signalement`, `ecarter_signalement`), `sanction`
  (`voir_sanction`), `tournoi` (`lire_tournoi`).
- **Chemins que l'essai ne parcourt pas, sur des routes qu'il joue** :
  - la clôture de la saison : `prendre_lot_a_figer`, `ecrire_lot_fige` (`freeze.ts`),
    `avancer_podium`, `ecrire_monde_compte`, `monde_a_compter`, `numeroter_rangs` (`podium.ts`) ;
  - la naissance chez un ami : `lire_hote_ami`, `prendre_place_ami`, `coffres_ami`
    (`friends.ts`), `enregistrer_coffres_ami` (`repositories.ts`) ;
  - la page des amis au-delà de sa première lecture : `finir_ami`, `regarder_code_ami`,
    `situer_hote_ami`, `voir_nouvelles_ami` (`friendsPage.ts`), `voir_avertissement_ami`
    (`friendRaids.ts`) ;
  - garder un nom signalé : `garder_nom` (`nameReports.ts`) ;
  - le titre APEX de la saison d'avant : la table `planches` (`apexTitle.ts`).

Le refus de `packages/server/src/fake-db.ts` n'est pas une garantie : là où le serveur tolère la
panne, il l'avale, comme il avalait celui de l'essai. Ces routes et ces chemins sont couverts par
leurs propres essais, qui nomment chaque fonction et vérifient ses arguments :
`cheat.test.ts`, `sanction.test.ts`, `mark.test.ts`, `router.test.ts`,
`router-closing.test.ts`, `tournament.test.ts`, `freeze.test.ts`, `podium.test.ts`,
`friends.test.ts`, `friendChests.test.ts`, `friendsPage.test.ts`, `friendRaids.test.ts`,
`nameReports.test.ts`, `apexTitle.test.ts`.

## Fichiers

- `scripts/try-function.cjs` : la note des appels inconnus (fonctions, tables, listes,
  lectures de lignes), l'essai final, les trois fonctions, l'essai de la sanction, l'en-tête
  `cf-connecting-ip` de la visite, `noter_marque` et l'essai de la marque.
