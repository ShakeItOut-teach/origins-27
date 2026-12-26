# ADR 0212 — La charte rangée : une page toujours lue, cinq annexes

Date : 2026-12-26 · État : accepté par le propriétaire (26/12/2026) ; la façon de le faire est un choix
de Claude. Complète la règle F-14.

Fichiers de la barrière touchés :

- `scripts/regles` : le contrôle de la charte (`scripts/regles/controles/charte.cjs`), son branchement
  (`scripts/regles/controles.cjs`, `scripts/regles/index.cjs`) et ses essais
  (`scripts/regles/charte.test.cjs`) ;
- `docs/regles/interface.md` (dossier `docs/regles`) : la règle F-14 ;
- `package.json` : les essais ajoutés à `pnpm regles:essais` ;
- `.claude/agents/interface-senior.md`, `.claude/skills/revue/SKILL.md`, `CLAUDE.md` et
  `packages/client/CLAUDE.md` : ce qu'il faut lire.

## Contexte

C'est le second temps de la demande de l'ADR 0210. Le 26/12/2026, la charte comptait environ
14 300 mots (tableaux compris, sans leurs traits), et 178 commits l'avaient touchée depuis le 19/12.
Un agent la lisait en entier avant de toucher au moindre bouton. Claude a posé trois questions :

1. la ranger en une page toujours lue et des pages à part, quand aucun chantier d'écran n'est ouvert ;
2. garder les phrases exactes du propriétaire seulement dans les décisions ;
3. fixer une limite de 6 500 mots, vérifiée par la machine.

Le propriétaire a répondu, mot pour mot :

> « Oui aux trois »

## Décision

1. **`docs/identite/charte.md` est la page toujours lue.** Elle garde ses treize parties, leurs numéros
   et leurs titres (des ADR et le code les citent), et les soixante règles G-01 à G-60, chacune avec
   toutes ses exceptions.
2. **Cinq annexes, lues selon le travail** : `charte-ecrans.md`, `charte-dessin.md`,
   `charte-mouvement-son.md`, `charte-presentation.md`, `charte-controles.md`. La charte dit en tête
   laquelle ouvrir. Leur contenu a été déplacé, pas effacé. Deux morceaux de règle y vivent, et la règle
   les nomme : les tailles propres à un écran (G-05) et la table « événement → son » (G-22).
3. **Une phrase du propriétaire s'écrit dans un ADR, pas dans la charte.** La charte dit la règle,
   « propriétaire » et le numéro. « Choix de Claude, à confirmer » reste écrit dans la charte.
4. **6 500 mots au plus** pour la page principale. Au-delà, `pnpm regles` refuse : on déplace un détail
   dans une annexe, on n'efface pas. Les annexes n'ont pas de limite. La machine contrôle aussi que
   chaque règle de G-01 à G-60 est écrite une fois dans la charte et une fois dans ses contrôles, et que
   chaque annexe existe et est nommée.

## Phrases du propriétaire qui n'étaient que dans la charte

- Le 27/11/2026, pour que tout geste ait une réponse (partie 8) : « la vie et les retours ».
- Le 26/11/2026, pour garder le relief des dessins sur la planche noire : « c'est mieux ».

Du même jour, 26/11/2026, sans phrase citée : un pictogramme dit ce que fait la chose, et le coffre est
un champignon.

## Ce qui était faux et a été corrigé

| Passage                                                                       | Ce qui est vrai                                                             |
| ----------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Partie 8 : « la victoire seule » dépasse une seconde                          | La fête d'un héros aussi (G-55, ADR 0166)                                   |
| Partie 10 : jamais une information par la couleur seule, sans exception       | Une exception : les Récits et le rapport de combat (G-57, ADR 0177)         |
| Partie 3 : l'exception ne citait que les Récits                               | Les Récits et le rapport de combat (ADR 0177)                               |
| Partie 7 : « les quinze organites »                                           | Douze dans le jeu, trois sortis (ADR 0135, 0201)                            |
| G-22 : « aujourd'hui : 20 » événements muets                                  | 22 le 26/12/2026 ; la charte n'écrit plus de nombre, il change avec le code |
| G-04, G-05, G-42, G-43, G-44 : contrôle « à construire » ; G-29 : « Gardien » | Des essais en tiennent déjà une part (`charte-controles.md`)                |

## Avant et après

Compté en mots, comme le fait le contrôle.

| Partie                                | Avant     | Après    | Où est le reste                                                      |
| ------------------------------------- | --------- | -------- | -------------------------------------------------------------------- |
| Le début                              | 116       | 183      | —                                                                    |
| 1. L'idée, en une phrase              | 114       | 114      | —                                                                    |
| 2. Ce qu'on ne fait plus              | 98        | 94       | —                                                                    |
| 3. Couleurs                           | 491       | 465      | `charte-dessin.md`                                                   |
| 4. Typographie                        | 135       | 107      | G-39 à G-43                                                          |
| 5. Espacements, filets, formes        | 119       | 24       | G-44 à G-49                                                          |
| 6. Composants                         | 1116      | 218      | `charte-ecrans.md`, G-10                                             |
| 7. Illustration : le monde gravé      | 3613      | 151      | `charte-dessin.md`, `charte-ecrans.md`                               |
| 8. Mouvement                          | 1115      | 124      | `charte-mouvement-son.md`, G-55                                      |
| 9. Ton des textes                     | 104       | 87       | G-14, G-31 à G-38                                                    |
| 10. Accessibilité                     | 80        | 44       | G-48, G-53, G-56 à G-58                                              |
| 11. Où sont les choses                | 316       | 26       | `charte-controles.md`                                                |
| 12. Présenter le jeu                  | 503       | 40       | `charte-presentation.md`                                             |
| 13. Les règles strictes (G-01 à G-60) | 6444      | 4696     | `charte-controles.md`, `charte-ecrans.md`, `charte-mouvement-son.md` |
| **Total**                             | **14364** | **6373** |                                                                      |

Les règles, une par une (avant → après, contrôle compris) :

| Règle | Mots      | Règle | Mots      | Règle | Mots      | Règle | Mots      |
| ----- | --------- | ----- | --------- | ----- | --------- | ----- | --------- |
| G-01  | 144 → 129 | G-16  | 82 → 82   | G-31  | 27 → 14   | G-46  | 77 → 71   |
| G-02  | 102 → 75  | G-17  | 187 → 155 | G-32  | 141 → 114 | G-47  | 35 → 35   |
| G-03  | 61 → 56   | G-18  | 36 → 36   | G-33  | 68 → 50   | G-48  | 18 → 18   |
| G-04  | 143 → 101 | G-19  | 141 → 140 | G-34  | 306 → 233 | G-49  | 41 → 37   |
| G-05  | 420 → 128 | G-20  | 26 → 26   | G-35  | 198 → 99  | G-50  | 21 → 25   |
| G-06  | 327 → 265 | G-21  | 65 → 54   | G-36  | 18 → 18   | G-51  | 79 → 79   |
| G-07  | 333 → 266 | G-22  | 258 → 96  | G-37  | 48 → 34   | G-52  | 29 → 21   |
| G-08  | 109 → 95  | G-23  | 73 → 55   | G-38  | 14 → 14   | G-53  | 129 → 65  |
| G-09  | 47 → 42   | G-24  | 54 → 34   | G-39  | 99 → 77   | G-54  | 195 → 163 |
| G-10  | 174 → 140 | G-25  | 28 → 28   | G-40  | 88 → 69   | G-55  | 69 → 61   |
| G-11  | 47 → 39   | G-26  | 43 → 32   | G-41  | 80 → 55   | G-56  | 25 → 18   |
| G-12  | 45 → 45   | G-27  | 72 → 70   | G-42  | 23 → 23   | G-57  | 46 → 42   |
| G-13  | 94 → 77   | G-28  | 61 → 57   | G-43  | 26 → 26   | G-58  | 17 → 17   |
| G-14  | 103 → 54  | G-29  | 58 → 61   | G-44  | 19 → 19   | G-59  | 239 → 134 |
| G-15  | 31 → 31   | G-30  | 139 → 108 | G-45  | 62 → 60   | G-60  | 440 → 266 |

## Conséquences

- Le risque : un agent qui oublie d'ouvrir l'annexe. La charte la nomme en tête, dans chaque partie
  concernée et dans les deux règles qui en dépendent ; la revue lit aussi l'annexe de l'écran relu.
- Aucune règle n'a changé de sens. Rien ne change dans le jeu.
