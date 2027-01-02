# ADR 0092 — Les décisions du propriétaire : le cadre du tuto, posé sur l'élément, sans calcul

Date : 2026-12-11 · État : acceptée (demande du propriétaire du 10/12/2026)

Changé en partie par l'ADR 0137 (19/12/2026) : la petite main (réponse 2, et point 3 de la
décision) est remplacée par une petite bactérie ; le cadre (point 2 de la décision) ne change pas.
Changé en partie par l'ADR 0235 (27/12/2026) : cette petite bactérie est plus grande, colorée, et
avance vers l'élément au rythme du cadre.
Changé en partie par l'ADR 0241 (28/12/2026) : le cadre d'un rival (point 2) fait 4 points, posé sur
son filet ; au clavier, le cadre prend la couleur du focus et ne respire plus tant qu'il l'a.
Changé en partie par l'ADR 0283 (point 9) : là où un bord ou un voisin le coupait, le cadre (point 2) se
dessine dans l'élément.

## Contexte

Un tuto montre l'élément à toucher par un anneau et une flèche (ADR 0068, ADR 0085). Ils étaient
dessinés à part, par-dessus tout l'écran : on mesurait la place de l'élément quatre fois par
seconde (`getBoundingClientRect`) pour y poser l'anneau. Quand la page défilait, l'anneau suivait
en retard, et pouvait finir sur l'en-tête.

Le propriétaire a écrit, mot pour mot :

> « Le cadre suit la montée descente du défilement. Jusqu'à même en arriver là. Il faut que ce
> soit encadré sans aucun calcul. Et ça pour toutes les quêtes. Pose moi les questions pour bien
> spécifier ce que je veux et qu'on fasse quelque chose de mieux »

Cinq questions lui ont été posées, chacune avec ses choix (A, B…) :

1. pour quels écrans : A, les tutos seulement, sans les quêtes du jour ;
2. ce qui montre l'élément : B, une petite main collée au bouton, sans flèche ;
3. un élément hors de l'écran : A, l'écran défile tout seul jusqu'à lui, une fois ;
4. le dessin du cadre : A, un double filet épais de bleu de Prusse, qui respire doucement, et qui
   reste fixe si l'on a demandé de réduire les animations ;
5. le reste de l'écran : A, rien ne change, pas de voile.

Il a répondu : « 1A 2B 3A 4A 5A ».

Cet ADR garde ses mots tels qu'il les a écrits. Ce qui n'est pas entre guillemets n'est pas de
lui : les questions et leurs choix ont été écrits pour lui. Les captures sont dans
`capture\tuto-cadre\` (hors du dépôt).

## Décision

1. **Le cadre est posé sur l'élément lui-même** (`game/tutorialFrame.ts`). L'élément montré
   porte une marque, `data-tuto-ring`. Sa feuille de style (`ui/TutorialLayer.css`) l'entoure et
   y colle la main. Le cadre défile, bouge et disparaît avec lui : rien n'est mesuré pour le
   dessiner. Un élément qui n'est pas déjà placé reçoit `data-tuto-ring="anchor"`, qui le rend
   `relative`, pour que la main s'accroche à lui et pas à un parent. Il garde cette marque tant
   qu'il reste montré.
2. **Le cadre** : un double filet de 5 points, en bleu de Prusse (`--prussian`), à 2 points de
   l'élément. Sur la planche noire, c'est le bleu de la planche (`--plate-prussian`). Autour de
   la cellule, il passe hors de la couronne graduée. Il respire : son encre pâlit puis revient,
   en 1,6 s (`--dur-tuto-breath`, courbe `--ease-natural`, effet `tuto-breath` rangé dans
   `theme/motion.css`), sans grossir. Il respire sur tout élément montré : il passe devant le
   contour du focus et devant l'appel d'une case libre prête, qui laisse sa propre respiration
   au cadre tant qu'il est montré. « Réduire les animations » le laisse fixe, comme toutes les
   animations (`theme/app.css`).
3. **La main** (`--tuto-hand`, une forme sans couleur) est un `::after` de l'élément, posée dans
   le cadre :
   - le bout du doigt est un peu au-dessus du milieu, ou à 28 points du bord droit si l'élément
     est large ;
   - sur la cellule, elle est posée sur la cellule ;
   - un `::before`, la même main un peu plus grande en couleur de papier, la détoure : elle se
     lit sur un bouton bleu comme sur la planche noire ;
   - elle ne capte aucun toucher ;
   - elle est juste devant l'élément (`--layer-tuto-hand`) : quand la page défile, elle passe
     sous l'en-tête et les onglets.

   L'anneau dessiné à part et la flèche gravée sont retirés.

4. **Un élément hors de vue fait défiler l'écran une fois** (`game/tutorialReveal.ts`) : dans sa
   fiche, comme avant, ou dans la page. La place visible est celle que laissent les barres qui ne
   défilent pas, au-dessus et au-dessous de l'élément : les compteurs en haut, les rubriques
   posées en bas et les onglets (`screenRoom`). Une ligne cachée sous les onglets n'est donc
   pas visible. La colonne des onglets, à gauche sur un grand écran, ne cache rien à côté d'elle.
   Un élément rangé dans une de ces barres (un onglet, une rubrique posée en bas) est toujours à
   l'écran : rien ne défile. Déjà visible, rien ne bouge. Ensuite, le joueur garde la main pour
   faire défiler.
5. **Rien d'autre ne change** : pas de voile, tout l'écran reste jouable.
6. **La place de l'élément est encore lue** pour une seule chose : refermer « Tuto en cours »
   ouvert de lui-même s'il cacherait l'élément (ADR 0085). On ne la lit plus d'après le milieu de
   l'élément mais d'après la colonne des repères : un élément de la page caché sous ce repère
   ouvert le fait se refermer, sauf s'il est rangé dans la colonne elle-même, comme le bouton de
   la crise (`hidesTarget`, `game/infoRail.ts`).
7. **On mesure** (sa demande du 25/11/2026 : « Le plus de stats le mieux c'est. ») : chaque fois
   que l'écran défile tout seul jusqu'à l'élément montré, c'est compté (`tutoScrolled`, règle
   C-17). Les mesures des tutos restent : commencés, finis, passés, l'étape passée, le temps au
   premier geste.

## Ce que cela change dans les décisions d'avant

- **ADR 0068.** L'anneau et la flèche sont remplacés par le cadre posé sur l'élément et la
  petite main.
- **ADR 0085.** « Tuto en cours » se referme toujours s'il cacherait l'élément, mais cela se juge
  d'après la colonne, plus d'après le milieu de l'élément.
- **Les quêtes du jour** ne changent pas (réponse 1A).

## Conséquences

- Le cadre ne peut plus être en retard sur le défilement, ni se poser sur l'en-tête.
- Le cadre est un `outline` : un élément dont un parent coupe ce qui dépasse (`overflow`) peut
  voir son cadre coupé. Les éléments montrés aujourd'hui ont été regardés au téléphone et à
  l'ordinateur.
- Un élément montré qui porterait déjà son propre `::before` ou `::after` le perd tant qu'il est
  montré : la main passe devant.
