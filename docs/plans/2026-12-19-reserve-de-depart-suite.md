# Plan — la suite des réglages de l'essai des cinq saisons

Date : 2026-12-19 · Livre de règles : `docs/regles/` · Décisions : ADR 0141

L'ADR 0141 règle trois choses : les rangs 6 à 12 à +65 % par rang, la réserve de départ (sept
heures de production en plus jusqu'à la fin du jour 10) et Enzymes et Sobriété un peu plus
fortes. Le propriétaire a choisi, le 19/12/2026 : « Garde le jour 23 ». Trois tâches restent
hors de ce changement.

## RD-01 — La réserve de départ se dit à l'écran

**Fait** (ADR 0141) : la ligne de la fiche d'une ressource et l'annonce du jour 10 dans le
repère des événements (`packages/client/src/game/startReserve.ts`).

- **Rôle :** `interface-senior`
- **Quoi :** du jour 1 au jour 10, la fiche de la ressource dit, en une ligne, que la réserve
  garde sept heures de production en plus jusqu'à la fin du jour 10 (« +7 h de production
  jusqu'à la fin du jour 10 »). Les deux chiffres se lisent dans `BALANCE.startReserve`
  (`hours`, `lastDay`), jamais écrits dans le texte. La veille du jour 11, une annonce prévient
  que la réserve revient à sa taille ordinaire le lendemain : ce jour-là, le « max » baisse et le
  compteur peut dire « Réserve pleine » sans autre explication (ADR 0141, partie 2). Textes en
  français et en anglais, captures téléphone et ordinateur (F-10).
- **Mesure :** la réserve de départ est déjà mesurée en ligne (`reserveMeasure.ts`,
  `/stats` → `reserve`).

## RD-02 — Une notification quand la crise arrive — fait le 19/12/2026

- **Rôle :** `backend-senior`, puis `interface-senior` pour le choix de la sorte à l'écran
- **Quoi :** le propriétaire a dit « oui notif quand ça arrive ». Une sorte de notification de
  plus, à côté de `attack`, `shield` et `build` (`packages/data/src/notify.ts`), prévenue quand
  la crise de saison commence pour le joueur. L'instant vient du moteur, comme les autres
  (`plannedNotifications`, `packages/server/src/notify.ts`) ; la sorte n'existe pas tant que la
  table de déblocage n'a pas ouvert la crise (`NOTIFY_UNLOCK`). Une sorte de plus change ce que
  la base accepte (`ecrire_abonnement`) : migration, test serveur et test de la base (C-16, B-09).
  Les robots de l'ADR 0141 meurent de faim autour de la crise du jour 19 : la notification
  doit les prévenir à temps pour nourrir leur armée.
- **Mesure :** les notifications envoyées et ouvertes par sorte, déjà comptées
  (`lire_stats_notifications`).

## RD-03 — `human.test.ts` sur plusieurs graines

**Fait** (ADR 0142) : `pnpm test:mondes`, huit mondes, lancé par la CI.

- **Rôle :** `tests-qualite`, avec `equilibrage`
- **Quoi :** les dates de `packages/bots/src/human.test.ts` (tout au rang 20 au jour 23 à un
  jour près pour le présent, au jour 22 pour le grand pilleur) ne sont vérifiées que dans un
  seul monde (graine 7, monde 27). L'essai des cinq saisons montre que les cinq mondes tiennent
  la sortie des eaux, pas la faim. Faire tourner les mêmes fourchettes sur plusieurs graines,
  sans dépasser le temps de la CI (une saison prend environ une minute sur une machine
  chargée) : par exemple un test lent à part, lancé par la CI seulement, ou des saisons plus
  courtes là où la fin ne compte pas.
- **Mesure :** aucune nouvelle : c'est un test.
