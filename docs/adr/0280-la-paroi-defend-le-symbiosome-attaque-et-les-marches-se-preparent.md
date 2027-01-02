# ADR 0280 — La Paroi défend, le Symbiosome attaque, et les trois marches se préparent

Date : 2027-01-01 · État : demandé par le propriétaire ; ce qui n'est pas entre guillemets est de
Claude. Change l'ADR 0208 (la place du défenseur quitte le Symbiosome), complète l'ADR 0161 (trois
sorties à la fois).

Complété par l'ADR 0287 (02/01/2027) : cette page ne s'ouvre plus que par la Paroi.

## Contexte

Le propriétaire, le 01/01/2027, mot pour mot :

> « Je pense que l'on doit créer un bâtiment spécialisé dans la défense et y associer les troupes de
> défense + le héros, du coup on pourrait enlever le split entre le héros de défense et le héros
> d'attaque dans l'endroit actuel et en faire un spécialiste de l'attaque avec nos marches pré
> paramétrées »

Puis, à la proposition de prendre la Paroi plutôt qu'un bâtiment de plus :

> « Oui pour la paroi
> Une triple marche avec une liste déroulante qui programme un équilibre pour l'attaque + troupes de
> pillages à l'intérieur
> Une option dans cette liste déroulante de programmer une triple troupe perdonalisée et qui
> s'enregistre pour le joueur »

Puis, après l'avoir essayé sur son téléphone, le même jour :

> « On peut voir que l'on peut sélectionner 10 troupes allés que l'on a déjà 8 occupées précédemment
> dans les deux autres files. Pareil si le héros est selectionné dans une autre un message arrivé et
> vous prévient que la file X ou était le héros en sera dépourvue
> L'onglet équilibré n'a pas auto selectionné la balance des troupes pour que les trois files soient
> equilibrées. En l'occurrence il devrait y avoir deux files à 3 unités et une à 4 avec chacune des
> files un héros si possible (en fonction des déblocages) »

## Décision

1. **Une seule page de défense**, celle de la Paroi : héros défenseur, cellules placées, protections.
2. **Une cellule placée ne part jamais** : ni à la main, ni par « Tout », ni dans une marche, ni au
   Spliceosome. Les autres défendent aussi, comme avant : placer ne change pas l'issue d'un combat. Si
   des cellules placées meurent, le nombre placé baisse d'autant.
3. **Trois marches au Symbiosome.** « Équilibrée », d'office : les cellules libres d'attaque et de
   transport sont toujours partagées en trois, à une unité près : dix tueuses font 4, 3 et 3. Chaque
   marche a un héros s'il y en a assez, les plus forts d'abord, le défenseur à part. Le partage compte
   toute l'armée hors Paroi : il ne bouge pas quand une marche est dehors. Les cellules de défense
   restent à la maison, sauf si une marche serait vide sans elles. « Personnalisée » : héros et cellules de chaque marche, gardés
   dans la partie.
4. **Un héros mène une seule marche, le défenseur aucune.** La marche 1 a pour héros celui de la place
   d'attaque : rien ne bouge pour les parties en cours. Une marche sans héros part quand même.
5. **Une marche incomplète part avec ce qu'il reste**, et le dit avant le départ.
6. **À l'envoi**, trois boutons au-dessus de « Tout ». L'envoi à la main reste, et s'ouvre comme avant.
7. **La fiche d'un héros ne place plus** : elle dit où il sert. Une action, un seul endroit. Toucher le
   défenseur en place, à la Paroi, vide sa place ; celle d'attaque se vide dans le réglage de la marche 1.
8. Ordres nouveaux : `setMarchMode` et `setMarch` au palier 4, celui des héros et de la chasse (ADR 0279),
   `placeGuards` au palier des rivaux. Un envoi porte en plus, au choix, le numéro de sa marche ; le serveur recalcule
   alors lui-même le héros, et refuse une marche déjà dehors.
9. **Sauvegarde 57** (55 : `recherche-t5`, 56 : réservée à `tuto-force`). Une partie d'avant s'ouvre
   sans cellule placée et en « Équilibrée » ; ses deux héros gardent leur effet.
10. **Un héros qui sert bouge en grand** : dans le réglage de la marche qu'il mène, à la Paroi et sur sa fiche. Les lignes de
    marche gardent un petit portrait fixe. Une seule image animée à la fois sur ces écrans.
11. **Enregistrer une marche sans rien y changer la laisse en « Équilibrée »** : elle grandit avec l'armée. Seul un vrai
    changement passe en « Personnalisée ».
12. **Une cellule n'est que dans une marche.** Le réglage d'une marche propose ce que le joueur possède, moins la
    Paroi, moins les deux autres marches, et dit où sont les autres. Le serveur refuse au-delà. Après des
    pertes, une marche enregistrée reste telle quelle, et dit « Il manque N ».
13. **Un héros déjà pris s'annonce avant d'être déplacé** : la fiche dit quelle marche, ou la Paroi, le perd.
14. **Revenir à « Équilibrée » refait le partage aussitôt.** Deux causes au défaut vu : le minimum de dix
    cellules par marche, retiré ; et le moteur qui rendait encore les nombres personnalisés en « Équilibrée ».
    Les marches personnalisées restent gardées, et reviennent si l'on y retourne. Régler alors une seule marche
    repasse en « Personnalisée » sans toucher aux deux autres ; si le total dépasse l'armée, elles disent
    « Il manque N », comme après des pertes.
15. **« Tout » et « 1/3 » à l'envoi gardent la marche choisie et son héros.** Une cellule d'une autre marche peut
    partir à la main ; cette marche dit ensuite ce qui lui manque.

## Ce qui n'est pas fait

**La récolte et le gisement ne prennent pas de marche.** Dans ce jeu, ils partent sans cellules
filles. Leur en demander changerait les gains et la première heure : c'est un choix d'équilibre, à
mesurer à part.

Aucun chiffre de combat, de coût ou de durée ne change. Le réglage
`sorties.marchMinimum`, ajouté puis retiré le même jour, n'existe plus.

## Mesure

Trois gestes comptés par le serveur, par palier, à chaque ordre accepté (C-17) : `marchSent`, un départ avec une
marche ; `marchSet`, une marche enregistrée ; `guardsPlaced`, des cellules placées à la Paroi. Le rapport de
`marchSent` aux départs (`sortieOne`, `sortieTwo`, `sortieThree`, ADR 0161) dit si les marches servent ; un héros mis en tête d'une marche compte
comme un héros placé.

## Contrôle

`packages/core/src/marches.test.ts`, `lead-move.test.ts`, `guards.test.ts`,
`save-marches.test.ts` ;
`packages/server/src/marches.test.ts` (accepté, refusé, rejoué) ; `packages/client/src/ui/HeroTeam.test.ts`,
`HeroPaths.test.ts` ; dans un vrai navigateur, `scripts/essais/marches-preparees.cjs`.
