# ADR 0148 — La revue `/revue` remplace le gardien `chef-de-projet`

Date : 2026-12-20 · État : décidé par le propriétaire. Il change qui relit et comment : le premier
passage relit tout le changement ; ensuite, la relecture ne vérifie plus que la liste gelée des
points, les fichiers croisés et sortis, et le code ajouté que personne n'a relu. Le livre de
règles, le verrou avant `main` (C-14) et ses contrôles restent entiers ; le verrou se resserre sur
un point (décision 7).

Remplacé en partie par l'ADR 0154 (22/12/2026) : après le premier passage, la revue ne revérifie
plus que ce qui a planté, et refait tout si ça bloque (décisions 3 et 9 ci-dessous).

Remplacé en partie par l'ADR 0206 (25/12/2026 ; gardé après l'essai, ADR 0213) : un point avéré de rangement interne est
noté et ne bloque plus la clôture.

Changé par l'ADR 0276 (01/01/2027) : en mode `atelier`, une seule relecture, et seulement pour les
fichiers sensibles ; en mode `lance`, rien ne change ici.

Fichiers de la barrière touchés :

- `.claude/agents/chef-de-projet.md` (retiré) et `.claude/agents/relecteur.md` (ajouté) ;
- `.claude/agents/backend-senior.md`, `.claude/agents/interface-senior.md`,
  `.claude/agents/equilibrage.md`, `.claude/agents/tests-qualite.md` et
  `.claude/agents/memoire-ancien-jeu.md` (un auteur rend la main, la revue relit) ;
- `.claude/skills/revue/SKILL.md` (le skill, qui entre dans la barrière : décision 8) ;
- `docs/regles/README.md` et `docs/regles/communes.md` (qui relit, C-14 ; `.claude/skills` dans
  C-02), et `docs/regles/pieges.md` (ce que la relecture suivante vérifie) ;
- `scripts/regles/gardien.cjs` (le message du verrou, et HEAD noté avant les contrôles) ;
- `scripts/regles/controles/depot.cjs` (`.claude/skills` dans la barrière) ;
- `scripts/regles/regles.test.cjs` (les chemins d'exemple de ses essais, l'essai de la barrière,
  l'essai de HEAD qui bouge pendant les contrôles).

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
   (duplication, placement, rustine) ; migrations SQL ; interface et charte ; équilibre et
   saison ; et le skill natif `code-review`. Les axes citent les règles du livre par leur numéro.
2. **Chaque point est contre-vérifié** par un relecteur neuf, qui ne peut le rejeter que pour
   preuve fausse, état impossible, décision déjà tranchée ou simple préférence. Seuls les points
   avérés arrivent à l'auteur.
3. **La liste est gelée** après le premier passage. Les relectures suivantes ne vérifient que ses
   points, sur ce qui a changé, avec deux essais par point. Un correctif raté rouvre son point ;
   il n'en crée pas de nouveau. Les fichiers croisés et sortis sont confiés à un relecteur. Du
   code ajouté qu'aucun point ne demande repasse par une relecture complète, limitée à ces lignes,
   et forme un nouveau tour gelé. Un désaccord de l'auteur sur un point avéré revient au
   propriétaire : le livre reste inflexible. S'il répond « corriger », le point est rouvert ;
   « garder », il est tranché, sa réponse citée mot pour mot, avec un ADR s'il écarte une règle.
4. **Un agent `relecteur`** en lecture seule (`.claude/agents/relecteur.md`) remplace
   `chef-de-projet`, retiré. Celui qui orchestre la revue n'est jamais l'auteur du changement :
   un agent auteur rend la main, il ne lance pas `/revue`. Les relecteurs ne lancent ni
   `pnpm check` ni les tests ; seule la clôture les relance, par `pnpm gardien bon`.
5. **Le verrou reste.** À la clôture d'une revue vers `main`, `pnpm gardien bon "…"`
   relance tous les contrôles et inscrit le verdict. Sans lui, le crochet refuse le push et la CI
   ne met rien en ligne (C-14, ADR 0119, 0127). Le mot « gardien » désigne désormais la revue : il
   reste dans les commandes et dans les règles.
6. **Adapté, pas recopié.** Ce qui vient de l'autre projet et ne vaut pas ici est retiré : `gh` et
   les PR (absents de ce poste : la revue porte sur une branche, son récap est écrit dans le
   dossier d'état `revues/` du dépôt local, hors de GitHub), les règles de son jeu, ses chemins, et
   l'outil de recherche de doublons qu'il utilisait.
7. **Le verrou se resserre.** `pnpm gardien bon` et `pnpm gardien reporte` notent HEAD avant de
   lancer les contrôles, et refusent d'inscrire le verdict si HEAD a changé pendant qu'ils
   tournaient : un commit fait pendant ces minutes n'a été ni relu ni contrôlé. Le défaut existait
   avant cette décision ; la revue réutilise ce verrou, elle le ferme.
8. **La revue entre dans la barrière.** Affaiblir le skill reviendrait à affaiblir la revue :
   `.claude/skills` rejoint les fichiers de la barrière (C-02), dans la liste `GARDE_FOUS` de
   `scripts/regles/controles/depot.cjs`, dans C-02 et dans l'essai de la barrière.
9. **Ce que deviennent les ADR 0126 et 0133.** ADR 0126, décision 2 : gardée. La passe 4 prend
   ses trois listes (`pnpm gardien depuis <commit relu>`) ; sa décision 3 (vérifier les points
   bloquants) devient : vérifier tous les points de la liste gelée. ADR 0133, décision 4 :
   reprise. La passe 3 marque « piège nouveau » un point bloquant dont la règle n'est pas dans
   `docs/regles/pieges.md`. Sa décision 5 (« il relit toujours tout ») vaut pour le premier
   passage ; ensuite, la liste gelée.

## Conséquences

- Le premier passage d'une revue peut coûter plus qu'un passage du gardien (plusieurs relecteurs
  et une contre-vérification par point). Le gain attendu vient des tours suivants. Le coût est
  mesuré sur la première revue complète et noté ici.
- Les ADR passés qui parlent de `chef-de-projet` restent tels quels : ils racontent l'histoire.
- `docs/regles/pieges.md` garde sa méthode : l'auteur attaque son propre travail avant la revue.
- Hors du dépôt, le poste doit suivre à la fusion : le `CLAUDE.md` du poste (sa règle 6 parle
  encore de `chef-de-projet`), et le lien `.claude/agents` du poste, qui vise des
  fichiers figés ; il n'y a pas encore de lien vers `.claude/skills`.
