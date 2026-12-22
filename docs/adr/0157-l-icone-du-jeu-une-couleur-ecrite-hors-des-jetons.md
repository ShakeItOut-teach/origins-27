# ADR 0157 — L'icône du jeu : les teintes de la cellule et l'eau, écrites hors des jetons

Date : 2026-12-22 · État : Accepté par le propriétaire le 22/12/2026 (branche
`icone-charte-v3`).
Change les règles G-59 (charte, partie 13) et F-08 (`docs/regles/interface.md`). Complète
l'ADR 0156 (la barre du navigateur), qui ne connaissait que deux exceptions, et l'ADR 0155
(l'icône du jeu en charte v3).

## Contexte

Ce qui n'est pas entre guillemets n'est pas de lui.

L'icône du jeu (ADR 0155) est fabriquée par `scripts/make-icons.cjs`, qui écrit quatre PNG et
`packages/client/public/icons/icon.svg`. Le script lit ses couleurs dans les jetons de
`packages/client/src/theme/tokens.css` (`--plate`, `--bone`, `--plate-madder`, `--plate-shadow`,
`--slide-water`) et n'écrit aucun code `#…`. Deux choses restent pourtant hors des jetons :

- **les trois teintes de la cellule** : comme dans le jeu (`cell/plate.ts`, `CELL_TINTS`), elles
  sont tirées de la couleur du pigment par `hsl()` (le trait, le lavis du corps, les grains de
  pigment). Le jeu les calcule pour chaque joueur ; elles n'ont pas de jeton ;
- **le dégradé de l'eau** : le jeton `--slide-water` est un dégradé ; le script le recalcule point
  par point dans les PNG, et l'écrit dans `icon.svg` comme un `radialGradient`.

`icon.svg` est une image : le navigateur l'affiche sans les feuilles de style du jeu, elle ne peut
pas lire `var(--…)`. Ses couleurs y sont donc écrites en code `#…`.

La revue de la branche `icone-charte-v3` (point T1-1) a relevé que G-59 et F-08 interdisent cela
sans exception écrite : l'ADR 0156 dit « nulle part ailleurs ».

Le 22/12/2026, la session de coordination lui a demandé, mot pour mot :

> « Acceptez-vous la même exception à la règle des couleurs pour l'icône du jeu (son programme
> de fabrication et son image) ? »

Il a répondu, mot pour mot :

> « Oui j'accepte »

## Décision

1. **L'icône du jeu peut écrire hors des jetons les teintes de la cellule et le dégradé de l'eau,
   et rien d'autre**, dans deux fichiers :
   - `scripts/make-icons.cjs` : les trois teintes de la cellule (`CELL.tints`, calculées par
     `hsl()`), et le dégradé de l'eau, recalculé à partir de `--slide-water` lu dans
     `tokens.css` ;
   - `packages/client/public/icons/icon.svg` : les couleurs que le script y écrit, c'est-à-dire
     la valeur des jetons qu'il a lus, les trois teintes de la cellule et le dégradé de l'eau.
2. **Le test les tient** (`packages/client/src/theme/icons.test.ts`) : le script n'écrit aucun
   code `#…` ; ses jetons sont ceux de `tokens.css` ; ses trois teintes sont `CELL_TINTS` de
   `cell/plate.ts`, et la couleur qu'il en tire est celle que donne `cellTint` ; `icon.svg` et les
   PNG sont exactement ce que fabrique le script.
3. G-59, F-08, la charte § 3, l'en-tête de `theme/tokens.css` et `packages/client/CLAUDE.md`
   nomment l'exception. L'ADR 0156 renvoie ici.

La façon d'écrire l'exception (les deux fichiers nommés, ce que tient le test) est un choix de
Claude, pas du propriétaire.

## Ce qu'on risque

Une teinte de la cellule changée dans le jeu sans le script ferait diverger l'icône : le test du
point 2 l'empêche. Le contrôle machine de F-08 ne lit que les feuilles de style de
`packages/client/src` : il ne change pas, et ne voit ni le script ni `icon.svg`.

## Fichiers touchés

- `docs/identite/charte.md` (§ 3, G-59), `docs/regles/interface.md` (F-08) ;
- `docs/adr/0155-l-icone-du-jeu-en-charte-v3.md`,
  `docs/adr/0156-la-barre-du-navigateur-une-couleur-ecrite-hors-des-jetons.md` (renvoi) ;
- `packages/client/src/theme/tokens.css` (en-tête), `packages/client/CLAUDE.md` ;
- `scripts/make-icons.cjs` et `packages/client/public/icons/icon.svg`, tenus par
  `packages/client/src/theme/icons.test.ts`.
