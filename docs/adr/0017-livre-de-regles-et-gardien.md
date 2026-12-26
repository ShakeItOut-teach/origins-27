# ADR 0017 — Un livre de règles, un gardien, une barrière automatique

Date : 2026-11-29 · État : acceptée (demandée par le propriétaire le 29/11/2026)

Remplacé en partie par l'ADR 0148 (20/12/2026) : la revue `/revue` et ses relecteurs remplacent le
gardien `chef-de-projet` (décision 2) ; le livre de règles, la barrière et le verrou restent.

## Contexte

Le propriétaire veut un jeu qui puisse accueillir des millions de joueurs et durer : « il faut
que ce soit carré ». Tout le code est écrit par des agents. Jusqu'ici, les exigences étaient
dispersées (les `CLAUDE.md`, les rôles, les ADR), plusieurs n'étaient contrôlées par personne,
et rien n'empêchait un changement de sortir sans relecture. Une relecture complète du code
(29/11/2026) a trouvé 176 écarts, dont 15 graves.

## Décision

1. **Un livre de règles** dans `docs/regles/` : trois cahiers (communes `C`, serveur et moteur
   `B`, interface `F`). Chaque règle a un numéro fixe, sa raison et son contrôle : « Machine »
   ou « Gardien ». Les règles sont inflexibles ; on ne les contourne pas, on les change par un ADR.
2. **Trois rôles** dans `.claude/agents/` : `backend-senior` tient le cahier `B`,
   `interface-senior` le cahier `F`, et `chef-de-projet` — le gardien — relit en entier tout
   changement et rend un verdict. Il n'écrit pas de code. L'auteur d'un changement ne le
   déclare jamais bon à sortir.
3. **Une barrière automatique**, `pnpm regles`, ajoutée à `pnpm check` et à la CI. Elle mesure
   la taille et la complexité du code, les droits de la base, les textes et les couleurs en dur,
   les secrets, les migrations retouchées, les contrôles affaiblis, et refuse qu'on touche à la
   barrière elle-même sans ADR.
4. **Le verdict du gardien est un commit** : `pnpm gardien bon` relance tous les contrôles puis
   inscrit un commit vide qui nomme l'empreinte exacte de ce qui a été relu. Un crochet refuse
   un push vers `main` sans ce verdict ; la CI refuse de mettre en ligne sans lui. Tout commit
   ajouté après le verdict l'annule.
5. **La dette est comptée et ne peut que baisser.** Les écarts d'avant les règles sont dans deux
   registres (`eslint-suppressions.json`, `docs/regles/dette.json`). Un écart nouveau est
   refusé ; un écart corrigé doit sortir du registre ; un registre ne grossit jamais. Les
   contrôles « Machine » pas encore construits sont listés dans le même registre.
6. **Des planchers de couverture** des tests (`core` 95 %, `server`, `data`, `bots` 90 %,
   logique du client 85 %) et **un budget de poids** du premier chargement (`pnpm poids`).

Outils ajoutés, pour le développement seulement (rien n'est envoyé aux joueurs) :

- `eslint-plugin-react-hooks` : les règles des hooks React, la première source de bugs
  d'interface difficiles à reproduire ;
- `@vitest/coverage-v8` : la mesure de couverture, à la même version que Vitest.

`eslint-plugin-jsx-a11y` n'est pas ajouté : il ne gère pas encore ESLint 10. Les règles
d'accessibilité contrôlables sont écrites directement dans `eslint.config.js`.

## Les fichiers de la barrière

Les toucher, c'est changer une règle : il faut un ADR nouveau qui les nomme (`C-02`). Cet ADR
crée ou modifie : `docs/regles`, `scripts/regles`, `.claude/agents`, `.github/workflows`,
`eslint.config.js`, `vitest.config.ts`, `lefthook.yml`, et les commandes de `package.json`
(`regles`, `regles:essais`, `dette`, `gardien`, `poids`, `test`, `check`). Sont aussi gardés,
sans être touchés ici : les `tsconfig`, `.dependency-cruiser.cjs`, `commitlint.config.js`,
`.prettierrc.json`, `.prettierignore`, `.nvmrc`, `pnpm-workspace.yaml`, et `pnpm-lock.yaml`
quand il change seul.

## Pourquoi

- Une règle que personne ne contrôle n'est pas une règle. Ce qu'une machine peut vérifier, elle
  le vérifie ; le reste a un relecteur nommé, qui n'est pas l'auteur.
- On ne peut pas remettre 30 000 lignes aux règles en un seul changement sans risque pour les
  joueurs. Le registre de dette permet de poser la barrière tout de suite — plus rien de neuf
  n'entre — et de corriger l'existant par petits changements sûrs.
- Le verdict porte sur une empreinte : on ne peut pas faire relire une chose et en sortir une
  autre.

## Conséquences

- `pnpm check` dure plus longtemps (mesure de couverture, contrôles des règles).
- Chaque changement demande une relecture par le gardien avant d'arriver sur `main`.
- Changer une règle, un plafond, la configuration du lint, des tests ou de la CI demande un ADR
  dans le même changement.
- Le verdict est une discipline tenue par les agents et vérifiée par la machine ; il ne protège
  pas contre quelqu'un qui écrirait un faux verdict à la main. Un relecteur indépendant lancé
  par la CI elle-même fermerait ce dernier trou : il demande un service payant, donc l'accord
  du propriétaire (ADR 0002).
- L'ADR 0006 disait que les rivaux simulés jouent par ordres, comme des robots. Ce n'est pas ce
  que fait le code : ce sont des courbes calculées par `core`. La règle `B-26` dit ce qui est.
