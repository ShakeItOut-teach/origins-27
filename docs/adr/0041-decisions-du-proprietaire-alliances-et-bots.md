# ADR 0041 — Les décisions du propriétaire : alliances, joueurs actifs et bots

Date : 2026-12-02 · État : acceptée (réponses du propriétaire du 02/12/2026)

Remplacé en partie par l'ADR 0046 (02/12/2026), précisé par l'ADR 0047 (03/12/2026) : à la section
1, le jeu n'ouvre plus d'alliance après le jour 9, mais des joueurs peuvent en créer une de plus ;
à la section 2, un joueur qui revient sans alliance après avoir eu la première postule lui-même,
la première reste donnée d'office, quel que soit le jour. La liste « Ce qui reste à préciser pour
R-140 » est remplacée par celle de l'ADR 0046, puis par celle de l'ADR 0047.

## Contexte

L'ADR 0040 laissait trois points ouverts (« Ce qui reste à préciser pour R-140 »). Notre message
du 02/12/2026 les lui a posés, avec des mots un peu différents de ceux de l'ADR ; les questions
citées ici sont celles de ce message. Il a répondu aux trois, en citant chaque question.

Cet ADR garde ses réponses mot pour mot, avec ce qu'elles décident et ce qu'elles laissent
ouvert. Ce qui n'est pas entre guillemets n'est pas de lui. Une **lecture** est une façon de
comprendre ses mots : elle reste à lui faire confirmer.

## 1. Le compte des alliances

Question : « Le nombre d'alliances est-il fixé au jour 9 ? Si de nouveaux joueurs arrivent
ensuite, faut-il ouvrir une alliance de plus ? » Réponse : « on reste à 9 »

- Lecture, à confirmer : le nombre d'alliances est fixé au jour 9, quand elles s'ouvrent ; il
  ne change plus de la saison ; un joueur arrivé après n'ouvre pas d'alliance de plus.

## 2. Les joueurs actifs

Question : « Au bout de combien de jours sans venir un joueur n'est-il plus « actif » ? Et s'il
n'a pas encore d'alliance, est-il placé quand il revient ? » Réponse : « 3j et oui s'il
reprogresse »

- Décision : un joueur venu dans les 3 derniers jours est « actif » ; au-delà de 3 jours sans
  venir, il ne l'est plus. C'est ce chiffre qui compte pour le placement automatique et pour
  le nombre d'alliances (ADR 0039, sections 1 et 2).
- Décision : un joueur sans alliance qui revient est placé, s'il reprogresse.
- Lecture, à confirmer : « s'il reprogresse » veut dire qu'il joue de nouveau (il revient et
  fait avancer sa partie), pas seulement qu'il ouvre la page.
- Fait : le serveur se sert déjà d'une fenêtre de 3 jours, pour les prises dans les gisements
  (`lire_foule_du_monde`, `supabase/migrations/20261130000005_un_monde_de_500_places.sql`,
  que le serveur appelle dans `packages/server/src/season.ts`).

## 3. Les bots

Question : « Combien d'alliances de bots faut-il ? Et dans un petit monde de 30 joueurs,
voulez-vous une alliance de joueurs contre une alliance de bots, ou deux alliances de
15 joueurs ? » Réponse : « On complète, ya toujours 500 joueurs. Mais les bots sont remplacés
illico par des joueurs quand ils arrivent (sans avoir la puissance du bot, le bot est effacé,
les joueurs qui partent eux ne seront pas remplacés par des bots) »

- Décision : un monde compte toujours 500 organismes ; les bots complètent les joueurs.
- Décision : un joueur qui arrive remplace tout de suite un bot. Le bot est effacé ; le joueur
  ne reçoit pas sa puissance.
- Décision : un joueur qui part n'est pas remplacé par un bot.
- Lecture, à confirmer : chaque alliance compte 50 organismes, joueurs et bots mêlés ; un monde
  de 500 organismes a donc 10 alliances. Les alliances des joueurs sont comptées au prorata
  des joueurs actifs au jour 9, deux au moins (ADR 0039, section 2 ; ADR 0040, section 3) ;
  des bots complètent chacune jusqu'à 50, et les autres alliances ne comptent que des bots.
  Pour 30 joueurs : deux alliances de 15 joueurs et 35 bots, et huit alliances de 50 bots
  (2 × 50 + 8 × 50 = 500). Aujourd'hui, la limite de places ne compte que les humains
  (`benchHumans`, `packages/core/src/alliance.ts`) : cette lecture compterait aussi les bots.
  Sa réponse ne tranche pas ce cas.
- Lecture, à confirmer : un joueur « part » quand il ne vient plus ; sa place reste à lui, et
  aucun bot ne revient à sa place.
- Fait : c'est déjà ainsi aujourd'hui pour la place dans l'océan. Un humain prend la place d'un
  organisme simulé, un monde a autant de places que d'organismes (ADR 0022, décision 1) ; il
  repart du début de sa propre partie, rien de l'organisme remplacé ne lui revient. La base
  rend les vitrines d'un monde, 500 au plus et sans limite de temps (`lire_foule_du_monde`,
  même migration) :
  un joueur qui ne vient plus garde sa place, aucun organisme simulé n'y revient.
- Fait : aujourd'hui, un monde a six bannières (`BANNER_IDS` dans `packages/data`), et chaque
  organisme simulé appartient à l'une d'elles (`bannerOf`, `packages/core/src/banners.ts`). Les
  alliances de bots et le compte des alliances changent ce point : c'est du travail de
  `backend-senior` et d'`equilibrage` (spécification, partie 13).

## Ce qui reste à préciser pour R-140

Cette liste remplace celle de l'ADR 0040.

1. Un monde a-t-il toujours 10 alliances de 50 organismes, joueurs et bots mêlés ? Celles des
   joueurs au prorata, deux au moins, complétées par des bots ; les autres seulement de bots.
   Pour 30 joueurs : deux alliances de 15 joueurs et 35 bots, et huit alliances de 50 bots ?
2. « on reste à 9 » : le nombre d'alliances est-il bien fixé au jour 9, sans alliance de plus
   ensuite ?
3. Après le jour 9, si toutes les alliances de joueurs ont 50 membres, où va un nouveau joueur :
   dans une alliance de bots, qui devient alors une alliance mixte, ou sur une place 51 à 70 ?
4. « s'il reprogresse » : un joueur revenu est-il placé dès qu'il rejoue, ou après un certain
   progrès ?

## Conséquences

- Un joueur est « actif » s'il est venu dans les 3 derniers jours ; un joueur sans alliance qui
  revient et reprogresse est placé.
- Un monde compte toujours 500 organismes ; un joueur qui arrive efface un bot sans
  prendre sa puissance ; un joueur qui part n'est pas remplacé.
- La spécification de l'arbre reste une proposition tant que les quatre points ci-dessus ne
  sont pas tranchés. Ils touchent au nombre d'alliances et au placement, pas à l'arbre lui-même.
