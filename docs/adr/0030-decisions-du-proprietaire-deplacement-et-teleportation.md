# ADR 0030 — Les décisions du propriétaire : le déplacement léger et la téléportation près du chef

Date : 2026-12-01 · État : acceptée (réponses du propriétaire du 01/12/2026)

Mise à jour du 01/12/2026 : le propriétaire a répondu ensuite aux quatre points de la liste
(ADR 0031). La téléportation près du chef est gratuite, immédiate et impossible si on est
attaqué. La liste « Ce qui reste à préciser pour R-139 » de l'ADR 0031 remplace celle-ci.

Mise à jour du 28/12/2026 : changée par l'ADR 0243 : « Remonter » n'est plus définitif, on peut redescendre
d'une zone à la fois.

## Contexte

L'ADR 0029 laissait ouvert, au point 3 de sa liste, le détail du déplacement léger. On a posé
au propriétaire quatre questions. Il a répondu à chacune en la citant. Voici les questions
telles qu'on les lui a posées :

- « Remplace-t-il le déplacement « une fois par saison » près d'un allié ? »
- « Jusqu'où peut-on aller ? »
- « Peut-on se déplacer avant d'avoir une alliance ? »
- « Je propose qu'on ne puisse pas se déplacer pendant une attaque, pour ne pas s'en servir pour
  fuir. Êtes-vous d'accord ? »

Il n'a pas répondu aux deux autres points de la liste : le 2e et le 3e en argent et bronze, et
deux amis dans le même monde.

Cet ADR garde ses réponses mot pour mot, avec ce qu'elles décident et ce qu'elles laissent
ouvert. Ce qui n'est pas entre guillemets n'est pas de lui. Une **lecture** est une façon de
comprendre ses mots : elle reste à lui faire confirmer.

## Avant d'avoir une alliance

Réponse : « oui mais c'est lent et ça permet d'accéder à des zones plus riches, ça coute des
rss. »

- Décision : on peut se déplacer avant d'avoir une alliance. Le déplacement est lent et coûte
  des ressources.
- « ça permet d'accéder à des zones plus riches ». Deux lectures lui ont été présentées :
  - **lecture a** : se déplacer dans sa zone mène à des endroits plus riches de cette zone. On
    change de zone, vers une zone plus riche, avec « Remonter », comme aujourd'hui ;
  - **lecture b** : le déplacement léger permet aussi de changer de zone.
- Il a choisi la lecture a. Question citée : « a. On se déplace seulement dans sa zone, vers des
  endroits plus riches, et on change de zone avec « Remonter », comme aujourd'hui. » Réponse :
  « oui ».
- Décision : le déplacement léger reste dans sa zone et mène vers des endroits plus riches de
  cette zone. On change de zone avec « Remonter », comme aujourd'hui.
- Fait : aujourd'hui, aucun endroit d'une zone n'est plus riche qu'un autre. La charge d'un
  gisement dépend seulement de son type et de sa zone (`depositLoad` dans
  `packages/core/src/ocean.ts`). Ces endroits plus riches sont à concevoir avec le déplacement
  léger.
- Fait : les zones les plus hautes sont les plus riches. `richPercent` vaut 100, 140, 190 puis
  250 de la zone la plus profonde à la plus haute, et ces zones ouvrent aux jours 1, 6, 12 et 18
  (`ocean.zones` dans `packages/data/src/balance.ts`). On monte d'une zone avec `migrate`
  (« Remonter »). C'est payant et définitif (`packages/core/src/apply.ts`).

## Pendant une attaque

Réponse : « Oui impossible si attaqué »

- Décision : on ne peut pas se déplacer quand on est attaqué.

## Jusqu'où

Réponse : « pas de limite si ce n'est la zone dans laquelle on se trouve »

- Décision : le déplacement léger n'a pas de limite de distance, sauf qu'il reste dans la zone
  où l'on se trouve.
- La lecture a, qu'il a choisie, s'accorde avec cette réponse.

## La téléportation près du chef

Réponse : « Non, et c'est une fois qu'on rejoint une alliance que l'on peut se téléporter près
du chef »

- Décision : le déplacement léger ne remplace pas l'autre. Les deux existent.
- Décision : quand on a rejoint une alliance, on peut se téléporter près du chef.
- Lecture, à confirmer : « une fois qu'on rejoint » veut dire « dès qu'on a rejoint », et non
  « une seule fois ». Le nombre de téléportations n'est pas dit.
- Ouvert :
  - combien de fois on peut se téléporter ;
  - ce que coûte la téléportation ;
  - si elle est immédiate ou prend un temps de trajet. La spécification, partie 9, proposait
    un trajet payant ;
  - si elle est impossible quand on est attaqué, comme le déplacement léger.
- Rappel : l'ADR 0025, décision 5, constatait qu'aucune téléportation n'existe, ni dans ce jeu
  ni dans l'ancien. C'est donc une mécanique nouvelle.

## Ce qui reste à préciser pour R-139

Cette liste remplace celle de l'ADR 0029.

1. Le 2e et le 3e ont-ils aussi une apparence argent et bronze (ADR 0027, réponse 5) ?
2. Deux amis sont-ils bien dans le même monde ?
3. Le déplacement léger : combien de fois ? Lecture de l'ADR 0029, à confirmer : il n'est pas
   limité à une fois par saison ; sa lenteur et son coût le bornent.
4. La téléportation près du chef :
   - combien de fois ?
   - à quel prix ?
   - immédiate ou avec un trajet ?
   - impossible si attaqué ?

Les changements de chemins d'une saison à l'autre, tirés une fois à l'ouverture, restent à
confirmer avec le chantier de l'APEX, hors R-139. Les accélérateurs de 10 et 20 minutes dans
les récompenses des quêtes (ADR 0026, réponse 9) restent aussi à lui faire confirmer, hors
R-139.

## Conséquences

- Deux mécaniques nouvelles du moteur : le déplacement léger dans sa zone, et la téléportation
  près du chef. Chacune demande un ordre nouveau et une position gardée dans la partie. Elles
  seront conçues avant d'être construites, et leurs chiffres viendront de `data`.
- Le déplacement léger est impossible quand on est attaqué. Pour la téléportation, c'est à
  confirmer (point 4).
- La lecture de l'ADR 0029 (le déplacement léger remplace celui d'une fois par saison) est
  écartée par sa réponse « Non ».
