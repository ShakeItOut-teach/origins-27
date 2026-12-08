# ADR 0081 — Les décisions du propriétaire : les maquettes des 27 chemins

Date : 2026-12-08 · État : acceptée (réponses du propriétaire du 08/12/2026).

## Contexte

Les maquettes des 27 chemins (RJ-02, `docs/plans/2026-12-06-rejouabilite.md`) lui ont été
montrées dans un artefact : l'écran de la fourche, la cellule avec le caractère de chaque
branche, le contre dans la liste des rivaux, l'arbre sans le point jaune, l'annonce et le
calendrier, et les messages pour les gravures des neuf troupes. L'artefact se terminait par
cinq questions, écrites par nous. Rien de tout cela n'est dans le jeu : les fourches sont
construites dans le moteur et fermées en ligne (ADR 0077).

À côté, on lui avait signalé, par écrit : « À noter pour les maquettes : « Englobeuse »
désigne à la fois une branche et une troupe, ce qui risque de prêter à confusion à l'écran. Il
faudra sans doute renommer l'une des deux. »

## Ce que le propriétaire a dit

Chaque question est la nôtre ; chaque réponse est de lui, mot pour mot.

Sur la remarque « Englobeuse » :

> fais le

1. « Au téléphone, trois tuiles en haut et le détail d'une seule branche en dessous : ça vous
   va ? Ou préférez-vous les trois branches en entier, l'une sous l'autre ? »

   > Oui 3 tuiles en haut + detail

2. « Les dessins sur la cellule (surtout Coque, Colonie et Grand prédateur) vous
   plaisent-ils ? »

   > Pour la bouche je ne suis pas convaincu. Propose mieux.

3. « Le nom des troupes : le mot simple d'abord (Verrière, Filament…) comme les autres
   troupes, ou le nom savant (Diatomée, Beggiatoa…) ? »

   > Ca ca a été décidé au début si on veut les noms scientifiques ou pas ... Donc cette
   > question n'est plus à se poser ici.

4. « Les gravures : format carré, d'accord ? On fait les neuf tout de suite, ou seulement les
   trois de la fourche I ? »

   > les 9

5. « Une fourche qui attend : point doré (une récompense) ou point rose (une chose à faire)
   sur l'onglet Cellule ? »

   > Ca me va

Après la réponse 2, trois autres bouches pour le Grand prédateur lui ont été montrées dans
l'artefact des maquettes : A, « la gueule » (la membrane s'ouvre en grand, lèvres frangées de
cils durs, d'après le Béroé) ; B, « la couronne » (une bouche ronde à trois rangs de dents) ;
C, « les mâchoires » (deux crocs qui sortent de la membrane et claquent sur une proie). Il a
répondu :

> La C pour l machoire

## Décisions

1. **Au téléphone, trois tuiles en haut et le détail d'une branche en dessous** (réponse 1).
2. **Le Grand prédateur a des mâchoires** (réponse 2, puis « La C pour l machoire ») : deux
   crocs qui sortent de la membrane et claquent sur une proie, avec ses peignes. La fente des
   premières maquettes est abandonnée.
3. **Le nom des troupes n'est plus une question** (réponse 3). L'ADR 0069 l'a tranché, à sa
   décision 8 : « Les noms des neuf troupes et des 27 espèces sont ceux de la spécification. »
   La spécification des 27 chemins (partie 4) donne à chaque troupe son mot simple à l'écran et
   son nom savant à part (`packages/data/src/i18n/science.ts`).
4. **Les gravures des neuf troupes se font** (réponse 4).
5. **Une troupe est renommée** (remarque « Englobeuse »). La troupe de la branche Englobeuse
   (le foraminifère) s'appelle **Pêcheuse** (en anglais _Netcaster_) ; la branche garde son
   nom.

## Lectures de notre part (pas ses mots)

- **Laquelle renommer, et le nouveau nom, sont notre choix.** On a renommé la troupe plutôt
  que la branche : la branche est nommée dans les phrases du contre (« Le nageur échappe à
  l'englobeuse », « L'englobeuse avale l'œil ») ; la troupe ne l'est nulle part ailleurs. Le
  foraminifère attrape sa nourriture dans un filet de filaments, ce que dit déjà le message de
  sa gravure ; d'où « Pêcheuse ».
- **Seule la bouche est refusée.** Il n'a nommé que la bouche ; on garde les autres dessins.
- **Réponse 5 : on garde le point doré.** « Ca me va » ne nomme pas de couleur. La maquette
  montrait le point doré (une récompense) ; c'est celui-là qu'on garde, à revoir s'il
  voulait dire autre chose.
- **Réponse 4 : le format carré reste.** Il n'en a pas parlé ; c'était notre proposition, et
  les messages des gravures le demandent déjà.
- **« Cuirassée de craie »** ressemble toujours au nom de la troupe de rang 1 « Cuirassée »
  (spécification des 27 chemins, partie 4). Il ne s'est pas prononcé ; le nom reste tel quel
  pour l'instant, et la question reste ouverte : elle sera posée avec les captures de l'écran
  des fourches (RJ-05).

## Conséquences

- Les textes du jeu renomment la troupe (`packages/data/src/i18n/fr/paths.ts`,
  `packages/data/src/i18n/en/paths.ts`) ; la fourche reste fermée en ligne, aucun joueur ne
  la voit encore. La spécification des 27 chemins suit.
- RJ-03 (retirer le tirage « dormante / favorisée ») peut commencer : la maquette de l'arbre
  sans point jaune n'a pas été refusée.
- RJ-05 (l'écran des fourches) suit les réponses 1 et 5, et dessine le Grand prédateur avec
  les mâchoires C (dessin de la maquette : `mouthJaws`, `capture/rejouabilite/rj-02-maquettes/commun/cellule.js`,
  hors du dépôt).
