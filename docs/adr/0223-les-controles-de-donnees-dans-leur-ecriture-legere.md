# ADR 0223 — Les contrôles de données dans l'écriture légère de zod

Date : 2026-12-27 · État : proposé par l'agent `interface-senior`. **Choix de Claude, à confirmer** : le propriétaire
n'a rien décidé ici, et rien ne change à l'écran. Applique la règle F-15 ; prolonge l'ADR 0010 (zod reste la seule
bibliothèque de `data`, à la même version).
Branche `demarrage-allege`, partie de `prochaine-version` (ab328ec8).

## Contexte

Le code du premier chargement pesait 374,5 Ko pour un plafond de 375 (`scripts/regles/budgets.json`). Trois branches
attendent d'entrer (`finir-avec-accelerateurs`, `film-iphone`, `partie-effacee`) : réunies, elles dépassent.

Mesuré fichier par fichier d'après les cartes de source de la construction, compressé :

| Ce que le premier chargement porte    | Ko   |
| ------------------------------------- | ---- |
| `client` (écrans, magasin, dessins)   | 125  |
| les textes, dans les deux langues     | 70   |
| React                                 | 60   |
| `core`                                | 60   |
| **zod**                               | 24,3 |
| les chiffres et les schémas de `data` | 21,5 |
| la colle entre les morceaux           | 13   |

zod y entrait par son écriture complète, `import { z } from "zod"`. Chaque schéma y porte toutes ses méthodes, donc le
navigateur reçoit aussi ce que le jeu n'appelle jamais : la traduction en « JSON Schema » (5,2 Ko à elle seule), tous
les formats de texte, les messages d'erreur en anglais.

## Décision

1. **`data` importe `zod/mini`**, l'autre entrée de la même bibliothèque, à la même version. Aucune dépendance n'est
   ajoutée. Les réponses sont les mêmes ; `zod/mini` lit les objets sans les compiler (`$ZodObject` au lieu de
   `$ZodObjectJIT`), quelques microsecondes de plus par ordre, et l'écriture change : `z.number().int().min(1).max(9)` devient
   `z.int().check(z.gte(1), z.lte(9))`, `x.optional()` devient `z.optional(x)`. Ne part chez le joueur que ce qui est écrit.
2. **Tous les fichiers de `data` changent ensemble.** Un seul resté sur l'écriture complète ramènerait les deux.
3. **Rien d'autre ne bouge** : mêmes noms, mêmes types, mêmes bornes, mêmes données. Rien ne passe à la demande, donc aucun
   écran n'attend et aucune panne nouvelle n'existe (F-05).

## Ce que cela change

- **Le serveur** reçoit les mêmes schémas par `data`. Il accepte et refuse les mêmes ordres.
- **Le message d'une donnée refusée** : l'écriture légère n'apporte pas les phrases anglaises de zod. Une donnée
  d'équilibrage invalide échoue toujours, avec le chemin fautif, le code et ce qui était attendu, et nos propres messages en
  français ; la phrase générale devient « Invalid input ». Aucun écran ni aucune réponse du serveur ne lit ces phrases.
- **Écrire un schéma** : une borne se met dans `.check(…)`, un nombre entier s'écrit `z.int()`. L'ancienne écriture
  (`.min`, `.optional`…) est refusée à la compilation.

## Contrôles

- `firstLoad.test.ts` suit les imports depuis `main.tsx` et depuis chaque entrée de `data` : il échoue si l'un d'eux importe
  `zod` au lieu de `zod/mini`.
- Les essais de `data`, `core` et `server` passent sans changement, sauf deux lignes d'un essai du serveur qui appelaient
  `.array()`, une méthode de l'écriture complète.
- Une fois, hors du dépôt : les 59 schémas d'avant et d'après comparés sur 825 370 valeurs, justes, au bord, abîmées
  (champ en trop, absent, de mauvais type, `NaN`, infini). 215 775 acceptées, aucun écart : même réponse, même valeur rendue,
  mêmes codes d'erreur aux mêmes endroits.

## Mesure

`pnpm build` puis `pnpm poids` : code du premier chargement de **374,5 à 358,5 Ko** (plafond 375, inchangé), styles
inchangés à 19,5 Ko. zod passe de 24,3 à 9,8 Ko ; le reste vient des appels, plus courts une fois réduits.

## Écarté

- **Ne plus contrôler les données au démarrage** (les essais le font déjà) : une donnée invalide pourrait alors atteindre un
  joueur, contre l'ADR 0010, et zod resterait de toute façon, pour lire ce que le serveur envoie.
- **Sortir une famille de textes de plus** (ADR 0202) : `hero.*` 3,8 Ko, `battle.*` 3,0, `alliance.*` 2,3, `state.*` 2,3,
  `cut.*` 2,1, `label.*` 2,0, `tournament.*` 1,9, compressés à part. Chacune touche de six à une trentaine de fichiers, pour moins.
- **Ne charger que la langue du joueur** : accepté par le propriétaire, dans son propre chantier (ADR 0152, décision 8).
