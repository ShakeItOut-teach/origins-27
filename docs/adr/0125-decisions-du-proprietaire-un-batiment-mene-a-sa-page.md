# ADR 0125 — Les décisions du propriétaire : un bâtiment mène à sa page

Date : 2026-12-16 · État : acceptée (demande du propriétaire du 15/12/2026, réponses du 15 et du
16/12/2026).
Changée en partie par l'ADR 0128 (point 2 : le titre de la page n'est plus jamais à l'écran ; le
bandeau se pose en haut de la page, et rien ne revient quand il disparaît).
Remplace la dernière phrase de la décision 3A de l'ADR 0104 (« Toucher un bâtiment dans la
cellule devient un autre chemin vers ce qu'il abrite »), réalisée jusqu'ici par les liens « On y
trouve » de la fiche, et le bandeau permanent du Plasmide en tête des évolutions (ADR 0104,
décision 5A). Le reste de l'ADR 0104 ne change pas.

Remplacé en partie par l'ADR 0170 (23/12/2026) : le Symbiosome mène aux héros et à leurs coffres,
plus au compagnon.

Remplacé en partie par l'ADR 0172 (23/12/2026) : les Cils, les Récepteurs, l'appareil de Golgi et
le Lysosome ouvrent leur fiche, plus la carte ni les rivaux.

Remplacé en partie par l'ADR 0201 (25/12/2026) : les Jonctions n'existent plus, aucun bâtiment ne mène à l'alliance.

Remplacé en partie par l'ADR 0195 (25/12/2026) : le bandeau d'arrivée (point 2) laisse la place à la tête
du bâtiment, qui porte le bouton de niveau lui-même ; le tuto de la défense (point 6) ne passe plus par lui.

Changé en partie par l'ADR 0287 (02/01/2027) : la Paroi mène à sa page même avant d'être bâtie.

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

2. **Le bandeau d'arrivée.** En arrivant ainsi, un bandeau dit le pictogramme du bâtiment, son
   nom, son niveau sur une étiquette, et « Améliorer » (le verbe du bouton de la fiche ; « Ouvrir »
   au plus haut niveau, où la fiche ne monte plus rien). Le toucher ouvre la fiche, sur la
   cellule, comme les autres chemins. Un seul composant pour toutes les pages :
   `ui/ArrivalBand.tsx`.
   - **Il prend la place du titre de la page** (« Planche III », le titre et son filet double),
     que la rangée des rubriques, juste au-dessus, dit déjà. Le titre reste lu par un lecteur
     d'écran (un intitulé caché, que la page garde pour nom). Il revient dès que le bandeau
     disparaît.
   - **Le « ? » de l'aide** (ADR 0097) se range à droite du bandeau, sur la même ligne. Trop
     étroit pour une ligne (au téléphone, à côté du « ? », ou un nom long comme « Appareil de
     Golgi »), le verbe passe sous le nom, à droite : le bandeau garde ses 48 px. Ouverte, la
     phrase de l'aide passe à la ligne, sous le bandeau, sur toute la largeur de la page : le
     bandeau garde sa largeur et sa hauteur.
   - Il disparaît dès qu'on change d'onglet ou de rubrique, et ne revient pas tout seul.
   - Sur la carte, qui n'a pas de titre, il se pose juste au-dessus de la rangée des rubriques,
     devant l'océan.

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
- **Le bandeau à la place du titre.** Le 15/12/2026, en commentaire sur une photo des pages, le
  propriétaire a écrit « Quelle terrible optimisation des espaces. ». Claude a proposé, entre
  autres, d'enlever les titres et les phrases d'en-tête des onglets ; il a répondu « Aller on va
  voir ce que tu arrives à optimiser pour le gain de place ». Ce chantier « gain de place » n'est
  pas encore sur main. Claude lit cette réponse comme la permission de retirer le titre là où le
  bandeau tient le même bloc : la rangée des rubriques dit déjà quelle page est ouverte. Posé en
  plus du titre, le bandeau repoussait l'arbre des évolutions, dont le tronc repassait sous la
  fiche collée en bas (l'ADR 0120 ne lui laissait que 3 px).

## Mesures

Mesuré le 16/12/2026 sur la partie du jour 20, sans défiler, en pixels depuis le haut de
l'écran (`capture/batiments-vers-leur-page/outil/mesures.cjs`, hors dépôt) :

| Écran, page                       | Titre (sans bandeau)      | Bandeau (en arrivant) | Tronc de l'arbre          | Fiche du bas          |
| --------------------------------- | ------------------------- | --------------------- | ------------------------- | --------------------- |
| Téléphone, évolutions (Plasmide)  | 213 → 266                 | 213 → 261             | 496 → 524, puis 491 → 519 | dès 536, puis dès 531 |
| Téléphone, recherche militaire    | 213 → 266                 | 213 → 261             | 575 → 611, puis 571 → 607 | dès 483               |
| Téléphone, défense (Paroi)        | 254 → 307                 | 257 → 305             | —                         | —                     |
| Ordinateur, évolutions (Plasmide) | 216 → 297 (« ? » compris) | 241 → 289             | 527 → 555, puis 519 → 547 | dès 567, puis dès 559 |
| Ordinateur, recherche militaire   | 216 → 281                 | 216 → 264             | 591 → 627, puis 574 → 610 | dès 590               |
| Ordinateur, défense (Paroi)       | 262 → 327                 | 270 → 318             | —                         | —                     |

- **Au téléphone, en arrivant du Plasmide, tout l'arbre se voit jusqu'au tronc** : 12 px entre le
  tronc et la fiche, comme sans bandeau ; aucune page ne défile en largeur.
- **La recherche militaire** est plus haute que l'écran avec ou sans bandeau (elle défile de
  297 px au téléphone, 205 px à l'ordinateur) : son tronc passe sous la fiche collée en bas avant
  ce changement déjà. En arrivant du Réticulum, il remonte de 4 px au téléphone et de 17 px à
  l'ordinateur ; ce changement ne l'aggrave pas, il ne le règle pas non plus (ADR 0120, ses deux
  chemins restent à trancher).
- **La défense** n'a pas de fiche collée : le bandeau tient dans la place du titre.
- **Le « ? » ouvert** (mesuré par `aide.cjs`, le script de relecture du gardien, en arrivant du
  Plasmide puis du Symbiosome, en pixels : gauche, haut, largeur, hauteur). Avant la correction,
  la phrase ouverte se rangeait sur la même ligne et serrait le bandeau à 26 px de large (59 de
  haut). Maintenant :

  | Écran      | Bandeau, « ? » fermé | Bandeau, « ? » ouvert | Phrase ouverte    |
  | ---------- | -------------------- | --------------------- | ----------------- |
  | Téléphone  | 64, 213, 239, 48     | 64, 213, 239, 48      | 64, 269, 295, 61  |
  | Ordinateur | 410, 241, 404, 48    | 410, 216, 404, 48     | 410, 272, 460, 41 |

  Le bandeau ne change ni de largeur ni de hauteur ; la phrase prend toute la largeur de la page,
  sous lui. Le Réticulum mène aux troupes, qui n'ont pas de « ? ». Aucune page ne défile en
  largeur. À l'ordinateur, la page centrée en hauteur remonte quand la phrase s'ouvre, avec ou
  sans bandeau (le titre seul : de 232 à 216).

## Ce que cela coûte

- **Un toucher de plus pour monter un bâtiment qui a sa page** : bâtiment, bandeau, « Améliorer »
  (avant : bâtiment, « Améliorer »). Le Noyau, la Mitochondrie, le Ribosome et le Centrosome ne
  changent pas. Le refus « Il vous manque » mène toujours droit à la fiche.
- **Le titre de la page se cache** tant que le bandeau est là : on lit le nom de la page sur la
  rangée des rubriques. Le bandeau (48 px) est moins haut que le titre qu'il remplace (53 px au
  téléphone, 65 px à l'ordinateur, « ? » compris) : rien ne descend.
- **La fiche ne dit plus où le bâtiment travaille** : on l'apprend en touchant le bâtiment.
- **Le tuto de la défense change de chemin** : un joueur en plein milieu le reprend où il en était
  (la Paroi touchée compte toujours).
- Rien ne change pour le serveur ni pour la sauvegarde : seuls deux noms de gestes s'ajoutent à la
  liste, que le serveur lit déjà (un nom inconnu d'un site plus récent est laissé, règle C-16).
