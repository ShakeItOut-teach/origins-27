# ADR 0272 — La chasse coûte un demi-point d'énergie, l'attaque un point

Date : 2026-12-30 · État : acceptée pour ce que le propriétaire a dit (cité entre guillemets) ; les points marqués « choix de Claude » sont à confirmer.
Branche `energie-moins-chere`, partie de `prochaine-version` (`9c819ece`).

Change en partie l'ADR 0241 (point 1 : les attaques suivantes coûtent 1 point, plus 2) et l'ADR 0236 (la relance manquée se retente toujours toutes les vingt minutes, mais ce n'est plus le temps
d'un gain d'énergie : l'énergie monte d'un demi-point toutes les dix minutes). Suit les ADR 0246 et 0248, dont l'effet ne change pas.

**La sauvegarde passe à la version 54** (B-20, C-16). La 53 est celle du concours tous les trois jours, écrite sur une autre branche. Pas de migration de la base, aucune dépendance.

## Contexte

Le propriétaire, le 30/12/2026, mot pour mot :

- « Passons la conso d'énergie à un plus faible taux. 0.5 pour la chasse 1 pour les ennemies robots ou humains »
- « Les événements, on laisse 2. » Il répondait à la question : laisser à 2 les prédateurs de l'océan, que le jeu appelle aussi « chasse ».

L'étude lui avait conseillé la chasse à 1, pour éviter les demi-points. Il a gardé 0,5.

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
- **La mesure de l'attaque offerte** (`raidFirstTired`) compte toujours les joueurs qui n'avaient pas de quoi payer une attaque ; ce prix est maintenant de 1.

## Équilibre

Les chiffres sont dans `docs/equilibrage/journal.md`, à l'entrée du 30/12/2026. En bref : qui attaque sans limite fait plus de deux fois plus d'attaques, et finit avec jusqu'à moitié plus de puissance. Qui
n'attaque pas garde la sienne. Un humain peut être pillé plus vite ; la limite par semaine ne change pas.

Avec l'énergie seule, le grand pilleur finit un jour plus tard, et une borne des huit mondes casse dans 53 % des tirages. Le concours tous les trois jours sort dans la même version et compense en partie.

## Mesurer (C-17)

Rien à ajouter. Chaque ordre est déjà compté par jour et par type : `sendHunt`, `sendRaid`, `huntPredator`, et le refus `noEnergy`. On compare la semaine d'avant et celle d'après.

## Preuves

- `packages/data/src/energy.test.ts` : chaque prix, en points.
- `packages/core/src/save-energy.test.ts` : une partie 52 et une 53, une seule fois, l'exemple figé `SAVE_V54`, les sorties d'avant la version 34, les valeurs abîmées, le temps déjà attendu.
- `packages/core/src/energy-costs.test.ts` : les prix par les ordres, robot et humain.
- `packages/server/src/energy.test.ts` : une ancienne partie ouverte par un ordre, l'ordre rejoué, deux chasses au même instant pour un demi-point.
- `packages/client/src/ui/energyHalves.test.ts` : chaque écran, dans les deux langues, à la vue et à la voix.
- `node scripts/essais/energie-moins-chere.cjs <adresse> <dossier> <langues> <largeur>` : le compteur, les envois et les refus, à 320, 375 et 1280 px.

## À confirmer par le propriétaire

1. Le compteur monte de 0,5 toutes les dix minutes, au lieu de 1 toutes les vingt. À partir de 600 px de large, il l'écrit : « +0,5 · 9 min ».
2. Une attaque partie avant la mise en ligne et rappelée après rend les 2 points payés, pas 1.
3. Deux nouveautés au lieu d'une : la chasse au palier 4, l'attaque au palier 5. Personne n'entend parler d'attaque avant de pouvoir attaquer.
4. Les prédateurs restent à 2 sans que rien ne le rappelle à l'écran, sauf leur fiche.
5. La récolte automatique garde toujours 6 points, qui paient maintenant 6 attaques au lieu de 3.
6. **Le compteur à la demie est plus large de 18 px** (« 9,5/10 » contre « 9/10 »). Rien ne déborde ni ne se coupe. Mais sur un téléphone étroit ou quand une réserve est pleine, il passe plus souvent sur une
   deuxième ligne, et l'en-tête gagne 36 px à chaque demie. À 375 px, avec des réserves de 999 à 340 207 : 1 cas sur 64 sans réserve pleine, 18 sur 64 avec une. Le passage de 9 à 10 le faisait déjà, dans 9 cas sur 64.
   Resserrer l'en-tête demande des styles, et il ne reste que 4 octets sous le plafond du premier chargement.
