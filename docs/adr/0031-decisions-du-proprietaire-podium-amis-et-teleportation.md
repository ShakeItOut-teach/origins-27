# ADR 0031 — Les décisions du propriétaire : le podium, les amis et la téléportation près du chef

Date : 2026-12-01 · État : acceptée (réponses du propriétaire du 01/12/2026)

Mise à jour du 01/12/2026 : le propriétaire a répondu ensuite aux six points de la liste
(ADR 0032). Il y a deux téléportations, celle de l'alliance et celle de l'étage, chacune
valable 3 jours. La liste « Ce qui reste à préciser pour R-139 » de l'ADR 0032 remplace
celle-ci.

Mise à jour du 28/12/2026 : changée par l'ADR 0243 : on peut redescendre d'une zone. Sa règle « une fois par
étage, redescendre et remonter ne ferait rien de plus » s'applique.

## Contexte

L'ADR 0030 laissait quatre points ouverts dans sa liste « Ce qui reste à préciser pour R-139 ».
On les a posés au propriétaire. Il a répondu à chacun en le citant. Voici les questions telles
qu'on les lui a posées :

- « Le 2e et le 3e : en plus de leur médaille, ont-ils une cellule argent et bronze ? »
- « Deux amis : sont-ils bien dans le même monde, mais loin l'un de l'autre ? »
- « Le petit déplacement : combien de fois peut-on le faire ? Je propose sans limite de nombre,
  puisque sa lenteur et son coût suffisent à le freiner. »
- « La téléportation près du chef : combien de fois ? Par exemple, une fois par alliance
  rejointe ; à quel prix ? est-elle immédiate, ou faut-il un temps de trajet ? est-elle aussi
  impossible quand on est attaqué ? »

Cet ADR garde ses réponses mot pour mot, avec ce qu'elles décident et ce qu'elles laissent
ouvert. Ce qui n'est pas entre guillemets n'est pas de lui. Une **lecture** est une façon de
comprendre ses mots : elle reste à lui faire confirmer.

## Le 2e et le 3e

Réponse : « Oui »

- Décision : en plus de leur médaille, le 2e a une cellule argent et le 3e une cellule bronze.
- La lecture de l'ADR 0027, réponse 5 (le 2e et le 3e ont une apparence argent et bronze), est
  donc confirmée.
- Lecture, à confirmer : elles durent comme celle du 1er, « toute la saison suivante et pour le
  rester il faudra se reclasser top 1 etc. » (ADR 0027, réponse 11).

## Deux amis

Réponse : « Obligatoirement dans le même monde mais placés aléatoirement. On pourrait rajouter
un système de coordonnées pour se repérer dans la map. »

- Décision : deux amis sont obligatoirement dans le même monde.
- La lecture de l'ADR 0029 (deux amis sont dans le même monde) est donc confirmée.
- Décision : chacun y est placé au hasard.
- Ouvert : l'ADR 0029 disait « assez éloignés ». Placés au hasard, deux amis peuvent tomber
  près l'un de l'autre. Faut-il l'empêcher ?
- Piste proposée par le propriétaire (« On pourrait ») : des coordonnées pour se repérer sur la
  carte. Ce n'est pas encore une décision.
- Fait : le moteur connaît déjà la place de chaque cellule sur la carte. Elle vient du monde, du
  numéro du joueur et de sa zone (`cellIn` dans `packages/core/src/ocean.ts`). Aucune
  coordonnée n'est montrée au joueur aujourd'hui.

## Combien de petits déplacements

Réponse : « Bonne proposition »

- Décision : le déplacement léger n'a pas de limite de nombre. Sa lenteur et son coût le
  freinent.
- La lecture de l'ADR 0029 (il n'est pas limité à une fois par saison) est donc confirmée.

## La téléportation près du chef

Réponse : « Dans l'idée une fois quand on rejoint l'alliance. Et pourquoi pas quand on monte
d'étage on pourrait en fournir un. Attention qu'une fois par étage, redescendre et remonter ne
ferait rien de plus »

- Décision : on reçoit une téléportation quand on rejoint l'alliance.
- Cela règle le point laissé ouvert par l'ADR 0030 (le nombre de téléportations) : on en reçoit
  une en rejoignant. Que « une fois qu'on rejoint » ait voulu dire « dès qu'on a rejoint » ou
  « une seule fois », le résultat est le même.
- Ouvert : si l'on quitte son alliance et qu'on en rejoint une autre, reçoit-on une autre
  téléportation ?
- Piste proposée par le propriétaire (« pourquoi pas … on pourrait ») : monter d'étage donne
  aussi une téléportation. Il y met sa règle : une seule par étage ; redescendre puis remonter
  n'en donne pas de nouvelle.
- Lecture, à confirmer : un « étage » est une zone, et « monter d'étage », c'est « Remonter ».
- Fait, jusqu'au 28/12/2026 : on ne pouvait pas redescendre. Depuis l'ADR 0243, on le peut, et la
  règle « une fois par étage » s'applique : le jour où la téléportation de l'étage sera codée, la
  partie devra garder la zone la plus haute déjà récompensée.

Réponse sur le prix : « Aucun, offert. »

- Décision : la téléportation est gratuite.

Réponse sur le trajet : « Oui c'est immédiat »

- Décision : la téléportation est immédiate, sans temps de trajet. La spécification, partie 9,
  proposait un trajet payant : c'est écarté.

Réponse sur l'attaque : « Oui »

- Décision : on ne peut pas se téléporter quand on est attaqué, comme pour le déplacement léger.

Ouvert : le déplacement léger reste dans sa zone (ADR 0030). Si le chef vit dans une autre zone,
la téléportation près de lui fait-elle changer de zone ? « Remonter » est payant et chaque zone
ouvre à un jour donné (1, 6, 12 puis 18, `ocean.zones` dans `packages/data/src/balance.ts`).

## Ce qui reste à préciser pour R-139

Cette liste remplace celle de l'ADR 0030.

1. La cellule argent et bronze dure-t-elle comme la cellule or : toute la saison suivante, et
   il faut se reclasser pour la garder ?
2. Deux amis placés au hasard peuvent-ils tomber l'un près de l'autre, ou faut-il garder
   « assez éloignés » (ADR 0029) ?
3. Après avoir quitté une alliance, en rejoindre une autre donne-t-il une autre téléportation ?
4. La téléportation offerte en montant d'étage : la retient-on ? Un étage est-il une zone, et
   monter d'étage, est-ce « Remonter » ? Si oui, la garde-t-on jusqu'à ce qu'on ait une
   alliance ?
5. Si le chef est dans une autre zone, la téléportation fait-elle changer de zone ?
6. Les coordonnées sur la carte : avec la fin de saison, ou plus tard ?

Les changements de chemins d'une saison à l'autre, tirés une fois à l'ouverture, restent à
confirmer avec le chantier de l'APEX, hors R-139. Les accélérateurs de 10 et 20 minutes dans
les récompenses des quêtes (ADR 0026, réponse 9) restent aussi à lui faire confirmer, hors
R-139.

## Conséquences

- La téléportation près du chef est gratuite, immédiate et impossible si on est attaqué. On en
  reçoit une en rejoignant l'alliance.
- Le déplacement léger n'a pas de limite de nombre.
- Le podium a trois cellules : or, argent et bronze. Comme pour l'or, elles ne cachent ni la
  cellule ni ses niveaux (F-14, charte).
- Le placement de deux amis dans le même monde est une règle du serveur à concevoir avec
  l'inscription par l'identifiant d'un ami (ADR 0027).
