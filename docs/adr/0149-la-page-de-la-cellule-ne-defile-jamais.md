# ADR 0149 — La page de la Cellule ne défile jamais

Date : 2026-12-20 · État : proposée (branche `refonte-v3-noyau-fixe`, partie de la refonte v3 ;
jamais seule sur `main`).
S'appuie sur l'ADR 0150 (l'appui long sur le noyau, son menu, l'astuce sous la lame), l'ADR 0151
(la Cellule en v3) et la règle G-60 (le « ? » de l'écran).

Remplacé en partie par l'ADR 0170 (23/12/2026) : la note « un compagnon apprivoisé » n'existe
plus.
Modifié par l'ADR 0179 (24/12/2026) : la plaque n'est plus carrée, l'eau va d'un bord à l'autre, et la
file des chantiers ne la serre plus (décisions 2 à 5). La page ne défile toujours pas. Sous 660 px
de haut, la légende « Fig. 1 » se tait. « Ce qu'on vérifie » dit l'essai d'avant l'ADR 0179 : ses
écrans et ses cas d'aujourd'hui sont dans l'ADR 0179.

## Contexte

Ce qui n'est pas entre guillemets n'est pas de lui.

Le 20/12/2026, le propriétaire a rappelé, mot pour mot, à la session de coordination :

> « Rappel : pas de défilement possible lorsque l'on est sur la page principale (noyau). Appuie
> long sur le noyau pour avoir l'option tableau de gestion. »

Le menu de l'appui long existait déjà (ADR 0150). Le défilement, lui, était bien là. Mesuré dans un
navigateur, sur la partie d'essai de l'appareil, au palier 9 : la page faisait 858 px pour 812 au
téléphone (375 × 812), 993 px pour 800 à l'ordinateur (1280 × 800). Ce qui prenait la place : la
lame, d'une largeur fixée sans regarder la hauteur ; l'astuce de l'appui long ; la légende
« Fig. 1 » ; le « ? » sur sa propre ligne ; et la note du recrutement (« Vous êtes recruté
par… »), posée dans le fil de la page, qui poussait le reste vers le bas.

## Décision

1. **La page de la Cellule a la hauteur de l'écran** (`100dvh`), à tout palier, sur toute taille
   d'écran, sur la lame comme sur le tableau. Rien n'y est coupé : aucun `overflow: hidden` ne cache
   ce qui dépasserait ; tout tient. Les autres onglets défilent comme avant.
2. **La lame prend la place qui reste.** Son côté est le plus petit de la largeur et de la hauteur
   disponibles, et son champ reste carré. Le calcul se fait par une requête de conteneur
   (`container-type: size`, unités `cqw` et `cqh`) : du CSS seul, aucune bibliothèque. Son
   en-tête (le nom latin, la zone) a une hauteur tirée des jetons (`--slide-head`), pour que la
   lame mesure exactement son côté plus son en-tête. Quand c'est la largeur qui manque (un
   téléphone), la place ne grandit pas plus que la lame : la légende reste juste dessous, et le
   vide va en bas de la page. La largeur plafonnée à 560 px disparaît : sur un grand écran, la
   lame grandit avec la hauteur.
3. **La légende et son « ? » sur une seule ligne**, au milieu : « Fig. 1. — … · 10 µm » en 13 px,
   le « ? » juste après. La légende ouverte se pose au-dessus de cette ligne, sur un panneau qui
   flotte (`--float`) ; elle ne pousse plus rien et défile seule si elle est longue. L'astuce de
   l'appui long reste une ligne sous la lame, tant que les deux appuis longs n'ont pas servi : la
   règle G-19 la veut ainsi, et la lame lui laisse la place. La mettre dans la légende du « ? »
   demanderait de changer G-19 ; ce n'est pas fait ici.
4. **Les réglages de la lame** (couleurs, fond), ouverts depuis le menu du noyau, se posent sous la
   lame, hors de sa place : la lame rétrécit d'autant, la page ne bouge pas.
5. **Le prochain pas et la file des chantiers** gardent leur taille, jusqu'au tiers de la page. Une
   file de cinq chantiers sur un petit téléphone défile alors dans sa propre place, et la lame
   garde de quoi se voir. Le tableau, à la place de la lame, fait de même s'il manque de place.
6. **Les notes du moment flottent.** Toutes les notes (un recrutement, une évolution finie, un
   rang, une proie rentrée, un butin perdu, le léviathan, un compagnon apprivoisé, la fin d'un
   concours, la terre ferme, des cellules filles mortes de faim) sont rangées ensemble dans un seul
   conteneur, `.notes`, au début du bandeau des nouvelles (`.hub`, `App.tsx`). Sur la Cellule, au
   téléphone et à la tablette, elles flottent sous l'en-tête, par-dessus la page, sans la pousser
   (tant que la bulle d'un repère, l'objectif du tuto par exemple, occupe cette place, elles
   descendent au-dessus de la barre des onglets) ;
   bornées au quart de l'écran, elles ne descendent jamais jusqu'au noyau, au milieu de la lame, ni
   jusqu'à la barre des onglets ; au-delà, elles défilent entre elles. Sur un écran large, elles
   sont dans le bandeau de droite, où étaient déjà les autres nouvelles du moment ; avant, celles
   qui n'étaient pas dans le bandeau se posaient au milieu de la page, sous la lame. Ailleurs que
   sur la Cellule, au téléphone, elles restent à la suite de la page, comme avant.
7. **Une couche nouvelle**, `--layer-notes` (3) : ce qui flotte sur la page de la Cellule, devant la
   page, derrière l'en-tête (4) et la bulle de ses repères (5) : l'objectif du tuto, qui s'y lit,
   n'est jamais caché par une note. « À savoir », au-dessus des onglets, reste devant elles.

## Ce qu'on vérifie

- `src/ui/CellStage.test.ts`, à chaque `pnpm check` : la page de la Cellule à la hauteur de
  l'écran, sans rien couper ; la lame qui prend le plus petit de la largeur et de la hauteur,
  carrée ; la page assemblée dans un seul conteneur, la légende et son « ? » sur une ligne ; les
  notes qui flottent sur la Cellule, bornées ; chaque note rangée dans le conteneur des notes.
- `scripts/essais/cellule-fixe.cjs`, un essai dans un vrai navigateur (Edge ou Chrome déjà
  installé, piloté sans bibliothèque par `scripts/video/navigateur.cjs`) : six tailles d'écran
  (375 × 667, 375 × 812, 390 × 844, 768 × 1024, 1280 × 800, 1440 × 900), les paliers 0, 9 et 12,
  la lame au repos, avec des ressources (le prochain pas), la légende ouverte, le tableau, le menu
  du noyau ; à chaque fois une note montrée. Il vérifie que la page ne défile pas d'un pixel, que
  la note ne cache ni le noyau ni la barre des onglets, et que la lame, sa légende et le « ? »
  restent entiers à l'écran. Il se lance à la main, un serveur du jeu ouvert :
  `node scripts/essais/cellule-fixe.cjs [adresse] [dossier des captures]`. La CI ne le lance pas :
  le dépôt n'a pas encore d'essai de navigateur dans la CI (règle F-22, « à construire ») ; il en
  est le premier pas.

## Le poids

Du CSS seulement, et une feuille de plus pour les notes (`ui/Notes.css`). Mesuré par `pnpm build`
puis `pnpm poids` : voir le compte rendu de la branche.

## Conséquences

- Fichiers : `packages/client/src/ui/CellStage.tsx`, `ui/CellStage.css` (nouveau),
  `ui/CellStage.test.ts` (nouveau), `ui/Slide.tsx`, `ui/Slide.css`, `ui/Notes.css` (nouveau),
  `src/App.tsx`, `src/main.tsx`, `src/theme/tokens.css`, `src/theme/plate.css` (le sélecteur de
  la lame posée dans la page, qui ne servait plus) ; `scripts/essais/cellule-fixe.cjs` (nouveau).
- Les notes du moment passent par un seul composant, `packages/client/src/ui/MomentNote.tsx`
  (nouveau) : le titre, ce qu'elle dit, la croix. `App.tsx` y gagne 33 lignes et repasse sous sa
  dette ; le registre de la barrière `docs/regles/dette.json` est remis à jour par `pnpm dette`
  (à la baisse seulement : `App.tsx` 513 → 480 lignes de trop, sa fonction `App` 562 → 528, ses
  chemins 71 → 69).
- Ce qu'on risque : sur un très petit écran, avec l'astuce, une file pleine et le prochain pas,
  la lame devient petite. Elle reste entière et se touche ; la file défile dans sa place.
- Ce qu'on mesure (règle C-17) : rien de neuf à compter. Les gestes de la lame (`nucleusMenu`,
  `slideLift`, `legendCell`) continuent d'être comptés ; une lame qui tient dans l'écran devrait
  se lire dans leurs totaux, rapportés aux joueurs de la Cellule.
