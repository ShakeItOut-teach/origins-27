# ADR 0264 — Une quête du jour laisse choisir l'organite

Date : 2026-12-29 · État : acceptée (demande du propriétaire du 29/12/2026) ; les points marqués « choix de Claude » sont à confirmer.
Branche `quete-un-organite`, partie de `main` (`2fe4f3c6`).

Change en partie l'ADR 0247 : le tirage des quêtes du jour, dont deux ne sortent plus jamais le même jour. Complète l'ADR 0135 (les tâches du jour).

## Contexte

Le propriétaire, le 29/12/2026, mot pour mot :

> « Dans les missions
> Au lieu de seulement la vacuole a augmenter, proposons un bâtiment et ça validera »

Une quête du jour demandait d'améliorer la Réserve, et rien d'autre ne la finissait. Aucun ADR ne la décrivait : elle date des premières quêtes, le 24/11/2026.
Lecture retenue : la quête demande un organite, n'importe lequel, et le terminer la finit.

## Décision

1. **Tout chantier d'organite terminé finit la quête.** Elle dit « Améliorez l'organite de votre choix » (« Upgrade any organelle »). Le jeu dit « organite », jamais « bâtiment » (G-34).
2. **Un organite tout neuf, au niveau 1, compte aussi** (choix de Claude) : c'est un chantier comme un autre, et le refuser surprendrait.
3. **Elle sort tant qu'un organite peut encore monter** (conséquence du point 1), comme « Chantiers à terminer ». Avant, elle disparaissait quand la seule Réserve était au maximum.
4. **Jamais le même jour que « Chantiers à terminer »** (choix de Claude) : les deux demandent maintenant la même chose, un seul chantier paierait deux coffres. Quand le tirage a pris l'une, il
   saute l'autre et continue. S'il manque alors une quête, il reprend une quête de la veille, jamais la jumelle. L'une peut suivre l'autre d'un jour au lendemain. Le tirage reste fixé par
   la graine et le jour, et les autres quêtes gardent leur ordre et leur objectif.

**Parties en cours (C-16, B-20).** Pas de nouvelle version de la sauvegarde : la quête garde son identifiant, `upgradeStore`. Une quête déjà tirée suit la nouvelle règle dès la mise en ligne
(choix de Claude), pour tout chantier fini le jour de la quête que le serveur n'a pas encore traité, même lancé avant, ou fini avant pendant l'absence du joueur. Un chantier déjà traité par le serveur ne compte pas
après coup. Qui a déjà les deux quêtes ce jour-là les garde (choix de Claude), et un chantier avance les deux jusqu'au prochain jour de saison.

**Ce que l'écran ne fait pas.** Toucher cette quête ne menait nulle part, et aucun repère ne menait à la Réserve pour elle : rien à changer là. Pour elle, seul son coffre prêt mène quelque part, à lui-même (ADR 0239).

**Empreintes refaites.** 13 des 108 empreintes figées de `births.test.ts` changent. Sans le point 4, toutes les anciennes passent. Comparé champ par champ, seules changent les quêtes du jour et, deux fois, le coffre d'une
quête finie sans être prise. Les naissances sont identiques.

**Mesure d'usage (C-17).** Rien de neuf à compter : son coffre se compte avec les autres quêtes d'avant (`questOther`).

## Équilibrage

Aucun chiffre ne change, mais le tirage change, donc les robots aussi. Dans 48 mondes, la quête est finie de 6 à 7 fois par saison au lieu de 2 à 4, et donne de 1 à 4 coffres de héros de plus par saison. Les
dates de fin de saison ne bougent pas de façon mesurable, et les huit mondes de la CI tiennent toutes leurs bornes. Détail dans `docs/equilibrage/journal.md`, 29/12/2026.

## Ce qu'on vérifie

- `packages/core/src/quests-organelle.test.ts` : quatre organites, un niveau 1, une partie sauvegardée avant, 400 graines sur 27 jours, la réserve de quêtes courte, tout au maximum.
- `packages/server/src/questOrganelle.test.ts` : par le serveur, du chantier au coffre pris.
- `packages/client/src/ui/HeroTasks.test.ts` et `scripts/essais/quetes-droles.cjs` : la phrase, en français et en anglais, avec les mots simples et ceux de la science.

## À confirmer par le propriétaire

- Un organite tout neuf finit la quête.
- Jamais le même jour que « Chantiers à terminer ».
- Une quête déjà tirée suit la nouvelle règle dès la mise en ligne ; qui a déjà les deux quêtes ce jour-là les garde.
