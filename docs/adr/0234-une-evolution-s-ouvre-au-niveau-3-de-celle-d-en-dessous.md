# ADR 0234 — Une évolution s'ouvre au niveau 3 de celle d'en dessous

Date : 2026-12-27 · État : acceptée (demande et réponse du propriétaire du 27/12/2026).
Complète l'ADR 0120 (l'arbre des évolutions) et l'ADR 0145 (les recherches à vingt niveaux).

## Contexte

L'arbre des évolutions relie ses cases par des traits, mais aucune règle ne les suivait : seul le niveau
du Plasmide comptait. Le propriétaire, sur une photo de son téléphone, mot pour mot :

> « Alors je ne comprends pas pourquoi je peux évoluer la dernière case alors qu'elle n'a pas beneficié
> des recherches précédentes. »

Question posée, mot pour mot : « Voulez-vous que chaque case demande le niveau 3 de celle d'en
dessous ? » L'autre voie était de garder le choix libre et d'enlever les traits. Sa réponse, mot pour mot :

> « Oui, niveau 3 de la case d'en dessous »

## Décision

1. **Une case s'ouvre quand celle d'en dessous, dans sa branche, est au niveau 3**
   (`BALANCE.research.openLevel`). La première de chaque branche est libre. Le Plasmide garde sa règle.
2. **Rien d'acquis n'est perdu** : une case déjà au niveau 1 ou plus reste ouverte, et une évolution en
   cours s'achève.
3. **Le refus dit le chemin** (G-38) : la case porte le cadenas, sa fiche dit « Il vous manque :
   Toxines 3 », et ce nom est un lien qui montre la case.
4. **Le moteur refuse par `needsEvolution`**, un code nouveau. La forme de la sauvegarde ne change pas.

5. **Le robot prévoit ses mauvais jours.** Un contrôle, « il ne meurt pas de faim », est devenu rouge :
   le robot nourrissait son armée sur ses bons jours et perdait des cellules dès qu'une zone sans oxygène
   (−30 %) ou la crise (−25 % au plus) baissait sa production. À la proposition d'assouplir le contrôle, le
   propriétaire a répondu, mot pour mot : « Non s'il gère mal la faim c'est tant pis pour lui. Il devrait
   mieux anticiper et c'est tout. Ça sera pareil pour les gros pilleurs qui devront a ticiper et piller
   plus toujours plus ». Le contrôle et la famine du jeu ne changent pas. Le robot ne fait plus naître
   que ce que nourrirait sa production du moment, baissée de la pire des baisses qu'elle ne compte pas
   encore (`leanSugarRate` : zone sans oxygène, sauf avec la Fermentation ; crise annoncée ou en cours),
   plus sa réserve étalée sur la durée d'une zone sans oxygène (`upkeepBudget`). Déjà dans une zone, il
   y ajoute donc la crise. Jamais plus qu'avant : 85 % de sa production du moment, plus son butin moyen.

## Écart à F-05 : le site resté ouvert

Un site resté ouvert depuis la version d'avant ne connaît pas la règle : « Exprimer » y reste offert sur
une case fermée. L'évolution semble partir, le serveur la refuse, et elle disparaît sans dire pourquoi.
Rien n'est pris au joueur, et recharger la page suffit. F-05 demande pourtant qu'« un ordre refusé affiche
sa raison ».

L'éviter demandait de passer la sauvegarde en version 46. Tous les sites ouverts auraient dû recharger, et
le serveur d'avant n'aurait plus relu les parties : plus de retour arrière simple en cas de panne (B-27).

Question posée au propriétaire, mot pour mot : « **Joueurs qui ont le jeu ouvert pendant la mise en
ligne.** S'ils touchent une case maintenant fermée, l'évolution semble partir, puis disparaît sans
explication. Ils ne perdent rien, et ça s'arrête dès qu'ils rechargent la page. L'éviter obligerait tous
les joueurs à recharger, et je ne pourrais plus revenir facilement à la version d'avant en cas de panne.
Je conseille de laisser comme ça : **d'accord ?** » Sa réponse, le 27/12/2026, à cette question et à celle
de l'ADR 0233 : « oui aux deux ». **C'est un écart à F-05, accepté pour cette mise en ligne seulement.**

## Mesure (C-17)

`missingEvolutionLink` : la case nommée par le refus, touchée.

## Ce que cela change à la saison

41 mondes joués par les robots, en médiane. Le détail est au journal d'équilibrage du même jour.

- **La règle seule** : la fin des organites et la sortie des eaux bougent d'un jour au plus. Le rang n'a pas
  été relevé.
- **Le robot prévoyant, la règle déjà en place** : un jour au plus aussi, sauf pour « Ne pille jamais », qui
  finit ses organites au jour 26 au lieu de jamais. « Quatre visites » et « Ne pille jamais » gagnent chacun
  une place au classement ; le rang des deux autres ne bouge pas.

## Ce qu'on vérifie

- `packages/core/src/evolutions.test.ts` : l'ordre des cases, le niveau 2 refusé, le niveau 3 accepté,
  une case commencée qui reste ouverte.
- `packages/bots/src/raider.test.ts` : le robot prévoit la pire des baisses que sa production ne compte
  pas encore, ajoute la crise s'il est déjà dans une zone sans oxygène, ne prévoit pas la zone avec la
  Fermentation, et ne dépasse jamais son budget d'avant.
- `packages/bots/src/human.test.ts` : il ne meurt pas de faim, contrôle inchangé.
- `packages/server/src/hero-research.test.ts` : le serveur refuse et ne prend rien.
- `packages/client/src/ui/EvolutionDetail.test.ts` : la case à monter, en lien, sans prix ni bouton.
