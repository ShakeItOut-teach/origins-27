# ADR 0099 — Les décisions du propriétaire : la récolte automatique suit le besoin le plus fort

Date : 2026-12-13 · État : acceptée (demande du propriétaire du 13/12/2026 ; notre lecture du
besoin confirmée par lui le 14/12/2026 : « oui c'est bien ça ») · changée en partie par
l'ADR 0101 (la phrase sous le bouton, point 4)

## Contexte

L'ADR 0097 a fait écrire sous le bouton de la récolte automatique ce qu'il fait : quand elle est
activée, les cellules repartent seules vers le lieu le plus proche après chaque récolte, tant
qu'il reste de l'énergie et de la place. En relisant cette phrase, le propriétaire a écrit, mot
pour mot :

> « Ça serait bien que ça complète par le besoin le plus fort de notre cellule. »

Ce qui n'est pas entre guillemets n'est pas de lui.

Jusqu'ici, le moteur (`autoHarvest`, `core/src/expeditions.ts`) ne regardait pas ce dont la
cellule manque : dans la goutte, il prenait le lieu disponible le plus proche ; dans l'océan, le
même gisement s'il restait garni (au moins la moitié d'un chargement, QV-13), sinon le plus
proche des garnis. Une cellule presque pleine de sucre et vide de briques pouvait donc repartir
chercher du sucre, jusqu'à remplir la réserve de sucre.

## Décision

1. **Le besoin le plus fort d'abord.** Au retour, la récolte automatique range les lieux possibles
   par ressource, de la moins remplie à la plus remplie. C'est la fonction `byNeed` du moteur.
   Lire « le besoin le plus fort » comme la ressource la moins remplie par rapport à sa réserve
   (stock ÷ capacité), pour comparer le sucre, les briques et les protéines à égalité, était une
   proposition de notre part ; le propriétaire l'a confirmée le 14/12/2026 (ADR 0101). Une autre
   lecture (ce qui manque pour le prochain chantier, par exemple) changerait seulement `byNeed`.
2. **Le plus proche ensuite.** À besoin égal, l'ordre d'avant est gardé : le lieu le plus proche
   dans la goutte ; dans l'océan, le gisement de la dernière récolte puis les six plus proches.
   - **L'ordre complet dans l'océan** : parmi le gisement de la dernière récolte et les six plus
     proches, les gisements garnis d'abord (QV-13) ; parmi eux, la ressource la moins remplie
     d'abord ; à besoin égal, le gisement de la dernière récolte, puis le plus proche. Les presque
     vides viennent ensuite, dans le même ordre. Un gisement garni d'une ressource déjà bien remplie passe donc avant un gisement presque
     vide de la ressource qui manque le plus.
   - **Dans la goutte** : la ressource la moins remplie d'abord, le lieu disponible le plus proche
     à besoin égal.
3. **Ce qui ne change pas.**
   - Dans l'océan, les gisements garnis passent toujours avant les presque vides (QV-13).
   - Une réserve pleine n'est jamais visée.
   - Sans énergie, personne ne part.
   - Le choix reste limité au gisement de la dernière récolte et aux six plus proches : le
     besoin ne fait pas partir les cellules au bout de l'océan.
4. **La phrase sous le bouton** le disait, jusqu'à l'ADR 0101, qui l'a retirée avec l'interrupteur écrit : « Après chaque récolte, vos cellules repartent seules
   chercher la ressource qui manque le plus à votre cellule, au plus près, tant qu'il reste
   énergie et place. » Elle simplifiait le cas de l'océan, où un gisement garni passe avant le
   besoin (point 2).

## Conséquences

- Aucune forme de sauvegarde ne change : c'est l'ordre du choix, pas l'état, qui change. Une
  partie avancée en une fois ou en plusieurs fois donne toujours le même état.
- Ce que nous en attendons, sans l'avoir mesuré : des réserves remplies plus régulièrement. Ce
  qu'elle rapporte par voyage peut changer, puisque deux lieux ne rapportent pas autant (un lieu
  à briques et un lieu à sucre, deux gisements de charges différentes). Les robots joueurs
  l'activent au palier 4 et suivent la même règle. Une mesure avec les robots, avant et après,
  comme pour QV-13, reste à faire.
- L'ADR 0097 décrit l'ancien choix dans son contexte : il est changé en partie par celui-ci.

## Mesure (règle C-17)

Ce n'est pas une mécanique nouvelle : la récolte automatique existait, seul l'ordre de son choix
change. Sa mesure continue : l'ordre `setAutoHarvest` est compté dans `usage_ordres`, comme
avant. Proposé, pas construit : compter, par ressource, les départs de la récolte automatique,
pour voir si les réserves se remplissent plus régulièrement.
