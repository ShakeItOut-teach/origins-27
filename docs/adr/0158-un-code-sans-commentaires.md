# ADR 0158 — Décision du propriétaire : un code sans commentaires

Date : 2026-12-22 · État : Accepté par le propriétaire (22/12/2026). Il réécrit la règle `C-04`
et ajoute son contrôle automatique. Le nettoyage du code existant viendra plus tard, paquet par
paquet, dans d'autres branches.

Fichiers de la barrière touchés :

- `docs/regles/communes.md` (`C-04`), `docs/regles/README.md` (ce que la machine ne garantit
  pas), `docs/regles/pieges.md` et `docs/regles/dette.json` (la dette `C-04/commentaire`) ;
- `scripts/regles` : le contrôle `scripts/regles/controles/commentaires.cjs`, ses essais
  `scripts/regles/commentaires.test.cjs`, son branchement (`controles.cjs`, `index.cjs`) et
  l'ouverture de la dette d'une règle nouvelle (`controles/dette.cjs`) ;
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
     langage ne la compte pas comme un commentaire. Aucune aujourd'hui.

   Les autres consignes d'outils restent interdites par `C-01` et `C-02` (`eslint-disable`,
   `@ts-expect-error`, `@ts-ignore`, `@ts-nocheck`, `prettier-ignore`, `v8 ignore`…) : aucune
   n'est présente dans le code ; celles qu'on trouve dans `scripts/regles/regles.test.cjs` sont
   des textes d'essai, pas des commentaires. Ajouter une consigne à la liste demande un ADR.

3. **Le contrôle** (`pnpm regles`, choix de Claude) lit chaque fichier avec un vrai analyseur :
   le compilateur TypeScript, déjà en dépendance, pour le code ; un petit lecteur pour le CSS et
   le SQL, qui saute les textes, les noms entre guillemets et les textes `E'…'`, et lit les
   corps de fonction (`$$ … $$`, `$cron$ … $cron$`) comme du SQL. Un `//` dans un texte, une
   adresse, un gabarit, une expression régulière ou le texte affiché d'un écran n'est pas un
   commentaire ; un commentaire en fin de ligne de code en est un. Aucune dépendance nouvelle.
4. **La mesure** (choix de Claude) : le nombre de lignes qui portent un commentaire, par
   fichier. Une ligne compte une fois, même avec deux commentaires ; un bloc de trois lignes
   compte trois. Compter des lignes plutôt que des commentaires empêche de baisser la dette en
   fusionnant trois `//` en un seul bloc.
5. **La dette** (`C-04/commentaire` dans `docs/regles/dette.json`) suit le modèle des autres :
   le compte de chaque fichier ne peut que baisser ; un fichier neuf n'a droit à rien ; un
   commentaire retiré se note par `pnpm dette`.
6. **Ouvrir la dette d'une règle nouvelle** (choix de Claude). Jusqu'ici, le registre refusait
   toute ligne absente de `main` : aucune règle nouvelle ne pouvait y entrer. Désormais, une
   règle **absente** du registre de `main` peut y entrer d'un bloc si un ADR nouveau du même
   changement la nomme (ici `C-04/commentaire`). Une règle déjà comptée ne se rouvre jamais :
   une ligne ajoutée ou un nombre qui monte reste refusé, ADR ou pas.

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
  fichiers `.json`, `.yaml` et `.toml`.

## Ce que l'on risque

- Un commentaire retiré dans un fichier peut laisser sa place à un autre, dans le même fichier :
  le compte est par fichier, comme `eslint-suppressions.json`. Le gardien le voit en relisant.
- Une règle dont la dette est tombée à zéro disparaît du registre : un ADR qui la nommerait
  pourrait la rouvrir. C'est une décision écrite, que le gardien relit et que le propriétaire
  accepte.
- Chaque commentaire retiré demande `pnpm dette`, et deux branches qui touchent la même ligne
  du registre se gênent à la fusion.
- Un « pourquoi » qui n'est écrit nulle part est perdu : le nettoyage (étape 3) déplace dans un
  ADR ou une spécification ce qui n'y est pas encore, avant de supprimer.
