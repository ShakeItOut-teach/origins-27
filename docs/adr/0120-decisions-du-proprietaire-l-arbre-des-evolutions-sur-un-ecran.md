# ADR 0120 — Les décisions du propriétaire : l'arbre des évolutions sur un écran

Date : 2026-12-16 · État : proposée. Les demandes sont du propriétaire (15/12/2026) ; la lecture
de Claude, plus bas, attend son regard sur les photos. Remplace, pour l'arbre des évolutions
seulement, le choix 3A de la charte (G-04, ADR 0100) : voir « Lecture de Claude », point 4.

## Contexte

Le propriétaire a commenté des photos de son téléphone, le 15/12/2026. Il a écrit, mot pour mot :

> « On pourrait voir tout l'arbre ici sans avoir à défiler ? »

> « Rend ça propre, refait des petits icones pour chaque branche, qui sont rappelé dans le
> cercle, aligne les cercles à la perfection que l'on comprenne qu'il y a des lignes naturelles,
> trace les traits verticaux qui relient bien les cercles donne y une petite couleur qui va avec
> le thème par branche. »

Ce qui n'est pas entre guillemets n'est pas de lui.

Ce qu'il voyait : l'onglet Évoluer, rubrique la cellule. Trois branches (combat, défense,
récolte), quatre évolutions chacune. Le nom de chaque évolution était écrit au-dessus de son
cercle, sur deux lignes ; les cercles mesuraient 46 px ; la tige de chaque rang s'arrêtait avant
le cercle d'en dessous ; chaque cercle portait déjà le dessin de sa branche, un trait d'encre à
plat (`ui/TreeGlyph.tsx`), et aucun dessin à lui (le choix 3A n'avait jamais été fait pour cet
arbre). L'arbre demandait de défiler.

## Décision

1. **L'arbre se voit en entier, ou presque, sans défiler** (demande 1). Voir la lecture de Claude
   (points 1 et 2) et ce qui reste ouvert.
2. **Une petite icône par branche, rappelée dans ses cercles** (demande 2). Elle est écrite à
   côté du nom de la branche et se répète au centre de chacun de ses quatre cercles.
3. **Les cercles alignés** : les rangs sont partagés entre les trois branches (une sous-grille),
   comme avant ; chaque cercle est au milieu de sa colonne, et les quatre d'une branche tombent
   sur la même ligne droite.
4. **Des traits verticaux qui relient bien les cercles, d'une couleur par branche** (demande 2) :
   d'un cercle à l'autre, un seul trait droit, de la teinte de la branche, jusqu'à la courbe qui
   rejoint le tronc.

### Lecture de Claude, pas du propriétaire

1. **Les noms des évolutions ne s'écrivent plus sur l'arbre.** C'est ce qui rend l'arbre deux
   fois moins haut. Le nom se lit dans la fiche du bas, en touchant un cercle ; le lecteur d'écran
   le dit toujours (le nom du bouton). Cela ne vaut **que pour l'arbre des évolutions** : l'arbre
   de la recherche militaire (`DrillPanel`) garde ses noms écrits, rien ne décide de le changer.
   Le composant `ResearchTree` reçoit pour cela un réglage `compact`, que seul `EvolutionPanel`
   allume.
2. **Des cercles de 40 px** au lieu de 46 : une taille permise (G-05, « médaillon »), qui gagne
   encore de la hauteur. Seulement dans l'arbre des évolutions (réglage `compact`) ; l'arbre de
   la recherche militaire garde ses 46 px, un écart à G-05 déjà là, à corriger à part.
3. **Les icônes sont gravées**, comme toutes les icônes du jeu (G-01, choix 1A) : leurs formes
   sont dans `game/glyphsBranches.ts`, sur la grille de 48 points, et `ui/Glyph.tsx` les dessine.
   Aucun dessin nouveau n'est écrit dans un écran (G-02) ; `ui/TreeGlyph.tsx`, dessin à plat
   toléré par G-02, ne sert plus qu'à l'arbre de la recherche militaire ; il perd seulement son
   dessin de la récolte, que plus rien n'emploie. Elles mesurent 20 px (G-05), la même taille
   près du nom et dans le cercle : une même chose, un même dessin (G-04). Chacune dit ce que font
   les évolutions de sa branche :
   - **combat** : le fer d'une lance, sa hampe et sa ligature (frapper) ;
   - **défense** : une carapace bombée et ses plaques, sur son plastron (tenir) ;
   - **récolte** : une faucille, l'épi mûr dans le creux de sa lame (récolter).

   L'écu n'est pas repris : il est déjà le dessin de la rubrique Défense et de la Paroi. La
   pousse non plus : elle est le dessin de l'onglet Évoluer. Deux choses différentes n'ont pas le
   même dessin (G-04) ; un test le vérifie contre les gènes, les bâtiments, les onglets et les
   boutons.

4. **L'icône de la branche dans le cercle, au lieu d'un dessin par évolution.** Le propriétaire
   demande l'icône de la branche « rappelé dans le cercle » ; qu'elle y soit seule est notre
   lecture : à 40 px, un cercle gradué ne tient pas deux dessins lisibles. **Pour cet arbre, cela
   remplace le choix 3A de la charte** (G-04 : « chaque évolution a son propre dessin », réponse
   du propriétaire du 14/12, ADR 0100). Les douze évolutions se distinguent par leur place dans la
   branche et par leur nom, dans la fiche. G-04 est réécrite dans ce sens.
5. **Les teintes sont les teintes de rôle de la charte** (§ 3), les jetons `--madder`,
   `--prussian` et `--verdigris` ; pas les pigments du nuancier (`--pigment-*`), qui ne servent
   qu'au nuancier et à la page de naissance. Les mêmes que les familles de la grille des gènes
   (ADR 0112) :
   - **combat : garance** (`--madder`), ce qui menace ;
   - **défense : bleu de Prusse** (`--prussian`), comme les alliés : ce qui se tient de notre côté ;
   - **récolte : vert-de-gris** (`--verdigris`), ce qui se gagne et pousse.

   Où elles vont, exactement : le lavis de l'icône de la branche (le fer, la carapace, l'épi), la
   tige verticale entre ses cercles (1,5 px, l'épaisseur d'un filet) et sa courbe jusqu'au tronc.
   Nulle part ailleurs : les cercles, leurs graduations, les étiquettes de niveau, le nom de la
   branche et les textes restent à l'encre. La charte dit que le bleu de Prusse ne sert pas à
   décorer : ici, il nomme une branche, et l'icône le double toujours (G-57) ; le cercle choisi
   reste plein de bleu de Prusse, et se distingue dans la branche Défense par sa forme (le disque
   plein), pas par sa teinte. Le § 3 de la charte le note.

6. **Un seul trait droit d'un cercle à l'autre.** La tige de chaque rang part du haut de son rang
   et descend jusqu'au rang d'en dessous ; le cercle, plein de papier, passe devant. Celle du
   cercle le plus haut part de son centre.

## Ce qui reste ouvert

**Au téléphone (375 × 812), les douze cercles se voient sans défiler, mais pas le pied de
l'arbre.** Les noms des branches, la fourche et le tronc passent sous la fiche du bas, qui reste
collée au-dessus des onglets pour que le bouton et son coût se voient toujours (ADR 0085). Il
faut défiler d'environ 107 px pour les voir ; à l'ordinateur (1280 × 800), il n'en manque que le
bas du tronc. Le titre de la rubrique, sur deux lignes au téléphone, prend à lui seul une
cinquantaine de pixels ; sa police est l'affaire d'une autre branche (`titres-spectral`). S'il le
faut encore après elle, deux chemins, à trancher par le propriétaire : poser les noms des
branches en tête de l'arbre plutôt qu'à son pied, ou laisser la fiche se poser dans la page,
comme la grille des gènes (ADR 0112), ce qui revient sur l'ADR 0085.

## Règle n° 1

Rien de neuf n'arrive avant sa mécanique : les icônes et les teintes n'existent que dans l'arbre
des évolutions, qui ne paraît qu'avec sa rubrique, ouverte par la table de déblocage, inchangée.

## Mesure (règle C-17)

Pas de mécanique nouvelle : l'arbre, ses ordres et ses mesures restent ceux d'avant.

## Conséquences

- `client` : `game/glyphsBranches.ts` (les trois icônes gravées et leurs teintes) et son test ;
  `game/researchTree.ts` (une branche d'évolution porte son icône, `glyph` ; ses médaillons n'ont
  plus de dessin à eux) ; `ui/ResearchTree.tsx` et `ui/ResearchTree.css` (le réglage `compact`,
  l'icône près du nom et au centre du cercle, les traits teintés) ; `ui/EvolutionPanel.tsx`
  allume `compact` ; `ui/TreeGlyph.tsx` perd le dessin de la récolte, devenu inutile. Tests : `researchTree.test.ts`, `EvolutionPanel.test.ts`, `DrillPanel.test.ts`
  (l'arbre militaire ne change pas).
- `docs/identite/charte.md` : G-04 (l'icône de branche remplace 3A dans cet arbre) et § 3 (les
  teintes des branches).
- Rien ne change dans l'état du joueur, les ordres ou le serveur (C-16).
