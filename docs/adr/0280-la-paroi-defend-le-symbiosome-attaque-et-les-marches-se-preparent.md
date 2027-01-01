# ADR 0280 — La Paroi défend, le Symbiosome attaque, et les trois marches se préparent

Date : 2027-01-01 · État : demandé par le propriétaire ; ce qui n'est pas entre guillemets est de
Claude. Change l'ADR 0208 (la place du défenseur quitte le Symbiosome), complète l'ADR 0161 (trois
sorties à la fois).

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

## Décision

1. **Une seule page de défense**, celle de la Paroi : héros défenseur, cellules placées, protections.
2. **Une cellule placée ne part jamais** : ni à la main, ni par « Tout », ni dans une marche, ni au
   Spliceosome. Les autres défendent aussi, comme avant : placer ne change pas l'issue d'un combat. Si
   des cellules placées meurent, le nombre placé baisse d'autant.
3. **Trois marches au Symbiosome.** « Équilibrée », d'office : les cellules libres d'attaque et de
   transport sont partagées en parts égales, en autant de marches que l'armée en remplit
   (`sorties.marchMinimum` cellules chacune). Les cellules de défense restent à la maison, sauf si
   l'armée n'a presque rien d'autre. « Personnalisée » : héros et cellules de chaque marche, gardés
   dans la partie.
4. **Un héros mène une seule marche, le défenseur aucune.** La marche 1 a pour héros celui de la place
   d'attaque : rien ne bouge pour les parties en cours. Une marche sans héros part quand même.
5. **Une marche incomplète part avec ce qu'il reste**, et le dit avant le départ.
6. **À l'envoi**, trois boutons au-dessus de « Tout ». L'envoi à la main reste, et s'ouvre comme avant.
7. **La fiche d'un héros ne place plus** : elle dit où il sert. Une action, un seul endroit.
8. Ordres nouveaux : `setMarchMode` et `setMarch` au palier des cellules filles, `placeGuards` au
   palier des rivaux. Un envoi porte en plus, au choix, le numéro de sa marche ; le serveur recalcule
   alors lui-même le héros, et refuse une marche déjà dehors.
9. **Sauvegarde 57** (55 : `recherche-t5`, 56 : réservée à `tuto-force`). Une partie d'avant s'ouvre
   sans cellule placée et en « Équilibrée » ; ses deux héros gardent leur effet.
10. **Un héros qui sert bouge en grand** : dans le réglage de la marche qu'il mène, à la Paroi et sur sa fiche. Les lignes de
    marche gardent un petit portrait fixe. Une seule image animée à la fois sur ces écrans.
11. **Enregistrer une marche sans rien y changer la laisse en « Équilibrée »** : elle grandit avec l'armée. Seul un vrai
    changement passe en « Personnalisée ».

## Ce qui n'est pas fait

**La récolte et le gisement ne prennent pas de marche.** Dans ce jeu, ils partent sans cellules
filles. Leur en demander changerait les gains et la première heure : c'est un choix d'équilibre, à
mesurer à part.

Aucun chiffre de combat, de coût ou de durée ne change. `sorties.marchMinimum` est nouveau et ne règle
que le partage.

## Contrôle

`packages/core/src/marches.test.ts`, `guards.test.ts`, `save-marches.test.ts` ;
`packages/server/src/marches.test.ts` (accepté, refusé, rejoué) ; `packages/client/src/ui/HeroTeam.test.ts`,
`HeroPaths.test.ts` ; dans un vrai navigateur, `scripts/essais/marches-preparees.cjs`.
