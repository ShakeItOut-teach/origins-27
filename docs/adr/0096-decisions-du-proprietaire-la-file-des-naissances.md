# ADR 0096 — Les décisions du propriétaire : la file des naissances et un Centrosome clair

Date : 2026-12-13 · État : acceptée (demandes du propriétaire après une partie, 13/12/2026) ; la
taille de la file (cinq lots) est une proposition de notre part · changée en partie par l'ADR 0131
(point 4 : plus de fiche dépliée ni de phrase sur la vitesse ; point 6 : ce qu'une cellule mange
seule ne se lit plus ; point 7 : la tête montre aussi l'attaque et la défense de toutes, les
niveaux fermés suivent sous cadenas), par l'ADR 0163 (la file, une ligne par lot, se lit sous les
cases de l'armée ; la phrase « file pleine » ne se lit plus que dans la barre) et par l'ADR 0165
(point 4 : le Flagelle et la lignée Mobilité ne changent plus la durée des trajets) et par l'ADR 0196 (la file, d'une ligne, se déplie à la place de
la troupe ; « +1 » est un bouton à lui)

## Contexte

Le Centrosome (la Pouponnière en mots simples, organite `nursery`) fait naître les cellules
filles. Depuis l'ADR 0087, sa fiche s'ouvre sur tout l'écran : une ligne par cellule fille, et
une barre collée en bas pour « Naître » et « Max ». Une seule naissance à la fois : tant qu'un
lot naissait, le moteur refusait tout autre ordre (`busy`) et l'écran éteignait tous les boutons.

Le propriétaire a joué et écrit, mot pour mot :

> « Dans le centrosome, on peut ajouter +1 mais ça empêche ensuite de cliquer à nouveau dessus.
> On doit pouvoir le faire même si ça lance la production de la troupe. Et donc remplir une
> file de ce que l'on veut juste avec des +1 successifs. »

> « J'aimerais voir les statistiques des troupes produites. Défense et attaque, vitesse dans le
> centrosome : en cliquant sur la troupe on doit avoir cette information. »

> « Je ne comprends pas la petite icône de poisson ou de cellule à côté de la troupe fille,
> qu'est-ce qui est dit par cela ? »

> « Indiquez la conso par heure des troupes actuellement et dans la troupe ce qu'elle consomme
> à elle seule. »

> « Le centrosome est vraiment pas bien fait, faisons vraiment un effort d'utilisation et de
> clarté sur celui-ci. »

> « Il faut des PV à nos troupes »

Cet ADR garde ses mots tels qu'il les a écrits. Ce qui n'est pas entre guillemets n'est pas de
lui : les choix et leur description ont été écrits pour lui.

## Décision

1. **Une file de naissances** (`packages/core/src/birth-queue.ts`). L'ordre `trainTroop` n'est
   plus refusé parce qu'un lot naît déjà : ce qu'on commande attend son tour, dans l'ordre.
   - Le prix est payé à l'entrée dans la file, comme avant à l'ordre.
   - Un ordre pour **la même cellule fille que le dernier lot** (celui qui naît, s'il n'y a
     rien derrière) grossit ce lot : cinq « +1 » de suite font un lot de cinq.
   - Un ordre pour une autre cellule fille ajoute un lot. **Au plus cinq lots attendent**
     derrière celui qui naît (`BALANCE.training.queueSize`, nouveau chiffre, noté au journal
     d'équilibrage). Au-delà, l'ordre est refusé (`busy`) ; le dernier lot peut toujours grossir.
     Un lot ne dépasse jamais `TRAIN_COUNT_MAX`, la borne d'un ordre.
   - Quand un lot finit, le suivant commence à l'instant même : sa première cellule naît une
     durée de naissance plus tard, comme d'une cellule à la suivante dans un lot.
   - Le rattrapage d'une absence reste à coût borné (B-22) : un lot à la fois, chacun en
     quelques tours de boucle (`budget.test.ts`, file pleine comprise).
   - Les robots ne se servent pas de la file : leurs mesures ne changent pas.
2. **« Annuler » reprend les dernières cellules ajoutées** (QV-12, ADR 0082). La minute pour
   annuler suit le dernier ordre : elle reste ouverte tant qu'aucune des cellules qu'il a
   ajoutées n'est née (le dernier lot en garde encore autant), et rend ce qu'elles ont coûté.
   Pour un premier lot, c'est exactement la règle d'avant : jusqu'à sa première naissance.
3. **La sauvegarde passe à la version 22** (B-20). Le champ `trainingQueue` (sorte, nombre, ce
   qui a été payé) n'est écrit que s'il n'est pas vide : une partie sans file s'écrit comme
   avant. Une partie d'avant la version 22 se relit sans file. Une file abîmée, ou sans lot qui
   naît devant elle, est refusée. Un exemple figé de la version 22 est gardé (`SAVE_V22`). Le
   serveur relit et valide l'état par le moteur : rien d'autre ne change côté serveur, ni la
   base, ni le schéma de l'ordre.
4. **La fiche d'une cellule fille.** Toucher sa ligne ouvre, dessous, son attaque, sa défense,
   ce qu'elle porte, le sucre qu'elle mange à elle seule par heure, et le temps qu'elle met à
   naître. Ce qu'elle porte est la charge réelle du pillage, bonus de charge compris, dans
   l'unité des ressources (`troopCarry`, la même règle que `partyCarry` pour un pillage ou un
   duel). **Il n'y a pas de vitesse propre à chaque cellule fille dans le moteur** : la durée
   d'un trajet dépend de la distance et de tout ce qui change la durée des trajets du joueur
   (`travelMs`, statistique `travelTime`) : le Noyau, les Cils, le Flagelle (mutation), la Nage
   rapide (évolution `pursuit`), la lignée Mobilité, la technique d'alliance « Courants rapides »,
   la Boussole (les Magnétosomes, une branche des 27 chemins) et la faiblesse de la lignée
   Résilience ; pas de la sorte de cellule. La fiche le dit en une phrase au lieu d'inventer un
   chiffre : « Vitesse : la même pour toutes. Un trajet dépend de la distance et de tout ce qui
   accélère ou ralentit votre organisme. » Elle ne nomme pas ces sources : la plupart ne sont pas
   encore débloquées quand le Centrosome s'ouvre (règle n° 1).
5. **Le « ×2 » se dit en mots** : « ×2 contre les amibes » (vrais termes) ou « ×2 contre les
   proies molles » (mots simples), en français et en anglais, à côté du dessin de la proie. Le
   chiffre n'est pas écrit dans le texte : il y entre par un trou `{n}`, rempli depuis
   `BALANCE.hunt.strongMultiplier` (règle B-24).
6. **L'entretien se lit par heure** : en tête de la fiche, ce que mangent toutes les cellules
   filles vivantes (« −1 001 / h ») ; dans la fiche d'une cellule, ce qu'elle mange seule.
7. **Un Centrosome qu'on lit d'un coup**, de haut en bas : deux compteurs (les cellules filles
   qu'on a, ce qu'elles mangent par heure) ; « Naissances », la file, chaque lot avec le temps
   qui reste et l'heure où sa dernière cellule naîtra, le lot en cours marqué « en cours » ;
   « Faire naître », les cellules qu'on peut faire naître ; enfin **« Fermées · n »**, repliées :
   les cellules qui attendent encore leurs gènes ne noient plus la liste, un toucher les déplie.
   La barre du bas garde « Naître » et « Max », allumés même pendant une naissance ; une file
   pleine le dit à côté.
8. **Les points de vie des troupes ne sont pas faits ici.** C'est une refonte des combats : ils
   demandent leur propre spécification, à proposer au propriétaire.

## Ce qui se voit

- Pendant une naissance, « +1 », « Naître » et « Max » restent allumés. Chaque commande s'entend
  (le son « recrue » à chaque lot ajouté).
- Les textes neufs sont dans `packages/data/src/i18n/fr/centrosome.ts` et `en/centrosome.ts` ;
  les vrais termes des trois proies dans `science.ts`. Les anciennes phrases « Naissance · … »
  (`left.born`) et le « ×2 » seul (`troops.doubleHit`) disparaissent.
- Rien n'est montré pour une mécanique non débloquée : la file n'existe qu'avec le Centrosome.

## La mesure (C-17)

- déjà là : l'ordre `trainTroop` compté par type dans `usage_ordres` ;
- trois gestes nouveaux, comptés par jour et par palier : `birthQueued` (une naissance mise en
  file derrière une autre), `troopSheet` (la fiche d'une cellule fille ouverte d'un toucher),
  `lockedTroops` (les cellules fermées dépliées). Ils disent si la file sert, si la fiche est
  lue, et si les cellules fermées intéressent encore une fois repliées.

## Conséquences

- On remplit la file en quelques touchers, puis on peut partir : le Centrosome travaille seul
  plus longtemps, comme la file des chantiers.
- Payer à l'entrée dans la file immobilise des ressources plus tôt ; « Annuler » ne rend que le
  dernier ordre, dans sa minute. Retirer un lot plus ancien n'existe pas : le prix est gardé
  dans la sauvegarde (`paid`) pour le permettre plus tard sans changer de version.
- Le refus `busy` de `trainTroop` change de sens : il ne veut plus dire « une naissance est en
  cours » mais « la file est pleine ».
