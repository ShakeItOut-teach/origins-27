# ADR 0259 — Le concours donne des heures de production, et des coffres aux neuf premiers

Date : 2026-12-29 · État : acceptée pour les deux demandes du propriétaire ; les points marqués « choix de Claude »
sont à confirmer. Branche `coffres-du-concours`, partie de `main` (00baf24d, sauvegarde 49).
**Change en partie l'ADR 0135** (d'où viennent les coffres de héros) et l'ADR 0243 (ce que rapporte le détour du concours).
**Complète** les ADR 0015 (qui compte dans l'océan), 0139 et 0145 (le contenu des coffres), et 0250, dont il reprend la courbe.

## Contexte

Le premier du concours gagnait 1 500 sucres, 1 000 briques et 300 protéines, toute la saison. Au jour 21, une cellule du milieu de
l'océan produit ces 1 500 sucres en deux minutes. Le propriétaire, mot pour mot, le 29/12/2026 :

> « Pareil, le concours doit donner des coffres. Donnons en 10 pour le top 1 jusqu'à 1 pour le 9eme »

Question posée ensuite : « Es-tu d'accord pour que les ressources du concours suivent aussi la production du joueur du milieu ? » Sa
réponse : « D'accord oui pour les RSS du concours » (RSS : les ressources).

## Décision

1. **Les neuf premiers trouvent dans leur coffre du concours 10, 8, 7, 6, 5, 4, 3, 2 et 1 coffres de héros.** Dix marches ne tiennent
   pas dans neuf places : cette échelle, qui saute le 9, lui a été annoncée. Rien au-delà du neuvième. Ceux qu'un Spécimen aurait
   gagnés ne vont à personne.
2. **Le coffre contient des heures de production de la cellule du milieu de l'océan**, en ATP et en lipides : 8 heures au
   premier, 7 aux rangs 2 et 3, 6 jusqu'au dixième, 4 jusqu'au vingt-cinquième, 2 jusqu'au cinquantième (le nombre d'heures est un
   choix de Claude, réglé par la mesure). Les 50 places payées le restent.
3. **Les accélérateurs ne changent pas** : 10, 6, 4, 2 et 1.
4. **Les protéines ne changent pas** (choix de Claude) : 300, 200, 120, 60 et 30. La cellule n'en produit pas, comme à minuit (ADR 0250).
5. **Le rang et les gains se lisent au dernier instant du concours** (choix de Claude). Le moteur les lisait au premier instant du
   jour suivant, avec un jour de croissance de plus pour les Spécimens : l'écran annonçait un rang, le coffre en donnait un moins bon. C'est
   le défaut que l'ADR 0250 a corrigé pour la ligue. Voir « Ce que cela change ».

## Quel milieu

**La cellule au milieu de tout l'océan, par sa puissance** (choix de Claude) : la 250e sur 500. Le concours classe tout l'océan, donc
tout le monde se compte sur la même base, et le premier reçoit toujours plus que le deuxième.

Écarté :

- **Le milieu de sa ligue**, comme à minuit : deux joueurs au même rang du concours toucheraient des gains différents, et un joueur au
  rang 20 en haute ligue toucherait plus qu'un premier en basse ligue.
- **Le milieu des cinquante premiers du concours** : au thème « Pillage » ou « Armée », ce groupe change de force d'une semaine à l'autre.
- **La production de chacun** : elle paie le plus à qui a déjà le plus, et montrerait l'économie des autres (B-18).

La courbe qui traduit une puissance en production est celle de l'ADR 0250 (`leagueReward.sugarPerHour`, lipides à 38 %). Les deux
récompenses la lisent par la même fonction, `middleProduction` (`packages/core/src/middle-production.ts`). **À refaire** au même moment qu'elle.

| Le milieu produit, par heure | jour 7 | jour 14 | jour 21 |
| ---------------------------- | ------ | ------- | ------- |
| ATP                          | 12 700 | 28 300  | 40 500  |

## Ce que cela change

**Un rang meilleur au premier concours.** Lu un jour plus tôt, le joueur à dix visites passe du rang 15 au rang 5 (médiane de 48 mondes), et celui à
quatre visites du rang 37 au rang 18. C'est le rang que l'écran leur montrait déjà.

**La semaine du pillage est facile.** Au troisième concours, chaque robot qui pille et vient au moins deux fois par jour finit premier, dans les
48 mondes : les Spécimens y progressent peu. Les dix coffres y iront à l'humain qui pille le plus, sans grand effort s'il est seul. Ce n'est pas
nouveau ; le lot l'est. Rien n'est changé ici.

**Le détour du concours** (ADR 0243) : redescendre avant le minuit qui ouvre une semaine de puissance, puis remonter, ajoute 100 points par zone. Au premier
concours, 5 à 2 080 points séparent le neuvième du dixième Spécimen (302 au milieu de 48 mondes). Le détour, 300 points au plus, fait donc gagner au moins une place au
dixième dans 24 mondes sur 48, et trois au plus : un à trois coffres de héros. Il reste ouvert ; la question posée au propriétaire par l'ADR 0243 attend toujours, avec ce nouveau prix.

## Le dernier concours ne sert à rien

Il finit à l'instant où la saison ferme : son coffre ne s'ouvre jamais. C'était déjà le cas. Il y a donc **trois concours utiles** par
saison, et 30 coffres au plus. L'écran ne montre plus ses gains : ni
récompenses, ni « ? », et une phrase dit que ce dernier concours ne donne rien (`contestPays`). L'aide, le tuto et la note de version le disent aussi. La question « le finir un jour plus tôt ? » est posée au
propriétaire, sans réponse : **rien n'est fait**.

- **Où ce serait** : `packages/core/src/contest.ts`, `closingDay` (`SEASON_DAYS + 1` devient `SEASON_DAYS`) et `contestWeek` (pas de concours le
  dernier jour), plus une ligne d'écran pour ce jour-là.
- **Ce que cela coûterait** : un paiement utile de plus, au dernier jour. Au premier, 10 coffres et 8 heures, soit environ 344 000 ATP et
  131 000 lipides ; 40 coffres au plus par saison au lieu de 30. Les organites sont alors presque tous au niveau 20 : le reste irait aux héros et aux
  troupes. Pas mesuré.

## Parties en cours (C-16, B-20)

**La sauvegarde reste la 49.** Elle garde déjà `heroChests` pour tout coffre, quel que soit son genre (ADR 0250). Un coffre du concours gagné
avant garde son contenu et s'ouvre comme avant ; son titre dit maintenant son rang, déjà écrit dedans. Un site resté ouvert lit
les nouveaux coffres, parce qu'il connaît la version 49. Le concours en cours à la mise en ligne paie selon la nouvelle règle.
Un concours déjà fini à la mise en ligne paie selon la règle en place au moment de la visite : qui est revenu avant garde l'ancien coffre, qui
revient après reçoit le nouveau. La place des autres humains dans un tel concours suit l'ADR 0261. Accepté : cela n'arrive qu'une fois, et personne ne
reçoit moins que ce que son écran annonçait.

## Abus et limites

- **Finir exprès moins bien ne paie jamais** : le schéma refuse une tranche moins payée que la suivante.
- **Gonfler le milieu de l'océan** : un joueur ne le déplace que d'un rang.
- **Accepté**, comme à minuit : le concours se juge à la visite suivante. Les autres humains y comptent avec leur progression gardée, qu'ils
  soient déjà revenus ou non (ADR 0261, avec ses limites). Deux humains peuvent encore toucher les mêmes coffres.
- **Jamais sans eux** : si le serveur ne peut pas lire les autres humains, il refuse la requête, sans rien écrire (ADR 0250).
- **Aucun hasard** : la place et les gains se calculent ; seul le contenu d'un coffre de héros est tiré.

## À l'écran (choix de Claude)

- **La première ligne des récompenses** dit « Rangs 1 à 9 », l'icône du coffre et les neuf nombres en or ; le sien est souligné. Les
  lignes suivantes disent les gains de chaque tranche, en icônes et en chiffres. La liste des 50 premiers ne change pas.
- **En tête, « Votre gain au rang N »** : tout ce que gagne le joueur, coffres compris, sur le fond or de la ligne à soi. Rien au-delà du rang 50.
- **La note de fin** dit le rang du coffre rendu par le serveur, et attend sa réponse. Sans coffre, elle ne dit pas de rang.
- **Le « ? »** près de « Récompenses » nomme chaque icône et dit d'où viennent les ressources, et qu'elles montent jusqu'à la fin. Ouverture
  comptée : `legendContest`.
- **La page se charge à la demande** (F-15) : ses styles, comptés au premier chargement, le portaient à 20,3 Ko pour 20 permis. Il est à 19,6 Ko, le code à 354 Ko.
- **Le coffre** s'appelle « Coffre du concours · rang 3 ».
- **L'aide** a une question de plus, « Que gagne-t-on au concours ? » ; le tuto et la note `contestHours` disent les nouveaux gains.

## Lire ces gains depuis ailleurs

`contestBoard` donne la place, `contestGain(classement, rang)` les gains, `contestChests(rang)` les coffres, `contestEndsAt` la fin. L'écran et le
moteur appellent les mêmes ; un futur message du jour pourra faire de même.

## Mesure d'usage (C-17)

`heroMeasure.ts` compte les coffres du concours ouverts (`contest:opened`) et les coffres de héros qu'ils donnent (`chests:contest`), en
totaux par saison, sans le joueur. Aucune migration.

## Mesures

48 mondes : les huit de la CI et 40 autres, où ont été mesurés l'état d'avant, les coffres seuls et cinq réglages. Six rythmes, 288 saisons par réglage. « Seuls » : les coffres sans aucune ressource.

| Tout au rang 20, jour moyen ± erreur type | avant      | coffres seuls | règle      |
| ----------------------------------------- | ---------- | ------------- | ---------- |
| dix visites                               | 22,7 ± 0,2 | 22,7 ± 0,2    | 22,4 ± 0,2 |
| grand pilleur                             | 22,5 ± 0,1 | 22,8 ± 0,1    | 22,4 ± 0,1 |
| quatre visites                            | 22,4 ± 0,1 | 22,0 ± 0,1    | 22,1 ± 0,1 |
| récolteur                                 | 25,8 ± 0,2 | 25,8 ± 0,2    | 25,3 ± 0,1 |
| deux visites                              | 22,6 ± 0,1 | 22,5 ± 0,1    | 22,5 ± 0,1 |
| une visite                                | jamais     | jamais        | jamais     |

**La saison finit d'un dixième à une demi-journée plus tôt, selon le rythme.** Le récolteur avance le plus (0,44 jour ± 0,14) ; à quatre visites, les coffres
seuls donnent déjà toute l'avance (0,40 jour). Les dates des huit mondes tiennent toutes, sans qu'une borne bouge.

| Par saison, avant → après | puissance finale  | coffres de héros | dont concours | étoiles     | premier Légendaire | concours dans l'ATP gagné |
| ------------------------- | ----------------- | ---------------- | ------------- | ----------- | ------------------ | ------------------------- |
| dix visites               | 229 500 → 229 600 | 416 → 438        | 19            | 39,9 → 41,3 | jour 1             | 0,01 → 1,2 %              |
| grand pilleur             | 262 500 → 262 700 | 441 → 466        | 24            | 41,2 → 42,7 | jour 1             | 0,01 → 1,3 %              |
| quatre visites            | 183 200 → 186 600 | 358 → 370        | 10            | 36,5 → 37,4 | jour 2             | 0 → 1,1 %                 |
| récolteur                 | 196 800 → 198 900 | 378 → 385        | 3             | 37,7 → 38,2 | jour 1             | 0 → 0,5 %                 |
| deux visites              | 42 900 → 44 300   | 324 → 334        | 10            | 34,4 → 35,0 | jour 3,4           | 0 → 0,9 %                 |
| une visite                | 11 300 → 11 200   | 269 → 272        | 3             | 29,6 → 30,0 | jour 6,4           | 0 → 0,7 %                 |

**Le grand pilleur reste le plus fort** : il gagne tous ses duels contre le joueur à dix visites et contre le récolteur (2 304 de chaque), et il est le plus puissant
des deux dans les 48 mondes. Sa puissance vaut 132 % de celle du récolteur, contre 134 % avant.

Qui finirait au même rang aux trois concours utiles, à côté de ce que sa cellule produit dans la saison :

| Rang | ATP du jour 8, du 15, du 22 | coffres de héros | part de sa saison, avant | après  |
| ---- | --------------------------- | ---------------- | ------------------------ | ------ |
| 1er  | 102 000, 226 000, 324 000   | 30               | 0,009 %                  | 1,34 % |
| 9e   | 76 000, 170 000, 243 000    | 3                | 0,005 %                  | 1,19 % |
| 25e  | 51 000, 113 000, 162 000    | 0                | 0,003 %                  | 0,91 % |
| 50e  | 25 000, 57 000, 81 000      | 0                | 0,002 %                  | 0,53 % |

**Comment les heures ont été choisies.** 25 réglages essayés, les coffres seuls compris : 22 sur les huit mondes et le monde 27, trois sur les 48 mondes. Les moyennes se valent, mais les bornes comptent des mondes un par un, et 21
en franchissaient une : même les coffres seuls (deux mondes où dix visites finissent au jour 21, pour un permis). Quatre passaient ; celui-ci a été
préféré à 10, 8, 6, 4 et 2, qui avançait la fin un peu plus. **Il passe donc en partie par chance** : le prochain changement d'équilibre pourra faire sortir un monde de sa borne sans être en cause.
Dans les 40 autres mondes, la règle ne sort pas plus souvent des bornes qu'avant : dix visites avant le jour 22, 7 → 6 ; récolteur avant le jour 25, 8 → 7 ;
pilleur sorti avant le jour 23, 4 → 5.

**La marge des essences est dépassée, et rien n'est forcé.** Qui fait toutes ses tâches, finit premier chaque nuit et premier aux trois concours ouvre 517 coffres au lieu de
487 : dix Légendaires ou Mythiques garantis au lieu de neuf. Les essences seules lui paient alors un Légendaire dans **7,1 %** des cas (4 000 tirages ; 6,3 % sur les 400 du test) ; le test des nuits en
permet 5 %, une marge posée par Claude le 19/12/2026 (ab0da3595), jamais fixée par le propriétaire, et c'était 4,1 % avec les nuits seules. Jamais un Mythique. `human.test.ts` garde les 5 % pour qui est premier chaque nuit ; pour ce joueur-ci, il vérifie le reste, et cet écart
attend le propriétaire. Aucun robot ne s'en approche : 483 coffres au plus dans les 48 mondes. Avec 5 coffres au premier au lieu de 10, ce serait 5,9 % ; la part vient surtout de la ligue.
Proposition : l'accepter pour ce seul joueur, jusqu'à 8 %. Sinon, passer à environ 104 essences pour un Légendaire (4,8 % sur 4 000 tirages ;
5,2 % à 103), ce qui change un nombre du propriétaire (100, ADR 0135) pour tous les joueurs.

**Étoiles** : 38 dans le monde 27, pour 38 permises. La borne n'a pas bougé ; l'accord du propriétaire pour 39 n'a pas servi.

**Pas mesuré** : un océan plein d'humains, un joueur né en cours de saison, un concours fini un jour plus tôt.

## À confirmer par le propriétaire

- Le milieu de tout l'océan, et non celui de la ligue.
- 8, 7, 6, 4 et 2 heures de production.
- Les protéines inchangées.
- Le rang lu au dernier instant du concours, qui donne un meilleur rang que la veille de cette version.
- 7,1 % pour le joueur qui gagne tout, au-dessus de la marge de 5 % de Claude.
- Finir le dernier concours un jour plus tôt, ou non.
- Le détour du concours (ADR 0243) : 300 points au plus, une fois par saison, qui valent maintenant un à trois coffres de héros au dixième. Le
  laisser, ou le fermer ?
