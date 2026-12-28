# ADR 0032 — Les décisions du propriétaire : les deux téléportations, les amis et les coordonnées

Date : 2026-12-01 · État : acceptée (réponses du propriétaire du 01/12/2026)

Mise à jour du 01/12/2026 : le propriétaire a précisé ensuite la zone « skins » (ADR 0033) :
une boutique qui vend des apparences, modèle économique du jeu. La liste « Ce qui reste à
préciser pour R-139 » de l'ADR 0033 remplace celle-ci.

Mise à jour du 28/12/2026 : changée par l'ADR 0243 : on peut redescendre vers un chef qui vit plus profond.
L'ADR 0035 (c'est au chef de remonter) ne change pas.

## Contexte

L'ADR 0031 laissait six points ouverts dans sa liste « Ce qui reste à préciser pour R-139 ».
On les a posés au propriétaire. Il a répondu à chacun en le citant. Voici les questions telles
qu'on les lui a posées :

1. « La cellule argent ou bronze : dure-t-elle comme la cellule or, c'est-à-dire toute la
   saison suivante, et faut-il se reclasser pour la garder ? »
2. « Deux amis placés au hasard : peuvent-ils tomber l'un près de l'autre, ou faut-il qu'ils
   restent « assez éloignés », comme vous l'aviez dit ? »
3. « Changer d'alliance : si on quitte son alliance et qu'on en rejoint une autre, reçoit-on
   une nouvelle téléportation ? »
4. « La téléportation offerte en montant d'étage : » avec trois sous-questions : « la
   garde-t-on ? » ; « un « étage », est-ce bien une zone, et monter d'étage, est-ce
   « Remonter » ? » ; « si on n'a pas encore d'alliance, la garde-t-on pour plus tard ? »
5. « Un chef dans une autre zone : si le chef vit dans une autre zone, se téléporter près de lui
   fait-il changer de zone ? Aujourd'hui, changer de zone coûte des ressources, et chaque zone
   n'ouvre qu'à partir d'un jour précis de la saison (jours 1, 6, 12 et 18). »
6. « Les coordonnées sur la carte : les fait-on avec la fin de saison, ou plus tard ? »

Cet ADR garde ses réponses mot pour mot, avec ce qu'elles décident et ce qu'elles laissent
ouvert. Ce qui n'est pas entre guillemets n'est pas de lui. Une **lecture** est une façon de
comprendre ses mots : elle reste à lui faire confirmer.

## 1. La cellule argent et bronze

Réponse : « oui »

- Décision : la cellule argent et la cellule bronze durent comme la cellule or : toute la
  saison suivante, et il faut se reclasser pour la garder.
- La lecture de l'ADR 0031 sur leur durée est donc confirmée.

Sur la même question, il en pose une à son tour : « Il est possible d'avoir une zone "skins"
qui sera par la suite notre lieu de commerce ? »

- C'est une question, pas encore une décision.
- Fait : aujourd'hui, la seule boutique du jeu est la boutique d'alliance. On y paie avec des
  crédits, gagnés en donnant et en aidant les autres membres (`alliance.shopText` dans
  `packages/data/src/i18n/fr/alliance.ts`). Il n'existe aucun échange entre joueurs.
- Ouvert : ce qu'il entend par « commerce » (échanges entre joueurs, achats avec les
  ressources du jeu, autre chose), et si cette zone vient avec la fin de saison ou plus tard.
- Ouvert : dans le jeu, une « zone » est un étage de l'océan (section 4). Une zone « skins »
  serait-elle un lieu de la carte, comme les zones de l'océan, ou un écran du jeu ? Et que
  seraient les « skins » ?

## 2. Deux amis

Réponse : « Laissons les un peu éloignés »

- Décision : deux amis, placés au hasard dans le même monde, ne tombent pas l'un près de
  l'autre. Ils restent un peu éloignés.
- La distance est un chiffre d'équilibrage, à fixer dans `data`.

## 3. Changer d'alliance

Réponse : « Oui mais 24h de sans alliance obligatoire. »

- Décision : rejoindre une nouvelle alliance donne une nouvelle téléportation près du chef.
- Décision : il faut passer 24 h sans alliance.
- Lecture, à confirmer : ces 24 h sans alliance viennent après qu'on a quitté la sienne, avant
  d'en rejoindre une autre. On ne peut donc plus passer d'une alliance à l'autre d'un coup.
- Fait : aujourd'hui, on ne quitte jamais une alliance. Le jeu en donne une d'office au palier
  où elle s'ouvre (`ensureAlliance` dans `packages/core/src/alliance.ts`). On en change en
  rejoignant directement une autre bannière (`join`, même fichier). Un test dit « on change
  gratuitement pendant un jour ; ensuite on repart de zéro » (`alliance.test.ts`). Quitter son
  alliance est donc une possibilité à créer.

## 4. La téléportation offerte en montant d'étage

Réponse à « la garde-t-on ? » : « Valide 3j »

- Décision : on la garde. Elle reste valable 3 jours. « Valide 3j » se lit « valable 3 jours » :
  sa réponse suivante le dit aussi de l'autre téléportation (« Le tp d'alliance valide 3 j
  aussi »).

Réponse à « un « étage », est-ce bien une zone, et monter d'étage, est-ce « Remonter » ? » :
« Oui »

- Décision : un étage est une zone, et monter d'étage, c'est « Remonter ».
- La lecture de l'ADR 0031 est donc confirmée.

Réponse à « si on n'a pas encore d'alliance, la garde-t-on pour plus tard ? » : « Aucune
liaison de ce tp à l'alliance, ce sont deux différents. Le tp d'alliance valide 3 j aussi. Avec
rappels d'utilisation et ou le trouver avec un lien direct »

- Décision : il y a deux téléportations différentes. Celle de l'étage n'a aucun lien avec
  l'alliance. Celle de l'alliance mène près du chef.
- Décision : la téléportation d'alliance reste aussi valable 3 jours.
- Décision : le joueur reçoit des rappels pour s'en servir, avec un lien direct.
- Lecture, à confirmer : « et ou le trouver » se lit « et où le trouver » : les rappels disent
  aussi où trouver la téléportation.
- Lecture, à confirmer : ces rappels concernent les deux téléportations.
- Ouvert : où mène la téléportation de l'étage, puisqu'elle ne mène pas près du chef.
- Ouvert : par où arrivent les rappels (la messagerie du jeu, la notification sur le
  téléphone, les deux) et quand.

## 5. Un chef dans une autre zone

Réponse : « Non il faut un message l'expliquant et dès qu'il est remonté dans la zone il peut »

- Décision : la téléportation près du chef ne fait pas changer de zone.
- Décision : si le chef est dans une autre zone, un message l'explique au joueur.
- Lecture, à confirmer : « il » est le joueur. Dès qu'il a remonté jusqu'à la zone du chef, il
  peut se téléporter près de lui.
- Ouvert : la téléportation reste valable 3 jours. Si le joueur ne peut pas encore remonter
  jusqu'à la zone du chef (zone pas ouverte, ressources manquantes), les 3 jours
  continuent-ils de courir ?
- Ouvert : si le chef vit dans une zone plus profonde, le joueur ne peut pas le rejoindre,
  puisqu'on ne redescend pas (ADR 0031). Que fait-on ? Depuis l'ADR 0243, il peut redescendre.

## 6. Les coordonnées sur la carte

Réponse : « Dès le jour ou elle ouvre il doit y avoir les coordonnées sur la carte »

- Décision : les coordonnées sur la carte sont là dès l'ouverture.
- Lecture, à confirmer : « elle » est la saison. Les coordonnées sont donc à construire avant
  que le propriétaire ouvre la première vraie saison, avec la fin de saison.
- Rappel (ADR 0031) : le moteur connaît déjà la place de chaque cellule (`cellIn` dans
  `packages/core/src/ocean.ts`), mais n'en montre aucune au joueur.

## Ce qui reste à préciser pour R-139

Cette liste remplace celle de l'ADR 0031.

1. La zone « skins » : que veut dire « commerce » (échanges entre joueurs, achats avec les
   ressources du jeu, autre chose) ? Vient-elle avec la fin de saison ou plus tard ? Une
   « zone » : un lieu de la carte, comme les zones de l'océan, ou un écran du jeu ? Que
   seraient les « skins » ?
2. Les 24 h sans alliance : viennent-elles après avoir quitté son alliance, avant d'en
   rejoindre une autre ? Remplacent-elles le changement d'alliance d'un coup qui existe
   aujourd'hui ?
3. La téléportation de l'étage : où mène-t-elle ?
4. Les rappels : valent-ils pour les deux téléportations ? Disent-ils où trouver la
   téléportation (« et ou le trouver ») ? Par où arrivent-ils, et quand ?
5. Le chef dans une autre zone :
   - « il » est-il bien le joueur, qui peut se téléporter dès qu'il a remonté jusqu'à la zone
     du chef ?
   - si le joueur ne peut pas encore y remonter, les 3 jours continuent-ils de courir ?
   - que fait-on si le chef vit dans une zone plus profonde ?
6. Les coordonnées : « Dès le jour ou elle ouvre », est-ce bien dès l'ouverture de la saison ?

Les changements de chemins d'une saison à l'autre, tirés une fois à l'ouverture, restent à
confirmer avec le chantier de l'APEX, hors R-139. Les accélérateurs de 10 et 20 minutes dans
les récompenses des quêtes (ADR 0026, réponse 9) restent aussi à lui faire confirmer, hors
R-139.

## Conséquences

- Deux téléportations nouvelles, chacune valable 3 jours : celle de l'alliance, près du chef,
  et celle de l'étage. Elles demandent des ordres nouveaux du moteur, une date de fin gardée
  dans la partie et des rappels.
- Quitter son alliance devient une possibilité, suivie de 24 h sans alliance (lecture à
  confirmer, point 2 de la liste). Le jeu redonne aujourd'hui une alliance chaque fois que le temps avance, à qui n'en a pas (`ensureAlliance`, appelée dans `packages/core/src/advance.ts`) : ce
  recrutement d'office devra attendre la fin des 24 h.
- Les coordonnées sur la carte sont une nouveauté de l'interface, à livrer avant la première
  vraie saison.
- Deux amis sont placés au hasard dans le même monde, un peu éloignés : une règle du serveur,
  dont la distance vient de `data`.
