# ADR 0283 — Décision du propriétaire : le guide tient dans une bande en haut, une phrase par but

Date : 2027-01-01 · État : décidé par le propriétaire (01/01/2027) ; ce qui n'est pas entre guillemets
est de Claude. Change les points 1, 4, 9 et 12 de l'ADR 0279. Change en partie l'ADR 0235 (point 5, la
place de la petite cellule, et la mesure dans la page qu'il écartait), l'ADR 0281 (point 5, la place de la
petite cellule), l'ADR 0092 (point 2, la place du cadre) et l'ADR 0277 (point 1, les parties jouées). L'ADR 0288 change
les phrases des trois rôles. L'ADR 0289 change des phrases et ajoute à la bande un fil et un mot de refus.

## Contexte

Le propriétaire, le 01/01/2027, mot pour mot :

> « Dans le tuto, je comprends pas pourquoi tu passes la fenêtre en haut. Elle était au début en bas. […] il
> faut une continuité dans notre tutoriel pour que le texte explicatif soit toujours au même endroit.
> J'aimerais que le texte explicatif soit aussi toujours au minimum des mots et au plus clair. […] On met
> le mot centrosome, entre parenthèses, le petit bâtiment du centrosome, pour que le joueur, quand il
> regarde le tuto, s'habitue. »
>
> « Je n'aime pas trop que ça décalé tout vers le bas le bandeau du tuto »
>
> « Produisez l'ATP en construisant la mitocondrie »

Et sur la page d'essai, devant la petite cellule posée sur le bouton du prochain chantier, alors que le cadre montrait
l'onglet « Carte » :

> « Mal placé ici »

## Décision

1. **Une bande fixe en haut**, du premier au dernier pas, sur tous les écrans. Elle a la place et la hauteur
   exactes de la première rangée (jour, aide, profil), cachée pendant le guide : rien ne se décale. Dans une
   fiche plein écran et pendant l'ouverture des coffres, elle prend la place du titre et de la croix.
2. **Deux lignes au plus** à 360 px de large. L'essai `guideText.test.ts` le mesure dans les deux langues et les
   deux jeux de noms, sur le plus large de deux alphabets, car le jeu prend la police de l'appareil. Si cette
   police est plus large et que la phrase prend trois lignes, elle passe à la petite taille du texte (13 px), et
   tient alors sur deux, tant que cette police ne dépasse pas d'environ 18 % les largeurs de l'essai.
3. **Une phrase par but** : le but, puis l'action. Elle ne change pas d'un toucher à l'autre ; le cadre et la petite
   cellule montrent le toucher. Les étapes « back » et « go », qui ne demandaient qu'une lecture,
   disparaissent, et la marche 1 ne redit plus ce que sa fiche montre.
4. **Un nom en gras, puis son image entre parenthèses**, celle du jeu. Nom, article et image s'écrivent
   ensemble dans les données (`guide.word.*`, `i18n/guide-science.ts`) : « la Centrale », « le Réticulum lisse ».
   Un héros n'a pas d'image dans la phrase : tant qu'il n'est pas gagné, le jeu ne montre que son ombre.
5. **Les boutons du guide restent en bas**, à 72 px du bord, sans fenêtre autour. « Continuer sans guide » paraît là
   aussi, et monte seulement s'il cachait ce qu'il faut toucher, ou le prix au-dessus. Le choix des mots se pose
   tout en bas tant qu'il n'y a pas de barre d'onglets : à 72 px, il cachait l'organite tout juste bâti. La légende de la
   figure, juste au-dessus, se tait le temps de ce choix : la petite cellule y trouve sa place.
   Sous 660 px de haut, il descend à 4 px du bord.
6. **Une astuce** se lit dans la bande. Ses deux boutons sont juste dessous, sur la rangée des ressources, le
   temps de la lecture : plus bas, ils cachaient la troupe en route une fois sur vingt-cinq. Repliée, la
   bande dit le temps de retour, et les ressources reviennent.
7. L'accueil et l'écran de fin gardent leur fenêtre.
8. **Pendant le guide, le prochain chantier ne se propose que si l'étape demande ce bâtiment.** Sinon son bouton ne se
   voit ni ne se touche, et l'organite perd son contour orange ; sa place reste, rien ne se décale. Quand il se
   voit, le toucher ouvre la fiche, comme toucher le bâtiment.
9. **La petite cellule touche sa cible et ne couvre rien d'autre** : ni bouton, ni image, ni jauge, ni chiffre, et pas
   non plus les mots, l'image et les chiffres de sa propre cible. Elle garde la place de sa feuille si elle est libre ;
   sinon `guidePlace.ts` cherche dans le vide de la cible, puis à cheval sur son bord, la place la moins gênante dans
   l'écran. Le cadre, lui, se dessine dans l'élément, au lieu de 2 px autour (ADR 0092, point 2), sur les boutons du
   bord de la carte, les rôles du Centrosome, les pages d'un onglet et la barre des onglets : dehors, il était
   coupé par le bord de l'écran ou par un voisin. De même autour du choix des mots, sous 660 px de haut. Au Centrosome, la rangée « Finir » laisse 40 px sous elle pendant les étapes des rôles et de la naissance, pour lui faire cette place.

## Conséquences

- « Ma partie » (les Réglages) n'est plus à l'écran pendant le guide. Le son se coupe par un bouton tout à droite
  de la bande. « Non merci », à l'arrivée, reste la façon de se passer du guide. Sous 360 px de large, la petite
  cellule de la bande s'efface : le texte y garde la même largeur, donc deux lignes. Elle revient, sur l'icône du
  son, le temps d'un toucher refusé.
- Plus de placement haut ou bas calculé, ni de carte qui remonte (`guideShift.ts` retiré).
- Le verrou compte les touchers par élément montré, et non par phrase : la même phrase sert à plusieurs touchers.
- Le robot de `pnpm parties` refuse une bande qui bouge, une phrase de plus de deux lignes, un bouton du guide
  posé sur ce qu'on montre, et une petite cellule qui couvre autre chose, sort de l'écran ou quitte sa cible.
- Le placement à part, près du bord de la carte (`data-tuto-aside`), disparaît : la règle 9 le remplace.
- `pnpm parties` suit tout le guide à quatre tailles d'écran, en même temps : 360 × 740, 412 × 766, 412 × 680, 1280 × 800.
