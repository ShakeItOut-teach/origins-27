# ADR 0125 — Les décisions du propriétaire : un bâtiment mène à sa page

Date : 2026-12-16 · État : acceptée (demande du propriétaire du 15/12/2026, réponses du 15 et du
16/12/2026).
Remplace la dernière phrase de la décision 3A de l'ADR 0104 (« Toucher un bâtiment dans la
cellule devient un autre chemin vers ce qu'il abrite »), réalisée jusqu'ici par les liens « On y
trouve » de la fiche, et le bandeau permanent du Plasmide en tête des évolutions (ADR 0104,
décision 5A). Le reste de l'ADR 0104 ne change pas.

## Contexte

Le propriétaire a écrit, le 15/12/2026, mot pour mot :

> « Je détester cliquer sur un bâtiment et me retrouver à devoir cliquer sur un lien qui mène à
> la page. S'il y a un bâtiment ça DOIT aller ce pour quoi est fait ce bâtiment. »

Claude lui a posé trois questions. Les questions et les options sont écrites par Claude, pas par
lui ; ses réponses sont recopiées telles quelles.

1. **15/12/2026.** « Toucher un bâtiment qui a sa page vous y mène directement (Plasmide →
   évolutions, Réticulum → recherche militaire, Récepteurs → rivaux, Paroi → défense, Vacuole →
   stock, Symbiosome → compagnon, Jonctions → alliance). Où l'améliore-t-on ensuite ? » Options :
   « Bandeau en haut (Recommandé) » ; « Toucher long ». Réponse :

   > « Bandeau en haut (Recommandé) »

2. **15/12/2026.** « Les Cils, l'appareil de Golgi et le Lysosome servent aux sorties en mer. Où
   mène leur toucher ? » Options : « Vers la carte (Recommandé) » ; « Garder leur fiche ».
   Réponse :

   > « Vers la carte (Recommandé) »

3. **16/12/2026.** « Bâtiments : toucher un bâtiment mène à sa page, et un bandeau en haut « Nom ·
   Niv. N · Améliorer → » ouvre sa fiche. Quand ce bandeau est-il affiché ? » Options : « En
   arrivant du bâtiment (Recommandé) » : le bandeau apparaît quand on vient de toucher le
   bâtiment et disparaît quand on change d'onglet ; les pages ne perdent pas de place le reste du
   temps (l'arbre gagne de la marge) ; sur la carte, on voit le bandeau du bâtiment touché (Cils,
   Golgi ou Lysosome) ; « Toujours sur la page ». Réponse :

   > « En arrivant du bâtiment (Recommandé) »

Ce qui n'est pas entre guillemets n'est pas de lui.

## Décision

1. **Le toucher.** Toucher un bâtiment bâti dans la cellule mène tout droit à sa première page
   ouverte (`game/buildingHomes.ts`, table de l'ADR 0104) :

   | Bâtiment                                  | Sa page                                                      |
   | ----------------------------------------- | ------------------------------------------------------------ |
   | Plasmide                                  | Évoluer › évolutions de la cellule (avant elles : ses gènes) |
   | Réticulum                                 | Évoluer › recherche militaire                                |
   | Symbiosome                                | Évoluer › compagnon                                          |
   | Paroi                                     | Rivaux › défense                                             |
   | Récepteurs                                | Rivaux › rivaux                                              |
   | Vacuole                                   | Quêtes › stock                                               |
   | Jonctions                                 | Alliance › nouvelles                                         |
   | Cils, appareil de Golgi, Lysosome         | Carte › l'océan (jamais ses événements ni son calendrier)    |
   | Noyau, Mitochondrie, Ribosome, Centrosome | — : leur fiche, comme avant                                  |

   Un bâtiment sans page ouverte (palier pas atteint, Jonctions sans alliance) ou pas encore bâti
   (niveau 0, chantier compris) ouvre sa fiche, comme avant : c'est elle qui le bâtit. Les autres
   chemins vers une fiche ne changent pas : le refus « Il vous manque », le journal, la réserve
   trop petite, « Aller plus loin ».

2. **Le bandeau d'arrivée.** En arrivant ainsi, un bandeau en haut de la page, sous la rangée des
   rubriques et avant le titre, dit le pictogramme du bâtiment, son nom, son niveau sur une
   étiquette, et « Améliorer » (le verbe du bouton de la fiche ; « Ouvrir » au plus haut niveau,
   où la fiche ne monte plus rien). Le toucher ouvre la fiche, sur la cellule, comme les autres
   chemins. Il disparaît dès qu'on change d'onglet ou de rubrique, et ne revient pas tout seul.
   Sur la carte, il se pose juste au-dessus de la rangée des rubriques, devant l'océan. Un seul
   composant pour toutes les pages : `ui/ArrivalBand.tsx`.

3. **Le bandeau permanent du Plasmide** en tête des évolutions disparaît : le bandeau d'arrivée
   le remplace (choix 3). Sans Plasmide bâti, le refus « Il vous manque : Plasmide 1 » de
   l'évolution choisie reste le chemin vers sa fiche (ADR 0104).

4. **Les liens « On y trouve » de la fiche** disparaissent tous. On arrive maintenant dans la
   fiche depuis la page (le bandeau) : un lien de la fiche vers la page ferait l'aller-retour que
   le propriétaire déteste. La deuxième page du Plasmide, ses gènes, garde un chemin : la rangée
   des rubriques de la page où le Plasmide mène, à un toucher (et la fenêtre de la ligne de
   gènes, ADR 0112). Le composant `ui/BuildingHomes.tsx`, sa feuille de style et le texte
   « On y trouve » sont retirés (règle C-04).

5. **La mesure (règle C-17).** Deux gestes nouveaux : `buildingToHome` (un bâtiment touché qui
   mène à sa page) et `arrivalBand` (le bandeau touché, qui ouvre la fiche). Le geste
   `buildingHomeLink` n'est plus compté par ce site ; son nom reste dans la liste, pour les sites
   encore ouverts dans leur version d'avant (règle C-16) et pour relire les totaux déjà comptés.

6. **Le tuto de la défense** passait par la fiche de la Paroi, ouverte d'un toucher. Il passe
   maintenant par la Paroi, puis le bandeau, puis « Améliorer » ; hors de la cellule, l'onglet
   Cellule y ramène (repères `arrivalBand` et `cellTab`). Le repère de la Paroi ne vise plus que
   la cellule ouverte : cachée sous un autre onglet, elle a toujours sa place à l'écran, et
   l'anneau l'aurait entourée sans qu'on la voie.

## Lecture de Claude

- « ça DOIT aller ce pour quoi est fait ce bâtiment » : Claude le lit comme la page qui abrite
  ce que fait le bâtiment, celle de la table de l'ADR 0104. Les quatre bâtiments qui n'y ont pas
  de page (Noyau, Mitochondrie, Ribosome, Centrosome) font leur travail dans la cellule même :
  leur fiche est leur page.
- « Vers la carte » : l'océan lui-même (la rubrique de la carte), pas les événements ni le
  calendrier, même si on les lisait en dernier.
- Un bâtiment pas encore bâti n'a encore rien « pour quoi il est fait » : son toucher ouvre la
  fiche qui le bâtit.
- « Améliorer » est le verbe déjà écrit sur le bouton de la fiche (`action.upgrade`) : la
  charte interdit le nom « amélioration », pas ce verbe (G-34). La flèche « → » de la question
  n'est pas dessinée : la charte interdit une flèche écrite par un caractère (G-03) ; le verbe
  souligné dit que le bandeau se touche.

## Ce que cela coûte

- **Un toucher de plus pour monter un bâtiment qui a sa page** : bâtiment, bandeau, « Améliorer »
  (avant : bâtiment, « Améliorer »). Le Noyau, la Mitochondrie, le Ribosome et le Centrosome ne
  changent pas. Le refus « Il vous manque » mène toujours droit à la fiche.
- **Le bandeau prend 48 px en haut de la page** en arrivant du bâtiment, seulement à ce moment-là.
- **La fiche ne dit plus où le bâtiment travaille** : on l'apprend en touchant le bâtiment.
- **Le tuto de la défense change de chemin** : un joueur en plein milieu le reprend où il en était
  (la Paroi touchée compte toujours).
- Rien ne change pour le serveur ni pour la sauvegarde : seuls deux noms de gestes s'ajoutent à la
  liste, que le serveur lit déjà (un nom inconnu d'un site plus récent est laissé, règle C-16).
