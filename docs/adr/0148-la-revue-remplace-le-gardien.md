# ADR 0148 — La revue `/revue` remplace le gardien `chef-de-projet`

Date : 2026-12-20 · État : décidé par le propriétaire. Il change qui relit, pas ce qui est relu :
le livre de règles, le verrou avant `main` (C-14) et ses contrôles restent entiers. Fichiers de la
barrière touchés : `.claude/agents` (retrait de `chef-de-projet`, ajout de `relecteur`),
`scripts/regles` (le message du verrou, les chemins d'exemple de ses essais) et `docs/regles`
(qui relit, C-14).

## Contexte

Jusqu'ici, un seul agent, `chef-de-projet`, relisait tout un changement contre tout le livre de
règles et rendait un verdict. Mesures du 20/12/2026, sur la refonte v3 :

- le lot des héros a demandé quatre relectures : environ 355 000 tokens pour la première, puis de
  75 000 à 95 000 pour chacune des suivantes ; le lot Icônes, 270 000 pour la première ;
- chaque relecture relançait `pnpm check` (7 à 11 minutes sur une machine partagée) ;
- la liste des points n'était jamais fermée : un point vu comme une remarque au premier tour
  devenait bloquant au deuxième (« 3 cellules », lot des héros), et chaque tour pouvait en
  trouver de nouveaux.

Un ami du propriétaire fait tourner un jeu en ligne, entièrement codé par Claude, avec presque
aucun bug remonté en production. Sa revue est un processus : des relecteurs en parallèle, un angle
chacun ; chaque point contre-vérifié par un relecteur neuf avant d'arriver à l'auteur ; puis une
liste gelée, que la relecture suivante vérifie sans en ajouter.

Le propriétaire, le 20/12/2026 : « Je propose de supprimer entièrement le gardien pour passer sur
les skills de kardio. Attention ceci n'est pas adapté encore à notre projet il faut l'adapter »,
puis, à la question de garder le verrou et le livre de règles : « Oui, garde le verrou et le livre
de règles et applique les règles de kardio adaptées à notre projet ».

## Décision

1. **Le skill `/revue`** (`.claude/skills/revue/SKILL.md`) relit une branche contre sa base
   (`main` ou une branche d'intégration). Neuf axes, lancés selon ce que touche le diff : triche,
   serveur et données ; performance et poids ; règles écrites ; fonctionnement ; fond
   (duplication, placement, rustine) ; migrations SQL ; interface et charte v3 ; équilibre et
   saison ; et le skill natif `code-review`. Les axes citent les règles du livre par leur numéro.
2. **Chaque point est contre-vérifié** par un relecteur neuf, qui ne peut le rejeter que pour
   preuve fausse, état impossible, décision déjà tranchée ou simple préférence. Seuls les points
   avérés arrivent à l'auteur.
3. **La liste est gelée** après le premier passage. Les relectures suivantes ne vérifient que ses
   points, sur ce qui a changé, avec deux essais par point. Un correctif raté rouvre son point ;
   il n'en crée pas de nouveau. Un désaccord de l'auteur sur un point avéré revient au
   propriétaire : le livre reste inflexible.
4. **Un agent `relecteur`** en lecture seule (`.claude/agents/relecteur.md`) remplace
   `chef-de-projet`, retiré. Les relecteurs ne lancent ni `pnpm check` ni les tests ; seule la
   clôture les relance, par `pnpm gardien bon`.
5. **Le verrou ne change pas.** À la clôture d'une revue vers `main`, `pnpm gardien bon "…"`
   relance tous les contrôles et inscrit le verdict. Sans lui, le crochet refuse le push et la CI
   ne met rien en ligne (C-14, ADR 0119, 0127). Le mot « gardien » désigne désormais la revue : il
   reste dans les commandes et dans les règles.
6. **Adapté, pas recopié.** Ce qui vient de l'autre projet et ne vaut pas ici est retiré : `gh` et
   les PR (absents de ce poste : la revue porte sur une branche, son récap est écrit dans le
   dossier d'état `revues/` du dépôt local, hors de GitHub), les règles de son jeu, ses chemins, et
   l'outil de recherche de doublons qu'il utilisait.

## Conséquences

- Le premier passage d'une revue peut coûter plus qu'un passage du gardien (plusieurs relecteurs
  et une contre-vérification par point). Le gain attendu vient des tours suivants. Le coût est
  mesuré sur la première revue complète et noté ici.
- Les ADR passés qui parlent de `chef-de-projet` restent tels quels : ils racontent l'histoire.
- `docs/regles/pieges.md` garde sa méthode : l'auteur attaque son propre travail avant la revue.
