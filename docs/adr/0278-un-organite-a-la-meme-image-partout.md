# ADR 0278 — Un organite a la même image partout

Date : 2027-01-01 · État : décidé par le propriétaire (30/12/2026). Remplace la partie de G-04 qui
donnait deux images à un organite (ADR 0104, 0134 et 0179).

## Contexte

« Il y a un oubli grave à corriger, l'image des bâtiments n'est pas la même quand on clic dessus, c'est
les anciens icônes qui apparaissent. »

La lame montrait les gravures du propriétaire (ADR 0134) ; la fiche et tout le reste gardaient les
pictogrammes de rôle dessinés avant elles (ADR 0104). La charte l'écrivait ainsi.

## Décision

1. Un organite a une seule image, sa gravure : `public/organites/organite-<id>.webp`, dont le chemin
   vient de `game/slideGravure.ts`. `ui/OrganelleGlyph.tsx` la montre hors de la lame.
2. Les anciens pictogrammes (`game/glyphsOrganelles.ts`) sont supprimés.
3. Les tailles ne changent pas (G-05) : 40, 24 ou 20 px.
4. La place de l'image est réservée : elle ne fait rien bouger en arrivant, et si elle ne charge pas,
   sa place reste vide, le nom de l'organite reste à côté.
5. Le Noyau reste dessiné par le code au cœur de la cellule (ADR 0074). Sa gravure, déjà dans la file et
   le prochain pas, est sur sa fiche ; elle se charge avec la lame pour être prête au toucher.
6. La couleur choisie pour un organite reste sur la lame seule, comme avant.
7. Les pages de présentation (`/decouvrir/`, `/discover/`) montrent le jeu d'aujourd'hui : leurs quatre
   captures sont refaites. Leur film datait d'avant les gravures : il est retiré (« Oui retire le vieux
   film », 01/01/2027), jusqu'au nouveau (G-39). L'image de partage, `affiche.jpg`, reste.

## Conséquences

`ui/OrganelleGlyph.test.ts` refuse tout autre dessin. G-04 et `charte-dessin.md` sont réécrites.
