# ADR 0271 — Un concours dure trois jours, trois thèmes à tour de rôle

Date : 2026-12-30 · État : acceptée (demandes du propriétaire du 30/12/2026) ; les points de la liste « À confirmer » sont des choix de Claude.
Branche `concours-trois-jours`, partie de `prochaine-version` (9c819ece). Sauvegarde 53. Aucune migration.
**Change en partie** l'ADR 0135 et l'ADR 0262 (combien de coffres de héros une saison donne), l'ADR 0259 (durée, ressources, et dernier concours, qui paie maintenant),
l'ADR 0263 (le nom des concours, et leur suite). **Complète** l'ADR 0015 et l'ADR 0261 (les jours sans concours), et l'ADR 0243, dont elle décrit le détour sans le fermer.

Cette décision couvre l'**étape 1** : le calendrier, les lots, les noms, les Spécimens. Le calcul du « meilleur tueur » est l'étape 2, une autre branche.

## Contexte

Un concours durait une semaine, et le quatrième ne payait pas. Le propriétaire, mot pour mot, le 30/12/2026 :

> « Concours tous les 3 j pas 7. »

> « J'aimais bien qu'il y ait un concours pour le meilleur pilleur, meilleur gain de puissance, meilleur tueur.
> Là il n'y en a qu'un »

Devant plusieurs versions, il a choisi : « Version A », les trois thèmes à tour de rôle, trois jours chacun.

Trois questions lui ont ensuite été posées avec celle des événements : 4 coffres au premier au lieu de 10 ? des Spécimens un peu plus forts au concours du pilleur ? laisser finir le
concours en cours le 5 janvier ? Sa réponse :

> « Non 1 coffres quand même au premier
> Oui spécimens plus forts
> Non modifie le concours
> Les événements, on laisse 2. »

« 1 coffres » pouvait se lire 1 ou 10. À la question « Combien de coffres pour le premier : 10, comme aujourd'hui, ou 1 seul ? », il a répondu, mot pour mot : « Oui 10 ».

Donc : dix coffres au premier de chaque concours, des Spécimens plus forts, et le concours en cours change tout de suite.

## Décision : les règles

1. **Un concours dure trois jours**, et tous paient. Les thèmes se suivent : meilleur pilleur, meilleur gain de puissance, meilleur tueur.
2. **La saison a son calendrier dans les données** (`packages/data/src/contest.ts`) : les jours d'ouverture, le premier jour sans concours, les thèmes. Le schéma refuse un concours qui finirait avec la saison : son
   coffre ne pourrait plus s'ouvrir.
3. **Une saison neuve a huit concours**, du jour 3 au jour 26 : la page s'ouvre au jour 4, et le dernier coffre a un jour pour s'ouvrir.
4. **La saison en cours, commencée le 22/12/2026, a sa propre grille** (tableau ci-dessous). Une donnée à part, `earlier`, ne vaut que pour les saisons ouvertes avant le 23/12/2026 ; elle s'enlève quand cette saison est finie.
5. **Le concours en cours garde son numéro, son départ, la progression de chacun et ses récompenses.** Il finit le 1er janvier 2027 à 15 h 54 UTC (16 h 54 à Paris) au lieu du 5.
6. **Dix coffres de héros au premier**, puis 8, 7, 6, 5, 4, 3, 2 et 1, à chaque concours. Les autres lots, plus petits, valent à partir du concours suivant.
7. **Les Spécimens pillent plus.** Leur courbe de pillage monte à peu près de la moitié de l'écart qui les séparait des joueurs simulés. Ils remontent aussi au classement Pillards : c'est le même chiffre.
8. **Un Spécimen se compte depuis la veille du concours**, pour avoir une progression dès le premier jour ; sauf au premier concours d'une saison neuve, et aux deux premiers de celle-ci, déjà comptés autrement.
9. **Zéro progrès ne gagne rien.** Avant, un rang entre 1 et 50 payait même sans un point.
10. **Pendant les jours de repos**, la page dit d'ouvrir ses coffres. La vitrine d'un joueur porte alors le numéro du concours suivant : la base ne garde la progression d'un concours fini que si le numéro monte (ADR 0261).
    Avec « 0 », comme avant, qui revient pendant le repos aurait compté pour rien au dernier concours.

### La saison en cours

| Numéro affiché | Jours   | Fin (15 h 54 UTC) | Thème                      | Lots     |
| -------------- | ------- | ----------------- | -------------------------- | -------- |
| 1              | 1 à 7   | 29 décembre       | Meilleur gain de puissance | anciens  |
| 2, en cours    | 8 à 10  | 1er janvier       | Cellules filles            | anciens  |
| 3              | 11 à 13 | 4 janvier         | Meilleur pilleur           | nouveaux |
| 4              | 14 à 16 | 7 janvier         | Meilleur gain de puissance | nouveaux |
| 5              | 17 à 19 | 10 janvier        | Meilleur tueur             | nouveaux |
| 6              | 20 à 22 | 13 janvier        | Meilleur pilleur           | nouveaux |
| 7              | 23 à 25 | 16 janvier        | Meilleur gain de puissance | nouveaux |
| repos          | 26, 27  | 18 janvier        |                            |          |

### Une saison neuve

Ouvertures aux jours 3, 6, 9, 12, 15, 18, 21 et 24 ; repos au jour 27. Pilleur, puissance, tueur, pilleur, puissance, tueur, pilleur, puissance.

### Les lots, provisoires

Les mesures continuent, avec l'énergie moins chère (ADR 0272). Une seule source : `CONTEST.prizes`.

| Rangs   | Coffres de héros      | Heures de production | Accélérateurs | Protéines | Avant             |
| ------- | --------------------- | -------------------- | ------------- | --------- | ----------------- |
| 1       | 10                    | 3                    | 4             | 110       | 8 heures, 10, 300 |
| 2 et 3  | 8 et 7                | 3                    | 2             | 75        | 7 heures, 6, 200  |
| 4 à 10  | 6, 5, 4, 3, 2, 1 et 0 | 2                    | 2             | 45        | 6 heures, 4, 120  |
| 11 à 25 | 0                     | 2                    | 1             | 20        | 4 heures, 2, 60   |
| 26 à 50 | 0                     | 1                    | 1             | 10        | 2 heures, 1, 30   |

Premier de tout pendant une saison neuve : 80 coffres de héros au lieu de 30.

## Avant le calcul du « meilleur tueur »

Le thème, son nom et ce qu'il compte existent dès maintenant ; sa partie de sauvegarde, `wins`, est écrite vide. Une valeur venue trop tôt est ignorée. Si l'étape 2 n'est pas en ligne le 7 janvier 2027 à 15 h 54 UTC :
rien ne plante, tout le monde reste à zéro, la page dit que personne n'a de point, et **personne n'est payé**. Trois jours seraient perdus pour tous : il vaudrait mieux mettre un autre thème à la cinquième place de la grille, une seule
donnée. L'étape 2 doit monter la version de la sauvegarde : un site resté ouvert en 53 effacerait les victoires inscrites sans le dire.

## Si la mise en ligne passe le 1er janvier à 15 h 54 UTC

La grille ci-dessus terminerait le concours en cours à la visite de chacun, avec des progrès faits après l'heure. Il faut alors, **avant le 4 janvier à 15 h 54 UTC**, remplacer trois lignes du bloc `earlier`, et rien d'autre dans le moteur :

- `openings: [1, 8, 14, 17, 20, 23]` ;
- `themes: ["power", "troops", "loot", "power", "slain", "loot"]` ;
- `loot: [[1, 0], [4, 300], [9, 2000], [13, 5000], [19, 75000], [27, 225000]]`.

Le concours en cours finirait le 4 janvier. La note de nouveautés dirait 4 au lieu de 1 (`contestEndDay`, et « er » dans le texte français). Un test vérifie que le schéma accepte cette grille.

## Parties en cours (C-16)

- La sauvegarde passe en 53 : un site resté ouvert dirait les anciennes dates, il affiche « rechargez ».
- Qui s'absente jusqu'au 6 janvier est jugé à son retour, sur sa progression du 1er janvier à 15 h 54 UTC, contre celle des autres au même instant.
- La base ne change pas : `montrer_vitrine` range déjà tout numéro qui monte.
- **Pas de retour en arrière** une fois en ligne : la version d'avant refuserait la sauvegarde 53. Un défaut se répare par une version de plus.
- **Injuste pour qui comptait sur le 5 janvier** : la note de nouveautés le dit, on ne peut pas l'éviter.

**Empreintes refaites.** Presque toutes celles de `births.test.ts` changent. Comparées champ par champ avec le code d'avant, les 193 parties du test ne diffèrent que par le concours (son numéro, son départ, `wins`) et par ses fins dans les
événements ; ressources, troupes, coffres et naissances sont identiques.

## Le détour de la zone (ADR 0243)

Redescendre d'une zone laisse piller des voisins plus faibles. Avec un concours du pilleur tous les neuf jours, ce détour rapporte plus souvent. **Il n'est pas fermé ici : ce n'est pas tranché.**

## Mesures

Dans le journal d'équilibrage, à la même date. **Le concours seul, sans l'énergie, fait sortir le grand pilleur plus tôt** : 12 saisons sur 88 avant le jour 23, au lieu de 6. Les lots sont réglés pour sortir avec l'ADR 0272.
**Avec les deux et 10 coffres, la marge est mince** : huit mondes au hasard cassent une borne dans 45 % des cas. Si la CI le montre, on change les lots, jamais la borne.

## À confirmer par le propriétaire

- Les lots hors coffres de héros (tableau), provisoires.
- La grille : huit concours du jour 3 au jour 26 pour une saison neuve ; six et deux jours de repos pour celle-ci, dont un seul « tueur ».
- Le concours en cours fini le 1er janvier, avec ses récompenses d'avant.
- De combien les Spécimens pillent plus, et qu'ils remontent aussi au classement Pillards.
- Aucun gain sans un seul point.
- Les noms : « Meilleur pilleur », « Meilleur gain de puissance », « Meilleur tueur », et « Concours » au lieu de « Concours de la semaine ».
- Le détour de la zone laissé ouvert.
