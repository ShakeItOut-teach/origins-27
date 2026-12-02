# ADR 0048 — Les décisions du propriétaire : créer son alliance, des alliances en nombre

Date : 2026-12-03 · État : acceptée (réponses du propriétaire du 03/12/2026)

## Contexte

L'ADR 0047 laissait cinq points ouverts (« Ce qui reste à préciser pour R-140 »). Notre message
du 03/12/2026 les lui a posés, avec des mots un peu différents de ceux de l'ADR ; les questions
citées ici sont celles de ce message. Il a répondu aux cinq, en citant chaque question.

Cet ADR garde ses réponses mot pour mot, avec ce qu'elles décident et ce qu'elles laissent
ouvert. Ce qui n'est pas entre guillemets n'est pas de lui. Une **lecture** est une façon de
comprendre ses mots : elle reste à lui faire confirmer.

## 1. Les joueurs isolés

Question : « Par « joueurs isolés », vouliez-vous dire des joueurs sans alliance, c'est-à-dire
qui ont quitté la leur ou qui reviennent sans alliance ? » Réponse : « Oui »

- Décision : les « joueurs isolés » qui peuvent créer une alliance (ADR 0047, section 3) sont
  les joueurs sans alliance : ceux qui ont quitté la leur, ou qui reviennent sans alliance.

## 2. Créer une alliance : seul, et pour pas cher

Question : « Créer une alliance : à partir de quel jour, à quel prix, et combien de joueurs
faut-il au moins ? » Réponse : « On peut être seul et cela coute pas grand chose, une demi
journée d'économies de production quoi. »

- Décision : un joueur peut créer une alliance seul ; il n'en faut pas d'autres.
- Décision : créer une alliance coûte peu : « une demi journée d'économies de production ».
- Lecture, à confirmer : le prix est ce que sa cellule produit en 12 heures, en sucre et en
  briques, au moment où il crée l'alliance.
- Fait : la production passive de la cellule ne porte que sur le sucre et les briques
  (`productionRate`, `packages/core/src/stats.ts`) ; les protéines viennent d'autres sources
  (chasses, pillages des rivaux, duels, coffres, quêtes, carcasses, cadeau d'alliance).
  Aujourd'hui, aucun ordre ne crée d'alliance : on ne peut que rejoindre une bannière
  (`joinAlliance`, `packages/data/src/unlocks.ts`).
- Sa réponse ne dit pas à partir de quel jour.
- Lecture, à confirmer : un joueur peut créer une alliance dès qu'il est sans alliance. Comme
  le jeu lui donne d'office sa première alliance au palier 9 (ADR 0042, section 1 ; ADR 0047,
  sections 1 et 5), cela arrive au plus tôt après qu'il a quitté celle-ci, ou qu'il en a été
  retiré par son chef (ADR 0040, section 5).

## 3. Des alliances en nombre

Question : « Une alliance créée par des joueurs vient-elle en plus des 10 alliances du monde
(une onzième), ou prend-elle la place d'une alliance de bots ? » Réponse : « Non il peut y en
avoir beaucoup des alliances »

- Décision : un monde peut avoir beaucoup d'alliances ; il n'est pas limité à 10.
- Lecture, à confirmer : son « Non » répond à la seconde possibilité : une alliance créée par
  des joueurs ne prend pas la place d'une alliance de bots ; elle s'ajoute aux 10 alliances
  de 50 organismes, joueurs et bots mêlés (ADR 0046, section 1).
- Lecture, à confirmer : il n'y a pas de nombre maximum d'alliances créées par des joueurs dans
  un monde.

## 4. Quand les alliances de joueurs sont pleines

Question : « Quand toutes les alliances de joueurs ont 50 joueurs, le joueur suivant prêt pour
sa première alliance va-t-il dans une alliance de bots, qui devient alors une alliance de
joueurs ? » Réponse : « oui »

- Décision : quand toutes les alliances de joueurs ont 50 joueurs, le joueur suivant prêt pour
  sa première alliance est placé dans une alliance de bots, qui devient alors une alliance de
  joueurs.

## 5. Le joueur qui ne vient plus

Question : « Un joueur qui ne vient plus garde sa place dans le monde, et aucun bot ne la
reprend. C'est bien ça ? » Réponse : « oui »

- Décision : un joueur qui ne vient plus garde sa place dans le monde ; aucun bot ne la
  reprend. La seconde lecture de l'ADR 0041 (section 3) est confirmée.
- Lien : l'ADR 0040 a déjà décidé qu'un joueur inactif reste dans son alliance, et que le chef
  décide, avec un panneau de gestion.

## Ce qui reste à préciser pour R-140

Cette liste remplace celle de l'ADR 0047.

1. « une demi journée d'économies de production » : c'est bien ce que votre cellule produit en
   12 heures, en sucre et en briques, au moment où vous créez l'alliance ?
2. On peut créer une alliance dès qu'on est sans alliance, donc au plus tôt après avoir quitté
   la première, que le jeu donne d'office, ou en avoir été retiré. C'est bien ça ?
3. « Non il peut y en avoir beaucoup » : une alliance créée s'ajoute aux 10 alliances du monde,
   sans prendre la place d'une alliance de bots, et il n'y a pas de nombre maximum. C'est bien
   ça ?

## Conséquences

- Un joueur sans alliance peut créer la sienne, seul, pour un petit prix. Elle ne reçoit pas de
  bots (ADR 0047, section 4). Un monde peut avoir beaucoup d'alliances.
- Quand les alliances de joueurs sont pleines, une alliance de bots devient une alliance de
  joueurs pour accueillir le joueur suivant.
- Un joueur qui ne vient plus garde sa place ; aucun bot ne la reprend.
- Les trois points de « Ce qui reste à préciser pour R-140 » ne demandent que la confirmation
  de lectures. La spécification de l'arbre
  reste une proposition jusqu'à ses réponses, et tant que la proposition des rangs d'alliance
  (ADR 0037, section 2) n'est pas faite.
