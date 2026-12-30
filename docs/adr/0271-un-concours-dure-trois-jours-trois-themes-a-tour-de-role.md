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

**Ce qu'il compte : la force détruite dans les six plus belles victoires du concours**, en attaque comme en défense. C'est la force que lisent déjà l'expérience et l'ambre des héros (`defeatedForce`), à la même échelle. Contre un Spécimen, elle dépend des deux
camps : 90 % de sa force au plus, et au plus 15,5 % de la vôtre en attaque, 30 % en défense.

- **Seuls les combats gagnés comptent** : une attaque réussie, à son retour comme au pillage, ou une attaque repoussée. Ni les proies, ni le Léviathan.
- **Six victoires, pas toutes** : à douze attaques par jour, tout compter donnerait trois à quatre fois plus qu'à deux ; avec six, 1,4 à 2,3 fois. Compter chaque Spécimen une seule fois ne suffit pas : il suffit de changer de cible.
- **Une seule victoire contre un humain compte**, la plus belle, en attaque ou en défense (`humanWins`). Cinq places sur six reviennent donc aux Spécimens.
- **Un humain ne vaut jamais plus que la meilleure victoire du concours contre un Spécimen.** Sans victoire contre un Spécimen, il vaut donc zéro. Une plus belle victoire relève l'humain déjà battu.
- **Un ami ne rapporte rien**, ni à l'attaquant ni au défenseur. Un membre de l'alliance ne s'attaque pas.

Ces deux limites tiennent la promesse faite avec la version A : « J'ajoute une protection pour que deux amis ne puissent pas s'offrir des morts. » **Elles réduisent la triche, elles ne la suppriment pas.** Ce qu'un complice
non déclaré ami ajoute au score d'un joueur à dix visites, sur huit ou seize mondes selon les jours :

| Règle                                                                | un complice   | deux complices | six complices |
| -------------------------------------------------------------------- | ------------- | -------------- | ------------- |
| essayée d'abord : chaque humain, une fois en attaque, une en défense | 23 à 50 %     | 34 à 102 %     | 46 à 127 %    |
| **retenue : une seule victoire humaine**                             | **15 à 28 %** | **15 à 28 %**  | **15 à 28 %** |

Un complice rapporte donc autant qu'une belle victoire honnête contre un humain, et en ajouter d'autres ne sert à rien. Le joueur aidé garde un avantage sur qui ne bat aucun humain.

**Le prix de cette règle** : battre un vrai joueur bien plus fort ne rapporte pas plus que battre un gros Spécimen, et une deuxième victoire contre un humain ne compte pas. Un joueur honnête qui n'attaque que des humains marque moins qu'avec la règle
essayée d'abord : 14 à 28 % de moins si toutes ces victoires sont belles, 1 à 24 % si elles sont ordinaires. Et 6 à 55 % de moins que s'il attaquait des Spécimens.

**D'où viennent ces chiffres** : d'un calcul sur les combats relevés dans seize mondes joués par des robots, où l'on ajoute ou remplace des victoires. Un seul bloc n'en prend que huit, aux jours 12 à 14 : c'est de lui que vient le 28 % de la règle retenue. Sur les seize, elle donne 15 à 25 %. Ce ne sont pas des parties jouées avec des complices. Les scripts et leurs sorties sont hors du dépôt, dans
`C:/Users/thier/Desktop/origins-27/reports/concours-trois-jours/mesures/complices/`.

**Les Spécimens** suivent leur propre courbe, comptée depuis la veille comme aux autres concours. Les deux nombres de victoires et la courbe sont dans `CONTEST.slain` (`packages/data/src/contest.ts`). Ce thème n'est pas un classement.

**La sauvegarde passe à la version 55** : le concours garde `wins`, au plus six victoires contre des Spécimens et `humanWins` contre des humains, vidées à chaque concours (`contest-wins.ts`, `save-contest.ts`). La force de l'humain y est gardée entière ;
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

Avec les deux, les neuf reviennent : rien d'autre ne bouge. Le numéro de la sauvegarde n'y est pour rien, l'essai le retire avant de comparer.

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
dira quelle place prennent les combats entre humains, complices compris ; elle ne peut pas dépasser 50 %. Une seule mesure, parce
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
- Ce que compte le « meilleur tueur » : « La force que vous détruisez dans vos 6 plus belles victoires, en attaque comme en défense. » Donc six victoires et non toutes, et **une seule victoire contre un humain**, qui ne vaut jamais plus que la meilleure contre un
  Spécimen. Un complice caché rapporte encore 15 à 28 % (15 à 25 % sur seize mondes, 28 % sur huit), autant qu'une victoire honnête ; en contrepartie, chasser les vrais joueurs ne paie qu'une fois. Changer ce nombre se fait dans `CONTEST.slain.humanWins`, et dans la phrase du « ? » qui le dit.
- Aucun gain sans un seul point.
- Les noms : « Meilleur pilleur », « Meilleur gain de puissance », « Meilleur tueur », et « Concours » au lieu de « Concours de la semaine ».
- L'icône du « meilleur tueur » : un crâne, celle des Duels disant autre chose. Une cellule brisée a été essayée ; à 20 px, elle se brouillait.
- Le détour de la zone (ADR 0243, ADR 0259) : 100 à 300 points à chaque concours de puissance, trois fois par saison au lieu d'une, soit un ou deux coffres de héros au dixième. Le laisser, ou le fermer dans une version suivante ? L'étude
  conseille de le fermer.
