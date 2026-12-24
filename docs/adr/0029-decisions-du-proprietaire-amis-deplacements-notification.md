# ADR 0029 — Les décisions du propriétaire : arriver avec un ami, se déplacer, la notification

Date : 2026-12-01 · État : acceptée (réponses du propriétaire du 01/12/2026)

Mise à jour du 24/12/2026 : les amis sont conçus par l'ADR 0186 : un lien, 30 amis au plus, le même
océan, avec dix places de plus, 501 à 510, quand il est plein.

Mise à jour du 01/12/2026 : le propriétaire a précisé ensuite le déplacement léger et ajouté la
téléportation près du chef (ADR 0030). Sa réponse « Non » écarte la lecture selon laquelle le
déplacement léger remplace celui d'une fois par saison. La liste « Ce qui reste à préciser
pour R-139 » de l'ADR 0030 remplace celle-ci.

## Contexte

L'ADR 0028 laissait trois points ouverts pour R-139 (fin de saison) :

- l'apparence argent et bronze du 2e et du 3e ;
- arriver avec un ami ;
- la notification « tout court ».

On les lui a reposés en français simple. Il a répondu au troisième en citant la question. Il a
répondu au deuxième dans le même message, sans citer la question. Il n'a pas répondu au premier.

Voici les deux questions telles qu'on les lui a posées :

- « Arriver avec un ami : j'ai compris qu'on arrive dans son monde, près de lui, puis qu'on
  entre dans son alliance quand les alliances s'ouvrent, au jour 9. Est-ce bien ça ? Et
  garde-t-on aussi la possibilité de se rapprocher d'un allié une fois par saison ? »
- « La notification : c'est bien celle qui s'affiche sur le téléphone, même quand le jeu est
  fermé ? »

Cet ADR garde ses réponses mot pour mot, avec ce qu'elles décident et ce qu'elles laissent
ouvert. Ce qui n'est pas entre guillemets n'est pas de lui. Une **lecture** est une façon de
comprendre ses mots : elle reste à lui faire confirmer.

## La notification

Réponse : « oui et une dans la messagerie du jeu »

- Décision : le lien de la saison suivante part par une notification qui s'affiche sur le
  téléphone, même quand le jeu est fermé, et par un message dans la messagerie du jeu (en plus
  de l'e-mail, ADR 0027).
- Rappel (ADR 0027) : le jeu n'a aujourd'hui ni messagerie de joueur ni notification. Les deux
  sont à construire.

## Arriver avec un ami

Réponse : « On est pas spécialement très proche, ça peut être trop fort, assez éloignés quand
même mais une fois les alliances ouvrent, on peut rejoindre oui. »

- Décision : deux amis ne sont pas placés près l'un de l'autre, parce que « ça peut être trop fort ».
  Ils restent assez éloignés. Quand les alliances s'ouvrent (jour 9), l'un peut rejoindre
  l'alliance de l'autre.
- Lecture, à confirmer : les deux amis sont dans le même monde (ADR 0027, question 15 : « on
  tombe dans la même alliance », ce qui demande le même monde).

## Se déplacer

Réponse : « J'aimerai la possibilité de léger déplacements, lents mais possibles et
couteux. »

- Décision : un joueur peut déplacer un peu sa cellule. Le déplacement est lent et coûteux.
- Lecture, à confirmer :
  - cette possibilité remplace le déplacement « une fois par saison » près d'un allié, proposé
    par la spécification (partie 9) ;
  - elle n'est pas limitée à une fois par saison : sa lenteur et son coût la bornent.
- Ouvert :
  - la distance d'un « léger » déplacement ;
  - si on peut se déplacer avant d'avoir rejoint une alliance ;
  - si on peut se déplacer pendant une attaque. La spécification proposait non, pour qu'un
    déplacement ne serve pas à fuir.
- Fait : le seul déplacement qui existe est `migrate` (« Remonter », `action.migrate`). Il
  fait monter d'une zone, il est payant et il est définitif (`packages/core/src/apply.ts`).

## Ce qui reste à préciser pour R-139

Cette liste remplace celle de l'ADR 0028.

1. Le 2e et le 3e ont-ils aussi une apparence argent et bronze (ADR 0027, réponse 5) ?
2. Deux amis sont-ils bien dans le même monde ?
3. Le déplacement léger :
   - remplace-t-il celui d'une fois par saison ?
   - quelle distance ?
   - avant l'alliance ?
   - pendant une attaque ?

Les changements de chemins d'une saison à l'autre, tirés une fois à l'ouverture, restent à
confirmer avec le chantier de l'APEX, hors R-139. Les accélérateurs de 10 et 20 minutes dans
les récompenses des quêtes (ADR 0026, réponse 9) restent aussi à lui faire confirmer, hors
R-139.

## Conséquences

- Le déplacement léger est une mécanique nouvelle du moteur : un ordre nouveau, et une position
  gardée dans la partie. Il sera conçu avant d'être construit, et ses chiffres viendront de
  `data`. Proposition, à confirmer avec le point 3 de la liste : il ne sert ni à fuir une attaque ni à
  entasser une alliance (spécification, partie 9).
- La partie 9 de la spécification (un ami placé dans le même monde ; se rapprocher de son
  alliance une fois par saison) est remplacée par cet ADR là où ils diffèrent.
