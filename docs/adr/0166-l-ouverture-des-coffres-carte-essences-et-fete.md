# ADR 0166 — L'ouverture des coffres : la carte, les essences et la fête

Date : 2026-12-23 · État : acceptée par le propriétaire le 23/12/2026 (« Ça me convient »), sauf les
trois sons, sur lesquels il n'a pas répondu (§ « Ce que le propriétaire a accepté »). Complète
l'ADR 0139 (l'écran des héros et des coffres), qui garde le contenu, les chances et
l'ordre « un coffre après l'autre ».

Remplacé en partie par l'ADR 0173 (23/12/2026) : un héros déjà possédé donne ses essences, au lieu
d'une étoile ou de l'ambre ; chaque coffre donne un peu d'ambre.

Remplacé en partie par l'ADR 0185 (24/12/2026) : le bilan est une liste, un seul coffre n'en a
plus et, une fois posé, se ferme au toucher suivant (décision 7). Le masquage du bilan (décision 12) est gardé.

Changé en partie par l'ADR 0289 (02/01/2027) : pendant le guide du départ, après le premier coffre, le bouton mis en
avant ouvre tous les autres.

Changé en partie par l'ADR 0291 (02/01/2027) : dans la ligne qui annonce les héros rares, un héros pas encore à soi se
montre net, sans silhouette ni cadenas. Ailleurs, rien ne change.

## Ce que le propriétaire a dit

Le 23/12/2026, mot pour mot :

> « Les coffres : besoin d'une animation
> Ça vibre ça fait sortir les objets on voit une carte sortir si on a un héros, on voit simplement
> des essences avec la forme floutees comme image en dessous. Je ne vois pas bien quand c'est une
> carte débloquée complètement ou si on a eu des essences. Je veux une animation de fête lors qu'on
> débloque un héros et plus c'est un rare plus c'est beau et festif »

Avant, un héros entier et des essences sortaient tous deux dans la même carte, au même cadre : seule
une ligne de chiffres les séparait.

## Décision

1. **Le coffre vibre, puis s'ouvre, et ce qu'il contient en sort.** Les deux coffres, la capsule
   d'œufs et le champignon, tremblent 0,45 s sous le doigt. Le coffre seul : l'écran ne bouge pas
   (G-52). Toucher pendant la vibration ouvre aussitôt. L'ordre du champignon part à l'ouverture :
   une scène fermée pendant la vibration laisse le coffre à ouvrir. Si l'appareil sait
   déjà, par l'état du serveur, qu'il n'a plus de coffre, la scène reste et le dit : « Ce coffre
   n'est plus là : il a déjà été ouvert. » (F-05). S'il ne le sait pas encore, il montre le contenu
   prévu, puis prend l'état du serveur sans message ; rien n'est crédité deux fois. C'était déjà le
   cas avant. Le champignon passe par le dialogue du jeu, avec sa croix (F-12, G-17). Ses gains ont
   l'habit de ceux de la capsule : une pastille, une icône, un chiffre (G-60).
2. **Un héros entier est une carte.** Elle monte par la fente de la capsule, de profil, puis se
   tourne : gravure nette, rareté, nom, et une bande pleine à la teinte de la rareté, « Héros
   débloqué ». Des essences qui réunissent un héros nouveau donnent la même carte.
3. **Une étoile de plus, ou de l'ambre** : une carte aussi, sans la bande, avec ce qu'elle apporte
   (« Une étoile de plus » et ses étoiles, « Changé en ambre » et son compte), et une petite fête de
   bulles, la même à toutes les raretés. Des essences qui réunissent un héros, une étoile ou de
   l'ambre sortent aussi en pastille, avec leur nombre.
4. **Des essences ne sont jamais une carte.** C'est une goutte d'eau ronde vue au microscope, le
   héros au fond ; devant, autant d'essences gravées que le coffre en a donné, puis le mot
   « Essences », le gain, la jauge et « réunies / nécessaires ». Rectangle ou rond, bande pleine ou
   jauge, essences devant ou non : la différence tient sans lire et sans la couleur (G-57).
5. **Débloqué : net. Pas débloqué : noir, flou, sous cadenas.** La règle est la même pour tous les
   héros du joueur : la collection, la fiche, l'ouverture des coffres, goutte comprise, et le bilan. Le
   héros d'un autre joueur, dans un rapport de combat, reste net (ADR 0168). Le 23/12/2026, le
   propriétaire demandait « des essences avec la forme floutees comme image en dessous », sans parler
   d'un héros déjà débloqué ; nous avions choisi de le flouter aussi, dans ses couleurs. Le
   24/12/2026, mot pour mot : « Les héros debloqué sont quand même floutés ». Un héros déjà au joueur
   est donc net dans la goutte. L'image ne le dit pas seule : le nom d'un héros inconnu porte le petit
   cadenas de la collection, et la voix dit d'un héros débloqué qu'il est déjà au joueur.
6. **La fête est une éclosion.** Au XIXᵉ siècle, on rangeait des diatomées en rosaces sous le
   microscope. Des œufs, des larves et des bulles jaillissent de la capsule, puis le plancton se
   range en couronne autour de la carte. La couronne reste.

   | Rareté     | Durée | Ce qui se passe                                                                                                                                                                         |
   | ---------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | (étoile)   | 0,9 s | des bulles, rien ne reste                                                                                                                                                               |
   | Commun     | 1,2 s | des bulles, un demi-rang de disques au pied de la carte                                                                                                                                 |
   | Peu commun | 1,8 s | des œufs, deux palmes de diatomées comme des lauriers, des disques                                                                                                                      |
   | Rare       | 2,4 s | des larves, la couronne se ferme, un second rang d'étoiles                                                                                                                              |
   | Épique     | 3,2 s | la carte tourne d'abord sur son dos ; trois rangs, des radiolaires, qui glissent en sens contraires                                                                                     |
   | Légendaire | 4,2 s | quatre rangs en deux encres, des éventails, deux méduses montent du fond                                                                                                                |
   | Mythique   | 6 s   | la capsule tremble encore, le plancton de tout l'écran se rassemble vers elle ; la carte sort, la bête traverse derrière elle ; sept rangs, quatre méduses, les teintes de la signature |

7. **Elle ne retient jamais le joueur.** « Ouvrir le suivant » est là dès l'ouverture. Toucher
   n'importe où pose tout de suite l'image finale ; toucher encore passe à la suite. Sans
   toucher, elle ne se pose qu'une fois le dernier mouvement fini : la jauge, la dernière essence, le
   dernier gain. À la suite, un coffre d'essences tient 2,7 s, 2,85 s à dix essences, vibration
   comprise, contre 3 s avant ; une fête se joue en entier.
   « Ouvrir le suivant » fait vibrer la capsule d'après sans second toucher.
8. **« Réduire les animations »** donne la même image finale, couronne comprise, sans mouvement.
9. **À voix haute** : une zone `role="status"` est dans la page avant l'ouverture. Elle dit « Héros
   débloqué : Mégalodon, Mythique. » ou « 5 essences pour Mégalodon : 7 réunies sur 500. »
   D'un héros déjà là, elle ajoute « déjà à vous », ou « déjà à toutes ses étoiles » quand il est
   changé en ambre. Le champignon a la même zone : elle dit chaque gain, ou pourquoi le coffre ne
   s'ouvre pas.
10. **Le mot « essences »** remplace « cellules » pour un héros, partout : c'est celui du
    propriétaire, et « cellules » se confondait avec les cellules filles (G-34).
11. **Le son** reprend trois sons présents : `win` pour un héros débloqué, `reward` pour une étoile
    ou de l'ambre, `harvest` pour des essences (G-22). Aucun son nouveau.
12. **Le bilan cache aussi les héros à découvrir.** Le propriétaire, le 24/12/2026, mot pour mot :
    « Dans le récap, les héros non debloqués ne sont pas floutés après les 10 coffres. On voit les
    images en clair ». Un héros qu'aucun de ces coffres n'a débloqué, et qui n'était pas déjà au
    joueur, y est noir, flou et sous cadenas, comme dans la collection. Débloqué par l'un d'eux,
    entier ou par des essences réunies, il est en clair, quel que soit l'ordre des coffres. La voix
    dit « à découvrir » après son nom, et le « ? » explique le cadenas quand il y en a un.

## Comment c'est fait

- La fête est une planche dessinée sur un canevas 2D (`cell/partyStage.ts`), derrière la carte ; ses
  figures (`cell/plankton.ts`) sont gravées par le code une fois, puis posées. Aucune image nouvelle,
  aucune dépendance. PixiJS n'est pas chargé pour elle.
- `game/hatchParty.ts` dit ce que contient chaque fête, `game/hatchMotion.ts` où va chaque figure à
  chaque instant. Rien n'est tiré au sort : les places viennent de suites fixes (F-18). Le contenu
  vient du moteur.
- La boucle s'arrête à la fin, au toucher et à la fermeture (F-16). Rien n'est créé à chaque image.
- La scène vient avec la page Héros, à la demande. Le champignon a quitté le premier chargement : son
  code et sa feuille se chargent quand un coffre ou le cadeau d'alliance attend.

« Avant » est `prochaine-version` avec le rapport de combat (ADR 0168), « Après » la même avec ce
changement.

| Premier chargement | Avant    | Après    | Plafond |
| ------------------ | -------- | -------- | ------- |
| Code               | 374,7 Ko | 373,6 Ko | 375 Ko  |
| Styles             | 19,4 Ko  | 18,9 Ko  | 20 Ko   |

## Mesures (C-17)

`heroCapsule` et `heroChain` restent. `heroPartySkip` compte les fêtes passées d'un toucher ou d'un
bouton, jamais des essences, qui n'ont pas de fête : si presque toutes le sont, elles sont trop
longues.

## Ce que la revue a corrigé

Le 23/12/2026, après la réponse du propriétaire ci-dessous. Ce sont des corrections de la revue :
ni ses demandes, ni couvertes par son accord.

- la croix du champignon, et sa phrase quand le coffre est déjà ouvert ailleurs ;
- le petit cadenas devant le nom d'un héros inconnu, sur la ligne du nom, jamais sur la goutte ;
- la pastille au filet et l'icône des gains du champignon, à la place des mots ;
- « Voir le coffre suivant », à la place de « Coffre suivant ».

## Ce que le propriétaire a accepté, et ce qu'il reste à lui demander

Le 23/12/2026, on lui a renvoyé les films du héros mythique, du héros rare et des essences, et l'image
qui compare un héros et des essences. La question, mot pour mot :

> « Trois choix à valider avec l'animation :
>
> - Elle prend tout l'écran et dure plus longtemps que les autres animations du jeu : environ
>   6 secondes pour un mythique, 2 pour des essences.
> - Le mot « essences » remplace « cellules » pour les héros, pour ne plus les confondre avec vos
>   troupes.
> - « Ouvrir le suivant » ouvre directement le coffre d'après, sans revenir à la liste.
>
> Est-ce que cela vous convient, ou voulez-vous changer quelque chose ? »

Sa réponse, mot pour mot : « Ça me convient ».

**Écrit dans la question, donc accepté :**

- **La durée (G-55)** : la fête va de 1,8 à 6 s à partir du Peu commun, au lieu de 1,2 s au plus.
  Des essences sont posées 1,6 s après le toucher, 1,75 s quand il y en a dix, vibration comprise :
  sous les 2 s annoncées.
- **Le plein écran (G-17)** : la scène couvre le voile. Toucher à côté n'y ferme donc plus, mais fait
  avancer ; cette conséquence n'était pas écrite dans la question. La croix et Échap ferment toujours.
- **Le mot « essences »** (décision 10).
- **L'enchaînement** : « Ouvrir le suivant » fait vibrer le coffre d'après sans second toucher
  (décision 7).

**Pas écrit dans la question :**

- **Le flou (G-30)** : derrière des essences, il ne touche que le héros pas encore débloqué, comme
  dans la collection. Le film et l'image qu'il a acceptés floutaient aussi un héros déjà débloqué ;
  sa phrase du 24/12/2026 le remplace (décision 5).
- **Le nombre de choses qui bougent (G-54)** : jusqu'à quinze, au lieu de douze : dix essences, trois
  gains, le voile de la goutte et la jauge. L'image, renvoyée avec les films avant sa réponse, montre
  à droite un coffre à +10 : il a vu dix essences posées, au repos, pas leur mouvement. Montrer moins
  d'essences que le chiffre dit aurait menti. La fête, elle, est dans une planche.

**La taille des essences (G-05)** : une essence mesure 40 px, au lieu de 46. Question posée à part au
propriétaire, devant l'image `comparaison-46-40-dix-essences-375.jpg` (46 px à gauche, 40 px à
droite), mot pour mot : « Pour les essences, gardez-vous la taille de gauche ou prenez-vous celle de
droite, un peu plus petite ? » Sa réponse, le 23/12/2026, mot pour mot : « A droite ». Ce n'est pas
une exception : 40 px est une taille de la charte.

**Les sons** (décision 11) n'étaient pas décrits dans cette question : dit au propriétaire ensuite, sans
réponse à ce jour. « Ça me convient » ne vaut pas accord sur eux. G-22 ne demande pas d'exception :
un événement nouveau y entre par sa ligne, avec un son de la liste, et c'est ce qui est fait. Ce qui
change pour lui, c'est qu'une scène muette ne l'est plus.

Chaque exception ne vaut que pour cette scène.

Proposé, pas fait : faire vibrer le téléphone lui-même (`navigator.vibrate`), que l'iPhone
n'accepte pas.

## Conséquences

- Un héros dont la fête paraît trop longue se règle par un jeton, `--dur-party-…`.
- Une rareté nouvelle ne compile pas sans sa fête.
- Deux commits de cette branche mêlent un déplacement sans effet et un changement de comportement,
  contre la règle C-13 : `0d04fae0` sort `ChestItems.tsx` et `CapsuleSummary.tsx` de leurs fichiers
  avec la vibration et la fête ; `b1c6a5f6` déplace la feuille du champignon et le charge à la
  demande. Question posée au propriétaire, mot pour mot : « Acceptez-vous de garder tel quel
  l'historique des deux étapes enregistrées du chantier des coffres ? » Sa réponse, le 23/12/2026,
  mot pour mot : « Oui, garde l'historique des coffres tel quel ». **C'est un écart à C-13, accepté
  pour ces deux commits seulement** dans cette branche ; la règle ne change pas pour les suivants.
- Le contraste des textes ne change pas. La couronne passe derrière les boutons, et tout
  texte posé sur elle a un fond plein.

Images : `capture/coffres-fete/` de l'atelier, hors du dépôt.
