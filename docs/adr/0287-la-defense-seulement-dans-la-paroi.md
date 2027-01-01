# ADR 0287 — La défense s'ouvre seulement par la Paroi

Date : 2027-01-02 · État : acceptée (demande du propriétaire du 02/01/2027).
Change en partie l'ADR 0172 (les pages de Récits) et l'ADR 0125 (un bâtiment pas encore bâti ouvre
sa fiche). Complète l'ADR 0280 (la Paroi défend).

## Contexte

Le propriétaire, sur la page d'essai, devant l'onglet Récits : « Enlève la "défense" du récit… ça n'a
rien à y faire. C'est déjà un bâtiment ».

## Décision

1. Récits n'a plus que deux pages : Rapports et Rivaux.
2. La page Défense s'ouvre en touchant la Paroi, dans la cellule, comme les héros par le Symbiosome.
   Les liens « Aller à la défense » et « Défense » y mènent toujours.
3. La Paroi pas encore bâtie ouvre cette page aussi, avec son bouton « Construire » en haut : le bouclier
   de nuit, le mode absent et le héros défenseur servent sans elle.
4. Une attaque qui arrive met sa pastille sur la Paroi et sur l'onglet Cellule.

## Conséquences

- La tête de la Paroi est toujours en haut de la page, même quand on y vient par un lien.
- Le tuto du bouclier de nuit montre la Paroi.
- Aucune règle de jeu, aucun chiffre ni aucun ordre ne change. Le compte d'usage `rubDefense` reste.
- Essais : `buildingHomes.test.ts`, `tabs.test.ts`, `tutorialMarks.test.ts`, `BuildingHead.test.ts`.
