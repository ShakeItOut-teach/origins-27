# ADR 0271 — Un concours dure trois jours, trois thèmes à tour de rôle

Date : 2026-12-30 · État : acceptée (demandes du propriétaire du 30/12/2026) ; les points de la liste « À confirmer » sont des choix de Claude.
Branche `concours-trois-jours`, partie de `prochaine-version` (9c819ece). Sauvegarde 53, puis 54 avec l'énergie moins chère (ADR 0272), sortie en même temps. Aucune migration.
**Change en partie** l'ADR 0135 et l'ADR 0262 (combien de coffres de héros une saison donne), l'ADR 0259 (durée, ressources, et dernier concours, qui paie maintenant),
l'ADR 0261 (combien de progressions finies une vitrine garde, leur poids, et le numéro qu'elle dit sans concours), l'ADR 0263 (le nom des concours, et leur suite).
**Complète** l'ADR 0015 (les jours sans concours), l'ADR 0250 (les Spécimens pillent plus et remontent au classement Pillards), et l'ADR 0243, dont elle décrit le détour sans le fermer.

L'**étape 1** (le calendrier, les lots, les noms, les Spécimens) est en ligne depuis le 30/12/2026, avec l'ADR 0272. L'**étape 2**, branche `concours-tueur`, partie de `578d8be8`, ajoute le calcul du « meilleur tueur », et la sauvegarde 55.

## Contexte

Un concours durait une semaine, et le quatrième ne payait pas. Le propriétaire, mot pour mot, le 30/12/2026 :

> « Concours tous les 3 j pas 7. »

> « J'aimais bien qu'il y ait un concours pour le meilleur pilleur, meilleur gain de puissance, meilleur tueur.
> Là il n'y en a qu'un »

Deux versions lui ont été proposées, mot pour mot :

- « A. À tour de rôle (mon conseil) : pilleur, puissance, tueur, 3 jours chacun, puis on recommence. Sur 27 jours, cela fait exactement trois tours. Chaque concours reste un événement, et des joueurs différents peuvent gagner. »
- « B. Les trois en même temps : plus de choix chaque jour, mais le même gros joueur risque de gagner les trois. Il faudrait aussi partager les récompenses en trois. »

Avec cette précision : « Meilleur tueur compterait les troupes ennemies tuées en attaque et en défense, robots et humains. J'ajoute une protection pour que deux amis ne puissent pas s'offrir des morts. Tu préfères A ou B ? »
Sa réponse : « Version A ». Trois tours feraient neuf concours ; il y en a huit, parce que les classements s'ouvrent au jour 4 et que le dernier coffre a besoin d'un jour pour s'ouvrir.

Quatre questions lui ont ensuite été posées, mot pour mot :

1. « Récompenses du concours : 4 coffres au premier à chaque fois, au lieu de 10 ? Mon conseil : oui. »
2. « Concours du pilleur : des Spécimens un peu plus forts ? Mon conseil : oui. »
3. « Concours en cours : on le laisse finir le 5 janvier ? Mon conseil : oui. »
4. « Prédateurs de l'océan : le jeu les appelle aussi « chasse », mais ils coûtent 2. On les laisse à 2 ? Mon conseil : oui, sinon ceux qui n'attaquent jamais grimpent trop facilement au classement. » (ADR 0272)

Sa réponse :

> « Non 1 coffres quand même au premier
> Oui spécimens plus forts
> Non modifie le concours
> Les événements, on laisse 2. »

« 1 coffres » pouvait se lire 1 ou 10. À la question « Combien de coffres pour le premier : 10, comme aujourd'hui, ou 1 seul ? Sans réponse de ta part, je garde 10. », il a répondu, mot pour mot : « Oui 10 ».

Donc : dix coffres au premier de chaque concours, des Spécimens plus forts, et le concours en cours change tout de suite.

## Décision : les règles

1. **Un concours dure trois jours**, et tous paient. Les thèmes se suivent : meilleur pilleur, meilleur gain de puissance, meilleur tueur.
2. **La saison a son calendrier dans les données** (`packages/data/src/contest.ts`) : les jours d'ouverture, le premier jour sans concours, les thèmes. Le schéma refuse un concours qui finirait avec la saison : son
   coffre ne pourrait plus s'ouvrir.
3. **Une saison neuve a huit concours**, du jour 3 au jour 26 : la page s'ouvre au jour 4, et le dernier coffre a un jour pour s'ouvrir.
4. **La saison en cours, commencée le 22/12/2026, a sa propre grille** (tableau ci-dessous). Une donnée à part, `earlier`, ne vaut que pour les saisons ouvertes avant le 23/12/2026 ; elle s'enlève quand cette saison est finie.
5. **Le concours en cours garde son numéro, son départ, la progression de chacun et ses récompenses.** Il finit le 1er janvier 2027 à 15 h 54 UTC (16 h 54 à Paris) au lieu du 5.
6. **Dix coffres de héros au premier**, puis 8, 7, 6, 5, 4, 3, 2 et 1, à chaque concours. Les autres lots, plus petits, valent à partir du concours suivant.
7. **Les Spécimens pillent plus.** Leur courbe de pillage est la moitié de la première courbe essayée : 7 à 9 fois celle d'avant dans une saison neuve. Dans celle-ci, elle ne change pas jusqu'au jour 10, puis monte à 4 fois au jour 13 et 8 fois au jour 27.
   Ils restent loin des joueurs simulés. Ils remontent aussi au classement Pillards : c'est le même chiffre.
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

La cinquième place était « Cellules filles » à l'étape 1, qui ne savait pas encore compter les victoires. L'étape 2 y met « Meilleur tueur ».

### Une saison neuve

Ouvertures aux jours 3, 6, 9, 12, 15, 18, 21 et 24 ; repos au jour 27. Pilleur, puissance, tueur, pilleur, puissance, tueur, pilleur, puissance.

### Les lots, provisoires

Mesurés avec l'énergie moins chère (voir « Mesures »). Une seule source : `CONTEST.prizes`.

| Rangs   | Coffres de héros      | Heures de production | Accélérateurs | Protéines | Avant             |
| ------- | --------------------- | -------------------- | ------------- | --------- | ----------------- |
| 1       | 10                    | 5                    | 4             | 110       | 8 heures, 10, 300 |
| 2 et 3  | 8 et 7                | 4                    | 2             | 75        | 7 heures, 6, 200  |
| 4 à 10  | 6, 5, 4, 3, 2, 1 et 0 | 4                    | 2             | 45        | 6 heures, 4, 120  |
| 11 à 25 | 0                     | 3                    | 1             | 20        | 4 heures, 2, 60   |
| 26 à 50 | 0                     | 2                    | 1             | 10        | 2 heures, 1, 30   |

Premier de tout pendant une saison neuve : 80 coffres de héros au lieu de 30, 40 heures de production au lieu de 24, et 32 accélérateurs au lieu de 30.

## Le « meilleur tueur » (étape 2, sauvegarde 55)

**Ce qu'il compte : la force détruite dans les cinq plus grosses tueries du concours**, en attaque comme en défense. C'est la force que lisent déjà l'expérience et l'ambre des héros (`defeatedForce`), à la même échelle. Contre un Spécimen, elle dépend des deux
camps : 90 % de sa force au plus, et au plus 15,5 % de la vôtre en attaque, 30 % en défense.

La version d'avant, jamais mise en ligne, comptait les six plus belles victoires, dont une seule contre un humain. Le propriétaire l'a changée deux fois le 30/12/2026.

La première question, mot pour mot : « Au concours « Meilleur tueur », on compte tes six plus belles victoires : es-tu d'accord pour qu'une seule d'entre elles puisse être contre un humain ? » Sa réponse, mot pour mot :

> « Pour les attaques on peut dire 5 plus grosses tueries ? »

Trois points lui ont alors été soumis, mot pour mot, puis « Est-ce que ces trois points te vont ? » :

1. « on compte tes 5 plus grosses tueries du concours, au lieu de 6 ; »
2. « attaque et défense comptent toutes les deux : une attaque que tu repousses peut faire partie des 5 ; »
3. « une seule des 5 peut être contre un humain, pour qu'un complice ne puisse pas t'en offrir plusieurs. »

Sa réponse, mot pour mot :

> « Non humains aussi »

C'est un « non » à la limite d'un seul humain, que portaient la première question et le troisième point : les humains comptent dans les cinq comme les Spécimens, sans nombre maximum, et cette limite est refusée. « Les non-humains aussi » ne répondrait à rien : avec elle, les autres places revenaient déjà aux Spécimens.
Sa réponse est arrivée deux secondes après les trois points : il ne les avait peut-être pas lus. Il lui a donc été redit aussitôt « Compris : les humains comptent aussi, autant que les Spécimens. J'enlève la limite à un seul. », et il ne l'a pas contredit.
Il n'a rien dit des deux premiers points : cinq en tout, attaque et défense ensemble, reste à confirmer.

- **Seuls les combats gagnés comptent** : une attaque réussie, à son retour comme au pillage, ou une attaque repoussée. Ni les proies, ni le Léviathan.
- **Cinq tueries, pas toutes** : le grand pilleur gagne deux fois plus de combats que qui vient deux fois par jour. Si tout comptait, il marquerait 1,8 à 2,5 fois plus que ce joueur ; avec cinq, 1,25 à 1,7 fois. Compter chaque Spécimen une seule fois ne suffit pas : il suffit de changer de cible.
- **Les humains comptent aussi**, avec trois garde-fous :
  - **un même humain compte une seule fois**, sa plus grosse tuerie, en attaque ou en défense ;
  - **un humain ne vaut jamais plus que votre plus grosse tuerie contre un Spécimen**. Sans victoire contre un Spécimen, il vaut donc zéro. Une plus grosse relève les humains déjà battus ;
  - **un ami de la saison ne rapporte rien**, ni à l'attaquant ni au défenseur. Un membre de l'alliance ne s'attaque pas.

**Des complices rapportent beaucoup.** La version A promettait : « J'ajoute une protection pour que deux amis ne puissent pas s'offrir des morts. » Deux amis déclarés ne le peuvent pas. Des complices qui ne se déclarent pas amis le peuvent : les garde-fous réduisent la triche, ils ne la suppriment pas, et
la règle demandée leur laisse plus de place que celle d'une seule victoire humaine. Ce que chacun ajoute au score, s'il offre une belle attaque et une belle défense :

| Règle                                                                    | un complice   | deux          | trois         | cinq           |
| ------------------------------------------------------------------------ | ------------- | ------------- | ------------- | -------------- |
| essayée d'abord : six, chaque humain une fois en attaque, une en défense | 23 à 50 %     | 34 à 102 %    | 40 à 127 %    | 46 à 127 %     |
| essayée ensuite : six, une seule victoire humaine, refusée               | 13 à 25 %     | 13 à 25 %     | 13 à 25 %     | 13 à 25 %      |
| **retenue : cinq, chaque humain une seule fois**                         | **12 à 27 %** | **23 à 54 %** | **31 à 81 %** | **35 à 108 %** |

Ce sont les joueurs de deux et dix visites. Le grand pilleur, déjà premier ou presque, gagne moins : 5 à 11 %, 9 à 27 %, 14 à 40 % et 16 à 47 %. En places et en coffres de héros, au concours 3 d'une saison neuve :

| Complices    | aucun                 | un              | deux             | trois            | cinq             |
| ------------ | --------------------- | --------------- | ---------------- | ---------------- | ---------------- |
| dix visites  | 6e ou 7e, 4,5 coffres | 2e, 6,1 coffres | 1er, 6,7 coffres | 1er, 7,3 coffres | 1er, 7,6 coffres |
| deux visites | 9e, 3,1 coffres       | 6e ou 7e, 4,5   | 3e ou 4e, 6,0    | 3e, 6,4          | 3e, 7,0          |

Aux deux autres concours, en place médiane, un seul complice suffit dans trois cas sur quatre à finir premier ou deuxième : 2e au concours 6, à deux comme à dix visites ; cette saison, 1er à dix visites, 2e ou 3e à deux. Un complice donne 6,9 à 8,1 coffres au lieu de 4,9 à 7,1, deux 7,8 à 8,9, et cinq 8,6 à 9,4. **Avec une seule victoire contre un Spécimen, quatre humains peuvent faire jusqu'à 80 % du score** ; c'est aussi le prix honnête :
qui bat un Spécimen et quatre vrais joueurs plus forts marque autant que s'il avait battu cinq fois ce Spécimen, pas plus.

**Qui n'attaque jamais en profite aussi, et parfois plus.** Il suffit que ses complices viennent se faire repousser. Au récolteur, un complice ajoute 18 à 45 %, deux 34 à 92 %, trois 48 à 123 %, cinq 50 à 135 %. Au concours 3, il reste loin (28e ou 29e au mieux, aucun coffre). Au concours 6, il passe de la 18e place à la 7e
avec un complice, 3e avec deux, 2e avec trois, et de 1,9 coffre à 3,4, 5,7 et 7,1. Cette saison, de la 19e à la 9e, puis 4e ou 5e, puis 2e ou 3e, et de 1,5 coffre à 3,3, 5,1 et 6,1.

**D'où viennent ces chiffres** : d'un calcul sur les combats relevés dans seize mondes joués par des robots, où l'on ajoute des victoires (5 580 en attaque, 3 350 en défense ; au récolteur, seulement celle en défense). Ce ne sont pas des parties jouées avec des complices. Places : médianes ; coffres : moyennes. Le script `cinq.test.ts`, sa sortie `cinq.txt` et le compte des combats `nombre.txt` sont hors du dépôt, dans
`C:/Users/thier/Desktop/origins-27/reports/concours-trois-jours/mesures/complices/`.

**Les Spécimens** suivent leur propre courbe, comptée depuis la veille comme aux autres concours. Calée d'abord sur six victoires, elle a été baissée d'environ un dixième avec cinq, pour que chaque rythme qui attaque garde à peu près ses places et ses coffres (tableau dans le journal d'équilibrage). Qui n'attaque jamais y gagne : deux à dix places, et 1,9 coffre au lieu de 1,1 au concours 6, 1,5 au lieu de 0,9 cette saison. Il reste loin derrière deux visites (4,9 et 6,1). Le nombre de tueries et la courbe sont dans `CONTEST.slain`
(`packages/data/src/contest.ts`). Ce thème n'est pas un classement.

**Ces chiffres datent d'avant la recherche du rang 5 à 10 000 protéines (ADR 0274)** : ils ont été mesurés à 4 000, complices compris. Les parties du code final ont été rejouées avec les deux changements réunis, sur les mêmes huit mondes : rien ne bouge au concours 3 ; au concours 6, chaque rythme garde ses coffres à 0,4 près et sa place médiane à une demi-place près. La courbe reste donc la même.
Le calcul des complices et celui de cette saison n'ont pas été refaits.

**La sauvegarde passe à la version 55** : le concours garde `wins`, au plus cinq victoires contre des Spécimens et cinq humains, vidés à chaque concours (`contest-wins.ts`, `save-contest.ts`). Un humain y est écrit par sa place et sa date d'arrivée, sans dire si c'était en attaque ou en défense. Sa force y est gardée entière ;
la limite s'applique au calcul. Un autre thème n'écrit rien. Une partie 54 se relit sans rien perdre. Un site resté ouvert dans la version 54 ne sait pas lire la 55 : il affiche « rechargez ».

**L'heure limite : en ligne avant le 7 janvier 2027 à 15 h 54 UTC.** Le thème d'un concours ouvert ne change jamais : son départ est compté dans l'ancien thème, et la progression serait fausse. Si la version risque de sortir après, on remet
`"troops"` à la cinquième place du bloc `earlier` **avant** de la mettre en ligne, et on change avec elle, liste vérifiée en essayant ce repli :

- la note `bestSlayer`, retirée partout : `packages/data/src/updates.ts`, ses textes FR et EN (`i18n/{fr,en}/updates.ts`), ses chiffres (`slainFrom`, `slainTo`, `slainWins`, `packages/client/src/game/updates.ts`), et son essai « la note du meilleur tueur dit quand il
  commence et finit… » (`updates.test.ts`) ;
- dans `contest-switch.test.ts`, la liste des thèmes de « jusqu'à la fin de la saison : sept concours, puis deux jours de repos » : `"troops"` en cinquième ;
- l'essai « la cinquième place de cette saison est le meilleur tueur… », remplacé par l'ancien, « en attendant le calcul du tueur, la cinquième place de cette saison compte et paie » (il est dans `578d8be8`) ;
- l'essai « une troupe rentrée avant la fin compte… », passé sur `NEXT_SEASON` et le concours 5. Il y réussit ; laissé sur la saison en cours, il échoue.

Le reste peut sortir : une saison neuve ouvre son premier « meilleur tueur » au jour 9.

## Si la mise en ligne passe le 1er janvier à 15 h 54 UTC

L'heure qui compte est celle où le jeu est en ligne, pas celle du push : si elle risque de passer le 1er janvier à 15 h 54 UTC, on change la grille **avant** de pousser. Sinon, le concours en cours finirait à la visite de chacun, avec des
progrès faits après l'heure. Le repli remplace trois lignes du bloc `earlier`, **dans cette même mise en ligne**, elle-même faite avant le 4 janvier à 15 h 54 UTC. **Une fois la grille ci-dessus en ligne, même en retard, on ne met plus
le repli** : qui est déjà au concours suivant reviendrait au précédent, et serait payé deux fois.

- `openings: [1, 8, 14, 17, 20, 23]` ;
- `themes: ["power", "troops", "loot", "power", "troops", "loot"]` ;
- `loot: [[1, 0], [4, 300], [9, 2000], [13, 5000], [19, 75000], [27, 225000]]`.

Le concours en cours finirait le 4 janvier. La note de nouveautés dirait 4 au lieu de 1 (`contestEndDay`, et « er » dans le texte français). Un test vérifie que le schéma accepte cette grille.
Changent avec elle les essais qui figent ces dates : `contest-switch.test.ts`, `router-contest.test.ts` (« les concours de trois jours, par le serveur ») et `updates.test.ts` (« la note des trois jours »), qui attend « er » après le jour.

## Parties en cours (C-16)

- La sauvegarde passe de 52 à 54 en une fois : la 53, celle du concours, garde la même forme ; la 54 compte l'énergie en demi-points (ADR 0272). Un site resté ouvert dirait les anciennes dates, il affiche « rechargez ».
- Qui s'absente jusqu'au 6 janvier est jugé à son retour, sur sa progression du 1er janvier à 15 h 54 UTC. Les Spécimens comptent jusqu'au dernier jour du concours, les autres joueurs jusqu'à leur dernière visite avant sa fin (ADR 0261).
  Deux joueurs peuvent donc encore se croire premiers et gagner chacun dix coffres. C'était déjà accepté ; cela peut maintenant arriver à huit concours payés par saison, au lieu de trois.
- La base ne change pas : `montrer_vitrine` range déjà tout numéro qui monte.
- **Pas de retour en arrière** une fois en ligne : la version d'avant refuserait la nouvelle sauvegarde. Un défaut se répare par une version de plus.
- **Injuste pour qui comptait sur le 5 janvier** : la note de nouveautés le dit, on ne peut pas l'éviter.

**Empreintes refaites.** Presque toutes celles de `births.test.ts` changent. Comparées champ par champ avec le code d'avant, les 193 parties du test ne diffèrent que par le concours (son numéro et son départ) et par ses fins dans les
événements ; ressources, troupes, coffres et naissances sont identiques.

**À l'étape 2, neuf empreintes changent encore**, pour deux raisons, vérifiées en neutralisant chacune :

- **la vingt-troisième partie tirée au sort** (`12d1d06c 5626d39e 2993` avant), dans son état : elle gagne un combat pendant un « meilleur tueur », et la partie garde maintenant `wins`. Sans `wins`, l'ancienne empreinte revient ;
- **huit autres**, dans leurs événements : un « meilleur tueur » y finit, et les Spécimens y ont maintenant des points, donc le rang annoncé change. Avec des Spécimens à zéro, les huit anciennes empreintes reviennent.

Avec les deux, les neuf reviennent : rien d'autre ne bouge. Passer de six à cinq, écrire l'humain sans son côté et baisser la courbe n'en changent aucune. Le numéro de la sauvegarde n'y est pour rien, l'essai le retire avant de comparer.

## Le détour de la zone (ADR 0243)

Redescendre avant l'ouverture d'un concours de **puissance**, puis remonter, ajoute 100 points par zone (ADR 0243, ADR 0259). Ce détour servait une fois par saison. Il sert maintenant trois fois dans une saison neuve, aux jours 6, 15 et 24,
et deux fois encore dans celle-ci, aux jours 14 et 23.

Mesuré sur 48 mondes d'une saison neuve, avec 100, 200 puis 300 points : le dixième gagne au moins une place dans 13, 10 et 22 mondes, deux au plus, soit un ou deux coffres de héros. Au pillage, il n'apporte presque rien : les Spécimens des
zones plus basses sont déjà à portée.

L'étude conseille de le fermer, en comptant la zone la plus haute atteinte. **Il n'est pas fermé ici : ce n'est pas tranché.**

## Mesure d'usage (C-17)

`heroMeasure.ts` compte, pour chaque thème, les concours finis avec au moins un point : `contest:power`, `contest:troops`, `contest:loot` et `contest:slain`, en totaux par saison, sans le joueur. À lire avec `contest:opened` et
`chests:contest` (ADR 0259) : ils disent quel thème attire. Aucune migration : la base prend tout nom de cette forme.

`slain:human` ajoute, pour chaque premier du « meilleur tueur », ce que les humains ajoutent à son score, en pourcentage de ce score. Un premier qui ne leur doit rien compte pour zéro. La moyenne est `quantite` divisée par `nombre`. Elle
dira quelle place prennent les combats entre humains, complices compris ; elle ne peut pas dépasser 80 % : quatre humains au plus fort de la limite, et la tuerie contre un Spécimen qui la fixe. Une moyenne haute, avec peu d'humains actifs, dit qu'il faut regarder de près. Une seule mesure, parce
que la base en accepte quarante par ordre et que la liste en compte maintenant quarante.

## Mesures

Dans le journal d'équilibrage, à la même date.

**Le concours et l'énergie moins chère (ADR 0272) sortent ensemble.** Seul, avec ces lots, en saison neuve, le grand pilleur sort des eaux au jour 22 dans deux des huit mondes de la CI, pour un permis ; sur 88 mondes, il sort trop tôt
dans 18, et huit mondes au hasard cassent une borne dans 74 % des cas (57 à 87).

**Repli si l'énergie tarde**, à sortir avec le concours seul : 2, 2, 1, 1 et 1 heures de production, et un accélérateur à chaque rang payé. Les bornes de la CI sont alors tenues de justesse, et huit mondes au hasard en cassent une dans
61 % des cas (41 à 78). C'est joué avec deux robots seulement, dix visites et grand pilleur : relancer `pnpm test:mondes` avant de sortir ce repli.

**Avec les deux et ces lots, la marge est mince** : huit mondes au hasard cassent une borne dans 32 % des cas, sur 176 mondes, contre 22 % avant ; 14 % sur les 88 premiers, 49 % sur les 88 autres. Si la CI le montre, on change les lots,
jamais la borne.

## À confirmer par le propriétaire

- Les lots hors coffres de héros (tableau), provisoires.
- La grille : huit concours du jour 3 au jour 26 pour une saison neuve ; six et deux jours de repos pour celle-ci, avec « Meilleur tueur » à la cinquième place.
- Le concours en cours fini le 1er janvier, avec ses récompenses d'avant.
- De combien les Spécimens pillent plus : 7 à 9 fois plus qu'avant dans une saison neuve, et qu'ils remontent aussi au classement Pillards. **Y perd : qui ne vient qu'une fois par jour**, environ 3 coffres de concours par saison au lieu
  de 10. Il gagnait faute d'adversaires.
- Un Spécimen compté depuis la veille du concours (règle 8) : sans cela, il reste à zéro tout le premier jour.
- Ce que compte le « meilleur tueur » : « La force que vous détruisez dans vos 5 plus grosses tueries, en attaque comme en défense. » Donc cinq en tout, et non cinq en attaque et cinq en défense.
- **Les trois garde-fous sur les humains** : un même humain compte une seule fois, jamais plus que votre plus grosse tuerie contre un Spécimen, et un ami de la saison ne compte pas. À deux ou dix visites, un complice caché rapporte encore 12 à 27 %, deux 23 à 54 %, cinq 35 à 108 % ; à qui n'attaque jamais, 18 à 45 %, 34 à 92 % et 50 à 135 %. La limite d'une seule victoire humaine, qui ramenait tout à
  13 à 25 %, a été essayée puis refusée (« Non humains aussi »).
- Aucun gain sans un seul point.
- Les noms : « Meilleur pilleur », « Meilleur gain de puissance », « Meilleur tueur », et « Concours » au lieu de « Concours de la semaine ».
- L'icône du « meilleur tueur » : un crâne, celle des Duels disant autre chose. Une cellule brisée a été essayée ; à 20 px, elle se brouillait.
- Le détour de la zone (ADR 0243, ADR 0259) : 100 à 300 points à chaque concours de puissance, trois fois par saison au lieu d'une, soit un ou deux coffres de héros au dixième. Le laisser, ou le fermer dans une version suivante ? L'étude
  conseille de le fermer.
