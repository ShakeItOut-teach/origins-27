# ADR 0183 — « Ma partie » et « Nouveautés » se chargent à leur ouverture

Date : 2026-12-24 · État : proposé par l'agent `interface-senior`. Applique la règle F-15 ; suit
l'ADR 0173 (une seconde entrée de paquet) et prépare le chantier de l'ADR 0152, décision 8 (les
textes hors du premier chargement). Aucune décision du propriétaire n'est changée.

## Contexte

Le premier chargement pesait 374,1 Ko de code pour un plafond de 375 (F-15,
`scripts/regles/budgets.json`). La fiche « Ma partie » y entrait en entier, avec ses écrans (son,
zoom, notifications, règles, suppression) et la page « Nouveautés », dont la liste et les textes
grandissent à chaque mise à jour. Un joueur ouvre cette fiche rarement.

## Décision

1. **`ui/AccountSheet.tsx` passe par `ui/LazyAccountSheet.tsx`** et `ui/OnDemand.tsx`, en mode fiche, comme
   le rapport de combat (`ui/LazyBattleSheet.tsx`) ; pas par `ui/OnDemandViews.tsx`, dont la fiche se sert
   déjà pour les statistiques, la triche et l'avis : ce serait un cycle. Le jeu ne montre rien
   pendant l'attente, la panne s'ouvre en fiche avec « Réessayer » puis « Recharger », et sa
   fermeture ferme aussi la demande (F-05, F-12). Le jeu et l'écran de la saison close passent par la
   même porte.
2. **« Nouveautés » vient avec « Ma partie », dans le même morceau.** On n'y entre que par cette fiche :
   un second morceau ajouterait une attente et un saut d'affichage à chaque ouverture.
3. **`data` a une seconde entrée, `@o27/data/updates`** : la liste des notes, son schéma et leurs textes
   (`update.*`, dans les deux langues et dans les deux modes de mots). Par l'entrée commune, le schéma lu
   au démarrage ramenait la liste au premier chargement. Une clé `update.*` n'est donc plus dans `fr` ni
   `en` : une note s'ajoute toujours aux mêmes fichiers (`updates.ts`, `i18n/fr/updates.ts`,
   `i18n/en/updates.ts`), et son vrai terme, s'il en faut un, dans `i18n/updates-science.ts`. Le nom de
   l'entrée du menu et celui du geste compté restent dans les tables communes.
4. **Les textes des règles et de la confidentialité** (`legal.*`) sont rangés à part
   (`i18n/legal.ts`), comme ceux du lien et du déménagement.

Les contrôles de `data` (voix de la charte, noms des organites, clés identiques, clé écrite dans un seul
module) lisent ces textes comme avant.

## Conséquences

- Premier chargement : code de 374,1 à 367,3 Ko (plafond 375), styles de 18,6 à 18,1 Ko (plafond 20).
  Le plafond ne bouge pas.
- « Nouveautés » n'a pas de pastille aujourd'hui, donc rien d'elle n'est à connaître au démarrage. Une
  pastille, si elle venait, lirait une date rangée dans l'entrée commune, pas `@o27/data/updates`.
- `packages/client/src/firstLoad.test.ts` suit les imports depuis `main.tsx` et échoue si la fiche, un de
  ses écrans ou les notes reviennent dans le premier chargement.
- La fiche garde son comportement au clavier d'avant : elle ne passe pas encore par `ui/Dialog.tsx`, Échap
  ne la ferme pas (écart à F-12 plus ancien que ce changement, à traiter à part).
