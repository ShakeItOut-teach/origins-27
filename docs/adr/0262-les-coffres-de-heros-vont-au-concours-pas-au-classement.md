# ADR 0262 — Les coffres de héros vont au concours, pas au classement

Date : 2026-12-29 · État : acceptée (demande du propriétaire du 29/12/2026) ; les points marqués « choix de Claude » sont à confirmer.
Branche `coffres-au-concours`, partie de `coffres-du-concours`. **Remplace la partie « coffres » de l'ADR 0250** : son point 2, ses lignes
« +5 » et son compte de 487 coffres. **Change en partie** l'ADR 0135 (d'où viennent les coffres de héros). **Complète** l'ADR 0259.

Changée en partie par l'ADR 0271 (30/12/2026) : huit concours payés par saison, 80 coffres de héros au premier de tous au lieu de 30.

## Contexte

Chaque nuit, les cinq premiers du classement de puissance gagnaient 5, 4, 3, 2 et 1 coffres de héros. Le propriétaire, mot pour mot, le
29/12/2026, devant la page Classement :

> « Mauvaise direction. Ce top récompense toutes les semaines les gros farmers. Ça ne va pas. On doit plutôt récompenser les concours.
> Donc les coffres iraient aux concours et pas au classement général.
> Dans le ? Des pages on ne voit pas de quel concours il s'agit d'ailleurs.
> Et dans le classement avec l'étoile on ne sait pas ce qui fait qu'on a plus ou moins de points. Peux tu check et corriger s'il te plaît ? »

## Décision : la règle

1. **Le classement ne donne plus aucun coffre de héros.** `leagueReward.topChests` disparaît des réglages, et le schéma le refuse.
2. **La ligue garde ses deux heures de production et ses protéines** (choix de Claude) : la demande ne parle que des coffres.
3. **Le concours garde 10, 8, 7, 6, 5, 4, 3, 2 et 1** (ADR 0259 ; choix de Claude). Ceux du classement ne s'y ajoutent pas.

**Parties en cours (C-16, B-20).** La sauvegarde reste la 49. Un coffre de ligue déjà dans le Stock garde les coffres de héros qu'il
promettait, et les donne quand on l'ouvre. Une nuit déjà passée mais pas encore réglée suit la règle du moment de la visite : qui revient après la
mise en ligne n'a plus de coffre de héros pour cette nuit-là (choix de Claude). **À mettre en ligne avant le 29/12/2026 à 15 h 54 UTC** (16 h 54 à
Paris) : aucune nuit annoncée avec des coffres n'est alors finie. Après, chaque nuit finie et pas encore réglée en perd de 1 à 5.

**Empreinte refaite.** Une des 48 empreintes figées de `births.test.ts` change. Comparé champ par champ avec l'ancien code, l'état ne diffère que par les
5 coffres de héros d'un coffre de ligue, qui n'y sont plus ; les événements et les naissances sont identiques.

**Mesure d'usage (C-17).** `chests:league` reste compté tant que d'anciens coffres attendent, puis ne bougera plus.

## Mesures

48 mondes, six rythmes, 288 saisons, les mêmes que l'ADR 0259. « Avant » : la version en ligne (`ad0e28e7`), sans coffres au concours. « Les deux » : l'ADR 0259 seule.

| Par saison     | tout au rang 20 : avant | les deux | maintenant | coffres : avant | les deux | maintenant | étoiles : avant | les deux | maintenant |
| -------------- | ----------------------- | -------- | ---------- | --------------- | -------- | ---------- | --------------- | -------- | ---------- |
| dix visites    | 22,7                    | 22,4     | 22,4       | 416             | 438      | 357        | 39,9            | 41,3     | 36,3       |
| grand pilleur  | 22,5                    | 22,4     | 22,4       | 441             | 466      | 361        | 41,2            | 42,7     | 36,8       |
| quatre visites | 22,4                    | 22,1     | 22,1       | 358             | 370      | 347        | 36,5            | 37,4     | 35,5       |
| récolteur      | 25,8                    | 25,3     | 25,4       | 378             | 385      | 337        | 37,7            | 38,2     | 35,1       |
| deux visites   | 22,6                    | 22,5     | 22,5       | 324             | 334      | 331        | 34,4            | 35,0     | 34,7       |
| une visite     | jamais                  | jamais   | jamais     | 269             | 272      | 272        | 29,6            | 30,0     | 30,0       |

**L'écart entre gros et petits joueurs se réduit** : le grand pilleur ouvrait 117 coffres de plus que le joueur à deux visites, il en ouvre 30 de plus.
**Mais il y a moins de coffres en tout** pour les gros joueurs : la ligue en donnait 77 au joueur à dix visites, le concours lui en rend 18.

**Le grand pilleur reste le plus fort** : il gagne tous ses duels contre le joueur à dix visites et contre le récolteur, dans les 48 mondes (2 304 de
chaque), et il est toujours plus puissant que le premier. Sa puissance vaut 132 % de celle du récolteur.

**Les bornes** : les huit mondes de la CI les tiennent toutes, sans aucun des mondes en avance que la règle tolère. Dans les 40 autres, avant → maintenant : dix
visites avant le jour 22, 7 → 6 ; pilleur sorti avant le jour 23, 4 → 1 ; récolteur avant le jour 25, 8 → 10. Monde 27 : dix visites au jour 22, sortie au jour 23, premier 4 jours, 33 étoiles, 346
coffres.

**La marge des essences est rendue.** Qui fait toutes ses tâches et finit premier aux trois concours ouvre 402 coffres, au lieu de 517. Les essences seules lui
paient un Légendaire dans 0,5 % des cas (4 000 tirages) : `human.test.ts` vérifie de nouveau les 5 % pour ce joueur. Les coffres d'ami, 40 au plus la première saison (ADR 0205), ne sont pas comptés.

## Qui gagne chaque concours

Rang du milieu, et nombre de premières places, sur 48 mondes :

| Rythme         | jours 1 à 7, Croissance | jours 8 à 14, Armée | jours 15 à 21, Pillage | jours 22 à 27, Croissance (ne paie pas) |
| -------------- | ----------------------- | ------------------- | ---------------------- | --------------------------------------- |
| dix visites    | 6e, 0 fois premier      | 6e, 1 fois          | 1er, 48 fois           | 1er, 48 fois                            |
| grand pilleur  | 4e, 1 fois              | 2e, 20 fois         | 1er, 48 fois           | 1er, 48 fois                            |
| quatre visites | 17e, 0 fois             | 16e, 0 fois         | 1er, 48 fois           | 1er, 47 fois                            |
| récolteur      | 9e, 0 fois              | 9e, 0 fois          | hors des 50            | 1er, 48 fois                            |
| deux visites   | hors des 50             | hors des 50         | 1er, 48 fois           | 15e, 14 fois                            |
| une visite     | hors des 50             | hors des 50         | 13e ou 14e, 7 fois     | hors des 50                             |

Chaque robot joue seul contre les Spécimens : entre humains, il n'y aurait qu'un premier. **Croissance et Armée récompensent encore la production** : à deux
visites par jour, on n'y est pas payé. Le Pillage récompense qui attaque, même deux fois par jour. Un gros récolteur qui n'attaque pas n'y gagne rien.

**Pas mesuré** : un océan plein d'humains, un joueur né en cours de saison.

## À confirmer par le propriétaire

- Une nuit finie avant la mise en ligne, mais réglée après, ne donne plus de coffre de héros.
- Les ressources de la ligue gardées chaque jour.
- Moins de coffres en tout : ceux du classement ne sont pas reversés au concours.
- Deux des trois concours payés suivent la production. Les remplacer, par exemple par le Rempart (attaques repoussées), est une autre décision : rien n'est changé.
