# ADR 0188 — Ce que donne un niveau se lit derrière le « ? » de la fiche

Date : 2026-12-24 · État : acceptée (réponse du propriétaire du 24/12/2026) ; ce qui est marqué
« Choix de Claude » est une proposition de notre part, pas de lui.
Complète l'ADR 0176 (les descriptions courtes) et la règle G-60 (le « ? » d'un écran). Précise l'ADR
0086, point 2 : la barre dit combien d'organites manquent, leur liste se lit au-dessus.
Remplacée en partie par l'ADR 0195 (25/12/2026) : le prix et le bouton ne sont plus en bas de la fiche mais
dans la tête, sous le « ? » ; « Aller plus loin » se lit derrière lui.
Remplacée en partie par l'ADR 0201 (25/12/2026) : les Jonctions sont retirées, leur ligne n'existe plus.

## Contexte

Les descriptions des organites ont été raccourcies à sa demande (ADR 0176, point 6). Plus aucun
texte ne disait que le Centrosome accélère les naissances, ni que les Jonctions ajoutent des dons
par jour. Le « ? » d'une fiche ne nommait que ses icônes : le niveau, le prix, la durée.

Question posée au propriétaire le 24/12/2026, mot pour mot : « La fiche d'un bâtiment montre le gain
du prochain niveau, à côté du prix ? Je vous montrerais un dessin d'abord. Je conseille oui. »
Sa réponse, mot pour mot :

> « 7.Gardons le "?" Pour avoir ce genre d'informations »

Lecture de Claude : rien ne s'ajoute sur la fiche ; ces informations se lisent derrière son « ? ».

## Décision

1. **Le « ? » d'une fiche commence par ce que donne l'organite** : une ligne par effet, son icône,
   ses mots, sa valeur d'aujourd'hui (celle du niveau bâti), une flèche, celle du niveau que la
   fiche vend. Une dernière ligne nomme la flèche : « Au niveau suivant » ; si un niveau est déjà en
   chantier ou en file, elle nomme celui qui vient après eux, « Au niveau 8 ». Au plus haut niveau,
   la valeur seule. Ni le prix de la fiche ni sa phrase ne changent.
2. **Les valeurs viennent du moteur** : `organelleGains` (`packages/core/src/organelle-gains.ts`)
   lit les règles du jeu une fois sur l'état du joueur, une fois sur le même état au niveau que la
   fiche vend (`soldLevel`). Aucun chiffre n'est écrit dans l'interface.
3. **Rien avant son heure** (F-03) : les trajets attendent la carte, l'attaque du Symbiosome les
   cellules filles, le niveau des évolutions les évolutions, chaque réserve son compteur. Tant que
   les niveaux n'existent pas, un organite bâti ne dit rien d'un « niveau suivant ».
4. **Le Centrosome bâti garde son aide à lui**, qui commence par la même ligne.

   | Organite                      | Ce que dit son « ? »                                                |
   | ----------------------------- | ------------------------------------------------------------------- |
   | Noyau                         | Niveau maximum des organites ; celui de la Réserve ; bonus sur tout |
   | Mitochondrie, Réticulum lisse | Production par minute                                               |
   | Vacuole                       | Réserve de chaque ressource                                         |
   | Cils                          | Durée des trajets dans l'océan                                      |
   | Centrosome                    | Vitesse des naissances                                              |
   | Paroi                         | Votre défense                                                       |
   | Récepteurs                    | Niveau des rapports d'espionnage ; nombre maximum de sondes         |
   | Plasmide                      | Prix des gènes ; niveau maximum des évolutions                      |
   | Réticulum rugueux             | Vitesse des recherches                                              |
   | Symbiosome                    | Attaque, si un héros la mène                                        |
   | Jonctions                     | Dons par jour ; temps gagné par l'aide d'un allié                   |

5. **Le « ? » est en haut de la fiche**, et son contenu s'ouvre juste dessous :
   le prix et le bouton restent en bas (ADR 0086). Question posée le 24/12/2026 : « où mettre le
   « ? » d'un bâtiment ? ». Sa réponse, mot pour mot :

   > « 15/ En haut mais ça ne peut pas décaler le nom du bâtiment de la sorte »

   Le nom garde donc sa place, sa taille et ses retours à la ligne.

6. **Le Centrosome suit la même règle.** Question posée le 25/12/2026 : « Le « ? » du Centrosome à
   côté de son niveau, comme sur les autres fiches ? ». Sa réponse, mot pour mot :

   > « Oui celui du centrosome comme les autres »

   C'est le même bouton (`SheetHelp`) ; la croix, le niveau et le panneau du bas ne bougent pas.

## Choix de Claude

- **Le « ? » se pose sous le nom, à droite du niveau**, par-dessus la ligne et hors du flux : il ne pousse
  rien. Sa zone à toucher fait 44 px (G-11), sans couvrir le nom ni la croix.
- **Au Centrosome, l'aide s'ouvre en haut de la partie qui défile**, sous la ligne de l'armée : dès
  480 px de haut, sa fiche prend tout l'écran sans défiler elle-même, et une aide posée au-dessus de
  cette ligne pousserait le reste sous le panneau du bas. Plus bas, la fiche entière défile (ADR 0163) :
  l'aide garde la même place, et l'ouvrir ramène la fiche tout en haut.
- **Le « ? » se referme quand la fiche change de sujet**, par un lien ou parce que le Centrosome finit de
  se bâtir : le Centrosome s'ouvre toujours sur son armée (ADR 0163, point 1). Il n'y paraît qu'une fois
  l'aide arrivée, pour ne jamais s'ouvrir sur rien.
- **Le prix et le bouton restent collés en bas**, « ? » ouvert ou fermé (ADR 0086, point 1). La liste
  des organites que le Noyau demande sort de la barre : elle se lit juste au-dessus, dans la fiche, en
  défilant, chacun en lien. Collée, elle prenait jusqu'à trois rangées et poussait le prix sous le nom
  dès 667 px de haut. La barre dit à la place combien il en manque : « 6 organites à monter ».
- **Sur un petit écran** (moins de 360 px de large ou de 720 px de haut), la barre et l'aide se
  resserrent, et la barre ne garde des manques que le nombre d'organites : les quantités se lisent en
  corail dans le prix, et au-dessus. Mesuré : sans cela, la première ligne de gain est coupée sous
  657 px de haut, et vers 710 px quand le prix prend deux rangées.
- **La valeur entière du joueur, pas la part de l'organite** : la production, la réserve, la défense
  et les trajets comptent aussi ses gènes, ses évolutions et son Noyau. L'écart entre les deux valeurs
  est ce que le niveau lui apporte vraiment. La production se lit avant l'entretien des cellules
  filles ; la fiche de la ressource, elle, montre le débit net.
- **Un effet au plancher ou au plafond montre sa valeur seule** : à −75 % de trajets, un niveau de
  Cils n'annonce rien ; un héros déjà au plafond de l'armée non plus.
- **Tous les gènes pris, plus de prix des gènes** au « ? » du Plasmide : il n'y en a plus à acheter.
- **Un trajet se juge sur sa durée** : tant que le niveau suivant la raccourcit, le « ? » des Cils et la
  fiche de Nage rapide le disent. Le pour cent reste entier (ADR 0145) ; quand un héros en place rend
  les deux entiers égaux, ils prennent une décimale : « −74,5 % → −75,5 % ».
- **À bâtir**, seulement ce que le premier niveau change. Le Centrosome, le Réticulum rugueux et
  les Jonctions n'accélèrent rien au niveau 1 : leur « ? » n'ajoute alors aucune ligne.
- **Aucune icône nouvelle**, et deux effets n'ont jamais les mêmes (G-04) : un effet porte celles qu'il a
  partout, une vitesse ou une durée l'icône de ce qu'elle change suivie du chronomètre. Aucune ne dit
  « le plus haut niveau », « tout » ni « combien de sondes » : ces lignes n'ont que des mots, et
  gardent la colonne vide pour rester alignées.

## Conséquences

- La fiche tient seule l'état du « ? » (`OrganelleSheet`), pour l'en-tête et pour le Centrosome.
- Pas de nouveau geste : `legendSheet` et `foldHelpCentrosome` comptent déjà l'ouverture du « ? »
  (C-17).
- Fermé, le « ? » ne calcule rien (F-16) ; ouvert, il suit le niveau qui finit.
- Ce que montre chaque niveau d'un rapport d'espionnage, et les organites que chaque niveau des
  cellules filles demande, ne sont pas dits ici.

## Ce qu'on vérifie

- `packages/core/src/organelle-gains.test.ts` : la valeur annoncée est celle que l'on a une fois
  monté, pour chaque organite ; rien d'annoncé au plus haut niveau ni au plancher.
- `packages/client/src/game/gainLines.test.ts` : les lignes, en français et en anglais, et chaque
  effet caché avant son palier.
- `packages/client/src/ui/SheetGains.test.ts` : la place dans le « ? », rien quand il est fermé.
