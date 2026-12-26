# ADR 0119 — Les décisions du propriétaire : le verdict du gardien se garde pour un changement identique

Date : 2026-12-15 · État : décision du propriétaire du 15/12/2026. Elle complète la règle C-14
(rien ne sort sans le gardien).

Changé en partie par l'ADR 0123 (16/12/2026) : l'essai du dépôt jetable de
`scripts/regles/regles.test.cjs`.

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

1. **Un verdict nomme sa base.** `pnpm gardien bon` inscrit, en plus de l'arbre relu
   (`Arbre-relu`), le commit de `main` sur lequel la branche reposait (`Base-relue`). La base dit
   ce qui n'était pas à relire. Elle est notée juste après la récupération de `main`, avant les
   minutes de `pnpm check` : `origin/main` est partagé par tous les dossiers du poste, et une autre
   session peut le déplacer entre-temps. Rien n'est inscrit si cette base n'est pas un ancêtre de
   la branche (un essai le prouve).
2. **`pnpm gardien reporte <verdict>` garde un verdict** pour la même branche remise à jour sur
   `main`, à des conditions que la machine vérifie (`scripts/regles/gardien.cjs`). Elle compare les
   fichiers eux-mêmes, jamais des diffs :
   - le verdict nomme sa base, et cette base est encore un ancêtre de `main` et du verdict ;
   - la branche change aujourd'hui exactement les mêmes fichiers que la branche relue ;
   - chacun de ces fichiers a, octet pour octet, le contenu que le gardien a relu ;
   - `main` n'a touché à aucun d'eux depuis la base relue.

   Un morceau relu à un endroit et reposé à un autre endroit du même fichier change le fichier :
   il est refusé. Un essai le prouve. Les noms de fichiers sont lus tels quels (`git diff -z`), et aucun
   chemin n'est passé à Git en filtre : un nom avec un accent, ou qui ressemble à un motif
   (« [a].js »), ne peut pas échapper à la comparaison. Un essai le prouve aussi.

3. **Les contrôles tournent toujours** : la commande relance `pnpm check` avant d'inscrire quoi
   que ce soit, comme `pnpm gardien bon`. Le crochet avant le push et la CI restent les mêmes.
4. **Le nouveau verdict dit d'où il vient** : il nomme le verdict gardé, l'ADR 0119, et reprend le
   résumé de la relecture d'origine.
5. **Sinon, le gardien relit.** Un octet de plus dans un fichier, un fichier de plus, un seul
   fichier touché par `main` ou une base inconnue, et la commande refuse en disant pourquoi.
6. **N'importe qui peut lancer `reporte`, l'auteur compris.** La règle « celui qui écrit n'est
   jamais celui qui déclare bon » tient : `reporte` ne déclare rien de nouveau. La machine prouve
   que ce qui sort est ce que le gardien a déjà déclaré bon, et refuse sinon.
7. **Les verdicts d'avant cette décision n'ont pas de base inscrite** : ils ne se gardent pas.

## Ce que l'on accepte de perdre

Le gardien ne relit pas le reste de `main` à la lumière du changement. Un changement arrivé
ailleurs sur `main` peut rendre faux un texte de la branche sans toucher à ses fichiers (par
exemple, une durée de saison changée dans les données alors que la page de présentation la cite).
`pnpm check` arrête ce que les tests savent voir ; pour le reste, ce risque est accepté. Quand un
changement de `main` concerne visiblement le sujet de la branche, on demande quand même la
relecture (`pnpm gardien bon`).

## Ce qui change dans le dépôt

- `scripts/regles/gardien.cjs` : la base inscrite dans chaque verdict, la commande `reporte`, la
  fonction pure `raisonsDeRelire` et la comparaison des fichiers `differents`, essayées dans
  `scripts/regles/regles.test.cjs` (dont le morceau déplacé, dans un dépôt d'essai).
- `docs/regles/communes.md` (règle C-14), `docs/regles/README.md` (le chemin d'un changement),
  `CLAUDE.md` et `.claude/agents/chef-de-projet.md` disent quand un verdict se garde.

## Vérifié sur un cas réel

Pour l'accroche, entre le verdict `e5fe53c5` (base `0e00f7bb`) et la branche remise à jour
`49812ae3` (base `958c854d`), les fichiers sont les mêmes, avec le même contenu, et `main` n'en a
touché aucun : `raisonsDeRelire` ne trouve aucune raison de relire. Avec cette décision, la
troisième relecture aurait été évitée. Ce verdict-là, d'avant la décision, n'avait pas de base
inscrite : l'essai lui donne la sienne à la main.
