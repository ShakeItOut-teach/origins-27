# ADR 0099 — Les décisions du propriétaire : la récolte automatique suit le besoin le plus fort

Date : 2026-12-13 · État : acceptée (message du propriétaire du 13/12/2026)

## Contexte

L'ADR 0097 a fait écrire sous le bouton de la récolte automatique ce qu'il fait : quand elle est
activée, les cellules repartent seules vers le lieu le plus proche après chaque récolte, tant
qu'il reste de l'énergie et de la place. En relisant cette phrase, le propriétaire a écrit, mot
pour mot :

> « Ça serait bien que ça complète par le besoin le plus fort de notre cellule. »

Jusqu'ici, le moteur (`autoHarvest`, `core/src/expeditions.ts`) ne regardait pas ce dont la
cellule manque : dans la goutte, il prenait le lieu disponible le plus proche ; dans l'océan, le
même gisement s'il en restait, sinon le plus proche. Une cellule pleine de sucre et vide de
briques pouvait donc repartir chercher du sucre tant que la réserve de sucre n'était pas pleine.

## Décision

1. **Le besoin le plus fort d'abord.** Au retour, la récolte automatique range les lieux possibles
   par ressource, de la moins remplie à la plus remplie. « Remplie » se mesure par rapport à la
   réserve de cette ressource (stock ÷ capacité), pour comparer le sucre, les briques et les
   protéines à égalité. C'est la fonction `byNeed` du moteur.
2. **Le plus proche ensuite.** À besoin égal, l'ordre d'avant est gardé : le lieu le plus proche
   dans la goutte ; dans l'océan, le gisement de la dernière récolte puis les six plus proches.
3. **Ce qui ne change pas.**
   - Dans l'océan, les gisements garnis passent toujours avant les presque vides (QV-13).
   - Une réserve pleine n'est jamais visée.
   - Sans énergie, personne ne part.
   - Le choix reste limité aux six gisements les plus proches : le besoin ne fait pas partir
     les cellules au bout de l'océan.
4. **La phrase sous le bouton** le dit : « Après chaque récolte, vos cellules repartent seules
   chercher la ressource qui manque le plus à votre cellule, au plus près, tant qu'il reste
   énergie et place. »

## Conséquences

- Aucune forme de sauvegarde ne change : c'est l'ordre du choix, pas l'état, qui change. Une
  partie avancée en une fois ou en plusieurs fois donne toujours le même état.
- La récolte automatique remplit les réserves plus régulièrement. Elle ne rapporte pas plus par
  voyage. Les robots joueurs, qui l'activent au palier 4, en profitent de la même façon.
- L'ADR 0097 décrit l'ancien choix dans son contexte : il est changé en partie par celui-ci.
