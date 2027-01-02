# ADR 0292 — Décision du propriétaire : les bâtiments bougent un peu

Date : 2027-01-02 · État : décidé par le propriétaire (02/01/2027) ; ce qui n'est pas entre guillemets
est de Claude. Complète l'ADR 0151 (§ 2 : un organite de la lame flottait d'un bloc, il bouge
maintenant aussi dans son dessin). Ajoute, dans la charte v3, une exception à la règle G-54.

## Contexte

Le propriétaire, le 02/01/2027, mot pour mot :

> « Peux tu rendre les bâtiments un peu gif ? Qui ont un léger mouvement ? »

Une page d'essai lui a montré trois forces, Fixe, Léger et Plus vif. Sa réponse, mot pour mot :

> « Léger pour les bâtiments »

## Décision

1. **Chaque bâtiment construit de la lame a son mouvement**, celui de la page d'essai à la force « Léger » :
   les replis ondulent, les cils battent, le bourgeon gonfle, les bactéries remuent. Onze formules
   (`cell/livingShader.ts`) déplacent les points de la gravure ; aucune image nouvelle.
2. **Nulle part ailleurs.** Un emplacement vide, un bâtiment en chantier, une fiche, une liste, le guide et
   le tableau gardent l'image fixe. Le Noyau vit déjà dans la cellule (ADR 0074).
3. **L'image fixe s'affiche d'abord et reste en dessous.** La toile la remplace une fois peinte, au repos, au
   même endroit, puis le mouvement monte en 0,3 s (`--dur-appear`). La couleur choisie par le joueur suit le mouvement.
4. **Sans carte graphique, contexte perdu, morceau non chargé** : l'image fixe reste, sans message. Un
   contexte perdu se redemande au retour sur l'écran.
5. **« Réduire les animations »** : rien n'est chargé, rien ne bouge (G-53).
6. **La boucle s'arrête** quand l'onglet du navigateur est caché, quand un autre écran ou le tableau est
   ouvert, sous toute fiche, tout menu et tout coffre, et pendant qu'un bâtiment suit le doigt. Un bâtiment hors de l'écran
   n'est pas dessiné. Elle reprend la pose où elle l'a laissée.
7. **Quinze images par seconde**, et non vingt-cinq. Processeur ralenti six fois, onze bâtiments, la boucle
   prend environ 1,1 ms par image ; mais ce que le navigateur fait ensuite des onze toiles porte le
   coût entre 3,3 et 4,7 ms à vingt-cinq images, contre 1 à 2,5 ms à quinze. Le plus vif des mouvements avance alors de moins d'un tiers
   de point par image : l'œil ne voit pas la différence.

## Comment

- Un seul contexte WebGL pour tous, caché, à côté de celui de la cellule (PixiJS) : une planche où chaque
  bâtiment a sa case, recopiée dans une petite toile par bâtiment. React ne rend rien à chaque image.
- La gravure de 192 points est peinte sur une toile de 204, agrandie d'autant (`scale: 1.0625`) : la marge laisse la
  place au mouvement, et le dessin tombe au pixel près sur l'image. Sur un écran peu dense, la toile est
  deux fois plus petite, comme le navigateur réduit l'image : même netteté, rien ne scintille.
- L'image de la page sert de modèle : elle ne se télécharge pas une seconde fois.
- Tout est chargé à la demande (F-15), quand la lame montre son premier bâtiment construit.

## Écarté

- Un vrai GIF ou une vidéo par bâtiment : onze fichiers lourds, sans transparence propre, et qui ne
  suivraient ni la couleur choisie ni la finesse de l'écran.
- « Plus vif » : pas choisi.
- Animer aussi un bâtiment en chantier : son dessin pâle s'encre de bas en haut, et c'est ce mouvement-là
  qui dit où il en est (G-07).
