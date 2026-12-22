# ADR 0156 — La barre du navigateur : une couleur écrite hors des jetons, là où le navigateur l'exige

Date : 2026-12-22 · État : Accepté par le propriétaire le 22/12/2026 (branche
`barre-navigateur-sombre`).
Change les règles G-59 (charte, partie 13) et F-08 (`docs/regles/interface.md`). S'appuie sur
l'ADR 0138 (la charte v3).
Complété par l'ADR 0157 (22/12/2026) : l'icône du jeu est une troisième exception. Les « deux
exceptions » et le « nulle part ailleurs » ci-dessous datent d'avant (renvoi ajouté par Claude).

## Contexte

Ce qui n'est pas entre guillemets n'est pas de lui.

Le 22/12/2026, la refonte v3 en ligne, le propriétaire a écrit, mot pour mot :

> « Attends. Le haut de l'écran est sur l'ancien thème »

La barre du navigateur, au-dessus du jeu, gardait le papier clair de l'Atlas. Sa couleur vient de
la balise `theme-color` de `packages/client/index.html`, et, pour l'application installée, du
manifeste `packages/client/public/manifest.webmanifest` (`theme_color`, et `background_color` pour
l'écran de lancement). Le navigateur lit ces couleurs avant le jeu, sans ses feuilles de style :
elles ne peuvent pas s'écrire `var(--…)`. Elles sont donc écrites en code `#…`.

Or G-59 et F-08 disent qu'aucune couleur n'est écrite ailleurs que dans `theme/tokens.css` (ou
`cell/plate.ts` pour PixiJS). Les pages de présentation `/decouvrir/` et `/discover/`, qui gardent
l'Atlas jusqu'à leur refonte (charte § 12), écrivent aussi leurs couleurs dans leur script,
`scripts/make-presentation.cjs`, puisqu'elles ne chargent pas le jeu. Ces deux exceptions
existaient sans être écrites.

Le même jour, la session de coordination lui a demandé, mot pour mot :

> « Acceptez-vous cette exception à la règle des couleurs, pour ces seuls fichiers ? »

Il a répondu, mot pour mot :

> « Oui »

## Décision

1. **Une couleur peut s'écrire hors des jetons là seulement où le navigateur l'exige**, et nulle
   part ailleurs :
   - la balise `theme-color` de `packages/client/index.html` : la valeur de `--bar` ;
   - le manifeste `packages/client/public/manifest.webmanifest` : `theme_color`, la valeur de
     `--bar`, et `background_color`, la valeur de `--night` ;
   - les pages de présentation `/decouvrir/` et `/discover/` : leurs couleurs de l'Atlas, écrites
     une fois, en tête de `scripts/make-presentation.cjs` (le papier, `PAPER`, sert au fond de la
     page et à sa balise `theme-color`).
2. **Le test les tient.** `packages/client/src/theme/browserBar.test.ts` vérifie que la balise et le
   manifeste égalent leurs jetons de `theme/tokens.css` : un jeton changé sans eux fait échouer
   `pnpm check`. `packages/client/src/theme/presentation.test.ts` refuse une page de présentation
   qui n'est pas exactement celle que fabrique son script (ADR 0118).
3. **Pendant que le jeu tourne**, la barre change par le code, toujours depuis un jeton lu dans la
   page (`game/browserBar.ts`) : l'eau de chaque écran de l'arrivée, le panneau de l'écran d'erreur
   en page entière. Aucune couleur n'y est écrite.
4. G-59, F-08, l'en-tête de `theme/tokens.css` et `packages/client/CLAUDE.md` nomment la même
   exception ; la charte § 3 renvoie à G-59.

## Ce qu'on risque

Une valeur écrite deux fois peut diverger : un jeton change, la barre garde l'ancienne couleur.
Le test du point 2 l'empêche pour la balise et le manifeste. Le contrôle machine de F-08 ne lit que
les feuilles de style de `packages/client/src` (`scripts/regles/controles/styles.cjs`) : il ne
change pas, et ne voit ni `index.html`, ni le manifeste, ni le script de la présentation.

## Fichiers touchés

- `docs/identite/charte.md` (§ 3, G-59), `docs/regles/interface.md` (F-08) ;
- `packages/client/src/theme/tokens.css` (en-tête), `packages/client/CLAUDE.md` ;
- `packages/client/index.html`, `packages/client/public/manifest.webmanifest`,
  `scripts/make-presentation.cjs`, tenus par `theme/browserBar.test.ts` et
  `theme/presentation.test.ts`.
