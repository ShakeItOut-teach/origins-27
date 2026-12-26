# client — ce que le joueur voit

React pour l'interface, PixiJS pour la cellule ; la carte (la goutte, puis l'océan) est faite d'éléments de page, de gravures et de toiles (l'eau et les coordonnées de l'océan, les troupes en route ; ADR 0169, 0181). Téléphone d'abord (375 px).

- Aucune règle de jeu ici : afficher l'état, envoyer des ordres, prévoir avec `core`.
- Tout élément lié à une mécanique passe par la table de déblocage. Pas de bouton grisé, pas d'onglet vide.
- Un écran = une idée. Zones tactiles de 44 px minimum.
- Couleurs, typographies, espacements : uniquement les jetons de design (`src/theme/tokens.css`).
  Leur sens et leurs règles sont dans `docs/identite/charte.md` (charte v3, ADR 0138), et ce que
  montre chaque écran dans `docs/identite/charte-ecrans.md` (ADR 0212). Deux
  exceptions (G-59) : là où le navigateur l'exige (ADR 0156), `theme-color` d'`index.html`, le
  manifeste et les pages de présentation, tenus par `theme/browserBar.test.ts` et
  `theme/presentation.test.ts` ; et l'icône du jeu (ADR 0157), les teintes de la cellule et le
  dégradé de l'eau dans `scripts/make-icons.cjs` et `public/icons/icon.svg` (qui recopie aussi
  ses jetons), tenus par `theme/icons.test.ts`.
- Tous les textes viennent de `@o27/data`, en français et en anglais.
- Respecter « réduire les animations ». Joindre des captures téléphone et ordinateur à chaque PR visible.
