# ADR 0080 — Les décisions du propriétaire : le risque de l'attaque, l'activité qui paie

Date : 2026-12-08 · État : acceptée (réponses du propriétaire du 08/12/2026).

Remplacé en partie par l'ADR 0170 (23/12/2026) : dans la décision 6, le héros est celui des coffres
(ADR 0135) ; le compagnon n'existe plus.

Changé en partie par l'ADR 0240 (27/12/2026) : dans la décision 4, le bouclier de nuit dure 8 h 30 au lieu
de 7 h 30 ; les pertes de la défense restent à 15,5 %.

Changé en partie par l'ADR 0236 (29/12/2026) : dans la décision 2, l'ordre `useBoost` s'ouvre dès le
palier 1, pour la seule heure du premier coffre ; le gain contre un nouvel ennemi attend toujours le palier 7.

## Contexte

L'audit des 27 chemins (`docs/audits/2026-12-08-audit-27-chemins.md`) a montré que l'attaque ne
comporte aucun risque : 11 171 pillages gagnés pour 20 perdus en 200 saisons, aucun perdu par le
robot offensif. Il a proposé trois suites, que le propriétaire a reprises mot pour mot en
demandant de les faire (« on fait ») :

> 1. Donner du vrai risque à l'attaque : des cibles qui se défendent vraiment, et un pillage raté
>    qui coûte cher. C'est ce qui permettra de tenir votre principe, et de le mesurer.
> 2. Ramener l'Ocelle et les Magnétosomes sous les 6 points d'écart, et régler l'écart du souffle
>    après le jour 17. À faire avec le réglage des branches déjà en cours.
> 3. Refaire cette boucle après ce réglage, avec les mêmes graines, pour comparer chiffre à
>    chiffre.

La suite 2 est confiée au réglage des branches (RJ-09, ADR 0079). Cet ADR porte sur la suite 1.

Les essais de la suite 1 (relevés dans l'atelier, `research_notes\risque-attaque\`) ont montré :

- **La garde des organismes simulés est très loin des armées des joueurs.** Un robot offensif
  envoie toute son armée, qui vaut 6 à 17 fois la garde de sa cible (6 fois pour un défensif).
- **Monter la garde de tous les organismes punit tout pillage.** À ×4, ×6 ou ×8, le robot
  offensif perd une part de son armée à chaque victoire et finit entre le 146ᵉ et le 196ᵉ rang ;
  le joueur présent qui pille peu ne bouge presque pas.
- **Le butin ne sert plus à rien chez un joueur présent.** Sa réserve de sucre et de briques est
  pleine dès le jour 10 (audit du 7 décembre, constat I3). Doubler ou tripler le butin ne
  l'avance pas.
- **Des organismes défensifs vraiment bien gardés** font perdre de vrais pillages à qui
  n'espionne pas, sans écraser les joueurs peu présents.

## Ce que le propriétaire a dit

À la question « Que doit rapporter un pillage réussi pour que l'attaque avantage vraiment le
joueur présent et avisé ? », il a répondu, mot pour mot :

> Je pense que c'est sytèmique. SI naturellement on a des dépots pleins, c'est que les
> constructions ne coutent pas assez. Il faut aussi ne pas trop protéger facilement ressources +
> troupes, l'activité doit être payante. esquiver l'attaque, constamment utiliser les
> ressources, faire des pillages pour arriver à lancer son prochain bâtiment. Si ça se rempli
> tout seule, les gens attendent et se désintéressent. Pillages réussi sur un nouvel ennemi
> donne 1h en accélération bonus. N'a t-on pas déjà un classement du guerrier ? si ce n'est pas
> le cas on veut un classement. On veut aussi un classement des meilleurs héros, qui je le
> rappelle prennent beaucoup d'xp à tuer des troupes.

À la question « Les organismes défensifs gardent aujourd'hui 1,7 fois mieux que la moyenne. À 4
fois mieux, l'attaquant qui n'espionne pas perd de vrais pillages […]. On le fait ? », il a
choisi : « Plus doux, ×3 ».

Plus tard le même jour, on lui a montré les mesures des deux protections que les robots savent
jouer (la durée de la nuit protégée et les pertes de la défense) : les baisser ne change rien
aux joueurs présents et fait reculer ceux qui jouent peu. Il a répondu, mot pour mot :

> baisser les deux très faiblement

## Décisions

1. **Les organismes défensifs gardent 3 fois mieux que la moyenne** (au lieu de 1,7). Celui qui
   attaque sans espionner peut tomber sur plus fort que lui et perdre le groupe envoyé.
2. **Un pillage réussi sur un nouvel ennemi rapporte une accélération d'une heure** (un
   « boost » de 60 minutes, comme ceux des coffres). « Nouvel ennemi » : un organisme que le
   joueur n'avait encore jamais pillé avec succès dans la saison.
   L'accélérateur ne s'ouvre qu'au palier 7 (`useBoost`, table de déblocage), et les pillages
   dès le palier 5. Choix de mise en œuvre, pas une parole du propriétaire : le bonus ne se gagne
   qu'une fois l'accélérateur ouvert, et un organisme ne compte comme « déjà pillé » que si le
   bonus a été payé. Avant le palier 7, rien de cette mécanique n'existe ni à l'écran ni dans
   l'état (règle n° 1 : une mécanique non débloquée n'existe pas).
3. **Les réserves ne se remplissent plus toutes seules.** Les constructions coûtent davantage,
   pour qu'un joueur présent dépense ses ressources en continu et pille pour lancer son
   prochain bâtiment. Cible mesurée par les robots : la réserve d'un joueur présent n'est
   presque jamais pleine.
4. **Ressources et troupes sont moins faciles à protéger.** Les protections (part de la réserve
   à l'abri, boucliers) sont revues à la baisse, pour que l'activité paie : esquiver une
   attaque, dépenser, piller. Le propriétaire a demandé de « baisser les deux très faiblement » :
   la nuit protégée passe de 8 heures à **7 h 30**, et la défense perd **15,5 %** de ses
   cellules à force égale au lieu de 15 % (arrondi au point : 16 %). Le joueur qui vient trois
   fois par jour recule d'environ 8 rangs en médiane ; une heure de nuit en moins le faisait
   reculer de 22 rangs, des pertes à 18 % de 40. Une nuit de 7 h 45 le faisait reculer un peu
   moins, mais faisait tomber, dans un monde, le pilleur présent derrière la cible de l'ADR
   (25 % de puissance de plus que le récolteur) : 7 h 30 la garde. Les deux chiffres comptent aussi dans les
   combats entre humains. Le bouclier d'une heure après une attaque subie, le mode absent et la
   part de pillage plafonnée entre humains ne bougent pas.
   Mention du 28/12/2026 : ces rangs viennent d'un robot qui réglait sa nuit à 15 h de son heure, et dormait sans elle. Rejouée avec
   le robot corrigé sur le jeu du 28/12, la même baisse (8 heures à 7 h 30, 15 à 15,5 %) coûte 0,2 rang en moyenne à celui qui vient
   trois fois par jour (erreur type 0,5) : le jeu et le robot ont changé depuis (journal d'équilibrage).
5. **Le classement du guerrier existe déjà** : le classement « Pillards » (tout ce qui a été pris
   à des rivaux) et le classement « Duels » (les cellules humaines détruites). Rien à créer.
6. **Un classement des meilleurs héros** viendra avec le héros lui-même (ADR 0073, décision 8 :
   le compagnon devient le héros et gagne de l'expérience au combat). Le héros n'est pas encore
   construit ; son classement est inscrit au plan avec lui.

Le robot qui pille devient aussi « avisé » : il ne pille que si le butin vaut plus que les
cellules que le combat lui coûtera (`packages/bots/src/raider.ts`). C'est un changement des
robots, pas du jeu.

## Conséquences

- Deux livraisons séparées, chacune annulable seule et mesurée seule (règle C-13) :
  - la décision 1 et le robot avisé : un chiffre (`BALANCE.rivals`) et les robots ;
  - la décision 2 : une mécanique dans le moteur (la liste des ennemis déjà pillés, gardée dans
    la sauvegarde), ses textes en français et en anglais, et sa mesure d'usage (règle C-17) :
    le nombre d'accélérateurs « nouvel ennemi » gagnés, par jour et sans donnée personnelle (le
    geste `newFoeBoost`, compté quand le bandeau de l'attaque rentrée l'annonce).
- La garde des défensifs compte aussi dans les renforts d'alliance (`reinforcements`,
  `packages/core/src/rivals.ts`) : un défensif allié renforce donc davantage le joueur.
- Les décisions 3 et 4 changent toute l'économie : elles se règlent avec les robots, dans une
  livraison à part, chiffres et mesures notés dans `docs/equilibrage/journal.md`.
- La boucle des 200 saisons (suite 3) est refaite après ces deux livraisons et après le réglage
  des branches (RJ-09), avec les mêmes graines.
- Le réglage de la décision 3 (RA-03, 08/12/2026) fait coûter les rangs supérieurs plus vite :
  la promesse « un rang supérieur coûte moins vite qu'avant » (ADR 0073, décision 5 ; palier 10) est levée. Chiffres et mesures dans le journal d'équilibrage.
- Le réglage de la décision 4 (08/12/2026) : chiffres et mesures sur 72 saisons pour les joueurs
  peu présents dans le journal d'équilibrage. Les textes du jeu ne citent plus la durée de la
  nuit en dur : ils la lisent dans l'équilibrage et l'écrivent « 7 h 30 ».
- Aucun hasard n'entre dans les combats (ADR 0018) : la garde d'un défensif est un chiffre fixe,
  que l'espionnage révèle.
