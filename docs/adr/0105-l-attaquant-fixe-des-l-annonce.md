# ADR 0105 — L'attaquant fixé dès l'annonce, et son groupe en route sur la carte

Date : 2026-12-14 · État : accepté ; suite de l'ADR 0102 (« Ce qui attend »)

## Contexte

Le 14/12/2026, le propriétaire a demandé, mot pour mot (ADR 0100, point 7) :

> « si on clic dessus on voit qui attaque et ou en est la troupe sur la map »

Il a choisi l'option 16A de la planche de l'alerte d'attaque (« 15A 14A 16 A ») : la carte de
l'océan s'ouvre avec une fiche qui dit qui attaque et l'arrivée. Ce qui n'est pas entre
guillemets n'est pas de lui.

Avant ce changement, le moteur ne choisissait le rival qui attaque qu'à l'instant du combat
(`chooseAttacker`, `core/src/incoming.ts`), selon l'état à cet instant. `PlayerState.nextRaidAt`
ne gardait qu'une heure, et le groupe attaquant ne faisait aucun trajet. La fiche écrivait donc
« Qui : connu au combat » (ADR 0102), et la carte ne montrait rien.

## Décision

1. **Le moteur annonce l'attaque, et fixe l'attaquant à cet instant.**
   - L'annonce est un événement daté d'`advance`, juste avant l'attaque dans l'ordre des
     événements. Elle tombe quand le joueur commence à être prévenu : `warningMinutes` avant
     l'arrivée (10 minutes, 30 avec l'Œil des 27 chemins), jamais avant l'instant présent.
   - Le rival est tiré comme avant : un tirage pondéré par l'envie de chacun (ADR 0073), avec la
     même graine (l'heure d'arrivée). Seul change l'instant où l'état est lu : celui de
     l'annonce, plus celui du combat. Un groupe sorti pendant les minutes de l'alerte ne change
     plus qui vient.
   - L'état garde l'attaque annoncée (`PlayerState.incoming`) : le rival, la case d'où part son
     groupe (la sienne), l'heure du départ (l'annonce) et l'heure d'arrivée.
   - Personne autour à l'annonce : l'attaque est remise à plus tard, comme quand personne
     n'était autour au combat (même délai, compté depuis l'heure prévue).
2. **Le combat se fait contre le rival annoncé.** Sa force est lue à l'heure du combat, comme
   avant. Aucun chiffre d'équilibrage ne change ; l'issue reste sans hasard (ADR 0018, B-25).
3. **Si ce rival ne peut plus attaquer à l'heure dite, son groupe fait demi-tour.**
   - « Ne peut plus », c'est : il n'est plus parmi les voisins du joueur (le joueur ou lui a
     changé de case, l'océan s'est ouvert entre-temps), il est devenu un allié, ou un vrai joueur
     a pris sa place.
   - Il n'y a pas de combat, rien n'est pris ni perdu, rien n'est compté. La prochaine attaque
     est programmée comme après une attaque sans voisin : à l'heure prévue plus un délai tiré
     d'après la graine du joueur (`nextDelay`).
   - On ne choisit pas un autre rival à sa place : la fiche aurait annoncé quelqu'un d'autre que
     celui qui vient. La bande disparaît sans rapport de combat.
   - La nuit du joueur garde sa règle : personne n'attaque pendant sa nuit, le rival revient
     après. L'annonce tombe.
4. **Une attaque déplacée est annoncée de nouveau.** L'annonce ne vaut que pour l'heure prévue
   (`incoming.arrivesAt === nextRaidAt`). Un bouclier, le mode absent ou une attaque du joueur
   peuvent déplacer cette heure : l'ancienne annonce ne compte plus, une nouvelle sera faite à
   la nouvelle heure.
5. **Une lecture pour l'interface : `incomingRaid(state, at)`.** Elle rend le rival et son nom,
   sa case de départ, la cellule du joueur, l'heure du départ et de l'arrivée, et la position du
   groupe à l'instant demandé, en ligne droite. Pour un voisin de la goutte, avant l'océan, la case de
   départ et la position sont vides : sa case n'est pas une case de l'océan, et l'écran n'a pas à
   lire les identifiants pour le savoir. Elle ne rend rien tant que le joueur n'est pas
   prévenu (la bande n'est pas là) : rien n'est montré d'avance, rien pendant sa nuit.
6. **L'écran.**
   - La fiche « Une attaque approche » dit « Qui : » et le nom du rival. Le texte « connu au
     combat » (`attack.whoAtFight`) est retiré. Si une partie n'a pas d'annonce, la ligne « Qui »
     n'est pas écrite plutôt que de dire une chose fausse.
   - Sur la carte de l'océan, le groupe d'un organisme de l'océan se dessine avec les marques de
     trajet qui existent déjà : un trait part de sa case vers la cellule du joueur, et trois grains
     tournent au bout, là où il en est, couleur de l'ennemi (les grains de nos groupes sont
     dorés). Au bout, le cercle des déplacements (`MoveMarks`), couleur de l'ennemi, porte le nom
     du rival et le temps avant l'arrivée : un mot double la couleur (charte G-57).
   - Avant l'océan, un voisin de la goutte n'a pas de case sur la carte : la fiche seule le nomme.
   - L'océan s'ouvre toujours centré sur la cellule du joueur, sans marque sur elle (ADR 0102).

## La sauvegarde

L'état passe à la version 23. Le champ `incoming` n'est écrit que quand une attaque est
annoncée : une partie sans annonce s'écrit comme avant. Une partie de la version 22 se relit sans
annonce ; si son attaque est proche, elle est annoncée au prochain passage du temps. Un exemple
figé de la version 23 est gardé (`SAVE_V23`, règle B-20). Une annonce abîmée est refusée.

Le serveur fait passer le temps avec le moteur : l'annonce s'y fait de la même façon, sans
changement de la base ni de la fonction du serveur. Elle n'entre pas dans la vitrine (B-18) :
les autres joueurs ne la voient pas.

## Conséquences

- **Code :** `core/src/incoming.ts` (`announceRaid`, `resolveIncoming`), `core/src/incoming-raid.ts`
  (`announceDue`, `incomingRaid`), `core/src/advance.ts` (l'événement `announce`),
  `core/src/save-incoming.ts` ; côté client `game/attack.ts`, `ui/AttackBand.tsx`,
  `ui/Counters.tsx`, `game/oceanScene.ts`, `cell/oceanTrails.ts`, `ui/MoveMarks.tsx` et `.css`.
- **Mesure (C-17) :** aucun geste nouveau. Le toucher sur la bande reste compté (`attackBand`,
  ADR 0102).
- **À surveiller :** un groupe qui fait demi-tour ne laisse pas de trace pour le joueur. Si le
  propriétaire veut le savoir, un mot dans le journal pourra le dire ; ce serait une demande à lui
  poser.
