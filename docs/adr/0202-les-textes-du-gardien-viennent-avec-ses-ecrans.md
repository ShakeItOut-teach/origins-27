# ADR 0202 — Les textes du gardien viennent avec ses écrans

Date : 2026-12-25 · État : proposé par l'agent `interface-senior`. **Choix de Claude, à confirmer** : le propriétaire
n'a rien décidé ici, et rien ne change à l'écran. Applique la règle F-15 ; prolonge l'ADR 0183 (points 3 et 4).
Remplace en partie l'ADR 0183 (point 3 : le nom d'un geste compté n'est plus dans les tables communes ; celui de
l'entrée du menu y reste).
Branche `textes-a-la-demande`, partie de `prochaine-version`.

Changé en partie par l'ADR 0245 (28/12/2026) : au point 3, un texte du gardien se lit dans sa propre table,
tout autre par `translate` ; et ces textes ne sont pas entrés dans les fichiers par langue, ils viennent
toujours dans les deux langues, avec leurs écrans.

## Contexte

Le premier chargement pesait 374,5 Ko de code pour un plafond de 375 (`scripts/regles/budgets.json`). Chaque joueur
y recevait, dans les deux langues, les textes que seul un gardien lit : le nom de chaque geste compté, les
statistiques et l'écran « Triche ». Cette liste grandit à chaque nouveauté mesurée (C-17).

Chaque clé a été suivie jusqu'à ses lecteurs :

| Famille     | Clés | Lue au premier chargement                                             |
| ----------- | ---- | --------------------------------------------------------------------- |
| `gesture.*` | 223  | aucune : le code n'y porte que le nom des clés                        |
| `stats.*`   | 93   | `stats.percent`, le « 12 % » de toutes les fiches                     |
| `cheat.*`   | 50   | aucune, mais `cheat.entry` nomme l'entrée du menu, hors de ses écrans |

S'y ajoutent sept noms que seuls ses relevés lisent : ceux des onglets et rubriques retirés (`tab.heroes`, `tab.more`,
`rub.quests`, `rub.team`, `rub.companion`), du tuto du compagnon (`tuto.Companion.title`) et de la figure « Sa cellule »
(`portrait.cell`). Les autres noms d'onglets, de tutos et de figures servent aussi au jeu et restent communs.

_Depuis l'ADR 0193, la fiche d'un joueur lit « Sa cellule » à voix haute : `portrait.cell` est revenue dans les tables
communes, et il reste six noms gardés au gardien._

## Décision

1. **`data` a une entrée de plus, `@o27/data/guard`** (`guard.ts`), comme `@o27/data/updates` et `@o27/data/legal`.
   Elle porte 371 clés dans chaque langue à sa création, rangées en trois fichiers : `i18n/<langue>/guard-gestures.ts`,
   `guard-stats.ts` et `guard-cheat.ts`. Aucun mot n'a changé.
2. **Deux clés de ces trois familles restent dans les tables communes** : `stats.percent` et `cheat.entry`.
3. **Les écrans du gardien lisent par `guardScreenText`** (`game/guardText.ts`). C'est le choix de texte de `translate`
   (`pickText`, mêmes langues, même mode de mots), sur les textes communs et ceux du gardien réunis. `translate`
   refuse désormais une clé du gardien à la compilation : un écran du jeu ne peut pas en afficher une par erreur.
4. **Les phrases de « Triche »** quittent `game/cheat.ts`, que le premier chargement porte, pour `game/cheat-text.ts`.
5. **Les textes arrivent avec l'écran, jamais après.** « Statistiques » et « Triche » passaient déjà par
   `ui/OnDemand.tsx` : l'écran ne se montre qu'une fois ses textes là. L'attente, « Cette planche n'est pas arrivée » et
   « Réessayer » sont écrits avec des textes communs (F-05). Les deux langues viennent ensemble : en changer ne
   demande rien au réseau.

## Ajouter un texte

Un geste nouveau se nomme dans `guard-gestures.ts`, un chiffre du gardien dans `guard-stats.ts`, en français et en
anglais. `data.test.ts` refuse une clé `gesture.*`, `stats.*` ou `cheat.*` de plus dans les tables communes, et le
compilateur refuse la plupart des gestes comptés sans nom ; `guardText.test.ts` refuse les autres (`help…`, `tab…`,
`rub…`). Une branche qui en ajoutait ailleurs déplace ses lignes en se mettant à jour.

## Contrôles

- Mêmes clés dans les deux langues, aucun texte vide, aucune clé dans deux recueils : `data.test.ts` et
  `i18n-modules.test.ts`. La voix de la charte, le nom des organites et la promesse des coffres lisent aussi ces textes.
- `firstLoad.test.ts` échoue si ces textes ou leurs lecteurs reviennent au premier chargement.
- `guardText.test.ts` dessine un par un, dans les deux langues, chaque geste compté, chaque nombre de sorties et chaque
  choix de portrait : une ligne exactement, sans clé brute ni nom vide. Il garde aussi les six noms hors des tables communes.

## Mesure

`pnpm build` puis `pnpm poids` : code du premier chargement de **374,5 à 362,9 Ko** (plafond 375, inchangé), styles
inchangés à 19,0 Ko. Le premier écran du gardien ouvert reçoit 11 Ko de plus, une fois.

## Écarté

- **Ne charger que la langue du joueur** : le propriétaire l'a déjà accepté, dans son propre chantier (ADR 0152,
  décision 8). Le gain sera bien plus grand, mais tout le jeu devra savoir attendre une langue. Ces textes-ci y entreront
  comme les autres.
- **Un envoi pour les statistiques, un autre pour « Triche »** : « Triche » pèse 1,6 Ko, pour un second mécanisme.
- **Sortir aussi `stats.percent` et `cheat.entry`** en les renommant : quelques octets, et des clés connues perdues.
- **Les autres familles que seuls des écrans à la demande lisent**, dans cette branche : une idée par changement
  (C-13). Les plus lourdes, mesurées sur les textes seuls : `hero.*` 3,0 Ko, `battle.*` 2,4, `cut.*` 1,6, `tournament.*` 1,4,
  `state.*` 1,4, `label.*` 1,3, `centro.*` 1,1.
