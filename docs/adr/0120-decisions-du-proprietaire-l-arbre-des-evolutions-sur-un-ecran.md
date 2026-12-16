# ADR 0120 — Les décisions du propriétaire : l'arbre des évolutions sur un écran

Date : 2026-12-16 · État : acceptée. Les demandes sont du propriétaire (15/12/2026) ; il a vu les
photos de la première version et tranché deux questions le 16/12/2026 (voir « Contexte »). Le choix 3A de la charte (G-04, ADR 0100) reste entier : chaque évolution a son
propre dessin.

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
le cercle d'en dessous ; chaque cercle portait le dessin de sa branche, un trait d'encre à plat
(`ui/TreeGlyph.tsx`), et aucun dessin à lui : le choix 3A n'avait jamais été fait pour cet
arbre. L'arbre demandait de défiler.

Une première version a mis l'icône de chaque branche au centre de ses quatre cercles. Le
16/12/2026, on lui a montré ces photos et posé cette question, mot pour mot :

> « Arbre des évolutions : le 14/12 vous aviez choisi « un dessin par évolution ». Sur ces
> photos, chaque cercle reprend l'icône de sa branche (lance, carapace, faucille). Que
> garde-t-on ? »

Deux réponses lui étaient offertes : « L'icône de branche (Recommandé) » et « Un dessin par
évolution ». Il a répondu :

> « Un dessin par évolution »

Le même jour, une seconde question lui a été posée, mot pour mot :

> « Arbre des évolutions : chaque cercle aura le dessin de son évolution. L'icône de la branche
> (lance, carapace, faucille), vous la voulez où ? »

Deux réponses lui étaient offertes : « Au pied de la branche (Recommandé) », où le cercle ne
montre que le dessin de l'évolution, teint de la couleur de la branche, et l'icône de la branche
est écrite une fois, près de son nom ; et « Aussi en petit sur le cercle ». Il a répondu :

> « Au pied de la branche (Recommandé) »

Cette réponse remplace la partie « qui sont rappelé dans le cercle » de sa demande du 15/12 :
l'icône de la branche ne se pose plus dans les cercles.

Le même jour, on lui a montré la planche des douze dessins et l'arbre au téléphone, où la Défense
prend une ancre au pied de sa branche, puis posé cette question, mot pour mot :

> « Arbre des évolutions : ces 12 dessins et l'ancre pour la Défense vous conviennent-ils pour la
> mise en ligne ? »

Deux réponses lui étaient offertes : « Oui, en ligne (Recommandé) » et « Garder la carapace »
(la Défense garde la carapace, l'évolution « Carapace » change de dessin). Il a répondu :

> « Oui, en ligne (Recommandé) »

## Décision

1. **L'arbre se voit en entier sans défiler, au téléphone comme à l'ordinateur** (demande 1) :
   les douze cercles, les noms des branches, la fourche et le tronc, au-dessus de la fiche du bas.
   Voir la lecture de Claude (points 1, 2 et 7) et ce qui reste ouvert.
2. **Une petite icône par branche** (demande 2), écrite une fois, au pied de la branche, à côté
   de son nom (seconde réponse du 16/12, qui remplace « rappelé dans le cercle »). Dans le cercle,
   seul se pose le dessin de l'évolution (première réponse du 16/12) ; il rappelle sa branche par
   la teinte de son lavis, la même que l'icône de la branche et que ses traits.
3. **Les cercles alignés** : les rangs sont partagés entre les trois branches (une sous-grille),
   comme avant ; chaque cercle est au milieu de sa colonne, et les quatre d'une branche tombent
   sur la même ligne droite.
4. **Des traits verticaux qui relient bien les cercles, d'une couleur par branche** (demande 2) :
   d'un cercle à l'autre, un seul trait droit, de la teinte de la branche, jusqu'à la courbe qui
   rejoint le tronc.
5. **Un dessin par évolution** (choix 3A du 14/12, confirmé le 16/12) : douze dessins gravés, un
   par cercle, chacun différent des autres et de tout autre dessin du jeu.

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
   sont sur la grille de 48 points, dans `game/glyphsBranches.ts` (les branches) et
   `game/glyphsEvolutions.ts` (les évolutions), et `ui/Glyph.tsx` les dessine. Aucun dessin
   nouveau n'est écrit dans un écran (G-02) ; `ui/TreeGlyph.tsx`, dessin à plat toléré par G-02,
   ne sert plus qu'à l'arbre de la recherche militaire ; il perd seulement son dessin de la
   récolte, que plus rien n'emploie. Toutes mesurent 20 px (G-05), près du nom comme dans le
   cercle : à 40 px, le cercle et ses graduations ne laissent que 24 px de libre au centre.
   L'icône d'une branche dit ce que font ses évolutions :
   - **combat** : le fer d'une lance, sa hampe et sa ligature (frapper) ;
   - **défense** : l'ancre qui tient le fond (tenir). La première version dessinait une
     carapace ; or l'évolution « Carapace » est dans cette branche. Un même dessin aurait nommé
     deux choses (G-04) : la carapace va à l'évolution, la branche prend l'ancre ;
   - **récolte** : une faucille, l'épi mûr dans le creux de sa lame (récolter).

   L'écu n'est pas repris : il est déjà le dessin de la rubrique Défense et de la Paroi. La
   pousse non plus : elle est le dessin de l'onglet Évoluer.

4. **Le dessin de chaque évolution dit ce qu'elle fait** (§ 7), d'après son effet
   (`packages/data/src/evolutions.ts`). Les ressources y gardent leur signe du compteur (G-09) :
   l'hexagone du sucre, la brique, les grains des protéines. Aucune statistique n'a d'icône à
   elle dans le jeu : il n'y en avait pas à reprendre.
   - **Toxines** (attaque) : le crochet, et la goutte de venin qui en tombe ;
   - **Division de guerre** (durée des naissances) : une cellule épineuse qui se partage en deux ;
   - **Poches à butin** (butin porté) : la hotte tressée, pleine à déborder de sucre et de brique ;
   - **Nage rapide** (durée des trajets) : l'ancien détour en pointillé, la flèche droite au but ;
   - **Carapace** (défense) : le dard se brise sur la carapace bombée ;
   - **Sobriété** (entretien des cellules filles) : la demi-ration de sucre, et la cellule qui la
     mange ;
   - **Grandes réserves** (réserves) : le tonneau cerclé, plein à ras bord ;
   - **Réparation rapide** (durée des chantiers) : le marteau qui frappe, et son élan ;
   - **Enzymes** (production de sucre) : la lame qui coupe la chaîne de sucre en hexagones ;
   - **Synthèse** (production de briques) : la truelle pose une brique de plus sur le mur ;
   - **Fourrage** (récolte dans l'océan) : l'épuisette qui ramasse dans les vagues ;
   - **Digestion** (protéines de chasse) : le mortier broie la proie en grains.

   Deux évolutions n'ont pas le même dessin, et aucune ne reprend celui d'une branche, d'un gène,
   d'un organite, d'une cellule fille, d'un onglet, d'une rubrique ou d'un bouton : un test le
   vérifie (`game/glyphsEvolutions.test.ts`). Un gène et une évolution qui touchent la même
   statistique restent deux choses : chacun garde son dessin.

5. **Les teintes sont les teintes de rôle de la charte** (§ 3), les jetons `--madder`,
   `--prussian` et `--verdigris` ; pas les pigments du nuancier (`--pigment-*`), qui ne servent
   qu'au nuancier et à la page de naissance. Les mêmes que les familles de la grille des gènes
   (ADR 0112) :
   - **combat : garance** (`--madder`), ce qui menace ;
   - **défense : bleu de Prusse** (`--prussian`), comme les alliés : ce qui se tient de notre côté ;
   - **récolte : vert-de-gris** (`--verdigris`), ce qui se gagne et pousse.

   Où elles vont, exactement : le lavis de l'icône de la branche et celui de la forme principale
   de chaque dessin d'évolution (le venin, la carapace, la lame…), la tige verticale entre ses
   cercles (le filet de la charte, `--line`) et sa courbe jusqu'au tronc. Nulle part ailleurs :
   les cercles, leurs graduations, les étiquettes de niveau, le nom de la branche et les textes
   restent à l'encre. La charte dit que le bleu de Prusse ne sert pas à décorer : ici, il nomme
   une branche, et un dessin le double toujours (G-57) ; le cercle choisi reste plein de bleu de
   Prusse, et se distingue dans la branche Défense par sa forme (le disque plein), pas par sa
   teinte. Le § 3 de la charte le note.

6. **Un seul trait droit d'un cercle à l'autre.** La tige de chaque rang part du haut de son rang
   et descend jusqu'au rang d'en dessous ; le cercle, plein de papier, passe devant. Celle du
   cercle le plus haut part de son centre.

7. **La hauteur, au pixel près** (réglage `compact`). Un rang mesure 48 px, la zone à toucher
   (G-48), sans écart entre les rangs : le cercle de 40 px en haut, l'étiquette du niveau à
   cheval sur son bord. La fourche mesure 16 px, et le tronc (28 px de haut) se pose sur ses
   10 derniers pixels : les courbes entrent par ses côtés. L'arbre passe de 296 à 246 px de haut.

## Ce qui reste ouvert

Mesuré le 16/12/2026 sur la partie du jour 20, l'onglet Évoluer ouvert, sans défiler, en
français et en anglais (les mesures sont les mêmes) :

| Écran                   | Arbre (cimes → noms) | Fourche   | Tronc     | Fiche du bas |
| ----------------------- | -------------------- | --------- | --------- | ------------ |
| Téléphone (375 × 812)   | 338 → 550            | 550 → 566 | 556 → 584 | dès 587      |
| Ordinateur (1280 × 800) | 353 → 565            | 565 → 581 | 571 → 599 | dès 611      |

Avant ce changement, au téléphone, le tronc (598 → 634) et le bas de la fourche passaient sous
la fiche, qui commençait à 587 : environ 47 px cachés. Il reste **3 px** entre le tronc et la
fiche au téléphone : c'est juste. Tout ce qui s'ajoute au-dessus de l'arbre le repousse sous la
fiche, qui reste collée au-dessus des onglets pour que le bouton et son coût se voient toujours
(ADR 0085) : une évolution en cours (la ligne du temps qui reste, le bouton pour accélérer,
celui pour annuler), une fiche plus haute (la raison d'une évolution fermée), un objectif du
chapitre sur deux lignes. S'il faut que le tronc se voie aussi dans ces cas, deux chemins, à
trancher par le propriétaire : poser les noms des branches en tête de l'arbre plutôt qu'à son
pied, ou laisser la fiche se poser dans la page, comme la grille des gènes (ADR 0112), ce qui
revient sur l'ADR 0085.

## Règle n° 1

Rien de neuf n'arrive avant sa mécanique : les icônes et les teintes n'existent que dans l'arbre
des évolutions, qui ne paraît qu'avec sa rubrique, ouverte par la table de déblocage, inchangée.

## Mesure (règle C-17)

Pas de mécanique nouvelle : l'arbre, ses ordres et ses mesures restent ceux d'avant.

## Conséquences

- `client` : `game/glyphsBranches.ts` (les trois icônes gravées des branches et leurs teintes)
  et `game/glyphsEvolutions.ts` (les douze dessins des évolutions), et leurs tests ;
  `game/researchTree.ts` (une branche d'évolution porte son icône, `glyph` ; chaque évolution
  porte son dessin, `icon`) ; `ui/ResearchTree.tsx` et `ui/ResearchTree.css` (le réglage
  `compact`, l'icône près du nom, le dessin de l'évolution au centre du cercle, les traits
  teintés) ; `ui/EvolutionPanel.tsx` allume `compact` ; `ui/TreeGlyph.tsx` perd le dessin de la
  récolte, devenu inutile. Tests : `glyphsBranches.test.ts`, `glyphsEvolutions.test.ts`,
  `researchTree.test.ts`, `EvolutionPanel.test.ts`, `DrillPanel.test.ts` (l'arbre militaire ne
  change pas).
- `docs/identite/charte.md` : G-04 (chaque évolution a son dessin, chaque branche son icône près
  de son nom) et § 3 (les teintes des branches).
- Rien ne change dans l'état du joueur, les ordres ou le serveur (C-16).
