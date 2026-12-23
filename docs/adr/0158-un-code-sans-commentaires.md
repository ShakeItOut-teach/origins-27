# ADR 0158 — Décision du propriétaire : un code sans commentaires

Date : 2026-12-22 · État : Accepté par le propriétaire (22/12/2026). Il réécrit la règle `C-04`
et ajoute son contrôle automatique. Le nettoyage du code existant viendra plus tard, paquet par
paquet, dans d'autres branches.

Fichiers de la barrière touchés :

- `docs/regles/communes.md` (`C-04`, et `C-02` pour la porte de la dette),
  `docs/regles/README.md` (la porte, ce que la machine ne garantit pas), `docs/regles/pieges.md`
  et `docs/regles/dette.json` (la dette `C-04/commentaire`) ; `CLAUDE.md` à la racine ;
- `scripts/regles` : le contrôle `scripts/regles/controles/commentaires.cjs`, ses essais
  `scripts/regles/commentaires.test.cjs`, son branchement (`scripts/regles/controles.cjs`,
  `scripts/regles/index.cjs`) ; un seul lecteur de SQL (`scripts/regles/controles/sql.cjs`), un
  seul lecteur de CSS (`scripts/regles/controles/css.cjs`, lu par
  `scripts/regles/controles/styles.cjs`), une seule analyse de TypeScript
  (`scripts/regles/mesures.cjs`) ; la porte de la dette (`scripts/regles/controles/dette.cjs`,
  `scripts/regles/controles/depot.cjs`), et le code lu par `controlesAffaiblis` (C-01, C-02,
  C-04), étendu aux `.sql` ; leurs essais (`scripts/regles/regles.test.cjs`,
  `scripts/regles/contournements.test.cjs`) ;
- `package.json` : la commande `regles:essais` lance le nouveau fichier d'essais ;
- `.claude/skills/revue/SKILL.md` : un relecteur ne demande jamais d'ajouter un commentaire.

## Ce que le propriétaire a dit

Son message, le 22/12/2026, mot pour mot :

> « Dans le code. Y a t'il des commentaires à lire par les agents autre que le code ? C'est une
> pollution inutile qu'il faut éliminer pour n'avoir que des décisions et du code pure. Les
> documents de cadrage sont là pour les commentaires »

La session qui coordonne lui a ensuite posé la question, mot pour mot : « Validez-vous ce plan en
trois étapes, avec la suppression des renvois et la même règle pour les tests ? » Il a demandé si
cela accélérerait le travail des agents. On lui a répondu que les commentaires font 18 % du
volume du code, et qu'un commentaire devenu faux fait un point de revue. La question lui a été
reposée, mot pour mot : « Validez-vous ce plan en trois étapes : la page de décision et la règle
C-04 réécrite, le contrôle automatique, puis le nettoyage après l'icône ? »

Sa réponse, mot pour mot : « Oui validé ».

Le plan qu'il a validé, écrit par la session qui coordonne :

1. Cette page de décision, et la règle `C-04` réécrite : plus aucun commentaire dans le code. Le
   « pourquoi » va dans les ADR et les spécifications. Les renvois d'une ligne (« voir ADR
   0155 », « F-21 ») sont supprimés aussi. Les tests suivent la même règle. Seules restent
   permises les consignes adressées aux outils, qui sont des ordres pour la machine et non des
   explications.
2. Un contrôle machine qui refuse tout commentaire nouveau.
3. Le nettoyage, paquet par paquet, après l'icône.

Ce qui n'est pas entre guillemets ou dans ce plan n'est pas de lui : c'est la façon dont la
machine l'applique, **choix de Claude, pas du propriétaire**.

## Décision

1. **Aucun commentaire dans le code** : `.ts`, `.tsx`, `.mts`, `.cts`, `.js`, `.jsx`, `.cjs`,
   `.mjs`, `.css` et `.sql` de `packages/`, `scripts/` et `supabase/`, tests compris. Le
   « pourquoi » va dans un ADR (`docs/adr`) ou une spécification (`docs/specs`) ; le code ne les
   cite pas.
2. **Seules exceptions, une liste fermée de consignes d'outils.** Mesurée le 22/12/2026 par
   `git grep` sur tout le périmètre :
   - `/// <reference types|path|lib="…" />`, la consigne de TypeScript qui charge des types.
     Une seule aujourd'hui : `packages/client/src/vite-env.d.ts` (les types de Vite).
   - La ligne `#!` en tête d'un script, qui dit au système quel programme le lance : le
     langage ne la compte pas comme un commentaire. Aucune dans le périmètre aujourd'hui : la
     seule du dépôt est en tête de `supabase/operations/remise-a-zero.sh`, hors périmètre.

   Les autres consignes d'outils restent interdites par `C-01` et `C-02` (`eslint-disable`,
   `@ts-expect-error`, `@ts-ignore`, `@ts-nocheck`, `prettier-ignore`, `v8 ignore`…) : aucune
   n'est présente dans le code ; celles qu'on trouve dans `scripts/regles/regles.test.cjs` sont
   des textes d'essai, pas des commentaires. Ajouter une consigne à la liste demande un ADR.

3. **Le contrôle** (`pnpm regles`, choix de Claude) lit chaque fichier avec un vrai analyseur, le
   même que les autres contrôles : le compilateur TypeScript, déjà en dépendance, avec le même
   analyseur que C-03 (`mesures.cjs`), dont l'analyse est réutilisée pour les fichiers que C-03
   mesure ; la version de `main` d'un fichier modifié qui porte des commentaires est relue pour
   pointer la ligne ajoutée ; à l'ouverture d'une règle, les versions de `main` sont mesurées. Le
   lecteur de SQL de B-09 et B-10 (`scripts/regles/controles/sql.cjs`) saute les textes, les noms
   entre guillemets, les textes `E'…'` et les commentaires imbriqués ; tout texte entre dollars
   (`$$ … $$`, `$nom$ … $nom$`) est lu comme du SQL, corps de fonction ou non : un `--` dans un
   tel texte compte, et ce texte s'écrit donc entre apostrophes. Le lecteur de CSS de F-08 et F-09
   (`scripts/regles/controles/css.cjs`) saute les textes. Un `//` dans un texte, une adresse, un
   gabarit, une expression régulière ou le texte affiché d'un écran n'est pas un commentaire ; un
   commentaire en fin de ligne de code en est un. Aucune dépendance nouvelle.
4. **La mesure** (choix de Claude) : le nombre de lignes qui portent un commentaire, par
   fichier. Une ligne compte une fois, même avec deux commentaires ; un bloc de trois lignes
   compte trois. Compter des lignes plutôt que des commentaires empêche de baisser la dette en
   fusionnant trois `//` en un seul bloc.
5. **La dette** (`C-04/commentaire` dans `docs/regles/dette.json`) suit le modèle des autres :
   le compte de chaque fichier ne peut que baisser ; un fichier neuf n'a droit à rien ; un
   commentaire retiré se note par `pnpm dette`.
6. **Ouvrir la dette d'une règle nouvelle** (choix de Claude). Jusqu'ici, le registre refusait
   toute ligne absente de `main` : aucune règle nouvelle ne pouvait y entrer. Désormais, une
   seule porte, au registre `docs/regles/dette.json` seulement : une règle absente du registre
   `docs/regles/dette.json` de `main`, dont la clé entre guillemets (`"C-04/commentaire"`) n'est
   écrite dans aucun fichier de `scripts/regles/controles` de `main`, y entre si un ADR ajouté
   par le changement la nomme en entier ; chaque fichier n'y a droit qu'au compte que son
   contrôle mesure sur sa version de `main`, rien pour un fichier ajouté. Une règle déjà
   contrôlée sur `main`, avec ou sans dette, ne s'ouvre jamais. Une règle tombée à zéro ne se
   rouvre pas : sa clé est déjà écrite dans les contrôles de `main`.

## Ce qu'on a compté au départ

Le 22/12/2026, sur `main` (`e27f7cf0`) : **20 672 lignes de commentaire dans 1 385 fichiers**,
soit 11,4 % des lignes non vides du périmètre (181 631). En caractères, les commentaires
font 17,7 % du périmètre : c'est le « 18 % du volume » annoncé au propriétaire.

| Dossier           | Fichiers | Lignes | dont tests | Part des lignes non vides |
| ----------------- | -------: | -----: | ---------: | ------------------------: |
| `packages/client` |      872 | 10 337 |      1 432 |                    11,2 % |
| `packages/core`   |      203 |  4 367 |      1 032 |                    11,9 % |
| `packages/data`   |      125 |  1 768 |        135 |                    12,4 % |
| `packages/server` |       70 |  1 230 |        292 |                     9,3 % |
| `packages/bots`   |       39 |    682 |        206 |                    16,4 % |
| `scripts`         |       38 |    687 |         46 |                     8,3 % |
| `supabase`        |       38 |  1 601 |          — |                    12,1 % |

## Ce qui pose question

- **Les migrations ne se nettoieront jamais.** `B-11` interdit de changer une migration
  fusionnée d'un octet : les 995 lignes de commentaire des 32 migrations restent en dette pour
  toujours. Le registre ne descendra donc pas à zéro sans une décision du propriétaire (les
  sortir du compte, ou les accepter). Les migrations nouvelles, elles, n'ont droit à rien.
- **Le crédit de la musique (CC BY, ADR 0076)** n'est pas un commentaire : la licence demande
  que le joueur lise l'auteur, la licence et les changements, ce que font les textes de
  `packages/data/src/i18n/*/sound.ts` et la fiche « Son », vérifiés par
  `packages/client/src/ui/SoundPanel.test.ts`. Les commentaires qui en parlent sont des
  explications et partiront au nettoyage.
- **Aucun commentaire SQL n'est lu par un outil** : pas de `comment on`, pas de marque lue par un
  contrôle. L'audit du 29/11/2026 proposait une marque `-- taille bornée : …` pour `B-13` ; elle
  n'a jamais été construite, et ce contrôle, quand il le sera, devra s'en passer.
- **Aucun fichier fabriqué** n'est dans le périmètre : ce que fabriquent les scripts (icônes,
  planches, le paquet de la fonction serveur) est soit une image, soit ignoré par Git.
- Hors périmètre, et donc encore libres : les réglages de la racine (`eslint.config.js`,
  `vitest.config.ts`, `.dependency-cruiser.cjs`, `commitlint.config.js`), les pages `.html`, les
  fichiers `.json`, `.yaml` et `.toml`, et le script `supabase/operations/remise-a-zero.sh`
  (`.sh`), qui porte des explications et un renvoi d'ADR.

## Ce que l'on risque

- Un commentaire retiré dans un fichier peut laisser sa place à un autre, dans le même fichier :
  le compte est par fichier, comme `eslint-suppressions.json`. Le gardien le voit en relisant.
- Le contrôle d'une règle neuve est reconnu à sa clé écrite entre guillemets : un contrôle qui
  fabriquerait sa clé par collage passerait pour neuf. Le gardien le voit en relisant.
- Un corps de fonction entre apostrophes est lu comme un texte : ses commentaires ne sont pas
  comptés, le gardien les voit.
- Chaque commentaire retiré demande `pnpm dette`, et deux branches qui touchent la même ligne
  du registre se gênent à la fusion.
- Un « pourquoi » qui n'est écrit nulle part est perdu : le nettoyage (étape 3) déplace dans un
  ADR ou une spécification ce qui n'y est pas encore, avant de supprimer.

## L'historique de la branche reste tel quel (point T2-6)

Deux commits de la branche mêlent un remaniement et un changement de comportement, contre la
règle C-13 (« Un remaniement et un changement de comportement ne voyagent pas dans le même
commit ») :

- `41d1cb5d` : la recherche des ADR nouveaux sortie de `index.cjs` vers `depot.cjs`
  (`textesDesAdrsNouveaux`) et le test « nommé en entier » mis en commun (`nommeEnEntier`), avec
  la porte de la dette restreinte au contrôle neuf et au compte de `main` ;
- `87570b67` : les lecteurs de SQL, de CSS et de TypeScript mis en commun (`sql.cjs`, `css.cjs`,
  `mesures.cjs`) et les identifiants renommés en anglais, avec les textes `E'…'` et les
  commentaires imbriqués lus juste, la consigne `/// <reference />` restreinte et l'écart qui
  pointe la ligne ajoutée.

La question posée au propriétaire, mot pour mot : « Pour la règle : certaines étapes enregistrées
mêlent rangement et corrections, le résultat final est juste. Je les garde telles quelles, comme
pour l'icône ? »

Sa réponse, le 23/12/2026, mot pour mot : « Oui garde-les et mets la règle en ligne ».

L'historique reste tel quel. **C'est un écart à C-13, accepté pour ces deux commits seulement** ;
la règle ne change pas pour les suivants.
