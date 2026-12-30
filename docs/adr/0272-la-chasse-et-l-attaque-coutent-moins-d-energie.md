# ADR 0272 — La chasse coûte un demi-point d'énergie, l'attaque un point

Date : 2026-12-30 · État : acceptée pour ce que le propriétaire a dit (cité entre guillemets) ; les points marqués « choix de Claude » sont à confirmer.
Branche `energie-moins-chere`, partie de `prochaine-version` (`9c819ece`).

Change en partie l'ADR 0241 (point 1 : les attaques suivantes coûtent 1 point, plus 2) et l'ADR 0236 (la relance manquée se retente toujours toutes les vingt minutes, mais ce n'est plus le temps
d'un gain d'énergie : l'énergie monte d'un demi-point toutes les dix minutes). Suit les ADR 0246 et 0248, dont l'effet ne change pas.

**La sauvegarde passe à la version 54** (B-20, C-16). La 53 est celle du concours tous les trois jours (ADR 0271), réuni ici : les deux sortent ensemble. Pas de migration de la base, aucune dépendance.

## Contexte

Le propriétaire, le 30/12/2026, mot pour mot :

- « Passons la conso d'énergie à un plus faible taux. 0.5 pour la chasse 1 pour les ennemies robots ou humains »
- « Les événements, on laisse 2. » Il répondait à cette question, mot pour mot : « Prédateurs de l'océan : le jeu les appelle aussi « chasse », mais ils coûtent 2. On les laisse à 2 ? Mon conseil : oui, sinon ceux qui n'attaquent jamais
  grimpent trop facilement au classement. » Reposée en court juste avant sa réponse : « Prédateurs de l'océan : on les laisse à 2 d'énergie ? » Claude lit « les événements » comme les prédateurs et les événements, et le lui a redit.

La demande sur la chasse et l'attaque est venue avant l'étude. L'étude conseillait la chasse à 1, pour éviter les demi-points ; sa relecture a montré qu'elle ne prouvait pas que cela revenait au même. Claude est donc resté à la demande, 0,5,
et le lui a dit le même jour, sans lui poser la question.

## Décision

1. **Toute chasse d'une proie coûte 0,5**, proche, moyenne ou lointaine. Elle coûtait 1, 2 ou 3.
2. **Toute attaque contre un rival coûte 1**, robot ou humain. Elle coûtait 2. La première de la saison reste offerte (ADR 0241).
3. **Rien d'autre ne change de prix** : prédateurs de l'océan 2, Léviathan 3, gisements 2, récoltes 1, 2 et 3. Les coffres, le cadeau et la boutique de l'alliance donnent autant de points.
4. **La jauge reste sur 10**, et rend toujours un point toutes les vingt minutes. À l'écran, elle monte maintenant de 0,5 toutes les dix minutes.

| À l'écran                                  | Avant        | Maintenant    |
| ------------------------------------------ | ------------ | ------------- |
| Chasse proche, moyenne, lointaine          | 1, 2, 3      | 0,5, 0,5, 0,5 |
| Attaque d'un rival (la première : offerte) | 2            | 1             |
| Prédateur, gisement, Léviathan             | 2, 2, 3      | 2, 2, 3       |
| Récolte proche, moyenne, lointaine         | 1, 2, 3      | 1, 2, 3       |
| Jauge, réserve gardée par la récolte auto  | 10, 6        | 10, 6         |
| Coffre du jour, défi ; cadeau ; boutique   | 2, 4 ; 2 ; 5 | 2, 4 ; 2 ; 5  |

## Des demi-points entiers dans la partie (choix de Claude)

La partie ne garde que des nombres entiers, et ses contrôles refusent le reste. **Elle compte donc en demi-points : 20 pour une jauge pleine.** `BALANCE.energy.perPoint` (2) dit combien il en faut pour un
point, et `energyShown` (`packages/data/src/energy.ts`) est le seul endroit qui convertit. Côté écran, `formatEnergy` l'écrit dans la langue du joueur : « 0,5 » ou « 0.5 », et « 7 » quand il est entier.

Le schéma refuse une jauge ou une réserve gardée qui ne tomberait pas sur un point entier : l'aide et les tutos les écrivent sans virgule.

Écartés :

- **Un vrai 0,5 dans la partie** : il faudrait assouplir les contrôles de la jauge, des sorties et des coffres, qui protègent d'une partie abîmée.
- **Montrer une jauge sur 20** : tous les autres prix auraient doublé aux yeux du joueur.
- **La chasse à 1** : ce n'est pas ce qu'il a demandé.

## La sauvegarde 54

`withHalfPoints` (`packages/core/src/save-energy.ts`) passe avant tout autre contrôle. Une partie d'avant la version 54 voit doubler l'énergie de sa jauge, celle de chaque sortie en cours et celle de chaque coffre
en attente. Une seule fois : la partie s'écrit ensuite en version 54. Une valeur abîmée n'est pas touchée, et le contrôle qui suit la refuse comme avant.

- **Une sortie partie avant la mise en ligne**, rappelée après, rend ce qu'elle avait coûté : 2 points pour une attaque (choix de Claude).
- **Un coffre gagné avant** donne les mêmes points.
- **Un ordre gardé par un appareil hors ligne** ne dit jamais son prix. Il est accepté et payé au nouveau tarif.
- **Un site resté ouvert** reçoit une partie plus récente que lui et propose de recharger, comme à chaque version.
- **Retour arrière** : l'ancien moteur refuse ces parties. On répare en avant (ADR 0241).

Le facteur 2 et la version 54 sont écrits en dur dans ce module : ils décrivent un format passé, que les réglages d'après ne doivent pas changer.

## Ce qui garde le même effet

- **La première heure** : l'énergie se remplit quand elle ne paie plus la sortie la plus chère. Ce seuil se calcule depuis tous les prix, et reste à 3 points.
- **La récolte automatique** garde 6 points et repart jauge pleine. Essayé avec les anciens et les nouveaux chiffres, sur douze parties de quarante heures (trois places, deux paliers, avec et sans première
  heure, récoltes à la main et rappels compris) : mêmes départs à la même seconde, mêmes points entiers toutes les sept minutes.
- **La relance manquée** se retente toutes les vingt minutes (choix de Claude). Son délai était le temps d'un gain : laissé tel quel, il serait tombé à dix minutes, et une absence aurait coûté deux fois plus de calcul.
- **La mesure de l'attaque offerte** (`raidFirstTired`) compte toujours les joueurs qui n'avaient pas de quoi payer une attaque. Ce prix passe de 2 points à 1, donc son seuil aussi : ses chiffres d'avant et d'après ne se comparent pas.

## Équilibre

Les chiffres sont dans `docs/equilibrage/journal.md`, à l'entrée du 30/12/2026. En bref : qui attaque sans limite fait environ deux fois plus d'attaques, et finit avec un quart à moitié plus de puissance. Qui n'attaque pas garde la sienne.
Deux visites par jour tout en attaques battent maintenant dix visites sans attaque dans 84 % des duels, au lieu de 5 %. Un humain peut être pillé plus vite ; la limite par semaine ne change pas pour ses ressources, et ses troupes n'en ont pas.

**L'énergie ne sort pas sans le concours tous les trois jours (ADR 0271).** Seule, elle casse une borne des huit mondes de la CI : dans l'un d'eux, le joueur à dix visites a tout au rang 20 au jour 26, pour 25 au plus. Sur 88 mondes, il finit
0,7 jour plus tard et le grand pilleur un jour plus tard ; huit mondes au hasard cassent une borne dans 53 % des cas, contre 19 % avant.

Avec le concours et ses lots (5, 4, 4, 3 et 2 heures de production), les huit mondes de la CI tiennent dans l'étude, mais les deux joueurs finissent toujours aussi tard. Huit mondes au hasard cassent une borne dans 32 % des cas, sur 176 mondes, contre 22 % avant.
**La marge est mince.** `pnpm test:mondes` est vert sur le code qui réunit les deux (30/12/2026). S'il rougit un jour, on change les lots du concours, jamais la borne.

## Mesurer (C-17)

Rien à ajouter. Chaque ordre est déjà compté par jour et par type : `sendHunt`, `sendRaid`, `huntPredator`, et le refus `noEnergy`. On compare la semaine d'avant et celle d'après, sans les jours du concours du pilleur (1er au 4 et 10 au 13 janvier), qui pousse aussi à attaquer (ADR 0271).

## Preuves

- `packages/data/src/energy.test.ts` : chaque prix, en points.
- `packages/core/src/save-energy.test.ts` : une partie 52 et une 53, une seule fois, les exemples figés `SAVE_V53` (le concours gardé) et `SAVE_V54`, les sorties d'avant la version 34, les valeurs abîmées, le temps déjà attendu.
- `packages/core/src/energy-costs.test.ts` : les prix par les ordres, robot et humain.
- `packages/server/src/energy.test.ts` : une ancienne partie ouverte par un ordre, l'ordre rejoué, deux chasses au même instant pour un demi-point.
- `packages/client/src/ui/energyHalves.test.ts` : le compteur et sa largeur, l'envoi (à la vue et à la voix) et les nouveautés, dans les deux langues ; un lieu, un gisement, un coffre et l'aide, en français.
- `packages/client/src/game/journal.test.ts` (« Refaire ») et `packages/client/src/ui/AllianceSheet.test.ts` (la boutique), en français. `packages/client/src/ui/GainFlights.test.ts` : les grains qui volent vers le compteur.
- `node scripts/essais/energie-moins-chere.cjs <adresse> <dossier> <langues> <largeur>` : le compteur, l'en-tête qui garde sa hauteur avec zéro, une et deux réserves pleines, les envois et les refus, à 320, 375 et 1280 px.

## À confirmer par le propriétaire

1. Le compteur monte de 0,5 toutes les dix minutes, au lieu de 1 toutes les vingt. À partir de 600 px de large, il l'écrit : « +0,5 · 9 min ».
2. Une attaque partie avant la mise en ligne et rappelée après rend les 2 points payés, pas 1.
3. Deux nouveautés au lieu d'une : la chasse au palier 4, l'attaque au palier 5. Personne n'entend parler d'attaque avant de pouvoir attaquer.
4. Les prédateurs restent à 2 sans que rien ne le rappelle à l'écran, sauf leur fiche.
5. La récolte automatique garde toujours 6 points, qui paient maintenant 6 attaques au lieu de 3.
6. **La pastille d'énergie garde la même largeur de l'entier à la demie** : « 7/10 » prend la place de « 6,5/10 », avec un vide devant le 7. Sans cela, elle changeait de 18 px à chaque demi-point, et sur un téléphone l'en-tête passait d'une à
   deux lignes puis revenait. Le prix : à 375 px, l'énergie reste plus souvent sur une deuxième ligne, 36 px plus bas. Sur 64 combinaisons de réserves, avec zéro, une et deux réserves pleines : 1, 35 et 63 en français, 10, 45 et 63 en anglais.
   À « 7/10 » avant : 0, 17 et 57 en français, 1, 26 et 57 en anglais. Au-delà de 10, la pastille s'élargit une fois, de 9 px. Retirer « /10 » serait plus étroit, mais changerait la charte.
7. **La boutique d'alliance vend toujours 5 points d'énergie pour 150 crédits, sans limite par jour** (choix de Claude). Avec les dons et les aides, on peut en acheter 35 à 50 points par jour, et jusqu'à 70. Ils paient maintenant autant d'attaques, au lieu de moitié moins. Aucun robot n'en achète : l'effet n'est pas mesuré. On laisse ainsi ?
