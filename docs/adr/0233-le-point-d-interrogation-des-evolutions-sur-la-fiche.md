# ADR 0233 — Le « ? » des évolutions se pose sur la fiche

Date : 2026-12-27 · État : acceptée (demande du propriétaire du 27/12/2026) ; la place choisie est de
Claude, d'après l'ADR 0188.
Complète l'ADR 0120 (l'arbre des évolutions sur un écran) et la règle G-60 (un « ? » par écran).
Change en partie l'ADR 0097 (point 6) et l'ADR 0128 (point 3) : la place du « ? » dans l'onglet Évoluer.

## Contexte

Le propriétaire a envoyé une photo de l'onglet Évoluer, une évolution en cours, et écrit, mot pour mot :

> « Le point d'interrogation est mal placé et ça crée un gros gap et on doit trop défiler. »

Le « ? » avait une rangée à lui, au-dessus de l'arbre : 44 px et les marges, presque vides. L'arbre
passait sous la fiche du bas.

## Décision

1. **Dans l'onglet Évoluer, le « ? » est sur la fiche de l'évolution choisie, à droite du niveau**,
   comme sur la fiche d'un bâtiment (ADR 0188). Plus aucune rangée vide au-dessus de l'arbre.
2. **Son aide s'ouvre dans la fiche, juste sous le nom.** Le prix et le bouton restent collés en bas ;
   sur un téléphone court (640 px de haut au plus), ils suivent l'aide, sinon une seule ligne se lirait.
3. **Sur la page du Plasmide, rien ne change** : le « ? » du bâtiment garde sa place, seul (ADR 0195).

## Mesure (C-17)

Le geste compté à l'ouverture reste le même.

## Ce qu'on vérifie

- `packages/client/src/ui/EvolutionPanel.test.ts` : un seul « ? », sur la fiche, après le niveau.
- `scripts/essais/aide-evolutions.cjs`, au navigateur, à 320, 375, 412 et 1280 px : rien de vide en
  haut, le « ? » n'est jamais couvert, l'aide se lit.
