# ADR 0019 — Le contrôle du coût d'`advance` : des tours de boucle comptés

Date : 2026-11-29 · État : acceptée, appliquée par la tâche R-07 du plan
`docs/plans/2026-11-29-mise-aux-regles.md`. Son point 2 change une règle du jeu : il est en
ligne depuis le 30/11/2026. Le propriétaire a répondu le même jour qu'il veut davantage : le
serveur ferme le jour 28 et un podium s'affiche (ADR 0023, tâche R-139).

## Contexte

La règle B-22 du livre de règles (`docs/regles/backend.md`) dit que rattraper une longue absence
coûte un prix borné. Son contrôle était « Machine, à construire » : rien ne le vérifiait. Le
moteur faisait un tour complet de la boucle d'`advance` pour chaque cellule fille née : 27 jours
d'absence avec la plus grosse file permise (1 000 000 de cellules) demandaient 116 801 tours.
Après la fin de la saison, minuits et attaques de rivaux simulés restaient programmés : un an
d'absence après le jour 27 coûtait 3 341 tours.

## Décision

1. Les naissances se rattrapent **par lots** : entre deux autres événements, toutes les
   naissances échues en un seul tour, à coût constant. Pendant la crise de saison, la
   production suit le rang du joueur, donc ses cellules : un lot s'arrête là où la production
   change. Le résultat est exactement celui de `main` (même sauvegarde, mêmes autres
   événements, même nombre de naissances) : des absences tirées au sort, figées par le moteur
   d'avant, le vérifient. L'événement `troopBorn` garde son nom et reçoit un champ `count`,
   facultatif : un résultat déjà enregistré sans lui compte pour une naissance (C-16).
2. Après la fin de la saison, ni minuit ni attaque de rival simulé n'est plus programmé.
3. **Ce que le contrôle mesure** : `packages/core/src/budget.test.ts` compte les tours de la
   boucle d'`advance` (la fonction `advanceTurn`), pas des millisecondes : un chronomètre
   serait instable (C-12). Il échoue au-delà d'un **budget fixe de 500 tours** pour :
   - 27 jours d'absence avec la plus grosse file de naissances que le schéma des ordres
     permet, l'armée nourrie toute la saison (mesuré : 325 tours) ;
   - un an d'absence à partir du jour 26 (mesuré : 17 tours).
4. **Ce qu'il ne mesure pas encore** : une armée affamée. Quand une file de naissances dépasse
   ce que la cellule peut nourrir, une vague de famine passe chaque minute et coupe chaque lot :
   27 jours demandent alors 65 200 à 72 362 tours. B-22 n'est donc tenue qu'en partie. La phrase
   « Contrôle » de B-22 dans `docs/regles/backend.md` dit ce qui est contrôlé et ce qui reste à
   construire, et la ligne B-22 reste dans `controles_a_construire` de `docs/regles/dette.json`
   jusqu'à la tâche R-137.

## Ce qu'on risque

- Tant que R-137 n'est pas faite, un joueur qui revient après une longue absence avec une
  grosse file de naissances et pas assez de sucre peut encore rester bloqué.
- Le budget de 500 tours vaut pour le contenu d'aujourd'hui. Un nouvel événement daté pendant
  la saison peut le rapprocher ; le relever demandera un nouvel ADR.
- Après le jour 27, plus de récompense de ligue ni de nouvelles quêtes du jour à minuit, et
  plus d'attaques de rivaux simulés : c'est un changement de règle du jeu, que le propriétaire
  peut refuser.
