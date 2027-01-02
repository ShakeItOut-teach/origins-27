# Journal d'équilibrage

Une entrée par changement : intention, changement, mesure avant, mesure après.

**Un défaut des mesures du 24/11 au 28/12/2026.** Jusqu'au 28/12/2026, le joueur simulé au rythme humain (`simulateHuman`) réglait
sa nuit à 23 h UTC, soit 15 h à son heure. Elle ne couvrait aucune minute de son sommeil, puis 30 minutes avec la nuit de 8 h 30
(ADR 0240). Tous les tableaux de ces dates qui viennent de lui portent ce défaut. Ils restent tels quels ; ils se comparent entre
eux, pas avec ceux d'après. La mesure refaite est à l'entrée « La nuit du robot couvre son sommeil », du 28/12/2026.

## 2026-11-23 — Premiers chiffres des paliers 0 à 2

**Intention :** palier 1 au premier toucher ; palier 2 en quelques minutes pour un joueur
appliqué, moins d'un quart d'heure pour un joueur qui ne touche presque pas.

**Changement :** valeurs de départ dans `packages/data/src/balance.ts` (toucher 1 sucre,
centrale 10 sucres / 5 s, réserve 60 / 45 s, cils 150 / 90 s, fabrique 120 / 60 s).

**Mesure avant :** aucune (première version).

**Mesure après :** pas encore mesuré. Les robots joueurs (phase 6 du plan) donneront les temps
réels ; ces chiffres sont une estimation à la main.

## 2026-11-23 — Première mesure par les robots

**Intention :** inchangée.

**Changement :** aucun chiffre modifié ; ajout des robots joueurs et des cibles en tests
(`packages/bots/src/cibles.test.ts`).

**Mesure (graine 1) :**

| Robot    | Palier 1 | Palier 2 et mutation | Plus longue attente sans rien à faire |
| -------- | -------- | -------------------- | ------------------------------------- |
| appliqué | 0 s      | 2 min 57             | 32 s                                  |
| débutant | 0 s      | 4 min 16             | 0 s                                   |
| absent   | 0 s      | au retour, 8 h après | 15 s                                  |

**Lecture :** la conception supposait 10 à 15 minutes pour le palier 2. La mesure donne 3 à
4 minutes. On garde les chiffres : une première récompense forte en moins de 5 minutes sert
mieux l'entrée dans le jeu. Cibles retenues : appliqué 2 à 6 min, débutant moins de 10 min.

## 2026-11-23 — Le palier 1 s'ouvre au dixième toucher

**Intention :** laisser le joueur sentir le geste de base avant de lui montrer autre chose,
et faire coïncider l'arrivée des emplacements avec le moment où il peut payer la centrale.

**Changement :** condition du palier 1 passée de 1 à 10 récoltes.

**Mesure avant :** palier 1 au premier toucher ; la note de déblocage coupait le tout premier geste.

**Mesure après :** palier 1 en 4 s (appliqué) à 10 s (débutant) ; cible « moins de 15 s ».

## 2026-11-23 — Palier 3 : premiers chiffres de la carte

**Ce qui est posé.** Énergie : 10 points, 1 point toutes les 20 minutes. Trois bandes de
distance : 30 s / 3 min / 10 min, pour 1 / 2 / 3 points d'énergie. Butin : 60 / 150 / 400
sucres ou 20 / 50 / 120 briques. Un lieu se regarnit en 2 / 10 / 30 minutes.

**Mesure avec les chiffres de la conception** (lieux surtout en sucre, le plus proche en
sucre) : la réserve est déjà pleine de sucre quand le filament revient, parce que toucher la
cellule en rapporte beaucoup. Sur 5 expéditions, 240 à 390 unités de butin perdues, soit la
plus grande partie.

**Changements.**

- Le lieu le plus proche donne des **briques** (c'est ce qui manque à ce stade), et un lieu sur
  deux environ donne des briques au lieu d'un sur trois. Un amas de sucre reste toujours visible.
- Briques des bandes moyenne et lointaine ramenées à 50 et 120 : 120 tient dans la réserve de
  base (100) dès la première amélioration de la Réserve.
- La fiche d'un lieu prévient quand le butin ne tiendra pas dans la réserve.

**Mesure après** (8 graines, 5 expéditions revenues) :

| Robot                                     | Première expédition       | 5 expéditions       | Butin perdu           |
| ----------------------------------------- | ------------------------- | ------------------- | --------------------- |
| Appliqué, soigneux                        | à l'ouverture de la carte | 5 à 15 min de carte | presque rien          |
| Débutant, envoie sans regarder la réserve | à l'ouverture de la carte | environ 5 min       | la plus grande partie |

**Reste à surveiller.** Le débutant perd encore l'essentiel de son butin en sucre : toucher la
cellule remplit la réserve trop vite par rapport à ce qu'elle contient. L'avertissement dans la
fiche aide, mais la vraie réponse est sans doute de rendre le toucher moins rentable une fois la
carte ouverte, ou d'agrandir la réserve de base. À décider avec le propriétaire avant le palier 4.

## 2026-11-23 — Décision du propriétaire : la réserve se paie

La réserve de base n'est **pas** agrandie. Si le butin déborde, c'est au joueur d'améliorer la
Réserve, en payant : « c'est comme ça que ça fonctionne ». Aucun chiffre ne change.

Ce qui change, c'est que le jeu le dit :

- la fiche d'un lieu prévient avant l'envoi et nomme la solution (« Améliorez la Réserve ») ;
- au retour, si du butin est perdu, une étiquette annonce combien et pourquoi.

Repère : passer la Réserve au niveau 2 coûte 96 sucres et 30 briques, soit deux expéditions
proches ; elle passe alors de 200 à 320 places.

## 2026-11-24 — Palier 4 : premiers chiffres des troupes et de la chasse

**Ce qui est posé.** Pouponnière : 10 cellules filles, +5 par niveau. Cellules : chasseuse
30 sucres ; cuirassée 20 sucres + 10 briques ; rapide 25 sucres + 5 briques ; 20 secondes
chacune. Proies : force 6 / 15 / 35, pour 5 / 15 / 40 protéines, en 1 / 3 / 10 minutes et
1 / 2 / 3 points d'énergie. Fenêtre du toucher : 8 secondes. Mutations suivantes : 20, 50,
puis 100 protéines.

**Mesure avec les chiffres de la conception** (Pouponnière à 200 sucres, 60 briques, 2 minutes) :
le palier 4 s'ouvre au retour de la cinquième expédition, c'est-à-dire quand l'énergie est
presque vide. Le robot appliqué attendait 15 à 20 minutes avant de pouvoir envoyer sa première
chasse : la nouveauté s'ouvrait sans qu'on puisse y toucher.

**Changements.**

- **Chaque nouveau palier remplit la jauge d'énergie.** C'est une règle nouvelle, pas un chiffre :
  elle vaut pour tous les paliers à venir.
- Pouponnière ramenée à 150 sucres, 40 briques, 90 secondes.

**Mesure après** (8 graines) :

| Robot                             | Première chasse                    | Première victoire                          | Deuxième mutation |
| --------------------------------- | ---------------------------------- | ------------------------------------------ | ----------------- |
| Appliqué, touche la proie         | 3 min 30 à 5 min après l'ouverture | environ 1 minute plus tard, aucune défaite | 30 min à 1 h 20   |
| Débutant, ne touche jamais        | 3 à 6 min                          | parfois après une ou deux défaites         | 20 min à 1 h 30   |
| Absent (2 minutes toutes les 8 h) | le deuxième jour                   | le deuxième jour                           | pas en 48 h       |

Aucune chasse n'a laissé un robot sans cellule fille (minimum observé : 5).

**Reste à surveiller.**

- Une fois l'énergie vide, il ne reste qu'à attendre (jusqu'à 19 minutes mesurées pour le robot
  appliqué). C'est la fin naturelle d'une session, voulue par la conception, mais rien ne le
  dit au joueur : il faudra un mot à l'écran (« revenez dans 20 minutes »).
- Le joueur qui ne passe que deux minutes toutes les 8 heures avance très lentement. Ce n'est
  sans doute pas un vrai profil ; à revoir avec des données de vrais joueurs.
- Débutant et appliqué atteignent la deuxième mutation en des temps voisins : le toucher évite
  les défaites, mais ne fait pas gagner beaucoup de temps. À surveiller si l'on veut que la
  présence soit mieux récompensée.

## 2026-11-24 — Chasse sans toucher, quêtes du jour et coffres

**Chasse sans toucher (décision du propriétaire : « un peu plus de défaites, mais marginal »).**
Laisser le sort décider coûte 10 points de chance (50 % annoncés deviennent 40 %). La fiche de la
proie affiche ce chiffre-là, puisque c'est celui qui vaut si on ne fait rien.

**Quêtes du jour.** Trois quêtes et un défi par jour de saison, tirés au hasard d'après la graine
du joueur et le jour : différents pour chacun, sans rotation, jamais ceux de la veille. Douze
quêtes ordinaires et cinq défis au départ ; l'objectif chiffré est lui aussi tiré dans une
fourchette. Une quête impossible ce jour-là (Réserve au maximum, plus de mutation à prendre)
n'est jamais proposée.

**Coffres.** Quête ordinaire : une récompense parmi 80 sucres, 40 briques, 6 protéines ou
2 points d'énergie. Défi : deux récompenses parmi 200 sucres, 100 briques, 15 protéines ou
4 points d'énergie. Un coffre est un cadeau : son contenu entre même réserve pleine. Un coffre
gagné mais pas ouvert s'ouvre tout seul à minuit.

**Mesure** (8 graines, 6 premières heures) : le robot appliqué ouvre au moins deux coffres, le
débutant au moins un, et le défi n'est pas réussi par tous les débutants.

**À faire quand les rivaux existeront (palier 5).** Ajouter des défis contre d'autres joueurs à
la même liste : c'est prévu par la structure, il suffit d'une ligne par défi.

**Reste à surveiller.** 6 protéines par coffre ordinaire, c'est un tiers de la première mutation
payante : à vérifier que les coffres ne remplacent pas la chasse.

## 2026-11-24 — Palier 5 : premiers chiffres des rivaux

**Décidé par l'agent en l'absence du propriétaire** (voir la conception du palier 5). Tout est à relire.

**Ce qui est posé.** Six voisins simulés par joueur. Garde d'un rival moyen : 8 le premier jour,
+4 par jour de saison ; force d'attaque : 5, +3 par jour ; butin : 120 sucres (+40 par jour),
60 briques (+20), 6 protéines (+2). Chaque rival vaut entre 70 % et 130 % de ces valeurs.
Attaquer : 2 points d'énergie, 4 ou 8 minutes aller-retour, toucher ajoute 15 points de chance,
chaque survivante rapporte l'équivalent de 40 sucres, le rival se referme 6 heures.
Espionner : 1 point d'énergie, valable 2 heures. Paroi : 180 sucres, 80 briques, 2 minutes,
+4 de défense par niveau. Attaques subies : protection de 12 heures à l'arrivée, puis une
attaque toutes les 5 à 11 heures ; une attaque qui passe prend 20 % du sucre et des briques
et 20 % des cellules à la maison, puis protège 8 heures.

**Règle corrigée au passage.** Un palier soumis à un jour de saison s'ouvre désormais à minuit
pile, pas « au retour du joueur » : c'était un défaut, révélé par les tests du palier 5.

**Mesure** (robots, trois jours de jeu) :

| Robot    | Palier 5                   | Première attaque | Attaques gagnées / perdues en 48 h | Attaques subies : repoussées / passées |
| -------- | -------------------------- | ---------------- | ---------------------------------- | -------------------------------------- |
| Appliqué | première seconde du jour 2 | aussitôt         | 1 à 3 / 0 à 1                      | 1 à 2 / 1 à 2                          |
| Débutant | première seconde du jour 2 | aussitôt         | 1 à 2 / 0 à 2                      | 1 à 2 / 1 à 2                          |

**Reste à surveiller.**

- Les robots attaquent peu (une à trois fois en deux jours) : leurs cellules sont presque
  toujours en chasse, et un rival pillé se referme six heures. À voir avec de vrais joueurs
  si les rivaux pèsent assez dans une journée.
- Les protéines s'accumulent vite (plus de 1 000 en trois jours pour un robot qui chasse sans
  arrêt) alors que les six mutations coûtent 370 au total. Il manque une dépense de fin de
  parcours pour les protéines.
- La garde des rivaux grandit de 4 par jour : au jour 20, un rival moyen a une garde de 84,
  hors de portée d'une Pouponnière de niveau 5 (30 cellules, 60 de force au mieux). C'est
  voulu comme plafond provisoire, mais il faudra des troupes plus fortes ou des alliés avant.

## 2026-11-24 — Les rivaux, revus pour le pillage (décisions du propriétaire)

Le propriétaire veut que le jeu soit aimé pour ses combats entre joueurs. Les règles changent :

| Réglage                            | Avant                        | Après                                              |
| ---------------------------------- | ---------------------------- | -------------------------------------------------- |
| Garde d'un rival                   | 8 + 4 par jour               | 6 + 2 par jour                                     |
| Attaque d'un rival                 | 5 + 3 par jour               | 4 + 2 par jour                                     |
| Butin en sucre d'un rival          | 120 + 40 par jour            | 150 + 60 par jour                                  |
| Butin en briques                   | 60 + 20 par jour             | 80 + 30 par jour                                   |
| Protéines d'un rival               | 6 + 2 (tout)                 | 40 + 15 de réserve, dont 20 % au plus à prendre    |
| Charge d'une cellule               | 40                           | 50                                                 |
| Rival fermé après un pillage       | 6 h                          | 2 h                                                |
| Protection après une attaque subie | 8 h                          | 1 h                                                |
| Ce que prend une attaque subie     | 20 % du sucre et des briques | tout ce que les survivantes de l'attaquant portent |
| Protéines volées chez le joueur    | jamais                       | en dernier, 20 % au plus                           |
| Attaquer quand on est protégé      | sans effet                   | fait tomber la protection                          |
| Mode absent                        | n'existait pas               | 3 jours de protection, puis 1 jour d'attente       |

Au jour 27, un rival moyen a 58 de garde (41 à 75 selon son tempérament) : trente cellules du
bon type en valent 60. Avant, il en avait 112.

Mesure (robot appliqué, 3 jours, graine 1) : 3 attaques envoyées avant, 74 après (54 gagnées,
20 perdues), une fois que le robot garde 2 points d'énergie pour attaquer.

Le toucher devient une bulle de protéines : deux bulles par combat, visibles 1,8 seconde
chacune, qui filent du centre vers le bord de l'écran. En attraper une ajoute 15 points de chance.

Reste à régler : la réserve plafonne le butin (le robot perd encore une part de ce qu'il
rapporte), donc piller ne rend pas encore plus riche que produire.

Ajout du même jour : bouclier de nuit de 8 heures par jour (heure choisie par le joueur,
modifiable une fois par 24 heures). Un joueur est donc exposé au plus 16 heures par jour.

Ajout du même jour : la protection de 12 heures à l'arrivée est remplacée par une protection
du nouveau joueur jusqu'au palier 6, perdue à sa première attaque envoyée.

## 2026-11-24 — Palier 6 : premiers chiffres de la grande carte

| Réglage                         | Valeur                                    |
| ------------------------------- | ----------------------------------------- |
| Portée                          | 3 cases dans chaque direction (48 cibles) |
| Durée                           | 4 minutes d'aller-retour par pas          |
| Supplément de butin             | +15 % par pas au-delà de deux             |
| Fin de la protection du nouveau | à l'entrée au palier 6                    |

Le classement, les ligues et la Gazette passent au palier 7 (5 combats contre des rivaux,
jour 4). À surveiller : avec 48 cibles, le joueur trouve toujours un organisme faible ; il
faudra peut-être que les plus riches soient aussi les mieux gardés.

## 2026-11-24 — Palier 6 refait : l'océan

La carte en grille (portée 3 cases, +15 % de butin par pas) est retirée. Premiers chiffres de
l'océan :

| Réglage                   | Valeur                                                   |
| ------------------------- | -------------------------------------------------------- |
| Rayon du monde            | 124 cases ; terre ferme : 20 cases                       |
| Ouverture des zones       | jours 1, 6, 12, 18                                       |
| Places par zone           | 500, 450, 380, 300                                       |
| Richesse par zone         | 100 %, 140 %, 190 %, 250 %                               |
| Garde des rivaux par zone | 100 %, 130 %, 170 %, 220 %                               |
| Chargement (abysses)      | 300 sucres, 100 briques ou 20 protéines, pour 2 énergies |
| Gisement neuf             | 12 chargements, vidé par les autres en 3 à 8 heures      |
| Trajet vers un gisement   | 12 s par case, aller simple ; 1 minute au moins          |
| Trajet d'attaque          | 4 minutes par tranche de 8 cases                         |
| Remonter                  | 300/150/40, puis 450/300/90, puis 600/450/160            |

À surveiller : la garde des rivaux près de la surface dépasse ce que 35 cellules de rang 1
peuvent battre. C'est voulu : les troupes de rang supérieur arrivent aux paliers suivants.

## 2026-11-24 — Palier 7 : premiers chiffres

| Réglage                         | Valeur                                                                       |
| ------------------------------- | ---------------------------------------------------------------------------- |
| Condition                       | 3 combats contre des rivaux (au lieu de 5), jour 4                           |
| Puissance                       | 20 par niveau d'organite, 30 par mutation, 100 par zone, 8 par cellule fille |
| Puissance d'un organisme simulé | (150 + 60 par jour) × tempérament, +15 % par zone                            |
| Ligues                          | 1 %, 5 %, 15 %, 35 %, 65 %, le reste                                         |
| Récompense de minuit            | 100/50/10 × 300 %, 200 %, 150 %, 110 %, 80 %, 50 %                           |
| Prédateurs (abysses)            | force 12, 25, 45 pour 20, 45, 90 protéines                                   |

Mesure à l'écran, jour 7, une cellule de 10 niveaux d'organites et 20 cellules filles :
puissance 410 avec 5 par cellule fille, rang 435 sur 500, et 496 sur 500 au classement des
troupes. Passé à 8 par cellule fille pour que les troupes pèsent. À reprendre après une
saison jouée par les robots.

## 2026-11-24 — Entretien des troupes, fin du plafond

| Réglage                   | Avant                              | Après                                                              |
| ------------------------- | ---------------------------------- | ------------------------------------------------------------------ |
| Nombre de cellules filles | 10 au niveau 1, +5 par niveau (35) | sans plafond                                                       |
| Effet du Centrosome       | place pour les cellules filles     | naissances 25 % plus rapides par niveau                            |
| Entretien                 | aucun                              | 0,015 sucre par seconde et par cellule                             |
| Famine                    | —                                  | réserve vide : 10 % des cellules à la maison meurent chaque minute |

Mesure à l'écran : 50 cellules filles avec une Centrale de niveau 1 donnent −0,2 sucre par
seconde, et une puissance de 900 qui place le joueur premier du classement au jour 7. Les
organismes simulés sont donc trop faibles face à une armée sans plafond : à reprendre.

## 2026-11-24 — Forces relevées après la fin du plafond

Une Centrale nourrit 33 cellules filles par niveau, soit 166 au niveau 5. Les forces étaient
réglées pour 35 au plus.

| Réglage                     | Avant             | Après             |
| --------------------------- | ----------------- | ----------------- |
| Garde d'un rival moyen      | 6 + 2 par jour    | 12 + 7 par jour   |
| Attaque d'un rival moyen    | 4 + 2 par jour    | 8 + 5 par jour    |
| Proies (force)              | 6, 15, 35         | 6, 25, 70         |
| Proies (protéines)          | 5, 15, 40         | 5, 25, 70         |
| Prédateurs (force, abysses) | 12, 25, 45        | 30, 80, 180       |
| Prédateurs (protéines)      | 20, 45, 90        | 30, 90, 220       |
| Puissance par cellule fille | 8                 | 5                 |
| Puissance d'un organisme    | 150 + 60 par jour | 200 + 60 par jour |

Ce que cela donne, garde d'un rival moyen des abysses : 19 au jour 2, 54 au jour 7, 131 au
jour 18, 194 au jour 27 ; multipliée par 1,3 à 2,2 en remontant. Vérifié par test : 35
cellules ne battent plus un rival moyen du jour 7 une fois sur deux ; 20 cellules du bon type
suffisent le jour de l'ouverture ; une armée de 166 garde plus d'une chance sur deux au
jour 18 dans les abysses, et entre 25 et 50 % contre un rival moyen de la zone éclairée au
dernier jour. La première proie n'a pas changé : le débutant gagne toujours sa première
chasse. Le butin des rivaux n'a pas été relevé : la réserve ne pourrait pas le contenir.

## 2026-11-24 — Palier 8 : premiers chiffres

| Réglage                       | Valeur                                                                                                           |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Cellule de rang 2             | 2 gènes de sa famille ; entretien double ; 50 à 60 s                                                             |
| Venimeuse                     | attaque 4 ; 90 sucres, 30 briques, 4 protéines                                                                   |
| Gardienne                     | attaque 2, défense 5 ; 60 sucres, 60 briques, 4 protéines                                                        |
| Éclaireuse                    | attaque 3, charge 2 ; 80 sucres, 30 briques, 4 protéines                                                         |
| Porteuse                      | défense 2, charge 6 ; 70 sucres, 50 briques, 2 protéines                                                         |
| Lignée                        | 3 gènes : +20 % sucre, +20 % attaque, −25 % trajets, +30 % défense                                               |
| Nouveaux gènes                | +25 % protéines de chasse, +30 % charge, −25 % temps de naissance, −20 % trajets, +25 % défense, −15 % entretien |
| Puissance d'une cellule fille | 5 × la moyenne de son attaque et de sa défense                                                                   |

À entretien égal (une Centrale de niveau 5 nourrit 166 parts), 83 venimeuses frappent pour
332 là où 166 cellules de rang 1 frappent pour 166 : la force des armées double au palier 8.
Les rivaux n'ont pas été relevés pour autant ; à surveiller.

## 2026-11-24 — Ouvertures à date fixe, organites, évolutions

| Réglage                   | Avant                                | Après                                                         |
| ------------------------- | ------------------------------------ | ------------------------------------------------------------- |
| Palier 6                  | 1 combat contre un rival, jour 3     | jour 3                                                        |
| Palier 7                  | 3 combats contre des rivaux, jour 4  | jour 4                                                        |
| Palier 8                  | première récompense de ligue, jour 5 | jour 5                                                        |
| Golgi, Noyau, Lysosome    | —                                    | 160 à 200 sucres, 100 à 120 briques                           |
| Évolution, niveau 1       | —                                    | 120 à 150 sucres, 80 à 120 briques, 15 à 25 protéines, 10 min |
| Évolution, niveau suivant | —                                    | coût × 1,3 ; durée × 1,8                                      |
| Tirage de saison          | —                                    | 1 dormante et 1 favorisée (× 1,5) par branche                 |
| Puissance                 | —                                    | 15 par niveau d'évolution                                     |

Vérifié par test : le dernier niveau d'une évolution reste payable avec une Vacuole au maximum.
Tout exprimer (9 évolutions, 5 niveaux) demande environ 31 heures de Noyau au niveau 1, moins
avec un Noyau plus haut : c'est un objectif de saison, pas d'une journée.

## 2026-11-24 — Le compagnon : premiers chiffres

| Réglage                 | Valeur                                                                             |
| ----------------------- | ---------------------------------------------------------------------------------- |
| Ouverture               | jour 5 (palier 8)                                                                  |
| Gènes partagés          | 5 au plus ; 30, 60, 100, 150, 220 protéines (560 en tout)                          |
| Première forme, adulte  | au 2e gène, au 5e gène ; pur à partir de 4 gènes d'une famille                     |
| Prédation               | attaque +10 / +15 / +22 % ; défense −6 / −12 %                                     |
| Résilience              | défense +15 / +22 / +32 % ; trajets +6 / +12 %                                     |
| Mobilité                | trajets −10 / −15 / −22 % ; butin porté −6 / −12 %                                 |
| Métabolisme             | sucre +8 / +12 / +18 % ; attaque −5 / −10 %                                        |
| Famille de prédilection | force × 1,5 (Ottoia : Résilience ; Opabinia : Mobilité ; Anomalocaris : Prédation) |

Le plus fort : un Anomalocaris « fléau », attaque +33 %, défense −12 %.

## 2026-11-24 — Palier 9 : premiers chiffres (événements, alliances)

| Réglage                 | Valeur                                                                              |
| ----------------------- | ----------------------------------------------------------------------------------- |
| Ouverture               | jour 9 (palier 9)                                                                   |
| Événements              | quartiers de 24 cases, cycle de 12 h, 14 % de chances ; poids 30/30/20/20           |
| Éruption                | 48 h, rayon 6, 5 gisements à 300 % de la richesse ordinaire                         |
| Efflorescence           | 48 h, rayon 10, 6 gisements qui ne se vident pas, récolte +50 % dans la zone        |
| Léviathan               | 36 h, rayon 12, frappe toutes les 6 h à 50 % de sa force, perte de 10 %             |
| Force du Léviathan      | 400 + 30 par jour, × garde de la zone ; 400 protéines, +5 énergie                   |
| Zone anoxique           | 16 h, rayon 9, production −30 %, garde des organismes −30 %                         |
| Technologies d'alliance | 5 niveaux : 400, 800, 1 600, 3 200, 6 400 points ; 50 points par membre et par jour |
| Don                     | 100 ATP + 60 lipides → 40 points (60 sur la recommandée) ; 20 par jour              |
| Officier                | 600 points de contribution                                                          |
| Entraide                | 30 demandes par jour, 10 crédits et 2 points chacune ; chantier −20 % du reste      |
| Renforts                | alliés à 25 cases, 15 % de leur garde, +15 % par niveau de « Renforts »             |
| Membre                  | production +5 %                                                                     |

Mesure (trois graines, jours 9 à 27) : 37 à 40 événements en cours dans tout l'océan ; par
joueur resté dans les abysses et par saison, 0,50 à 0,66 zone anoxique et 0,51 à 0,83 Léviathan.

Premier réglage, le même jour : 20 % de chances donnait 54 événements en cours, trop pour
qu'un événement compte ; ramené à 14 %, avec un Léviathan et une zone anoxique qui portent un
peu plus loin (rayons 10 → 12 et 8 → 9). Le Léviathan à 200 + 15 par jour se battait d'un
toucher avec 120 cellules de rang 1 au jour 10 : passé à 400 + 30 par jour, frappes à 50 %.

## 2026-11-24 — Accélérateur et alerte d'attaque

| Réglage          | Valeur                                                          |
| ---------------- | --------------------------------------------------------------- |
| Accélérateur     | 60 minutes de moins sur un chantier ou une évolution            |
| Léviathan vaincu | +1 accélérateur (en plus de 400 protéines et 5 d'énergie)       |
| Alerte d'attaque | 10 minutes avant l'arrivée d'un rival ou la frappe du Léviathan |
| Journal          | 40 rapports gardés, dont 15 récoltes au plus                    |

À surveiller : une heure couvre tous les chantiers actuels (15 minutes au plus). Si les
chantiers s'allongent aux paliers suivants, l'accélérateur gardera son sens ; sinon, le
ramener à une part du temps restant.

## 2026-11-24 — Coffres de récompense

| Réglage             | Valeur                                                                 |
| ------------------- | ---------------------------------------------------------------------- |
| Coffres en attente  | 30 au plus ; au-delà, le plus ancien s'ouvre tout seul                 |
| Coffre de ligue     | la récompense de ligue entière (elle n'est plus rognée par la réserve) |
| Coffre du Léviathan | protéines de la chasse, 5 d'énergie, 1 accélérateur                    |

Effet à surveiller : les récompenses de ligue et du Léviathan dépassent désormais la réserve
quand on ouvre le coffre. C'est voulu (« un coffre est un cadeau »), mais cela donne aux
joueurs un moyen de stocker au-delà du plafond.

## 2026-11-25 — Tout ce qui s'achète tient dans la réserve

Bug signalé par un testeur au jour 1 : Vacuole au niveau 5 (le plus haut permis), réserve
pleine à 680 ATP, Réticulum 5 à 786 ATP. Le joueur ne pouvait plus rien faire. Le même défaut
touchait presque tout : organites des paliers 5 à 9 (Noyau 5 : 1 311), rangs supérieurs
(Noyau 20 : 67 091 contre 24 800 de réserve) et recherche militaire (niveau 8 : 38 400).

| Réglage                                  | Avant                       | Après                                                 |
| ---------------------------------------- | --------------------------- | ----------------------------------------------------- |
| Vacuole, réserve par niveau              | +120                        | +260 (niveau 5 : 1 380 ATP, 1 400 lipides)            |
| Vacuole au-delà du niveau 5              | +60 % de la base par niveau | ×1,3 par niveau, comme les prix                       |
| Recherche militaire, niveau le plus haut | 8 dès le jour 5             | 3 au jour 5, 5 au jour 13, 6 au jour 17, 8 au jour 21 |
| Accélérateurs                            | utilisables au jour 9       | utilisables au jour 4 (le concours en donne)          |

Un test vérifie désormais, à chaque palier, que chaque achat (organites, évolutions, pouvoirs,
remontées, mutations, dons, cellules filles, partage de gènes, sortie des eaux) tient dans la
plus grande réserve possible à ce palier.

Mesure, cinq saisons simulées (3 à 20 connexions par jour) : connexions « trop pauvre pour
rien lancer » 67 → 0 (dix connexions par jour), 187 → 3 (vingt par jour). Le « creux du
jour 9 » n'existait qu'à cause de ce défaut. À la place, les joueurs les plus actifs ont tout
au niveau le plus haut aux jours 1 à 3 et 8 à 12 : la fiche le dit désormais (« les rangs
supérieurs l'élèveront au jour 13 »). Il reste de quoi faire (chasses, attaques, cellules
filles), mais plus rien à construire ces jours-là.

## 2026-11-25 — Un chantier à lancer chaque jour

Demande du propriétaire : combler les jours où un joueur assidu n'a plus rien à construire
(jours 1 à 3 et 8 à 12, mesurés après la correction de la réserve).

| Réglage                        | Avant                                       | Après                                                                                                |
| ------------------------------ | ------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Niveau le plus haut            | 5, puis 10 / 15 / 20 aux jours 13 / 17 / 21 | 5 au jour 1 ; 6, 7, 8, 9, 10, 11, 12, 13, 15, 17, 20 aux jours 2, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21 |
| Durée d'un niveau au-delà du 5 | au moins 30 min par rang                    | au moins 90 min par rang (avant les bonus de vitesse)                                                |

Pourquoi 90 minutes : les bonus de vitesse de construction se cumulent (mutation −20 %,
évolution −25 à −37 %, alliance −15 %) jusqu'à −65 %. À 30 ou 45 minutes, un joueur à dix
connexions par jour finissait les neuf organites d'un niveau dans la journée, puis attendait.

Mesure, cinq saisons simulées, connexions sans aucun chantier ni évolution à lancer :

| Saison | Connexions par jour | Avant | Après |
| ------ | ------------------- | ----- | ----- |
| s1     | 10                  | 67    | 16    |
| s2     | 3                   | 0     | 0     |
| s3     | 20                  | 209   | 43    |
| s4     | 10                  | 72    | 5     |
| s5     | 6                   | 16    | 1     |

Ce qui reste : le premier jour (4 connexions pour les plus actifs, qui jouent trois fois plus
longtemps ce jour-là) et quelques connexions la veille d'un nouveau niveau. Tous sortent
encore des eaux entre les jours 22 et 25 (le joueur à trois connexions : 26 → 25).

À surveiller : le joueur assidu est premier du classement du jour 4 au jour 18 (c'était déjà
le cas avant pour les plus actifs), et souvent dernier les trois derniers jours, quand il perd
beaucoup de cellules filles. Les 500 organismes simulés sont trop serrés (le 1er n'a que 40 %
de plus que le 250e) : à reprendre.

## 2026-11-25 (suite) — On ne bloque jamais qui a de quoi payer

Décision du propriétaire : « On ne bloque jamais un joueur qui possède les ressources
d'évoluer. » Le calendrier des niveaux de l'entrée précédente est retiré.

| Réglage                  | Avant                      | Après                                        |
| ------------------------ | -------------------------- | -------------------------------------------- |
| Niveau le plus haut      | 5 au jour 1, 20 au jour 21 | 20 dès le jour 1                             |
| Évolutions du Noyau      | niveau 5 au plus           | niveau 10 au plus (Noyau du même niveau)     |
| Recherche militaire      | 3, 5, 6, 8 selon le palier | 8 dès son ouverture                          |
| Bonus cumulés            | sans limite                | jamais sous −75 % (une durée garde un quart) |
| Rang au-delà du niveau 5 | 90 min par rang, au moins  | inchangé                                     |

Une fenêtre « Aller plus loin » s'ouvre une fois, quand tous les organites ouverts sont au
niveau 5, et reste accessible depuis leurs fiches : elle montre les rangs supérieurs, les
évolutions poussées et la recherche militaire.

Le robot humain a dû apprendre à jouer sans plafond : sinon il montait la Mitochondrie au
niveau 20 avant tout le reste. Il monte maintenant d'abord l'organite le moins avancé, met
le Noyau et la Vacuole en tête à l'approche de la course à l'APEX, et économise pour la
sortie quand elle est à sa portée.

Mesure, cinq saisons simulées :

| Saison | Connexions par jour | Sans rien à lancer (avant → après) | Sortie des eaux (avant → après) |
| ------ | ------------------- | ---------------------------------- | ------------------------------- |
| s1     | 10                  | 67 → 0                             | jour 22 → 22                    |
| s2     | 3                   | 0 → 0                              | jour 26 → 22                    |
| s3     | 20                  | 209 → 0                            | jour 24 → 22                    |
| s4     | 10                  | 72 → 0                             | jour 22 → 22                    |
| s5     | 6                   | 16 → 0                             | jour 22 → 22                    |

(« avant » : la mesure faite juste après la correction de la réserve.)

À reprendre : le classement. Les joueurs à 10 et 20 connexions par jour sont premiers presque
toute la saison, celui à 3 connexions entre le 200e et le 500e. Les 500 organismes simulés
sont trop serrés (le 1er n'a que 40 % de plus que le 250e).

## 2026-11-25 — La file de chantiers

Demande du propriétaire : mettre plusieurs chantiers en file quand on a les ressources, pour
aider les joueurs qui se connectent peu.

| Réglage           | Valeur                                                           |
| ----------------- | ---------------------------------------------------------------- |
| Ouverture         | palier 4, avec la récolte automatique                            |
| Taille de la file | 3 chantiers derrière celui en cours                              |
| Paiement          | à la mise en file ; « Retirer le dernier » rembourse tout        |
| Démarrage         | chacun à l'instant où le précédent s'achève, même appareil fermé |

Mesure, cinq saisons simulées (somme des niveaux d'organites, avant → après) :

| Saison | Connexions par jour | Jour 9   | Jour 27   | Puissance au jour 27 |
| ------ | ------------------- | -------- | --------- | -------------------- |
| s2     | 3                   | 49 → 78  | 97 → 136  | 12 822 → 27 465      |
| s5     | 6                   | 73 → 82  | 117 → 137 | 9 017 → 29 140       |
| s1     | 10                  | 94 → 103 | 150 → 159 | 22 605 → 26 262      |
| s3     | 20                  | 90 → 95  | 150 → 156 | 27 840 → 28 807      |

L'écart entre le joueur à 3 connexions et celui à 10 passe de 53 à 23 niveaux en fin de
saison. Tous sortent des eaux au jour 22. Le classement simulé, déjà trop serré, l'est encore
plus : presque tous les profils finissent premiers.

## 2026-11-25 (suite) — Un océan inégal

Le classement simulé était trop serré : le 1er n'avait que 46 % de plus que le 250e, et
presque tous les profils de joueurs finissaient premiers. Les 500 organismes simulés jouent
maintenant comme de vrais joueurs, qui ne jouent pas tous autant.

| Réglage   | Avant                                     | Après                                                                              |
| --------- | ----------------------------------------- | ---------------------------------------------------------------------------------- |
| Forme     | une seule courbe pour tous, à 30 % près   | une courbe moyenne par classement (cellule, troupes, pillage, défense)             |
| Ambition  | sans effet sur le score                   | de 5 % à 575 % d'un organisme moyen ; c'est aussi l'ordre de remontée dans l'océan |
| Abandons  | aucun                                     | les 30 % les moins ambitieux abandonnent entre les jours 3 et 21 : score figé      |
| Allure    | aucune                                    | jusqu'à ±20 % : certains partent vite puis ralentissent, d'autres l'inverse        |
| Puissance | une formule, la cellule en était une part | la cellule plus les troupes, comme pour le joueur ; 100 par zone remontée          |

La cellule s'écarte moins que le reste (un organisme très ambitieux a au plus 1,7 fois la
cellule d'un organisme moyen) : ses niveaux coûtent de plus en plus cher.

Écart entre le 1er et le 250e (monde 27) : 1,46 → 4,6 au jour 13, 1,46 → 6,0 au jour 27.

Rang de puissance, cinq saisons simulées :

| Saison | Connexions par jour | Avant                                   | Après                                                 |
| ------ | ------------------- | --------------------------------------- | ----------------------------------------------------- |
| s2     | 3                   | 1er aux jours 4 à 6, 9, 11 ; 500e au 19 | entre le 220e et le 315e des jours 6 à 20 ; 29e au 27 |
| s5     | 6                   | 1er tous les jours                      | entre le 84e et le 270e des jours 5 à 20 ; 1er au 27  |
| s1     | 10                  | 1er du jour 4 au jour 22                | entre le 13e et le 46e à partir du jour 8             |
| s4     | 10                  | 1er presque tous les jours              | entre le 1er et le 38e ; 1er aux jours 17 et 18       |
| s3     | 20                  | 1er tous les jours                      | entre le 1er et le 29e ; 1er au jour 5                |

Le concours de la semaine devient une vraie course : les profils actifs finissent dans les
50 premiers (ceux qui sont récompensés), parfois premiers ; le joueur à 3 connexions en est
loin, sauf la dernière semaine où sa puissance grimpe.

L'économie ne bouge pas : aucune connexion sans rien à lancer, la même somme de niveaux, et
tous sortent des eaux au jour 22. Les récompenses de ligue baissent pour les profils qui
étaient premiers sans le mériter (×3 avant, ×2 ou ×1,5 maintenant).

## 2026-11-26 — Un océan un peu plus grand

**Intention :** le propriétaire trouve le centre de la carte à l'étroit : « agrandir un peu la
map pour donner plus de place aux gens d'aller vers le centre ». Il veut aussi une terre ferme
qu'on a envie d'atteindre (elle est redessinée : forêt, lac, prairies).

**Changement :** dans `packages/data/src/balance.ts`, tous les rayons de l'océan grandissent
d'environ un huitième. **Le nombre de places par zone ne change pas** (500, 450, 380, 300) :
la rareté près de la surface est une règle voulue de la conception du palier 6.

| Rayon (en cases)        | Avant | Après |
| ----------------------- | ----- | ----- |
| Bord du monde (abysses) | 124   | 140   |
| Zone de minuit          | 98    | 110   |
| Zone crépusculaire      | 74    | 84    |
| Zone éclairée           | 50    | 58    |
| Terre ferme             | 20    | 24    |

**Mesure avant / après** (cases où l'on peut s'installer, calculées d'après la formule de
`ringCells` : l'anneau moins deux cases de marge de chaque côté, divisé par le pas au carré) :

| Zone          | Places voulues | Cases avant | Cases après |
| ------------- | -------------- | ----------- | ----------- |
| Abysses       | 500            | ≈ 614       | ≈ 817       |
| Minuit        | 450            | ≈ 675       | ≈ 838       |
| Crépusculaire | 380            | ≈ 487       | ≈ 613       |
| Éclairée      | 300            | ≈ 357       | ≈ 483       |

Dans la zone éclairée, il restait 57 cases libres pour 300 organismes ; il y en a maintenant 183. On y est moins serré.

**Effets de bord, mesurés par les tests :**

- Les trajets sont plus longs d'environ un huitième, puisque les distances le sont. Les cibles
  des robots joueurs (`packages/bots`) passent toujours sans retouche.
- Il y a plus de quartiers, donc plus d'événements de zone à la fois (la même proportion de
  l'océan). Le test qui comptait « moins de 70 événements » compte maintenant en part de
  l'océan (cinq quartiers sur six au plus) : la même sévérité, à toute taille.
- Un test du Léviathan suivait par hasard une cellule menacée par un seul Léviathan ; il la
  choisit maintenant exprès.

**À décider par le propriétaire :** s'il voulait aussi que _plus d'organismes_ puissent monter
(plus de places par zone), c'est un autre réglage (`entrants`), qui change la compétition.

## 2026-11-26 (suite) — Plus de places vers le centre

**Intention :** le propriétaire, à qui la question était posée, a répondu : « Oui, plus de
places ». Plus d'organismes doivent pouvoir monter vers le centre.

**Changement :** `entrants` dans `packages/data/src/balance.ts`.

| Zone          | Places avant | Places après | Cases pour s'installer |
| ------------- | ------------ | ------------ | ---------------------- |
| Abysses       | 500          | 500          | ≈ 817                  |
| Minuit        | 450          | 475          | ≈ 838                  |
| Crépusculaire | 380          | 430          | ≈ 613                  |
| Éclairée      | 300          | 370          | ≈ 483                  |

Il reste une sélection à chaque frontière (25, 45 puis 60 organismes restent en dessous), mais
elle est moins dure : 74 % du monde atteint la zone éclairée, au lieu de 60 %.

**Ce qui ne change pas :** les sorties de l'eau des organismes simulés restent au rythme de 40
par jour à partir du jour 22, soit 240 avant la fin de la saison. Les 130 derniers admis dans la
zone éclairée n'ont donc pas le temps d'atteindre la terre ferme (ils étaient 60 avant). Si l'on
veut que plus d'organismes deviennent APEX, c'est ce rythme (`apex.perDay`) qu'il faut régler.

**Mesure :** les 493 tests passent sans retouche, dont les cibles des robots joueurs.

## 2026-11-27 — Les garde-fous des combats entre humains

**Intention :** qu'un humain puisse attaquer et espionner un autre humain sans que les plus
forts écrasent les débutants ou s'acharnent sur une même cible (bilan des jeux comparables,
partie 4.1 ; conception du monde partagé, étape 3, partie 3). Aucun hasard : la plus forte des
deux forces l'emporte, et chaque camp perd d'autant moins qu'il était fort (mêmes pertes que
contre les organismes simulés, `BALANCE.rivals.combat`).

**Changement :** nouveau bloc `BALANCE.rivals.versus` dans `packages/data/src/balance.ts` :

| Chiffre             | Valeur | Ce qu'il règle                                                                                                              |
| ------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------- |
| `tier`              | 6      | pas d'attaque contre un humain avant le palier 6 (ni par lui)                                                               |
| `minPowerPercent`   | 50     | on n'attaque pas un humain qui a moins de la moitié de sa puissance                                                         |
| `perTargetPerDay`   | 3      | trois attaques par jour de saison, au plus, contre la même cible                                                            |
| `weeklyLootPercent` | 50     | par semaine de saison, un humain ne perd pas plus de la moitié de sa réserve de chaque ressource au profit d'autres humains |
| `holdHours`         | 12     | une attaque ou des renforts dont le serveur n'a rien dit rentrent sans combat                                               |

Pas de trajet minimal de plusieurs heures (décision du propriétaire, 27/11/2026) : l'heure de
protection qui suit un pillage (`incoming.shieldHours`), le bouclier de nuit et le mode absent
protègent aussi des humains. Les renforts d'un allié arrivent en un aller simple (la moitié
du trajet compté par pas, comme une attaque).

**Mesure avant :** aucune (pas de combat entre humains).

**Mesure après :** pas encore mesurée sur de vrais joueurs. Le gardien voit désormais, jour
par jour sur une semaine : attaques envoyées, combats, victoires de l'attaque, rebonds (cible à
l'abri), rappels, pertes moyennes des deux côtés, renforts venus à temps, butin, espionnages
réussis ; et, dans les refus par motif, les attaques arrêtées par un garde-fou (`newcomer`,
`tooWeak`, `tooOften`, `shielded`). À relire après une semaine de jeu.

## 2026-11-30 — Fin de saison : mesure de départ (aucun chiffre changé)

**Intention :** donner à la conception de la fin de saison (R-139,
`docs/specs/2026-11-30-fin-de-saison-design.md`) une mesure qui se rejoue : quand les joueurs
sortent des eaux, et combien la puissance au dernier jour sépare des joueurs d'assiduité
différente. C'est la mesure « avant » des tâches du classement de la saison.

**Changement :** aucun.

**Mesure :** `simulateHuman` (`packages/bots/src/human.ts`), 27 jours, graine du monde 27,
graines 1 à 8, connexions de 5 min. « dix » : 10 connexions et 2 attaques par jour ; « trois » :
3 et 1 ; « agressif » : 10 et 6. Puissance : `totalPower` à la fin du jour 27, une minute avant
la fermeture. Rang : parmi les 500 places du monde, organismes simulés compris. Les 48 parties
atteignent la zone éclairée le jour 18 et sortent des eaux le jour 22.

| Profil   | Place  | Puissance des graines 1 à 8 (rang)                                            |
| -------- | ------ | ----------------------------------------------------------------------------- |
| dix      | graine | 46 177, 40 860, 41 102, 40 885, 47 212, 48 347, 45 955, 38 832 (rangs 3 à 6)  |
| trois    | graine | 34 677, 43 602, 24 272, 36 175, 39 572, 39 347, 33 285, 33 520 (rangs 4 à 41) |
| agressif | graine | 44 172, 40 337, 43 300, 39 882, 43 645, 43 255, 43 767, 40 452 (rangs 3 à 5)  |
| dix      | 4      | 41 657, 44 607, 40 122, 40 885, 40 835, 39 877, 44 567, 42 235 (rangs 3 à 5)  |
| trois    | 4      | 38 267, 30 867, 30 845, 36 175, 33 612, 32 250, 32 037, 37 315 (rangs 6 à 16) |
| agressif | 4      | 40 237, 43 705, 40 485, 39 882, 38 735, 40 485, 39 837, 39 882 (rangs 4 à 6)  |

Ce qu'on en retient : à place égale, l'assiduité classe ; quand la place change, les profils
se recouvrent ; deux égalités exactes de puissance chez les robots « agressif » à la place 4.

**Pour rejouer** (deux fichiers hors du dépôt, dans un même dossier `<dossier>`, puis la
commande depuis la racine du dépôt). `mesure.test.ts` :

```ts
import { appendFileSync } from "node:fs";
import { it } from "vitest";
import { simulateHuman } from "<racine du dépôt>/packages/bots/src/human";

const profiles = { dix: [10, 2], trois: [3, 1], agressif: [10, 6] } as const;
it("mesure", () => {
  for (const place of ["graine", "4"]) {
    for (const [name, [sessions, raids]] of Object.entries(profiles)) {
      const rows: string[] = [];
      for (let seed = 1; seed <= 8; seed++) {
        const slot = place === "graine" ? seed : 4;
        const report = simulateHuman({
          seed,
          worldSeed: 27,
          slot,
          days: 27,
          sessionsPerDay: sessions,
          sessionMinutes: 5,
          raidsPerDay: raids,
        });
        const last = report.days.find((day) => day.day === 27);
        rows.push(`${seed} ${JSON.stringify(report.milestones)} ${last?.power} ${last?.rank}`);
      }
      appendFileSync("<dossier>/resultats.txt", `${place} ${name}\n${rows.join("\n")}\n`);
    }
  }
});
```

`mesure.config.mjs` :

```js
export default { test: { include: ["<dossier>/*.test.ts"], testTimeout: 600_000 } };
```

Commande : `pnpm exec vitest run --config <dossier>/mesure.config.mjs --dir <dossier>`
(de trois à sept minutes). Les résultats s'écrivent dans `<dossier>/resultats.txt`.

## 2026-12-03 — Fin de saison : le joueur absent les trois derniers jours (aucun chiffre changé)

**Intention :** mesurer ce que la fermeture laisse à un joueur qui ne vient plus les trois
derniers jours (R-139, tâche A3 ; spécification `docs/specs/2026-11-30-fin-de-saison-design.md`,
partie 13) : « un joueur qui dort ne doit pas tout perdre ».

**Changement :** aucun chiffre. `simulateHuman` reçoit `lastDay` (le dernier jour où le robot se
connecte) et rend `closing`, la puissance et le rang de la partie figée à la fermeture. Le
profil `HUMAN_ABSENT` est `HUMAN_TEN_A_DAY` avec `lastDay: 24`.

**Mesure :** comme le 30/11/2026 (graine du monde 27, graines 1 à 8, place égale à la graine
puis place 4), profil « absent ». Jusqu'au jour 24, les 16 parties sont identiques, jour par
jour, à celles du robot « dix » de même graine et de même place (`identique=true` dans les 16 ;
`human.test.ts` le garde pour la graine 7 à la place 4). Les 16 parties atteignent la zone
éclairée le jour 18 et sortent des eaux le jour 22. La puissance à la fermeture est égale à celle de la fin du jour 27
dans les 16 parties.

| Place  | Puissance au jour 24 puis à la fermeture (rang), graines 1 à 8                                                                                                                                                  |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| graine | 36 505 → 34 932 (4 → 8), 35 877 → 31 982 (4 → 11), 33 830 → 32 930 (7 → 12), 35 902 → 30 815 (4 → 16), 34 702 → 30 785 (6 → 16), 26 672 → 25 122 (23 → 35), 31 995 → 29 332 (9 → 21), 31 422 → 29 615 (10 → 21) |
| 4      | 36 542 → 32 647 (4 → 12), 37 387 → 33 625 (4 → 11), 35 140 → 31 720 (5 → 12), 35 902 → 30 815 (4 → 16), 36 157 → 30 897 (4 → 15), 33 832 → 32 250 (7 → 12), 36 095 → 31 802 (4 → 12), 31 960 → 29 692 (9 → 20)  |

Pendant les trois jours d'absence, dans les 16 parties : 4 à 6 attaques repoussées, aucune
subie, aucune faim ; l'armée perd de 19 à 56 cellules filles (place égale à la graine : de
495–878 à 476–839). La cellule ne perd aucun niveau : la somme des niveaux d'organites passe
de 170 ou 171 à 174, les chantiers lancés avant l'absence finissant seuls. Toute la baisse de
puissance vient de l'armée.

Ce qu'on en retient : le joueur absent perd de 3 à 15 % de sa puissance et de 4 à 12 rangs,
pas tout. Il finit derrière les robots « dix » de même graine et de même place dans les 16
parties (ils ont de 38 832 à 48 347), et le plus souvent derrière les robots « trois » aussi
(devant eux dans 4 parties sur 16, à égalité dans 1) : trois jours d'absence à la fin coûtent
plus que trois connexions par jour toute la saison. Rien à changer pour l'instant ; à comparer
avec les vrais joueurs de la première saison.

**Pour rejouer** (mêmes deux fichiers hors du dépôt que le 30/11/2026, même commande ; environ
quatre minutes). `mesure.test.ts` :

```ts
import { appendFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { it } from "vitest";
import { simulateHuman } from "<racine du dépôt>/packages/bots/src/human";
import { HUMAN_ABSENT, HUMAN_TEN_A_DAY } from "<racine du dépôt>/packages/bots/src/profiles";

it("mesure", () => {
  for (const place of ["graine", "4"]) {
    const rows: string[] = [];
    for (let seed = 1; seed <= 8; seed++) {
      const slot = place === "graine" ? seed : 4;
      const dix = simulateHuman({ ...HUMAN_TEN_A_DAY, seed, worldSeed: 27, slot });
      const absent = simulateHuman({ ...HUMAN_ABSENT, seed, worldSeed: 27, slot });
      const same = isDeepStrictEqual(dix.days.slice(0, 24), absent.days.slice(0, 24));
      const [j24, j27] = [absent.days[23], absent.days[26]];
      const away = absent.days.slice(24);
      const sum = (key: "attacksRepelled" | "attacksSuffered" | "starved") =>
        away.reduce((total, day) => total + day[key], 0);
      rows.push(
        `${seed} identique=${same} ${JSON.stringify(absent.milestones)}` +
          ` j24=${j24?.power}/${j24?.rank} j27=${j27?.power}/${j27?.rank}` +
          ` F=${absent.closing.power}/${absent.closing.rank} troupes=${j24?.troops}/${j27?.troops}` +
          ` organites=${j24?.organelleLevels}/${j27?.organelleLevels}` +
          ` repoussees=${sum("attacksRepelled")} subies=${sum("attacksSuffered")} faim=${sum("starved")}`,
      );
    }
    appendFileSync("<dossier>/resultats.txt", `${place}\n${rows.join("\n")}\n`);
  }
});
```

## 2026-12-03 (suite) — Fin de saison : le podium et les rangs (aucun chiffre de jeu changé)

Tâche A4 de R-139. Quatre chiffres nouveaux dans `SEASON_CLOSING` (`packages/data/src/closing.ts`),
aucun ne change le jeu d'un joueur :

- `podiumPlayers: 3` : les trois places du podium des joueurs, or, argent et bronze (ADR 0031) ;
- `podiumBanners: 3` : les trois premières bannières (proposition de la spécification, partie 7) ;
- `advanceWorlds: 5` et `rankBatch: 100` : des tailles de travail par requête après la fermeture
  (mondes que le podium passe, rangs de la saison numérotés), une proposition technique. Ils ne
  changent que la vitesse de la clôture, pas son résultat.

Aucune mesure avant/après : le classement ne dépend que des parties figées, comptées par le
moteur sans hasard (ADR 0018) ; le podium APEX en montre un par lignée (ADR 0056).

## 2026-12-03 (suite) — Fin de saison : l'écran de fermeture (aucun chiffre de jeu changé)

Tâche A5 de R-139. Trois chiffres nouveaux dans `SEASON_CLOSING` (`packages/data/src/closing.ts`),
propositions techniques qui ne changent pas le jeu d'un joueur :

- `podiumPollSeconds: 60` : tant que le podium se compte, l'écran de fermeture le redemande
  chaque minute, sous la limite de débit du chemin `podium` (30 par minute). Chaque demande fait
  avancer la clôture (spécification, partie 4.3, point 8).
- `podiumRetryMaxSeconds: 600` : après une panne, l'attente double à chaque échec (2, 4, 8
  minutes), jusqu'à dix minutes.
- `podiumSpreadSeconds: 30` : chaque joueur ajoute à l'attente de 0 à 30 secondes, tirées de sa
  graine et non du hasard, pour que les écrans qui basculent ensemble à la fermeture ne
  redemandent pas tous à la même seconde.

## 2026-12-03 (suite) — Les petits déplacements : premiers chiffres (R-141, tâche 3)

**Intention**, validée « pour commencer » par le propriétaire (spécification R-141, question 6) :
traverser sa zone d'un bout à l'autre (son diamètre, 2 × `outer` : 280, 220, 168, 116 cases)
coûte environ six heures de production, en sucre et en briques, et dure environ six heures.
Elle est écrite dans un test des robots (`packages/bots/src/deplacements.test.ts`).

**Changement** (`BALANCE.ocean.move` et `BALANCE.ocean.richWaters`, `packages/data/src/ocean.ts`) :

- prix par case, zones 0 à 3 : 75 / 200 / 315 / 495 sucres et 210 / 540 / 1 000 / 1 550 briques ;
- durée : `crossHours: 6`, divisées par le diamètre de la zone, soit 77 / 98 / 129 / 186 secondes
  par case ;
- une case est libre quand aucun organisme n'est à moins de 2 cases (`clearance`) ; arrivé sur
  une case prise, on cherche jusqu'à 10 cases (`searchCells`) ;
- eaux riches : 3 secteurs par zone (`sectors`), couvrant ensemble environ 13 % de l'anneau
  (`coverPercent`), soit un rayon de 18 / 15 / 13 / 11 cases ; gisements à 150 % (`loadPercent`) ;
  ils changent de place tous les 7 jours de saison (`days`).

**Mesure avant :** le déplacement et les eaux riches n'existaient pas.

**Mesure après :** `simulateHuman`, 10 connexions et 2 attaques par jour, graine du monde 27,
graines 1 à 8, médiane du séjour dans chaque zone. La production nette (sucre moins l'entretien
de l'armée ; briques) est de 3 577 / 9 734 par heure en zone 0, 7 369 / 19 768 en zone 1,
8 780 / 27 994 en zone 2 et 9 733 / 30 233 en zone 3. Une traversée y coûte 5,9 à 6,0 heures de
production et dure 5 h 59 à 6 h 01. Un trajet de 20 cases coûte et dure 26 minutes en zone 0,
33 en zone 1, 43 en zone 2, 62 en zone 3. Le joueur qui vient 3 fois par jour, avec une armée
plus petite, paie la traversée 2 à 3 heures de sucre mais 6 à 9 heures de briques.

**Reste à surveiller :**

- la réserve ne contient que 0,4 à 2,9 heures de production de briques : une traversée se fait
  en plusieurs trajets (20 cases d'un coup au plus en zone 0, 57 en zone 3). Le nombre de trajets
  n'est pas limité (ADR 0031), et pendant un trajet la production rembourse ce qu'il a coûté ;
- les récoltes pèsent peu dans les revenus des robots (environ 1 000 sucres par heure en zone 2) :
  des gisements à +50 % ne remboursent pas une grande traversée. À revoir avec le propriétaire
  après les premières mesures de vrais joueurs.

## 2026-12-03 — La triche : « un seul profite » (R-142c)

**Intention :** repérer un compte qui en nourrit un autre par des pillages arrangés, sans gêner
un joueur fort qui pille souvent le même voisin faible. Le seuil ne vaut qu'avec la même IP : des
pillages seuls ne font rien (ADR 0055, section 2).

**Changement :** `CHEAT.windowDays` 7 et `CHEAT.minRaids` 3, dans `packages/data/src/cheat.ts`
(proposition de la spécification R-142, partie 5.2). Avec les garde-fous des combats entre
humains (au plus 3 attaques par cible et par jour), 3 pillages réussis sur une semaine, sans
aucun pillage en retour, entre deux comptes de la même IP.

**Mesure avant :** aucune (nouveau chiffre).

**Mesure après :** pas encore mesuré. Les signalements de l'onglet « Triche » (et leur part
écartée par le propriétaire) diront si le seuil est trop bas.

**Durée de garde :** `CHEAT.reportDays` 30 : un signalement part 30 jours après la fin de sa
saison, quel que soit son état (spécification R-142, partie 10). Ce n'est pas un réglage du jeu
mais une durée de conservation, comme `CHEAT.markDays` (30 jours pour une marque d'adresse).

## 2026-12-04 — La triche : des amis qui jouent ensemble (R-142d)

**Intention :** ne pas juger « Tricheur » des comptes de la même IP qui se pillent les uns les
autres à peu près autant : « ce ne sont pas des tricheurs ce sont juste des amis qui jouent
ensemble » (ADR 0061).

**Changement :** `CHEAT.friendsGapPercent` 20, dans `packages/data/src/cheat.ts`. Dans un
signalement, « Tricheur » n'est possible que pour un compte qui a pris aux autres comptes du
signalement, cette saison, plus que ce qu'ils lui ont pris, avec un écart de plus de 20 % de ce
qu'il a pris (lecture de l'ADR 0061, section 2).

**Mesure avant :** aucune (nouveau chiffre).

**Mesure après :** pas encore mesuré. L'onglet « Triche » montre, pour chaque compte, ce qu'il a
pris et ce qu'on lui a pris : les jugements du propriétaire diront si 20 % sépare bien les amis
des tricheurs.

## 2026-12-06 — Les 27 chemins : estimation avant tout code (RJ-01, aucun chiffre du jeu changé)

**Intention :** que les trois fourches (`docs/specs/2026-12-06-les-27-chemins-design.md`)
n'aient **aucune branche dominante** et **aucune impasse**. Écrite comme des cibles pour les
robots, à transformer en tests dans RJ-04 :

1. à chaque fourche, le bilan de chaque branche (victoires en attaque + attaques repoussées)
   reste à moins de 10 points de 100 sur 200 ;
2. l'écart de puissance entre deux souffles reste sous 6 points sur chaque période de la saison
   (jours 4 à 8, 9 à 16, 17 à 21, 22 à 27), hors du jour de crise ;
3. toutes les branches sortent des eaux le même jour que sans branche (jour 22).

**Changement :** aucun dans le dépôt. La mécanique n'est pas codée : ce qui suit est une
**estimation**, faite hors du dépôt, et non une mesure du jeu.

**Méthode.** Deux outils, dans un dossier hors du dépôt :

- **Le souffle.** `simulateHuman` (`packages/bots/src/human.ts`), 27 jours, graine du monde 27
  (sa crise est l'anoxie), graines 1 à 8, place égale à la graine ; profils « dix » (10
  connexions, 2 attaques par jour) et « trois » (3 et 1) ; la mesure « avant » ajoute « agressif »
  (10 connexions, 6 attaques par jour) et « absent » (« dix » qui ne vient plus après le jour 24). L'effet de la branche est imité en
  retouchant en mémoire la production de la Mitochondrie (`milliPerSecondPerLevel`, 500) à
  chaque ordre et à chaque fin de jour, pour que le sucre produit monte du bonus de la branche
  dans la zone du moment ; la Fermentation reçoit en plus de quoi annuler l'anoxie de zone et la
  crise anoxique. Limite : entre la dernière connexion d'un jour et la première du lendemain, la
  retouche n'est pas recalculée (la crise commence la nuit du jour 19 : la Fermentation y est un
  peu sous-estimée).
- **Le contre.** Un modèle de combat prend, jour par jour, les vraies armées des huit robots
  « dix » ; il passe la moitié des cellules du rang de la fourche (rang 2, 3 ou 4) à la troupe de
  branche, à entretien égal ; puis il joue chaque attaque entre deux graines différentes (56
  paires par jour) : force = somme des attaques × (1 + bonus d'attaque), garde = (somme des
  défenses + Paroi) × (1 + bonus de défense), comme `resolveDuel`
  (`packages/core/src/versus.ts:395-421`). Troupes de branche ×2 contre la branche battue, ×½
  contre celle qui bat ; sorte de proie laissée à ×1. Ni renforts, ni frappe, ni butin.

**Mesure avant (aucune branche, robots du jour) :**

| Profil   | Puissance j4 | j9     | j13    | j17    | j21    | j27    | Rang final | Sortie des eaux |
| -------- | ------------ | ------ | ------ | ------ | ------ | ------ | ---------- | --------------- |
| dix      | 3 678        | 10 840 | 15 802 | 20 652 | 29 556 | 44 599 | 3          | jour 22 (8/8)   |
| trois    | 1 590        | 3 584  | 7 868  | 14 036 | 25 751 | 34 018 | 9,5        | jour 22 (8/8)   |
| agressif | 3 435        | 10 971 | 16 160 | 21 741 | 31 682 | 43 185 | 4          | jour 22 (8/8)   |
| absent   | 3 678        | 10 840 | 15 802 | 20 652 | 29 556 | 31 393 | 13,5       | jour 22 (8/8)   |

(Médianes des 8 graines ; « absent » ne vient plus après le jour 24 ; l'écart entre le joueur
assidu et celui qui vient trois fois par jour est de 24 % en fin de saison.)

**Le souffle, trois réglages essayés** (robots « dix » ; puissance gagnée sur la même graine
sans branche, moyenne de la période, médiane des 8 graines) :

| Réglage (sucre produit, abysses / minuit / crépusculaire / éclairée)           | Branche        | j4-8 | j9-16 | j17-21 | j22-27 | Saison |
| ------------------------------------------------------------------------------ | -------------- | ---- | ----- | ------ | ------ | ------ |
| 1 : Photo 0/8/16/24, Chimio 30/20/10/0, Ferm. 12                               | Photosynthèse  | +1,7 | +4,6  | +9,4   | +6,3   | +5,2   |
|                                                                                | Chimiosynthèse | +7,0 | +4,7  | −0,1   | −0,5   | +2,7   |
|                                                                                | Fermentation   | +3,8 | +4,2  | +4,3   | +3,7   | +4,4   |
| 2 : Photo 0/5/10/15, Chimio 33/23/13/3, Ferm. 9                                | Photosynthèse  | +1,0 | +2,8  | +5,8   | +4,2   | +2,6   |
|                                                                                | Chimiosynthèse | +8,1 | +5,7  | +0,7   | +0,2   | +3,5   |
|                                                                                | Fermentation   | +3,0 | +3,2  | +3,2   | +2,5   | +2,8   |
| 3 : Photo 2/6/10/14, Chimio 28/20/12/4, Ferm. 10                               | Photosynthèse  | +1,4 | +3,0  | +5,5   | +4,9   | +3,5   |
|                                                                                | Chimiosynthèse | +6,8 | +5,1  | +1,0   | −0,3   | +2,4   |
|                                                                                | Fermentation   | +3,1 | +3,9  | +3,6   | +3,8   | +4,0   |
| **4 (proposé) : Photo 3/7/11/15, Chimio 18/13/8/3, Ferm. 8 + immunité anoxie** | Photosynthèse  | +1,7 | +3,4  | +5,8   | +5,3   | +3,9   |
|                                                                                | Chimiosynthèse | +4,7 | +3,4  | +0,9   | −0,3   | +2,3   |
|                                                                                | Fermentation   | +2,6 | +3,2  | +9,4   | −1,2   | +3,7   |

(Les réglages 1 à 3 n'imitaient que l'anoxie de zone, pas la crise. Au réglage 4, la
Fermentation gagne +18 % au jour 19 : sans elle, les robots perdent 24 % de sucre ce jour-là et
leur armée meurt de faim.) Les 96 saisons sortent toutes des eaux au jour 22. Au réglage 4,
les écarts entre graines vont de −1,3 à +7,1 % sur la saison : du même ordre que les écarts
entre branches. Le profil « trois » est trop bruité pour départager (moyennes de −0,5 à +3,2 %
selon la branche, graines de −12 à +19 %), mais aucune branche n'y fait perdre la sortie des
eaux (jour 22 pour les 24 saisons).

**Le contre** (réglage proposé des neuf troupes ; moitié du rang dans la troupe de branche).
Case : rapport force / garde moyen, puis effet du contre (même combat sans contre), puis part
des attaques gagnées.

| Fourche, attaquant \ défenseur | Photosynthèse       | Chimiosynthèse      | Fermentation        |
| ------------------------------ | ------------------- | ------------------- | ------------------- |
| Photosynthèse (j4-12)          | 0,98 ; 0 ; 36 %     | 0,91 ; −33 % ; 15 % | 1,74 ; +54 % ; 96 % |
| Chimiosynthèse                 | 2,74 ; +98 % ; 97 % | 1,95 ; 0 ; 97 %     | 0,88 ; −45 % ; 14 % |
| Fermentation                   | 0,70 ; −44 % ; 10 % | 3,01 ; +72 % ; 97 % | 1,46 ; 0 ; 95 %     |

| Fourche, attaquant \ défenseur | Magnétosomes         | Ocelle               | Pseudopodes          |
| ------------------------------ | -------------------- | -------------------- | -------------------- |
| Magnétosomes (j9-16)           | 2,86 ; 0 ; 100 %     | 1,83 ; −14 % ; 72 %  | 3,15 ; +19 % ; 100 % |
| Ocelle                         | 2,99 ; +11 % ; 100 % | 2,05 ; 0 ; 94 %      | 2,25 ; −11 % ; 100 % |
| Pseudopodes                    | 2,50 ; −10 % ; 100 % | 2,48 ; +19 % ; 100 % | 2,59 ; 0 ; 100 %     |

| Fourche, attaquant \ défenseur | Coque                | Colonie              | Grand prédateur      |
| ------------------------------ | -------------------- | -------------------- | -------------------- |
| Coque (j17-27)                 | 2,00 ; 0 ; 95 %      | 1,86 ; −25 % ; 92 %  | 3,52 ; +15 % ; 100 % |
| Colonie                        | 2,99 ; +40 % ; 100 % | 2,64 ; 0 ; 100 %     | 2,69 ; −19 % ; 100 % |
| Grand prédateur                | 1,60 ; −33 % ; 81 %  | 4,08 ; +38 % ; 100 % | 3,71 ; 0 ; 100 %     |

Bilans (victoires en attaque + attaques repoussées, sur 200) : Photosynthèse 101,
Chimiosynthèse 100, Fermentation 99 ; Magnétosomes 91, Ocelle 109, Pseudopodes 100 ; Coque
104, Colonie 103, Grand prédateur 94. Avec un quart du rang dans la troupe de branche : 98 à
103 partout. Avec les trois quarts : la fourche 1 reste de 99 à 101, mais au corps le Grand
prédateur tombe à 86 et la Colonie monte à 111 (il défend mal) : à surveiller dans RJ-08.
Deux premiers réglages des troupes de rang 2 écartés : avec une Diatomée 2/4 et un Metopus 3/2
(attaque / défense), le bilan était 108 / 93 / 76 ; avec 2/4 et 3/3, 108 / 93 / 99.

**Écart de puissance dû aux troupes** (puissance d'une cellule = moyenne de son attaque et de
sa défense × 5, `packages/core/src/power.ts:43-45`) : la Diatomée vaut une Venimeuse ; Beggiatoa
et Metopus donnent +5 % de puissance totale des jours 6 à 13 ; l'Érythropsidinium +2 à +8 %
des jours 13 à 21 ; les troupes du corps +3 à +5 % des jours 19 à 21. Sans effet sur l'issue
des combats, seulement sur les classements.

**Les trois cibles, au réglage 4 :**

1. bilan de chaque branche à moins de 10 points de 100 : **atteinte**, de justesse à la
   deuxième fourche (Magnétosomes 91, Ocelle 109) ;
2. écart entre deux souffles sous 6 points, hors du jour de crise : **pas atteinte**. Tenue aux
   jours 4 à 8 (3,0 points) et 9 à 16 (0,2). Manquée aux jours 17 à 21 (8,5 points, Fermentation
   +9,4 contre Chimiosynthèse +0,9 ; la crise du jour 19 y pèse, mais l'armée intacte compte
   encore les jours 20 et 21) et 22 à 27 (6,5 points, Photosynthèse +5,3 contre Fermentation
   −1,2). Le réglage du souffle est à reprendre dans RJ-04 avec le vrai moteur ;
3. sortie des eaux le même jour que sans branche (jour 22) : **atteinte** (96 saisons sur 96).

**Ce que les robots y gagnent ou y perdent.** Ils gagnent 2 à 4 % de puissance sur la saison
avec n'importe quel souffle, et une troupe neuve aux jours 4, 9 et 17. Ils ne perdent rien de
leur calendrier (zones, sortie des eaux au jour 22). Entre eux, le contre change les marges
plus que les issues aux fourches 2 et 3, où l'attaque gagne de 72 à 100 % des combats. À la
première fourche, le rang 2 fait presque toute l'armée et le contre décide (de 10 à 97 % de
victoires selon la paire).

**Ce qui n'est pas mesuré :** le temps sans rien à faire (la troupe de rang 3 du jour 9 devrait
le réduire), les trajets des Magnétosomes, le butin des Pseudopodes, l'espionnage de l'Ocelle,
l'adaptation des rivaux, les combos autres que Fermentation et crise, et les organismes simulés
(leur force ne change pas).

**Pour rejouer.** Les outils et leurs relevés sont gardés dans l'atelier, hors du dépôt :
`C:\Users\thier\Desktop\origins-27\research_notes\rj-01-27-chemins\` (`mesure.test.ts`,
`mesure.config.mjs`, `duel.cjs` pour le modèle de combat, `eco2.cjs`, relevés `*.jsonl`). Le
fichier de test appelle `simulateHuman` avec `observe.order`
et `observe.dayEnd`, qui relèvent la partie (troupes, `totalPower`, `modifierPercent`,
`defensePower`, `productionRate`) et retouchent `BALANCE.organelles.mitochondrion.effect`
en mémoire ; une configuration `vitest` qui n'inclut que ce fichier ; commande
`pnpm exec vitest run --config <dossier>/mesure.config.mjs --dir <dossier>` depuis la racine
(environ 11 secondes par saison). Le modèle de combat est un script `node` qui lit les relevés.
Les deux sont à reprendre en vrais tests des robots dans RJ-04.

## 2026-12-07 — La récompense des tutos (TU-07, ADR 0070)

**Intention :** « de faibles récompenses d'avoir effectué les tutos » (le propriétaire). Un
merci, pas une source de revenus : rien qui fasse sauter une étape au début, rien qui compte
face aux quêtes du jour ensuite.

**Changement :**

- `TUTORIAL_REWARD` (`packages/data/src/tutorials.ts`) : la moitié d'un coffre de quête
  normal, sans son énergie, calculée depuis `BALANCE.chests.normal` (80, 40, 6), soit 40 ATP,
  20 lipides et 3 protéines. Aucun chiffre ajouté à `BALANCE` ;
- entière à partir du chapitre des quêtes du jour (palier 4, lu dans la table de déblocage) ;
  divisée par deux (`TUTORIAL_REWARD_STEP`, dans `packages/data/src/tutorials.ts`) pour
  chaque chapitre avant, arrondie vers le bas ;
- une ressource n'est donnée qu'à partir du chapitre où son compteur s'ouvre.

**Mesure avant :** aucune récompense.

**Mesure après** (calculée par `tutorialLoot` sur les 37 tutos) :

| Chapitre (palier) | Par tuto (ATP / lipides / protéines) | Ce que le joueur a sous la main                 |
| ----------------- | ------------------------------------ | ----------------------------------------------- |
| I (0)             | 2 / 0 / 0                            | 1 ATP pour 10 touchers ; Mitochondrie à 1 ATP   |
| II (1)            | 5 / 0 / 0                            | Vacuole à 60 ATP                                |
| III (2)           | 10 / 5 / 0                           | améliorations à 20 ou 30 lipides                |
| IV (3)            | 20 / 10 / 0                          |                                                 |
| V à XIII (4 à 12) | 40 / 20 / 3                          | trois coffres de quête par jour, de 80 / 40 / 6 |

Sur toute la saison, si le joueur finit tous les tutos : 1 297 ATP, 645 lipides et
93 protéines. C'est autant qu'environ seize coffres de quête normaux, soit un peu plus de cinq
jours de quêtes, étalé sur 37 gestes uniques.

**Ce qui n'est pas mesuré :** les robots joueurs ne font pas de tutos, leurs temps ne changent
pas. Le nombre de récompenses reçues se lira dans le geste `tutoReward`, à côté des tutos finis
(TU-05).

## 2026-12-07 — Les chasses sans tirage (R-27)

**Intention :** plus aucun hasard dans l'issue d'une chasse (ADR 0018, règle B-25). Le
propriétaire, le 07/12/2026, après l'audit des 200 saisons : « Enlevons ce hasard. »

**Changement :** le groupe gagne s'il est plus fort que la proie ; à égalité, la proie
s'échappe. Toucher la proie pendant le combat double la force du groupe
(`BALANCE.hunt.strikeAttackPercent` : 100). `certainFromPercent` et `unattendedPenaltyPercent`
disparaissent. Le robot joueur (`bots/src/human.ts`) ne part plus qu'avec un groupe qui gagne
même sans toucher. Les robots mesurés ci-dessous (`bots/src/simulate.ts`) gardent leurs
seuils : le débutant part dès 4 cellules, le soigneux dès 50 % (une égalité perdue s'il ne
touche pas), l'appliqué touche toujours.

**Mesure** (`simulate`, 20 graines par robot, 6 heures de jeu, but : 30 chasses gagnées) :

| Robot    | Première chasse gagnée (médiane) | Gagnées   | Perdues | Deuxième mutation (médiane) |
| -------- | -------------------------------- | --------- | ------- | --------------------------- |
| appliqué | 12 min → 12 min                  | 416 → 416 | 0 → 0   | 20 min → 20 min             |
| débutant | 16 min → 14 min                  | 325 → 384 | 86 → 24 | 52 min → 52 min             |
| absent   | aucune en 6 h → aucune           | 0 → 0     | 0 → 0   | —                           |

**Lecture :** l'appliqué touche toujours la proie : rien ne change pour lui. Le débutant, qui
ne touche pas, ne perd plus que les chasses où son groupe était trop faible, et il le sait
avant de partir : la fiche annonce « victoire » ou « défaite » avec les deux forces. Aucune
défaite ne ramène un robot à zéro cellule (au moins 4 restent).

## 2026-12-07 — Le pillage au cœur du jeu (ADR 0073, décisions 2 à 6)

**Intention :** on peut perdre contre les organismes simulés, et piller rapporte plus que rester
tranquille. Sur 27 jours, 8 graines par profil :

- « deux » (2 visites de 10 min, aucun pillage) : 15 à 40 % d'attaques subies réussies, et un
  rang final entre 50 et 100 ;
- « dix » (10 visites de 5 min, 2 pillages par jour) : moins de 10 % d'attaques subies réussies ;
- « pillard » (10 visites de 5 min, 6 pillages par jour, nouveau) : plus fort que « dix » ;
- rien ne casse : première session, faim, sortie des eaux, cibles des robots, petits
  déplacements.

**Mesure :** hors dépôt (`research_notes/reequilibrage`), `simulateHuman`, graines 1 à 8, monde
`1000 + 7 × graine`, place `13 × graine mod 500`. Le rang est celui de la fermeture. « Attaques
subies réussies » : la part des attaques des organismes que la défense n'a pas repoussées.

### Les chiffres changés, de l'ancienne valeur à la nouvelle

**Le butin d'un organisme** (`BALANCE.rivals`, valeur au jour 1 + ajout par jour) :

| Ressource | Avant      | Après           |
| --------- | ---------- | --------------- |
| sucre     | 150 + 60/j | 4 000 + 2 200/j |
| briques   | 80 + 30/j  | 2 000 + 1 100/j |
| protéines | 40 + 15/j  | 240 + 100/j     |

**La garde et l'attaque d'un organisme moyen.** Avant, deux droites : garde `12 + 7 × (jour − 1)`,
attaque `8 + 5 × (jour − 1)`. Après, deux courbes (des points [jour, valeur], la ligne droite
entre deux points), multipliées comme avant par le tempérament (70 à 130 %), puis par le
caractère :

| Jour | Garde avant | Garde après | Attaque avant | Attaque après |
| ---- | ----------- | ----------- | ------------- | ------------- |
| 1    | 12          | 12          | 8             | 12            |
| 3    | 26          | 26          | 18            | 24            |
| 5    | 40          | 80          | 28            | 50            |
| 7    | 54          | 126         | 38            | 100           |
| 10   | 75          | 400         | 53            | 140           |
| 14   | 103         | 830         | 73            | 340           |
| 18   | 131         | 850         | 93            | 800           |
| 21   | 152         | 1 100       | 108           | 1 150         |
| 24   | 173         | 1 250       | 123           | 1 650         |
| 27   | 194         | 1 350       | 138           | 2 000         |

L'attaque des jours 1 à 5 monte peu exprès. Un pillard vient bien plus souvent qu'un paisible et
attaque à 160 % : l'attaque moyenne d'un attaquant est environ 40 % plus forte que celle de
l'organisme moyen. Une première version de la courbe (28, 56, 73 aux jours 1, 3 et 5) cassait
« une bonne défense repousse bien plus souvent qu'une cellule nue » (`rivals.test.ts`) ; elle a
été abaissée aux valeurs du tableau.

**Les caractères** (nouveaux, `BALANCE.rivals.characters`). Attaque, garde et réserve en
pourcentage de l'organisme moyen ; « envie » : son poids quand on tire qui vient attaquer ;
« groupe dehors » et « rancune » : ce que devient son envie quand le joueur a un groupe dehors,
ou quand il vient de le piller :

| Caractère    | Part | Attaque | Garde | Réserve | Envie | Groupe dehors | Rancune |
| ------------ | ---- | ------- | ----- | ------- | ----- | ------------- | ------- |
| pillard      | 1/4  | 160 %   | 60 %  | 70 %    | 60    | 100 %         | 100 %   |
| défensif     | 1/4  | 60 %    | 170 % | 100 %   | 8     | 100 %         | 600 %   |
| paisible     | 1/4  | 50 %    | 60 %  | 170 %   | 1     | 100 %         | 100 %   |
| opportuniste | 1/4  | 100 %   | 100 % | 100 %   | 15    | 600 %         | 400 %   |

La rancune (`grudgeHours` : 24, nouveau) compte à partir de la réouverture de la place pillée
(retour du groupe, plus les 2 heures de repos du rival) : elle dure donc environ 26 heures après
le combat, et vaut aussi après un pillage raté.

**Les protections :**

- `raid.proteinSharePercent` (la part des protéines d'un organisme qu'un pillage peut prendre) :
  20 → 30 % ;
- `versus.weeklyLootPercent` (ce qu'un humain peut perdre par semaine au profit d'autres
  humains) : 50 → 70 %.

**Les coûts :**

- les évolutions : 130 → 150 % par niveau (`research.costGrowthPercent`). Au-delà de 155 %, le
  dernier niveau ne tient plus dans la Réserve (`evolutions.test.ts`) ;
- les rangs supérieurs des organites, niveaux 6 à 20 : 130 → 137 % par niveau
  (`higherRanks.costGrowthPercent`). Au-delà de 137 %, le dixième niveau coûterait plus de cinq
  fois le cinquième, contre la promesse « moins vite qu'avant » du palier 10 (`tier10.test.ts`) ;
- le coût des organites jusqu'au niveau 5 ne change pas.

**Les renforts des alliés** (`alliance.reinforcements.percent`) : 15 → 2 % de la garde de chaque
allié à moins de 25 cases. La garde ayant grandi, l'aide d'un allié moyen change ainsi (garde ×
pourcentage ; on entre dans une alliance au jour 9) :

| Jour | Aide avant | Aide après | Écart |
| ---- | ---------- | ---------- | ----- |
| 9    | 10,2       | 6,2        | −39 % |
| 10   | 11,3       | 8,0        | −29 % |
| 12   | 13,3       | 12,3       | −8 %  |
| 13   | 14,4       | 14,5       | 0 %   |
| 14   | 15,4       | 16,6       | +7 %  |
| 18   | 19,6       | 17,0       | −13 % |
| 21   | 22,8       | 22,0       | −4 %  |
| 27   | 29,1       | 27,0       | −7 %  |

Juste après le recrutement, l'aide est donc nettement plus faible qu'avant ; elle revient au
niveau d'avant vers le jour 13, puis reste à moins de 15 % près. Avec 15 %, elle aurait été
environ sept fois plus forte qu'avant contre les organismes, le Léviathan et les autres joueurs.

**Le classement des organismes** (`ranking`) : les troupes médianes grandissent plus vite, et la
tête s'écarte un peu plus.

| Troupes médianes, jour | 9     | 13    | 17    | 21     | 25     | 27     |
| ---------------------- | ----- | ----- | ----- | ------ | ------ | ------ |
| avant                  | 1 600 | 2 000 | 2 900 | 4 800  | 5 700  | 6 000  |
| après                  | 2 400 | 3 600 | 5 200 | 10 000 | 11 300 | 12 600 |

L'élan des plus ambitieux (`drive`, aux centiles 95, 99 et 100) : 370 / 500 / 575 →
430 / 650 / 800.

**Le robot joueur** (`packages/bots`, sans chiffre de jeu) : plus de plafond de dix naissances
par visite, la file tourne pendant l'absence ; il économise pour remonter d'une zone avant de
faire naître ; il envoie le groupe qu'il faut (la force pour battre un organisme moyen et la
place pour le butin) ; il compte son butin moyen pour nourrir son armée, en plus de 85 % de sa
production. Ces 85 % sont ceux qui tiennent la cible des petits déplacements (environ six
heures de production nette par traversée, validée par le propriétaire) : un essai à 70 % faisait
tomber la traversée de la zone 0 à 2 h 30.

### Ce que chaque étape a montré

| Étape | Changement                                                                   | Ce que la mesure a montré                                                                                   |
| ----- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| 1     | caractère, envie d'attaquer, courbes (sans changer les chiffres)             | rien ne bouge : les courbes redonnent les droites d'avant                                                   |
| 2     | garde et attaque plus fortes, butin plus gros, coûts plus chers              | « deux » est attaqué avec succès ; le pillard finit sous « dix » : ses pertes dépassent ses naissances      |
| 3     | le robot envoie le groupe qu'il faut et compte le butin pour nourrir l'armée | sans effet sur le pillard : la réserve est pleine et le robot ne faisait naître que dix cellules par visite |
| 4     | plus de plafond de dix naissances : la file tourne pendant l'absence         | le pillard passe devant « dix » ; mais « deux » ne sort plus des eaux (l'armée mange l'épargne)             |
| 5     | le robot économise pour remonter d'une zone avant de faire naître            | sortie des eaux au jour 22 pour tous ; « deux » devient bien plus fort (5 % d'attaques réussies, rang 23)   |
| 6     | attaque des organismes plus forte du jour 7 au jour 27                       | « deux » à environ 30 % ; deux tests du moteur rappellent les renforts et le début de partie                |
| 7     | renforts 15 → 2 % ; attaque des jours 1 à 5 abaissée par rapport à l'étape 6 | les tests du moteur passent ; « deux » reste entre 15 et 40 %                                               |
| 8     | évolutions 150 %, rangs supérieurs 137 % par niveau                          | au plus ce que permettent la Réserve et la promesse du palier 10                                            |
| 9     | classement : troupes médianes du jour 9 au jour 27, tête plus haute          | « deux » entre les rangs 50 et 100 ; « dix » jamais premier d'office                                        |
| 10    | sel du caractère propre à ce tirage (il partageait celui des zones)          | les caractères changent de place ; les cibles tiennent (tableau ci-dessous)                                 |

### Mesure avant et après

**Avant** (`main` du 07/12, chasses sans hasard comprises) :

| Profil  | Rang final (médiane, min-max) | Puissance | Attaques subies réussies | Pillages gagnés / perdus | Faim | Sortie des eaux |
| ------- | ----------------------------- | --------- | ------------------------ | ------------------------ | ---- | --------------- |
| deux    | 2 (1-13)                      | 46 074    | 0,0 %                    | 0 / 0                    | 0    | jour 22         |
| trois   | 2,5 (1-10)                    | 46 828    | 0,3 %                    | 26 / 0                   | 0    | jour 22         |
| dix     | 1 (1-1)                       | 65 281    | 0,0 %                    | 52 / 0                   | 0    | jour 22         |
| pillard | 1 (1-1)                       | 71 098    | 0,0 %                    | 156 / 0                  | 0    | jour 22         |

**Après** (moyennes par saison, sauf le rang) :

| Profil  | Rang final (médiane, min-max) | Puissance | Attaques subies réussies | Pillages gagnés / perdus | Faim (cellules, 8 saisons) | Sortie des eaux |
| ------- | ----------------------------- | --------- | ------------------------ | ------------------------ | -------------------------- | --------------- |
| deux    | 64,5 (30-128)                 | 40 162    | 31,4 %                   | 0 / 0                    | 0                          | jour 22         |
| trois   | 48,5 (18-132)                 | 46 263    | 6,3 %                    | 26 / 0                   | 62 (une saison)            | jour 22         |
| dix     | 14 (7-30)                     | 73 380    | 2,3 %                    | 52 / 0                   | 95 (une saison)            | jour 22         |
| pillard | 11,5 (7-31)                   | 76 530    | 0,3 %                    | 156 / 0                  | 0                          | jour 22         |

« dix » n'est jamais premier à partir du jour 9 ; le pillard l'est deux jours, sur une graine.
Aucun des quatre n'a été « trop pauvre » au point de ne rien pouvoir lancer.

### Ce qui n'atteint pas sa cible

- **Aucun pillage perdu** en 32 saisons (0 sur 1 872). Le butin est si gros que le robot envoie
  toute son armée pour le porter ; elle dépasse de loin la garde d'un organisme, même défensif.
  Le pillage coûte des cellules (2 % du groupe au moins à chaque fois), mais il ne rate jamais.
  La garde ne peut pas monter beaucoup sans casser l'échelle des forces (`scale.test.ts`).
- **La faim pendant une anoxie.** Sur une des huit graines (monde 1056), une anoxie (−30 % de
  production pendant 16 heures) affame une armée nourrie à 85 % : 62 cellules pour « trois »,
  95 pour « dix », sur des armées de 800 et 1 700 cellules. Le robot d'avant, limité à dix
  naissances par visite, n'atteignait jamais ce plafond. Un vrai joueur à 85 % le peut aussi :
  une règle reste à décider (une famine qui s'arrête dès que la production nourrit ce qui reste,
  ou une anoxie plus douce).
- **« trois » finit devant « deux »** depuis que l'armée de « deux » est plus souvent battue ; ce
  n'est pas une cible.

## 2026-12-07 — Les 27 chemins : la fourche du souffle, construite mais fermée (RJ-04)

**Intention :** construire la première fourche (Photosynthèse, Chimiosynthèse, Fermentation)
dans les données, le moteur, le serveur et les robots, sans rien ouvrir en ligne (ADR 0077). Les
chiffres sont ceux de la spécification (`docs/specs/2026-12-06-les-27-chemins-design.md`,
parties 4 à 6) ; aucun chiffre existant ne change.

**Changement :** chiffres nouveaux seulement, dans `packages/data/src/paths.ts` et `troops.ts` :

- le contre : ×2 et ×½ (`counter`, 200 et 50 %), le cercle Photosynthèse → Fermentation →
  Chimiosynthèse → Photosynthèse, la fourche au palier 7 ;
- les effets : Photosynthèse +3 % de sucre et +4 points par zone vers la lumière ;
  Chimiosynthèse +18 % et −5 points par zone ; Fermentation +8 %, sans perte sans air (zone
  anoxique et crise anoxique) ;
- les troupes : Diatomée 1/4/3, entretien 2, 60/50/2, 60 s ; Beggiatoa 4/2/1, 2, 90/30/4,
  60 s ; Metopus 3/3/2, 2, 70/40/3, 50 s.

Le ×½ s'arrondit au-dessus, cellule par cellule (les forces restent entières, jamais nulles).

**Mesure avant (le jeu en ligne) :** rien ne change pour un joueur : la fourche est refusée à
tous, aucune troupe de branche ne naît ni ne s'affiche. Les robots sans aperçu jouent
exactement la même saison qu'avant (tests des robots inchangés, sauvegardes figées relues à
l'identique). La mesure des quatre profils après l'ADR 0073 (entrée précédente) reste donc
celle du jeu en ligne.

**Mesure après (robots avec l'aperçu, profil « dix », monde 27, graines 30 à 38, trois par
branche, 27 jours ; comparés à la même graine sans branche) :**

| Branche        | Jour du choix | Puissance jour 8 | Jour 12 | Jour 17 | Jour 21 | Jour 27 |
| -------------- | ------------- | ---------------- | ------- | ------- | ------- | ------- |
| Photosynthèse  | 4 (3 sur 3)   | +3,0 %           | +4,1 %  | +0,9 %  | +3,8 %  | +3,4 %  |
| Chimiosynthèse | 4 (3 sur 3)   | +9,7 %           | +9,2 %  | +2,7 %  | −0,8 %  | −0,7 %  |
| Fermentation   | 4 (3 sur 3)   | +7,9 %           | +9,2 %  | +2,5 %  | +0,6 %  | +1,0 %  |

(médianes de trois graines). L'écart entre les souffles est de 5 à 7 points du jour 8 au
jour 12, puis de 2 à 4,6 points ; en fin de saison, 4,1 points (Photosynthèse devant). C'est
sous la cible de 6 points de RJ-09 en fin de saison, au-dessus dans les premiers jours ; à
régler par RJ-09, pas ici. Les robots font naître leur troupe de branche pour une naissance
sur deux au rang 2 : 80 à 95 cellules de branche par saison.

**Victoires entre branches :** les robots ne perdent jamais un pillage (0 sur 432, comme avant :
c'est le constat G1 de l'audit du 07/12/2026) ; la matrice des pillages ne dit donc rien du
contre. En défense, 19 attaques perdues sur 341, dont 11 contre des organismes de la
Fermentation (7 pour la Photosynthèse, qui la bat pourtant) : neuf saisons ne suffisent pas à
lire le contre. À refaire avec RJ-09, sur plus de graines, quand les pillages pourront échouer.

**Mesures en ligne prévues (C-17), sans table nouvelle :** chaque choix est noté dans
`usage_ordres` sous le type `choosePath:<branche>`, jour par jour (combien de joueurs prennent
chaque branche, et à quel jour) ; chaque duel entre humains garde les branches des deux camps
dans `attaques.resultat` (`paths`), pour la matrice des victoires. La requête qui les lit
reste à écrire avec RJ-09.

## 2026-12-07 — Les 27 chemins : la fourche de la perception, construite mais fermée (RJ-07)

**Intention :** construire la deuxième fourche (Magnétosomes, Ocelle, Pseudopodes ; à l'écran
Boussole, Œil, Englobeuse) dans les données, le moteur, le serveur et les robots, sans rien
ouvrir en ligne (ADR 0077). Les chiffres sont ceux de la spécification
(`docs/specs/2026-12-06-les-27-chemins-design.md`, parties 4 à 6) ; aucun chiffre existant ne
change. Rien n'est réglé ici : c'est RJ-09.

**Changement :** chiffres nouveaux seulement, dans `packages/data/src/paths.ts` et `troops.ts` :

- la fourche au palier 9 (jour 9), après celle du souffle ; le cercle Ocelle → Magnétosomes →
  Pseudopodes → Ocelle, avec le même ×2 et ×½ que le souffle ;
- les effets : Magnétosomes, trajets −20 % ; Ocelle, deux niveaux d'espion de plus (pour
  espionner et pour déjouer), préavis d'attaque de 30 minutes au lieu de 10, défense +15 % ;
  Pseudopodes, butin porté +25 % et protéines de chasse +15 % ;
- les troupes (rang 3, entretien 3) : Nauplius 8/2/5, 200/90/12, 110 s ; Érythropsidinium
  4/11/3, 160/160/12, 150 s ; Foraminifère 6/4/9, 190/120/10, 150 s.

**Mesure avant (le jeu en ligne) :** rien ne change pour un joueur : la fourche est refusée à
tous, aucune troupe de la perception ne naît ni ne s'affiche. Les robots sans aperçu jouent la
même saison qu'avant (tests des robots inchangés). Les sauvegardes passent en version 17 ; une
partie qui n'a pris aucune branche se réécrit à l'identique, au numéro près.

**Mesure après (robots avec l'aperçu, profil « dix », monde 27, graines 30 à 38, 27 jours) :**
chaque graine joue la même saison deux fois, avec le souffle seul (`paths: ["breath"]`) puis
avec le souffle et la perception (`paths: true`). Les graines 30 à 38 font les neuf paires
souffle × perception, trois par branche de la perception. Écart de puissance dû à la
perception, médiane de trois graines :

| Perception   | Jour du choix | Jour 9  | Jour 10 | Jour 12 | Jour 13 | Jour 17 | Jour 21 | Jour 27 |
| ------------ | ------------- | ------- | ------- | ------- | ------- | ------- | ------- | ------- |
| Ocelle       | 9 (3 sur 3)   | +14,7 % | +20,8 % | +23,8 % | +18,5 % | +9,5 %  | +1,0 %  | +0,2 %  |
| Magnétosomes | 9 (3 sur 3)   | +3,4 %  | +4,8 %  | +5,7 %  | +3,8 %  | +0,4 %  | 0,0 %   | −1,7 %  |
| Pseudopodes  | 9 (3 sur 3)   | +3,4 %  | +5,4 %  | +5,7 %  | +4,3 %  | +1,5 %  | −1,0 %  | −1,7 %  |

**L'écart entre les branches de la perception** est de 11 à 18 points du jour 9 au jour 13
(Ocelle devant), de 8 à 9 points au jour 17, puis de 1 à 2 points du jour 21 à la fin. Il vient
surtout de la puissance elle-même : une cellule fille y compte pour son attaque plus sa défense
(`troopPower`, `packages/core/src/power.ts`). L'Érythropsidinium vaut 4 + 11 = 15, le Nauplius
et le Foraminifère 8 + 2 et 6 + 4 = 10 ; les robots en font naître autant (206 à 226 par
saison). Le +15 % de défense de l'Ocelle ne compte pas dans la puissance. Les troupes de rang 3
à gènes ont le même écart (Tardigrade 16, Rotifère 11, Copépode 9). C'est au-dessus de la cible
de 6 points de RJ-09 au milieu de la saison, en dessous en fin de saison : à régler par RJ-09
(chiffres des troupes ou poids de la défense dans la puissance), pas ici.

**Après la relecture du gardien** (mêmes graines, même profil) : la Boussole raccourcit aussi
les chasses de proies (−20 % sur l'aller et le retour, la fenêtre du combat inchangée) ; la
cellule de la perception ne remplace plus une naissance de rang 1, seulement de son rang ou du
rang 2 ; l'Œil n'empêche plus de partir que dans les 10 dernières minutes, comme tout le monde.
Le tableau ci-dessus ne bouge pas : mêmes puissances, mêmes cellules de branche (206 à 226), et
une seule chasse gagnée de plus sur une saison (Magnétosomes, 447 au lieu de 446). Les robots ne
faisaient en pratique jamais naître la cellule de la perception à la place d'une de rang 1.

Le souffle ne change rien à l'ordre : à perception égale, les trois souffles gagnent à peu près
autant (Ocelle : +23,8 %, +22,4 % et +26,9 % au jour 12).

**Combats :** les robots ne perdent toujours aucun pillage (52 sur 52 par saison, avec ou sans
perception) ; les attaques subies varient d'au plus 5 sur une saison entre les deux variantes.
Le contre de la perception n'est donc pas lisible dans ces saisons, comme celui du souffle
(entrée RJ-04).

**Espionnage :** les robots n'espionnent jamais (aucun ordre `spyRival` dans
`packages/bots/src/human.ts`). Ni les deux niveaux de l'Œil ni la part des attaques précédées
d'un espionnage ne se mesurent donc par les robots ; les tests du moteur les vérifient
(`packages/core/src/paths-sense.test.ts`). Apprendre aux robots à espionner change le jeu des
robots en ligne : à décider avec RJ-09.

**Mesures en ligne prévues (C-17), sans table nouvelle :** le choix est noté dans
`usage_ordres` sous `choosePath:<branche>` (comme le souffle) ; une attaque d'un joueur qui a
pris sa perception est notée `sendRaid:<branche>:spied` si un rapport d'espionnage de la même
cible était encore valable, `sendRaid:<branche>:blind` sinon ; sans perception, `sendRaid` comme
avant. Les duels gardent les branches des deux camps, perception comprise, dans
`attaques.resultat`. La requête qui les lit reste à écrire avec RJ-09.

## 2026-12-07 — Les 27 chemins : la fourche du corps, construite mais fermée (RJ-08)

**Intention :** construire la troisième fourche (à l'écran Coque, Colonie, Grand prédateur)
dans les données, le moteur, le serveur et les robots, sans rien ouvrir en ligne (ADR 0077).
Les chiffres sont ceux de la spécification (`docs/specs/2026-12-06-les-27-chemins-design.md`,
parties 4 à 6) ; aucun chiffre existant ne change. Rien n'est réglé ici : c'est RJ-09.

**Changement :** chiffres nouveaux seulement, dans `packages/data/src/paths.ts` et
`packages/data/src/path-troops.ts` :

- la fourche au palier 11 (jour 17), après celle de la perception ; le cercle Coque → Grand
  prédateur → Colonie → Coque, avec le même ×2 et ×½ que les deux autres fourches ;
- les effets : Coque, défense +15 % ; Colonie, entretien de toutes les cellules filles −10 % ;
  Grand prédateur, attaque +15 % ;
- les troupes (rang 4, entretien 5, palier 11) : Cuirassée de craie (Coccolithophore) 6/24/4,
  380/380/30, 300 s ; Sphère (Volvox) 14/14/6, 450/300/25, 240 s ; Peigne (Cténophore) 22/6/4,
  540/220/30, 300 s. Elles n'ont pas de proie favorite : leur force est le contre du corps.

**Mesure avant (le jeu en ligne) :** rien ne change pour un joueur : la fourche est refusée à
tous, aucune troupe du corps ne naît ni ne s'affiche. Les robots sans aperçu jouent la même
saison qu'avant. Les sauvegardes passent en version 18 ; une partie qui n'a pas pris de corps
se réécrit à l'identique, au numéro près. Le tirage des organismes simulés ne bouge pas : les
empreintes du souffle et de la perception sont les mêmes avant et après (tests de
`packages/core/src/paths.test.ts`) ; le corps est tiré après eux, dans la même suite.

**Mesure après (robots avec l'aperçu, profil « dix », monde 27, graines 0 à 26, 27 jours) :**
chaque graine joue la même saison deux fois, avec le souffle et la perception
(`paths: ["breath", "sense"]`) puis avec les trois fourches (`paths: true`). Les graines 0 à 26
font les 27 espèces, neuf par corps ; les 27 sont menées au bout et chaque corps est choisi au
jour 17. Écart de puissance dû au corps, médiane de neuf graines :

| Corps           | Jour 17 | Jour 18 | Jour 19 | Jour 21 | Jour 24 | Jour 27 |
| --------------- | ------- | ------- | ------- | ------- | ------- | ------- |
| Coque           | +1,6 %  | +1,9 %  | +5,8 %  | +2,5 %  | +1,4 %  | +1,3 %  |
| Colonie         | +34,8 % | +33,2 % | +38,0 % | +32,4 % | +28,0 % | +26,1 % |
| Grand prédateur | +1,1 %  | +1,3 %  | +4,7 %  | +1,2 %  | +0,5 %  | +0,3 %  |

**L'écart entre les branches du corps** est de 34 points au jour 17, puis de 32, 33, 31, 28 et
26 points : très au-dessus de la cible de 6 points de RJ-09, tout le temps. La Colonie est seule
devant. Les robots font naître des cellules tant qu'il reste de la place dans un budget
d'entretien (`upkeepBudget`, `packages/bots/src/raider.ts`) ; avec 10 % d'entretien en moins, le
même budget nourrit une armée plus grande. Armée médiane de la Colonie : 1 164 cellules contre
983 au jour 19, 1 008 contre 774 au jour 27 ; puissance de fermeture 53 960 contre 42 582 ; rang
médian de fermeture 33 contre 52. Le gain d'armée (+30 % au jour 27) dépasse les 11 % que
l'entretien seul laisserait attendre ; ce qui fait le reste n'est pas isolé ici.

La Coque et le Grand prédateur ne changent presque pas la puissance : leurs +15 % de défense et
d'attaque n'y comptent pas (comme la défense de l'Œil, entrée RJ-07), et leur armée reste la
même (764 contre 763, 752 contre 742 au jour 27). Les trois troupes valent à peu près autant
dans la puissance (6 + 24 = 30, 14 + 14 = 28, 22 + 6 = 28) ; les robots en font naître 113 à 166
(Coque), 210 à 266 (Colonie) et 111 à 204 (Grand prédateur) par saison.

Le souffle change un peu le gain de la Colonie au jour 27 : 21 à 28 % avec la Photosynthèse, 21
à 26 % avec la Chimiosynthèse, environ 31 % avec la Fermentation. Une graine Photosynthèse et
Grand prédateur gagne 35,7 % au jour 27, seule de son espèce : à revoir avec RJ-09 avant d'en
tirer quoi que ce soit.

**Combats (jours 17 à 27, 27 graines) :** les robots ne perdent toujours aucun pillage (594 sur
594, avec ou sans corps). Attaques subies perdues : 12 sur 472 avec le corps, 31 sur 470 sans ;
sans corps, 21 des 31 viennent d'organismes de la Colonie (21 sur 110), avec corps 3 sur 111.
C'est trop peu de défaites pour lire le contre du corps, comme pour le souffle et la perception.

**Adaptation des organismes (spécification, partie 9) : pas construite.** Elle demande le corps
le plus choisi par les humains d'un monde, compté et arrêté à la fin de chaque époque ; ce
compte n'existe pas encore (les cartes des humains ne portent pas leurs branches). Le repli
« celui qui bat le corps du joueur » ferait des organismes tournés contre chaque joueur,
différents de ceux de ses voisins : les robots mesureraient une règle que le jeu en ligne
n'aurait pas. Les organismes gardent donc leur corps tiré. Ce qu'il faut : un compte écrit par
le serveur (avec sa purge) ou la vitrine `paths` avec l'heure de chaque choix, passé au moteur
comme la foule.

**Mesures en ligne prévues (C-17), sans table nouvelle :** le choix du corps est noté dans
`usage_ordres` sous `choosePath:<corps>:<souffle>:<perception>`, l'espèce entière, sans
identifiant de joueur ; un refus est noté de même. Les duels gardent les trois branches des
deux camps dans `attaques.resultat`. La requête qui les lit reste à écrire avec RJ-09.

## 2026-12-08 — Les 27 chemins : le réglage des branches sans risque (RJ-09, ADR 0079)

**Intentions :**

1. La Colonie baisse (ADR 0079, décision 2). Notre but : qu'elle ne soit plus la meilleure
   branche du corps (lecture de l'ADR 0079). Dans chaque fourche, les branches **sans risque**
   finissent à moins de 6 points d'écart de puissance (ADR 0079, décision 4). Une branche
   offensive, le Grand prédateur, n'y est pas tenue.
2. La suite 2 de l'audit des 27 chemins (`docs/audits/2026-12-08-audit-27-chemins.md`) :
   ramener l'Œil et la Boussole sous les 6 points, et régler l'écart du souffle après le jour 17. La session « Audit » a rapporté que le propriétaire l'avait reprise ; le texte cité est
   celui que cette session a transmis, qui reprend la suite 2 en substance, pas mot pour mot ;
   les mots du propriétaire ne nous sont pas connus (ADR 0079, « Ce que le propriétaire a dit »). Ce sont des branches sans risque :
   la cible de 6 points s'y applique.
3. Le Grand prédateur rapporte plus à qui attaque bien, avec plus de risque, sans malus de
   branche (ADR 0079, décision 3 ; ADR 0069, décision 7).

**Méthode.** Toujours la même graine jouée deux fois, avec et sans la fourche mesurée, et l'écart
de puissance de l'une à l'autre (médiane de neuf graines par branche). Les autres fourches sont
prises dans les deux saisons. Le souffle : sans fourche, puis le souffle seul
(`paths: ["breath"]`) ; la perception : le souffle seul, puis le souffle et la perception ; le
corps : le souffle et la perception, puis les trois (`paths: true`). Graines 0 à 26 (les 27
espèces, neuf par branche), 27 jours, dans deux séries de mondes :

- **monde 27** : graine du monde 27, place 4 (celles de RJ-04 à RJ-08) ;
- **mondes de l'audit** : graine du monde 1000 + 7 × graine, place 13 × graine modulo 500 (ceux
  de l'audit, un monde par graine).

Les rythmes sont ceux de `HumanProfile` (`packages/bots/src/profiles.ts`) : « dix »
(`HUMAN_TEN_A_DAY`, deux pillages par jour), « agressif » (le même, six pillages par jour) et
« récolteur » (le même, aucun pillage). Les deux derniers ne sont que des réglages de
`simulateHuman`, pas des profils du dépôt. Le programme de mesure est hors du dépôt.

**Pourquoi l'audit et RJ-08 ne disaient pas la même chose sur la Colonie** (+7,5 à +15 points
contre +26 à +38). L'audit compare chaque saison à des saisons **d'autres mondes** sans fourche
(le témoin) : l'écart d'un monde à l'autre est plus grand que l'effet d'une branche (par
exemple, au rythme « dix », Colonie +0,5 % et Grand prédateur −13,2 % à la fermeture contre ce
témoin). Et dans ses mondes, la Colonie ne sert presque à rien (ci-dessous). Nous retenons la
mesure par paires (la même graine avec et sans), dans les deux séries de mondes.

### La Colonie : d'où venait son avance

Les bonus d'entretien **s'additionnent** (`modifierPercent`, `packages/core/src/stats.ts`) :
Noyau (−2 % par niveau au-delà du premier), évolution Frugalité (−3 % par niveau), entretien
partagé de l'alliance (−3 % par niveau), mutation Dormance (−15 %), avec un plancher à −75 %
(`BALANCE.modifierFloorPercent`). Chez les robots du monde 27, ils font déjà **−54 % au jour 17
et −61 % au jour 27**. Les 10 points de la Colonie se retirent alors d'un entretien déjà réduit :
de 46 à 36 % du prix de départ au jour 17, soit **−22 % d'entretien réel** ; de 39 à 29 % au
jour 27, **−26 %**. Les robots font naître des cellules tant que leur budget d'entretien le
permet (`upkeepBudget`, `packages/bots/src/raider.ts`) : le même budget nourrit une armée
d'entretien 28 à 35 % plus grande, faite surtout de cellules de rang 4. C'est le gain mesuré
par RJ-08 (+26 à +38 %), et ce qui n'y était pas expliqué.

Dans les mondes de l'audit, les robots touchent le plancher de −75 % dès le jour 13 (médiane) :
la Colonie, à −10 % comme à −2 %, n'y ajoute rien. Son effet dépend donc surtout de la distance
au plancher.

**Changement :** `BALANCE.paths.branches.colony`, entretien **−10 % → −2 %**. Deux points
allègent l'entretien réel de 4 à 5 % aux niveaux des robots du monde 27. Un test du moteur le
garde (`packages/core/src/paths-body.test.ts` : de −54 à −60 % d'autres bonus, la Colonie
n'allège pas l'entretien réel de plus de 6 %) ; il échoue avec −10.

**Corps, monde 27, gain de puissance dû au corps, médiane de neuf graines :**

| Corps (rythme)         | Jour 17      | Jour 18       | Jour 19       | Jour 21      | Jour 24      | Jour 27      |
| ---------------------- | ------------ | ------------- | ------------- | ------------ | ------------ | ------------ |
| Coque (dix)            | +1,6 → +1,7  | +1,9 → +2,6   | +5,8 → +6,0   | +2,5 → +2,5  | +1,4 → +1,5  | +1,3 → +1,1  |
| Colonie (dix)          | +34,8 → +6,8 | +33,2 → +7,0  | +38,0 → +9,6  | +32,4 → +6,4 | +28,0 → +5,4 | +26,1 → +4,6 |
| Grand prédateur (dix)  | +1,1 → +1,1  | +1,3 → +1,1   | +4,7 → +4,7   | +1,2 → +1,2  | +0,5 → +0,4  | +0,3 → +0,4  |
| Coque (agressif)       | +3,1 → +3,4  | +5,6 → +5,7   | +7,9 → +8,7   | +2,0 → +2,3  | +0,8 → +0,8  | +0,2 → −0,3  |
| Colonie (agressif)     | +34,0 → +7,4 | +33,6 → +10,2 | +38,4 → +11,6 | +29,1 → +6,0 | +27,6 → +4,9 | +29,7 → +5,4 |
| Grand prédateur (agr.) | +1,7 → +1,8  | +5,2 → +5,3   | +7,2 → +7,3   | −0,1 → 0,0   | −0,2 → −0,2  | 0,0 → +0,4   |
| Coque (récolteur)      | +0,5 → +0,5  | +1,1 → +1,1   | +4,1 → +4,1   | +1,3 → +1,6  | −3,6 → −3,3  | −1,7 → −1,3  |
| Colonie (récolteur)    | +35,1 → +6,3 | +32,4 → +6,3  | +37,2 → +8,7  | +33,8 → +8,3 | +27,8 → +4,6 | +29,6 → +5,0 |
| Grand prédateur (réc.) | +0,7 → +0,6  | +1,2 → +1,2   | +3,6 → +3,6   | +3,1 → +3,4  | +1,0 → +1,0  | +1,5 → +1,6  |

(avant → après ; « après » compte aussi la Guetteuse et la Verrière ci-dessous). Écart entre la
Coque et la Colonie, les deux branches sans risque : de 25 à 35 points avant ; après, **3,5 à 5,1
points** au rythme « dix », **2,9 à 5,7** au rythme « agressif », et **4,6 à 7,9** au rythme
« récolteur ». **Cible manquée pour le récolteur aux jours 21 à 27 (6,3 à 7,9 points)**, d'abord
parce que la Coque y passe sous la saison sans corps (−3,3 % au jour 24, sur les neuf graines) :
sa troupe coûte 380 briques, et un robot qui ne pille pas en manque. À −1 %, mesuré sur les mêmes
graines, la Colonie fait +2,4 à +6,1 % (récolteur) et +2,6 à +6,5 % (dix) : la cible tient
à ces deux rythmes (l'agressif n'a pas été mesuré à −1 %), mais une branche à « 1 % de moins » ne dit plus rien au joueur. Nous gardons −2 %, et la
vraie correction est une règle (ci-dessous).

**Ce qui est vrai après ce réglage, au monde 27 :** la Colonie est baissée (−10 % → −2 %), mais
elle **reste en tête du corps**, de 2,9 à 7,9 points devant la Coque selon le rythme et le jour.
Notre but (qu'elle ne soit plus la meilleure branche) n'est donc pas atteint. La cible de
moins de 6 points est tenue aux rythmes « dix » et agressif, pas chez le récolteur.

**Corps, mondes de l'audit, rythme « dix » :** Colonie +1,2 à +2,5 % avant comme après (au
plancher, son entretien ne compte pas) ; Coque +1,6 à +4,7 % ; Grand prédateur +0,9 à +2,9 %.
Écart sous 3 points, avant et après.

**Ce qui corrigerait à la source, et demande une règle (à `backend-senior`) :** retirer le
pourcentage de la Colonie de l'entretien **déjà réduit** par les autres bonus, au lieu de
l'additionner à eux. Son chiffre dirait alors ce qu'il fait (« 5 % de moins » vaudrait 5 %
partout, plancher compris).

### L'Œil : la Guetteuse pesait plus que ses sœurs

La puissance compte une cellule fille pour son attaque plus sa défense (`troopPower`,
`packages/core/src/power.ts`). La Guetteuse valait 4 + 11 = 15, la Larve nageuse 8 + 2 = 10 et
l'Englobeuse 6 + 4 = 10, pour un prix voisin : c'était un vrai avantage dans le jeu (classement
de puissance, défense), pas seulement dans la mesure. Le +15 % de défense de l'Œil, lui, ne compte
pas dans la puissance.

**Changement :** Guetteuse (`erythropsidinium`, `packages/data/src/path-troops.ts`) attaque
**4 → 3**, défense **11 → 7** : 10, comme ses sœurs, et toujours la meilleure défense des trois.
Un test des données le garde : dans une fourche, les troupes de branche pèsent autant dans la
puissance, à 2 points près (`packages/data/src/paths.test.ts`).

**Perception, rythme « dix », gain de puissance dû à la perception, médiane de neuf graines
(avant → après) :**

| Monde, branche    | Jour 9       | Jour 10      | Jour 12      | Jour 13      | Jour 15      | Jour 17      | Jour 21     | Jour 27     |
| ----------------- | ------------ | ------------ | ------------ | ------------ | ------------ | ------------ | ----------- | ----------- |
| 27, Boussole      | +3,4 → +3,3  | +4,7 → +4,6  | +5,7 → +5,6  | +3,5 → +3,4  | +0,9 → +0,9  | +0,7 → +0,7  | −0,4 → −0,4 | −1,8 → −1,8 |
| 27, Œil           | +13,9 → +3,6 | +20,0 → +5,2 | +22,9 → +5,7 | +18,3 → +3,7 | +12,7 → +1,2 | +8,9 → +0,6  | +1,8 → −1,1 | −0,6 → −2,1 |
| 27, Englobeuse    | +3,5 → +3,4  | +5,3 → +5,0  | +5,7 → +5,7  | +4,1 → +3,8  | +1,1 → +1,1  | +1,6 → +1,0  | −1,1 → −1,1 | −1,7 → −1,5 |
| audit, Boussole   | +4,4 → +4,2  | +5,5 → +5,5  | +7,4 → +6,3  | +4,9 → +4,4  | +1,6 → +1,0  | +1,5 → +1,3  | −0,4 → 0,0  | −2,5 → −2,5 |
| audit, Œil        | +16,8 → +4,3 | +25,7 → +6,0 | +26,9 → +6,3 | +23,3 → +5,5 | +17,5 → +1,6 | +14,0 → +1,4 | +5,7 → −0,7 | −0,3 → −2,6 |
| audit, Englobeuse | +5,7 → +4,1  | +6,2 → +5,8  | +6,9 → +6,7  | +4,4 → +4,0  | +0,9 → +0,6  | +0,6 → +0,6  | 0,0 → −0,1  | −2,3 → −2,3 |

Écart entre les trois branches : de 10 à 17 points (monde 27) et de 12 à 20 points (audit) aux
jours 9 à 13 avant ; après, **1 point au plus** au monde 27 et **2,3 points au plus** dans les
mondes de l'audit, toute la saison.

**La Boussole** (trajets −20 %) : son avantage ne se voit pas dans la puissance, et les robots
ne s'en servent pas : 440 chasses gagnées par saison avec elle, 439 sans (monde 27). L'écart
qu'on lui voit vient de la mesure, pas du jeu : un joueur qui revient plus souvent fait plus de
sorties dans le même temps. Nous ne la gonflons pas. Mesure juste proposée : les sorties faites
par jour (chasses, pillages, récoltes) et les ressources rapportées par heure de connexion, à
rythme égal.

### Le souffle : la Verrière pesait moins que ses sœurs

Les robots nourrissent une armée en proportion de leur sucre : la Chimiosynthèse (+18 % dans les
abysses) et la Fermentation (+8 %) menaient tôt. Mais la Photosynthèse restait derrière plus que
son sucre ne l'explique : la Verrière valait 1 + 4 = 5 dans la puissance, le Filament 4 + 2 = 6
et le Cilié des vases 3 + 3 = 6. Essai d'abord avec la seule Photosynthèse portée à +8 % et +3 %
par zone (monde 27 et audit) : écart encore de 6,1 à 7,1 points aux jours 8 à 10 ; abandonné.

**Changement :** Verrière (`diatom`) défense **4 → 5** : 6, comme ses sœurs. Son prix ne change
pas. Les effets des trois souffles ne changent pas.

**Souffle, rythme « dix », gain de puissance dû au souffle, médiane de neuf graines (avant →
après) :**

| Monde, branche        | Jour 4 | Jour 6      | Jour 8      | Jour 10      | Jour 12      | Jour 14     | Jour 17     | Jour 19     | Jour 21     | Jour 24     | Jour 27     |
| --------------------- | ------ | ----------- | ----------- | ------------ | ------------ | ----------- | ----------- | ----------- | ----------- | ----------- | ----------- |
| 27, Photosynthèse     | +1,0   | +3,4 → +8,4 | +3,2 → +8,2 | +3,1 → +9,0  | +4,4 → +10,7 | +3,9 → +7,4 | +0,1 → +2,1 | +3,0 → +3,7 | +1,7 → +1,7 | +3,6 → +3,7 | +3,8 → +3,9 |
| 27, Chimiosynthèse    | +6,5   | +9,6        | +9,7        | +10,6        | +8,9         | +6,2        | +2,7        | −0,8        | −0,1        | −0,6        | −0,1        |
| 27, Fermentation      | +2,7   | +7,7        | +8,3        | +9,0         | +9,3         | +6,0        | +2,0        | +1,5        | +0,1        | +0,8        | +2,3        |
| audit, Photosynthèse  | +1,1   | +3,2 → +7,4 | +2,8 → +7,8 | +3,0 → +10,2 | +4,4 → +12,1 | +4,6 → +8,2 | +1,4 → +4,2 | +3,2 → +5,1 | +2,3 → +3,8 | +2,6 → +3,2 | +1,8 → +2,2 |
| audit, Chimiosynthèse | +6,4   | +9,0        | +9,6        | +11,3        | +9,8         | +7,5        | +4,0        | +0,3        | −0,7        | −1,6        | −1,8        |
| audit, Fermentation   | +2,7   | +7,7        | +8,2        | +8,9         | +10,2        | +5,2        | +4,7        | +1,6        | +1,3        | +0,3        | −0,4        |

(la Chimiosynthèse et la Fermentation ne bougent pas : leur troupe ne change pas.) Écart entre
les souffles : de 5,8 à 8,3 points aux jours 6 à 10 avant ; après, **0,7 à 3,0 points** des jours
6 à 17, **1,8 à 4,8** des jours 19 à 27, et **5,3 à 5,5 au jour 4**, le jour du choix (avant la
première Verrière). Sous 6 partout. **Après le jour 17**, l'écart était déjà de 1,8 à 4,2 points
dans cette mesure avant le changement (1,8 à 4,8 après) : les 9 à 12 points de l'audit viennent
de sa comparaison à d'autres mondes, pas du jeu.

**Souffle et perception au rythme agressif** (après le changement seulement, monde 27, mêmes
graines 0 à 26, six pillages par jour) :

- perception : écart entre les trois branches de **1,2 point au plus**, des jours 9 à 27 (l'Œil
  +4,8 / +5,7 / +5,9 aux jours 9, 10 et 12, la Boussole +4,7 / +5,6 / +5,9, l'Englobeuse
  +4,2 / +5,6 / +6,1) ;
- souffle : écart de **0,8 à 5,5 points** des jours 4 à 24 (Photosynthèse +7,2 à +11,0 des jours
  6 à 12, Chimiosynthèse +8,9 à +10,7, Fermentation +7,6 à +9,0). **Aux jours 26 et 27, il ne se
  lit pas** : d'une graine à l'autre, le même souffle va de −32 % à +69 % (le moment où le
  robot dépense ou sort des eaux, à la fin de la saison, change d'une saison à l'autre). La
  médiane du jour 27 donne 11,8 points (Photosynthèse +7,5, Chimiosynthèse −4,3) ; nous ne la
  tenons pas pour un effet des branches, sans pouvoir le prouver avec neuf graines.

### Le Grand prédateur : rien ne change, faute de pouvoir le mesurer

- **Son attaque.** Portée de +15 % à **+40 %** (essai, graines 18 à 26, monde 27) : aucun
  changement pour les robots, ni en puissance (rythme agressif : −1,1 à +6,9 % contre −0,2 à
  +7,2 % à +15 %), ni en pillages gagnés (594 sur 594). Ils gagnent déjà tous leurs pillages.
- **Plus de butin au pillage gagné** (essai hors du dépôt : le butin d'un pillage gagné par un
  Grand prédateur multiplié par 1,3 puis 1,6, le moteur remis ensuite à l'identique) : **aucun
  gain** pour les robots, ni en puissance ni même en butin rangé (1 402 294 à +60 % contre
  1 464 242). Leurs réserves de sucre et de briques sont **pleines à la fin de chaque jour à
  partir du jour 17** (médiane 100 %, sauf le jour 19, 47 % de sucre) : ce qu'ils rapportent de
  plus ne trouve pas de place. Et leur armée suit un budget d'entretien, pas leur butin.
- **Le risque.** Les robots ne perdent aucun pillage : 594 sur 594 au rythme agressif, 198 sur
  198 au rythme « dix », avec ou sans corps, avant et après. Ils envoient la force voulue avec
  une marge de 30 %, puis ajoutent les porteuses, qui ajoutent aussi leur force. **Nous ne
  pouvons pas mesurer le risque du Grand prédateur avec ces robots** ; nous ne donnons pas de
  chiffre.

Aucun chiffre du Grand prédateur ne change donc. Ce qu'il faut, et qui n'est pas de `data` :
une règle de butin des attaques gagnées pour la branche, des robots qui dépensent leur butin et
prennent un vrai risque (suite 1 de l'audit), puis les mesures en ligne (plan, RJ-09).

### Le jeu en ligne ne bouge pas

Saisons sans aperçu, graines 0 à 26, monde 27, rythmes « dix » et « absent » (54 saisons) : le
rapport de chaque saison est **identique**, jour par jour, avant et après le changement (même
puissance, mêmes cellules, mêmes combats, même fermeture). La table de déblocage n'ouvre
toujours rien.

## 2026-12-08 — Le risque de l'attaque : des défensifs bien gardés (RA-01, ADR 0080)

**Intention :** donner du vrai risque à l'attaque (suite 1 de l'audit des 27 chemins). Qui
pille sans espionner peut tomber sur plus fort que lui (ADR 0080, décision 1).

**Changement :**

- `BALANCE.rivals.characters.defender.guardPercent` : 170 → 300. Le choix du propriétaire
  (« Plus doux, ×3 »), entre 1,7 et l'essai à 4.
- Le robot qui pille (`packages/bots/src/raider.ts`) devient avisé : parmi les cibles qu'il
  pense battre, il prend le meilleur gain, butin moins les cellules que le combat lui coûtera.
  C'est un changement des robots, pas du jeu ; il est mesuré à part ci-dessous.

La garde des défensifs compte aussi dans les renforts d'alliance (`reinforcements`,
`packages/core/src/rivals.ts`) : un défensif allié renforce davantage le joueur. C'est ce qui
change les empreintes figées de `births.test.ts`.

**Méthode.** `simulateHuman`, 27 jours, chemins fermés, graines 1, 4, 7 … 34 (douze), graine du
monde 1000 + 7 × graine, place 13 × graine modulo 500. Quatre rythmes, cinq minutes par
visite sauf « deux » (dix minutes) : « agressif » (10 visites, 6 pillages par jour), « dix »
(10 visites, 2 pillages), « trois » (3 visites, 1 pillage), « deux » (2 visites, aucun
pillage). Le programme de mesure est hors du dépôt (`research_notes\risque-attaque\`).

**Mesures.** Rangs sur les douze saisons : la médiane, le 90ᵉ centile (p90) et le pire rang, avec
sa graine. Puissance : la médiane. Pillages : le total des douze saisons.

| Rythme   | Règle                   | Rang médian | p90 | Pire rang (graine) | Puissance | Gagnés | Perdus |
| -------- | ----------------------- | ----------- | --- | ------------------ | --------- | ------ | ------ |
| agressif | garde 170, ancien robot | 17          | 62  | 87 (16)            | 74 252    | 1 872  | 0      |
| agressif | garde 170, robot avisé  | 17          | 62  | 116 (16)           | 74 387    | 1 872  | 0      |
| agressif | garde 300, robot avisé  | 16          | 30  | 180 (28)           | 74 752    | 1 862  | 10     |
| dix      | garde 170, ancien robot | 21          | 40  | 43 (28)            | 69 500    | 624    | 0      |
| dix      | garde 170, robot avisé  | 21          | 41  | 43 (28)            | 69 327    | 624    | 0      |
| dix      | garde 300, robot avisé  | 21          | 38  | 43 (28)            | 68 820    | 624    | 0      |
| trois    | garde 170, ancien robot | 58          | 132 | 145 (13)           | 45 740    | 310    | 1      |
| trois    | garde 170, robot avisé  | 63          | 121 | 153 (13)           | 38 107    | 310    | 1      |
| trois    | garde 300, robot avisé  | 50          | 106 | 210 (13)           | 45 470    | 290    | 22     |
| deux     | garde 170, ancien robot | 71          | 233 | 253 (19)           | 37 417    | 0      | 0      |
| deux     | garde 170, robot avisé  | 71          | 233 | 253 (19)           | 37 417    | 0      | 0      |
| deux     | garde 300, robot avisé  | 74          | 116 | 193 (13)           | 35 905    | 0      | 0      |

**Le robot avisé seul** (garde 170) : les médianes de rang ne bougent pas, sauf « trois » (58ᵉ →
63ᵉ), dont la puissance médiane baisse de 45 740 à 38 107. Le pire rang de « agressif » passe de
87 à 116 (graine 16) ; le p90 de « dix » de 40 à 41.

**La garde 300** (robot avisé dans les deux cas) :

- Le pillage n'est plus sans risque : 32 pillages perdus au lieu d'un.
- L'effet est grand, dans les deux sens, d'une saison à l'autre. Pour « agressif », la graine 28
  s'effondre : 3 pillages perdus, puissance divisée par deux (39 390 → 20 072), du 62ᵉ au 180ᵉ
  rang. La graine 16 monte au contraire : 7 pillages perdus, mais du 116ᵉ au 28ᵉ rang (26 620 →
  58 800). La médiane ne bouge pas (17ᵉ → 16ᵉ) et le p90 s'améliore (62 → 30).
- « trois », peu présent et sans espionnage, perd 22 pillages. Sa médiane monte (63ᵉ → 50ᵉ) mais
  son pire rang descend (153ᵉ → 210ᵉ, graine 13).
- « dix », présent et qui pille peu, ne bouge pas.
- « deux », qui ne pille pas, recule de trois rangs en médiane ; son pire rang s'améliore (253ᵉ →
  193ᵉ). Pour « trois » et « deux », les renforts d'alliance plus forts jouent sans doute, ce
  qui n'a pas été mesuré à part.

C'est le principe du propriétaire : qui attaque peut être avantagé, ou tout perdre plus
facilement. Une saison sur douze qui s'effondre chez l'offensif est un risque à suivre dans la
boucle des 200 saisons (RA-05).

**Ce qui reste.** Les réserves d'un joueur présent sont toujours pleines dès le jour 10 : le
butin ne l'avance pas encore. Viennent ensuite l'accélérateur par nouvel ennemi (RA-02), puis
les constructions plus chères et les protections plus faibles (RA-03), puis la boucle des 200
saisons refaite avec les mêmes graines (RA-05).

## 2026-12-08 — Le Grand prédateur : plus de butin aux attaques gagnées (RJ-09, ADR 0079)

**Intention :** que le Grand prédateur rapporte plus à qui attaque bien (ADR 0079, décision 3),
sans malus de branche (ADR 0069, décision 7). Spécification des 27 chemins, partie 16, point 9.

**Changement :** une statistique de branche nouvelle, `BALANCE.paths.branches.*.wonLootPercent`
: 0 partout, **+25 %** pour le Grand prédateur (avant : rien). Le chiffre est une **estimation** ;
il se règlera par la mesure. L'attaque +15 % de la branche ne change pas. La fourche reste fermée
en ligne (`choosePath` dans `UNOPENED_ORDERS`, ADR 0077) : le jeu en ligne ne bouge pas.

**Où le bonus agit.** Au retour d'une attaque **gagnée** (`raidBack`), pillage d'un organisme
comme duel : il grandit ce que le groupe prend à la cible, **avant** la charge des survivantes,
puis la place en réserve borne le tout. Jamais en défense, en récolte, en chasse, ni sur une
attaque perdue. Dans un duel, la cible perd ce que prend le groupe, sous son plafond de la semaine,
comme avant ; le bonus s'ajoute au retour, sans rien lui prendre de plus.

**La charge borne-t-elle toujours ?** Non. Robots avec l'aperçu (`simulateHuman`, rythmes
agressif et « dix », graines 0 à 24 de trois en trois), à partir du jour 17 : la charge du groupe
envoyé, comparée au butin offert (avant pertes).

| Corps           | Pillages | Charge < butin | Entre 1 et 1,25 fois | Au moins 1,25 fois |
| --------------- | -------- | -------------- | -------------------- | ------------------ |
| Grand prédateur | 264      | 25 %           | 17 %                 | 58 %               |
| Coque           | 264      | 5 %            | 9 %                  | 86 %               |
| Colonie         | 264      | 14 %           | 2 %                  | 84 %               |

Le robot prévoit sa place pour le butin offert, avec 30 % de marge, sans savoir qu'il peut prendre
plus. Un joueur qui emmène assez de porteuses touche le bonus entier.

**Mesure avant et après** (les neuf saisons Grand prédateur : graines 18 à 26, monde 27, rythmes
agressif et « dix », bonus à 0 puis à 25 dans le même moteur) : la puissance médiane est
**identique** des jours 17 à 27 (écart d'une graine de −0,7 % à +2,0 %) ; le butin rangé ne monte
que de **0,1 à 0,5 %**. Les réserves de sucre et de briques sont pleines à la fin de chaque jour
(médiane 100 %) : comme prévu (entrée RJ-09 plus haut), ce que les robots prennent de plus ne
trouve pas de place.

**À venir :** régler le chiffre avec des robots qui dépensent leur butin et prennent un vrai risque
(suite 1 de l'audit), puis en ligne une fois les fourches ouvertes. Aujourd'hui, rien ne compte en
ligne le butin de plus (voir le plan, RJ-09).

## 2026-12-08 — Le risque de l'attaque : un accélérateur par nouvel ennemi (RA-02, ADR 0080)

**Intention :** que l'activité paie (ADR 0080, décision 2) : le premier pillage réussi contre un
organisme rapporte une accélération d'une heure.

**Changement :** `BALANCE.rivals.raid.newFoeBoosts` : nouveau, 1. Le bonus ne se gagne qu'une
fois l'accélérateur ouvert (`useBoost`, palier 7) ; avant, l'ennemi n'est pas noté et reste
nouveau.

**Méthode.** Celle de RA-01 (entrée « des défensifs bien gardés », plus haut) : `simulateHuman`,
27 jours, chemins fermés, graines 1, 4, 7 … 34, quatre rythmes. Le même code joué deux fois :
`newFoeBoosts` à 0 (avant), puis à 1 (après). Le témoin à 0 redonne exactement les chiffres de
l'entrée RA-01. Les robots dépensent leurs accélérateurs dès qu'ils en ont
(`packages/bots/src/human.ts`) : leur réserve finit à 0.

| Rythme   | Règle                | Rang médian | p90 | Pire rang (graine) | Puissance | Gagnés | Perdus |
| -------- | -------------------- | ----------- | --- | ------------------ | --------- | ------ | ------ |
| agressif | sans accélérateur    | 16          | 30  | 180 (28)           | 74 752    | 1 862  | 10     |
| agressif | un par nouvel ennemi | 17          | 26  | 181 (28)           | 76 695    | 1 862  | 10     |
| dix      | sans accélérateur    | 21          | 38  | 43 (28)            | 68 820    | 624    | 0      |
| dix      | un par nouvel ennemi | 21          | 38  | 42 (28)            | 68 880    | 624    | 0      |
| trois    | sans accélérateur    | 50          | 106 | 210 (13)           | 45 470    | 290    | 22     |
| trois    | un par nouvel ennemi | 59          | 107 | 235 (13)           | 43 910    | 294    | 18     |
| deux     | sans accélérateur    | 74          | 116 | 193 (13)           | 35 905    | 0      | 0      |
| deux     | un par nouvel ennemi | 74          | 116 | 193 (13)           | 35 905    | 0      | 0      |

**Lecture.** L'effet est petit.

- L'offensif très présent y gagne un peu : puissance médiane +2,6 % (74 752 → 76 695), p90 du
  30ᵉ au 26ᵉ rang ; sa saison qui s'effondre (graine 28) ne change pas.
- « dix » ne bouge pas. « deux », qui ne pille pas, est identique.
- « trois », peu présent, perd des rangs sur quatre graines sur douze : 7 (43ᵉ → 59ᵉ), 13
  (210ᵉ → 235ᵉ), 19 (57ᵉ → 65ᵉ) et 28 (55ᵉ → 70ᵉ). Ce n'est pas expliqué à ce jour ; un
  accélérateur dépensé change l'ordre de ses chantiers, et donc toute la suite de sa saison.
  À suivre dans la boucle des 200 saisons (RA-05).

La mesure d'usage du jeu (règle C-17) : le geste `newFoeBoost`, compté chaque fois que le
bandeau de l'attaque rentrée annonce un accélérateur.

## 2026-12-08 — Le risque de l'attaque : des réserves qui ne se remplissent plus toutes seules (RA-03, ADR 0080)

**Intention :** qu'un joueur présent dépense ce qu'il produit, et pille pour lancer son prochain
chantier (ADR 0080, décisions 3 et 4 ; le propriétaire : « Si ça se rempli tout seule, les gens
attendent et se désintéressent »). Cibles mesurées par les robots : la réserve d'un joueur
présent n'est presque jamais pleine ; le joueur présent et avisé qui attaque finit devant celui
qui ne fait que récolter.

**Ce qui remplissait la réserve.** Robot « dix », graine 4, jour 10 : il produit environ
1,24 million de sucre par jour, dont son armée mange 85 %, et 0,42 million de briques. Il dépense
environ 100 000 sucres et 40 000 briques par jour. Les briques débordent d'un facteur dix, le
sucre d'un facteur deux. La réserve (37 000) se remplit en moins d'une heure. Le robot n'est
jamais « trop pauvre » : ce qui le freine, c'est la durée des chantiers, pas leur prix.

**Changement** (`packages/data/src/balance.ts`, `packages/data/src/ocean.ts`) :

- `higherRanks.costGrowthPercent` : 137 → **165**. Chaque rang de 6 à 20 coûte 65 % de plus que
  le précédent. La réserve au-delà de la Vacuole 5 grandit au même rythme (c'est le même chiffre),
  donc tout ce qui s'achète tient toujours dans la réserve.
- Prix en briques **×4** du Noyau, des organites qui s'ouvrent à partir du palier 4, et des
  évolutions. Le Noyau est là dès la naissance (palier 0) et borne le niveau de tous les autres :
  son amélioration coûte ×4 dès le début de la saison (voir « Le début de saison », plus bas) :
  - construction : Paroi 80 → 320, Golgi 100 → 400, Noyau 120 → 480, Lysosome 120 → 480,
    Récepteur 40 → 160 ;
  - amélioration (`upgradeBricks`) : Nurserie 80 → 320, Paroi 100 → 400, Golgi 120 → 480,
    Noyau 150 → 600, Lysosome 120 → 480, Récepteur 60 → 240 ;
  - évolutions : combat 80 → 320, défense 120 → 480, récolte 100 → 400 briques.
    La Mitochondrie, la Vacuole, les Cils, le Ribosome et la construction de la Nurserie gardent
    leurs prix : à ×4, la première chasse du palier 4 arrivait 450 secondes après l'ouverture
    (cible : moins de 300, `cibles.test.ts`).
- `organelles.vacuole.effect.addPerLevel` : 260 → **520**. La réserve est deux fois plus grande.
  Sans ça, les prix ×4 ralentissaient de moitié le début de saison (il faut une réserve pleine
  pour acheter) et le joueur qui vient trois fois par jour tombait du 50ᵉ au 105ᵉ rang.
- `ocean.move.perCell` (prix d'une case parcourue, zones 0 à 3) : sucre 75 / 200 / 315 / 495 →
  **80 / 165 / 255 / 205**, briques 210 / 540 / 1 000 / 1 550 → **180 / 420 / 795 / 1 405**.
  Ce n'est pas un choix de RA-03 : c'est la cible validée de R-141 (traverser sa zone coûte
  environ six heures de production nette, `deplacements.test.ts`) remise d'aplomb. La production
  nette a baissé, surtout le sucre de la zone 3 (9 733 → 3 953 par heure, médiane de 8 graines) :
  l'armée, plus grande, en mange davantage. Avec les anciens prix, la traversée de la zone 3
  coûtait 14,5 heures de sucre.

La promesse « un rang supérieur coûte moins vite qu'avant » (ADR 0073, décision 5 ; palier 10)
ne tient plus : l'ADR 0073 disait qu'aller plus loin demandait l'avis du propriétaire, et
l'ADR 0080 est cet avis. `tier10.test.ts` dit maintenant le contraire. L'empreinte figée de
`births.test.ts` change, parce que la réserve est plus grande.

**Méthode.** Celle de RA-01 et RA-02 (`simulateHuman`, 27 jours, chemins fermés, graines 1, 4,
7 … 34, graine du monde 1000 + 7 × graine, place 13 × graine modulo 500), avec un cinquième
rythme : « récolte » (10 visites de cinq minutes, aucun pillage), le même joueur que « dix »
sans attaque. Mesure nouvelle : à l'ouverture de chaque connexion, la part de la réserve
remplie ; elle est « pleine » quand le sucre ou les briques sont à 95 % ou plus. Comptée à
partir du jour 10, sur les connexions de chaque saison, puis la médiane des douze saisons.
Programme de mesure hors du dépôt (`research_notes\risque-attaque\`, dossier `r3`).

L'« avant » est rejoué sur le `main` du jour : il diffère des chiffres de RA-02, parce que
d'autres livraisons sont arrivées entre-temps (réglage des branches, tirage de saison retiré).

| Rythme   | Règle | Rang médian | p90 | Pire rang (graine) | Puissance | Gagnés | Perdus | Pleine à l'ouverture |
| -------- | ----- | ----------- | --- | ------------------ | --------- | ------ | ------ | -------------------- |
| agressif | avant | 13          | 15  | 20 (10)            | 77 687    | 1 872  | 0      | 99 %                 |
| agressif | après | 6           | 7   | 11 (13)            | 98 750    | 1 872  | 0      | 32 %                 |
| dix      | avant | 16          | 19  | 24 (10)            | 75 540    | 624    | 0      | 98 %                 |
| dix      | après | 12          | 15  | 20 (10)            | 79 890    | 624    | 0      | 2 %                  |
| récolte  | avant | 24          | 29  | 31 (10)            | 63 817    | 0      | 0      | 99 %                 |
| récolte  | après | 22          | 28  | 30 (10)            | 66 342    | 0      | 0      | 1 %                  |
| trois    | avant | 50          | 75  | 200 (13)           | 46 900    | 299    | 13     | 98 %                 |
| trois    | après | 60          | 86  | 220 (13)           | 43 382    | 308    | 4      | 30 %                 |
| deux     | avant | 48          | 78  | 81 (7)             | 46 627    | 0      | 0      | 97 %                 |
| deux     | après | 48          | 54  | 79 (19)            | 45 220    | 0      | 0      | 42 %                 |

**Le début de saison** ne recule presque pas, malgré le Noyau ×4 : pour les cinq rythmes, les
paliers 4 à 8 sont atteints les mêmes jours (médiane : jours 1 à 5). La puissance médiane est égale ou plus haute qu'avant aux jours 1 à 4 pour les cinq rythmes (égale au jour 1 pour « deux » : 645) ; au jour 5, elle est plus haute pour
« agressif », « trois » et « deux », et un peu plus basse pour « dix » (6 722 → 6 670, −0,8 %) et
« récolte » (6 700 → 6 627, −1,1 %). « dix » : 1 610 / 2 425 / 3 050 / 3 920 / 6 722 avant,
1 855 / 2 700 / 3 320 / 3 980 / 6 670 après ; « trois » : 705 → 855 au jour 1, 2 082 → 3 035 au
jour 5. La réserve plus grande compense : on n'attend plus qu'elle soit pleine pour acheter.

**Lecture.**

- **Cible 1, atteinte.** Le joueur présent (« dix ») ouvrait sa partie sur une réserve pleine
  98 fois sur 100 à partir du jour 10 ; c'est 2 fois sur 100 (au pire 17, graine 34). Du jour 10
  au jour 27, son sucre est rempli à 13 % en moyenne et ses briques à 47 %. Avant le jour 10, la
  réserve se remplit encore souvent : sur toute la saison, 27 % des ouvertures. Une part de ce
  résultat vient de la seule réserve plus grande, qui se remplit moins vite : avec les mêmes prix
  mais une Vacuole inchangée, « dix » ouvrait sur une réserve pleine 10 fois sur 100 (essai voisin,
  briques ×4 partout).
- **Cible 2, atteinte.** L'offensif (6 pillages par jour) finit 6ᵉ en médiane, le récolteur 22ᵉ ;
  l'écart passe de 11 à 16 rangs, et la puissance de l'offensif de +22 % à +49 % sur le
  récolteur. Sa réserve est pleine plus souvent (32 %) : c'est le butin qui la remplit.
- Le joueur présent devient « trop pauvre » de temps en temps : une connexion sur toute la saison
  pour « dix » (cible du test des robots : 3 au plus), 12 en médiane pour le récolteur (au pire 24).
  C'est voulu : sans pillage, on attend sa production.
- Les cellules mortes de faim augmentent chez les présents qui ne pillent pas : 339 → 576 sur les
  douze saisons de « dix », 715 → 932 pour le récolteur. Leur sucre est presque toujours dépensé,
  l'armée vit au bord de la famine. L'offensif n'en perd plus aucune (119 → 0).
- Les peu présents bougent peu : « trois » recule de 10 rangs en médiane (50ᵉ → 60ᵉ), « deux »
  ne bouge pas et son p90 s'améliore (78ᵉ → 54ᵉ). Leur réserve, plus grande, garde de quoi bâtir
  entre deux visites.

**Les protections (décision 4) ne sont pas baissées dans cette livraison.** Deux leviers se
mesurent avec les robots : la durée de la nuit protégée (`rivals.night.hours`, 8 heures) et les
pertes de la défense (`rivals.combat.defenderLossPercent`, 15 %). Mesurés sur un réglage voisin
(le même, avec les briques ×4 partout), ils ne changent rien aux joueurs présents, qui repoussent
presque toutes les attaques (une subie par saison), et font plonger ceux qui jouent peu :

| Protection                   | agressif | dix | récolte | trois | deux |
| ---------------------------- | -------- | --- | ------- | ----- | ---- |
| aucune baisse                | 5        | 13  | 22      | 59    | 49   |
| nuit de 7 heures             | 5        | 12  | 21      | 81    | 55   |
| nuit de 6 heures             | 5        | 15  | 21      | 107   | 75   |
| pertes en défense 18 %       | 5        | 13  | 21      | 99    | 55   |
| pertes en défense 20 %       | 5        | 13  | 21      | 116   | 77   |
| nuit de 6 h et pertes à 20 % | 6        | 15  | 21      | 270   | 161  |

(rang médian de fin de saison). Ces leviers ne font pas « payer l'activité » du joueur présent :
ils punissent l'absence. C'est au propriétaire de dire s'il le veut. La « part de la réserve à
l'abri » n'existe pas contre les organismes simulés : l'attaquant repart avec ce que portent ses
survivantes. Le bouclier de la boutique d'alliance (4 heures) et le mode absent (72 heures) ne
sont pas joués par les robots : rien ne permet de les mesurer.

**Parties en cours.** Les prix changent tout de suite pour les parties en ligne (aucune saison
réelle n'est ouverte) ; la réserve s'agrandit avec eux, rien n'est retiré à personne.

**Les tests qui gardent les cibles** (`packages/bots/src/human.test.ts`, graine 7, monde 27) :
le joueur « dix » ouvre au plus 10 % de ses connexions sur une réserve pleine à partir du jour 10
(177 sur 180 avant, 1 sur 180 après) ; à présence égale, six pillages par jour finissent devant
aucun, avec au moins 25 % de puissance en plus (8 % avant, 36 % après). Les deux échouent avec les
chiffres d'avant.

**À suivre** dans la boucle des 200 saisons (RA-05) : la famine des joueurs présents qui ne
pillent pas, et la saison de « trois » qui s'effondre (graine 13, déjà la pire avant).

## 2026-12-08 — Le tirage de saison retiré : les douze évolutions s'expriment (RJ-03, ADR 0069)

**Intention :** retirer le tirage « dormante / favorisée » des évolutions (ADR 0069, décision 9 ;
plan de la rejouabilité, RJ-03). Les douze s'expriment dans toutes les saisons, avec le même
effet dans tous les mondes.

**Changement :** deux chiffres quittent `BALANCE.research` (`packages/data/src/balance.ts`) :
`dormantPerBranch` (1 évolution dormante par branche) et `favouredPercent` (150 : une favorisée
par branche agissait une fois et demie plus fort). Aucun autre chiffre ne change. Les robots
expriment la moins avancée ; avant, la favorisée d'abord (`packages/bots/src/human.ts`).

**Méthode.** Le jeu en ligne (fourches fermées, robots sans aperçu), rythme « dix »
(`HUMAN_TEN_A_DAY`), 27 jours, graines 0 à 26, dans les deux séries de mondes de RJ-09 : **monde
27** (place 4) et **mondes de l'audit** (graine du monde 1000 + 7 × graine, place 13 × graine
modulo 500). Chaque graine est jouée par le code d'avant (`f8dfdb5`) et par celui d'après ; les
niveaux de chaque évolution sont relevés à la fin des jours 5, 9, 13, 17, 21, 24 et 27
(`observe.dayEnd` de `simulateHuman`). Programme de mesure hors du dépôt, comme pour RJ-09.

**Le tirage du monde 27** endormait Nage rapide, Sobriété et Enzymes, et favorisait Toxines,
Réparation rapide et Synthèse. Dans les 27 mondes de l'audit, chacune des douze a été dormante
de 3 (Sobriété) à 10 fois (Carapace).

**La répartition des évolutions exprimées** (médiane des 27 graines ; niveau moyen par
évolution, rangé selon ce que le tirage du même monde en faisait avant) :

| Série | Jour | Niveaux, avant | Niveaux, après | Dormantes, avant → après | Favorisées, avant → après | Les autres, avant → après |
| ----- | ---- | -------------- | -------------- | ------------------------ | ------------------------- | ------------------------- |
| monde | 5    | 24             | 26             | 0 → 2,0                  | 5,9 → 2,3                 | 1,0 → 2,2                 |
| 27    | 9    | 39             | 66             | 0 → 5,7                  | 9,7 → 5,3                 | 1,6 → 5,5                 |
|       | 13   | 76             | 93             | 0 → 8,0                  | 10 → 7,8                  | 7,7 → 7,7                 |
|       | 17   | 88             | 109            | 0 → 9,0                  | 10 → 9,3                  | 9,6 → 9,0                 |
|       | 21   | 90             | 118            | 0 → 10                   | 10 → 10                   | 10 → 9,7                  |
|       | 27   | 90             | 120            | 0 → 10                   | 10 → 10                   | 10 → 10                   |
| audit | 5    | 22             | 26             | 0 → 2,2                  | 6,1 → 2,1                 | 0,7 → 2,2                 |
|       | 9    | 37             | 66             | 0 → 5,5                  | 9,6 → 5,5                 | 1,3 → 5,5                 |
|       | 13   | 74             | 94             | 0 → 7,8                  | 10 → 7,8                  | 7,4 → 7,8                 |
|       | 17   | 87             | 109            | 0 → 9,1                  | 10 → 9,1                  | 9,5 → 9,1                 |
|       | 21   | 90             | 118            | 0 → 9,8                  | 10 → 9,8                  | 10 → 9,9                  |
|       | 27   | 90             | 120            | 0 → 10                   | 10 → 10                   | 10 → 10                   |

Avant, chaque graine laissait trois évolutions à 0 toute la saison et poussait d'abord les trois
favorisées au niveau 10 (jour 9). Après, aucune ne reste à 0 ; d'une évolution à l'autre,
l'écart ne dépasse jamais un niveau. La première évolution au niveau 10 arrive au jour 17 au lieu
du jour 9 ; toutes au niveau 10 au jour 22 au lieu du jour 18 ou 19 (120 niveaux au lieu de 90).

**La puissance à la fermeture**, même graine avant et après :

| Série                                      | Avant (médiane) | Après (médiane) | Écart par graine, médiane (min ; max) | Rang médian |
| ------------------------------------------ | --------------- | --------------- | ------------------------------------- | ----------- |
| monde 27                                   | 43 035          | 67 272          | +56,6 % (+50,5 ; +104,3)              | 52ᵉ → 24ᵉ   |
| audit                                      | 72 505          | 69 932          | −5,6 % (−15,5 ; +67,4)                | 17ᵉ → 18ᵉ   |
| — Sobriété dormante avant (3 mondes)       |                 |                 | +55,3 % (+39,9 ; +67,4)               |             |
| — Sobriété favorisée avant (5 mondes)      |                 |                 | −6,0 % (−8,3 ; +23,8)                 |             |
| — Sobriété ni l'une ni l'autre (19 mondes) |                 |                 | −5,9 % (−15,5 ; +30,9)                |             |

Ce qui fait l'écart (monde 27, graines 0 à 8, médianes, avant → après) : l'armée, 687 → 1 257
cellules au jour 27 (1 001 → 1 882 au jour 13) ; le sucre, 18,6 → 21,7 par seconde ; le rang au
jour 13, 41ᵉ → 3ᵉ. Les robots font naître des cellules tant que leur budget d'entretien le
permet (`upkeepBudget`, `packages/bots/src/raider.ts`) : Sobriété au niveau 10 (entretien −30 %)
nourrit une armée bien plus grande, et Enzymes au niveau 10 donne +50 % de sucre. Ailleurs, la
saison perd un peu (−6 % en médiane) : 120 niveaux à payer au lieu de 90, des organites un peu
moins hauts (174 → 170 niveaux au jour 27, monde 27) et plus de « une fois et demie ».

**Ce qu'on en retient (à l'équilibrage, aucun chiffre changé ici) :**

- **Sobriété pèse lourd** : là où le tirage l'endormait, la saison gagne de +40 à +104 % de
  puissance quand elle revient ; ailleurs, la saison perd un peu. À regarder par `equilibrage`
  (son pourcentage, ou la façon dont l'armée pèse dans la puissance) ; ici, rien n'est changé.
- **Les mesures de RJ-04 à RJ-09 au monde 27** ont été faites dans un monde où Sobriété et
  Enzymes dormaient : l'armée y était bien plus petite qu'elle ne le sera. L'écart entre les
  branches qui jouent sur l'entretien (la Colonie) est à remesurer sur cette base, avant
  l'ouverture des fourches (RJ-09).
- **Mesure en ligne (C-17)** : un ordre `research` est noté sans l'évolution choisie
  (`usage_ordres`). Pour voir la même répartition chez les joueurs, le noter `research:<évolution>`
  comme `choosePath`, à décider dans une tâche à part.

## 2026-12-08 — Le confort, lot 3 : annuler dans la minute, la récolte auto plus futée (QV-12, QV-13, ADR 0082)

**Intention :** que rien ne se perde. Un lancement par erreur se reprend sans rien perdre
(QV-12), et la récolte auto ne part pas pour presque rien quand mieux est à portée (QV-13).

**Changement :**

- `UNDO.seconds` (`packages/data/src/comfort.ts`) : nouveau, 60. Pendant 60 secondes après un
  chantier, une évolution ou une naissance lancés, « Annuler » rend tout ce qui a été payé. La
  fenêtre se ferme plus tôt si le lancement avance (une naissance, la fin du chantier), si un
  chantier est mis en file derrière lui, ou si un accélérateur y est dépensé : rien de ce qui
  n'est pas rendu ne s'y attache, et aucun niveau ne se gagne sans être payé.
- `BALANCE.ocean.expedition.autoMinPercent` (`packages/data/src/ocean.ts`) : nouveau, 50. La
  récolte auto passe après les autres un gisement qui ne remplirait pas la moitié d'un
  chargement.

**Méthode (QV-13).** `simulateHuman` avec le rythme `HUMAN_TEN_A_DAY`, monde 27, une saison
entière, graines 1 à 5, place égale à la graine. Le même code joué deux fois : `autoMinPercent`
à 0 (avant, la règle d'hier), puis à 50 (après). On compte ce que rapporte chaque expédition
rentrée, en moyenne sur toutes les expéditions des cinq parties.

| Règle                       | Rapporté par expédition |
| --------------------------- | ----------------------- |
| avant (`autoMinPercent` 0)  | 1 870                   |
| après (`autoMinPercent` 50) | 1 873                   |

**Lecture.** +0,2 % : les robots tombent rarement sur un gisement presque vide, la règle ne
change presque rien à leur saison. Elle sert le joueur qui laisse la récolte auto tourner
longtemps dans un coin déjà pillé. `UNDO.seconds` ne change aucune production : rien n'est
mesuré par les robots, qui n'annulent jamais. En ligne (règle C-17), la part des lancements
annulés se lit sur le serveur (ordres `undoStart` contre `build`, `upgrade`, `research`,
`trainTroop`), et le geste `undo` compte les annulations faites à l'écran.

## 2026-12-08 — Un début deux fois plus rapide jusqu'à la goutte

**Intention :** demande du propriétaire, mot pour mot : « j'aimerais que le début soit plus
dynamique, divisons par 2 les temps d'attentes et par 2 les ressources nécessaires à
l'ouverture de la goutte ». La goutte, c'est le palier 3 : il faut 10 récoltes, 3 organites
bâtis, puis une mutation choisie. Les organites qui y mènent sont la Mitochondrie, la Vacuole
et les Cils.

**Changement** (`packages/data/src/balance.ts`) :

| Organite     | Prix en sucres | Chantier    |
| ------------ | -------------- | ----------- |
| Mitochondrie | 1 (inchangé)   | 5 s → 3 s   |
| Vacuole      | 60 → 30        | 45 s → 23 s |
| Cils         | 70 → 35        | 60 s → 30 s |

La cible « un joueur appliqué choisit sa première mutation en 2 à 6 minutes »
(`packages/bots/src/cibles.test.ts`) devient « en 1 à 3 minutes », à la demande du propriétaire.

**Méthode.** `simulate`, profils `applique` et `debutant`, graines 1 à 8, une heure de jeu,
moyenne des huit parties.

| Robot    | Mutation (goutte ouverte) avant | après |
| -------- | ------------------------------- | ----- |
| appliqué | 230 s                           | 117 s |
| débutant | 304 s                           | 160 s |

Le palier 1 ne bouge pas (3 s et 9 s) ; aucun robot n'attend sans rien pouvoir faire, avant
comme après.

**À savoir.** Le prix en sucres et la durée des améliorations de ces trois organites partent de
ces chiffres : ils sont aussi divisés par deux à tous les niveaux. Le prix en briques, qui pèse le
plus dans les améliorations, ne change pas. À revoir si le propriétaire juge la suite trop facile.

## 2026-12-08 — Le risque de l'attaque : des protections baissées très faiblement (RA-03, décision 4, ADR 0080)

**Intention :** ressources et troupes un peu moins faciles à protéger, pour que l'activité paie
(ADR 0080, décision 4). Le propriétaire, après avoir vu les mesures de l'entrée RA-03 des
réserves, plus haut : « baisser les deux très faiblement ». Cible retenue : le joueur qui vient
trois fois par jour (« trois ») ne recule presque pas, très loin des 81ᵉ (une heure de nuit en
moins) à 116ᵉ rangs (cinq points de pertes en plus) mesurés pendant RA-03. Et les deux cibles de
RA-03 tiennent toujours, tests des robots compris.

**Changement** (`packages/data/src/rivals.ts`) :

- `rivals.night.hours` : 8 → **7,5** (une nuit protégée de 7 h 30). Le schéma accepte le quart
  d'heure (il n'acceptait que l'heure pleine).
- `rivals.combat.defenderLossPercent` : 15 → **15,5**. Le schéma accepte le demi-point. Le
  pourcentage est arrondi au point à chaque combat : à force égale, la défense perd 16 % de ses
  cellules au lieu de 15 % ; deux fois plus faible que l'attaque, 31 % au lieu de 30 %.
- Les deux comptent contre les organismes simulés et entre humains (même nuit, mêmes pertes).
  Le bouclier d'une heure après une attaque subie, le mode absent (72 heures) et le plafond de
  pillage entre humains (70 % par semaine) ne bougent pas.
- Les textes du jeu ne disent plus « 8 h » en dur : l'écran de défense, le tuto « Régler sa
  nuit » et la FAQ lisent la durée dans l'équilibrage et l'écrivent « 7 h 30 »
  (`formatHours`, `packages/client/src/game/text.ts` ; `{h:nightHours}` dans les tutos et la
  FAQ). Les règles de la fiche de combat écrivent le pourcentage que le jeu applique (16 %),
  pas « 15.5 » (`battleRuleNumbers`, `packages/client/src/game/battleRules.ts`).

**Méthode :** robots joueurs (`simulateHuman`), 27 jours, monde de la graine, les mêmes cinq
rythmes que l'entrée RA-03 des réserves : offensif (10 visites, 6 pillages par jour), « dix »
(10, 2), récolteur (10, 0), « trois » (3 visites, 1 pillage), « deux » (2 visites de
10 minutes, aucun pillage). Douze graines (1, 4 … 34) pour tous ; **72 graines** (1 à 72) pour
« trois » et « deux », parce que leur rang varie beaucoup d'un monde à l'autre (voir « Lecture »).
Mention du 28/12/2026 : ce robot réglait sa nuit à 15 h de son heure (défaut décrit en tête du
journal) ; la mesure refaite est à l'entrée « La nuit du robot couvre son sommeil ».
Harnais hors dépôt : `research_notes\risque-attaque\` (`r3/variants.ts`, `agg72.cjs`,
`agg72r5.cjs` ; résultats `out/r4-*`, `out/r4x-*`, `out/r5-*`, `out/r5x-*`, `out/probe7.txt`).

**Les pas essayés** (mesurés sur `main` 649c469, juste après RA-03 ; « trois » et « deux », rang
médian de fin de saison ; entre parenthèses le p90 ; 72 graines sauf mention) :

| Réglage                                   | trois        | deux          | puissance de « trois » |
| ----------------------------------------- | ------------ | ------------- | ---------------------- |
| aucune baisse                             | 46 (85)      | 50 (62)       | 46 597                 |
| pertes 15,5 %                             | 49 (83)      | 50 (62)       | 45 725                 |
| nuit 7 h 45                               | 50 (118)     | 48,5 (63)     | 42 696                 |
| nuit 7 h 45 et pertes 15,5 %              | 52,5 (124)   | 49,5 (67)     | 41 565                 |
| nuit 7 h 50 et pertes 15,5 %              | 53 (115)     | 49 (86)       | 42 951                 |
| **nuit 7 h 30 et pertes 15,5 % (retenu)** | **58 (183)** | **50,5 (75)** | **40 536**             |
| pertes 16 % (12 graines)                  | 65 (112)     | 48 (99)       | 39 075                 |
| pertes 17 % (12 graines)                  | 76 (184)     | 53 (96)       | 36 617                 |
| nuit 7 h 30 (36 graines)                  | 45,5 (165)   | 50 (79)       | 45 301                 |

Pour mémoire, mesuré pendant RA-03 sur un réglage voisin : nuit de 7 heures, « trois » 81ᵉ ;
pertes à 18 %, 99ᵉ ; à 20 %, 116ᵉ ; les deux à la fois (6 heures et 20 %), 270ᵉ.

**Pourquoi 7 h 30 et pas 7 h 45.** Avec 7 h 45, « trois » recule un peu moins, mais le test des
robots qui garde la seconde cible de RA-03 (`human.test.ts`, graine 7, monde 27 : six pillages
par jour finissent devant aucun, avec au moins 25 % de puissance en plus) échoue sur `main`
518df17. Dans ce monde, le pilleur tombe du 5ᵉ au 10ᵉ rang. Même monde, même graine
(`out/probe7.txt`) :

| Nuit, pertes                | pilleur (rang, puissance) | récolteur (rang, puissance) | écart     |
| --------------------------- | ------------------------- | --------------------------- | --------- |
| 8 h, 15 % (avant)           | 5ᵉ, 93 650                | 24ᵉ, 67 190                 | +39 %     |
| 8 h, 15,5 %                 | 5ᵉ, 93 517                | 24ᵉ, 67 122                 | +39 %     |
| 7 h 45, 15 %                | 10ᵉ, 82 075               | 24ᵉ, 66 905                 | +23 %     |
| 7 h 45, 15,5 %              | 10ᵉ, 81 907               | 24ᵉ, 67 022                 | +22 %     |
| 7 h 45, 16 %                | 10ᵉ, 81 847               | 25ᵉ, 66 040                 | +24 %     |
| **7 h 30, 15,5 % (retenu)** | **5ᵉ, 94 010**            | **27ᵉ, 64 212**             | **+46 %** |
| 7 h 30, 15 %                | 5ᵉ, 94 010                | 27ᵉ, 64 380                 | +46 %     |
| 7 h 15, 15,5 %              | 5ᵉ, 93 337                | 24ᵉ, 66 902                 | +39,5 %   |
| 7 h, 15,5 %                 | 5ᵉ, 94 055                | 25ᵉ, 66 260                 | +42 %     |

C'est la nuit de 7 h 45 elle-même, pas les pertes, qui fait tomber ce pilleur dans ce monde ;
sur douze mondes, l'offensif reste 4ᵉ en médiane avec 7 h 45 comme avec 7 h 30. Abaisser le
seuil du test pour garder 7 h 45 n'est pas permis (règle C-02).

**Avant → après**, mesuré sur `main` 518df17 (avec le début deux fois plus rapide de l'entrée
précédente) ; « avant » = 8 heures et 15 %, « après » = 7 h 30 et 15,5 % ; 12 graines,
connexions comptées à partir du jour 10 ; « trois » et « deux » aussi sur 72 graines :

| Rythme         | rang médian | p90      | pire rang (graine)  | puissance médiane | pillages gagnés / perdus | attaques subies | réserve pleine en se connectant |
| -------------- | ----------- | -------- | ------------------- | ----------------- | ------------------------ | --------------- | ------------------------------- |
| offensif       | 5 → 4       | 7 → 7    | 11 (13) → 11 (13)   | 100 250 → 101 650 | 1 872 / 0 → 1 872 / 0    | 7 → 14          | 28 % → 28 %                     |
| « dix »        | 12 → 12     | 15 → 16  | 16 (10) → 18 (7)    | 82 597 → 82 342   | 624 / 0 → 624 / 0        | 9 → 10          | 2 % → 2 %                       |
| récolteur      | 22 → 21     | 28 → 27  | 30 (10) → 31 (10)   | 66 290 → 67 620   | 0 / 0 → 0 / 0            | 6 → 7           | 1 % → 1 %                       |
| « trois » (12) | 59 → 56     | 78 → 241 | 270 (13) → 245 (13) | 44 647 → 43 382   | 308 / 4 → 309 / 3        | 19 → 23         | 33 % → 35 %                     |
| « trois » (72) | 45,5 → 54   | 85 → 175 | 270 (13) → 276 (29) | 46 702 → 43 597   | 1 852 / 20 → 1 854 / 18  | 75 → 121        | —                               |
| « deux » (12)  | 45 → 49     | 50 → 63  | 52 (10) → 65 (34)   | 47 025 → 44 330   | 0 / 0 → 0 / 0            | 20 → 25         | 44 % → 44 %                     |
| « deux » (72)  | 49 → 51     | 59 → 69  | 91 (71) → 113 (39)  | 45 231 → 43 831   | 0 / 0 → 0 / 0            | 208 → 241       | —                               |

**Lecture.**

- **Le joueur présent ne bouge pas** : l'offensif, « dix » et le récolteur gardent leur rang,
  leur puissance et leurs pillages. Ils repoussent presque toutes les attaques : environ une par
  saison passe (l'offensif en subit 14 en douze saisons au lieu de 7, « dix » 10 au lieu de 9). Les deux cibles de l'entrée RA-03 des
  réserves tiennent : l'offensif finit 4ᵉ, le récolteur 21ᵉ ; la réserve de « dix » est pleine à
  2 % des connexions ; le test du pilleur donne +46 %.
- **Le joueur peu présent recule un peu** : « trois » perd 8 à 9 rangs en médiane sur 72
  saisons (45,5ᵉ → 54ᵉ) et 7 % de puissance ; il subit une attaque de plus environ deux saisons
  sur trois. « deux » recule de 2 rangs. C'est l'effet voulu de la décision 4 (l'absence protège
  un peu moins), à l'échelle « très faible » demandée.
- **Le p90 de « trois » double** (85ᵉ → 175ᵉ) : une saison sur dix environ tourne mal. Raccourcir
  la nuit, même de 10 minutes, décale l'heure de toutes les attaques suivantes (une attaque qui
  tombe dans la nuit revient « fin de nuit + 5 à 11 heures »). Dans certains mondes, la saison
  de « trois » s'effondre (graines 13 et 29) ; dans d'autres, rien ne change. Une nuit de 7 h 50
  ne fait pas mieux que 7 h 45 : l'effet ne suit pas la taille du pas. Les pertes à 15,5 % seules
  ne changent presque rien (46ᵉ → 49ᵉ).
- **Douze graines ne suffisent pas pour ces deux rythmes** : sur les douze premières, « trois »
  passe du 59ᵉ au 56ᵉ rang ; sur 72, du 45,5ᵉ au 54ᵉ.
- **La faim des joueurs présents qui ne pillent pas** : « dix » 1 251 → 1 205 cellules mortes de
  faim en tout sur douze saisons, récolteur 891 → 1 544. Elle tient à quelques mondes (graines
  1, 16, 22, et 25 pour le récolteur), et pas aux attaques : la graine 25 du récolteur perd 436
  cellules de faim sans subir une seule attaque. À suivre dans la boucle des 200 saisons
  (RA-05), avec la famine notée dans l'entrée RA-03 des réserves.

**Tests** : le schéma refuse une nuit qui n'est pas au quart d'heure et des pertes qui ne sont
pas au demi-point (`packages/data/src/rivals.test.ts`). `packages/core/src/rivals.test.ts` (16 %
à force égale, 31 % à un contre deux) ; `packages/client/src/game/battleRules.test.ts` (la fiche
écrit 16, jamais « 15.5 ») ; `packages/client/src/game/tutorial.test.ts` (« 7 h 30 », « 7 h 45 »,
« 8 h », jamais « 7.75 »). Les deux tests des robots de l'entrée RA-03 des réserves
(`human.test.ts`) passent. Les empreintes figées du rattrapage des naissances
(`packages/core/src/births.test.ts`) changent pour quelques absences (la nuit et les pertes
entrent dans l'état) : le nombre de naissances est le même partout, et le rattrapage par lots
donne toujours l'état calculé naissance par naissance.

**Captures** (hors dépôt) : `research_notes\risque-attaque\captures\decision-4\`.

- L'écran de défense, sur téléphone et sur ordinateur, en français et en anglais.
- Le tuto « Régler sa nuit », sur ordinateur en français et sur téléphone en anglais.
- La FAQ « Peut-on m'attaquer ? », sur téléphone et sur ordinateur, en français.
- Partout, la nuit est écrite « 7 h 30 ».
- Les règles de la fiche de combat, dans un rapport de défense, sur téléphone et sur
  ordinateur : « la défense perd 16 % ».

**Parties en cours** : la nuit et les pertes changent dès la mise en ligne, pour tous (aucune
saison réelle n'est ouverte). L'heure de nuit choisie par chaque joueur ne change pas.

## 2026-12-10 — Sobriété pesée, et les branches remesurées sans le tirage (suites de RJ-03, RJ-09 ; aucun chiffre changé)

**Intentions :**

1. Savoir ce que pèse Sobriété (`frugal`, entretien −3 % par niveau) face aux onze autres
   évolutions, maintenant qu'elle ne dort plus (entrée RJ-03). Cible proposée : à aucun moment de
   la saison, Sobriété n'apporte nettement plus de puissance qu'Enzymes, l'évolution qui agit sur
   la même chose (le sucre qui nourrit l'armée). Si elle domine, le plus petit réglage de
   `BALANCE` qui la ramène dans le rang.
2. Refaire au monde 27, sans le tirage, les écarts entre branches de RJ-04 à RJ-09. Cible : moins
   de 6 points entre les branches sans risque d'une fourche (ADR 0079, décision 4) ; le Grand
   prédateur n'y est pas tenu.

**Aucun chiffre du jeu ne change dans cette entrée** : la cible 1 n'est atteinte qu'au prix d'une
baisse forte, que le propriétaire doit choisir (plus bas). Le jeu en ligne ne bouge pas.

**Méthode.** `simulateHuman`, 27 jours, code de `main` 2d13506. Les deux séries de mondes de
RJ-09 : **monde 27** (graine du monde 27, place 4) et **mondes de l'audit** (graine du monde
1000 + 7 × graine, place 13 × graine modulo 500). Trois rythmes, dix visites de cinq minutes par
jour : « dix » (2 pillages par jour), agressif (6) et récolteur (aucun). Pour peser une
évolution, la même graine est jouée deux fois : telle quelle, puis avec l'effet de cette évolution
mis à 0 (`percentPerLevel` = 0 ; le robot la paie et l'exprime quand même, au même rythme). Son
poids, c'est la puissance avec, divisée par la puissance sans, moins 1 ; médiane des graines.
Graines 0 à 26 pour Sobriété et Enzymes, 0 à 8 pour les dix autres. Programme de mesure hors du
dépôt.

### Ce que pèse chaque évolution (fourches fermées, le jeu en ligne)

Poids en pourcentage de puissance, médiane ; « rang » : rang médian de fermeture, avec puis
sans l'effet de Sobriété.

| Monde, rythme   | Sobriété j9 | j13   | j17   | j27   | Enzymes j13 | j17   | j27   | Réparation j13 | j27   | Les neuf autres, toute la saison | Rang, sans Sobriété |
| --------------- | ----------- | ----- | ----- | ----- | ----------- | ----- | ----- | -------------- | ----- | -------------------------------- | ------------------- |
| 27, « dix »     | +30,1       | +68,9 | +65,0 | +43,2 | +16,5       | +18,8 | +19,8 | +37,2          | +7,9  | −4,8 à +4,0                      | 16ᵉ → 40ᵉ           |
| 27, agressif    | +23,4       | +74,1 | +67,4 | +97,8 | +14,9       | +14,1 | +14,5 | +32,5          | +21,7 | −1,9 à +10,5                     | 5ᵉ → 46ᵉ            |
| 27, récolteur   | +23,0       | +64,4 | +59,7 | +47,5 | +21,9       | +30,6 | +24,2 | +35,0          | +7,6  | −4,1 à +2,3                      | 26ᵉ → 52ᵉ           |
| audit, « dix »  | +29,9       | +67,5 | +65,5 | +46,0 | +19,6       | +17,3 | +24,3 | +30,3          | +16,1 | −2,3 à +6,5                      | 12ᵉ → 34ᵉ           |
| audit, agressif | +30,7       | +69,3 | +64,2 | +49,6 | +14,3       | +14,8 | +13,9 | +30,0          | +25,6 | −1,5 à +3,0                      | 5ᵉ → 22ᵉ            |
| audit, récolt.  | +22,9       | +67,3 | +59,7 | +46,4 | +15,8       | +31,0 | +20,3 | +35,2          | +4,9  | −4,0 à +3,6                      | 21ᵉ → 48ᵉ           |

**Sobriété domine les onze autres**, dans les deux séries de mondes et aux trois rythmes : de +60
à +74 % de puissance aux jours 13 à 17, de +43 à +98 % à la fermeture. Viennent ensuite Enzymes
(+14 à +31 % aux jours 13 à 27 ; +31 % au jour 17 du récolteur, mondes de l'audit) et
Réparation rapide (+30 à +37 % au jour 13, puis +5 à +26 %). Les neuf autres pèsent presque 0
dans la puissance : leurs effets (attaque, défense, charge, trajets, réserve, récolte, protéines
de chasse) n'y comptent pas, ou les robots n'en tirent rien. C'est une limite
de la mesure, déjà notée pour la défense de l'Œil (entrée RJ-07), pas la preuve qu'elles ne
servent à rien.

### Pourquoi : les réductions d'entretien s'additionnent, jusqu'au plancher

Les bonus d'une même statistique s'additionnent (`modifierPercent`,
`packages/core/src/stats.ts`), et chaque point se retire du prix de départ, pas de l'entretien
déjà réduit. Pile d'entretien des robots, monde 27, rythme « dix », médiane de 27 graines :

| Jour                                     | 5   | 9   | 13  | 17  | 21  | 24  | 27  |
| ---------------------------------------- | --- | --- | --- | --- | --- | --- | --- |
| Somme des réductions, sans plancher (%)  | −37 | −58 | −73 | −81 | −89 | −89 | −91 |
| dont Sobriété (%)                        | −6  | −18 | −24 | −27 | −30 | −30 | −30 |
| Noyau (niveau ; −2 % par niveau au-delà) | 9   | 12  | 15  | 16  | 17  | 17  | 18  |
| Dormance                                 | −15 | −15 | −15 | −15 | −15 | −15 | −15 |
| Alliance et autres (%)                   | 0   | −3  | −6  | −9  | −12 | −12 | −12 |
| Entretien payé (% du prix de départ)     | 63  | 42  | 27  | 25  | 25  | 25  | 25  |

(les mondes de l'audit donnent les mêmes chiffres, à un ou trois points près.) Les robots font
naître des cellules tant que leur sucre nourrit l'armée (`upkeepBudget`,
`packages/bots/src/raider.ts`) : l'armée suit l'inverse de l'entretien payé.

- **Au jour 13**, sans Sobriété, l'entretien payé serait de 51 % au lieu de 27 % : à sucre égal,
  l'armée est presque deux fois plus grande avec elle. Plus la pile approche du plancher, plus un
  même point retiré pèse lourd.
- **Vers le jour 15**, la pile passe le plancher de −75 % (`modifierFloorPercent`), puis le
  dépasse de 6 à 16 points. Le poids de Sobriété ne dépend plus alors de son propre chiffre, mais
  de l'écart entre les autres réductions (−59 à −61 % aux jours 21 à 27) et le plancher : 39 à
  41 % d'entretien payé sans elle, 25 % avec, soit une armée de +56 à +64 %.
- **Enzymes**, à l'inverse, ajoute ses +50 % de sucre à +107 % d'autres bonus de sucre (jour 27,
  médiane) : +24 % de sucre réel. La même addition dilue un bonus « en plus » et concentre une réduction.

**C'est la vraie cause**, et la même que pour la Colonie (entrée RJ-09) : le chiffre d'une
réduction d'entretien ne dit pas ce qu'elle fait. Le tirage, en endormant Sobriété au monde 27,
le cachait (entrée RJ-03, +56,6 %).

### Deux réglages essayés : −2 et −1 % par niveau

Mêmes graines (0 à 26), mêmes mondes. Poids de Sobriété (avec / sans son effet − 1), et la
puissance de la saison face à aujourd'hui (−3 %) :

| Monde, rythme   | Réglage | j9    | j13   | j17   | j21   | j27   | Puissance j13 face à aujourd'hui | j27   | Rang médian |
| --------------- | ------- | ----- | ----- | ----- | ----- | ----- | -------------------------------- | ----- | ----------- |
| 27, « dix »     | −3      | +30,1 | +68,9 | +65,0 | +51,3 | +43,2 |                                  |       | 16ᵉ         |
|                 | −2      | +17,5 | +34,0 | +51,3 | +56,6 | +42,5 | −20,4                            | +0,7  | 16ᵉ         |
|                 | −1      | +7,8  | +14,0 | +19,4 | +25,9 | +27,5 | −32,6                            | −10,4 | 25ᵉ         |
| 27, agressif    | −3      | +23,4 | +74,1 | +67,4 | +46,1 | +97,8 |                                  |       | 5ᵉ          |
|                 | −2      | +14,1 | +37,8 | +53,4 | +47,5 | +97,0 | −20,7                            | −0,3  | 5ᵉ          |
|                 | −1      | +6,4  | +15,2 | +20,7 | +27,1 | +78,2 | −33,9                            | −10,9 | 10ᵉ         |
| 27, récolteur   | −3      | +23,0 | +64,4 | +59,7 | +49,0 | +47,5 |                                  |       | 26ᵉ         |
|                 | −2      | +13,8 | +34,1 | +51,9 | +55,6 | +47,4 | −18,8                            | +0,2  | 26ᵉ         |
|                 | −1      | +6,3  | +14,0 | +19,0 | +19,9 | +22,4 | −31,0                            | −16,7 | 34ᵉ         |
| audit, « dix »  | −3      | +29,9 | +67,5 | +65,5 | +47,1 | +46,0 |                                  |       | 12ᵉ         |
|                 | −2      | +17,4 | +36,2 | +54,7 | +49,5 | +48,0 | −18,9                            | +0,1  | 11ᵉ         |
|                 | −1      | +7,7  | +14,7 | +20,7 | +26,2 | +32,7 | −31,8                            | −9,0  | 17ᵉ         |
| audit, agressif | −3      | +30,7 | +69,3 | +64,2 | +53,4 | +49,6 |                                  |       | 5ᵉ          |
|                 | −2      | +17,8 | +38,1 | +57,8 | +54,6 | +50,0 | −18,5                            | 0,0   | 5ᵉ          |
|                 | −1      | +7,9  | +15,1 | +21,8 | +28,8 | +36,7 | −32,0                            | −2,6  | 7ᵉ          |
| audit, récolt.  | −3      | +22,9 | +67,3 | +59,7 | +48,2 | +46,4 |                                  |       | 21ᵉ         |
|                 | −2      | +13,7 | +35,5 | +52,5 | +55,2 | +51,4 | −19,1                            | +1,2  | 21ᵉ         |
|                 | −1      | +6,3  | +14,7 | +19,8 | +24,4 | +28,5 | −31,1                            | −12,5 | 31ᵉ         |

- **−2 % par niveau** coupe son poids de moitié aux jours 9 à 13, et le baisse encore de 6 à
  14 points au jour 17 (+51 à +58 % au lieu de +60 à +67 %) : la pile y est vers −72 %, pas encore
  au plancher. **À partir du jour 21, il ne change plus rien** : la pile touche de nouveau le
  plancher, et le poids est le même ou plus haut (+46 à +57 % au jour 21, +42 à +97 % à la
  fermeture). Sobriété reste loin devant Enzymes. Cible manquée.
- **−1 % par niveau** la ramène dans le rang d'Enzymes et de Réparation rapide (+14 à +15 % au
  jour 13, +22 à +37 % à la fermeture, sauf l'agressif du monde 27 : +78 %). Mais toute la saison
  y perd : de −31 à −34 % de puissance au jour 13, de −3 à −17 % à la fermeture, et les robots
  reculent face aux organismes simulés, qui ne changent pas (récolteur du monde 27 : 26ᵉ → 34ᵉ ;
  « dix » : 16ᵉ → 25ᵉ). Et la Colonie repasse devant au corps (plus bas) : elle retrouve de la
  place sous le plancher.

**Choix : aucun réglage appliqué.** −2 est une baisse visible (le chiffre de la fiche change) qui
manque sa cible ; −1 l'atteint, mais c'est une baisse forte de tout le jeu, qui demande l'avis du
propriétaire, et qui rouvre l'écart de la Colonie. Appliquer −2 maintenant, puis −1 ou une règle
plus tard, ferait changer Sobriété deux fois sous les yeux des joueurs.

### Ce qu'un joueur en ligne verrait si Sobriété baissait en pleine saison

Robots « dix », monde 27, graines 0 à 8 : la saison jouée à −3, puis Sobriété baissée à la fin du
jour 13 ou du jour 20 (rien n'est retiré : les niveaux restent).

| Baisse               | Cellules mortes de faim ensuite (médiane ; pire) | Armée le lendemain (sans baisse) | Puissance au jour 27 face à sans baisse | Rang de fermeture |
| -------------------- | ------------------------------------------------ | -------------------------------- | --------------------------------------- | ----------------- |
| à −2, fin du jour 13 | 0 ; 84                                           | 1 858 (1 944)                    | +1,0 %                                  | 16ᵉ → 13ᵉ         |
| à −1, fin du jour 13 | 535 ; 558                                        | 1 308 (1 944)                    | −10,6 %                                 | 16ᵉ → 25ᵉ         |
| à −2, fin du jour 20 | 0 ; 0                                            | 1 738 (1 738)                    | 0,0 %                                   | 16ᵉ → 16ᵉ         |
| à −1, fin du jour 20 | 163 ; 330                                        | 1 649 (1 738)                    | −10,7 %                                 | 16ᵉ → 25ᵉ         |

Avec −1, l'entretien monte d'un coup et l'armée qui dépasse ce que le sucre nourrit meurt de faim
(`starve`, `packages/core/src/births.ts`) : au jour 13, plus d'un quart de l'armée en un jour. Ce
serait retirer au joueur ce qu'il a acquis. Une baisse forte ne peut donc venir qu'entre deux
saisons, ou avec une règle de passage (à `backend-senior`). Aucune saison réelle n'est ouverte
aujourd'hui.

### La règle qui corrigerait à la source (proposée à `backend-senior`, pas écrite)

Retirer chaque réduction d'entretien de l'entretien **déjà réduit** par les autres (les
multiplier), au lieu de les additionner : c'est la règle proposée pour la Colonie (spécification
des 27 chemins, partie 16, point 10), étendue à toutes les réductions d'entretien. Son chiffre
dirait alors ce qu'elle fait : « −30 % » vaudrait 30 % de moins à tout moment, plancher compris.
**Estimation par le calcul, pas mesurée**, sur la pile du tableau plus haut : au jour 13,
l'entretien payé passerait de 27 % à environ 44 %, au jour 27 de 25 % à environ 35 % ; le poids de
Sobriété tomberait de +69 % à environ +32 % au jour 13, de +64 % à environ +43 % en fin de saison ;
avec −2 % par niveau en plus, environ +25 %. Mais les armées de tous les joueurs fondraient d'un
tiers environ : c'est un rééquilibrage de tout le jeu, à mesurer avant d'être choisi, et à faire
entre deux saisons.

### Les branches, remesurées sans le tirage (monde 27)

La méthode de RJ-09 : la même graine jouée deux fois, sans puis avec la fourche mesurée (le
souffle : sans fourche, puis `["breath"]` ; la perception : `["breath"]`, puis
`["breath", "sense"]` ; le corps : `["breath", "sense"]`, puis `true`) ; graines 0 à 26, neuf par
branche ; gain de puissance de la branche, médiane ; écart entre les branches sans risque, en
points. Le rythme récolteur est mesuré pour la première fois au souffle et à la perception.

| Souffle   | j4  | j6  | j8  | j10 | j12 | j14 | j17 | j19 | j21      | j24 | j26 | j27      |
| --------- | --- | --- | --- | --- | --- | --- | --- | --- | -------- | --- | --- | -------- |
| « dix »   | 5,1 | 1,4 | 1,7 | 1,5 | 2,2 | 3,2 | 1,6 | 4,7 | 5,6      | 2,7 | 3,8 | **14,5** |
| agressif  | 5,1 | 1,4 | 1,2 | 1,7 | 2,0 | 1,9 | 1,6 | 4,4 | 2,7      | 3,9 | 4,2 | 5,9      |
| récolteur | 5,1 | 2,0 | 1,8 | 1,9 | 1,4 | 1,2 | 1,3 | 4,5 | **10,4** | 1,2 | 1,7 | **6,0**  |

| Perception | j9  | j10 | j12 | j13 | j15 | j17 | j21 | j24 | j27 |
| ---------- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| « dix »    | 0,7 | 0,2 | 0,4 | 2,6 | 0,6 | 1,3 | 4,7 | 1,4 | 3,9 |
| agressif   | 0,4 | 0,2 | 1,0 | 0,5 | 0,4 | 1,1 | 0,7 | 0,4 | 0,2 |
| récolteur  | 0,5 | 0,8 | 0,1 | 0,9 | 0,3 | 0,2 | 1,2 | 1,9 | 0,7 |

| Corps : Coque et Colonie | j17 | j18 | j19 | j21 | j24 | j27 |
| ------------------------ | --- | --- | --- | --- | --- | --- |
| « dix »                  | 0,6 | 0,8 | 0,6 | 1,0 | 1,6 | 1,7 |
| agressif                 | 0,9 | 1,6 | 0,9 | 3,0 | 0,7 | 0,8 |
| récolteur                | 0,3 | 0,1 | 0,3 | 0,0 | 2,3 | 0,4 |

Gain de chaque corps, en pourcentage de puissance, médiane de neuf graines ; « devant » : la
branche sans risque qui mène ce jour-là.

| Rythme, corps              | j17   | j18             | j19   | j21           | j24           | j27   |
| -------------------------- | ----- | --------------- | ----- | ------------- | ------------- | ----- |
| « dix », Coque             | +1,7  | +2,5            | +2,8  | +5,0          | +3,3          | +3,0  |
| « dix », Colonie           | +1,1  | +1,7            | +2,2  | +4,0          | +1,7          | +1,3  |
| « dix », Grand prédateur   | +1,1  | +1,8            | +2,8  | +4,5          | +2,8          | +9,5  |
| « dix », devant            | Coque | Coque           | Coque | Coque         | Coque         | Coque |
| agressif, Coque            | +2,5  | +4,1            | +5,6  | +7,3          | +2,9          | +2,8  |
| agressif, Colonie          | +1,6  | +2,5            | +4,7  | +4,3          | +2,2          | +2,0  |
| agressif, Grand prédateur  | +2,4  | +4,2            | +5,8  | +5,6          | +4,0          | +3,0  |
| agressif, devant           | Coque | Coque           | Coque | Coque         | Coque         | Coque |
| récolteur, Coque           | +1,5  | +1,5            | +1,7  | +1,1          | −2,2          | +1,7  |
| récolteur, Colonie         | +1,2  | +1,5            | +1,4  | +1,1          | +0,1          | +1,3  |
| récolteur, Grand prédateur | +1,4  | +1,8            | +2,2  | +1,8          | +1,2          | +1,3  |
| récolteur, devant          | Coque | Colonie (< 0,1) | Coque | Coque (< 0,1) | Colonie (2,3) | Coque |

**Lecture :**

- **La Colonie n'est plus nettement en tête du corps.** Sans le tirage, la pile d'entretien
  touche le plancher vers le jour 15 (en médiane) : ses −2 % d'entretien n'y ajoutent plus rien.
  La Coque mène tous les jours mesurés aux rythmes « dix » et agressif ; chez le récolteur, la
  Colonie mène au jour 18 (de moins de 0,1 point) et au jour 24 (de 2,3 points), la Coque les
  autres jours. L'écart Coque–Colonie ne dépasse pas 3 points, dans un sens ou dans l'autre
  (avec le tirage, la Colonie menait de 2,9 à 7,9 points, entrée RJ-09). La cible tient,
  récolteur compris.
- **La Coque chez le récolteur** ne passe plus sous la saison sans corps qu'au jour 24 (−2,2 %) ;
  elle finit à +1,7 %.
- **La perception** tient à 4,7 points au plus toute la saison, aux trois rythmes.
- **Le souffle** tient sous 6 points, sauf trois jours. Au jour 4 (le jour du choix), 5,1 points,
  comme dans RJ-09. Au jour 27 du rythme « dix » (14,5 points) et au jour 21 du récolteur (10,4),
  c'est la Fermentation seule, sur les neuf graines (+13 % au jour 27, de +3 à +16 % ; +10 % au
  jour 21, de +8 à +15 %), le temps d'un jour : l'écart est de 3,8 points la veille du jour 27, de
  3,4 et 2,0 points la veille et le lendemain du jour 21. Au jour 27, une zone anoxique couvre la
  cellule du robot de 0 h à 16 h (vérifié, graine 2) : la Fermentation ne perd rien sans air
  (spécification, partie 4), les autres perdent 30 % de production et font naître moins de
  cellules. C'est l'avantage voulu de cette branche, le jour où son événement tombe ; aucun chiffre
  n'est changé pour lui. Le pic du jour 21 du récolteur n'est **pas expliqué** : aucune zone
  anoxique ne couvre sa cellule ce jour-là (graine 2). Le jour 27 du récolteur est à la limite
  (6,0 points), le jour 27 de l'agressif se lit maintenant (5,9 ; illisible dans RJ-09).
- **Le Grand prédateur** (non tenu à la cible) : de +1,1 à +9,5 %, au plus haut au jour 27 du
  rythme « dix ».

**Si Sobriété passait à −1 % par niveau**, le corps changerait (mêmes graines, mêmes rythmes) :
la Colonie repasserait en tête, de +7 à +14 % ; l'écart Coque–Colonie monterait à 3,9 à
6,6 points au rythme « dix », 4,0 à 6,1 à l'agressif, **6,1 à 7,4 au récolteur** (cible manquée
tous les jours). −1 sur Sobriété demanderait donc aussi la règle de la Colonie, ou une Colonie à
−1 %.

**Le jeu en ligne ne bouge pas** : aucun chiffre changé.

## 2026-12-11 — La règle de l'entretien déjà réduit, mesurée (suite de RJ-03 ; aucun chiffre changé)

**Ce que le propriétaire a demandé.** Trois corrections de Sobriété lui ont été proposées (entrée
du 10/12) : −2 % par niveau, −1 % par niveau, ou une règle où chaque réduction d'entretien se
retire de l'entretien déjà réduit. Sa réponse : « Règle, mesurée d'abord ». Cette entrée est
cette mesure. **Rien n'est adopté** : ni la règle, ni une compensation.

**Intentions (celles du 10/12, gardées) :**

1. À aucun moment de la saison, Sobriété n'apporte nettement plus de puissance qu'Enzymes.
2. Moins de 6 points entre les branches sans risque d'une fourche (ADR 0079, décision 4) ; le
   Grand prédateur n'y est pas tenu.
3. Ajoutée ici : la saison garde la puissance d'aujourd'hui, et une règle appliquée en cours de
   saison ne fait mourir aucune cellule de faim (rien de ce qui est acquis n'est retiré).

**La règle mesurée.** Dans `modifierPercent` (`packages/core/src/stats.ts`), pour l'entretien
seulement : entretien payé = prix × Π(1 + rᵢ) au lieu de prix × (1 + Σ rᵢ). Chaque source compte
pour **une** réduction : le Noyau (−2 % par niveau au-delà du premier, en un bloc), la Dormance
(−15 %), Sobriété (−3 % par niveau, en un bloc), l'entretien partagé de l'alliance (−3 % par
niveau), la Colonie (−2 %). Le plancher de −75 % reste appliqué après. Le moteur a été changé
le temps de la mesure, dans la branche de travail, puis remis tel quel : aucun code n'est
livré. La même graine jouée avec l'addition (le jeu d'aujourd'hui) donne exactement la saison
de l'entrée du 10/12 (vérifié, graine 0) ; ses saisons servent donc de « avant ».

**Méthode** (celle du 10/12). `simulateHuman`, 27 jours, code de `main` 9a8e826 (le moteur n'a pas
changé depuis 2d13506). Monde 27 (place 4) et mondes de l'audit (monde 1000 + 7 × graine, place
13 × graine modulo 500). Rythmes « dix » (2 pillages par jour), agressif (6) et récolteur (0),
dix visites de cinq minutes par jour. Graines 0 à 26 (0 à 8 pour Réparation rapide et pour les
changements en cours de saison). Poids d'une évolution : puissance avec, divisée par puissance
sans son effet (`percentPerLevel` = 0), moins 1 ; médiane. Programme de mesure hors du dépôt.

### Ce que fait la règle seule

Pile d'entretien des robots, monde 27, rythme « dix », médiane de 27 graines :

| Jour                                 | 1   | 4   | 5   | 9   | 13  | 17  | 21  | 27  |
| ------------------------------------ | --- | --- | --- | --- | --- | --- | --- | --- |
| Noyau (niveau)                       | 6   | 9   | 9   | 12  | 15  | 16  | 17  | 18  |
| Sobriété (niveaux)                   | 0   | 1   | 2   | 6   | 8   | 9   | 10  | 10  |
| Dormance (−15 %)                     | non | non | oui | oui | oui | oui | oui | oui |
| Alliance (%)                         | 0   | 0   | 0   | −3  | −6  | −9  | −12 | −12 |
| Entretien payé, addition (% du prix) | 90  | 81  | 63  | 42  | 27  | 25  | 25  | 25  |
| Entretien payé, règle (% du prix)    | 90  | 81  | 67  | 53  | 44  | 40  | 36  | 35  |

Jusqu'au jour 4, seul le Noyau réduit l'entretien : la règle n'y change rien, la première
session est intacte. Ensuite, l'entretien payé monte de 4 à 17 points. **Le plancher de −75 %
n'est plus jamais touché** par les robots (au plus −67 %, mondes de l'audit, agressif, jour 27).

Puissance et armée, règle face à l'addition (même graine, médiane, en %) :

| Monde, rythme   | Puissance j9 / j13 / j17 / j21 / j27  | Armée j9 / j13 / j17 / j21 / j27      |
| --------------- | ------------------------------------- | ------------------------------------- |
| 27, « dix »     | −16,0 / −33,7 / −32,3 / −23,4 / −23,7 | −17,9 / −34,4 / −37,0 / −33,9 / −26,7 |
| 27, agressif    | −14,0 / −35,1 / −32,7 / −23,6 / −23,5 | −16,2 / −35,9 / −37,0 / −31,3 / −25,3 |
| 27, récolteur   | −13,7 / −31,8 / −31,0 / −23,6 / −26,2 | −15,4 / −32,8 / −36,7 / −35,8 / −27,7 |
| audit, « dix »  | −16,0 / −34,1 / −32,1 / −24,4 / −24,9 | −17,7 / −36,0 / −35,4 / −32,9 / −26,4 |
| audit, agressif | −16,2 / −34,7 / −30,9 / −26,9 / −22,8 | −18,3 / −38,4 / −36,0 / −30,8 / −24,4 |
| audit, récolt.  | −13,6 / −33,9 / −31,1 / −24,0 / −23,7 | −15,3 / −34,8 / −36,2 / −35,1 / −27,4 |

- **Les armées fondent d'un tiers aux jours 13 à 21** (−31 à −38 %), d'un quart à la fermeture.
  L'estimation du 10/12 (« environ un tiers ») est confirmée. La production de sucre ne change
  pas (12,8 sucres par seconde au jour 9, 23,1 au jour 27, monde 27, « dix ») ; la part que
  l'armée en mange non plus (77 à 115 % selon le rythme et le jour) : les robots nourrissent la même
  dépense avec moins de cellules.
- **Le rang face aux organismes simulés**, qui ne changent pas, recule : fermeture 16ᵉ → 32ᵉ
  (27, « dix »), 5ᵉ → 21ᵉ (agressif), 26ᵉ → 45ᵉ (récolteur) ; 12ᵉ → 27ᵉ, 5ᵉ → 15ᵉ, 21ᵉ → 41ᵉ
  (audit). Au jour 13 : 3ᵉ → 23ᵉ (27, « dix »).
- **Morts de faim** : aucune de plus. Les seules sont celles des mondes de l'audit, déjà là avec
  l'addition dans les mêmes mondes (de 84 à 281 cellules par saison au lieu de 137 à 465).
- **Le rythme agressif est au bord de la falaise.** Ses robots dépensent plus de sucre que leur
  production et comptent sur le pillage (la cause du décrochage n'est pas étudiée ici). Sous la
  règle, 2 graines sur 27 décrochent déjà (monde 27 : 26 000 et 51 000 de puissance au lieu de
  71 000), et dès qu'on retire une évolution, plus de la moitié des graines tombe (rang médian
  171ᵉ sans Sobriété, 159ᵉ dans les mondes de l'audit). Les poids du rythme agressif après le
  jour 21 ne se lisent donc pas sous la règle seule (+199 % pour Sobriété, +161 % pour Enzymes,
  +193 % pour Réparation au jour 27) : ce n'est pas l'évolution qui pèse, c'est la chute de
  l'autre saison.

### Poids des évolutions sous la règle (jours 13 / 21 / 27, médiane, en %)

| Monde, rythme   | Addition : Sobriété ; Enzymes ; Réparation                            | Règle : Sobriété ; Enzymes ; Réparation                                   |
| --------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| 27, « dix »     | +68,9 / +51,3 / +43,2 ; +16,5 / +16,4 / +19,8 ; +37,2 / +12,3 / +7,9  | +23,8 / +34,6 / +30,1 ; +16,9 / +20,2 / +22,9 ; +23,6 / +15,9 / +11,1     |
| 27, agressif    | +74,1 / +46,1 / +97,8 ; +14,9 / +14,2 / +14,5 ; +32,5 / +18,7 / +21,7 | +25,1 / falaise ; +14,0 / +15,9 / falaise ; +23,5 / +16,3 / falaise       |
| 27, récolteur   | +64,4 / +49,0 / +47,5 ; +21,9 / +16,8 / +24,2 ; +35,0 / +2,3 / +7,6   | +23,7 / +30,3 / +29,2 ; +16,8 / +15,8 / +19,0 ; +18,9 / +6,4 / +9,2       |
| audit, « dix »  | +67,5 / +47,1 / +46,0 ; +19,6 / +19,3 / +24,3 ; +30,3 / +8,0 / +16,1  | +24,5 / +34,6 / +39,5 ; +18,6 / +19,0 / +29,7 ; +27,3 / +10,4 / +17,7     |
| audit, agressif | +69,3 / +53,4 / +49,6 ; +14,3 / +14,5 / +13,9 ; +30,0 / +20,7 / +25,6 | +24,5 / +46,4 / falaise ; +13,0 / +16,2 / +22,8 ; +22,5 / +22,1 / falaise |
| audit, récolt.  | +67,3 / +48,2 / +46,4 ; +15,8 / +17,1 / +20,3 ; +35,2 / +4,3 / +4,9   | +24,9 / +29,8 / +35,5 ; +14,7 / +15,6 / +20,5 ; +19,6 / +3,4 / +9,2       |

(Réparation rapide : graines 0 à 8.) **La règle coupe le poids de Sobriété par deux à trois** :
+24 à +25 % au jour 13 au lieu de +64 à +74 %, +30 à +46 % au jour 21, +29 à +40 % à la
fermeture. Au jour 13, elle est au niveau de Réparation rapide. Mais elle reste devant Enzymes
de 6 à 16 points aux jours 13 à 27 (+34,6 contre +20,2 au jour 21, 27, « dix » ; 30 points au
jour 21 de l'agressif de l'audit, près de la falaise) : la cible 1 est approchée, pas tenue.
Enzymes et Réparation ne changent presque pas.

### Les branches sous la règle (monde 27, graines 0 à 26)

Écart le plus grand entre branches sans risque, en points (« dix » / agressif / récolteur) :

| Fourche    | Addition (10/12)                                                             | Règle seule                                                                                            |
| ---------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Souffle    | sous 6, sauf 14,5 (j27, « dix ») et 10,4 (j21, récolt.) ; 6,0 (j27, récolt.) | sous 6, sauf 9,6 (j27, « dix »), 14,2 (j21, récolt.), et à l'agressif 8,1 (j19), 6,1 (j24), 29,3 (j27) |
| Perception | 4,7 / 1,1 / 1,9                                                              | 2,3 / 1,8 / 1,9                                                                                        |
| Corps      | 1,7 / 3,0 / 2,3                                                              | 2,4 / 2,5 / 4,7                                                                                        |

- **La Colonie reprend la tête du corps, sans repasser la cible** : sous la règle, ses −2 %
  valent 2 % de moins à tout moment, et la pile n'est plus au plancher. Elle mène presque tous
  les jours, du jour 17 à la fermeture (+2,9 à +10,5 % de puissance), de 4,7 points au plus
  (récolteur, jour 24). La Coque gagne de −1 à +10 %, le Grand prédateur de +1 à +9 %.
- **Le souffle** : les deux pics de la Fermentation restent, aux mêmes jours (zone anoxique au
  jour 27 du « dix », jour 21 du récolteur, entrée du 10/12). Le 29,3 du jour 27 agressif, c'est
  la falaise : six des neuf graines de la Chimiosynthèse y tombent (d'environ 71 000 à 40 000 –
  63 000 de puissance), pas un désavantage de branche.

### Une règle appliquée en pleine saison

Saison jouée avec l'addition, puis la règle à la fin du jour 13 ou du jour 20 (rien n'est
retiré : niveaux et cellules restent). Monde 27, graines 0 à 8.

| Changement                                             | Mortes de faim le lendemain (part de l'armée, médiane ; pire) | Armée le lendemain (sans changement) | Rang de fermeture |
| ------------------------------------------------------ | ------------------------------------------------------------- | ------------------------------------ | ----------------- |
| règle seule, j13, « dix »                              | 592 (30,8 % ; 31,4 %)                                         | 1 233 (1 944)                        | 16ᵉ → 33ᵉ         |
| règle seule, j20, « dix »                              | 464 (25,5 % ; 28,3 %)                                         | 1 236 (1 738)                        | 16ᵉ → 31ᵉ         |
| règle seule, j13, récolt.                              | 335 (19,1 % ; 22,7 %)                                         | 1 346 (1 876)                        | 26ᵉ → 45ᵉ         |
| règle seule, j13, agressif                             | 430 sur les jours suivants (21,3 % ; 24,0 %)                  | 1 777 (2 126)                        | 5ᵉ → 18ᵉ          |
| règle + compensation A ou B, j13 ou j20, trois rythmes | **0**                                                         | de −8 % à +3 %                       | mieux qu'avant    |

**La règle seule, en pleine saison, ferait mourir de faim d'un coup un cinquième à un tiers de
l'armée.** Elle ne peut venir qu'entre deux saisons, ou avec la compensation (plus bas), qui ne
tue aucune cellule.

### Deux compensations (mesurées, non retenues)

Le seul chiffre qui n'est pas un choix du joueur est l'entretien de base,
`BALANCE.troopUpkeep.milliPerSecond` (15). Le Noyau ne peut pas servir : son pourcentage vaut
pour toutes les statistiques. La Dormance, Sobriété et l'alliance sont des choix : les grossir
rendrait ce choix obligatoire.

- **A** : la règle, et l'entretien de base de 15 à **10** (−33 %).
- **B** : la règle, l'entretien de base de 15 à **9** (−40 %), et Sobriété de −3 à **−2 %** par
  niveau.

Face à l'addition (aujourd'hui), même graine, médiane, en % :

| Monde, rythme   | A : puissance j9 / j13 / j17 / j21 / j27 | B : puissance j9 / j13 / j17 / j21 / j27 | Armée j1 / j9 / j13 / j27, A ; B            |
| --------------- | ---------------------------------------- | ---------------------------------------- | ------------------------------------------- |
| 27, « dix »     | +13,1 / −8,7 / −6,4 / +2,6 / +6,8        | +15,7 / −8,2 / −5,7 / −0,9 / +6,5        | +50 / +24 / 0 / +15 ; +67 / +30 / +3 / +16  |
| 27, agressif    | +23,0 / −9,3 / −5,8 / +6,5 / +11,5       | +25,8 / −7,6 / −4,9 / +3,8 / +12,5       | +50 / +38 / +3 / +21 ; +67 / +45 / +6 / +23 |
| 27, récolteur   | +15,3 / −9,1 / −5,8 / +3,7 / +3,5        | +19,7 / −9,4 / −4,9 / +1,6 / +2,6        | +50 / +28 / +1 / +13 ; +67 / +35 / +4 / +14 |
| audit, « dix »  | +13,1 / −10,5 / −5,6 / +5,9 / +6,5       | +15,7 / −10,6 / −5,0 / +2,2 / +5,3       | +50 / +25 / −2 / +15 ; +67 / +31 / 0 / +15  |
| audit, agressif | +13,4 / −9,3 / −4,9 / +4,6 / +15,8       | +16,1 / −10,6 / −3,4 / +2,4 / +12,4      | +50 / +24 / −4 / +20 ; +67 / +30 / −3 / +20 |
| audit, récolt.  | +15,2 / −9,8 / −5,8 / +3,3 / +6,8        | +19,6 / −10,2 / −4,9 / +0,6 / +4,0       | +50 / +28 / −1 / +12 ; +67 / +36 / +1 / +13 |

Rang de fermeture (aujourd'hui / règle seule / A / B) : 16ᵉ / 32ᵉ / 11ᵉ / 11ᵉ (27, « dix ») ;
5ᵉ / 21ᵉ / 4ᵉ / 4ᵉ (agressif) ; 26ᵉ / 45ᵉ / 22ᵉ / 24ᵉ (récolteur) ; 12ᵉ / 27ᵉ / 9ᵉ / 10ᵉ,
5ᵉ / 15ᵉ / 3ᵉ / 3ᵉ, 21ᵉ / 41ᵉ / 19ᵉ / 20ᵉ (audit). Les paliers s'ouvrent aux mêmes jours.

Poids de Sobriété ; d'Enzymes, jours 13 / 21 / 27 :

| Monde, rythme   | A                                             | B                                             |
| --------------- | --------------------------------------------- | --------------------------------------------- |
| 27, « dix »     | +27,1 / +34,9 / +31,4 ; +17,1 / +11,8 / +21,9 | +19,4 / +20,3 / +21,2 ; +17,9 / +13,8 / +23,7 |
| 27, agressif    | +26,7 / +32,9 / +31,6 ; +14,6 / +14,6 / +19,1 | +18,5 / +19,5 / +22,0 ; +14,7 / +14,6 / +29,8 |
| 27, récolteur   | +25,7 / +32,0 / +32,1 ; +17,4 / +16,6 / +21,9 | +14,8 / +19,7 / +20,1 ; +12,3 / +17,5 / +21,0 |
| audit, « dix »  | +26,5 / +35,3 / +39,2 ; +19,7 / +20,3 / +24,8 | +15,5 / +21,1 / +23,5 ; +18,5 / +18,2 / +25,0 |
| audit, agressif | +27,5 / +37,1 / +42,7 ; +14,1 / +15,2 / +14,5 | +15,8 / +21,9 / +25,6 ; +14,1 / +15,2 / +15,5 |
| audit, récolt.  | +25,2 / +31,7 / +37,1 ; +14,1 / +16,9 / +21,3 | +16,0 / +19,4 / +21,9 ; +14,1 / +16,5 / +21,3 |

Branches (monde 27), écart le plus grand entre branches sans risque (« dix » / agressif /
récolteur) : **A** perception 2,8 / 1,5 / 1,1 ; corps 3,3 / 2,5 / 4,7 (la Colonie mène du jour 17
à la fermeture) ; souffle 6,6 à 6,8 au jour 4, puis sous 6 sauf 8,9 et 11,3 (j24, j27, « dix ») et
16,4 (j21, récolteur). **B** perception 4,2 / 1,7 / 2,1 ; corps 1,1 / 2,1 / 3,9 (Coque et Colonie
se relaient) ; souffle 6,5 à 6,6 au jour 4, puis sous 6 sauf 8,3 et 8,8 (j24, j27, « dix »), 6,2
(j27, agressif) et 16,1 (j21, récolteur). Plus de falaise au rythme agressif.

**Lecture :**

- **A et B rendent la saison** : au jour 13, armée égale à aujourd'hui (−4 à +6 %), puissance
  −8 à −11 % ; au jour 21, puissance −1 à +7 % ; à la fermeture, un peu plus fortes
  qu'aujourd'hui (+3 à +16 % de puissance, +12 à +23 % d'armée). Aucune cellule morte de faim,
  même appliquées en pleine saison.
- **Mais elles grossissent le début** : l'entretien de base baisse dès le jour 1, quand rien
  d'autre ne le réduit. Armée +50 % (A) ou +67 % (B) aux jours 1 à 4, +24 à +45 % au jour 9 ;
  paliers aux mêmes jours. Le premier jour n'est plus celui d'aujourd'hui : des chasses plus
  faciles, plus de puissance à l'écran. Et le jour 4, celui du choix du souffle, passe de 5,1 à
  6,5–6,8 points d'écart (cible manquée de peu) : la Chimiosynthèse y profite d'une armée plus
  grande.
- **B tient la cible de Sobriété** : de +15 à +26 % aux jours 13 à 27, au niveau d'Enzymes (+12
  à +30 %). Avec A, Sobriété reste devant Enzymes de 9 à 28 points aux jours 21 à 27.
- **Aucune compensation par les seuls chiffres ne laisse le début intact** : il faudrait une
  réduction d'entretien qui grandit avec la saison sans être un choix du joueur. Ce serait une
  règle nouvelle (par exemple, un chiffre d'entretien propre au Noyau), à décrire à
  `backend-senior` si le propriétaire le veut.

### Le plancher, et les autres réductions qui s'additionnent

- **Le plancher de −75 % peut rester** : sous la règle, aucun robot ne l'atteint (au plus
  −67 %). Il ne retiendrait qu'un joueur qui cumulerait tout (Noyau au niveau 31 : −60 % ; avec
  la Dormance, Sobriété au niveau 10 et l'alliance, environ −80 %). C'est un filet, plus une
  limite de tous les jours.
- **Les durées s'additionnent de la même façon** (même fonction, non touchées) : temps de
  chantier (Noyau, Division rapide −20 %, Réparation rapide −5 % par niveau, Chantiers communs
  −3 % par niveau), temps de naissance (Noyau, Essaimage −25 %, Division de guerre −5 % par
  niveau, Hâte −4 % par niveau), temps de trajet (Noyau, Flagelle −20 %, Nage rapide −4 % par
  niveau, Courants rapides −3 % par niveau, Boussole −20 %, lignée de la mobilité −25 %, Cils
  −4 % par niveau). Chez les robots, sommes sans plancher (« dix », monde 27, médiane de neuf
  graines) : chantier −46 % au jour 5, −97 % au jour 13, −116 % au jour 27 ; naissance −56, −93,
  −109 % ; trajet **−105 % dès le jour 5**, −203 % au jour 27. Toutes passent le plancher entre
  les jours 5 et 13 : au-delà, un point de plus ne sert à rien (la Boussole, la Flagelle ou les
  Courants n'y raccourcissent plus rien ; Réparation rapide pèse +30 à +37 % au jour 13, puis +2 à
  +26 % une fois le plancher passé). Les coûts (−26 à −44 %) et les pertes (−16 à −34 %)
  restent loin du plancher. Signalé, rien changé.

**Choix : rien n'est adopté.** La décision revient au propriétaire (plan de la rejouabilité,
RJ-03 « Suites »). **Le jeu en ligne ne bouge pas** : aucun chiffre, aucun code changé.

## 2026-12-11 — L'entretien déjà réduit, livré : la version B (suite de RJ-03, ADR 0093)

**Ce que le propriétaire a choisi.** Après la mesure de la règle (entrée précédente), trois choix
lui ont été présentés : la règle seule, la version A, la version B. Sa réponse : « La B ».

**Ce qui change** (branche `regle-entretien`) :

| Chiffre ou règle                                  | Avant                            | Après                              |
| ------------------------------------------------- | -------------------------------- | ---------------------------------- |
| Réductions d'entretien entre elles                | s'additionnent                   | se multiplient (`compoundPercent`) |
| Plancher de −75 % (`modifierFloorPercent`)        | appliqué à la somme              | appliqué après, comme un filet     |
| Entretien de base (`troopUpkeep.milliPerSecond`)  | 15                               | **9**                              |
| Sobriété (`evolutions.frugal.percentPerLevel`)    | −3 % par niveau                  | **−2 %** par niveau                |
| Durées, coûts, pertes, production et autres stats | s'additionnent jusqu'au plancher | inchangé                           |

Chaque source compte pour une seule réduction : le Noyau, la Dormance, Sobriété (tous ses
niveaux en un bloc), l'alliance, la Colonie. Le pourcentage combiné est arrondi au point le plus
proche, calculé en entiers, facteurs rangés : l'ordre ne change rien, et une réduction seule donne
le même chiffre qu'avec l'addition.

**Vérification par les robots, dans le vrai moteur.** La mesure du 11/12 changeait le moteur le
temps de la mesure ; celle-ci joue le code livré. Même méthode : `simulateHuman`, 27 jours, monde
27 (place 4) et mondes de l'audit, rythmes « dix », agressif et récolteur, graines 0 à 8 (0 à 26
pour le corps). « Avant » : les saisons de l'addition d'aujourd'hui (entrée du 10/12, mêmes
graines). Programme de mesure hors du dépôt.

- **Les 54 saisons de base (deux séries de mondes, trois rythmes, neuf graines) sont exactement
  celles de la version B mesurée le 11/12**, jour après jour : le code livré fait ce qui a été
  mesuré.
- **Puissance face à aujourd'hui** (médiane, en %) :

  | Monde, rythme   | j1    | j4    | j9    | j13   | j17  | j21  | j27   | Rang de fermeture |
  | --------------- | ----- | ----- | ----- | ----- | ---- | ---- | ----- | ----------------- |
  | 27, « dix »     | +37,7 | +32,8 | +15,6 | −8,2  | −5,5 | −1,1 | +8,2  | 16ᵉ → 11ᵉ         |
  | 27, agressif    | +37,7 | +33,5 | +25,8 | −7,9  | −4,9 | +4,1 | +12,8 | 5ᵉ → 4ᵉ           |
  | 27, récolteur   | +37,7 | +31,8 | +19,8 | −8,8  | −5,0 | +1,7 | +1,1  | 26ᵉ → 24ᵉ         |
  | audit, « dix »  | +37,3 | +31,6 | +15,5 | −10,6 | −5,0 | +2,8 | +2,7  | 11ᵉ → 10ᵉ         |
  | audit, agressif | +37,3 | +32,3 | +16,0 | −10,6 | −3,8 | +2,5 | +11,7 | 4ᵉ → 3ᵉ           |
  | audit, récolt.  | +37,3 | +31,3 | +19,4 | −13,4 | −5,2 | +0,6 | +3,4  | 21ᵉ → 19ᵉ         |

  Armée : +67 % aux jours 1 à 4, +30 à +46 % au jour 9, −4 à +6 % au jour 13, +12 à +24 % à la
  fermeture. La puissance reste proche d'aujourd'hui à partir du jour 13 (−4 à −13 % aux jours 13
  à 17, −1 à +4 % au jour 21, +1 à +13 % à la fermeture) ; le début est plus fort, comme annoncé.

- **Ce que mange une cellule fille de rang 1**, chaque saison avec sa propre pile (millièmes de
  sucre par seconde, médiane, monde 27, « dix ») : 13,5 → 8,1 au jour 1, 9,5 → 6,2 au jour 5,
  6,3 → 5,1 au jour 9, **4,1 → 4,3 au jour 13**, **3,8 → 4,0 au jour 17**, 3,8 → 3,7 au jour 21,
  3,8 → 3,5 au jour 27 (les autres mondes et rythmes à 0,5 près ; jour 13 des mondes de l'audit :
  3,8 → 4,2). Une cellule mange donc moins jusqu'au jour 9, un peu plus (+3 à +13 %) aux jours 13
  à 17, autant ou un peu moins ensuite.
- **Le plancher n'est plus touché** : l'entretien le plus réduit d'un robot, toute la saison, est
  de −59 à −62 %.
- **Morts de faim** : aucune au monde 27. Dans les mondes de l'audit, les mêmes graines en
  perdaient déjà avec l'addition (au pire 280 et 292 cellules sur la saison, au lieu de 370 et
  293).
- **Appliquée en pleine saison** (saison jouée avec l'addition, 15 et −3, puis la version B à la
  fin du jour 13 ou du jour 20 ; monde 27, trois rythmes) : **aucune cellule morte de faim**, ni le
  lendemain ni ensuite, sur les 54 saisons. Armée du lendemain : −8,5 à +2,5 % face à la saison
  sans changement ; puissance au jour 27 : +6 à +15 %.
- **Poids de Sobriété ; d'Enzymes** (puissance avec, divisée par puissance sans son effet, moins
  1 ; médiane ; jours 13 / 17 / 21 / 27, en %) :

  | Monde, rythme   | Sobriété                      | Enzymes                       | Écart au jour 21 |
  | --------------- | ----------------------------- | ----------------------------- | ---------------- |
  | 27, « dix »     | +19,9 / +19,6 / +20,6 / +23,0 | +18,0 / +20,5 / +13,4 / +24,4 | +7,2             |
  | 27, agressif    | +18,5 / +20,2 / +19,3 / +22,2 | +14,7 / +13,8 / +14,3 / +32,6 | +5,0             |
  | 27, récolteur   | +15,7 / +18,5 / +18,7 / +20,2 | +12,9 / +38,4 / +17,6 / +21,0 | +1,2             |
  | audit, « dix »  | +16,0 / +19,7 / +20,3 / +23,5 | +22,5 / +17,8 / +23,7 / +21,7 | −3,4             |
  | audit, agressif | +15,6 / +19,5 / +21,3 / +25,8 | +14,1 / +14,4 / +15,2 / +14,6 | +6,0             |
  | audit, récolt.  | +16,1 / +19,1 / +20,8 / +21,9 | +14,1 / +38,7 / +16,6 / +21,3 | +4,2             |

  Sobriété pèse de +16 à +26 % toute la saison, au lieu de +60 à +74 % aux jours 13 à 17 avec
  l'addition. Au jour 21, elle est au niveau d'Enzymes : de −3 à +7 points selon le monde et le
  rythme. La cible 1 tient.

- **Les branches** (monde 27, graines 0 à 26, gain de chaque branche face à la même saison sans
  la fourche ; écart le plus grand entre branches sans risque, « dix » / agressif / récolteur ; les
  162 saisons du souffle et de la perception sont exactement celles de la mesure du 11/12).
  **La cible 2 tient pour le corps et la perception** :
  - corps : écart Coque–Colonie au plus 1,1 / 2,1 / 3,9 points (récolteur, jour 24 ; 1,7 / 3,0 /
    2,3 le 10/12). La Coque et la Colonie se relaient en tête ; le Grand prédateur gagne de +1 à
    +8 % ;
  - perception : 4,2 / 1,7 / 2,1 points au plus (4,7 / 1,1 / 1,9 le 10/12).

  **Pas pour le souffle**, comme déjà avec l'addition, et un peu plus souvent :

  | Souffle, écart en points  | Addition (10/12) | Version B |
  | ------------------------- | ---------------- | --------- |
  | jour 4 (le jour du choix) | 5,1              | 6,5 à 6,6 |
  | jour 24, « dix »          | sous 6           | 8,3       |
  | jour 27, « dix »          | 14,5             | 8,8       |
  | jour 27, agressif         | 5,9              | 6,2       |
  | jour 21, récolteur        | 10,4             | 16,1      |
  | jour 27, récolteur        | 6,0              | 4,6       |
  | les autres jours          | sous 6           | sous 6    |

  Au jour 4, la Chimiosynthèse profite des armées plus grandes du début (+7,7 à +7,8 %, contre
  +1,2 % pour la Photosynthèse). Aux jours 24 et 27 du « dix », la Photosynthèse puis la
  Fermentation mènent (+7,5 et +8,1 %) devant la Chimiosynthèse (−0,9 et −0,8 %) ; au jour 27 de
  l'agressif, la Fermentation (+4,0 %) devant la Chimiosynthèse (−2,2 %). Au jour 27, une zone
  anoxique couvre la cellule (entrée du 10/12). Au jour 21 du récolteur, la Fermentation seule (+14,6 %) : le pic du 10/12 (10,4) est
  plus haut, et **toujours pas expliqué** ; c'est une suite à comprendre (plan, RJ-09).

**Ce qu'un joueur en ligne verra.** À sa prochaine visite, l'entretien affiché change, sans qu'il
perde rien : nettement plus bas en début de saison, un peu plus haut (+3 à +13 %) pour un joueur
déjà très réduit au milieu, à peu près le même ensuite. Même là, aucune cellule ne meurt de faim
(plus haut). La fiche de Sobriété montre −2 % par niveau au lieu de −3 %. Chaque réduction
d'entretien fait ce que dit son chiffre. Aucune saison réelle n'est ouverte aujourd'hui.

**Reste signalé, rien changé** : les durées de chantier, de naissance et de trajet passent toujours
le plancher chez les robots (entrée précédente) ; c'est un autre sujet.

## 2026-12-13 — La file des naissances : cinq lots en attente (ADR 0096)

**Intention :** le propriétaire veut remplir le Centrosome par des « +1 » successifs, même quand
une cellule fille naît déjà. Il faut une borne à la file, pour que la sauvegarde et le rattrapage
d'une absence restent bornés (règle B-22).

**Changement :** un chiffre nouveau, `BALANCE.training.queueSize` = 5 : derrière le lot qui naît,
au plus cinq lots attendent. Un ordre pour la même cellule fille que le dernier lot grossit ce
lot sans prendre de place. Aucun autre chiffre ne change : les prix, les durées de naissance et
l'entretien restent les mêmes.

**Mesure avant :** une seule naissance à la fois ; les robots n'en lancent jamais deux.

**Mesure après :** les robots ne se servent pas de la file (ils attendent toujours la fin d'un
lot) : leurs mesures ne bougent pas. Le budget de B-22 tient avec la file pleine
(`packages/core/src/budget.test.ts`). Ce que la file change pour un vrai joueur : il paie plus tôt
ce qu'il aurait payé plus tard ; il n'a ni cellule de plus, ni naissance plus rapide.

## 2026-12-14 — Quatorze bâtiments : le Plasmide, le Réticulum, le Symbiosome, les Jonctions (ADR 0104, lot 2)

**Intention :** décision du propriétaire du 14/12/2026 (ADR 0104, 3A et 5A). Quatre bâtiments
accueillent ce qui n'avait pas de maison ; chacun est nécessaire, au niveau 1, à la mécanique
qu'il abrite, en plus du palier. Le Noyau commande les autres et n'exprime plus les évolutions.

**Chiffres nouveaux** (`packages/data/src/organelles.ts`), dans la lignée des Récepteurs et de
l'Estomac : niveau d'origine 5, puis les rangs supérieurs comme les autres (jusqu'au rang 20,
plafonnés par le Noyau).

| Bâtiment   | Palier | Coût (sucre, briques) | Durée | Briques du niveau 2 | Effet par niveau au-delà du premier   |
| ---------- | ------ | --------------------- | ----- | ------------------- | ------------------------------------- |
| Plasmide   | 4      | 40, 20                | 90 s  | 240                 | mutation −3 % (plancher commun −75 %) |
| Réticulum  | 8      | 180, 480              | 150 s | 480                 | recherches +20 % plus vite            |
| Symbiosome | 8      | 160, 480              | 150 s | 480                 | attaque +2 %, avec un compagnon       |
| Jonctions  | 9      | 200, 480              | 180 s | 480                 | +1 don par jour, aide +1 point        |

- Le **+20 % du Réticulum** est le chiffre qu'avait le Noyau (`effect: research`), déplacé, pas
  changé. Il accélère la seule recherche qui dure aujourd'hui : les évolutions. La recherche
  militaire (`drill`) se paie et vaut tout de suite : elle n'a pas de durée à raccourcir.
- L'aide des Jonctions part des 20 % de l'alliance : 39 % au rang 20. Le schéma refuse une aide
  qui atteindrait le chantier entier au rang le plus haut.
- Les dons partent des 20 par jour de l'alliance : 39 par jour au rang 20.

**Mesure avant / après (robots, `packages/bots`, profil « appliqué », graines 1 à 8) :** délai
entre l'ouverture du palier 4 et la première chasse, en secondes. Le Plasmide est le seul des
quatre à s'ouvrir tôt ; les robots le bâtissent dès qu'il s'ouvre.

| Graine                       | 1   | 2   | 3   | 4   | 5   | 6   | 7   | 8   |
| ---------------------------- | --- | --- | --- | --- | --- | --- | --- | --- |
| sans Plasmide                | 150 | 132 | 132 | 150 | 132 | 218 | 218 | 150 |
| Plasmide à 120 et 80         | —   | —   | —   | —   | —   | 368 | —   | —   |
| Plasmide à 60 et 40          | 150 | 132 | 132 | 150 | 132 | 293 | 293 | 150 |
| Plasmide à 40 et 20 (retenu) | 150 | 148 | 132 | 150 | 132 | 268 | 268 | 150 |

À 120 sucre et 80 briques, la cible du palier 4 (première chasse moins de 5 minutes après
l'ouverture, `cibles.test.ts`) tombait. À 40 et 20, elle tient (268 s au plus) ; la deuxième
mutation arrive entre 828 et 1 686 s (cible : 2 heures).

**Ce qu'un joueur en ligne verra.** À sa prochaine visite, sa partie passe en version 24 : il
reçoit chaque bâtiment nouveau au niveau 1 si son palier est déjà atteint, au niveau 0 sinon. Il
garde son compagnon, sa bannière et son évolution en cours. Ses évolutions vont moins vite tant
qu'il n'a pas monté le Réticulum (l'accélération du Noyau est partie), et ne vont pas plus haut
que son Plasmide.

## 2026-12-14 — Quatorze bâtiments : la saison mesurée, chiffre par chiffre (ADR 0104, lot 2)

**Intention :** chaque chiffre du lot 2 a sa mesure avant / après, sur des saisons entières :
le prix du Plasmide, le Réticulum (et le retrait des +20 % de vitesse des recherches du Noyau),
le Symbiosome, les Jonctions. Aucun chiffre n'est « à valider » : ceux qui sont gardés le sont
après la mesure ci-dessous ; un seul changement est proposé (le palier du Réticulum, plus bas).

**Méthode.** `simulateHuman`, 27 jours, graines 1 à 10, avec les dates des paliers et des zones
(le jeu en ligne). Profils : **pilleur** (10 connexions de 5 min par jour, 6 pillages), **présent**
(10/j, 2 pillages), **de passage** (3/j, 1 pillage), **paisible** (2 de 10 min/j, aucun pillage),
**arrivé au jour 18** (comme le présent). « Avant » : `main` (da85fa5b, dix organites).
« Après » : le lot 2 (4d3fd498). Pour isoler un chiffre, une variante change une seule chose en
mémoire, le temps de la mesure : la vitesse des recherches tirée du Noyau comme avant ; un
bâtiment laissé au niveau 1 (ni le prix de ses niveaux, ni leur effet) ; un bâtiment monté mais
sans effet (son prix seul). Médianes (min–max) ; rien n'est écrit dans le dépôt.

### Le Plasmide : 40 sucre, 20 briques, 90 s (gardé)

Robots de la première session (`cibles.test.ts`), graines 1 à 8 ; le palier 4 s'ouvre à 417 s
pour toutes.

| Graine                                       | 1    | 2    | 3   | 4    | 5    | 6   | 7    | 8   |
| -------------------------------------------- | ---- | ---- | --- | ---- | ---- | --- | ---- | --- |
| 1re chasse − ouverture, main (sans Plasmide) | 150  | 132  | 132 | 150  | 132  | 218 | 218  | 150 |
| 1re chasse − ouverture, Plasmide 40/20       | 150  | 148  | 132 | 150  | 132  | 268 | 268  | 150 |
| 2e mutation (appliqué), main                 | 1072 | 1114 | 828 | 1132 | 1054 | 914 | 1686 | 846 |
| 2e mutation (appliqué), Plasmide 40/20       | 1072 | 1130 | 828 | 1132 | 1097 | 964 | 1686 | 846 |

- Cibles : première chasse moins de 300 s après l'ouverture (pire graine 218 → 268 s) ; première
  chasse gagnée moins de 480 s (286 → 336 s) ; deuxième mutation de l'appliqué moins de 2 h
  (1 686 → 1 686 s) ; du débutant moins de 4 h (4 152 → 4 152 s, identique graine par graine).
- Les autres prix, même mesure (pire graine, première chasse) : 30/10 → 255 s ; **40/20 → 268 s** ;
  60/40 → 293 s (7 s de marge) ; 80/40 → 318 s et 120/80 → 368 s (cible manquée). La durée (90 ou
  45 s) ne change rien : le chantier part en file.
- Ce qui coûte 50 s aux graines 6 et 7 : le robot bâtit le Plasmide avant la Pouponnière, et la
  chasse attend la Pouponnière. Sur la saison, le Plasmide est bâti le jour 1 par tous les profils.

### Les évolutions et le retrait des +20 % du Noyau

Niveaux d'évolution exprimés (12 évolutions × 10 niveaux = 120). La première s'exprime le jour 4
(palier 7) dans toutes les règles. « Noyau » : le lot 2, mais la vitesse tirée du Noyau comme sur
`main` (le seul retrait, isolé). « Réticulum au palier 7 » : la proposition plus bas.

| Profil     | Règle                   | J9   | J13  | J20          | J27            | les 120 (jour) | vitesse J4 / J9 / J13 |
| ---------- | ----------------------- | ---- | ---- | ------------ | -------------- | -------------- | --------------------- |
| pilleur    | main                    | 70,5 | 96   | 118          | 120            | 21 (21–22)     | +160 / +220 / +280 %  |
|            | lot 2                   | 63,5 | 90   | 114          | 120            | 23 (22–24)     | 0 / +180 / +240 %     |
|            | lot 2, vitesse du Noyau | 72   | 95   | 117          | 120            | 22 (21–22)     | +140 / +200 / +280 %  |
|            | Réticulum au palier 7   | 70   | 94   | 115          | 120            | 23 (22–23)     | +120 / +180 / +240 %  |
| présent    | main                    | 68,5 | 95   | 116          | 120            | 22 (21–22)     | +160 / +220 / +280 %  |
|            | lot 2                   | 62   | 88   | 112          | 120            | 24 (23–24)     | 0 / +180 / +240 %     |
|            | lot 2, vitesse du Noyau | 69   | 93   | 114,5        | 120            | 23 (22–24)     | +140 / +200 / +260 %  |
|            | Réticulum au palier 7   | 67,5 | 91   | 113          | 120            | 23             | +120 / +180 / +240 %  |
| de passage | main                    | 21   | 33   | 55           | 91             | jamais         | +100 / +180 / +260 %  |
|            | lot 2                   | 19   | 31   | 52           | 89,5           | jamais         | 0 / +140 / +180 %     |
|            | lot 2, vitesse du Noyau | 20   | 32   | 52,5         | 90             | jamais         | +100 / +160 / +220 %  |
|            | Réticulum au palier 7   | 19   | 31   | 52           | 86,5           | jamais         | +80 / +140 / +180 %   |
| paisible   | main                    | 20   | 30   | 46           | 66             | jamais         | +60 / +140 / +220 %   |
|            | lot 2                   | 17   | 27   | 41           | 55             | jamais         | 0 / +100 / +140 %     |
|            | lot 2, vitesse du Noyau | 17,5 | 27,5 | 44           | 58             | jamais         | +70 / +120 / +180 %   |
|            | Réticulum au palier 7   | 16   | 27   | 41           | 55             | jamais         | +40 / +100 / +140 %   |
| arrivé J18 | main / lot 2 / Noyau    | 0    | 0    | 27 / 24 / 24 | 85,5 / 75 / 81 | jamais         | —                     |

**De combien le retrait ralentit un joueur au palier 7 et plus** (lot 2 contre « vitesse du
Noyau ») : tout se joue le jour 4. Les évolutions s'ouvrent au palier 7 (jour 4), le Réticulum
au palier 8 (jour 5) : ce jour-là, une évolution dure 2,4 à 2,6 fois plus longtemps qu'avec le
Noyau (+0 % au lieu de +140 à +160 %). Dès le jour 5, les robots montent le Réticulum au niveau du
Noyau (8 le jour même) : il reste un niveau derrière le Noyau, soit des évolutions 7 à 8 % plus
longues. Niveaux perdus : pilleur −8,5 (J9), −5 (J13), −3 (J20) ; présent −7, −5, −2,5 ; les
120 un jour plus tard (J22 → J23, J23 → J24). De passage : −1, −1, −0,5 ; paisible −0,5, −0,5,
−3, et −3 au J27 ; arrivé au jour 18 : −6 au J27. Le reste de l'écart avec `main` (présent : −7
au J9, les 120 deux jours plus tard) vient des quatre bâtiments à payer, pas de la vitesse.

**Une partie en cours, migrée** (jouée sous `main` jusqu'au soir du jour N, puis relue par le
lot 2 : Plasmide et Réticulum au niveau 1 si le palier est atteint) ; niveaux d'évolution,
`main` → migrée :

| Profil     | Migrée le soir du | Niveaux à la migration (Noyau) | J+1      | J+3           | J20       | J27       | vitesse J+1   | les 120 (jour) |
| ---------- | ----------------- | ------------------------------ | -------- | ------------- | --------- | --------- | ------------- | -------------- |
| pilleur    | J4                | 16 (Noyau 9)                   | 26 → 24  | 47 → 44       | 118 → 115 | 120 → 120 | +160 → +120 % | 21 → 23        |
|            | J9                | 70,5 (12)                      | 79 → 75  | 92 → 87       | 118 → 115 | 120 → 120 | +240 → +180 % | 21 → 23        |
|            | J13               | 96 (15)                        | 100 → 97 | 108,5 → 102   | 118 → 114 | 120 → 120 | +280 → +100 % | 21 → 23        |
| présent    | J4                | 16 (9)                         | 26 → 23  | 47 → 43       | 116 → 113 | 120 → 120 | +160 → +120 % | 22 → 23        |
|            | J9                | 68,5 (12)                      | 77 → 74  | 90 → 85       | 116 → 113 | 120 → 120 | +240 → +160 % | 22 → 23        |
|            | J13               | 95 (15)                        | 99 → 96  | 106,5 → 102,5 | 116 → 113 | 120 → 120 | +280 → +160 % | 22 → 23        |
| de passage | J9                | 21 (10)                        | 24 → 24  | 30 → 30       | 55 → 56   | 91 → 91   | +200 → +100 % | jamais         |
|            | J13               | 33 (14)                        | 36 → 33  | 42 → 41       | 55 → 53   | 91 → 90   | +280 → +20 %  | jamais         |
| paisible   | J9                | 20 (8)                         | 24 → 22  | 28 → 27       | 46 → 41,5 | 66 → 56   | +160 → +80 %  | jamais         |
|            | J13               | 30 (12)                        | 32 → 30  | 38 → 32       | 46 → 40   | 66 → 54   | +260 → 0 %    | jamais         |

Le robot remonte Plasmide et Réticulum en un à trois jours (au soir du jour 13 : Plasmide 1, puis
14 trois jours plus tard chez le présent). Rien n'est perdu de ce qui est exprimé ; le joueur actif
a ses 120 niveaux un à deux jours plus tard. Le paisible perd 10 à 12 niveaux au J27, autant qu'une
saison entière jouée au lot 2 (55) : c'est le prix des quatre bâtiments, pas la migration.

### Le Réticulum (180 sucre, 480 briques, palier 8, +20 % de vitesse par niveau au-delà du premier)

Bâti le jour 5 (ouverture du palier 8) par les quatre profils, le jour 18 par l'arrivé tardif.

| Profil     | Évolutions J27 : sans effet → lot 2 | Puissance J27 : sans effet → lot 2 | 10 anciens organites, somme J13 / J27 : laissé au niveau 1 → lot 2 | Puissance J27 : niveau 1 → lot 2 |
| ---------- | ----------------------------------- | ---------------------------------- | ------------------------------------------------------------------ | -------------------------------- |
| pilleur    | 102 → 120                           | 95 500 → 101 200 (+6 %)            | 137 / 170 → 133 / 169,5                                            | 96 500 → 101 200                 |
| présent    | 101 → 120                           | 70 500 → 79 500 (+13 %)            | 134 / 170 → 133 / 169                                              | 73 700 → 79 500                  |
| de passage | 76 → 89,5                           | 43 300 → 42 000 (−3 %)             | 109,5 / 161 → 105 / 161                                            | 49 200 → 42 000                  |
| paisible   | 56 → 55                             | 37 200 → 41 300 (+11 %)            | 93 / 151 → 85 / 146                                                | 41 500 → 41 300                  |

Le Réticulum rapporte 13 à 19 niveaux d'évolution au joueur actif, pour 1 à 8 niveaux
d'organites de moins au J13 (rattrapés au J27, sauf le paisible : −5). Le joueur de passage y perd
en puissance (−15 % au J27 contre un Réticulum laissé au niveau 1) : ses ressources partent dans
les niveaux du Réticulum plutôt que dans l'armée. **Gardé : 180/480 et +20 %.**

**Proposé : le Réticulum s'ouvre au palier 7 (au lieu de 8), avec les évolutions.** Mesure (même
tableau des évolutions, ligne « Réticulum au palier 7 ») : le pilleur retrouve 6,5 niveaux au J9
(63,5 → 70) et 4 au J13 (90 → 94) ; le présent 5,5 et 3, ses 120 niveaux au jour 23 au lieu de
24 ; bâti le jour 4 ; aucun coût visible ailleurs (10 anciens organites : 135 / 170 au lieu de
133 / 169,5 chez le pilleur, identique chez les autres ; Noyau 15 au même jour ; puissance J27
102 800, 77 000, 45 300, 41 200). Le joueur de passage et le paisible ne bougent pas (−3 niveaux
au J27 chez le premier, dans le bruit des graines). Les robots de la première session ne sont pas
touchés (le palier 7 tombe le jour 4). Donnée seule (`organelles.reticulum.tier`) ; une partie
migrée au palier 7 recevrait alors le Réticulum au niveau 1. À trancher avec le propriétaire :
palier 7 ouvre déjà les évolutions, le Réticulum en est l'accélérateur, pas une mécanique de plus.

### Le Symbiosome (160 sucre, 480 briques, palier 8, +2 % d'attaque par niveau au-delà du premier, avec un compagnon)

Bâti le jour 5 par les quatre profils ; le compagnon est apprivoisé le même jour (le Symbiosome
le demande).

| Profil     | Attaque J27 : sans effet → lot 2 | Chasses gagnées / pillages gagnés | Puissance J27 : sans effet → lot 2 | 10 anciens, somme J13 / J27 : niveau 1 → lot 2 | Puissance J20 : niveau 1 → lot 2 |
| ---------- | -------------------------------- | --------------------------------- | ---------------------------------- | ---------------------------------------------- | -------------------------------- |
| pilleur    | +97 → +127 %                     | 340 / 156 → 340,5 / 156           | 101 400 → 101 200                  | 138 / 170 → 133 / 169,5                        | 63 600 → 62 400                  |
| présent    | +94 → +124 %                     | 434 / 52 → 434 / 52               | 79 600 → 79 500                    | 137 / 171 → 133 / 169                          | 51 600 → 51 200                  |
| de passage | +83,5 → +112 %                   | 172 / 26 → 172 / 26               | 40 300 → 42 000                    | 110 / 161 → 105 / 161                          | 35 000 → 33 700                  |
| paisible   | +70 → +97 %                      | 185,5 / 0 → 185,5 / 0             | 41 300 → 41 300                    | 93 / 155 → 85 / 146                            | 25 700 → 22 900                  |

L'armée frappe 15 % plus fort au J27 ((100 + 127) / (100 + 97)) ; les robots n'en tirent aucune
victoire de plus, parce qu'ils n'attaquent que ce qu'ils sont sûrs de battre. Le prix : 4 à 8
niveaux d'organites au J13, 0 à 2 au J27 chez les actifs, 9 chez le paisible. **Gardé :
160/480 et +2 %** ; un joueur qui vient peu peut le laisser au niveau 1 (puissance J20 : +4 % de
passage, +12 % paisible), rien ne l'y oblige.

### Les Jonctions (200 sucre, 480 briques, palier 9, +1 don par jour et +1 point d'aide par niveau au-delà du premier)

Bâties le jour 9 (ouverture du palier 9) par les quatre profils ; l'alliance vient avec le palier,
pas avec les Jonctions.

| Profil     | Aide reçue J27 | 10 anciens J27 : sans effet → lot 2 | Les 10 au rang 15 (jour) : sans effet → lot 2 | 10 anciens J13 / J27 : niveau 1 → lot 2 | Dons faits sur la saison : lot 2 → robot qui use des dons en plus |
| ---------- | -------------- | ----------------------------------- | --------------------------------------------- | --------------------------------------- | ----------------------------------------------------------------- |
| pilleur    | 20 → 35 %      | 164 → 169,5                         | 18 → 17                                       | 134 / 166 → 133 / 169,5                 | 240 → 373 (puissance J27 +3,5 %)                                  |
| présent    | 20 → 35 %      | 164 → 169                           | 18 → 17                                       | 133,5 / 166 → 133 / 169                 | 59 → 72                                                           |
| de passage | 20 → 34 %      | 156,5 → 161                         | 23,5 → 23                                     | 108 / 160 → 105 / 161                   | 54,5 → 68,5                                                       |
| paisible   | 20 → 33 %      | 145,5 → 146                         | jamais → 27 (3/10)                            | 90 / 151 → 85 / 146                     | 109,5 → 151                                                       |

L'aide plus forte rapporte 4,5 à 5,5 niveaux d'organites au J27 aux joueurs actifs et avance d'un
jour « tous au rang 15 » ; elle rembourse ce que coûtent les niveaux des Jonctions dès le jour 20
chez le pilleur et le présent (+3,5 niveaux au J27), à peine chez le joueur de passage (+1), pas
chez le paisible (−5). Les dons en plus ne servent pas aux robots tels qu'ils sont : ils s'arrêtent
à 20 dons par jour, le chiffre de l'alliance. Un robot qui fait aussi ceux des Jonctions (à
apprendre, `packages/bots`, `human.ts` : `donationsPerDay(state)` au lieu de
`BALANCE.alliance.donation.perDay`) en fait 13 à 133 de plus sur la saison. **Gardé : 200/480,
+1 don et +1 point.**

### La saison entière : `main` → lot 2

| Profil     | Puissance J13 / J20 / J27                                    | Troupes J20   | Sucre/s J20 | Noyau 15 (jour) | APEX (jour)            | Chasses / pillages gagnés / attaques subies | Plus bas des 10 au J27 | Les 10 au rang 15 (jour) | Rang à la fermeture |
| ---------- | ------------------------------------------------------------ | ------------- | ----------- | --------------- | ---------------------- | ------------------------------------------- | ---------------------- | ------------------------ | ------------------- |
| pilleur    | 33,3 k / 68,8 k / 111,8 k → 29,2 k / 62,4 k / 101,2 k (−9 %) | 2 170 → 1 981 | 21,5 → 19,7 | 12,5 → 13       | 22 → 22                | 339,5 / 156 / 1 → 340,5 / 156 / 1           | 17 → 16,5              | 14 → 17                  | 3 → 4               |
| présent    | 29,7 k / 53,9 k / 82,3 k → 24,8 k / 51,2 k / 79,5 k (−3 %)   | 1 920 → 1 748 | 21,1 → 19,7 | 13 → 13         | 22 → 22                | 433 / 52 / 1 → 434 / 52 / 1                 | 17 → 16                | 15 → 17                  | 10,5 → 12,5         |
| de passage | 16,8 k / 38,9 k / 59,4 k → 14,8 k / 33,7 k / 42,0 k (−29 %)  | 1 146 → 969   | 17,7 → 15,3 | 14 → 15         | 22 → 22                | 172,5 / 26 / 0,5 → 172 / 26 / 1             | 16 → 16                | 19 → 23                  | 29 → 57             |
| paisible   | 12,8 k / 30,9 k / 47,0 k → 10,3 k / 22,9 k / 41,3 k (−12 %)  | 861 → 615     | 16,4 → 11,8 | 15 → 17         | 22 → 22                | 185 / 0 / 0 → 185,5 / 0 / 3,5               | 16 → 14                | 22 → 27 (3/10)           | 46 → 58             |
| arrivé J18 | — / 2,3 k / 22,3 k → — / 2,5 k / 20,9 k (−6 %)               | 3 → 3,5       | 6,3 → 5,1   | 24 → 25         | 26 (9/10) → 26 (10/10) | 177,5 / 10 / 14,5 → 171,5 / 9 / 15          | 12 → 10                | jamais                   | 161,5 → 173         |

L'APEX d'aujourd'hui (Noyau 15, date du jour 22) ne bouge pas : la date décide. **Cible manquée,
signalée :** le joueur de passage finit 29 % moins puissant (21 % au J24 : 58 800 → 46 600 ; la
fin de saison creuse l'écart : ses troupes passent de 969 au J20 à 779 au J27, contre 1 146 et
1 054 sur `main`, sans mort de faim ni attaque de plus ; la cause n'est pas isolée) et passe du 29ᵉ au
57ᵉ rang face aux organismes simulés, qui n'ont pas changé ; le paisible perd 12 % et deux rangs
sur son plus bas organite. Les robots montent les quatorze bâtiments de façon égale : quatre
bâtiments de plus diluent ce qui va à la production (sucre −14 % et −28 % au J20) et à l'armée.
Aucun des quatre prix ne suffit à l'expliquer seul (chaque bâtiment laissé au niveau 1 rend 1 à 9
niveaux d'organites, tableaux ci-dessus). C'est la courbe des rangs supérieurs et la garde des
organismes du lot 3 qui doivent le corriger, à remesurer avec ces mêmes profils.

**Ce qu'un joueur en ligne verra.** Au palier 7 ou plus, à sa prochaine visite : ses évolutions
déjà exprimées restent ; les suivantes demandent son Plasmide au niveau voulu et vont moins vite
tant que son Réticulum n'est pas monté (au soir du jour 9 : +160 à +180 % au lieu de +240 % ; au
soir du jour 13 : +100 à +160 % au lieu de +280 %). Un joueur actif rattrape en un à trois jours
et a ses 120 niveaux un à deux jours plus tard. Aucune saison réelle n'est ouverte aujourd'hui.

## 2026-12-14 — Le lot 3, sans l'APEX : courbe en deux temps, file de cinq, rotation, rangs par la recherche (ADR 0104, 0106 ; 1A, 2A, 6B)

**Intention :** les meilleurs joueurs ont leurs quatorze organites au rang 20 vers le jour 21-23 ;
le Noyau monte par une rotation d'organites au bon niveau ; les cellules filles de rang 2 à 5
s'ouvrent par les organites et une recherche au Réticulum, plus par le calendrier ; les
organismes simulés suivent. Les chiffres viennent de la mesure de l'agent equilibrage (lot 3,
essai L6, dix graines, cinq profils), faite en mémoire avant d'être codée.

**Changements** (plan BP-03) :

- rangs supérieurs : plancher 90 → 70 min par rang ; dès le rang 13, prix et réserve +14 % par
  rang (au lieu de +65 %), durées +15 % (au lieu de +70 %), plancher +20 min par rang ;
- file des chantiers 3 → 5 ;
- rotation : 3 à 7 organites au rang r − 1 pour monter le Noyau au rang r (table du lot 3, puis
  deux lignes qui tournent dès le rang 14) ;
- cellules filles : rangs 2 à 5 aux niveaux 4, 8, 12, 16 (Centrosome, Réticulum et deux organites
  qui changent), puis une recherche au Réticulum (1 h, 24 h, 36 h, 48 h de base ; 200/200/50,
  2 000/2 000/500, 20 000/20 000/2 000, 100 000/100 000/4 000 sucre/briques/protéines) ;
- organismes simulés : garde 126, 400, 830, 850, 1 100, 1 250, 1 350 → 162, 560, 1 204, 1 207,
  1 375, 1 500, 1 620 (jours 7 à 27) ; attaque 50, 100, 140, 340, 800, 1 150, 1 650, 2 000 →
  55, 113, 161, 391, 920, 1 265, 1 815, 2 200 (jours 5 à 27).

**Pas dans ce lot :** l'APEX « tout au rang 20 » et le palier 12 sans date (lot BP-04) ;
`apex.nucleusLevel` (15) et `UNLOCKS[12].minDay` (21) sont inchangés ; la sortie des eaux reste
de 24 h.

**Mesure avant (367f9bcd) / après**, le joueur présent du dépôt (`HUMAN_TEN_A_DAY`, graine 7,
monde 27) :

| Mesure                                         | Avant                           | Après                          |
| ---------------------------------------------- | ------------------------------- | ------------------------------ |
| Rangs de cellules filles 2 / 3 / 4 / 5 (jour)  | 5 / 13 / 17 / 21 (dates)        | 5 / 6 / 11 / 15                |
| Niveaux d'organites au soir du jour 20 (somme) | 219                             | 274 (8 organites au plus haut) |
| Connexions sans rien à bâtir (saison)          | 0                               | 57, toutes à partir du jour 22 |
| Connexions trop pauvre pour rien lancer        | 2                               | 0                              |
| Réserve pleine à l'ouverture, dès le jour 10   | 6 / 180                         | 78 / 180                       |
| Puissance au jour 27 (rang)                    | 61 157 (30ᵉ)                    | 88 440 (5ᵉ)                    |
| Pilleur (6 pillages/jour) contre récolteur     | 95 882 (5ᵉ) contre 60 870 (30ᵉ) | 99 825 (4ᵉ) contre 93 187 (5ᵉ) |

Les 40 cibles des robots de la première session (`cibles.test.ts`) passent.

**Cibles manquées, signalées (à trancher, pas assouplies) :**

- `human.test.ts` « presque jamais sans rien à bâtir » (au plus 25 : 57) et « réserve presque
  jamais pleine dès le jour 10 » (ADR 0080, au plus 10 % : 43 %) : tout est au rang 20 vers le
  jour 22 ; il ne reste rien à bâtir et la réserve se remplit. La mesure du lot 3 l'annonçait
  (« rien à faire » 59 chez le pilleur et le présent, après le jour 21-22) : c'est la fin de
  saison qui doit les occuper.
- `human.test.ts` « six pillages par jour finissent devant aucun » (ADR 0080, +25 % de puissance
  demandés : +7 %) : au-delà du rang 13, c'est le temps des chantiers qui freine, pas les
  ressources ; piller plus n'avance plus (lot 3, § 9).
- `deplacements.test.ts` « traverser sa zone coûte environ six heures de production » : dans la
  zone 3, 2,8 h de sucre au lieu de 4 à 8 h ; la production monte plus vite que le prix des
  déplacements.

**Ce qu'un joueur en ligne verra.** Les rangs au-delà du 12 coûtent beaucoup moins et durent
beaucoup moins qu'annoncé ; ce qu'il a bâti reste. Pour monter son Noyau, il doit mettre au
niveau les organites que le Noyau nomme. Ses cellules filles de rang 2 à 5 ne dépendent plus du
calendrier mais d'une recherche au Réticulum : celles que son palier lui avait déjà ouvertes
restent à lui. Aucune saison réelle n'est ouverte aujourd'hui.

## 2026-12-14 — Le lot 3, suite : les ressources redeviennent le frein (ADR 0080 ; 1A, 7A)

**Intention :** tenir les quatre cibles manquées par le lot 3 sans toucher à leurs seuils. Le
joueur présent (dix connexions, deux pillages par jour) n'a presque jamais sa réserve pleine
dès le jour 10 (ADR 0080, décision 3) ; six pillages par jour finissent au moins 25 % devant
aucun ; il n'est presque jamais à court ni sans rien à bâtir ; traverser sa zone coûte environ
six heures de production (R-141). Le pilleur garde tout au rang 20 vers le jour 22-24 (1A).

**Diagnostic :** avec le lot 3, au-delà du rang 13 c'est le temps des chantiers qui freinait, pas
les ressources : la réserve du présent se remplissait dès le jour 19, et le récolteur suivait le
pilleur à trois jours. Puis, tout étant au rang 20 au jour 21, il ne restait rien à acheter : la
réserve était pleine à chaque connexion des six derniers jours.

**Changements** (un à la fois, mesurés chacun ; outil de l'atelier
`research_notes\apex-sans-barriere\equilibrage\lot3b\`, robots au rythme humain, 27 jours, la
graine des tests du dépôt et les graines 1 à 10) :

1. rangs 13 à 20 : prix et réserve **+27 % par rang** au lieu de +14 % (le Noyau 20 :
   295 k de sucre et 554 k de briques bruts, au lieu de 124 k et 233 k) ;
2. rangs 13 à 20 : durées **+21 % par rang** au lieu de +15 % (le Noyau 20 : 48 h brutes au
   lieu de 32 h) — sans cela, le présent, limité par ses ressources, restait sans chantier
   (« trop pauvre » 7 fois, cible 3) ;
3. zone 3 (éclairée) : une case parcourue coûte **480 sucres** au lieu de 205 (briques 1 405,
   inchangées). La production nette de sucre de la zone, 9 300 par heure, était montée plus
   vite que le prix.

Essais écartés (mêmes graines) : +22 % (le présent a tout au rang 20 au jour 23, réserve pleine
22 %), +30 % (le présent n'y arrive qu'au jour 27, « trop pauvre » 9 à 14), +26 % avec des
durées à +10 % (« trop pauvre » 12 à 14), organismes simulés 25 % plus riches (le pilleur
nourrit trop de cellules, puis les perd : −55 % de puissance dans deux mondes sur quatre).

**Mesure avant (53df1d3a) / après** — médiane (min–max) sur onze saisons (graine du dépôt, puis
graines 1 à 10) ; « tout = 20 » : jour où le plus bas des quatorze organites atteint le rang 20.
L'APEX du code est encore le Noyau 15 au jour 22 ; avec l'APEX du lot BP-04 (tout au rang 20,
puis 24 h de sortie des eaux), il tombera le lendemain de « tout = 20 ».

| Profil                              | Tout = 20, avant | Tout = 20, après | Étape 1 seule (+27 %) | Plus bas au jour 27, après |
| ----------------------------------- | ---------------- | ---------------- | --------------------- | -------------------------- |
| pilleur (10 connexions, 6 pillages) | 21 (20–21)       | 23 (22–24)       | 22                    | 20                         |
| présent (10 connexions, 2 pillages) | 21 (21–22)       | 26 (25–26)       | 25 (25–26)            | 20                         |
| récolteur (10 connexions, aucun)    | 24 (24–25)       | jamais           | jamais                | 18                         |
| de passage (3 connexions)           | 26 (25–27)       | jamais           | jamais                | 18 (18–19)                 |
| paisible (2 connexions)             | jamais           | jamais           | jamais                | 16 (16–17)                 |
| arrivé au jour 18                   | jamais           | jamais           | jamais                | 13 (11–13)                 |

Les cibles, graine des tests du dépôt (`human.test.ts`, graine 7, monde 27 ;
`deplacements.test.ts`, graines 1 à 3) :

| Cible                                            | Seuil   | Avant    | Étape 1 | Après                 |
| ------------------------------------------------ | ------- | -------- | ------- | --------------------- |
| Connexions sans rien à bâtir                     | ≤ 25    | 57       | 28      | 25                    |
| Connexions trop pauvre pour rien lancer          | ≤ 3     | 0        | 7       | 1                     |
| Réserve pleine à l'ouverture, dès le jour 10     | ≤ 10 %  | 78 / 180 | 9 / 180 | 9 / 180               |
| Six pillages contre aucun : puissance au jour 27 | ≥ +25 % | +7 %     | +28 %   | +35 % (4ᵉ contre 13ᵉ) |
| Traverser la zone 3 : heures de sucre            | 4 à 8 h | 2,5 h    | 2,5 h   | 6,0 h                 |

Sur les dix autres saisons : réserve pleine 9 à 15 connexions sur 180 ; pilleur +45 % à +55 %
devant le récolteur ; « trop pauvre » 0 à 2 ; « sans rien à bâtir » 19 à 29, toutes au jour où
les derniers chantiers sont en file ou après que tout est au rang 20. Pillages gagnés / perdus
inchangés (pilleur 156 / 0, présent 52 / 0, de passage 26 / 0).

**Ce que cela change pour les décisions du propriétaire :**

- 1A tient pour le pilleur (tout au rang 20 au jour 23, l'APEX au jour 24 une fois BP-04 codé ;
  une saison sur onze au jour 25). Il est toujours devant le présent.
- Le présent qui pille deux fois par jour finit au jour 26 (APEX au jour 27) : piller paie
  vraiment (ADR 0080). C'est la cible « réserve presque jamais pleine » qui l'impose : une fois
  tout au rang 20, il n'y a plus rien à acheter et la réserve se remplit en un jour ; elle ne
  tient que si le présent finit vers le jour 26.
- Le joueur de passage (trois connexions) n'a plus tout au rang 20 en fin de saison (plus bas
  organite 18-19) : il perd l'APEX du jour 26-27 que le lot 3 lui donnait neuf fois sur dix. La
  cible de l'ADR 0080 l'emporte sur ce souhait (7A dit « si possible »). Question posée au
  propriétaire.

**Marge faible :** la cible « sans rien à bâtir » passe à 25 pour 25 sur la graine des tests.
Ces connexions tombent toutes en toute fin de chantiers ou après que tout est au rang 20 ; c'est
la fin de saison (lot du tournoi, BP-05) qui doit les occuper.

**Ce qu'un joueur en ligne verra.** Les rangs 13 à 20 coûtent plus et durent un peu plus
qu'annoncé hier ; ce qu'il a bâti reste, ses chantiers en cours aussi. Se déplacer dans la zone
éclairée coûte plus de sucre. Aucune saison réelle n'est ouverte aujourd'hui.

## 2026-12-14 — Trois jours de plus pour les très actifs : ce que la mesure permet (ADR 0108)

**Intention :** les deux robots qui viennent dix fois par jour (le pilleur, six pillages ; le
présent, deux) ont tous leurs organites au rang 20 vers le jour 25 ; le pilleur devant le
présent ou à égalité ; le présent au plus vers le jour 26, pour garder l'APEX au jour 27 ; les
quatre cibles des robots tenues sans baisser un seuil ; et mesurer ce que perdent ceux qui
viennent moins (le propriétaire : « si je ralenti les très actifs, ça ralenti de fait les moins
actifs d'autant plus »).

**Ce qui freine qui** (mesuré sur la graine des tests et les graines 1 à 3, outil de l'atelier
`research_notes\apex-sans-barriere\equilibrage\lot3b\`) :

- le pilleur est freiné par la **durée** des chantiers (sa réserve est souvent pleine), le
  présent par ses **ressources** (réserve presque jamais pleine). Allonger les chantiers des
  rangs 13 à 20 freine d'abord le pilleur ; les rendre plus chers freine d'abord le présent ;
- les deux ne se séparent pas : chaque jour gagné sur le pilleur en coûte un au présent un peu
  plus tard. Durées +25 % par rang : pilleur au jour 25, présent au jour 27 (plus d'APEX pour
  lui) et la cible du pilleur tombe sur la graine des tests (+20 % au lieu de +25 %). Durées
  +26 % : pilleur 26, présent 27 ;
- **l'entretien des cellules filles** (9 → 11 millièmes, essayé) ne ralentit personne : les
  robots règlent leur armée sur leur production. Il réduit les armées de 16 % chez tous et
  avance même le présent d'un demi-jour (moins de naissances à payer). Écarté : il ne freine
  pas, il change le chiffre choisi par le propriétaire dans l'ADR 0093 (version B) et les
  empreintes figées du rattrapage des naissances ;
- prix des rangs 13+ un peu plus bas (+25 % ou +26 % par rang, avec des durées à +25 %) : le
  présent revient au jour 26 mais sa réserve est pleine 19 à 21 fois sur 180 (cible : 18 au
  plus). Écarté ;
- **file de six chantiers** (au lieu de cinq) : le joueur de passage gagne un rang sur son plus
  bas organite dans deux saisons sur quatre, mais le présent finit au jour 27 et sa réserve est
  pleine 19 fois sur 180. Écarté ;
- le prix des trajets ne joue pas : les robots ne se déplacent pas dans leur zone.

**Changement retenu :** rangs 13 à 20, durées **+24 % par rang** au lieu de +21 % (le Noyau 20 :
un peu moins de 2 jours et demi bruts). Et la cible « sans rien à bâtir » se compte désormais
tant que tout n'est pas au rang 20 (ADR 0109) : avec le présent qui finit au jour 26, les
dernières connexions de la saison n'ont plus rien à bâtir par définition.

**Mesure** — onze saisons (graine du dépôt, graines 1 à 10), médiane (min–max). Trois états :
367f9bcd (avant le lot 3), 16eb034d (lot 3 réglé hier), après.

| Profil                              | Tout = 20 : 367f9bcd → 16eb034d → après | Tout ≥ 18 : 16eb034d → après | Tout ≥ 15 : 367f9bcd → après | Plus bas organite au jour 27 : 367f9bcd → 16eb034d → après | Somme des 14 niveaux au jour 27 : 16eb034d → après |
| ----------------------------------- | --------------------------------------- | ---------------------------- | ---------------------------- | ---------------------------------------------------------- | -------------------------------------------------- |
| pilleur (10 connexions, 6 pillages) | jamais → 23 (22–24) → 24 (24–25)        | 19 → 19                      | 18 → 14                      | 16 → 20 → 20                                               | 280 → 280                                          |
| présent (10 connexions, 2 pillages) | jamais → 26 (25–26) → 26 (26–27)        | 21 → 21                      | 18 → 15                      | 16 → 20 → 20                                               | 280 → 280                                          |
| récolteur (10 connexions, aucun)    | jamais → jamais → jamais                | 25 → 25                      | 21 → 16                      | 16 → 18 → 18                                               | 265 → 265                                          |
| de passage (3 connexions)           | jamais → jamais → jamais                | 25 → 25                      | 24 → 19                      | 15 → 18 (18–19) → 18 (18–19)                               | 266 → 265                                          |
| paisible (2 connexions)             | jamais → jamais → jamais                | jamais → jamais              | 27 (1/11) → 24               | 14 → 16 → 16                                               | 231 → 231                                          |
| arrivé au jour 18                   | jamais → jamais → jamais                | jamais → jamais              | jamais → jamais              | 9 → 13 → 13                                                | 189 → 189                                          |

Ce que perdent les moins actifs par rapport à hier (16eb034d) : rien de mesurable. Le joueur de
passage perd un niveau en tout sur ses quatorze organites (265 au lieu de 266), le récolteur, le
paisible et l'arrivé tardif rien. Par rapport à 367f9bcd, tous gagnent : 2 à 4 rangs sur leur
plus bas organite au jour 27, et 3 à 5 jours pour avoir tout au rang 15.

Les cibles, graine des tests du dépôt :

| Cible                                              | Seuil   | 16eb034d | Après                 |
| -------------------------------------------------- | ------- | -------- | --------------------- |
| Sans rien à bâtir, tant que tout n'est pas au 20   | ≤ 25    | 5        | 6                     |
| Sans rien à bâtir, toute la saison (ancien compte) | —       | 25       | 26                    |
| Trop pauvre pour rien lancer                       | ≤ 3     | 1        | 0                     |
| Réserve pleine à l'ouverture, dès le jour 10       | ≤ 10 %  | 9 / 180  | 17 / 180              |
| Six pillages contre aucun : puissance au jour 27   | ≥ +25 % | +35 %    | +40 % (4ᵉ contre 13ᵉ) |
| Traverser la zone 3 : heures de sucre              | 4 à 8 h | 6,0 h    | 6,0 h                 |
| Tout au rang 20 : présent (nouvelle cible)         | 25 à 27 | 26       | 26                    |
| Tout au rang 20 : pilleur (nouvelle cible)         | 24 à 26 | 23       | 24                    |

Sur les dix autres saisons : réserve pleine 7 à 14 fois sur 180 ; pilleur +28 % à +55 % devant
le récolteur ; « trop pauvre » 0 à 2.

**Cible manquée, signalée :** le pilleur gagne un jour (23 → 24), pas trois ; le présent reste au
jour 26. Aller plus loin pour le pilleur met le présent au jour 27 (plus d'APEX pour lui) et fait
tomber la cible du pilleur sur la graine des tests. La question est posée au propriétaire. Les
deux autres freins de l'ADR 0108 (le héros qui grandit par les combats, la carte agrandie de
30 %) viennent dans leurs lots ; ils ralentissent surtout ceux qui pillent.

**Marge faible :** la réserve pleine passe à 17 sur 180 sur la graine des tests (seuil 18).

**Ce qu'un joueur en ligne verra.** Les chantiers des rangs 13 à 20 durent un peu plus ; ce qu'il
a bâti et ses chantiers en cours restent. Aucune saison réelle n'est ouverte aujourd'hui.

## 2026-12-15 — Le nouvel APEX : tout au rang 20, sans date pour la terre ferme (ADR 0104 2A, 0106, 0108 ; plan BP-04)

**Changements :** `BALANCE.apex.nucleusLevel` (15) est remplacé par
`BALANCE.apex.allBuildingsLevel` (**20**) : la sortie des eaux demande les quatorze organites
bâtis au niveau 20, au lieu d'un Noyau 15. `UNLOCKS[12].minDay` : 21 → **null** (décision 2A) ; le
palier 12 vient avec le 11, au jour 17. `apex.firstDay` et `apex.perDay` (22 et 40) ne bougent
pas : rangés sous `apex.simulated`, ils ne règlent que l'arrivée des organismes simulés. Les
récompenses par place ne changent pas. Les robots ne font plus passer le Noyau devant pendant la
course (lot 3, § 7, point 2).

**Mesure** — outil de l'atelier `lot3b` (`mesure.test.ts`, `resume.mjs`), graines 1 à 10,
médiane (min–max) ; « APEX » : jour où la lignée a pris pied sur la terre ferme ; « x/10 » :
saisons qui y arrivent, si ce n'est pas toutes. Avant : 6e847b40 (en ligne). Après : cette
branche.

| Profil                              | Tout = 20 : avant → après | APEX : avant → après    | Plus bas organite au jour 27 |
| ----------------------------------- | ------------------------- | ----------------------- | ---------------------------- |
| pilleur (10 connexions, 6 pillages) | 24 (24–25) → 25 (24–25)   | 22 (22–22) → 26 (25–26) | 20 → 20                      |
| présent (10 connexions, 2 pillages) | 26 (26–27) → 27 (26–27)   | 22 (22–22) → 27, 4/10   | 20 → 20                      |
| récolteur (10 connexions, aucun)    | jamais → jamais           | 22 (22–22) → jamais     | 18 → 18                      |
| de passage (3 connexions)           | jamais → jamais           | 22 (22–22) → jamais     | 18 → 18                      |
| paisible (2 connexions)             | jamais → jamais           | 23,5 (22–24) → jamais   | 16 → 16                      |
| arrivé au jour 18                   | jamais → jamais           | jamais → jamais         | 13 → 13                      |

Les autres mesures ne bougent pas : rien à bâtir avant tout au rang 20 (pilleur 7,5 → 10, présent
9 → 9,5), trop pauvre 0, réserve pleine dès le jour 10 avant tout au rang 20 (pilleur 18 % →
22,5 %, présent 0 % → 0 %), pilleur +49,5 % → +50 % devant le récolteur. Les cibles des robots
du dépôt (`cibles.test.ts`, `human.test.ts`) passent toutes, sans en baisser une.

**Pourquoi tout au rang 20 recule d'un demi-jour à un jour.** Avec l'ancien APEX, le pilleur et le
présent sortaient des eaux au jour 21 et touchaient au jour 22 le coffre des premières places
(12 à 20 accélérateurs, 12 000 à 20 000 de sucre) : il hâtait leurs derniers chantiers. Deux
essais l'isolent : l'ancien code sans ce coffre donne tout au rang 20 au jour 25 (pilleur) et
26,5 (présent), comme après ; les robots de cette branche avec l'ancienne course au Noyau
donnent les mêmes jours qu'après (la course au Noyau n'y est pour rien).

**Cible manquée, signalée (aucun chiffre changé) :** l'ADR 0108 (12A) attendait le pilleur au
jour 24 et le présent au jour 26 (APEX au jour 27). Avec le nouvel APEX, le pilleur prend pied au
jour 26 (25–26) et le présent seulement dans 4 saisons sur 10, au jour 27. Les leviers sont à
l'agent `equilibrage` et au propriétaire : prix et durées des rangs 13 à 20, ou durée de la
sortie des eaux (8A : 24 h ; 12 h ferait sortir le présent au jour 27 à coup sûr, non mesuré ici).

**Les récompenses des premiers arrivés.** La place compte les organismes simulés déjà sortis,
plus un ; ils sortent à partir du jour 22, quarante par jour. Prendre pied le jour 22 à midi donne
la place 22, le jour 24 la 102, le jour 25 la 142, le jour 26 la 182, le jour 27 la 222. Le pilleur
(jour 26) touche donc le coffre des places 151 à 500 (1 accélérateur), au lieu de celui des
places 2 à 10 (12 accélérateurs) qu'il touchait au jour 22 avec l'ancien APEX. Les places ne comptent pas les autres humains : deux humains qui prennent pied
le même jour ne se départagent pas entre eux. À régler avec le propriétaire (le rythme des
organismes simulés, ou une place comptée entre humains par le serveur).

**Ce qu'un joueur en ligne verra.** La course à l'APEX et le Muséum s'ouvrent au jour 17 au lieu
du jour 21 ; la fiche de l'APEX dit les organites qui manquent. Une partie déjà sortie des eaux
garde sa place et son coffre. Aucune saison réelle n'est ouverte aujourd'hui.

## 2026-12-15 — Le nouvel APEX tenu : 12A, et les premières places aux premiers arrivés (ADR 0108 ; plan BP-04)

**Intentions** (écrites d'abord comme tests des robots, `packages/bots/src/human.test.ts`, et du
moteur, `packages/core/src/tier12.test.ts`) :

1. **12A** (ADR 0108, décision 5) : le grand pilleur a tout au rang 20 au jour 24 et prend pied au
   jour 25 ; le présent a tout au rang 20 au jour 26 et prend pied au jour 27, à coup sûr.
2. **Les récompenses des premiers arrivés** (ses mots : « Et les récompenses des premiers arrivés
   à l'avoir. ») : les organismes simulés imitent des joueurs, ils ne sortent pas des eaux avant
   le premier jour où le meilleur joueur le peut. Le grand pilleur prend une place parmi les dix
   premiers dans la plupart des saisons, le présent une place haute (les cinquante premiers).
3. Les cibles des robots tenues sans baisser un seuil.

**Changements**, une variable à la fois, chacun mesuré seul (outil de l'atelier `lot3b`, réglage
posé en mémoire, onze saisons : graines 1 à 10 et la graine des tests) :

| Variable                             | Avant  | Après       | Ce que la mesure seule a montré                                                                                                                                                     |
| ------------------------------------ | ------ | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `higherRanks.late.timeGrowthPercent` | 124    | **122**     | 123 : pilleur au jour 25 partout, mais le présent prend pied dans 7 saisons sur 11. 122 : pilleur 25 (une saison 26), présent 27 dans 11 sur 11.                                    |
| `apex.simulated` (firstDay, perDay)  | 22, 40 | **25, 12**  | Ne change aucun jour (la place se fixe à l'arrivée) ; seulement les places. Douze par jour : le pilleur garde les places 1 à 10 dans 9 saisons sur 10 ; quinze : 8 sur 10, au bord. |
| `apex.cost.sugar`                    | 20 000 | **200 000** | Aucun jour, aucune place ne bouge ; la réserve pleine du présent sur la graine des tests passe de 19 à 15 sur 180 (100 000 : 17).                                                   |

Pourquoi le prix de la sortie : avec 122, la cible « réserve presque jamais pleine dès le jour 10 »
du présent tombait sur la graine des tests (19 sur 180, seuil 18). Ces connexions pleines sont
toutes aux jours 26 et 27, **après** tout au rang 20 (0 avant, dans les onze saisons) : plus rien
à bâtir, le sucre déborde. 20 000 de sucre pesaient un quart d'heure de production d'une cellule
au rang 20 ; 200 000 en pèsent deux heures, et c'est le seul grand achat qui reste. Rendre les
rangs 13 à 20 plus chers ou plus lents règle aussi la réserve, mais retire l'APEX au présent :
prix +28 % par rang, réserve 9 sur 180 mais le présent prend pied dans 8 saisons sur 11 ; prix
+26 %, le présent finit au jour 25 dans 4 saisons et sa réserve déborde (19 à 20 sur 180).

**Mesure** — graines 1 à 10, médiane (min–max). Avant : la dernière entrée (`bp04-apres`). Après :
cette branche (`bp04b-final`).

| Profil                              | Tout = 20 : avant → après | APEX : avant → après                     | Place à l'arrivée : avant → après  | Coffre de l'APEX : avant → après                      | Plus bas organite J27 · somme des 14 |
| ----------------------------------- | ------------------------- | ---------------------------------------- | ---------------------------------- | ----------------------------------------------------- | ------------------------------------ |
| pilleur (10 connexions, 6 pillages) | 25 (24–25) → 24 (23–25)   | 26 (25–26) → **25 (25–26)**              | 173 (147–186) → **5 (4–17)**       | 1 accélérateur (une saison 3) → **12** (une saison 6) | 20 · 280 → 20 · 280                  |
| présent (10 connexions, 2 pillages) | 27 (26–27) → 26 (26–26)   | 27 dans 4 sur 10 → **27 dans 10 sur 10** | 232,5 (229–236) → **32,5 (29–35)** | 1 accélérateur (4 saisons) → **6** (toutes)           | 20 · 280 → 20 · 280                  |
| récolteur (10 connexions, aucun)    | jamais → jamais           | jamais → jamais                          | —                                  | —                                                     | 18 · 265 → 18 · 265                  |
| de passage (3 connexions)           | jamais → jamais           | jamais → jamais                          | —                                  | —                                                     | 18 · 266 → 18,5 · 266,5              |
| paisible (2 connexions)             | jamais → jamais           | jamais → jamais                          | —                                  | —                                                     | 16 · 238 → 17 · 240                  |
| arrivé au jour 18                   | jamais → jamais           | jamais → jamais                          | —                                  | —                                                     | 13 · 195 → 13 · 194                  |

Le pilleur de la graine 8 a tout au rang 20 au jour 25 et prend pied au jour 26, place 17 (6
accélérateurs). Tout ≥ 15 : paisible 23 → 22,5 ; les autres ne bougent pas. Les moins actifs ne
perdent rien : les durées plus courtes les aident un peu.

Les cibles, graine des tests du dépôt (avant : les chiffres d'avant posés en mémoire) :

| Cible                                                      | Seuil        | Avant          | Après         |
| ---------------------------------------------------------- | ------------ | -------------- | ------------- |
| Sans rien à bâtir, tant que tout n'est pas au 20 (présent) | ≤ 25         | 7              | 8             |
| Trop pauvre pour rien lancer (présent)                     | ≤ 3          | 0              | 0             |
| Réserve pleine à l'ouverture, dès le jour 10 (présent)     | ≤ 10 %       | 17 / 180       | 15 / 180      |
| Six pillages contre aucun : puissance au jour 27           | ≥ +25 %      | +43 %          | +43 %         |
| Tout au rang 20 : présent (ADR 0109)                       | 25 à 27      | 26             | 26            |
| Tout au rang 20 : pilleur (ADR 0109)                       | 24 à 26      | 25             | 24            |
| APEX du présent, place (nouvelle cible, 12A)               | ≤ J27, ≤ 50  | pas d'APEX     | J27, place 29 |
| APEX du pilleur, place (nouvelle cible, 12A)               | J25–26, ≤ 10 | J26, place 173 | J25, place 5  |

Sur les dix autres saisons : réserve pleine du présent 6 à 16 sur 180 ; pilleur +20 % à +53 %
devant le récolteur (avant : −31 % à +53 %). Une saison sur dix reste sous +25 %, avant comme
après, mais pas la même (la graine 7 avant, la graine 9 après) ; la cible se lit sur la graine
des tests. Les quarante cibles de
`cibles.test.ts` et la traversée de zone (`deplacements.test.ts`) passent sans changement.

**Ce qui reste, signalé :**

- **Deux humains, une même place.** La place compte les organismes simulés déjà sortis, pas les
  autres humains. Les robots prennent pied surtout à la première connexion du matin (le dernier
  chantier finit la nuit) : deux grands pilleurs du même monde qui sortent le même matin auraient
  tous deux la place 5. Douze par jour laisse deux heures entre deux organismes simulés. Le
  départager demande une règle nouvelle : la place comptée aussi entre humains, par le serveur
  (les humains déjà arrivés, plus les organismes simulés). Elle n'est pas dans ce lot : elle a
  son lot à part (plan, BP-04b). Les robots, joués seuls dans leur monde, ne la verront pas.
- **Marge** : la réserve pleine du présent sur la graine des tests est à 15 sur 180 (seuil 18).
  Elle compte les jours 26 et 27, où il n'a plus rien à bâtir ; la fin de saison (BP-05) devra
  occuper ces jours-là.
- Seuls 36 organismes simulés prennent pied d'ici la fin de la saison (au lieu de 240) : la
  course à l'APEX en affiche moins, ce qui va avec 7A (l'APEX récompense les assidus).

**Ce qu'un joueur en ligne verra.** Les chantiers des rangs 13 à 20 durent un peu moins ; la sortie
des eaux coûte 200 000 de sucre au lieu de 20 000 ; les organismes simulés sortent à partir du
jour 25, douze par jour. Ce qu'il a bâti, ses chantiers en cours et une place déjà obtenue
restent. Aucune saison réelle n'est ouverte aujourd'hui.

## 2026-12-15 — Ce que gagne un APEX : plus de coffre, des événements de terre deux fois plus riches (ADR 0115)

**Intentions** (décisions du propriétaire, ADR 0115) :

1. « donner des ressources c'est pas utile » : prendre pied sur la terre ferme ne donne plus de
   coffre (décision 1). `apex.rewards` est retiré de `BALANCE` et de son schéma.
2. « on peut faire un x2 sur les évènements sur la terre ferme » (décision 5, option 35A) : un
   APEX reste sur la même carte ; les événements qui le touchent lui rapportent
   `events.land.gainPercent` = **200** % de ce qu'ils rapportent sous la mer. Ce qui double :
   la récolte dans un gisement d'éruption ou d'efflorescence (le gisement ne perd que ce qu'il
   aurait perdu sous la mer), le supplément d'une efflorescence sur un gisement ordinaire (+50 %
   devient +100 %), les protéines du coffre du Léviathan. Ce qui reste : force et frappes du
   Léviathan, énergie et accélérateur rendus, zone anoxique (une gêne). Détail : spécification
   du palier 9, « Sur la terre ferme ».

**Changements**, un à la fois :

| Variable                  | Avant                                                                   | Après      |
| ------------------------- | ----------------------------------------------------------------------- | ---------- |
| `apex.rewards`            | 1ʳᵉ place : 20 accél., 20 000 ATP… ; 151ᵉ à 500ᵉ : 1 accél., 1 000 ATP… | **retiré** |
| `events.land.gainPercent` | (n'existait pas : 100 pour tous)                                        | **200**    |

**Mesure** — robot au rythme humain (`simulateHuman`, dix connexions par jour), graines 1 à 10,
monde 27, place 4 ; médiane (min–max). Trois passages : avant (le coffre), après la décision 1,
après la décision 5. « Après l'arrivée » compte les récoltes lancées une fois la lignée sur la
terre ferme ; « butin » est ce que les cellules rapportent (en unités), avant le débordement de
la réserve.

| Profil                    | Mesure                                 | Avant (coffre)       | Sans coffre          | Sans coffre, terre ×2   |
| ------------------------- | -------------------------------------- | -------------------- | -------------------- | ----------------------- |
| pilleur (6 pillages/jour) | APEX : jour · place                    | 25 (24–25) · 5 (1–5) | inchangé             | inchangé                |
|                           | Accélérateurs au soir du jour 27       | 14 (12–22)           | 1,5 (0–2)            | 1,5 (0–2)               |
|                           | Récoltes d'événement après l'arrivée   | 27,5 (25–29)         | 28 (26–29)           | 29 (28–31)              |
|                           | Butin d'événement après l'arrivée      | 186 000 (163–199 k)  | 188 000 (157–199 k)  | **386 000 (358–394 k)** |
|                           | Réserves au soir du jour 27 (3 sortes) | 3 388 000            | 3 399 000            | 3 422 000               |
|                           | Réserve pleine à l'ouverture, dès J10  | 49 à 64 sur 180      | inchangé             | inchangé                |
| présent (2 pillages/jour) | APEX : jour · place                    | 27 · 32 (29–35)      | inchangé             | inchangé                |
|                           | Accélérateurs au soir du jour 27       | 6 (6–7)              | 0 (0–1)              | 0 (0–1)                 |
|                           | Récoltes d'événement après l'arrivée   | 4 (2–9)              | 4 (2–9)              | 5 (3–9)                 |
|                           | Butin d'événement après l'arrivée      | 28 900 (10,9–71,9 k) | 28 900 (10,9–71,9 k) | **67 300 (31,4–137 k)** |
|                           | Réserve pleine à l'ouverture, dès J10  | 6 à 15 sur 180       | inchangé             | inchangé                |

Le présent sur la graine des tests (graine 7) : réserve pleine 15 sur 180 avant comme après
(seuil 18). Les cibles des robots (`packages/bots`, 98 tests) passent sans changement. Aucun
robot ne vainc de Léviathan après son arrivée sur ces dix saisons : le doublement de ses
protéines n'est mesuré que par les tests du moteur et du serveur.

**Ce qui reste, signalé à `equilibrage` :**

- **La réserve plafonne le doublement.** Le pilleur arrive avec des réserves presque pleines
  (3,4 millions sur les trois sortes au soir du jour 27, avant comme après) : le butin double,
  mais ce qui entre en réserve ne grandit presque pas ; le reste déborde. « Ultra abondantes »
  se voit dans ce que les cellules rapportent, pas encore dans ce que le joueur garde. Si le
  propriétaire veut le sentir, la piste est la réserve sur la terre ferme, pas le pourcentage.
- **Peu de jours sur la terre ferme.** Les APEX arrivent au jour 24 à 27 : le doublement ne joue
  que deux à trois jours pour le pilleur, quelques heures pour le présent.
- **Le coffre retiré** n'emportait presque que des accélérateurs (12 à 20 pour le pilleur) :
  rien d'autre à bâtir après tout au rang 20, ses ressources débordaient déjà.

**Ce qu'un joueur en ligne verra.** La fiche de la course à l'APEX ne montre plus les
récompenses par place ; l'arrivée ne donne plus de coffre (un coffre déjà gagné reste). Sur la
terre ferme, les événements portent un nom de terre dans la fiche des événements et rapportent
deux fois plus. Aucune saison réelle n'est ouverte aujourd'hui.

## 2026-12-15 — Sur la terre ferme, un rang de plus, où la réserve double (ADR 0115, décision 6)

**Intention** (décision du propriétaire, ADR 0115, question 36) : « tous les bâtiments peuvent
être améliorés oui de +1. Toujours sous les même régles d'augmentation, sauf pour le stockage
qui double ». Lecture tenue dans le code : le plafond d'un organite est son plus haut rang,
`higherRanks.maxLevel` = 20 (le `maxLevel` de chaque organite, 5, n'est que le niveau
d'origine) ; un APEX (`onLand`) monte chaque organite au rang 21. Ce rang coûte 27 % et dure
22 % de plus que le rang 20 (la suite du second temps), et agit comme un rang de plus ; à ce
rang, la Vacuole double la réserve au lieu de l'agrandir de 27 %. Le Noyau commande toujours.
Sous la mer, le rang 21 est refusé (`needsLand`, « sortir des eaux »).

**Changement** — une variable nouvelle, aucun chiffre existant ne bouge :

| Variable         | Avant                                | Après                                          |
| ---------------- | ------------------------------------ | ---------------------------------------------- |
| `apex.landRanks` | (n'existait pas : rang 20 pour tous) | **`{ levels: 1, storageGrowthPercent: 200 }`** |

**Mesure** — robot au rythme humain (`simulateHuman`, dix connexions par jour), graines 1 à 10,
monde 27, place 4, comme l'entrée précédente ; médiane (min–max). Avant : le moteur de cette
branche avec `apex.landRanks.levels` posé à 0 en mémoire, qui redonne exactement l'ancien
plafond (il retrouve les chiffres de l'entrée précédente : APEX au jour 25, place 5, réserves
3,42 M). Après : cette branche. Outil de l'atelier :
`research_notes/apex-sans-barriere/equilibrage/terre-rang21` (il enveloppe `advance` pour lire
chaque retour de récolte : ce qui entre en réserve, ce qui déborde). « Événements de terre » :
les récoltes dans un gisement d'événement revenues après l'arrivée.

| Profil                    | Mesure                                             | Avant                           | Après                    |
| ------------------------- | -------------------------------------------------- | ------------------------------- | ------------------------ |
| pilleur (6 pillages/jour) | APEX : jour · place                                | 25 (24–25) · 5 (1–5)            | inchangé                 |
|                           | Réserve à l'arrivée : sucre · lipides (plafond)    | 1,71 M · 1,72 M (pleine, 10/10) | inchangé                 |
|                           | Rangs 21 lancés · finis au soir du jour 27         | —                               | **14 · 12 (12–13)**      |
|                           | Premier rang 21 lancé                              | —                               | jour 25 (24–25)          |
|                           | Coût des rangs 21 lancés : sucre · lipides         | —                               | **1,64 M · 2,57 M**      |
|                           | Plafond de la réserve au jour 27 (sucre · lipides) | 1,71 M · 1,72 M                 | **3,44 M · 3,47 M**      |
|                           | Réserve au soir du jour 27 : sucre · lipides       | 1,70 M · 1,72 M                 | 3,44 M (pleine) · 2,12 M |
|                           | Réserves au soir du jour 27 (3 sortes)             | 3,42 M (3,24–3,43 M)            | **5,56 M (5,52–5,95 M)** |
|                           | Événements de terre : récoltes                     | 32 (28–34)                      | 32 (31–34)               |
|                           | Événements de terre : entré en réserve             | 264 k (231–312 k)               | **366 k (324–437 k)**    |
|                           | Événements de terre : débordé                      | 114 k (88–134 k), 30 %          | **41 k (0–92 k), 10 %**  |
| présent (2 pillages/jour) | APEX : jour · place                                | 27 · 32 (29–35)                 | inchangé                 |
|                           | Réserve à l'arrivée : sucre · lipides              | 1,01 M · 1,68 M                 | inchangé                 |
|                           | Rangs 21 lancés · finis au soir du jour 27         | —                               | 6 (5–9) · 1 (0–4)        |
|                           | Coût des rangs 21 lancés : sucre · lipides         | —                               | 664 k · 859 k            |
|                           | Réserves au soir du jour 27 (3 sortes)             | 2,86 M (1,99–3,43 M)            | 1,61 M (1,13–2,07 M)     |
|                           | Événements de terre : entré · débordé              | 77 k · 0                        | 77 k · 0                 |

Somme des quatorze organites au jour 27 : pilleur 280 → 292, présent 280 → 281. Les cibles des
robots (`packages/bots`, 98 tests, dont « réserve pleine à l'ouverture dès le jour 10 » du
présent) passent sans changement : le rang 21 ne vient qu'après le jour 24.

**Ce que dit la mesure, signalé à `equilibrage` :**

- **Le débordement des événements de terre baisse de 30 % à 10 %** chez le pilleur, et ce qu'il
  garde grandit d'un tiers (264 k → 366 k). « Ultra abondantes » se voit maintenant dans les
  réserves : 3,4 M → 5,6 M au soir du jour 27.
- **Le sucre du pilleur déborde encore** : sa réserve de sucre doublée est pleine au soir du jour
  27, dans les dix saisons ; les lipides, eux, ont de la place (2,1 M sur 3,5 M). Le rang 21
  coûte plus de lipides que de sucre (2,57 M contre 1,64 M).
- **Le rang 21 occupe le pilleur deux jours** : il lance les quatorze rangs 21 dès son arrivée
  (jour 24 ou 25) et en finit douze ; c'est le seul grand achat de la fin de saison. Le temps
  mort après tout au rang 20 (BP-05) en est d'autant réduit.
- **Le présent n'en profite presque pas** : il arrive au jour 27, lance six rangs 21 et n'en finit
  qu'un ; ses réserves du soir baissent (2,9 M → 1,6 M), parce qu'il les dépense.

**Ce qu'un joueur en ligne verra.** Une fois sa lignée sur la terre ferme, chaque organite peut
monter au rang 21, avec son prix et sa durée ; la Vacuole 21 dit avant l'achat que sa réserve
double. Sous la mer, au rang 20, la fiche refuse le rang 21 et dit le chemin, « sortir des eaux »,
avec un lien vers la course à l'APEX (commit 084fd145). Aucune saison réelle n'est ouverte
aujourd'hui.

## 2026-12-15 — Le tournoi des APEX réglé avec les robots (ADR 0111 ; plan BP-05, PR 3)

**Intentions**, écrites d'abord comme cibles des robots (`packages/bots/src/tournoi.test.ts`, graine
des tests ; avant : 3 sur 6 échouent, après : 6 sur 6) :

1. **Le combattant passe devant le fermier.** Ses mots (ADR 0108) : « le fermier ne gagnera jamais
   le combattant grace à ses troupes plus boostées par le héros, plus fort aussi que celui des
   autres. » Le grand pilleur gagne sa rencontre contre le présent, le récolteur et le paisible
   (ces deux derniers ne sortent pas des eaux : on les fait entrer « comme s'ils étaient APEX »).
2. **Aucune lignée ne domine.** À armée égale, aucune lignée ne gagne ses huit rencontres.
3. **Le héros pèse sans tout écraser** (« un peu comme le chien de compagnie de l'homme, il
   ajoute des dégats des stats et des bonus ») : unité et bonus, 10 à 25 % de la force et de la
   garde d'un APEX actif ; son unité seule au moins 5 % ; elle reste plus petite que l'APEX.
4. **Les simulés sont des adversaires honnêtes** : le présent en bat 60 à 90 %.
5. **BP-05** : après tout au rang 20, chaque connexion d'un APEX a encore un ordre utile.

**Changements** (`packages/data/src/tournament.ts`), chacun essayé seul puis ensemble :

| Variable                                   | Avant                       | Après                                                                                      |
| ------------------------------------------ | --------------------------- | ------------------------------------------------------------------------------------------ |
| `defenseWeightPercent` (nouveau)           | —                           | **350**                                                                                    |
| Règle des lignées (schéma)                 | même total att + déf (40)   | **même valeur** att + 3,5 × déf (230)                                                      |
| `lineages` (att/déf)                       | T 30/10 … A 10/30, Pt 20/20 | **T 160/20, D 125/30, Tr 104/36, Pt 90/40, P 76/44, B 55/50, S 55/50, A 20/60, OP 125/30** |
| `hero.perGene` / `hero.perSymbiosomeLevel` | 60 / 10                     | **600 / 100** (le rapport jeune/adulte ne change pas)                                      |
| `simulated.armyPercent`                    | 100                         | **400**                                                                                    |

`belowHumans` (50, du propriétaire), `unitPercent` (25), les formes du héros et `troop` ne
bougent pas. Le moteur ne change pas.

**Mesure** — outil de l'atelier (`research_notes/.../equilibrage/tournoi` : `saisons.test.ts` joue
la saison et fige la partie à la fermeture, `tournoi.test.ts` fait les entrées et joue les
rencontres). Onze saisons par profil (graines 1 à 10 et celle des tests), médiane (min–max) ;
« toutes les paires » : chaque saison d'un profil contre chaque saison de l'autre (121).

| Mesure                                                   | Avant                               | Après                                                |
| -------------------------------------------------------- | ----------------------------------- | ---------------------------------------------------- |
| Pilleur contre présent, toutes les paires : gagnées      | 86 % (104/121)                      | 85 % (103/121)                                       |
| Pilleur contre présent, même monde                       | 10 sur 11 (2–1 chaque fois)         | 10 sur 11 (2–1)                                      |
| Pilleur contre récolteur, paisible (s'ils étaient APEX)  | 100 %, 100 %                        | 100 %, 100 %                                         |
| … dont 3–0 contre le paisible (il ne prend aucun combat) | 39 %                                | 55 % (7 mondes sur 11)                               |
| Part du héros, unité + bonus : pilleur / présent         | 10,2 % / 10,2 %                     | 16,5 % (16,2–17,9) / 17,5 % (17–20,9)                |
| Part de l'unité du héros seule : pilleur / présent       | 0,9 % / 1,1 %                       | 7,9 % / 9,1 %                                        |
| Part de l'unité APEX : pilleur / présent                 | 6 % / 7,1 %                         | 13,4 % / 15,4 %                                      |
| Lignées à armée égale (44 armées) : une lignée à 8 sur 8 | 44 armées (l'Ankylosaure, toujours) | **0**                                                |
| … une lignée à 0 sur 8                                   | 44 (le Tyrannosaure, toujours)      | 23 (Ankylosaure 31 fois le dernier, Tyrannosaure 14) |
| … lignées « meilleures » selon l'armée                   | 1 (Ankylosaure)                     | 8 sur 9                                              |
| … points sur 24 par lignée (médianes)                    | 8 à 16                              | 8,5 à 13                                             |
| Rencontres réelles qu'un autre choix de lignées renverse | 5 %                                 | 2 %                                                  |
| Présent contre les simulés de son monde : gagnées, rang  | 100 %, 1er sur 37                   | 77,8 % (63,9–86,1), 7e (5–11)                        |
| Pilleur contre les simulés : gagnées, rang               | 100 %, 1er                          | 80,6 % (69,4–88,9), 6e (5–10)                        |
| Paisible (s'il était APEX) contre les simulés            | 83,3 %                              | 72,2 %                                               |

Graine des tests : le pilleur bat le présent 2–1 ; le héros pèse 17,7 % (pilleur) et 20,9 %
(présent) ; le présent bat 69,4 % des simulés (avant : 100 %).

**Ce que la mesure a appris.**

- **Entre APEX actifs, l'attaquant gagne toujours.** Une armée d'APEX frappe environ 3,5 fois plus
  fort qu'elle ne tient (pilleur : force 115 000, garde 39 000). Chaque combat va à l'attaquant :
  une rencontre entre deux APEX actifs finit 2–1, et c'est le troisième point (les troupes
  restantes) qui décide. Les 3–0 n'arrivent que contre une armée trois fois plus faible.
- **Le pilleur ne perd que contre aussi fort que lui.** Ses 18 défaites contre le présent viennent
  de deux saisons du pilleur (graine 9 et graine des tests) qui finissent à 105 000 et 106 000 de
  puissance : 16 fois face à un présent plus puissant (108 000 à 117 000), 2 fois face à un
  présent à moins de 3 % (102 900 et 104 200) mais aux troupes de plus grande valeur. Le tournoi
  classe fidèlement par la force ; aucun chiffre du tournoi ne change ce taux (essayés : héros
  ×10 et ×33, lignées ×3, simulés). C'est la saison qui le règle : dans 1 saison sur 11 (graine
  9), le pilleur finit moins puissant que le présent du même monde.
- **Pourquoi la défense compte plus.** À armée égale, le troisième point va à qui a le plus grand
  produit force × garde. Avec des parts de même total, la lignée la plus défensive gagnait donc
  tout dans chaque armée de robot (toutes très offensives). Pondérer la défense par 3,5 (le
  rapport mesuré) met les lignées à égalité au premier ordre ; ce qui reste dépend de l'armée.
- **Le héros est le même pour tous les robots** (5 gènes, Symbiosome 20) : il ne peut pas encore
  être « plus fort que celui des autres ». Il ne change pas l'issue entre pilleur et présent
  (85 % avec, 86 % sans). Sa part grandit chez les plus faibles (paisible 24,6 %) : un
  rattrapage, pas un écrasement.

**Temps mort après tout au rang 20 (la mesure confiée à BP-05, ADR 0109).** Onze saisons :

| Profil                                                 | Tout au rang 20 | Connexions après | Sans aucun ordre utile | APEX : jour, place    |
| ------------------------------------------------------ | --------------- | ---------------- | ---------------------- | --------------------- |
| pilleur                                                | J24 (23–25)     | 40 (30–41)       | 0                      | J25 (25–26), 5 (4–17) |
| présent                                                | J26 (26–26)     | 16 (12–20)       | 0                      | J27, 32 (29–35)       |
| récolteur, de passage, paisible, arrivé au J18, absent | jamais          | —                | —                      | jamais                |

Rien à bâtir, mais rien de vide : les connexions du pilleur font (sur 40) récolte des gisements 40,
naissances 37, chasse aux grands prédateurs 28 à 32, aide à l'alliance 20, pillages 13, quêtes 8 ;
celles du présent (sur 16) récolte 16, chasse 16, naissances 10, aide 6. Ce qui reste à
construire pour ces jours-là : les buts du tournoi (l'armée figée à la fermeture compte), et le
héros qui grandit par les combats (BP-07).

**Cibles manquées ou à reformuler, signalées :**

- « Aucune lignée ne **perd** toutes ses rencontres à armée égale » : **non tenue** (23 armées sur
  44). Ce n'est pas un chiffre : avec une seule part attaque/défense par lignée, l'issue à armée
  égale suit une seule grandeur (force × garde), et dans chaque armée une lignée est la plus loin
  du bon équilibre. Seule une **règle nouvelle** le tiendrait : un contre entre lignées (chacune
  plus forte contre deux ou trois autres, en cercle, comme les 27 chemins). À décrire au moteur et
  au propriétaire ; rien n'est changé ici.
- « Le combattant ne perd jamais » : 85 % en toutes paires, 10 sur 11 dans le même monde. Les
  défaites viennent de la saison (voir plus haut), pas du tournoi.
- « Un héros plus fort que celui des autres » : demande le héros qui grandit (BP-07).

**Ce qu'un joueur en ligne verra.** Rien avant la première fermeture de monde : le tournoi n'a lieu
qu'au jour 27. Aucune partie ne perd rien (le tournoi ne touche pas la partie, décision 12).
Aucune saison réelle n'est ouverte aujourd'hui.

## 2026-12-15 — Les gènes en grille : le sucre au carré, la ligne 3 relevée (ADR 0112)

**Intentions.** La ligne 1 se paie dans la première minute du palier 2 ; la ligne 3 est un vrai
achat au jour 17, qui tient dans la réserve de tous. Les cibles de l'ADR 0108 (12A) et des petits
déplacements tiennent sans baisser un seuil.

**Changements.**

- `geneGrid.price` = sucre, base 20 (20 / 400 / 160 000, moins le Plasmide).
- `voracity` +25 → +35 ; `swarming` −25 → −40 ; `dormancy` −15 → −25 ; `flagellum` −20, inchangé.
- `higherRanks.late.timeGrowthPercent` 122 → 120 ; `apex.simulated.firstDay` 25 → 26.
- `ocean.move.perCell[0].sugar` 80 → 76 ; `ocean.move.perCell[2].sugar` 255 → 330.
- Robots (`bots/src/genes.ts`) : gènes d'économie aux lignes 1 et 2 ; le grand pilleur (six
  attaques par jour ou plus) prend Division rapide + Harpons à la ligne 2.

**Mesure.** Outil de l'atelier `research_notes/genes-en-grille` ; 10 graines ; avant = ada27662.
Prix payé en production nette : ligne 1, 40 s ; ligne 2, 3 à 5 min ; ligne 3, 7 à 8,5 h (88 000 à
112 000 de sucre).

| Profil     | Mesure                 | Avant                 | Après                          |
| ---------- | ---------------------- | --------------------- | ------------------------------ |
| pilleur    | tout au rang 20 · APEX | J24 · J25, place 5    | J25 · J26 (7 sur 10), place 5  |
| présent    | tout au rang 20 · APEX | J26 · J27, place 32,5 | J26 · J27 (9 sur 10), place 19 |
| de passage | rang final             | 50                    | 143,5                          |
| paisible   | rang final             | 51,5                  | 105                            |

Graine des tests : `human.test.ts` et `deplacements.test.ts` 20 sur 20, `cibles.test.ts` 38 sur 38.

**Restent ouverts.** Les gènes d'économie décident de l'APEX (stratégie dominante). Le classement
des moins actifs et l'armée du pilleur reculent face aux organismes simulés (lot à suivre). Le
Flagelle et la lignée de la Mobilité ne valent rien tant que le trajet est au plancher (décision
du propriétaire).

## 2026-12-15 — Les lignées du tournoi après les gènes en grille (ADR 0111, décision 14 = 30A ; ADR 0112)

**Intention** (cible des robots, `packages/bots/src/tournoi.test.ts`, inchangée) : à armée égale,
aucune lignée ne gagne ses huit rencontres ; pas de contre entre lignées (30A) ; chaque lignée
garde la même valeur, attaque + 3,5 × défense = 230.

**Cause de l'échec.** Pas le moteur : le calcul du troisième point (`thirdPoint`, 7ef8a7f4) rend
exactement ce que rendait l'ancien code (même ordre : troupes restantes, sortie des eaux, place).
C'est la fusion des gènes en grille (96483add) : l'armée figée des robots a changé. Le paisible de
la graine des tests a perdu ses bonus (attaque +109 → +87 %, défense +129 → +68 %) et frappe
désormais environ quatre fois plus fort qu'il ne tient (avant : 3,5). Son meilleur partage
attaque/défense glisse vers 22 % de défense, tout près du Tyrannosaure (20 %) : il gagnait ses
huit rencontres, dans 4 paisibles sur 11.

**Changement** (`packages/data/src/tournament.ts`), chacun essayé seul puis ensemble :

| Lignée       | Avant    | Après        | Seul : lignées à 8 sur 8 (44 armées) |
| ------------ | -------- | ------------ | ------------------------------------ |
| Tyrannosaure | 160 / 20 | **167 / 18** | 3                                    |
| Dromaeosaure | 125 / 30 | **132 / 28** | 2                                    |

La valeur de chacune reste 230. Le Tyrannosaure frappe toujours le plus. Le Dromaeosaure et
l'Oiseau primitif ne sont plus jumeaux (132/28 et 125/30). Autres essais (T seul de 167/18 à
230/0 ; grille T 12 à 20 × D 22 à 32) : seuls T 188/12 et au-delà, T 20 + D 22 ou 26, T 16 + D 28
ou 32 tiennent aussi ; tous laissent plus de « presque tout gagné » (voir plus bas).

**Mesure** : onze saisons par profil (graines 1 à 10 et celle des tests ; pilleur, présent,
récolteur, paisible), parties figées à la fermeture, tous les profils après la fusion.

| Mesure (44 armées)                                       | Avant                                   | Après                                   |
| -------------------------------------------------------- | --------------------------------------- | --------------------------------------- |
| Une lignée gagne ses 8 rencontres                        | **4** (le Tyrannosaure, 4 paisibles)    | **0**                                   |
| Une lignée à 7,5 ou plus (tout, sauf une rencontre à ½)  | 6                                       | 8                                       |
| Une lignée à 0 sur 8                                     | 39                                      | 38                                      |
| Lignées « meilleures » selon l'armée                     | 6 (T 18, D 22, OP 22, Tr 13, Pt 7, P 4) | 6 (T 14, D 18, OP 22, Tr 13, Pt 5, P 3) |
| Rencontres gagnées sur 8 (médianes) T / D / OP / Tr / Pt | 5,5 / 6,5 / 6,5 / 5,5 / 5               | 4 / 6,5 / 6,5 / 5,5 / 5                 |

Les cinq autres cibles passent toujours sur la graine des tests (6 sur 6). Sur les onze saisons,
le changement ne bouge rien d'autre : le pilleur joue le Tyrannosaure, le présent le Brachiosaure ;
pilleur contre présent 44/121 avant comme après ; héros 24,0 % / 19,8 % (médianes) avant comme
après (23,9 %) ; simulés battus par le présent 75 % (54–88).

**Cibles qui ne tiennent plus que sur la graine des tests, signalées (cause : la fusion, pas ce
réglage).** Mesuré au réglage du tournoi (avant la fusion) : pilleur contre présent 85 % des
paires, héros 16,5 % / 17,5 %. Après la fusion :

- **Le combattant passe devant le fermier** : le pilleur ne bat le présent que dans **44 paires
  sur 121 (36 %)** et dans 4 mondes sur 11 ; il ne bat le récolteur que dans 4 mondes sur 11. Ses
  bonus d'attaque et de défense ne dépassent plus ceux du présent (défense +110 % pour les deux ;
  avant +165 %). C'est la saison qui le règle (gènes du pilleur à la ligne 2), pas un chiffre du
  tournoi.
- **Le héros pèse sans tout écraser (10 à 25 %)** : chez le pilleur, **plus de 25 % dans 4 mondes
  sur 11** (jusqu'à 27,5 %).
- **Les simulés honnêtes (60 à 90 %)** : le présent n'en bat que 54 % dans un monde (graine 7).

À reprendre avec la saison des gènes en grille ; rien n'est changé ici pour elles.

**Ce que la mesure confirme.** Sans contre entre lignées (30A), l'issue à armée égale suit une seule
grandeur : dans chaque armée, une lignée (ou deux voisines) est la meilleure. Qu'elle ne gagne pas
ses huit rencontres tient aux arrondis des pertes et aux lignées voisines, pas à une règle :
la cible peut retomber à chaque changement de l'armée des robots.

**Ce qu'un joueur en ligne verra.** Rien : le tournoi n'a lieu qu'à la première fermeture de monde,
et aucune saison réelle n'est ouverte. Aucune partie ne perd rien (décision 12).

## 2026-12-16 — Le pillage rapporte ce que la réserve peut garder (ADR 0124)

**Intention** (règle du propriétaire, ADR 0108 : « le fermier ne gagnera jamais le combattant ») :
au tournoi des APEX, le grand pilleur bat le joueur présent et le récolteur dans la grande
majorité des paires de saisons (80 % ou plus, comme avant la grille) ; il a tout au rang 20 au
jour 24 (12A). Désormais gardée par `packages/bots/src/tournoi-mondes.test.ts` (quatre mondes).

**Cause** (outil de l'atelier `research_notes/apex-sans-barriere/equilibrage/tournoi`, onze
saisons, graines 1 à 10 et celle des tests ; agent `equilibrage`, revérifié). Un pillage gagné
chargeait le sucre et les briques d'abord, les protéines en dernier, quelle que soit la réserve.
Dès le jour 13, le sucre et les briques d'un rival pèsent plus que ce que porte l'armée du
pilleur : ses pillages ne rapportent plus de protéines (graine 1 : 3 300 protéines pillées des
jours 15 à 27, contre 180 000 avant la grille), alors que sa réserve de sucre est pleine et que ce
sucre est jeté. Sans protéines, il ne paie plus la recherche du rang 5 (4 000) : 5 saisons sur 11
finissent au rang 4, sans Euryptéride ; l'armée fond, les chantiers ralentissent, l'APEX manque
3 fois. Avant la grille, ses douze gènes (quatre lignées dès le palier 8) le gardaient au-dessus
de ce seuil ; avec six gènes, il passe dessous.

**Essais écartés** (pilleur, 11 saisons, pilleur contre présent) : plan de gènes d'économie 36 % ;
Économe + Harpons 51 % ; Harpons à 0 % 30 % ; robot qui met de côté le prix du rang suivant 27 %.
Harpons (charge) +45 / +60 / +75 / +90 / +100 % : 45 / 67 / 82 / 88 / 100 % ; proposé au
propriétaire (A), non retenu par lui.

**Changement** (choix du propriétaire, B) : `loadLoot` ne charge que ce que la réserve de
l'attaquant peut garder ; la charge que le sucre et les briques ne prennent pas part aux
protéines. Pillage d'un organisme et duel entre joueurs. Aucun chiffre ne change.

| Mesure (11 saisons, toutes les paires) | Avant la grille (972a22f8) | `main` (d9a3e581) | **Avec B**         |
| -------------------------------------- | -------------------------- | ----------------- | ------------------ |
| Pilleur bat le présent                 | 85 % (103/121)             | 31 % (38/121)     | **86 % (104/121)** |
| Pilleur bat le récolteur               | 100 %                      | 36 %              | **91 %**           |
| Pilleur bat le paisible                | 100 %                      | 78 %              | **100 %**          |
| Présent bat le récolteur               | 91 %                       | 73 %              | 75 %               |
| APEX réel : pilleur · présent          | 11/11 · 11/11              | 8/11 · 10/11      | **11/11** · 10/11  |
| Cellules du pilleur, att/déf (médiane) | 41 371 / 8 155             | 8 795 / 1 883     | 37 997 / 7 265     |
| Cellules du présent, att/déf (médiane) | 34 558 / 7 023             | 29 187 / 5 763    | 26 730 / 5 276     |
| Part du héros, pilleur (médiane, max)  | 16,5 (17,9) %              | 24,3 (27,5) %     | 16,8 (21,1) %      |
| Tout au rang 20 : pilleur · présent    | J24 · J26                  | J25 · J26         | **J24 · J26**      |
| Même monde, pilleur contre présent     | 10/11                      | 4/11              | 10/11              |

Le récolteur et le paisible, qui n'attaquent pas, jouent la même saison qu'avant. Les simulés
battus par le présent : 75 % (54–87,5), comme avant (le minimum, graine 7, reste sous 60 %, déjà
signalé le 15/12). Sur les quatre mondes du test : pilleur contre présent 14/16 et contre
récolteur 16/16 avec B, 8/16 et 8/16 sur `main`.

**La règle seule ne tient pas le monde des tests** (graine 7) : pilleur contre présent 1–2, et
rang de fermeture 32 contre 22 pour le récolteur (`human.test.ts`, ADR 0080). Trace : il gagne
toutes ses attaques et pille autant de protéines, mais son armée fond du jour 20 au jour 27
(armée p+d 26 819 → 19 298 ; sur `main` 23 787 → 33 489). Il envoie toute son armée pour porter,
choisit ses porteurs par charge brute (l'Euryptéride, 70 protéines, avant la Porteuse) et ne fait
jamais naître de Porteuses ; avec B, il ouvre le rang 5 au jour 16 (`main` : 21), l'Euryptéride
devient sa sorte la plus nombreuse et les pertes, qui frappent la plus nombreuse, la lui prennent.

**Changement du robot** (B-26, un vrai pilleur emmène des Porteuses) : `raidParty` choisit ses
porteurs au meilleur rapport charge sur prix ; le grand pilleur (six attaques par jour) fait
naître les Porteuses qui lui manquent (`portersMissing` : le plus gros butin à sa portée que sa
réserve peut garder, marge de 130 %). Étendu au présent, il le faisait mourir de faim (488 cellules
au jour 27) : réservé au grand pilleur.

| Mesure (11 saisons, toutes les paires)      | Avec B seule       | **B + Porteuses**                   |
| ------------------------------------------- | ------------------ | ----------------------------------- |
| Pilleur bat le présent                      | 86 % (104/121)     | **100 % (121/121)**                 |
| Pilleur bat le récolteur                    | 91 %               | **100 %**                           |
| Même monde, pilleur contre présent          | 10/11              | **11/11**                           |
| Présent bat le récolteur                    | 75 %               | 75 %                                |
| Cellules du pilleur, att/déf (médiane)      | 37 997 / 7 265     | 33 139 / 7 643                      |
| Cellules du présent (médiane)               | 26 730             | 27 398                              |
| Part du héros, pilleur (médiane, min–max)   | 16,8 (16,4–21,1) % | 17,2 (16,7–17,6) %                  |
| Pilleur : tout au rang 20 · sortie des eaux | J24 · J26          | J24 · J25 (J25 · J26 dans un monde) |
| Présent : tout au rang 20 · sortie          | J26 · J27          | J26 · J27                           |
| Place d'arrivée du pilleur (médiane)        | 5                  | 1                                   |

Sur les quatre mondes du test : 16/16 contre le présent et le récolteur. Mesures de l'atelier :
`rg-avant`, `rg-main`, `rg-b`, `rg-bp` (et `q-bq` de l'agent, identique).

**Ce qu'un joueur en ligne verra.** Quand sa réserve de sucre ou de briques est pleine, un pillage
gagné lui rapporte des protéines au lieu de sucre jeté ; ce qu'il ne peut pas ranger reste chez la
cible. Dans un duel, le défenseur garde ce que l'attaquant n'avait pas la place de prendre.

## 2026-12-16 — Le Grand prédateur sans bonus sur les espèces humaines (ADR 0129)

**L'intention.** Décision du propriétaire, mot pour mot : « non laissons le grand prédateur moins
punitif ». Le bonus de butin du Grand prédateur (+25 %, `wonLootPercent`) ne grandit plus le butin
d'un duel, pris à une autre espèce humaine. Il reste contre les rivaux simulés.

**Le changement.** Une seule règle du moteur : `raidBack` n'appelle `pathWonLoot` que si l'attaque
ne vise pas une espèce humaine. Aucun chiffre de l'équilibrage ne bouge.

**La mesure (Claude, 16/12/2026).** Mêmes 11 saisons par profil que pour l'ADR 0124 (graines 1 à
10 et « r »), puis toutes les paires au tournoi des APEX. Les robots jouent chacun dans leur monde,
contre des rivaux simulés, et ne se battent jamais entre espèces humaines : le code changé ne
s'exécute pas dans leurs saisons. Les saisons figées (`rg-gp`) sont identiques, octet pour octet,
à celles de `rg-bp` (mesure de l'ADR 0124, même moteur : depuis, seuls des textes et des
tutoriels ont changé).

| Le pilleur bat… | avant (rg-bp) | après (rg-gp) |
| --------------- | ------------- | ------------- |
| le présent      | 121/121       | 121/121       |
| le récolteur    | 121/121       | 121/121       |
| le paisible     | 121/121       | 121/121       |

Pilleur APEX 11/11, présent 10/11, récolteur 0/11 dans les deux mesures. Le test des quatre
mondes (`packages/bots/src/tournoi-mondes.test.ts`) reste à 16/16.

**Ce que les robots ne mesurent pas.** L'effet réel se voit en ligne, dans les duels : un Grand
prédateur range 25 % de moins par duel gagné, et le défenseur perd autant qu'avant. Les duels
gardent la branche de chaque camp et le vainqueur (`summary.paths`) ; le butin rangé est dans le
rapport de l'attaquant. Mesures : `research_notes/…/tournoi/mesures/tournoi-rg-gp.md`.

## 2026-12-19 — Les héros, leurs coffres, l'ambre ; cinq tâches par jour (ADR 0135)

**L'intention.** Décisions du propriétaire du 19/12/2026 (ADR 0135) : des héros tirés de coffres
gagnés, cinq tâches par jour avec un coffre chacune et un de plus pour toutes, l'ambre gagnée au
combat pour monter les héros.

**Les changements.**

- `BALANCE.quests.perDay` : 3 → **5** (décision du propriétaire).
- Nouveaux chiffres, tous dans `packages/data/src/heroes.ts` : chances d'un héros entier et parts
  des cellules (Légendaire et Mythique : propriétaire ; le reste : **à valider**), cellules par
  rareté (Commun 10, Peu commun 20, Rare 40, Épique 70 : **à valider** ; Légendaire 100,
  Mythique 500 : propriétaire), force (base, par niveau, par étoile), ambre par niveau, ambre des
  combats, garanti au 100ᵉ coffre (Peu commun 70 %, Rare 25 %, Épique 5 % : **à valider**).
- Bonus propres : ceux de récolte, de butin et de chasse commencent au Rare (mesuré ci-dessous).
- L'ambre selon l'adversaire (**à valider**) : proie 5 ; organisme simulé 15 par pillage gagné, 10 par
  défense, 1 par 5 cellules tuées ; autre espèce humaine 30, 20, 1 par 2 cellules tuées (« plus sur
  les enemies PVP »). Les robots ne se battent qu'entre organismes simulés : leur mesure ne change
  pas.
- Les ordres des héros attendent leur écran (`UNOPENED_ORDERS`, ADR 0077) : en ligne, les coffres
  gagnés s'accumulent ; les robots les ouvrent avec l'aperçu.

**La mesure (Claude, 19/12/2026).** Robot « dix connexions par jour », graine 7 :

| Mesure (`human.test.ts`)                                   | sans héros    | héros, bonus de récolte au Peu commun | héros, bonus de récolte au Rare |
| ---------------------------------------------------------- | ------------- | ------------------------------------- | ------------------------------- |
| connexions à réserve pleine, à partir du jour 10 (≤ 10 %)  | dans le seuil | 22 sur ≈ 180 (hors seuil)             | dans le seuil                   |
| connexions trop pauvres pour lancer quoi que ce soit (≤ 3) | dans le seuil | 5 (hors seuil)                        | dans le seuil                   |

Le robot finit la saison avec une Ammonite niveau 21, 5 étoiles (défense +27 %, réserve +5 %) et
un Tiktaalik niveau 14 (attaque +18 %), après 109 coffres. Tous les tests des robots passent,
aucun seuil n'a bougé. Les espérances de tirage sur une saison sont dans l'ADR 0135.

**Le retrait de l'Emballeur et de l'Estomac**, mesuré mais pas sorti : tout au rang 20 dès le
jour 22 (au lieu de 25 à 27), réserve pleine à 105 connexions sur 180, 9 tests des robots hors
seuil. Le rééquilibrage est l'entrée qui suit : le retrait et lui sortent ensemble (ADR 0135,
partie 6).

## 2026-12-19 — Rééquilibrer après le retrait de l'Emballeur et de l'Estomac (ADR 0135, partie 6)

**L'intention.** Le retrait ne change pas le rythme de la saison. Ces cibles, déjà écrites dans
les tests des robots, restent les mêmes, et aucun seuil ne bouge : le joueur présent a tout au
rang 20 entre les jours 25 et 27 et sort des eaux au plus tard au jour 27 (ADR 0108) ; le grand
pilleur a tout au rang 20 aux jours 24 à 26 et sort aux jours 25 ou 26, parmi les dix premiers
(12A) ; la réserve du joueur présent est pleine à 10 % de ses connexions au plus, à partir du
jour 10 (ADR 0080) ; il est trop pauvre pour lancer quoi que ce soit 3 fois au plus ; le héros
pèse 10 à 25 % de la force d'un APEX ; une traversée de zone coûte 4 à 8 heures de production.

**Pourquoi tout s'emballait.** Mesuré par source de protéines sur la saison du joueur présent
(graine 7, monde 27) : les prédateurs lui donnaient 120 036 protéines avec l'Estomac, et
67 788 sans lui (l'Estomac en ajoutait 10 % par niveau, soit +200 % au rang 20). Sans protéines,
plus de naissances : l'armée tombe de 1 122 à 355 cellules, les pillages ne rapportent plus
(46 792 protéines → 5 310), le sucre s'entasse (réserve pleine à 105 connexions sur 180) et la
puissance s'effondre (rang 34 → 168). En même temps, les deux organites pesaient environ 20 %
des prix de la cellule (960 des 4 730 briques d'amélioration, 340 des 1 726 sucres de départ) :
sans eux, le Noyau a un rang d'avance dès le jour 4, et le pilleur finit trois jours plus tôt.
La récolte des gisements a aussi perdu le bonus de l'Emballeur (sucre récolté : 1 177 659 →
804 252), mais elle ne pèse que 7 % des recettes. La compenser n'a fait que remplir la réserve
de sucre (essayée à ×1,45, retirée).

**Les changements, un par un (`packages/data/src/balance.ts`).**

1. Protéines des prédateurs : 30, 90, 220 → **55, 160, 400** (×1,8). Avec ce seul changement,
   le joueur présent range 121 016 protéines des prédateurs (120 036 avant le retrait), sa
   réserve n'est pleine qu'à 21 connexions sur 180, et une traversée de zone revient à 5,9 h de
   production au lieu de 0,75 h.
2. Prix des rangs 6 à 12 : **165 → 170 %** par rang. Il compense les deux puits de ressources
   disparus : la réserve grandit au même rythme, donc elle contient toujours le prix. Seul, ce
   prix rendait le joueur présent trop pauvre (6 connexions) sans ralentir assez le pilleur
   (jour 23), qui a de quoi payer grâce à ses pillages.
3. Durée des rangs 13 à 20 : **120 → 126 %** par rang. C'est elle qui retient le pilleur. Des
   durées plus longues sur les rangs 6 à 12 (173 %) ne changeaient rien pour lui.

**La mesure (Claude, 19/12/2026).** Robots `simulateHuman`, graine 7, monde 27, place 4 ; les
traversées sur les graines 1 à 3. « Avant » : les héros, avec 14 organites.
« Retrait seul » : l'Emballeur et l'Estomac retirés, sans rien rééquilibrer. « Après » : le
retrait et les trois chiffres ci-dessus.

| Mesure (test)                                                          | Seuil        | Avant                 | Retrait seul           | Après                 |
| ---------------------------------------------------------------------- | ------------ | --------------------- | ---------------------- | --------------------- |
| Présent : tout au rang 20, jour (`human.test.ts`)                      | 25 à 27      | 26                    | 22                     | 26                    |
| Présent : sortie des eaux, jour ; place                                | ≤ 27 ; ≤ 50  | 27 ; 18               | 23 ; 1                 | 27 ; 17               |
| Présent : connexions trop pauvres                                      | ≤ 3          | 3                     | 25                     | 1                     |
| Présent : réserve pleine à l'ouverture, dès le jour 10                 | ≤ 18 / 180   | 18                    | 105                    | 13                    |
| Présent : jours dans les 75 premiers, dès le jour 9                    | ≥ 16 / 19    | 19                    | 9                      | 19                    |
| Présent : cellules filles, moyenne de la dernière semaine              | > 50         | 1 122                 | 355                    | 1 184                 |
| Pilleur : tout au rang 20, jour                                        | 24 à 26      | 24                    | 21                     | 24                    |
| Pilleur : sortie des eaux, jour ; place                                | 25-26 ; ≤ 10 | 25 ; 1                | 22 ; 1                 | 25 ; 1                |
| Récolteur : tout au rang 20                                            | jamais       | jamais                | jour 26                | jamais                |
| Pilleur / récolteur : puissance à la fermeture                         | > 1,25       | 1,49                  | 1,70                   | 1,51                  |
| Héros : part de la force d'un APEX, présent (`tournoi.test.ts`)        | 10 à 25 %    | 23,0                  | 32,8                   | 24,1                  |
| Héros : part, pilleur                                                  | 10 à 25 %    | 17,3                  | 17,3                   | 16,8                  |
| Lignées : le plus de victoires (présent, pilleur, récolteur, paisible) | < 8          | 7 ; 6,5 ; 6,5 ; 7,5   | 7,5 ; 6 ; 7 ; 8        | 7 ; 6 ; 6 ; 7,5       |
| Connexions utiles après tout au rang 20 (présent ; pilleur)            | > 0, toutes  | 19 ; 39               | 0 (*)                  | 20 ; 40               |
| Traversée de zone, sucre, zones 0 à 3 (h) (`deplacements.test.ts`)     | 4 à 8        | 7,6 ; 7,1 ; 6,1 ; 6,6 | 6,6 ; 7,1 ; 1,6 ; 0,75 | 6,7 ; 7,0 ; 7,6 ; 6,6 |
| Traversée de zone, briques (h)                                         | 4 à 8        | 6,1 ; 6,5 ; 5,6 ; 5,3 | 5,3 ; 5,9 ; 5,5 ; 5,1  | 5,3 ; 6,0 ; 5,6 ; 5,3 |

(*) Le test comptait encore les deux organites retirés, qui ne montent plus : « tout au rang
20 » n'arrivait jamais. Les robots et leurs tests comptent maintenant les organites que l'APEX
demande (`APEX_ORGANELLES`) : c'est la même cible, sur les douze organites qui restent. Même
correction pour le jour « tout au rang 20 » de `human.test.ts`, qui sinon restait vide.

**À surveiller.** La part du héros du joueur présent monte à 24,1 % (seuil 25) : un réglage
qui affaiblit encore son armée la ferait sortir. Le récolteur (aucun pillage) est trop pauvre
plus souvent (44 connexions au lieu de 29) : aucun test ne le borne, c'est le prix du choix de
ne pas piller (ADR 0080). Un joueur qui chasse peu les prédateurs perd plus qu'avant : la
compensation passe par leurs protéines, pas par un bonus qui grandit avec la cellule.

## 2026-12-19 — La Limule devient un héros d'attaque (ADR 0139)

**La décision.** Les trois héros Communs étaient des héros de défense : un nouveau joueur n'avait
aucun héros d'attaque avant son premier Peu commun, vers le 70ᵉ coffre (question ouverte de
l'ADR 0135). À la question « A : la Limule devient un héros d'attaque », le propriétaire a répondu
« oui » (19/12/2026, réponse relayée mot pour mot par la session de coordination). Un seul
changement dans `packages/data/src/heroes.ts` : le rôle de la Limule passe de `defense` à
`attack`. Sa rareté, sa force et son bonus propre (−5 % de pertes) ne changent pas.

**La mesure (Claude, 19/12/2026).** Robots `simulateHuman`, graine 7, monde 27, place 4 ; le
présent (`HUMAN_TEN_A_DAY`) et le pilleur (six pillages par jour). Tous les tests des robots
passent (12 fichiers, 121 tests), dont la part du héros dans la force d'un APEX
(`tournoi.test.ts`, 10 à 25 %).

| Mesure                                        | Avant (Limule en défense) | Après (Limule en attaque) |
| --------------------------------------------- | ------------------------- | ------------------------- |
| Présent : premier jour avec un héros offensif | 14 (Tiktaalik)            | 1 (Limule)                |
| Présent : attaque des héros à la fermeture    | +18 % (Tiktaalik)         | +25 % (Limule)            |
| Présent : tout au rang 20, jour               | 26                        | 26                        |
| Pilleur : premier jour avec un héros offensif | 13 (Tiktaalik)            | 1 (Limule)                |
| Pilleur : attaque des héros à la fermeture    | +20 %                     | +27 %                     |
| Pilleur : tout au rang 20, jour               | 24                        | 24                        |

**À surveiller.** Le robot garde la Limule, montée dès le premier jour, plutôt qu'un Peu commun
trouvé plus tard : elle est devenue plus forte que lui. Un joueur humain pourra faire de même.

## 2026-12-19 — Le Légendaire garanti pour qui fait toutes ses tâches (ADR 0139)

**L'intention.** Réponse du propriétaire du 19/12/2026, mot pour mot : « Le légendaire et le
mythique sont des héros que l'on peut obtenir grâce au farming intenses des objectifs quotidiens
et des coffres ». Écrite comme un test des robots (`hero-chances.test.ts`) : qui fait toutes ses
tâches chaque jour (172 coffres) a un Légendaire ou un Mythique à chaque saison, au plus tard le
soir du jour 23 ; qui manque une tâche par jour (118 coffres) en a un dans 3 % des saisons au
plus ; le robot « dix connexions par jour » n'atteint pas le garanti.

**La mesure avant.** 2 000 joueurs, vrais tirages du moteur : qui fait tout a un Légendaire dans
1,3 % des saisons, un Mythique dans 0,4 % (une saison sur quatre-vingts environ, et non une sur
cinq comme le disait la question). Les robots au rythme humain gagnent 104 à 114 coffres sur la
saison (`simulateHuman`, graines 1, 7, 13 ; dix ou quatre connexions par jour, ou six pillages) :
environ 3,5 par jour après le premier jour. Aucun chiffre de `data` seul ne suffit : chances,
cellules et coffres par jour sont ceux du propriétaire, et le garanti du Peu commun se remet à
zéro au premier héros entier non Commun.

**Le changement.** Une règle et deux chiffres : `HEROES.legendaryGuaranteed = { chest: 138,
mythicPercent: 20 }`. Le 138ᵉ coffre ordinaire de la saison (6 × 23) donne un héros entier,
Mythique une fois sur cinq, sinon Légendaire. La règle du moteur est écrite par l'agent
`backend-senior` (`drawChest`, `chestsToLegendary`).

| Fin de saison (27 jours), 2 000 joueurs   | Avant  | Après   |
| ----------------------------------------- | ------ | ------- |
| Toutes les tâches (172) : Légendaire      | 1,3 %  | 81 %    |
| Toutes les tâches : Mythique              | 0,4 %  | 19,8 %  |
| Toutes les tâches : l'un ou l'autre       | 1,6 %  | 100 %   |
| Toutes les tâches : jour où la moitié l'a | jamais | jour 23 |
| Une tâche manquée par jour (118)          | 1,1 %  | 1,1 %   |
| Robot « dix connexions » : coffres        | 109    | 109     |

Les robots au rythme humain ne touchent jamais le 138ᵉ coffre ordinaire : leur saison, la part
du héros dans la force d'un APEX et tous leurs seuils ne changent pas.

**À surveiller.** Un Légendaire au jour 23 pèse sur les quatre derniers jours, au moment de la
course à l'APEX : à mesurer quand les robots sauront faire toutes leurs tâches. Le jour 23 et le
cinquième pour le Mythique restent à valider par le propriétaire.

## 2026-12-19 — Le contenu des coffres : une heure de production et des accélérateurs (mesure, ADR 0139)

**L'intention.** Décisions du propriétaire du 19/12/2026 (ADR 0139, ses mots) : la ressource
d'un coffre vaut au moins une heure de production ; les accélérateurs vont de 1 h à 10 h selon la
rareté du coffre ; la saison dure 27 jours, et finir plus tôt n'est pas un défaut. Rien n'est
changé dans les données : le moteur n'a ni rareté de coffre ni production du Noyau, le chantier
est à part.

**La mesure** (correctif d'essai du moteur, jamais commité). Robots `simulateHuman`, monde 27,
place 4, graines 7 ; 1. Tout au rang 20 : présent 26 ; 27 → 25 ; 26 (ressource seule) → 23 ; 24
(plus un accélérateur par coffre de héros) → 22 ; 23 (accélérateurs selon la rareté, de 1 à 10).
Pilleur : 24 ; 24 → 23 ; 24 → 22 ; 22 → 21 ; 21. Sortie des eaux du présent : 27 ; jamais →
24 ; 25 au plus fort. Accélérateurs dépensés par le présent : 34 → environ 300. Tableau complet
dans l'ADR 0139.

**À surveiller.** Les bornes des tests des robots (présent au rang 20 entre les jours 25 et 27,
pilleur entre 24 et 26) ne tiendront pas : le chantier devra les revoir, avec la phrase du
propriétaire, et mesurer ce qui reste utile après la sortie des eaux.

## 2026-12-19 — Le contenu des coffres écrit : rangs, accélérateurs, Noyau, Légendaire tous les 50 (ADR 0139)

**L'intention.** Les mots du propriétaire du 19/12/2026 (ADR 0139) : « Ils peuvent donner 3
essences de héros par tirage + une ressource aléatoire. [...] Minimum une heure de production du
niveau du noyau. [...] accélérateurs, plus la rareté du coffre augmente plus la quantité
d'accélérateurs fournis augmente. On part de une heure et on peut aller lors des coffres
exceptionnels à 10h. » ; « légendaire assuré au 50 ème », « Tous les 50 » ; « Augmenter les
coffres possibles, exemple 10 quand on monte de niveau notre noyau » ; « les rangs me vont » ;
« Je veux que le jeu finisse en 27 jours et las 23. S'ils finissent plus tôt ils feront juste une
plus grosse armée et tant mieux pour les super actifs pilleurs. » Écrite comme tests des robots
(`hero-chances.test.ts`, `human.test.ts`) : qui fait tout reçoit un Légendaire ou un Mythique
tous les 50 coffres ; le présent finit avant la fin de la saison, sans frein.

**Le changement.** `HEROES.chestRanks` (Courant 70 % / 3 cellules / 1 accélérateur, Rare 20 % /
5 / 3, Précieux 8 % / 7 / 6, Exceptionnel 2 % / 10 / 10), `HEROES.bonusRankPercent` (0, 55, 33,
12 : à valider), `HEROES.nucleusChests: 10`, `HEROES.legendaryGuaranteed: { every: 50,
mythicPercent: 20 }` (au lieu de `chest: 138`), `BALANCE.chests.productionHours: 1`. Règles du
moteur par l'agent `backend-senior`.

**La mesure** (monde 27, place 4, graines 7 ; 1 ; qui fait tout : 400 joueurs, vrais tirages).

| Mesure                                      | Avant       | Après        |
| ------------------------------------------- | ----------- | ------------ |
| Qui fait tout : coffres dans la saison      | 172         | 372          |
| Qui fait tout : Légendaires / Mythiques     | 0,8 / 0,2   | 5,6 / 1,5    |
| Qui fait tout : premier Légendaire, jour    | 23          | 1            |
| Qui fait tout : premier Mythique, jour      | jamais      | 7            |
| Légendaire par les essences seules          | jamais      | jamais       |
| Mythique par les essences seules            | jamais      | jamais       |
| Présent : coffres                           | 109         | 311 ; 303    |
| Présent : accélérateurs dépensés            | 34 ; 34     | 597 ; 617    |
| Présent : tout au rang 20, jour             | 26 ; 27     | 22 ; 23      |
| Présent : sortie des eaux, jour             | 27 ; jamais | 23 ; 24      |
| Présent : connexions à court (sur 270)      | 3 au plus   | 33 ; 48      |
| Pilleur : tout au rang 20 / sortie des eaux | 24 / 25     | 21 ; 20 / 22 |
| Récolteur : tout au rang 20                 | jamais      | 27           |

Essai sans le garder : la ressource à 2 h puis 3 h de production ramène les connexions à court du
présent à 17 ; 27 puis 11 ; 16, et avance la fin d'un à deux jours de plus. Non retenu : « minimum
une heure » est le chiffre du propriétaire.

**À surveiller.** Le premier Légendaire au jour 1 (les cinq premiers niveaux du Noyau donnent 50
coffres le premier jour). Les connexions à court entre les jours 15 et 21. La fusion avec `main`
(ADR 0141) avancera encore la fin : les bornes basses de `human.test.ts` seront à remesurer.

## 2026-12-19 — Le mur du Noyau 2 dans la première session (mesure, aucun chiffre changé)

**L'intention** (demande du propriétaire : « les 20 mins du debut doivent etre fluides »). Un
joueur qui fait ce que l'écran lui montre n'attend jamais plus de 2 à 3 minutes sans chantier
pendant les vingt premières minutes, et voit monter son Noyau. Depuis que les tutos suivent
l'ordre des chapitres, celui du Noyau vient juste après la Fabrique, avant celui de la carte : le
Noyau 2 doit donc s'atteindre avec la seule production de la cellule.

**Pourquoi les robots ne le voyaient pas.** Dans `simulate.ts`, toucher la cellule compte comme
« faire quelque chose », même quand l'ATP ne sert à rien : le joueur appliqué n'est jamais
« bloqué », il touche. Le nouveau robot `first-session.ts` suit le prochain pas de l'écran
(recopié de `packages/client/src/game/slideSteps.ts`), reçoit les récompenses des tutos qu'il
fait, et mesure le temps sans chantier.

**La mesure (Claude, 19/12/2026)**, huit mondes (graines 1 à 8), deux touchers par seconde
quand l'ATP manque au Noyau :

| Mesure                                                   | Sans récolte | Avec récoltes (lieux proches) |
| -------------------------------------------------------- | ------------ | ----------------------------- |
| Fabrique bâtie                                           | 5,3 min      | 5,9 min                       |
| En réserve à ce moment (ATP ; lipides)                   | 58 ; 10      | 58 à 118 ; 30 à 60 (2 mondes) |
| Chantier du Noyau 2                                      | après 40 min | 21,9 à 33,2 min               |
| Plus longue période sans chantier (20 premières minutes) | 770 s        | 362 à 595 s                   |
| Plus longue période sans chantier ni filament dehors     | 770 s        | 90 à 120 s                    |

Le Noyau 2 coûte 320 ATP et 600 lipides ; la Fabrique en produit 15 par minute avec la Poche
digestive. Tous les autres organites attendent le Noyau.

**Ce qui a été essayé dans les données, sans rien garder.** Les lipides des débris proches
(×2 à ×6), ceux de tous les lieux (×2 à ×5), l'ATP des amas (×2, ×3), le repos du lieu proche
(120 → 30 s), les coffres de quête (×3) : au mieux le Noyau 2 vers la 11e à 16e minute, et
seulement en récoltant ; sans récolte, rien ne change. Baisser le prix de base du Noyau
(`upgradeBricks`) le rendrait moins cher à tous ses rangs, du 6 au 20 compris : interdit par la
demande (les prix des rangs 6 à 12 seront traités à part). Grossir les récompenses des tutos va
contre « doonons de faibles récompenses » (ADR 0070).

**La règle qu'il faudrait (moteur, pas encore écrite)** : le rang 2 du Noyau a son propre prix,
120 ATP et 40 lipides, et les rangs 3 et 4 rejoignent en progression régulière le prix
d'aujourd'hui du rang 5 (1 310 ATP, 2 457 lipides). Rien ne change à partir du rang 5. Imitée
dans le robot (prix posés rang par rang) :

| Mesure (huit mondes)                                     | Sans récolte | Avec récoltes   |
| -------------------------------------------------------- | ------------ | --------------- |
| Chantier du Noyau 2                                      | 9,3 min      | 6,0 à 7,1 min   |
| Chantier du Noyau 3                                      | 22,8 min     | 17,4 à 19,6 min |
| Plus longue période sans chantier (20 premières minutes) | 137 s        | 83 à 146 s      |
| Plus longue période sans chantier ni filament dehors     | 137 s        | 32 à 116 s      |

## 2026-12-19 — Le premier rang du Noyau a son prix (ADR 0140)

**L'intention** (demande du propriétaire : « les 20 mins du debut doivent etre fluides »). La
règle relevée dans l'entrée précédente est écrite dans le moteur (`levelCost`,
`packages/core/src/stats.ts` et `nucleus-price.ts`) : le rang 2 du Noyau coûte
`nucleusRule.firstRank` (120 ATP, 40 lipides) ; les rangs 3 et 4 rejoignent en progression
régulière le prix du rang `nucleusRule.regularFromRank` (5), qui ne change pas, pas plus que ceux
d'après. Dans le dépôt, le robot de la première session lit déjà le prix par `levelCost` :
l'imitation de la mesure précédente n'y est pas restée.

**Les prix (sans bonus) et les durées des chantiers du Noyau.**

| Rang | Avant (ATP ; lipides) | Après (ATP ; lipides) | Durée du chantier                 |
| ---- | --------------------- | --------------------- | --------------------------------- |
| 2    | 320 ; 600             | 120 ; 40              | 4 min 30 s (270 s)                |
| 3    | 512 ; 960             | 266 ; 157             | 6 min 37 s (405 s, −2 % du Noyau) |
| 4    | 819 ; 1 536           | 590 ; 622             | 9 min 43 s (607 s, −4 % du Noyau) |
| 5    | 1 311 ; 2 458         | inchangé              | inchangée                         |

Les durées ne changent pas. Celle du Noyau 2 dépasse les 2 à 3 minutes visées pour une attente :
la cellule a un chantier, mais sans file (palier 4) le joueur ne peut rien lancer d'autre pendant
4 min 30 s. Non changée ici, à regarder avec le reste des robots.

**La première session (Claude, 19/12/2026)**, `playFirstSession`, huit mondes (graines 1 à 8),
deux touchers par seconde quand l'ATP manque au Noyau, 40 minutes jouées :

| Mesure                                                   | Sans récolte, avant | Sans récolte, après | Avec récoltes, avant | Avec récoltes, après |
| -------------------------------------------------------- | ------------------- | ------------------- | -------------------- | -------------------- |
| Chantier du Noyau 2                                      | après 40 min        | 9,3 min             | 21,9 à 33,2 min      | 6,0 à 7,1 min        |
| Chantier du Noyau 3                                      | après 40 min        | 22,8 min            | après 40 min         | 17,4 à 19,6 min      |
| Plus longue période sans chantier (20 premières minutes) | 770 s               | 137 s               | 362 à 595 s          | 83 à 146 s           |
| Plus longue période sans chantier ni filament dehors     | 770 s               | 137 s               | 90 à 120 s           | 32 à 116 s           |

Les mesures « après » sont celles qu'annonçait l'imitation de l'entrée précédente. La cible
nouvelle de `first-session.test.ts` (sans récolte : 180 s au plus sans chantier, Noyau 2 dans
les dix premières minutes) échouait avant la règle (770 s) et passe après.

**La saison au rythme humain** (`simulateHuman`, l'assidu `HUMAN_TEN_A_DAY`, cinq graines :
7/27/4, 1/10/4, 2/17/10, 3/24/25, 4/31/60). Le joueur assidu a déjà le Noyau 6 le soir du
premier jour : les trois rangs moins chers ne pèsent presque rien sur sa saison.

| Mesure                        | Avant                                      | Après                                      |
| ----------------------------- | ------------------------------------------ | ------------------------------------------ |
| Tout au rang 20, jour         | 26 ; 27 ; 27 ; 26 ; 26                     | 26 ; 27 ; 27 ; 26 ; 26                     |
| Sortie des eaux, jour         | 27 ; jamais ; jamais ; jamais ; 27         | 27 ; jamais ; jamais ; jamais ; 27         |
| Noyau le soir des jours 1 à 5 | 6, 7, 8, 9, 9 (les cinq)                   | 6, 7, 8, 9, 9 (les cinq)                   |
| Puissance à la fermeture      | 48 725 ; 90 745 ; 96 390 ; 97 180 ; 62 820 | 48 725 ; 90 745 ; 96 390 ; 97 180 ; 58 765 |
| Rang à la fermeture           | 45 ; 9 ; 5 ; 7 ; 20                        | 45 ; 9 ; 5 ; 7 ; 24                        |

Quatre saisons sur cinq sont identiques. Sur la cinquième (graine 4), les jours ne bougent pas ;
la puissance de fermeture baisse de 6 % (rang 20 → 24), sans doute parce que quelques
ressources gardées au premier jour changent l'ordre de ses choix suivants (combats,
naissances) ; aucune tendance (moyenne des cinq : 79 172 → 78 361, −1 %).

**Deux cibles des robots tombent : à trancher, aucun seuil touché.**

1. `cibles.test.ts`, palier 4 : « un joueur appliqué envoie sa première chasse moins de 5
   minutes après l'ouverture » (et « il gagne sa première chasse dans la foulée », 8 minutes).
   Le joueur appliqué de `simulate.ts` ouvre le palier 4 à 417 s. Avant, il chassait 150 s
   après (graine 1) ; après, 244 à 489 s selon la graine (6 graines sur 8 au-delà de 300 s). La cause :
   avant, le mur du Noyau 2 lui faisait garder ses lipides, et la Pouponnière (40 lipides)
   partait dès l'ouverture. Maintenant, il lance le Noyau 2 (40 lipides, 4 min 30 s) une
   trentaine de secondes avant l'ouverture, puis le niveau 2 ouvert de ses organites prend
   ses lipides ; la Pouponnière attend. Essayé sans rien garder : chantier du Noyau 2 à 90 s
   (première chasse 244 à 326 s après l'ouverture), Noyau 2 à 10 ou 20 lipides (244 à
   476 s), robot qui ne bâtit rien d'autre avant la Pouponnière (199 à 401 s). Aucun ne
   suffit seul. Un vrai joueur qui suit le prochain pas ferait sans doute de même : la transition vers
   la chasse est à revoir avec l'équilibrage.
2. `tournoi.test.ts` : « à armée égale, aucune lignée ne gagne toutes ses rencontres ». Le
   joueur paisible (deux connexions de dix minutes par jour) finit avec une autre armée
   (graine 7) : la première lignée gagne 8 rencontres sur 8 au lieu de 7,5 (seuil : moins
   de 8). La cible était déjà au bord (7,5 avant) ; un petit changement du début de saison
   suffit à la faire passer.

## 2026-12-19 — Après le premier rang du Noyau : la première chasse et les lignées du tournoi

Deux cibles des robots tombaient avec l'ADR 0140, sans qu'aucun seuil ait été touché.

**La première chasse du joueur appliqué** (`cibles.test.ts` : envoyée moins de 5 minutes après
l'ouverture du palier 4, gagnée en moins de 8). La cause, suivie ordre par ordre (graine 1) : le
Noyau 2, devenu payable, part à 387 s, juste avant le palier 4 (417 s). Son chantier dure 270 s
et occupe la cellule jusqu'à 657 s. La Pouponnière attend derrière, et le Plasmide, payable
quand elle ne l'était pas encore, passe devant elle dans la file : Pouponnière bâtie à 834 s,
première chasse à 893 s.

1. **Le robot bâtit la Pouponnière avant tout autre organite au palier 4**
   (`packages/bots/src/simulate.ts`). Il gardait déjà de quoi la construire pour ses
   améliorations ; il ne bâtit plus le Plasmide avant elle. C'est une stratégie du joueur
   appliqué (`savingForNursery`), pas l'imitation de l'écran : le prochain pas montre
   l'organite payable le plus bas, puis l'ordre de la table ; quand seul le Plasmide est
   payable, il montre le Plasmide.
2. **Ce qui reste : le chantier du Noyau 2.** Tant qu'il dure 270 s, la Pouponnière ne peut pas
   partir avant sa fin. Imité dans le robot (durée posée à 90 s, comme un organite du début), la
   cible passe sur les huit graines. C'est une règle du moteur, pas une donnée : la durée de base
   du Noyau sert aussi à ses rangs 6 à 20. Proposée, pas écrite (voir l'ADR 0140).

| Première chasse, s après l'ouverture du palier 4 (graines 1 à 8) | Envoyée (< 300) | Gagnée (< 480) |
| ---------------------------------------------------------------- | --------------- | -------------- |
| Avant l'ADR 0140                                                 | 150 à 244       | 218 à 312      |
| Avec l'ADR 0140                                                  | 244 à 489       | 312 à 557      |
| + Pouponnière d'abord (ce changement)                            | 199 à 401       | 267 à 469      |
| + Noyau 2 en 90 s (imité, pas écrit)                             | 195 à 248       | 263 à 316      |

Une Pouponnière sans lipides (40 → 0) ne change rien tant que le chantier du Noyau 2 la bloque :
essayée, retirée.

**Les lignées du tournoi** (`tournoi.test.ts` : à armée égale, aucune lignée ne gagne ses
8 rencontres). Avec le joueur paisible, le Tyrannosaure les gagnait toutes. La cause : toutes les
lignées ont la même valeur, un point de défense comptant 3,5 points d'attaque, parce qu'une armée
d'APEX frappait environ 3,5 fois plus fort qu'elle ne tenait. Mesuré aujourd'hui, avec le
héros, sur les quatre armées des robots : 3,78 (grand pilleur), 2,95 (présent), 3,41
(récolteur), 2,47 (paisible), en moyenne 3,15. La défense des lignées était surpayée en attaque :
l'Ankylosaure ne gagnait aucune rencontre, avec aucune armée.

3. **Un point de défense vaut 3 points d'attaque** (`TOURNAMENT.defenseWeightPercent` : 350 →
   300, `packages/data/src/tournament.ts`). Chaque lignée garde sa défense ; son attaque est
   recalculée pour que toutes vaillent toujours 230 : Tyrannosaure 167 → 176, Dromaeosaure
   132 → 146, Brachiosaure et Stégosaure 55 → 80, Tricératops 104 → 122, Ankylosaure 20 → 50,
   Parasaurolophus 76 → 98, Ptérosaure 90 → 110, Premier oiseau 125 → 140.

| Victoires par lignée (Ty, Dr, Br, Tr, An, St, Pa, Pt, Po) | Défense = 3,5 attaques            | Défense = 3 attaques            |
| --------------------------------------------------------- | --------------------------------- | ------------------------------- |
| Grand pilleur                                             | 3,5 6 3 4,5 0 3 5 6 5 (max 6)     | 0 2 5 5 4,5 5 6 5 3,5 (max 6)   |
| Présent                                                   | 5 7 1,5 6 0 1,5 3 5 7 (max 7)     | 1 5,5 4 6,5 0 4 5 5,5 4,5 (6,5) |
| Récolteur                                                 | 3 6 2,5 5,5 0 2,5 5 5,5 6 (6)     | 0 2 5,5 5 2,5 5,5 5,5 6 4 (6)   |
| Paisible                                                  | 8 6,5 1,5 5,5 0 1,5 3,5 3,5 6 (8) | 4 7 1,5 6 0 1,5 4,5 4,5 7 (7)   |

Aussi essayés : 2, 2,5, 4 et 4,5 (une lignée à 8 avec au moins une armée, sauf 2,5 qui frôle
7,5) ; une valeur de 210 ou 250 au lieu de 230 (max 7). Les six tests du tournoi et les deux du
tournoi des mondes passent avec 3.

## 2026-12-19 — Le premier rang du Noyau a sa durée (ADR 0140)

**L'intention.** Écrire la durée proposée dans l'entrée précédente : le chantier du Noyau 2 dure
90 s (`nucleusRule.firstRank.seconds`), comme un organite du début, au lieu de 270 s. Rien ne
change à partir du rang 5. Lue par `levelDuration` (`packages/core/src/stats.ts`), calculée par
`earlyNucleusDuration` (`packages/core/src/nucleus-price.ts`).

**Les rangs 3 et 4 : deux formes mesurées (Claude, 19/12/2026).** A : rang 2 à 90 s, rangs 3 et
4 inchangés. B : rangs 3 et 4 en progression régulière de 90 s jusqu'au rang 5, comme le prix.

| Durée du chantier du Noyau (sans bonus) | Avant       | A          | B (retenue) |
| --------------------------------------- | ----------- | ---------- | ----------- |
| Rang 2                                  | 4 min 30 s  | 1 min 30 s | 1 min 30 s  |
| Rang 3                                  | 6 min 45 s  | 6 min 45 s | 3 min 14 s  |
| Rang 4                                  | 10 min 7 s  | 10 min 7 s | 7 min 1 s   |
| Rang 5                                  | 15 min 11 s | inchangée  | inchangée   |

| Mesure (robots)                                                      | A                               | B                  |
| -------------------------------------------------------------------- | ------------------------------- | ------------------ |
| Première chasse envoyée, s après l'ouverture du palier 4 (8 graines) | 195 à 248                       | 195 à 248          |
| Première chasse gagnée, s après l'ouverture                          | 263 à 316                       | 263 à 316          |
| Première session sans récolte : plus longue attente sans chantier    | 137 s                           | 137 s              |
| Première session sans récolte : Noyau 2 ; Noyau 3                    | 9,3 min ; 22,7 min              | 9,3 min ; 22,7 min |
| Avec récoltes : plus longue attente sans chantier                    | 107 à 200 s                     | 107 à 200 s        |
| Avec récoltes : sans chantier ni filament dehors                     | 32 à 117 s                      | 32 à 117 s         |
| Avec récoltes : Noyau 2 ; Noyau 3                                    | 6,0 à 7,1 min ; 15,3 à 18,8 min | identique          |
| Saison assidue, 5 graines : tout au rang 20 ; sortie des eaux        | inchangés                       | inchangés          |
| Saison assidue : puissance à la fermeture (graine 7 ; graine 4)      | 48 712 ; 58 825                 | 48 725 ; 58 825    |

Les deux formes donnent les mêmes mesures : les rangs 3 et 4 arrivent trop tard pour peser sur
la première session et sur la première chasse. B est retenue : la même règle que pour le prix,
sans chiffre de plus, et sans saut (90 s puis 405 s, ×4,5). Le Noyau 3 se bâtit en 3 min 14 s au
lieu de 6 min 45 s.

**À surveiller.** Avec ses récoltes, le joueur de la première session reste jusqu'à 200 s sans
chantier (83 à 146 s avec la seule règle du prix) : son Noyau 2 finit plus tôt, puis il attend
de quoi payer la suite. Son filament est dehors pendant ce temps (jamais plus de 117 s sans
chantier ni filament, cible 180). La saison, elle, ne bouge pas : sur la graine 4, la puissance à
la fermeture reste à 58 825 (58 765 avec la seule règle du prix ; 62 820 avant l'ADR 0140).

## 2026-12-19 — L'essai des cinq saisons : trois réglages (ADR 0141)

**Les intentions.** Décisions du propriétaire sur le rapport de l'essai des cinq saisons (citées
dans l'ADR 0141).

1. Les rangs 6 à 12 ne retiennent plus la fin de saison : le joueur qui vient quatre fois par
   jour sort des eaux avant la fermeture.
2. La réserve tient une nuit (6 à 8 heures de production) pendant les dix premiers jours :
   moins de retours à réserve pleine, rien de perdu le jour 11.
3. Deux recherches un peu plus fortes, « pas trop juste pour ré équilibrer » : moins de
   connexions des jours 11 à 24 où l'on attend l'ATP, sans rendre le pillage inutile.

**Les changements.** `higherRanks.costGrowthPercent` 170 → 165 ; nouvelle règle
`startReserve = { lastDay: 10, hours: 7 }` (réserve ordinaire + 7 h de production, jusqu'au
jour 10) ; Enzymes +5 → **+6 %** par niveau ; Sobriété −2 → **−3 %** par niveau.

**Comment c'est mesuré.** Robots `simulateHuman`, les cinq mondes du rapport du matin (graines 1 à
5 ; mondes 11, 22, 33, 44, 55 ; places 3, 7, 12, 20, 31), saison entière. Assidu : 10 connexions
de 5 min par jour, 2 pillages ; quatre fois : 4 connexions de 5 min, 1 pillage ; débutant :
3 connexions de 4 min, aucun pillage. Chaque chiffre est changé en mémoire, seul puis avec les
autres (script de l'atelier, hors dépôt). « Avant » est `main` 66eddf70 (avec le début fluide de
l'ADR 0140). « Pleine » : l'ATP ou les lipides à 95 % ou plus à l'ouverture d'une connexion ;
« depuis » : la moyenne, sur ces connexions-là, du temps passé réserve pleine. « Sans
chantier » : aucune construction ni recherche lancée pendant la connexion.

| Rythme   | Variante          | Tout au rang 20 (jour, 5 mondes) | APEX         | Pleine au retour J1-10 ; depuis | Sans chantier J11-24 | Morts de faim (saisons) |
| -------- | ----------------- | -------------------------------- | ------------ | ------------------------------- | -------------------- | ----------------------- |
| assidu   | avant             | 27, 27, 27, 26, 26               | 2/5 (J27)    | 67 % ; 1 h 43                   | 52 %                 | 752 (5/5)               |
| assidu   | prix seul         | 24, 25, 24, 24, 24               | 5/5 (J25-26) | 74 % ; 1 h 44                   | 51 %                 | 780 (5/5)               |
| assidu   | réserve seule     | 27, 26, 27, 26, 25               | 3/5 (J26-27) | 49 % ; 2 h 01                   | 55 %                 | 689 (5/5)               |
| assidu   | recherches seules | 27, 26, 26, 26, 26               | 4/5 (J27)    | 68 % ; 1 h 43                   | 52 %                 | 1 132 (5/5)             |
| assidu   | les trois         | 23, 23, 23, 23, 23               | 5/5 (J24-25) | 56 % ; 1 h 56                   | 51 %                 | 1 096 (5/5)             |
| quatre   | avant             | jamais                           | 0/5          | 83 % ; 4 h 32                   | 0 %                  | 158 (2/5)               |
| quatre   | prix seul         | 27, 25, 26, 27, 26               | 2/5 (J26-27) | 87 % ; 4 h 36                   | 0 %                  | 306 (3/5)               |
| quatre   | réserve seule     | jamais                           | 0/5          | 71 % ; 4 h 37                   | 0 %                  | 247 (3/5)               |
| quatre   | recherches seules | jamais                           | 0/5          | 83 % ; 4 h 32                   | 0 %                  | 0 (0/5)                 |
| quatre   | les trois         | 26, 25, 26, 26, 25               | 5/5 (J26-27) | 76 % ; 4 h 42                   | 0 %                  | 91 (1/5)                |
| débutant | avant             | jamais                           | 0/5          | 87 % ; 6 h 04                   | 0 %                  | 168 (2/5)               |
| débutant | prix seul         | jamais                           | 0/5          | 88 % ; 6 h 10                   | 0 %                  | 86 (1/5)                |
| débutant | réserve seule     | jamais                           | 0/5          | 81 % ; 5 h 39                   | 0 %                  | 235 (2/5)               |
| débutant | recherches seules | jamais                           | 0/5          | 87 % ; 6 h 04                   | 0 %                  | 144 (2/5)               |
| débutant | les trois         | 27 dans 3 mondes                 | 0/5          | 87 % ; 5 h 46                   | 0 %                  | 235 (2/5)               |

Les connexions sans chantier des jours 11 à 24, pour l'assidu, décomposées :

| Connexions des jours 11 à 24 (assidu) | Avant | Les trois |
| ------------------------------------- | ----- | --------- |
| sans chantier                         | 52 %  | 51 %      |
| dont : file des chantiers pleine      | 13 %  | 21 %      |
| dont : tout est déjà au rang 20       | 0 %   | 6 %       |
| dont : attente d'ATP ou du Noyau      | 39 %  | 24 %      |
| refus faute d'ATP pour un chantier    | 33 %  | 9 %       |

Le jour 11, quand la réserve rétrécit : à la première connexion, le stock dépasse le nouveau
plafond de 4,3 heures de production au plus (quatre fois par jour), 3,8 heures (débutant),
jamais chez l'assidu. Il est gardé ; la production de cette ressource attend qu'il soit dépensé.

Le monde des tests (`human.test.ts` : graine 7, monde 27, place 4) :

| Robot                   | Avant : rang 20 ; APEX ; puissance | Les trois : rang 20 ; APEX ; puissance |
| ----------------------- | ---------------------------------- | -------------------------------------- |
| présent (10/j)          | J26 ; J27 ; 48 725                 | J23 ; J25 (1ᵉʳ) ; 94 855               |
| grand pilleur (6 pill.) | J24 ; J25 ; 102 515                | J22 ; J24 (1ᵉʳ) ; 124 342              |
| récolteur (0 pill.)     | jamais ; jamais ; 67 895           | jamais ; jamais ; 96 452               |
| quatre fois par jour    | —                                  | J25 ; J26 (7ᵉ) ; 51 680                |

**Les formes écartées.**

- Réserve de départ en « au moins 7 heures de production » (le plus grand des deux) au lieu de
  « 7 heures en plus » : la Vacuole sans effet visible sur l'ATP pendant presque dix jours, et
  la réserve pleine au retour à 60 % (assidu) au lieu de 49 %. Six et huit heures, mesurées
  dans cette forme-là : pleine au retour à 61 % et 58 % (assidu), le reste à un ou deux points
  près ; sept est le milieu de la demande.
- Enzymes +7 % ou +8 %, Sobriété −4 % : l'assidu passe premier du classement dans les cinq
  mondes avec +8 % et −4 % ; trop fort pour « pas trop ».
- Garder les dates de l'ADR 0108 en allongeant les rangs 13 à 20 (126 → 130 %) : présent J25,
  sortie J26 ; grand pilleur J24, sortie J25 ; mais le joueur qui vient quatre fois par jour ne
  sort plus (0/5) et la réserve du présent est pleine à 24 connexions sur 180 dès le jour 10
  (cible 18). C'est l'autre voie de l'arbitrage demandé au propriétaire (ADR 0141).

**Ce qui n'est pas atteint.**

- Les connexions sans chantier des jours 11 à 24 ne baissent pas pour l'assidu (52 % → 51 %) :
  l'attente d'ATP baisse nettement (39 % → 24 %), mais la file pleine et la cellule finie
  prennent sa place. Le robot donne 85 % de sa production à son armée : l'ATP gagné fait naître
  plus de cellules filles.
- Le retour à réserve pleine des jours 1 à 10 baisse peu chez le débutant (87 % → 87 %) : il
  n'a rien à acheter entre deux connexions, quelle que soit la taille de la réserve.
- La cible de `human.test.ts` « sortie au plus tard le jour 27, aucune cellule morte de faim »,
  essayée sur les cinq mondes : la sortie passe (5/5), pas la faim (l'assidu perd des cellules
  dans les cinq saisons, autour de la crise du jour 19). Le test reste sur un seul monde.

**À surveiller.** L'écart de puissance entre le grand pilleur et le récolteur se resserre (1,29
au lieu de 1,51 ; le test demande plus de 1,25). Les dates des tests de l'ADR 0108 sont mises aux
dates mesurées ; le propriétaire devait trancher (ADR 0141).

**Sa réponse, le 19/12/2026 :** « Garde le jour 23 ». Puis : « Je veux que le jeu finisse en 27
jours et las 23. S'ils finissent plus tôt ils feront juste une plus grosse armée et tant mieux
pour les super actifs pilleurs. » (« las » se lit « pas » : lecture de la session de coordination.) La voie des rangs 13 à 20 allongés est
donc écartée. Les tests de `human.test.ts` sont centrés sur ce choix : tout au rang 20 aux jours
22 à 24 pour le présent, 21 à 23 pour le grand pilleur (avec les chiffres d'avant : jours 26 et
24, les deux tests échouent). Les organismes simulés gardent leur premier jour de sortie (jour 26) : ils sortent après les meilleurs joueurs.

## 2026-12-19 — Les recherches, grand poste de dépense ; le plafond du héros (ADR 0145)

**L'intention** (propriétaire, 19/12/2026 : « mettons les plus cher avec toutes les ressources
nécessaires », « Mettons 2h alors », « le héros ne dépasse pas les 25% de la puissance de notre
armée sans l'APEX »). Le joueur présent finit ses organites autour du jour 23, pas au jour 19 ;
les recherches absorbent ce que donnent les coffres ; le reste de la saison sert l'armée et les
recherches. On ne freine pas les super-actifs. La part du héros ne dépasse jamais 25 %.

**Les changements, un par un** (graine 7, monde 27 ; graine 1, monde 11 ; présent, grand
pilleur, quatre connexions, récolteur). Avant : la branche après la fusion de `main` (`cb358219`).

| Étape | Changement                                                     | Présent r20 | Pilleur r20 | Quatre r20 | À court (présent) |
| ----- | -------------------------------------------------------------- | ----------- | ----------- | ---------- | ----------------- |
| 0     | avant                                                          | 19 ; 19     | 18 ; 18     | 21 ; 21    | 7 ; 16            |
| 1     | ressource des coffres 1 h → 2 h                                | 18 ; 18     | 18 ; 18     | 20 ; 19    | 3 ; 4             |
| 2     | 20 niveaux, 100/200/2, 600 s, ×1,25 en durée                   | 18 ; 18     | 19 ; 20     | 20 ; 20    | 48 ; 52           |
| 3     | durée ×1,35                                                    | 19 ; 19     | 19 ; 19     | 20 ; 20    | 38 ; 39           |
| 4     | 300/600/3, 1 800 s, ×1,30                                      | 22 ; 23     | 23 ; 22     | 22 ; 21    | 35 ; 51           |
| 5     | trois recherches des héros (+5 %/niveau) et le plafond de 25 % | 22 ; 23     | 23 ; 23     | 20 ; 21    | 26 ; 45           |
| 6     | protéines 3 → 2 (la sortie des eaux attendait une journée)     | 23 ; 24     | 24 ; 22     | 21 ; 22    | —                 |
| 7     | le robot fait naître ses cellules filles avant d'exprimer      | 22 ; 22     | 23 ; 23     | 20 ; 22    | 43 ; 35           |
| 8     | Porteuse 50 → 65 de charge (60 et 70 : une lignée gagne tout)  | 22 ; 23     | 24 ; 22     | 20 ; 20    | 54 ; 38           |

Avec, sans effet sur les dates : armées des organismes simulés relevées des jours 9 à 27
(`ranking.median.troops`, le présent était premier 11 jours sur 19, 0 après) ; traversée de la
zone 0 à 270 briques (4,0 heures de production → six).

**Essayés et écartés.** Durées longues (3 000 s, ×1,30 ; 1 200 s ou 900 s, ×1,40) : les
accélérateurs vont aux recherches, les chantiers vont plus vite, le présent finit au jour 20 et
sa réserve est pleine à 54 à 67 retours sur 180. Prix 500/1 000/4 : présent au jour 23 mais
grand pilleur au jour 24. Sucre des rivaux ×2 ou ×1,36 par jour : le grand pilleur finit au
jour 18 à 21 et le présent au jour 20. Points de puissance par niveau d'évolution 15 → 8 : sans
effet sur le classement (ce sont les armées qui comptent).

**La mesure finale, neuf mondes** : présent J22 à 24 (sortie 23 à 25) ; grand pilleur J22 à 24
(sortie 23 à 25) ; quatre connexions J20 à 21 ; récolteur J24 à 26 ou jamais ; présent à court
25 à 54 connexions sur 270 ; niveaux de recherche en fin 14 à 16 (présent), 15 à 16 (pilleur),
12 à 15 (quatre) ; part du héros 25,0 % au plus ; puissance de fermeture du présent 120 172 et
177 572 (96 532 et 120 197 avant) ; grand pilleur sur récolteur 1,32 (graine 7).

**Ce qui n'est pas atteint.** Le joueur à quatre connexions finit avant le présent (il reçoit les
mêmes coffres et accélérateurs, et paie moins de recherches) ; le grand pilleur ne finit plus un
jour avant le présent ; le présent est à court une connexion sur cinq. Détail et pistes :
ADR 0145.

## 2026-12-20 — La courbe des évolutions (+12 % par niveau) et son calage (ADR 0145)

**L'intention.** « 1.12% par niveau alors » (propriétaire, 20/12/2026) : chaque niveau d'une
évolution rapporte 12 % de plus que le précédent. Le joueur présent garde sa fin vers le jour 23,
le grand pilleur reste devant en puissance, le récolteur finit ses organites.

**Les mesures (neuf mondes).**

| Étape                                   | Présent r20      | Pilleur r20 | Quatre r20 | Récolteur fini | Tests rouges |
| --------------------------------------- | ---------------- | ----------- | ---------- | -------------- | ------------ |
| Courbe calée au niveau 15               | J22-26 (méd. 25) | J22-25      | J22-23     | 2 sur 9        | 2            |
| Calée au niveau 12                      | J22-25           | J22-23      | J21-23     | 8 sur 9        | non mesurés  |
| Calée au niveau 11                      | J21-23           | J21-23      | J20-22     | 7 sur 9        | non mesurés  |
| Calée au niveau 10                      | J21-23           | J21-22      | J20-22     | 9 sur 9        | 7            |
| 12, rangs 13-20 à +27 % → +26 % de prix | J21-24           | J21-23      | J20-22     | 8 sur 9        | non mesurés  |
| 12, rangs 13-20 à +24 % de durée        | J22-23           | J22-24      | J21-22     | 9 sur 9        | 2 (tournoi)  |
| … et Carapace 6 → 5 % (retenu)          | J22-23           | J22-24      | J21-22     | 9 sur 9        | 1 (réserve)  |

Essayés ensuite pour la réserve pleine du monde 27 (26 sur 180, seuil 18) : Réserve à 12 % par
niveau (le pilleur passe sous +25 % de puissance : 19,65 M contre 19,87 M), Porteuses à 66 (réserve
et pillage rouges), à 68 (une lignée gagne tout). Ces trois mesures sur une seule graine
basculaient à la moindre retouche : elles se prennent désormais en médiane sur les huit mondes, aux
mêmes seuils (ADR 0145).

**Retenu.** Calage 12, rangs 13 à 20 à +24 % de durée, Carapace à 5 %. Puissance de fermeture :
présent 191 580, grand pilleur 244 023, quatre connexions 136 110, récolteur 163 808 ; part du
héros 25 % au plus ; recherches atteintes 14,6 (présent), 15,5 (pilleur), 13,5 (quatre).

**Ensuite (même jour).** Médianes des huit mondes : réserve pleine 4,5 sur 180 ; puissance du
pilleur sur le récolteur 150 % (139 à 167) ; rang : les deux premiers dans six mondes, départagés
désormais par la puissance au même seuil. Meilleure lignée avec l'armée du pilleur : 8 sur 8 dans
six mondes (l'ankylosaure). Essais sur les mêmes parties figées, médianes pilleur / présent /
récolteur : 50/60 → 8 / 7 / 7 ; 56/58 → 7,5 / 8 / 7 ; **62/56 → 7 / 7 / 7 (retenu)** ; 68/54 →
7 / 7 / 7 ; 74/52 → 7 / 7 / 7.

## 2026-12-21 — Rangs 13 à 20 de nouveau à ×1,26 après le tirage séparé du rang des coffres (T1-2, ADR 0145)

**L'intention.** Le joueur présent a tout au rang 20 vers le jour 23, à un jour près, dans chaque
monde ; le grand pilleur garde 25 % de puissance de plus que le récolteur ; aucune borne relâchée.
Question posée au propriétaire, mot pour mot (message de la session de coordination, sur la
proposition de l'agent `equilibrage`) : « L'analyse d'équilibrage est terminée. Les 7 tests rouges
ne signalent pas un vrai déséquilibre. […] **La correction proposée tient en deux chiffres de
jeu :** les rangs 13 à 20 passent de ×1,24 à ×1,26. C'est la valeur d'avant la dernière retouche,
un réglage choisi par Claude ; une case de la zone 3 coûte 490 sucres au lieu de 480. Aucune limite
de test ne bouge. Avec ces deux chiffres, tous les tests des robots et des huit mondes passent. »
Sa réponse, 21/12/2026 : « OK, applique le réglage ».

**Le constat.** T1-2 a séparé le tirage du rang des coffres de plus de celui du coffre. La loi
est la même (2 000 graines, coffres d'une saison de présent : 591,8 h d'accélérateurs en moyenne
avant, 592,2 h après ; écart type 30,8 h puis 32,4 h), mais la graine 7 des tests (monde 27 de
`human.test.ts` et monde 77) est passée de 547 h (7e centile) à 640 h (92e centile). Sept tests
d'équilibre ont échoué. Le dernier calage (×1,24) avait été fait sur l'ancien tirage, où sept
mondes sur huit recevaient moins que la moyenne.

**Le changement.** `higherRanks.late.timeGrowthPercent` 124 → 126 (`balance.ts`) ;
`move.perCell[3].sugar` 480 → 490 (`ocean.ts`) : à ×1,26 la traversée de la zone 3 tombait à
3,98 h de production en sucre, sous le plancher de 4 h du test (cible : environ six heures). À
490, la traversée n'a pas été chiffrée ce jour-là (calcul linéaire : environ 4,06 h) ; mesurée
ensuite, avec le cumul des durées de l'entrée suivante : 3,67 h.

**Mesure avant / après** (tirage du commit) :

| Test                                     | ×1,24, prix 480 | ×1,26, prix 490 |
| ---------------------------------------- | --------------- | --------------- |
| `packages/bots/src/human.test.ts`        | 3 échecs        | tout passe      |
| `packages/bots/src/tournoi.test.ts`      | 1 échec         | tout passe      |
| `pnpm test:mondes` (8 mondes + médianes) | 3 échecs        | tout passe      |
| `packages/bots/src/deplacements.test.ts` | passe           | passe           |

| Neuf mondes (médianes des huit)        | ×1,24            | ×1,26 (prix 480) |
| -------------------------------------- | ---------------- | ---------------- |
| Présent : tout au rang 20              | J22,5            | J22,5            |
| Grand pilleur : tout au rang 20        | J22              | J22,5            |
| Présent : connexions à court (sur 270) | 56               | 46,5             |
| Puissance pilleur ÷ récolteur          | 150 %            | 149 %            |
| Réserve pleine au retour               | 4,2 %            | 4,4 %            |
| Monde 27 : présent r20 / à court / p÷r | J21 / 67 / 108 % | J22 / 53 / 129 % |

Autres tirages de la même loi (échecs : tirage du commit, sels 1 à 3) : ×1,24 → 7, 5, 6, 2 ;
×1,25 → 2, 7, 6, 6 ; ×1,26 → 0, 2, 2, 2. Rejetés aussi : recherches ×1,31 (4 échecs) et ×1,32
(6) ; ×1,26 sans toucher à la zone 3 (`deplacements.test.ts` rouge).

**Ce qui reste.** Les bornes les plus fragiles du monde 27 (pilleur ÷ récolteur, connexions à
court, une lignée à 8 sur 8) échouent avec certains autres tirages ; la graine 7 sert à deux
mondes. Deux questions pour plus tard au propriétaire (ADR 0145, complément du 21/12/2026).

## 2026-12-21 — Le plafond du prix des recherches, les durées qui se multiplient, la zone 3 à 550 (ADR 0145)

Accord du propriétaire, 21/12/2026, aux questions 5 et 6 de la revue : « 1.2.3.4.5.6. ok pour tes
recommandations. » (texte des questions : ADR 0145, complément « Les décisions du 21/12/2026 sur
l'équilibrage »).

**Intention.** Que le niveau 20 d'une recherche tienne dans la réserve sans l'évolution Réserve ;
que chaque niveau d'une réduction de durée garde un effet.

**Le changement.**

- `research.maxPrice: 839 000` (`balance.ts`) : aucune ressource d'un niveau ne coûte plus que la
  réserve de la Vacuole 20 au Noyau 20 sans autre bonus (839 386). Seules les briques des niveaux
  19 (886 735) et 20 (1 330 102) baissent. Rejeté : le prix de base des briques à 375 (le présent
  finit au jour 20, quatre échecs dans `human.test.ts`).
- Chantiers, naissances et trajets se multiplient comme l'entretien (`stats.ts`, `COMPOUNDED`) ;
  le plancher de −75 % reste.
- `move.perCell[3].sugar` **490 → 550** (`ocean.ts`) : avec le cumul, la traversée de la zone 3
  tombait à 3,67 h de production en sucre, sous le plancher de 4 h du test (cible : environ six
  heures). Choix de Claude, à valider.

**Mesure avant / après** (médiane des graines 1 à 3, monde 27, méthode de `deplacements.test.ts`,
heures de production pour traverser une zone, sucre ; briques) :

| Zone | Avant (calcul à 490) | Après, prix 490 | Après, prix 550 |
| ---- | -------------------- | --------------- | --------------- |
| 0    | non relevé           | 5,10 ; 6,24     | 5,10 ; 6,24     |
| 1    | non relevé           | 5,30 ; 4,54     | 5,30 ; 4,54     |
| 2    | non relevé           | 4,79 ; 4,74     | 4,79 ; 4,74     |
| 3    | ≈ 4,06 ; non relevé  | 3,67 ; 4,31     | 4,12 ; 4,31     |

| Test                                     | Avant      | Plafond + cumul + 550 |
| ---------------------------------------- | ---------- | --------------------- |
| `packages/bots/src/human.test.ts`        | tout passe | tout passe (27)       |
| `packages/bots/src/tournoi.test.ts`      | tout passe | tout passe (6)        |
| `packages/bots/src/deplacements.test.ts` | passe      | passe (rouge à 490)   |
| `pnpm test:mondes` (8 mondes + médianes) | tout passe | 27 sur 28             |

**Ce qui reste.** Monde 88 : le joueur présent a tout au rang 20 au jour 25 (borne : 24). Le cumul
en est la cause (sans lui, le monde passe ; sans le plafond, non). Rangs 13 à 20 à ×1,25 essayés :
monde 88 toujours au jour 25, monde 77 au jour 21 (borne : 22). Calage à reprendre par l'agent
`equilibrage`, sans relâcher de borne. Courant porteur reste sans effet quand les Cils sont au
rang 20 : question au propriétaire (ADR 0145, « Ce qui reste à dire au propriétaire »).

## 2026-12-21 — Courant porteur au-delà du plancher, la zone 3 à 550 validée, le monde 88 (ADR 0145)

Décision du propriétaire, 21/12/2026, sur les deux questions citées dans l'ADR 0145 (complément
« Courant porteur au-delà de la limite, la zone 3 à 550 ») : « Ok pour 550 sucres et Courant
porteur au-delà de la limite ».

**Intention.** Avec les Cils au rang 20, chaque niveau de Courant porteur raccourcit encore une
récolte et un pillage d'un joueur qui a un héros de mouvement ; un trajet n'est jamais
instantané. Le prix de la zone 3 reste à 550 sucres.

**Le changement.**

- La part des héros sur les trajets s'applique après le plancher de −75 %, avec son plancher à
  elle : `HEROES.movementFloorPercent: -90` (nouveau, `heroes.ts`). Chiffre de l'agent
  `equilibrage`, à valider : sous le −85 % d'un Ichtyosaure au plus haut avec Courant porteur 20.
  Un trajet garde au moins 2,5 % de sa durée.
- `move.perCell[3].sugar: 550` : inchangé, validé.

**Mesure avant / après** (critère T1-64 : Noyau et Cils 20, Nage rapide 12, Ichtyosaure niveau
30, cinq étoiles, sans repas) :

| Courant porteur            | Part du héros | Avant : récolte et pillage | Après                       |
| -------------------------- | ------------- | -------------------------- | --------------------------- |
| 0 → 20                     | −30 % → −85 % | aussi longs (au plancher)  | plus courts                 |
| niveaux qui raccourcissent | —             | 0 sur 20                   | 19 sur 20 (pas le niveau 3) |

Les saisons des robots (huit mondes, présent, grand pilleur, quatre connexions, récolteur) sont
**identiques jour pour jour** avant et après : aucun robot ne place de héros de mouvement.

| Huit mondes (médianes)              | Avant | Après |
| ----------------------------------- | ----- | ----- |
| Présent : tout au rang 20           | J22,5 | J22,5 |
| Grand pilleur : tout au rang 20     | J22,5 | J22,5 |
| Quatre connexions : tout au rang 20 | J22   | J22   |
| Récolteur : tout au rang 20         | J26,5 | J26,5 |
| Puissance pilleur ÷ récolteur       | 153 % | 153 % |

`pnpm test:mondes` : 27 sur 28, comme avant (le monde 88).

**Le monde 88, rien n'est appliqué.** Le présent y finit au jour 25 (borne 24) : son Noyau arrive
au rang 20 au jour 23 (jour 19 dans le monde 77), faute de briques, parce que ses protéines
abondantes laissent partir plus de recherches (ADR 0145, complément « le monde 88 »). Quatorze
réglages essayés, un ou deux chiffres à la fois (échecs des fourchettes des huit mondes ; « J » : tout au rang 20,
« sortie » : sortie des eaux) :

| Réglage                            | Médianes présent / pilleur / récolteur | Ce qui échoue                                         |
| ---------------------------------- | -------------------------------------- | ----------------------------------------------------- |
| aucun                              | 22,5 / 22,5 / 26,5                     | 88 présent J25                                        |
| recherches ×1,49 le niveau (prix)  | 23 / 22,5 / 26                         | 77 pilleur sortie J22 ; monde 27 : pilleur pas devant |
| recherches ×1,48 (prix)            | 22,5 / 22 / 25                         | six échecs                                            |
| recherches ×1,51 (prix)            | 23 / 22,5 / 26                         | 55 et 88 présent J25                                  |
| recherches ×1,31 (durée)           | 23 / 22 / 26                           | 77 présent J21, 77 pilleur sortie J22, 88 présent J25 |
| recherches ×1,32 (durée)           | 22,5 / 22,5 / 25                       | 44 récolteur J24 ; monde 27 : pilleur pas devant      |
| recherches ×1,33 (durée)           | 22,5 / 22 / 25                         | 77 pilleur sortie J22 ; monde 27 : trois échecs       |
| recherches ×1,34 (durée)           | 22,5 / 22 / 25                         | quatre échecs                                         |
| prix ×1,49 et durée ×1,32          | 22 / 22 / 25                           | trois échecs                                          |
| recherches à 3 protéines (2)       | 22 / 22 / 26,5                         | 22 présent J21, 22 récolteur J24                      |
| recherches à 570 briques (600)     | 22 / 22 / 26                           | cinq échecs                                           |
| rangs 13 à 20 : prix ×1,26 (×1,27) | 22 / 22 / 25,5                         | cinq échecs                                           |
| recherches 400 sucre, 550 briques  | 22 / 22 / 27                           | 44 et 55 récolteur J24, J23 ; monde 27 : trois échecs |
| recherches 400 sucre, 575 briques  | 22,5 / 22 / 27                         | 66 présent J25, 77 pilleur sortie J22                 |
| recherches 450 sucre, 500 briques  | 22 / 22 / 26                           | trois échecs                                          |

**Ce qui reste.** Aucun réglage d'un seul chiffre ne fait tout passer : les dates bougent d'un
jour d'un monde à l'autre au moindre réglage. Trois réglages proposés au propriétaire (ADR 0145),
recommandé : le prix des recherches à ×1,49, à compléter par un second réglage pour le pilleur.

**Décision du propriétaire, 21/12/2026** (question citée mot pour mot dans l'ADR 0145, complément
« le monde 88 » : (a) recherches ×1,49, (b) recherches plus longues, (c) 400 sucres et 550
briques, (d) ne rien changer et accepter qu'un monde sur huit finisse au jour 25 ; recommandé :
(d)). Sa réponse : « D ». Aucun chiffre ne change. La borne des huit mondes pour le joueur présent
devient : jour 24 au plus tard dans sept mondes au moins, un monde au plus au jour 25, jamais
après (`packages/bots/mondes/saison.ts`, `packages/bots/mondes/equilibre.test.ts`). Le monde 27
de `pnpm check` garde jour 22 à 24.

**Décision du propriétaire, 21/12/2026, sur le −90 % et le niveau 3 de Courant porteur** (question
citée mot pour mot dans l'ADR 0145). Sa réponse : « 1 oui ok 2 oui ok validé ». Le plancher −90 %
reste. La durée d'un trajet lit la force d'un héros de mouvement en centièmes de pour cent
(`heroTravelHundredths`) ; l'écran garde le pour cent entier.

| Trajet d'une heure, Noyau 20, héros niveau 30, 5 étoiles  |   Avant |   Après |
| --------------------------------------------------------- | ------: | ------: |
| Ichtyosaure, Cils 20, Nage rapide 12, Courant porteur 2   |   612 s |   612 s |
| Ichtyosaure, Cils 20, Nage rapide 12, Courant porteur 3   |   612 s |   604 s |
| Ichtyosaure, Cils 20, Nage rapide 12, Courant porteur 20  |   135 s |   134 s |
| Ichtyosaure, sans Cils, Courant porteur 0                 | 1 548 s | 1 551 s |
| Ichtyosaure, sans Cils, Courant porteur 20                |   324 s |   333 s |
| Basilosaurus, sans Cils, Courant porteur 12               |   900 s |   879 s |
| Basilosaurus, Cils 20, Nage rapide 12, Courant porteur 20 |    90 s |    90 s |

Les écarts de quelques secondes dans les deux sens viennent de l'arrondi qui disparaît (le total
était arrondi au pour cent entier). Sans héros de mouvement, rien ne bouge. Aucun robot ne place
de héros de mouvement : les huit mondes ne bougent pas (`pnpm test:mondes`, 29 sur 29).

**Correction de la revue (passe 4, T1-64).** La durée choisissait entre deux calculs selon que la
part des héros tombait sur un pour cent entier ou non : monter Courant porteur ou le niveau d'un
héros faible pouvait alors allonger un trajet. Elle n'a plus qu'un calcul : les autres sources,
arrêtées à −75 %, puis la part des héros en centièmes, arrêtée à −90 %. Aucun réglage de `data`
ne change ; les durées bougent à l'arrondi près (tableau).

| Trajet                                                   |   Avant |   Après |
| -------------------------------------------------------- | ------: | ------: |
| 10 min, Noyau 4, Ichtyosaure niveau 1, Courant porteur 0 | 528,0 s | 530,2 s |
| 10 min, Noyau 4, Ichtyosaure niveau 1, Courant porteur 1 | 529,5 s | 529,5 s |
| 10 min, Noyau 4, Ichtyosaure niveau 1, Courant porteur 2 | 528,5 s | 528,5 s |
| 1 h, Noyau 4, Tiktaalik (bonus propre −8 %)              | 3 096 s | 3 113 s |
| Sans aucune part des héros sur les trajets               |    égal |    égal |

Avant, Courant porteur 0 tombait sur −6 % tout rond : le premier calcul arrondissait le total à
−12 % et donnait 528 s, plus court que les niveaux 1 et 2. Une part tout ronde (un héros dont la
force tombe juste, ou le Tiktaalik) donne maintenant la même durée que les autres, à l'arrondi
près ; une part qui ne tombait pas juste ne change pas.

La fiche de Courant porteur dit le plancher quand cette part en centièmes est déjà à −90 % ou en
dessous, et non plus quand le pour cent entier ne bouge pas.

## 2026-12-23 — Le Flagelle et la lignée Mobilité : des pertes en moins (ADR 0165)

Décision du propriétaire, 23/12/2026 : « Oui on peut faire la solution A. Mais de 15 et 10%
respectivement » (question citée mot pour mot dans l'ADR 0165).

**Intention.** Un joueur qui prend le Flagelle au jour 17 y gagne quelque chose : il perd moins de
cellules filles. Les robots, qui prennent d'autres gènes, finissent aux mêmes dates.

**Changement.** `mutations.flagellum` : `travelTime` −20 → `losses` −15. `lineages.mobility` :
`travelTime` −25 → `losses` −10. Rien d'autre.

**Mesure 1 : les robots tels qu'ils sont.** Saisons entières, mondes 27, 11 et 22 (graines 7, 1
et 2), dix connexions par jour. Avant et après sont identiques : aucun robot ne prend ces gènes.

| Rythme              | Tout au rang 20 | APEX            | Puissance finale            |
| ------------------- | --------------- | --------------- | --------------------------- |
| présent, 2 attaques | J22 · J22 · J22 | J23 · J23 · J23 | 114 807 · 188 715 · 180 142 |
| pilleur, 6 attaques | J23 · J23 · J22 | J24 · J24 · J24 | 203 827 · 256 035 · 251 180 |

**Mesure 2 : un présent qui prend la lignée Mobilité** (Métabolisme rapide et Cils vifs, Économe et
Division rapide, Voracité et Flagelle), dans les huit mondes de `packages/bots/mondes`. « Sans
effet » : le Flagelle et la lignée à zéro.

| Mesure                               | Avant       | Sans effet  | Après       |
| ------------------------------------ | ----------- | ----------- | ----------- |
| puissance finale, médiane            | 193 875     | 193 875     | 198 513     |
| cellules filles à la maison, médiane | 2 701       | 2 701       | 2 764       |
| mondes où tout est au rang 20        | 7 sur 8     | 7 sur 8     | 6 sur 8     |
| mondes où il devient APEX            | 5 sur 8     | 5 sur 8     | 5 sur 8     |
| pertes au combat à la fin            | −38 à −53 % | −38 à −53 % | −63 à −75 % |

L'ancien effet valait exactement zéro : les huit saisons sont les mêmes, au point près, avec lui et
sans rien.

**Mesure 3 : les cellules filles perdues du jour 17 à la fin**, sorties et défenses, avec la lignée
Mobilité (le pilleur : Poche digestive et Cils vifs, Division rapide et Harpons, Essaimage et
Flagelle).

| Rythme              | Monde 27      | Monde 11  | Monde 22    |
| ------------------- | ------------- | --------- | ----------- |
| présent, 2 attaques | 1 653 → 1 046 | 863 → 455 | 1 091 → 739 |
| pilleur, 6 attaques | 1 671 → 1 046 | 997 → 503 | 1 346 → 907 |

**Ce que cela dit.** Le gène épargne un tiers à la moitié des morts, mais un robot perd peu de
cellules (une à quatre sur mille envoyées, il choisit des combats sûrs) : il en garde quelques
centaines sur deux à trois mille. Il vaut surtout pour qui se bat à forces proches, contre d'autres
joueurs. Choisir la Mobilité au lieu des gènes d'économie fait toujours finir le présent aux jours
24 à 27, ou jamais, au lieu du jour 22, et manquer l'APEX dans trois mondes sur huit : c'était déjà
le cas avant (stratégie dominante de l'économie, point ouvert de l'ADR 0112).

**Ce qui va dans l'autre sens.** Avec la lignée Mobilité et 2 attaques par jour, sur neuf mondes (les
huit de la mesure 2 et le monde 27), le tout au rang 20 vient plus tard ou plus du tout dans quatre
(22 : J24 → J26 ; 27 : J25 → J27 ; 66 : J26 → jamais ; 77 : J27 → jamais), plus tôt dans deux
(33 : jamais → J26 ; 44 : J26 → J25), et ne bouge pas dans trois. Le monde 27 y perd l'APEX (J26 →
jamais), avec plus de puissance à la fin (107 275 → 178 890). La cause n'est pas établie : plus de
survivantes à nourrir, ou une saison qui prend un autre cours après le premier combat différent.

**Le cumul** touche le plancher de −75 % avec la Survie : tableau et question ouverte dans
l'ADR 0165.

## 2026-12-23 — Les réductions de pertes se multiplient (ADR 0165)

Décision du propriétaire, 23/12/2026 : « Validé pour le combat et les pertes. Ok 3 boutons » (la
question citée mot pour mot et les chiffres montrés sont dans l'ADR 0165).

**Intention.** « −15 % de pertes » veut dire 15 % de morts en moins, quoi que le joueur ait déjà, et
chaque niveau de Survie épargne encore des cellules filles.

**Changement.** `losses` rejoint `COMPOUNDED` (`packages/core/src/stats.ts`), avec l'entretien et les
durées. Aucun chiffre d'équilibrage ne bouge ; le plancher de −75 % reste.

**Ce que cela fait à un joueur** (Noyau 20, sans héros, sur 100 troupes perdues sans aucune réduction) :

| Ce qu'il a                        | Restent, avant | Restent, après |
| --------------------------------- | -------------: | -------------: |
| Noyau seul                        |             62 |             62 |
| Noyau, Flagelle                   |             47 |             53 |
| Noyau, Flagelle, lignée           |             37 |             47 |
| Noyau, Survie 8                   |             25 |             37 |
| Noyau, Survie 8, Flagelle, lignée |             25 |             28 |

**Mesure.** Saisons entières, dix connexions par jour, neuf mondes (27 et les huit de
`packages/bots/mondes`), addition puis multiplication. « Lignée » : les gènes de la mesure 3 de
l'entrée précédente. Troupes perdues sur la saison, sorties et défenses. Mesuré
avant la fusion 9a8aafe5 de `prochaine-version` (le rapport de combat), qui ne change aucun chiffre
d'équilibrage. La fusion suivante apporte les trois sorties et leurs réglages : voir plus bas « Les
pertes multipliées et les trois sorties, ensemble ».

| Médiane des neuf mondes               | Tout au rang 20 | APEX               | Puissance finale  | Troupes perdues | Pertes à la fin           |
| ------------------------------------- | --------------- | ------------------ | ----------------- | --------------- | ------------------------- |
| gènes des robots, présent, 2 attaques | J22 → J22       | J24 → J24          | 197 162 → 197 162 | 2 008 → 2 011   | −40 à −55 % → −40 à −49 % |
| gènes des robots, pilleur, 6 attaques | J23 → J23       | J24 → J24          | 251 180 → 251 180 | 3 164 → 3 164   | −40 à −55 % → −40 à −49 % |
| lignée, présent, 2 attaques           | J26 → J27       | 5 → 4 mondes sur 9 | 198 490 → 198 725 | 1 758 → 1 953   | −63 à −75 % → −53 à −60 % |
| lignée, pilleur, 6 attaques           | J23 → J23       | J24 → J24          | 232 127 → 230 030 | 2 357 → 2 602   | −65 à −75 % → −54 à −61 % |

**Ce que cela dit.** Sans la lignée, six mondes sur neuf sont identiques au point près : le Noyau y
est la seule réduction. Les trois autres (11, 55 et 88) ont aussi un héros de pertes : le rang 20 et
l'APEX y bougent d'un jour au plus. Avec la lignée, un dixième de troupes perdues en plus.

**Ce que cela ne dit pas.** Aucun robot n'apprend la Survie : ses niveaux ne sont vérifiés que par le
calcul (`packages/core/src/genes.test.ts`). Un présent avec la lignée finit toujours tard : deux
mondes puis un seul où le rang 20 n'est jamais atteint, cinq mondes puis quatre où il devient APEX.
C'est la même instabilité d'un monde à l'autre que dans l'entrée précédente.

## 2026-12-23 — La file des bâtiments dès le palier 1

**Intention :** demande du propriétaire (ADR 0161). Le joueur enchaîne ses premiers bâtiments sans
revenir entre deux ; un seul chantier avance toujours.

**Changement :** `buildQueue.tier` passe de 4 à 1. La taille de la file (5) ne bouge pas. Le tuto de
la file passe au chapitre du palier 1 : sa récompense est celle de ce chapitre.

**Mesure avant et après :** aucune campagne de robots, par décision du propriétaire du 23/12/2026
(« Non ne mesure pas. On priorise tout sur les changements que je t'annonce »). Les tests
d'équilibre de `pnpm check` tournent et passent, sans borne changée.

## 2026-12-23 — Trois sorties de troupes en même temps

**Intention :** demande du propriétaire (ADR 0161). Le joueur envoie ses troupes récolter, chasser
et attaquer en même temps, comme il veut.

**Changement :** `sorties.places` = 3, une valeur nouvelle. Avant, une récolte pouvait
partir en même temps qu'une chasse ou qu'une attaque, mais jamais une chasse avec une attaque, ni deux
sorties de la même sorte. Aucun autre chiffre du
jeu ne bouge. Les robots se servent des places : deux récoltes au plus, la troisième place reste
pour une chasse ou une attaque.

**Mesure avant et après :** aucune campagne, par décision du propriétaire du 23/12/2026 (« Non ne
mesure pas. On priorise tout sur les changements que je t'annonce »). Les tests d'équilibre de
`pnpm check` disent pourtant que la saison va plus vite. Quatre sortent de leur borne ; aucune
borne n'est changée, et la suite est à décider :

| Test                                                              | Borne        | Valeur |
| ----------------------------------------------------------------- | ------------ | -----: |
| Joueur humain : tous ses organites au rang 20 (`human.test.ts`)   | jour 22 à 24 |     21 |
| Joueur qui ne pille jamais : tout au rang 20 (`human.test.ts`)    | jour 25 ou + |     24 |
| Traverser la zone 3, en heures de sucre (`deplacements.test.ts`)  | plus de 4 h  | 3,98 h |
| Part d'un héros unité dans la force d'un APEX (`tournoi.test.ts`) | 5 % ou plus  | 4,66 % |

## 2026-12-23 — Trois sorties : la fin revient au jour 23

**Intention :** avec trois sorties en même temps, le joueur présent a tout au rang 20 au jour 23, et
celui qui ne pille jamais au jour 25 ou après. Demande du propriétaire (« aller fais donc », ADR
0161). Aucune borne ne bouge.

**Cause :** l'énergie est partagée entre les récoltes et les chasses. La deuxième récolte retire
des chasses (de 18 à 14 par jour pour le récolteur), donc des protéines et des recherches. L'armée
coupée en groupes rapporte moins par attaque. Le sucre des récoltes pèse moins de 0,3 % de la
production.

**Changement :** protéines des prédateurs de 55, 160, 400 à 60, 175, 440 ; `rivals.sugar.perDay`
de 2200 à 2420 ; `rivals.bricks.perDay` de 1100 à 1210 ; `tournament.hero.perGene` de 600 à 700.

**Mesure avant et après** (neuf mondes : celui des tests et huit autres) :

| Mesure                                             | Borne        |  Avant |  Après |
| -------------------------------------------------- | ------------ | -----: | -----: |
| Présent, tout au rang 20, monde des tests          | jour 22 à 24 |     21 |     23 |
| Récolteur, tout au rang 20, monde des tests        | jour 25 ou + |     24 |     26 |
| Traverser la zone 3, en heures de sucre            | plus de 4 h  | 3,98 h | 5,92 h |
| Part du héros unité dans la force du grand pilleur | 5 % ou plus  | 4,66 % | 5,15 % |
| Présent au jour 25, sur les huit mondes            | 1 au plus    |      2 |      1 |

Protéines des chasses du récolteur, par jour, jours 15 à 21 : 8 220 avec une seule récolte, 7 792
avec deux, 8 567 après le réglage. Sucre pillé par le présent, jours 9 à 14 : 119 900, 94 800, puis
101 900.

**Huit autres mondes, jamais regardés pendant le réglage** (jour en médiane) : présent entre 23 et 24,
grand pilleur 23, récolteur 25. Deux bornes y cassent (récolteur au jour 24 dans un monde, présent au
jour 25 dans deux). Le jeu d'avant les trois sorties en cassait deux dans ces mêmes mondes, et la
branche sans réglage quatre.

**À surveiller :** le récolteur n'a pas tout au rang 20 avant la fin de la saison dans trois des neuf
mondes. Avant les trois sorties, il y arrivait dans les neuf.

**Écarté :**

| Piste                                            | Bornes qui cassent |
| ------------------------------------------------ | -----------------: |
| Entretien 9 à 10 et charge d'une cellule 65 à 70 |                  0 |
| Protéines +10 %, charge d'une cellule 65 à 75    |                  3 |
| Prix des rangs 13 à 20 à 128 %, rivaux +10 %     |                  1 |
| Prix des recherches à 151 %, rivaux +5 %         |                  2 |
| Les mêmes valeurs, sans toucher aux protéines    |                  6 |
| Les mêmes valeurs, sans toucher aux briques      |                  2 |
| Charge des récoltes −30 %                        |                  8 |

La première tient, mais elle change l'entretien de 9 choisi par le propriétaire (« La B », ADR 0093).

**Le Flagelle et la Mobilité** (−15 % et −10 % de pertes, sur une autre branche), essayés ici sans être
gardés : dates identiques, au jour près, car les robots ne prennent pas ces gènes. Des robots forcés
de les prendre finissent au même jour en médiane, avec l'ancien effet ou le nouveau (présent au jour
26, grand pilleur au jour 22). Ce choix de gènes les rend plus lents que les autres dans les deux cas.

**Limite :** pour ces robots, trois groupes ne font pas finir plus tôt qu'un seul (jour 23 en médiane
dans les deux cas). Il faudrait toucher à l'énergie pour changer cela.

## 2026-12-23 — Trois sorties : mesures refaites après la revue

**Intention :** la revue a corrigé le moteur et la conduite des robots (ADR 0161, cinquième partie).
Vérifier que les chiffres de l'entrée précédente tiennent, et mesurer la part du héros au tournoi
ailleurs que dans le monde des tests. Aucun chiffre du jeu ne change.

**Les dates** (tout au rang 20, monde des tests puis les huit autres mondes) :

| Joueur          | Tests | Les huit mondes, graines 1 à 8             | Médiane des neuf |
| --------------- | ----: | ------------------------------------------ | ---------------: |
| Présent         |    23 | 22, 23, 23, 23, 24, 25, 23, 25             |               23 |
| Grand pilleur   |    23 | 23, 22, 22, 22, 23, 22, 22, 22             |               22 |
| Quatre visites  |    21 | 21, 22, 21, 22, 21, 23, 23, 22             |               22 |
| Ne pille jamais |    26 | 25, 26, jamais, 26, 25, jamais, jamais, 26 |               26 |

**Une borne casse :** le présent finit au jour 25 dans deux mondes sur huit (graines 6 et 8), un au
plus est permis (ADR 0145). Le robot qui chasse pendant un apprivoisement, au lieu de redemander un
apprivoisement refusé, fait passer la graine 6 du jour 24 au jour 25 ; sans ce changement, il n'y a
qu'un monde au jour 25. Le trajet du héros, la récolte automatique et la part de la réserve, retirés un
à un, ne changent aucune date. La borne n'est pas touchée : la suite est à décider.

**La part du héros au tournoi**, en médiane sur les huit mondes :

| Mesure                        | Borne       | 600 par gène | 700 par gène |
| ----------------------------- | ----------- | -----------: | -----------: |
| Unité seule, présent          | 5 % ou plus |       5,45 % |       5,95 % |
| Unité seule, grand pilleur    | 5 % ou plus |       4,18 % |       4,57 % |
| Unité et bonus, présent       | 10 à 25 %   |      13,40 % |      13,83 % |
| Unité et bonus, grand pilleur | 10 à 25 %   |      11,85 % |      12,19 % |

À 600, la médiane du grand pilleur est sous 5 % : 700 est gardé. À 700 elle y est encore, entre 4,43
et 4,99 % selon le monde ; seul le monde des tests passe (5,15 %). `mondes/equilibre.test.ts` vérifie
les quatre lignes aux mêmes seuils : il échoue donc sur celle-ci, et la suite est à décider.

**La première session :** le robot note le rang du Noyau quand son chantier part, et non plus quand il
entre dans la file ; il reçoit aussi les récompenses des tutos de l'équipe et de la file. Sans récolte,
le rang 2 du Noyau part à 553 s dans les huit mondes, sous la borne de 600 s.

## 2026-12-23 — Les recherches un peu plus en sucre, un peu moins en briques (T1-23)

**Intention :** le joueur présent a tout au rang 20 au jour 23, à un jour près, dans chacun des huit
mondes. Mandat du propriétaire (« Garde le jour 23 », « aller fais donc », ADR 0161). Aucune borne, aucune
graine, aucun robot ne change.

**Cause :** les briques décident de la fin de saison, et une recherche en coûte deux fois plus que de
sucre. Un joueur riche en protéines n'est jamais arrêté dans ses recherches : elles prennent les briques
de ses derniers bâtiments pendant que son sucre dort. C'est le cas des graines 6 et 8 (209 et 207 niveaux
de recherche au jour 21 ; 195 dans la graine 1). Sur 48 mondes, la date de fin suit le nombre de
recherches (corrélation 0,54). Le correctif du robot (T1-23) ne fait que déplacer la graine 6, déjà au
bord : avec ou sans lui, elle gagne 385 ou 387 chasses, et la graine 8 finit au jour 25. D'un réglage à
l'autre, un monde lent reste lent (0,8) : ce n'est pas seulement du bruit.

**Ce que ça remplace :** la réponse « D » du propriétaire, le 21/12 (« Ne rien changer »), pour le prix de
départ des recherches seulement (ADR 0161, « Le prix des recherches »). L'essai voisin de ce jour-là, 400 et
575, est plus haut dans ce journal.

**Changement :** chaque recherche coûte au niveau 1 400 de sucre (300 avant) et 580 de briques (600
avant), toujours ×1,5 par niveau ; `rivals.sugar.perDay` de 2420 à 2300, `rivals.bricks.perDay` de 1210
à 1150 (2200 et 1100 avant les trois sorties).

**Mesure avant et après** (tout au rang 20, monde des tests puis graines 1 à 8) :

| Joueur          | Avant                                           | Après                                   |
| --------------- | ----------------------------------------------- | --------------------------------------- |
| Présent         | 23 ; 22, 23, 23, 23, 24, 25, 23, 25             | 23 ; 23, 24, 24, 23, 23, 23, 23, 24     |
| Grand pilleur   | 23 ; 23, 22, 22, 22, 23, 22, 22, 22             | 23 ; 23, 23, 22, 23, 23, 24, 23, 22     |
| Quatre visites  | 21 ; 21, 22, 21, 22, 21, 23, 23, 22             | 22 ; 21, 22, 22, 22, 21, 22, 23, 22     |
| Ne pille jamais | 26 ; 25, 26, jamais, 26, 25, jamais, jamais, 26 | 27 ; 25, 26, 25, 27, 25, jamais, 27, 27 |

| Médiane des huit mondes                    | Borne         |  Avant |  Après |
| ------------------------------------------ | ------------- | -----: | -----: |
| Présent : mondes au jour 25                | 1 au plus     |      2 |      0 |
| Présent : réserve pleine à la connexion    | 10 % ou moins |  8,3 % |  0,8 % |
| Présent : connexions à court, sur 270      | 60 au plus    |     38 |     33 |
| Présent : niveaux de recherche à la fin    | —             |    222 |    220 |
| Pilleur : puissance sur celle du récolteur | plus de 125 % |  152 % |  154 % |
| Traverser la zone 3, en heures de sucre    | plus de 4 h   | 5,92 h | 4,65 h |

**Cent mondes** (ces huit et 92 autres, pris sans choisir), jour où tout est au rang 20 :

| Joueur                       | Avant         | Après       |
| ---------------------------- | ------------- | ----------- |
| Présent, moyenne             | 23,8          | 23,6        |
| Présent, jour 21 ; 25        | 2 mondes ; 11 | 1 monde ; 5 |
| Grand pilleur, jour 25       | 1 monde       | 2 mondes    |
| Grand pilleur, sorti jour 22 | 1 monde       | aucun       |
| Ne pille jamais, avant le 25 | 15 mondes     | 19 mondes   |

**Écarté** (les mêmes huit mondes ; « casse » : une borne en dehors de celle du héros) :

| Piste                                        | Présent, graines 1 à 8         | Ce qui casse                       |
| -------------------------------------------- | ------------------------------ | ---------------------------------- |
| Briques des rivaux +5 %                      | 22, 23, 23, 24, 24, 24, 23, 25 | le pilleur sort au jour 22         |
| Briques des rivaux +10 %                     | 22, 23, 23, 23, 24, 24, 23, 25 | le pilleur sort au jour 22         |
| Sucre et briques des rivaux +5 %             | 23, 23, 22, 23, 25, 23, 23, 25 | deux mondes au jour 25             |
| Protéines des rivaux 100 à 80                | 22, 23, 23, 23, 25, 24, 23, 24 | le pilleur sort au jour 22         |
| Protéines des rivaux 100 à 60                | 22, 22, 24, 23, 25, 23, 23, 25 | quatre pilleurs trop tôt           |
| Prédateurs 175 et 440 à 170 et 420           | 22, 23, 22, 23, 24, 25, 23, 25 | deux mondes au jour 25             |
| Charge d'une cellule 65 à 68                 | 22, 23, 24, 23, 24, 24, 23, 25 | le pilleur sort au jour 22         |
| Deux accélérations par nouvel ennemi         | 22, 23, 23, 23, 25, 24, 23, 25 | deux mondes au jour 25             |
| Jonctions, 400 briques au lieu de 480        | 22, 23, 24, 23, 24, 23, 21, 24 | le présent au jour 21              |
| Prix des rangs 13 à 20 à 126 %               | 22, 22, 22, 22, 24, 23, 22, 24 | le récolteur au jour 24, deux fois |
| Durée des rangs 13 à 20 à 125 %              | 23, 23, 22, 24, 24, 24, 23, 24 | rien, mais voir dessous            |
| Recherches 400 et 580, rivaux inchangés      | 23, 23, 22, 23, 23, 23, 23, 24 | le pilleur sort au jour 22         |
| Recherches 400 et 580, rivaux d'avant (2200) | 23, 24, 23, 24, 23, 23, 23, 24 | rien, mais voir dessous            |
| Recherches 400 et 600, rivaux inchangés      | 23, 23, 24, 22, 24, 23, 23, 24 | rien, mais voir dessous            |

- **La durée à 125 %** : ×1,26 a l'accord du propriétaire (ADR 0145), et sur 48 mondes le jour 25 ne passe
  que de 5 mondes à 4.
- **Les rivaux d'avant** : sur cent mondes, le grand pilleur finit au jour 25 dans 5 mondes au lieu de 2.
- **400 et 600** : tout le monde paie plus, et 3 mondes sur 48 finissent au jour 25 ou après, contre 2.
- **400 et 550** : la médiane du présent tombe au jour 22 sur cent mondes.

**À surveiller :** les dates restent au jour près. Un autre changement du moteur ou d'un prix peut encore
faire passer un monde d'un jour à l'autre : 5 mondes sur cent finissent au jour 25.

## 2026-12-23 — La force du héros au tournoi (T1-41)

**Intention :** l'unité du héros pèse nettement plus de 5 % de la force du grand pilleur, sans jamais
passer 25 % avec ses bonus, chez aucun robot mesuré. Ces deux bornes sont des cibles de Claude du
15/12/2026 pour le compagnon, l'APEX compté dans le total. Le plafond de 25 % du propriétaire (ADR 0145),
« sans l'APEX », porte sur les héros en place, et le moteur le tient. Le joueur calme ne sort pas des
eaux : on le fait entrer au tournoi comme s'il était APEX, par prudence.

**Cause :** l'unité vaut la même chose pour tous en fin de saison, gènes et Symbiosome au maximum ;
l'armée du grand pilleur, elle, a grossi avec les trois sorties.

**Changement :** `TOURNAMENT.hero.perGene` de 700 à 900. L'unité ne compte plus l'affinité de l'espèce
(×1,5), qui reste sur les bonus (T2-6) : à 900, un héros de Résilience dans sa famille valait 9 749,
plus que l'APEX d'un Ankylosaure à 190 niveaux de recherche (9 592) ; il vaut 6 500. Les mesures
dessous valent pour les deux : aucun robot n'a de héros dans sa famille de prédilection.

**Mesure avant et après** (les huit mondes, recherches et rivaux déjà réglés ; médiane, puis le plus bas et
le plus haut) :

| Mesure                        | Borne       | 700 par gène         | 900 par gène         |
| ----------------------------- | ----------- | -------------------- | -------------------- |
| Unité seule, grand pilleur    | 5 % ou plus | 4,61 % (4,42 à 5,40) | 5,38 % (5,16 à 6,31) |
| Unité seule, présent          | 5 % ou plus | 5,89 % (5,52 à 6,32) | 6,87 % (6,46 à 7,37) |
| Unité et bonus, grand pilleur | 10 à 25 %   | 12,3 % (11,0 à 13,1) | 12,9 % (11,7 à 13,9) |
| Unité et bonus, présent       | 10 à 25 %   | 14,2 % (12,4 à 15,2) | 15,1 % (13,2 à 16,1) |

**Écarté :**

- **850** : 5,21 % en médiane chez le grand pilleur, mais 4,98 % dans un monde.
- **1000** : 5,77 % chez lui, mais le joueur calme (deux visites, aucun pillage), qui a la plus petite armée,
  passe le plafond dans deux mondes sur neuf :

| Joueur calme, unité et bonus |    700 |    900 |   1000 |
| ---------------------------- | -----: | -----: | -----: |
| Graine 4                     | 22,7 % | 24,8 % | 25,9 % |
| Monde des tests              | 22,0 % | 24,2 % | 25,2 % |
| Les sept autres, au plus     | 19,6 % | 21,3 % | 22,2 % |

**À surveiller :** la marge est mince des deux côtés, 0,38 point au-dessus de 5 % et 0,2 point sous 25 % dans
le pire monde du joueur calme. Une armée plus grosse ou plus petite en fin de saison demandera de remesurer.
Le plafond de ce joueur est vérifié dans le monde des tests (`packages/bots/src/tournoi.test.ts`, rouge à
1000 : 25,18 %), pas dans les huit autres.

## 2026-12-23 — Les pertes multipliées et les trois sorties, ensemble

**Intention :** les deux changements se rencontrent pour la première fois. Vérifier les bornes des huit
mondes. Aucun chiffre du jeu ne change.

**Mesure** (graines 1 à 8, le même code, l'addition puis la multiplication des pertes) :

| Mesure                                | Addition                           | Multiplication                         |
| ------------------------------------- | ---------------------------------- | -------------------------------------- |
| Tout au rang 20, présent              | 23, 24, 24, 23, 23, 23, 23, 24     | 23, 24, 24, 23, 24, 23, 23, 23         |
| Tout au rang 20, grand pilleur        | 23, 23, 22, 23, 23, 24, 23, 22     | 24, 23, 22, 23, 24, 24, 23, 22         |
| Tout au rang 20, ne pille jamais      | 25, 26, 25, 27, 25, jamais, 27, 27 | 26, 26, 25, 27, **24**, jamais, 27, 26 |
| Puissance finale, présent, médiane    | 203 729                            | 203 729                                |
| Puissance du pilleur sur le récolteur | 154,0 %                            | 156,2 %                                |
| Unité du héros seule, grand pilleur   | 5,38 %                             | 5,38 %                                 |
| Unité et bonus du héros, présent      | 15,1 %                             | 15,2 %                                 |

**Une borne casse :** dans le monde de graine 5, celui qui ne pille jamais a tout au rang 20 au jour 24.
La borne est le jour 25 au plus tôt, et après le grand pilleur, qui y finit aussi au jour 24
(`packages/bots/mondes/equilibre.test.ts`). Avec l'addition, ce monde donnait 25 et 23, juste sur la
borne. Les vingt-neuf autres tests passent. La borne n'est pas touchée : la suite est à décider.

## 2026-12-23 — Le compagnon retiré, le héros à sa place (ADR 0170)

**Intention :** retirer le compagnon sans déplacer la fin de la saison (« Garde le jour 23 »), et donner
sa place au tournoi au héros du joueur, dans les mêmes bornes.

**Changement :**

- le Symbiosome est là dès le début, au niveau 1 (avant : palier 8, à bâtir pour 160 sucre et 480
  briques). Son bonus reste à 2 % d'attaque par niveau au-delà du premier, dans la part des héros ;
- `TOURNAMENT.hero` : `perGene` 900 et les formes disparaissent ; `perPowerTenth` 9 et les rôles (attaque
  60/40, défense 40/60, autres 50/50) les remplacent ; `perSymbiosomeLevel` reste à 100 ;
- `TOURNAMENT.hero.maxApexPercent` 75, nouveau, rien avant : l'unité du héros vaut au plus 75 % de l'unité
  APEX, pour rester derrière son maître (ADR 0161). Il joue pour les héros très forts. Aucun robot ne
  l'atteint : au plus près, une unité de 6 744 pour un plafond de 7 999 (joueur calme, monde 66) ;
- au tournoi, bonus et unité ensemble, les deux héros en place sont tenus à 25 % de la force de l'armée,
  sans l'APEX (ADR 0145).

**Tout au rang 20** (monde des tests puis graines 1 à 8) :

| Joueur          | Avant                                   | Après                                          |
| --------------- | --------------------------------------- | ---------------------------------------------- |
| Présent         | 23 ; 23, 24, 24, 23, 23, 23, 23, 24     | 23 ; 23, 23, 24, 22, 24, 23, 23, 25            |
| Grand pilleur   | 23 ; 23, 23, 22, 23, 23, 24, 23, 22     | 23 ; 22, 24, 24, 22, 24, 24, 23, 24            |
| Quatre visites  | 22 ; 21, 22, 22, 22, 21, 22, 23, 22     | 22 ; 22, 22, 22, 22, 21, 22, 23, 22            |
| Ne pille jamais | 27 ; 25, 26, 25, 27, 25, jamais, 27, 27 | 26 ; jamais, 25, jamais, 26, 26, jamais ×2, 27 |

« Avant » est la colonne « Après » de l'entrée T1-23 (trois sorties, 23/12/2026), avec l'addition des
pertes. La médiane du présent reste au jour 23. Un monde sur huit finit au jour 25, le plus que la borne permet.

**Les héros au tournoi** (médiane des huit mondes, puis le plus bas et le plus haut). « Bonus et unité »
compte les deux héros en place, sans l'APEX : c'est la règle du propriétaire. Le premier plafond ne
comptait que le héros d'attaque, APEX compris ; la relecture l'a fait corriger :

| Mesure                          | Borne        | Premier plafond      | Retenu               |
| ------------------------------- | ------------ | -------------------- | -------------------- |
| Unité seule, grand pilleur      | 5 % ou plus  | 5,4 % (4,6 à 6,6)    | 5,4 % (4,6 à 6,6)    |
| Unité seule, présent            | 5 % ou plus  | 7,2 % (6,0 à 8,0)    | 7,2 % (6,0 à 8,0)    |
| Bonus et unité, grand pilleur   | 10 à 25 %    | 28,2 % (28,0 à 28,5) | 24,9 % (24,8 à 25,0) |
| Bonus et unité, présent         | 10 à 25 %    | 29,0 % (28,8 à 29,2) | 24,9 % (24,8 à 25,0) |
| Bonus et unité, joueur calme    | 25 % au plus | 31,7 % (31,2 à 35,8) | 24,9 % (24,8 à 25,0) |
| Lignée qui gagne le plus, sur 8 | moins de 8   | 7,3 et 7             | 7 et 7               |
| Simulés battus par le présent   | 60 à 90 %    | 79 %                 | 79 %                 |

La lignée est celle du grand pilleur puis du présent ; les simulés sont ceux du monde des tests. Le bonus
d'attaque du héros baisse au tournoi de 246 à 224 % chez le grand pilleur, de 205 à 179 % chez le présent.

**Écarté :** baisser la force de l'unité. À `perPowerTenth` 5, le grand pilleur passe sous 25 %, mais son
unité tombe à 3,9 % et le joueur calme reste à 27,8 % (mesuré avec le héros d'attaque seul, APEX compris).
Aucune valeur ne tenait les deux bornes : les seuls bonus du héros pèsent déjà 19 à 21 %. Le partage 75/25 du compagnon laissait une lignée gagner toutes ses
rencontres chez le grand pilleur.

**À surveiller :** en fin de saison, les bonus des héros dépassent déjà leur plafond chez tous les robots
(95 à 152 % pour un plafond de 64 à 86 %) : le Symbiosome n'ajoute alors plus rien en attaque. Au tournoi,
au même plafond, monter le héros d'attaque ou sa maison déplace un peu d'attaque vers la garde, à force
égale. Le joueur qui ne pille jamais n'a pas tout au rang 20 dans quatre mondes sur huit, contre un
après T1-23 et trois avant : il ne peut alors pas devenir APEX. La part de ce changement et celle du
bruit ne sont pas séparées, et aucune borne ne l'exige (ADR 0145, décision 2). Le monde 88
(graine 8) est au jour 25 pour le présent : un second monde à cette date ferait échouer la borne.

## 2026-12-23 — Les pertes multipliées, avec les trois sorties et sans le compagnon (T4-1)

**Intention :** savoir si la borne cassée deux entrées plus haut (celui qui ne pille jamais, jour 24 dans
le monde de graine 5) l'est encore une fois le compagnon retiré. Aucun chiffre du jeu ni aucune borne ne
change.

**Mesure** (`pnpm test:mondes`, graines 1 à 8, le même code, l'addition puis la multiplication des
pertes) : les trente tests passent dans les deux cas.

| Mesure                                | Borne            | Addition                                  | Multiplication                            |
| ------------------------------------- | ---------------- | ----------------------------------------- | ----------------------------------------- |
| Tout au rang 20, présent              | 22 à 24, un à 25 | 23, 23, 24, 22, 24, 23, 23, 25            | 23, 23, 24, 22, 22, 23, 23, 24            |
| Tout au rang 20, grand pilleur        | 21 à 24          | 22, 24, 24, 22, 24, 24, 23, 24            | 22, 24, 24, 22, 24, 24, 23, 22            |
| Tout au rang 20, quatre visites       | 19 à 23          | 22, 22, 22, 22, 21, 22, 23, 22            | 21, 22, 22, 22, 21, 23, 23, 22            |
| Tout au rang 20, ne pille jamais      | 25 ou après      | jamais, 25, jamais, 26, 26, jamais ×2, 27 | jamais, 25, jamais, 26, **26**, jamais ×3 |
| Puissance finale, présent, médiane    | aucune           | 188 841                                   | 188 841                                   |
| Puissance du pilleur sur le récolteur | plus de 125 %    | 165,7 %                                   | 166,0 %                                   |
| Unité du héros seule, grand pilleur   | 5 % ou plus      | 5,42 %                                    | 5,61 %                                    |
| Unité et bonus du héros, présent      | 10 à 25 %        | 24,89 %                                   | 24,93 %                                   |

**La borne tient :** dans le monde de graine 5, celui qui ne pille jamais finit au jour 26, le grand
pilleur au jour 24. Aucun monde n'a plus le présent au jour 25.

**À surveiller :**

- la marge est mince : celui qui ne pille jamais finit au jour 25 dans le monde de graine 2, juste sur
  la borne, et le grand pilleur au jour 24, sa limite, dans quatre mondes sur huit ;
- la borne ne regarde que les fins trop tôt. Celui qui ne pille jamais n'a pas tout au rang 20 dans cinq
  mondes sur huit, contre quatre avec l'addition, et ne devient APEX que dans trois mondes, avec l'une
  comme avec l'autre ;
- d'un monde à l'autre, les dates bougent d'un ou deux jours dans les deux sens : ces écarts ne se
  séparent pas du bruit.

## 2026-12-23 — Les héros montent en combattant (branche `heros-progression`, ADR 0173)

**Intention :** que seul un grand combattant contre de vrais joueurs, avec un Légendaire ou un Mythique
très haut, atteigne les 25 % de l'armée permis aux héros ; qu'un joueur assidu sans PvP en reste nettement
loin ; que la différence se voie au tournoi ; et que la fin de la saison ne bouge pas.

**Changement :** l'expérience à la place de l'ambre pour les niveaux, les étoiles qui multiplient, la force
des héros recalée (tableaux de l'ADR 0173) ; Symbiosome 2 → 1 % par niveau ; unité du héros au tournoi en
part de l'armée (100 millionièmes par dixième de pour cent de sa force, 3 500 par niveau du Symbiosome), au
plus 40 % de l'unité APEX (75 % avant) ; combat et tournoi comptés en centièmes de pour cent ; briques
d'une recherche 580 → 590 ; `movementPercent` 50 → 175.

**La part des héros au tournoi**, bonus et unité, sans l'APEX. « Avant » : le monde de graine 1. « Après » :
la médiane des huit mondes, puis le plus bas et le plus haut.

| Joueur                           | Avant                        | Après                | Héros d'attaque, fin de saison |
| -------------------------------- | ---------------------------- | -------------------- | ------------------------------ |
| Calme (2 visites)                | 25,0 % (niveau 5, 3 étoiles) | 16,4 % (15,9 à 16,8) | niveau 2 à 3, 0 à 3 étoiles    |
| Présent                          | 25,0 % (niveau 6, 3 étoiles) | 16,5 % (15,0 à 17,0) | niveau 5 à 6, 0 à 3 étoiles    |
| Ne pille jamais                  | 25,0 % (niveau 6, 3 étoiles) | 16,2 % (15,5 à 16,6) | niveau 4 à 5, 0 à 3 étoiles    |
| Grand pilleur                    | 25,0 % (niveau 8, 4 étoiles) | 17,4 % (15,7 à 17,5) | niveau 7 à 8, 0 à 3 étoiles    |
| Grand combattant, 4 duels / jour | pas mesuré                   | 25,0 % (22,8 à 25,0) | niveau 29 à 30, 0 à 3 étoiles  |
| Grand combattant, 8 duels / jour | pas mesuré                   | 25,0 % (22,8 à 25,0) | niveau 30, 0 à 4 étoiles       |

Le grand combattant est un essai, pas un robot : au grand pilleur s'ajoutent, dès le palier 6, des duels joués
par le moteur contre un joueur qui a la même armée que lui, gagnés de justesse, et une défense subie pour quatre
attaques.

**Qui arrive à 25 % au tournoi**, au niveau 30, sur les parties des huit mondes, du plus bas au plus haut :

| Héros                   | Calme       | Présent     | Quatre visites | Ne pille jamais | Grand pilleur |
| ----------------------- | ----------- | ----------- | -------------- | --------------- | ------------- |
| Peu commun, 5 étoiles   | 19,1 à 19,7 | 17,5 à 18,4 | 18,7 à 19,3    | 18,2 à 19,3     | 17,4 à 17,7   |
| Rare, 5 étoiles         | 22,7 à 23,4 | 21,0 à 21,9 | 21,9 à 23,0    | 21,6 à 23,1     | 20,8 à 21,4   |
| Épique, 5 étoiles       | 22,7 à 23,5 | 21,1 à 21,9 | 22,0 à 23,1    | 21,7 à 23,1     | 20,9 à 21,5   |
| Légendaire, sans étoile | 22,0 à 22,8 | 20,4 à 21,2 | 21,3 à 22,3    | 21,0 à 22,4     | 20,2 à 20,7   |
| Légendaire, 3 étoiles   | 25,0        | 25,0        | 25,0           | 25,0            | 25,0          |
| Mythique, 1 étoile      | 25,0        | 25,0        | 25,0           | 25,0            | 25,0          |

Avec la moitié de son armée perdue, un Rare ou un Épique au plus haut monte à 23,6 % au plus. Les Rares et
Épiques essayés sont ceux d'attaque pure (Hélicoprion, Dunkleosteus) ; un héros de mouvement est bien plus bas.
Reste un cas accepté par le propriétaire le 24/12/2026 (« 4 A »), au combat comme au tournoi : chez le joueur
qui monte Férocité et néglige Toxines, le reste de l'armée est plus faible, et un Rare au plus haut touche
les 25 %.

**Tout au rang 20** (graines 1 à 8, `pnpm test:mondes`, trente tests sur trente) :

| Joueur          | Borne            | Avant                                 | Après                                     |
| --------------- | ---------------- | ------------------------------------- | ----------------------------------------- |
| Présent         | 22 à 24, un à 25 | 23, 23, 24, 22, 22, 23, 23, 24        | 23, 22, 23, 22, 23, 24, 23, 24            |
| Grand pilleur   | 21 à 24          | 22, 24, 24, 22, 24, 24, 23, 22        | 22, 24, 24, 23, 22, 23, 22, 22            |
| Quatre visites  | 19 à 23          | 21, 22, 22, 22, 21, 23, 23, 22        | 22, 22, 23, 23, 21, 22, 22, 22            |
| Ne pille jamais | 25 ou après      | jamais, 25, jamais, 26, 26, jamais ×3 | jamais, 25, jamais, 27, 25, jamais ×2, 27 |

**L'ambre d'une saison** : 949 à 1 057 pour le joueur calme, 1 003 à 1 175 pour le présent, 1 080 à 1 246
pour le grand pilleur, 1 374 à 1 520 à huit duels par jour. Sans les duels, les unités tuées en
donnent 34 à 212 ; des jours 11 à 18, 69 à 93 % des combats n'en donnent pas, et le plus haut est 2. Il en faut
11 100 pour mettre les quatorze héros à cinq étoiles.

**Écarté :**

- le Symbiosome à 2 % par niveau : les bornes tenaient, mais les joueurs sans PvP finissaient à 19 à 22 %,
  trop près des 25 % ;
- l'unité du héros à 850 millionièmes par dixième et 300 par niveau du Symbiosome : dans le monde du test
  `tournoi.test.ts`, elle ne valait que 4,8 % chez le présent, sous sa borne de 5 %. Sur 77 couples essayés,
  18 tenaient toutes les bornes, et 1 050 et 450 avait été retenu ;
- 1 050 et 450 : un Rare ou un Épique au plus haut montait à 24,7 à 25,0 % dès que l'armée était petite ou
  abîmée. Remplacé par 100 et 3 500. Contrepartie : le joueur calme passe de 14,5 à 16,4 % en médiane, et
  l'unité dépend surtout du Symbiosome ; le niveau du héros compte alors presque seulement par son bonus ;
- l'unité du héros en nombre fixe : le joueur calme, dont l'armée est petite, arrivait à 25 % sans combattre ;
- 580 briques : 28 tests sur 30, la fin de saison trop tôt dans deux mondes. Moins de bonus d'attaque donne
  moins de protéines, donc moins de recherches, et les briques gardées vont aux bâtiments, plus vite.

**À surveiller :**

- les marges sont minces : celui qui ne pille jamais finit au jour 25, juste sur la borne, dans les mondes de
  graines 2 et 5, et le présent au jour 22 dans deux mondes ;
- un Légendaire à trois étoiles dépend des coffres : dans deux mondes sur huit, le combattant finit avec
  un Mythique sans étoile et n'a que 22,8 à 23,0 % ;
- « aucune lignée ne gagne toutes ses rencontres » bascule d'une valeur à l'autre dans un seul monde : c'est la
  médiane des huit mondes qui fait foi. Chez le joueur aux quatre visites, que `pnpm test:mondes` ne contrôle
  pas sur ce point, une lignée gagne ses huit rencontres en médiane ;
- les premiers jours, le bonus d'un héros est bien plus petit qu'avant (6 % d'attaque au jour 1 pour le
  présent, bonus propre compris) ;
- la part réelle du PvP : aucun robot ne joue contre un vrai joueur. À relire avec `experience:human` ;
- aucun robot ne dévore pendant une saison : son héros de réserve reste au niveau 1, ou a déjà des étoiles.
  L'effet du repas sur l'équilibre n'est donc pas mesuré. À relire avec `hero:devoured` ;
- les complices : un seul, qui perd exprès trois attaques par jour, mène le héros qui garde la cellule au niveau
  21 ou 22, au lieu de 30 avant la réponse du 24/12/2026 ; il en faut deux pour le niveau 30, au jour 25 ou 26
  (ADR 0173, « La triche au ×10 »).

**Réponses du propriétaire, le 24/12/2026** (ADR 0173) : la première défense du jour contre une même espèce
compte seule ×10 (« 1. A ») ; une défaite contre un Léviathan n'apprend rien et un seul par jour apprend. Les
tableaux au-dessus sont remesurés avec ces deux règles : les parts, les niveaux, l'ambre et les dates de fin
n'ont bougé dans aucun des huit mondes ; chez les robots, deux mondes sur huit y perdent 400 à 1 100
d'expérience, sans perdre un niveau. Le repas répété d'un petit héros, moins cher que combattre dès le
niveau 12, est accepté tel quel (« 3 B »). Les règles commencent dès la mise en ligne (« 5 B »).

## 2026-12-24 — Un héros Peu commun ou mieux tous les 25 coffres, sans le dire (ADR 0175)

**Intention :** un héros entier mieux que Commun sort au plus tard au 25ᵉ coffre ordinaire, au lieu du 50ᵉ (le
Légendaire) ou du 100ᵉ (le Peu commun promis à l'écran). Rien d'autre ne bouge : ni les Légendaires, ni
l'ambre, ni les dates de la saison. Décision du propriétaire du 24/12/2026 : « Que le légendaire affiché à 50.
Mais à 25 on peut donner un peu commun sans le dire ni l'afficher ».

**Changement :** `guaranteedEvery` : 100 → **25**, compté sur le numéro du coffre ordinaire et non plus depuis le
dernier héros Peu commun ou mieux. Les parts (70, 25, 5 %) et le Légendaire tous les 50 ne changent pas.

**Mesure des coffres :** 2 000 joueurs, vrais tirages.

|                                                  | Fait tout (372), avant                  | après                                   | Ordinaire (315), avant                  | après                                   |
| ------------------------------------------------ | --------------------------------------- | --------------------------------------- | --------------------------------------- | --------------------------------------- |
| Entiers reçus, du Commun au Mythique             | 4,47 · 2,23 · 0,99 · 0,50 · 5,64 · 1,40 | 4,44 · 5,25 · 2,09 · 0,72 · 5,64 · 1,40 | 3,91 · 1,96 · 0,87 · 0,43 · 4,85 · 1,18 | 3,88 · 4,50 · 1,78 · 0,62 · 4,85 · 1,18 |
| Différents en fin de saison, même ordre          | 3 · 3 · 2,99 · 1,45 · 1,95 · 0,79       | 3 · 3 · 2,99 · 1,47 · 1,95 · 0,79       | 3 · 3 · 2,92 · 0,89 · 1,91 · 0,73       | 3 · 3 · 2,93 · 0,96 · 1,91 · 0,73       |
| Étoiles que les essences peuvent payer           | 36,08                                   | 37,92                                   | 31,35                                   | 33,69                                   |
| Ambre des coffres                                | 1 249,44                                | 1 249,44                                | 976,05                                  | 976,05                                  |
| Coffre du premier Peu commun, essences comprises | 43,07                                   | 29,58                                   | 43,58                                   | 29,88                                   |
| Premier entier mieux que Commun, moyenne et pire | 46,25 et 50                             | 24,13 et 25                             | 46,25 et 50                             | 24,13 et 25                             |

**Mesure des saisons :** 40 saisons entières, huit mondes (`MONDES`) et cinq rythmes (présent, pilleur, quatre visites,
récolteur, calme). Jour où tout est au plus haut, jour de l'APEX, zone, place d'APEX : identiques dans les 40. 34
saisons ne changent en rien, hors étoiles à payer (2,0 de plus en moyenne). Les six autres :

| Rythme, graine    | Rang à la fermeture | Puissance         | Part du héros, attaque et défense | Ce qui change aussi                                     |
| ----------------- | ------------------- | ----------------- | --------------------------------- | ------------------------------------------------------- |
| présent, 1        | 1 → 1               | 174 975 → 184 480 | 17,0 → 16,7 %                     | visites sans rien pouvoir payer : 33 → 36               |
| pilleur, 1        | 1 → 1               | 246 217 → 244 937 | 17,4 → 17,5 %                     | visites sans rien pouvoir payer : 21 → 30               |
| quatre visites, 1 | 3 → 5               | 151 295 → 143 462 | 17,8 → 17,1 %                     | meilleure lignée du tournoi : 8 → 6,5 rencontres sur 8  |
| récolteur, 1      | 6 → 6               | 126 540 → 125 175 | 16,6 → 16,6 %                     | visites au stock plein : 17,8 → 22,2 % ; lignée : 7 → 8 |
| calme, 1          | 47 → 46             | 56 547 → 57 447   | 16,5 → 16,2 %                     | visites au stock plein : 27,8 → 22,2 %                  |
| calme, 6          | 82 → 82             | inchangée         | 16,3 → 16,0 %                     | meilleure lignée du tournoi : 6,5 → 6                   |

`pnpm test:mondes` : 30 contrôles sur 30, aucun seuil touché. Le plus gros écart, un rang de 3 à 5 pour le joueur aux
quatre visites, ne se voit que dans un monde sur huit.

Dans ces six saisons, d'autres héros entrent dans la collection du robot, et il prend ses étoiles à un autre moment :
la cause exacte de chaque écart n'a pas été isolée.

**Pour rejouer** (hors du dépôt, dans un dossier `<dossier>`, avec le `mesure.config.mjs` de l'entrée du
30/11/2026). Avant : la révision `84ad1828` de la branche. Après : la version de cette entrée. `coffres.test.ts` :

```ts
import { it } from "vitest";
import { chestHaul } from "<racine du dépôt>/packages/bots/src/chest-haul";
import { farmerSchedule } from "<racine du dépôt>/packages/bots/src/hero-chances";
import { simulateHuman } from "<racine du dépôt>/packages/bots/src/human";
import { HUMAN_TEN_A_DAY } from "<racine du dépôt>/packages/bots/src/profiles";

it("coffres", () => {
  const nucleus = [1];
  const chests = [10];
  simulateHuman({
    ...HUMAN_TEN_A_DAY,
    ...{ seed: 7, worldSeed: 27, slot: 4 },
    observe: {
      dayEnd(state) {
        nucleus.push(state.organelles.nucleus);
        chests.push(state.heroes.opened + state.heroes.chests);
      },
    },
  });
  const all = farmerSchedule((day) => nucleus[Math.min(day, 27)] ?? 1);
  console.log(chestHaul(2000, all));
  console.log(chestHaul(2000, { chestsBy: (day) => chests[day] ?? 0, bonusPerDay: 0 }));
});
```

`saisons.test.ts` :

```ts
import { it } from "vitest";
import {
  allMaxed,
  bestLineageWins,
  closedSeason,
  heroShares,
  reserveWatch,
} from "<racine du dépôt>/packages/bots/src/equilibre";
import { HUMAN_TEN_A_DAY } from "<racine du dépôt>/packages/bots/src/profiles";
import { MONDES } from "<racine du dépôt>/packages/bots/mondes/saison";

const RHYTHMS = {
  present: {},
  pilleur: { raidsPerDay: 6 },
  quatre: { sessionsPerDay: 4, raidsPerDay: 1 },
  recolteur: { raidsPerDay: 0 },
  calme: { sessionsPerDay: 2, raidsPerDay: 0 },
};

it.each(MONDES)("monde $seed", (world) => {
  for (const [name, rhythm] of Object.entries(RHYTHMS)) {
    const watch = reserveWatch();
    const observe = { order: watch.order };
    const { report, frozen } = closedSeason({ ...HUMAN_TEN_A_DAY, ...rhythm, ...world, observe });
    const poor = report.days.reduce((sum, day) => sum + day.sessionsTooPoor, 0);
    const full = watch.opened.filter(Boolean).length / watch.opened.length;
    console.log(name, world.seed, allMaxed(report), report.milestones, report.closing);
    console.log(poor, full, bestLineageWins(frozen), heroShares(frozen), frozen.apex);
  }
});
```

Commande : `pnpm exec vitest run --reporter=default --config <dossier>/mesure.config.mjs --dir <dossier>` (environ
quatre minutes). Les chiffres s'écrivent dans la console.

**Garanti déjà promis à une partie en cours :** tenu une fois depuis la relecture de la branche (`promisedChest`, ADR
0175). Une partie neuve n'en a jamais : les deux mesures, rejouées ensuite, donnent les mêmes chiffres.

**À surveiller :** les raretés obtenues dans `/stats` ; la première journée, où un joueur assidu ouvre déjà 56 coffres
ordinaires et voit donc ses deux garantis le même jour.

## 2026-12-25 — Le contour « Cuirasse » : dix attaques repoussées (ADR 0187, aucun chiffre de jeu changé)

Un chiffre nouveau dans `PORTRAIT` (`packages/data/src/portrait.ts`) : `cuirassRepelled: 10`, les attaques à repousser dans
la saison pour porter le contour « Cuirasse » sur sa photo de profil. Il ne change ni un combat, ni un gain, ni un coût :
c'est une parure.

- **D'où il vient** : la question 3 posée au propriétaire le 24/12/2026, « Un contour « cuirasse » à gagner en repoussant 10
  attaques ? ». Il a répondu « oui au reste » (ADR 0187 ; spécification
  `docs/specs/2026-12-24-amis-et-photo-de-profil-design.md`, partie 1.3).
- **Ce qui compte** : `counters.attacksRepelled`, de vrais joueurs comme de simulés, depuis le début de la saison.
- **Mesure avant** : aucune, le contour n'existait pas.
- **Mesure après** : pas faite. Le jour où un joueur atteint dix attaques repoussées n'est pas connu ; les robots comptent déjà
  `attacksRepelled` par journée (`packages/bots/src/day-report.ts`).

## 2026-12-25 — Dix places d'invités, et la distance où naît un ami (ADR 0192, aucun chiffre d'équilibre changé)

Trois chiffres nouveaux : `BALANCE.world.guests: 10` (`packages/data/src/balance.ts`), `BALANCE.ocean.friend.nearCells: 25` et
`farCells: 60` (`packages/data/src/ocean.ts`).

- **Intention** : un ami invité naît dans l'océan de qui l'invite, même plein, et un peu éloigné de lui.
- **D'où ils viennent** : « 11 : 510 » (24/12/2026) pour les dix places ; « Oui, pour commencer » à « entre 25 et 60 cases »
  (décembre, spécification R-141, partie 13).
- **`BALANCE.world.organisms` reste à 500** : organismes simulés, ambitions, jours de montée et ligues d'un océan sans invité
  ne changent pas.
- **Mesure avant et après** : 32 saisons entières (huit mondes, quatre rythmes de jeu) identiques à l'octet ;
  `pnpm test:mondes` vert, aucun seuil touché.

**À surveiller** quand les amis arriveront : à 510, les quatre ligues du bas gagnent d'une à quatre places.

## 2026-12-25 — Trente amis, un coffre pour l'invité (ADR 0194, aucun chiffre existant changé)

Deux chiffres nouveaux dans `FRIENDS` (`packages/data/src/friends.ts`) : `maxFriends: 30` et `inviteeChests: 1`.

- **D'où ils viennent** : « On laisse 30 amis maintenant » et « 4 oui llinvité reçoit aussi un coffre » (24/12/2026, ADR 0186).
- **Ce que cela change** : un invité ouvre 11 coffres à l'arrivée au lieu de 10. Le onzième est ordinaire. Rien pour les autres.
- **Mesure avant et après** : aucune. Les robots n'arrivent pas par un lien, et personne n'a encore de code.

**À surveiller** quand les liens seront ouverts : la part des arrivées de 25 à 60 cases de l'ami (`friendBornNear`),
au-delà (`friendBornFar`), à moins de 25 (`friendBornClose`), à une place d'invité (`friendBornGuest`), et dans un autre océan, parce que le
sien est plein (`friendBornFull`) ou parce qu'il n'y a pas de place (`friendBornElsewhere`). La distance est celle des deux vraies cases. Un
invité naît dans la première zone : si son ami a déjà monté, l'arrivée est presque toujours « au-delà ».

## 2026-12-25 — Les nouvelles des amis (ADR 0199, aucun chiffre existant changé)

Deux chiffres nouveaux dans `FRIENDS` (`packages/data/src/friends.ts`) : `newsKeepDays: 30` et `newsShown: 50`.

- **D'où ils viennent** : les 30 jours, de la conception (7.1) ; les 50 nouvelles montrées, **choix de Claude, à confirmer**.
- **Ce que cela change** : rien au jeu, ce sont des bornes de lecture et d'effacement. **Mesure avant et après** : aucune, pour cette raison.

## 2026-12-25 — Les cellules filles de niveau 2 sans attendre aucun jour (ADR 0200)

- **Intention** : qui a les organites, les ressources et le temps a ses cellules filles de niveau 2, sans date. « non c'est trop
  long si on est actif on est sans possibilité de monter nos troupes », puis « 43 B » : aucun jour, même si un gros pilleur sort
  de l'eau au jour 22 dans un monde sur huit (propriétaire, 25/12/2026).
- **Changement** : le Réticulum, `researchRank`, `rank2Troops` et les cellules de niveau 2 à 5 passent du palier 8 (jour 5) au
  palier 4 (cinq récoltes sur la carte, aucun jour). Niveaux demandés, prix et durée inchangés. Les gènes et la recherche
  militaire gardent le jour 5.
- **Robot** : un accélérateur va aussi, en dernier, à une recherche de plus de 8 minutes (`boostTarget`). Les trois colonnes
  ci-dessous sont jouées par ce même robot, sur le même code.

Médianes de huit mondes, saisons entières. « Pilleur » : dix visites, six pillages par jour. « Récolteur » : dix visites, aucun
pillage. « Tout au rang 20 » et « sortie » : jours du monde le plus rapide et du plus lent. Le palier 5, au jour 2, est la
branche écartée de la question 43.

| Mesure                                     | Avant (palier 8)              | Palier 5, écarté              | Après (palier 4)              |
| ------------------------------------------ | ----------------------------- | ----------------------------- | ----------------------------- |
| Niveau 2 recherché, très présent           | jour 5, 9 h 06                | jour 2, 12 h 25               | jour 1, 14 h 02               |
| Niveau 2 recherché, 4 visites              | jour 5, 11 h 27               | jour 2, 15 h 38               | jour 2, 7 h 38                |
| Niveau 2 recherché, 2 visites              | jour 5, 15 h 30               | jour 3, 15 h 38               | jour 3, 15 h 38               |
| Première naissance, présent / 4 / 2        | j5 10 h / j5 15 h / j6 7 h    | j2 23 h / j2 19 h / j4 7 h    | j1 17 h / j2 11 h / j4 7 h    |
| Puissance jour 5, présent / 4 / 2          | 11 045 / 8 281 / 5 438        | 12 916 / 8 984 / 5 994        | 13 082 / 9 120 / 5 596        |
| Puissance jour 15, présent / 4 / 2         | 62 251 / 54 019 / 28 650      | 60 676 / 51 863 / 30 179      | 62 415 / 52 775 / 30 346      |
| Puissance finale, présent / 4 / 2          | 180 185 / 155 611 / 39 811    | 196 161 / 148 597 / 58 706    | 192 301 / 153 796 / 53 060    |
| Tout au rang 20, présent / pilleur / 4     | 22-25 / 22-24 / 22-23         | 23-25 / 22-24 / 22-23         | 22-24 / 21-24 / 22-23         |
| Sortie des eaux, présent / pilleur / 4 / 2 | 23-26 / 23-25 / 23-24 / 24-25 | 24-26 / 23-25 / 23-24 / 23-25 | 23-25 / 22-25 / 23-24 / 23-25 |
| Pilleur contre récolteur, puissance finale | 172 %                         | 167 %                         | 165 %                         |
| Fourchettes cassées sur les huit mondes    | 0                             | 0                             | 1, acceptée                   |

**La fourchette acceptée** : le pilleur du monde de graine 7 sort des eaux au jour 22 ; les sept autres, aux jours 24 et 25. Le
monde 27 de `human.test.ts` tient toutes les siennes.

**Avec le robot d'hier**, sans la correction des accélérateurs : 0 fourchette cassée avant, 7 au palier 5, 5 au palier 4. Avec
le robot corrigé et l'ancienne règle, le monde 27 de `human.test.ts` en casse deux ; avec la nouvelle règle, aucune.

**Réglages essayés pour ne pas casser cette fourchette**, robot corrigé, avant la réponse du propriétaire. Chaque nombre compte
des attentes de test cassées, monde par monde :

| Réglage du niveau 2              | Fourchettes cassées                                                    |
| -------------------------------- | ---------------------------------------------------------------------- |
| tel quel, ou 2 h, ou 3 h         | 1 : le pilleur du monde de graine 7 sort au jour 22, au lieu du 23     |
| organites au niveau 5, 6, 7 ou 8 | 3, 2, 4, 2, dont la même à chaque fois                                 |
| prix doublé, prix quadruplé      | 4 (dont la même), 4 (le récolteur a tout au jour 24, avant le pilleur) |

**La première heure.** Joueur qui suit la carte « prochain pas », sans pause, dans huit mondes : la chasse s'ouvre entre 7 et
10 minutes, avant comme après. Les vingt premières minutes sont identiques. Le Noyau atteint le niveau 4 dans l'heure dans deux
mondes, à 49 et 58 minutes au lieu de 43 et 39 : la carte propose désormais aussi le Réticulum. Les organites que demande le
niveau 2 sont prêts après 2 h 06 à 3 h 10 : ni la recherche ni son tuto ne tombent dans la première heure.

**La recherche militaire, avec un robot qui s'en sert** (hors dépôt), le niveau 2 au palier 5 : puissance du très présent au
jour 5 de 12 499 si elle garde le jour 5, 11 828 si elle s'ouvre avec le niveau 2 ; finale de 193 778 et 198 841. Deux
fourchettes cassent dans chaque cas, et deux aussi avec l'ancienne règle : on ne peut donc rien conclure des dates. L'avancer
n'apporte rien au joueur : elle garde sa date.

**Ce que perd un joueur à deux visites.** Le très présent l'attaque avec toute son armée. « Permise » : mondes sur huit où sa
puissance, la moitié au moins de celle de l'attaquant, le laisse attaquable. « Pertes » : part de ses cellules perdues si
l'attaque a lieu.

| Jour | Attaque et défense, avant | Attaque et défense, après | Permise, avant et après | Pertes, avant et après |
| ---- | ------------------------- | ------------------------- | ----------------------- | ---------------------- |
| 3    | 975 et 383                | 1 452 et 343              | 8 et 4                  | 41 % et 86 %           |
| 4    | 1 730 et 531              | 3 163 et 406              | 7 et 0                  | 53 % et 90 %           |
| 5    | 3 394 et 735              | 5 677 et 533              | 1 et 0                  | 88 % et 90 %           |
| 6    | 5 665 et 834              | 7 481 et 679              | 3 et 0                  | 90 % et 90 %           |
| 7    | 7 642 et 1 013            | 9 951 et 867              | 6 et 1                  | 90 % et 90 %           |

L'attaquant gagnait déjà toujours. L'attaque est plus dure au jour 3, et permise bien moins souvent. Le grand pilleur donne le
même tableau à peu de chose près : permise dans 4 mondes au jour 3, dans 1 au jour 7, dans aucun entre les deux.

**Un joueur à une visite** n'est jamais attaquable par eux, avant comme après. Sa défense passe de 197 à 140 au jour 3, de 282 à
279 au jour 5, de 359 à 371 au jour 7 ; sa puissance, de 1 525 à 1 230, de 2 768 à 2 713 et de 4 016 à 3 906.

Aucune attaque humaine n'est possible avant le jour 3.

**Pas mesuré** : l'attaque d'un joueur à une ou deux visites par un joueur à quatre visites, plus proche de lui en puissance ; la
composition que choisirait un vrai joueur pour ces attaques ; de vrais joueurs.

**Pour rejouer** : `pnpm test:mondes` pour les fourchettes. Pour le reste, jouer dans les huit `MONDES` de
`packages/bots/mondes/saison.ts` les rythmes `{}`, `{ raidsPerDay: 6 }`, `{ sessionsPerDay: 4, raidsPerDay: 1 }`,
`{ sessionsPerDay: 2, raidsPerDay: 1 }` et `{ raidsPerDay: 0 }` par-dessus `HUMAN_TEN_A_DAY`, et noter dans `observe.order` l’heure où
`troopRank` passe à 2. Pour l'avant, remettre au palier 8 `reticulum.tier`, le `tier` des troupes de niveau 2 à 5,
`rank2Troops` et `researchRank`. Pour la première heure, `playFirstSession` et `rankOrganellesSeconds`.

## 2026-12-25 — Les Jonctions retirées, deux recherches d'alliance à la place (ADR 0201)

**Intention.** Le propriétaire : « Donc on retire jonction et les aides etc dépendent de l'avancement des recherches de
l'alliance maintenant » ; et « 42 oui », pour ouvrir « Dons généreux » et « Entraide vive » dès le début.

**Changement.** Le bâtiment Jonctions n'existe plus : il quitte les rangs impairs du Noyau dès le 15, le niveau 4 des cellules
filles et la sortie des eaux (11 organites au lieu de 12). « Dons généreux » : +2 dons par jour et par niveau, de 20 à 30.
« Entraide vive » : +2 points d'aide par niveau, de 20 % à 30 %. Mêmes paliers de points que les neuf autres recherches.

**Mesure avant et après.** Quarante saisons : cinq rythmes, huit mondes. Médiane, puis la plus tôt et la plus tard.

| Rythme               | Tout au rang 20, avant | après          | Sortie des eaux, avant | après          | Puissance finale, avant | après   |
| -------------------- | ---------------------- | -------------- | ---------------------- | -------------- | ----------------------- | ------- |
| Dix visites par jour | 23 (22 à 24)           | 21,5 (20 à 22) | 25 (23 à 25)           | 22,5 (21 à 23) | 192 301                 | 201 907 |
| Grand pilleur        | 23 (21 à 24)           | 20,5 (19 à 22) | 24 (22 à 25)           | 22 (20 à 23)   | 239 732                 | 250 292 |
| Quatre visites       | 22 (22 à 23)           | 20,5 (20 à 21) | 23 (23 à 24)           | 21,5 (21 à 23) | 153 796                 | 161 890 |
| Deux visites         | 22,5 (22 à 23)         | 21,5 (21 à 22) | 24 (23 à 25)           | 22,5 (22 à 23) | 53 060                  | 63 429  |
| Ne pille jamais      | 4 mondes sur 8, dès 25 | 24 (21 à 27)   | 2 mondes sur 8, dès 26 | 25 ; 7 sur 8   | 148 929                 | 161 826 |

| Jour                             | 10  | 12  | 15  | 20  | 25  | 27  |
| -------------------------------- | --- | --- | --- | --- | --- | --- |
| Aide (%) et dons par jour, avant | 33  | 34  | 35  | 38  | 39  | 40  |
| Aide (%) et dons par jour, après | 22  | 24  | 26  | 26  | 28  | 28  |

**D'où vient l'écart.** Deux essais sur les mêmes quarante saisons :

- les deux recherches, Jonctions gardées : 23, 23, 22, 22 et 26,5, comme avant ;
- les Jonctions remplacées par un douzième bâtiment sans effet, au même prix et à la même place : 24, 24, 23, 24 et 27.

C'est le bâtiment en moins qui avance la fin de saison, pas les recherches.

**Contrôles rouges, laissés tels quels.** Aucun seuil n'a bougé.

- `packages/bots/src/human.test.ts` : le présent a tout au jour 21 (attendu 22 à 24) ; celui qui ne pille jamais au jour 23
  (attendu 25 au plus tôt) ; le grand pilleur sort des eaux au jour 22 (attendu 23 à 25).
- `pnpm test:mondes` : 30 réussis sur 30 avant, 17 sur 30 après. Le présent finit trop tôt dans les mondes 22, 66, 77 et 88 ;
  le grand pilleur dans les mondes 11, 22, 33, 44, 66, 77 et 88 ; celui qui ne pille jamais a tout au jour 23 au plus tôt
  (attendu 25) ; la part du héros du présent est à 4,7 % (attendu 5 % au moins).

**Suite.** À remesurer avec le Spliceosome, qui rend un douzième bâtiment. Les deux branches partent en ligne ensemble.

**Pas mesuré** : de vrais joueurs ; une partie en cours qui reçoit le remboursement.

## 2026-12-25 — Le Spliceosome, à la place des Jonctions (ADR 0197)

**Intention.** Faire servir les anciennes cellules filles, et rendre le douzième bâtiment que la fin de saison a perdu avec les
Jonctions. Le propriétaire : « 37. Remplacer les Jonctions par le Spliceosome ? Oui mais qui arrive au bon moment. »

**Changement.** Un organite de plus, aux prix et durées du Réticulum, ouvert à la fin de la première recherche de cellules filles.
Demandé au niveau 12 par leur niveau 4, au niveau 20 par la sortie des eaux. Une étape de transformation : 90 % du prix et 300 % de
la durée d'une naissance de la cellule visée. Moitié du prix rendue après la minute. Aucun autre chiffre n'a bougé.

**Mesure avant et après.** Quarante saisons : cinq rythmes, huit mondes. Médiane, puis la plus tôt et la plus tard. « Avant » : sans
Jonctions ni Spliceosome.

| Rythme               | Tout au rang 20, avant | bâti, pas utilisé | bâti et utilisé  | Sortie des eaux, avant | après          | Puissance finale, avant | après   |
| -------------------- | ---------------------- | ----------------- | ---------------- | ---------------------- | -------------- | ----------------------- | ------- |
| Dix visites par jour | 21,5 (20 à 22)         | 23,5 (22 à 24)    | 22 (21 à 24)     | 22,5 (21 à 23)         | 23 (22 à 25)   | 201 907                 | 205 269 |
| Grand pilleur        | 20,5 (19 à 22)         | 23 (21 à 25)      | 22 (21 à 23)     | 22 (20 à 23)           | 23 (23 à 24)   | 250 292                 | 255 456 |
| Quatre visites       | 20,5 (20 à 21)         | 22 (22 à 24)      | 23 (21 à 23)     | 21,5 (21 à 23)         | 24 (23 à 24)   | 161 890                 | 162 687 |
| Deux visites         | 21,5 (21 à 22)         | 23,5 (23 à 24)    | 23,5 (23 à 24)   | 22,5 (22 à 23)         | 25 (24 à 25)   | 63 429                  | 71 299  |
| Ne pille jamais      | 24 (21 à 27)           | 27 (24 au mieux)  | 27 (23 au mieux) | 25 ; 7 sur 8           | 3 mondes sur 8 | 161 826                 | 150 591 |

| Usage par saison, médiane           | Dix visites | Grand pilleur | Quatre visites | Deux visites | Ne pille jamais |
| ----------------------------------- | ----------- | ------------- | -------------- | ------------ | --------------- |
| Lots                                | 115         | 86            | 61,5           | 9            | 151             |
| Cellules transformées               | 1 963       | 1 784         | 1 580          | 449          | 1 837           |
| dont de plusieurs niveaux d'un coup | 79          | 0             | 247            | 90           | 264             |
| Bâti au jour                        | 1           | 1             | 2              | 4            | 1               |

Seize autres mondes : le présent finit au jour 21 dans 2 sur 16, qui ne pille jamais avant le jour 25 dans 2 sur 16.

**Réglages essayés, pas gardés.** Prix entier : présent 22, qui ne pille jamais au jour 24 au plus tôt, héros 4,83 %. Bâtiment à 10 % de
vitesse par niveau : présent 23 (22 à 24), mais quatre visites au jour 24 dans deux mondes, héros 4,82 %. Quatre fois plus long : jour 21
au plus tôt, héros 4,85 %. Bâtiment 25 % plus cher : présent 22,5 (21 à 24), héros 4,86 %. Aucun ne rend tout vert.

**Contrôles rouges, laissés tels quels.** Seize avant, quatre après. Aucun seuil n'a bougé.

- `packages/bots/src/tournoi.test.ts` : le présent bat 100 % des organismes simulés (attendu 60 à 90 %). **Il était vert avant.**
- `pnpm test:mondes`, 27 réussis sur 30 : le présent du monde 77 au jour 21 (attendu 22) ; qui ne pille jamais au jour 23 dans deux
  mondes (attendu 25) ; la part du héros du présent à 4,79 % (attendu 5 %).

**Suite.** Quatre décisions du propriétaire, listées dans l'ADR 0197.

**Pas mesuré** : de vrais joueurs ; un joueur qui s'abrite avant une attaque ; un joueur qui transforme ses Porteuses.

## 2026-12-25 — Le Spliceosome équilibré : les quatre contrôles rouges (ADR 0197)

**Intention.** Avec le Spliceosome, le joueur présent a encore tout au rang 20 vers le jour 23, dans chaque monde (« Garde le jour 23 ») ;
qui ne pille jamais, pas avant le jour 25 ; le héros pèse 5 % ou plus dans la force d'une unité ; les organismes simulés du tournoi sont des
adversaires honnêtes. Aucun seuil ne bouge.

**Cause.** Transformer prend des protéines aux recherches. Chez le présent, 183 niveaux de recherche au jour 20 au lieu de 196 quand le
bâtiment ne sert pas. Le sucre et les briques qu'elles auraient coûtés vont aux bâtiments. C'est l'inverse exact de la cause du 23/12 : un
joueur riche en protéines finit tard, un joueur qui en manque finit tôt. L'armée, elle, grandit : l'unité du héros est arrêtée par son
plafond, et les simulés avaient encore des Chasseuses.

**Changement.** Quatre idées, chacune dans son commit :

| Donnée                                    | Avant                  | Après                  |
| ----------------------------------------- | ---------------------- | ---------------------- |
| `predators.levels`, protéines             | 60, 175, 440           | 72, 210, 528           |
| `TOURNAMENT.hero.maxApexPercent`          | 40                     | 50                     |
| `TOURNAMENT.simulated.troop`              | Chasseuse              | Euryptéride            |
| `ranking.median.troops`, jours 21, 25, 27 | 14 000, 15 000, 16 000 | 16 800, 18 000, 19 200 |

`simulated.armyPercent` (400) et `unitPercent` (25) ne bougent pas.

**Un rouge venu de mes propres réglages.** Avec 20 % de protéines en plus, le présent du monde du test devenait premier du classement
quatre jours, pour trois au plus (deux avant). L'outil de mesure ne suivait pas ce contrôle ; c'est `human.test.ts` qui l'a vu. Son armée
grandit, celle des simulés du classement non : même cause, et même remède que l'ADR 0145. Quatre empreintes de `births.test.ts` ont été
refaites : le rang écrit dans un message de ligue passe de 396 à 399, de 421 à 422 (deux fois) et de 400 à 402. La ligue, les gains et la sauvegarde sont les mêmes.

**Mesure avant et après** : les tableaux de l'ADR 0197, « Les quatre réglages ». Tout au rang 20, monde du test puis graines 1 à 8 :

| Joueur          | Borne            | Avant                                           | Après                                               |
| --------------- | ---------------- | ----------------------------------------------- | --------------------------------------------------- |
| Présent         | 22 à 24, un à 25 | 22 ; 23, 22, 24, 22, 22, 22, 21, 22             | 23 ; 24, 22, 24, 23, 23, 23, 23, 23                 |
| Grand pilleur   | 21 à 24          | 23 ; 21, 22, 23, 23, 22, 22, 22, 22             | 24 ; 22, 23, 23, 23, 22, 24, 21, 23                 |
| Quatre visites  | 19 à 23          | 22 ; 23, 22, 23, 23, 21, 23, 23, 23             | 23 ; 23, 23, 23, 23, 22, 23, 23, 23                 |
| Ne pille jamais | 25 ou après      | 26 ; jamais, 23, jamais, 27, 23, jamais, 26, 27 | 27 ; jamais, 25, jamais, 27, 26, jamais, 27, jamais |

**Écarté** (neuf mondes ; mesuré avant le quatrième réglage, donc sans le contrôle du classement ; « simulés » à part, réglés seuls) :

| Piste                                               | Ce qui reste rouge                                                                                                                                  |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Protéines des prédateurs +5 %                       | un monde sans pillage au jour 23 ; quatre visites au jour 24                                                                                        |
| +10 %                                               | deux mondes sans pillage aux jours 23 et 24 ; un pilleur sorti au 22                                                                                |
| +15 %                                               | un monde sans pillage au jour 24                                                                                                                    |
| +25 %                                               | quatre visites au jour 24 dans trois mondes                                                                                                         |
| +30 %                                               | quatre visites au jour 24 dans quatre mondes                                                                                                        |
| Briques d'une recherche, 610                        | deux mondes sans pillage aux jours 23 et 24                                                                                                         |
| 630                                                 | trois mondes sans pillage aux jours 23 et 24                                                                                                        |
| Sucre d'une recherche, 430                          | deux mondes sans pillage au jour 23                                                                                                                 |
| Sucre et briques d'une recherche, 420 et 620        | deux mondes sans pillage au jour 24                                                                                                                 |
| Briques des rivaux, 1120 par jour                   | quatre bornes                                                                                                                                       |
| Sucre des rivaux, 2250 par jour                     | deux mondes sans pillage au jour 23 ; un pilleur sorti au 22                                                                                        |
| Prix des rangs 13 à 20 à 128 %                      | un monde sans pillage au jour 24                                                                                                                    |
| Durée des rangs 13 à 20 à 127 %                     | cinq bornes                                                                                                                                         |
| +20 % et un Spliceosome bâti un cinquième plus vite | pas essayé dans ces neuf mondes ; sur quarante autres, quatre visites en retard dans 3 au lieu de 8, mais le présent hors borne dans 4 au lieu de 1 |

- **Les armées simulées du classement** à +10 % : trois jours en tête, juste la borne ; +15 % : aucun, mais un peu moins de recul ailleurs ;
  +30 % : la meilleure lignée du présent gagne trop de duels au tournoi du monde du test.
- **L'unité du héros à 45 %** passait aussi (5,18 %), mais à 4,81 % dans un monde. À 50 %, aucun monde sous 5,30 %.
- **Plus de Chasseuses au lieu d'une autre cellule** : à 700 % de leur garde, le présent en bat 79 % en médiane, mais 92 % dans un monde, et
  le grand pilleur plus de 90 % dans quatre. Avec des Euryptérides et le même 400 %, les deux restent entre 63 et 88 % partout.
- **Faire chercher les robots avant de transformer** : pas essayé. La conduite du robot était écrite avant la première mesure ; la changer
  pour passer mesurerait un autre joueur.

**À surveiller.** Le joueur aux quatre visites touche sa borne (jour 23) dans sept mondes sur huit, et des valeurs toutes proches (70, 210 et
520 ou 530) le font passer au jour 24 dans un ou deux mondes sur neuf. Qui ne pille jamais finit moins souvent : 24 mondes sur 40, contre 28. Hors du monde du
test, le présent est encore premier du classement plus de trois jours dans 21 mondes sur 40 (30 avant).

**Pas mesuré** : de vrais joueurs ; un joueur qui garde ses protéines pour les recherches et ne transforme presque pas ; le rythme
« Deux visites », pas rejoué après les quatre réglages (dernière mesure, juste avant : 23,5, et sortie des eaux au jour 25).

## 2026-12-25 — Les coffres gagnés avec ses amis (ADR 0205, aucun chiffre existant changé)

Six chiffres nouveaux dans `FRIENDS` (`packages/data/src/friends.ts`) : `countTier: 4`, `chestsPerFriend: 1`, `paidPerSeason: 30`,
`bonusAt: 10`, `bonusChests: 10` et `pendingInvitations: 300`.

- **D'où ils viennent** : « 2 oui un ami au palier 4 compte si non non. » pour le palier ; « Chaque nouvel utilisateur donne un coffre et au
  dizieme ya un bonus de +10 coffres offert » et « 3 oui 10 et 30. » pour les coffres (24/12/2026, ADR 0186) ; les 300 invitations en
  attente, de la conception (7.3).
- **Ce que cela change** : qui invite gagne jusqu'à 30 coffres de héros par saison, plus 10 une seule fois par compte. Rien aujourd'hui :
  l'ordre qui les prend est fermé à tous jusqu'à la page des amis.
- **Mesure avant et après** : aucune. Les robots n'invitent personne, et aucun écran ne montre encore le lien.

**À surveiller** quand la page sera là : amis comptés (`friendCounted`), venus de la même adresse (`friendSameAddress`), joueurs arrivés au
dixième (`friendTenth`) et à trente payés (`friendThirtieth`), coffres pris (`friendChestsTaken`).

## 2026-12-26 — La page Amis ouvre les coffres d'ami (ADR 0216, aucun chiffre existant changé)

- **Ce qui s'ouvre** : l'ordre `takeFriendChests`, au palier 4 avec l'onglet Amis. Qui invite peut donc prendre jusqu'à 30 coffres de héros par
  saison, et 10 de plus une seule fois par compte. Les chiffres sont ceux de l'entrée du 25/12 (ADR 0205).
- **Un tuto de plus**, `Friends`, avec la récompense d'un tuto de son palier : 40 ATP, 20 lipides et 3 protéines, une seule fois par partie.
- **Mesure avant et après** : aucune. Les robots n'invitent personne et ne font pas de tutos.

**À surveiller** : les cinq totaux de l'entrée du 25/12, et le nombre de coffres pris par joueur et par saison.

## 2026-12-27 — Demander en ami (ADR 0225, aucun chiffre existant changé)

Trois chiffres nouveaux dans `FRIENDS` (`packages/data/src/friends.ts`) : `asksPerWindow: 10`, `askDays: 7` et `asksShown: 50`.

- **D'où ils viennent** : dix demandes au plus en sept jours, de la conception (5.6) ; cinquante demandes reçues montrées. Les trois sont des **choix de Claude, à confirmer**.
- **Ce que cela change** : rien aujourd'hui, aucun bouton n'existe encore. Des amis par accord ne donnent ni coffre, ni bonus.
- **Mesure avant et après** : aucune. Les robots ne demandent personne en ami.

**À surveiller** quand les boutons seront là : demandes envoyées (`friendAskSent`), acceptées (`friendAskAccepted`) et refusées (`friendAskRefused`).

## 2026-12-27 — Une heure d'accélérateur entamée ne se perd plus (ADR 0219, aucun chiffre changé)

**Demande.** Le propriétaire, le 26/12/2026 : « Faisons en sorte que le 1h ne se dépense pas complètement s'il n'a été utlisé que 5 mins. […] le plus important
c'est qu'une heure ne soit pas perdu si la personne veut booster 3 mins. »

**Changement.** La réserve d'accélérateurs est un temps : on retire ce qui a servi, plus une heure entière. Les gains, les prix et les durées ne bougent pas,
les robots non plus. La même réserve accélère donc environ un sixième de temps en plus.

**Mesure avant et après**, 41 mondes : celui du test (graine 7, monde 27) et les graines 1 à 40.

| Joueur          | Heures utiles (médiane) | Tout au rang 20 (médiane) | Écart moyen | Plus tôt, pareil, plus tard | Hors borne |
| --------------- | ----------------------- | ------------------------- | ----------- | --------------------------- | ---------- |
| Présent         | 561 puis 654            | 22,82 puis 22,76          | −0,01 jour  | 17, 5, 19                   | 0 puis 2   |
| Grand pilleur   | 587 puis 687            | 22,29 puis 22,76          | +0,50 jour  | 9, 5, 27                    | 1 puis 2   |
| Quatre visites  | 538 puis 632            | 22,63 puis 22,29          | −0,43 jour  | 30, 5, 6                    | 10 puis 4  |
| Ne pille jamais | 506 puis 604            | jamais, en médiane        | −0,02 jour  | 10, 23, 8                   | 0 puis 0   |

La puissance du grand pilleur face à qui ne pille jamais passe de 163 à 160 % en médiane ; un monde sur 41 tombe à 125 % ou moins, aucun avant : c'est
celui du test.

**Trois contrôles rouges**, tous dans `human.test.ts`, sur le grand pilleur du monde du test : rang 20 au jour 25 (24 au plus), sortie des eaux au jour 26 (25 au
plus), puissance à 124 % (plus de 125). `pnpm test:mondes` passe. Aucun chiffre n'a été réglé. Le propriétaire, le 27/12/2026 : « Oui pour les contrôles
du pilleur ». Ces trois contrôles se jugent désormais en médiane sur les huit mondes, avec les mêmes limites : 23, 24 et 154 % aujourd'hui. L'ADR 0219 donne la
question, l'inconvénient et l'essai de deux autres conduites du robot.

**Pas mesuré** : de vrais joueurs, et le rythme « Deux visites ».

**À surveiller** : `boostHour`, `boostFinish` et `boostAll` par palier.

## 2026-12-27 — Une évolution s'ouvre au niveau 3 de celle d'en dessous (ADR 0234)

**Demande.** Le propriétaire, le 27/12/2026 : « Oui, niveau 3 de la case d'en dessous ».

**Changement.** Un chiffre nouveau, `BALANCE.research.openLevel: 3`. Ni prix, ni durée, ni bonus ne bougent.

**Mesure avant et après**, 41 mondes : celui du test (graine 7, monde 27) et les graines 1 à 40. Médianes.

| Joueur          | Tout au rang 20 | Sortie des eaux | Puissance finale (milliers) | Mondes avec famine | Cellules mortes de faim, en tout |
| --------------- | --------------- | --------------- | --------------------------- | ------------------ | -------------------------------- |
| Présent         | jour 24 puis 23 | jour 25 puis 25 | 218 puis 217                | 32 puis 35         | 6 098 puis 6 957                 |
| Grand pilleur   | jour 23 puis 23 | jour 24 puis 24 | 254 puis 253                | 23 puis 19         | 6 070 puis 4 965                 |
| Quatre visites  | jour 22 puis 22 | jour 24 puis 24 | 166 puis 169                | 20 puis 18         | 2 496 puis 2 440                 |
| Ne pille jamais | jamais          | jamais          | 161 puis 163                | 32 puis 33         | 5 776 puis 5 553                 |

`pnpm test:mondes` passe.

**La faim du robot.** Le contrôle « il ne meurt pas de faim » est devenu rouge : dans le monde du test, le
présent perdait 341 cellules au jour 27. Dans les six mondes regardés de près, chaque famine tombait pendant
une zone sans oxygène ou la crise du jour 19 : le robot dépensait en nourriture 85 % de sa production des bons
jours. Le propriétaire a refusé d'assouplir le contrôle : « Il devrait mieux anticiper ». Le robot ne fait plus
naître que ce que nourrirait sa production du moment, baissée de la pire des baisses qu'elle ne compte pas encore
(zone sans oxygène, sauf avec la Fermentation ; crise annoncée ou en cours), plus sa réserve étalée sur les seize
heures d'une zone sans oxygène. Déjà dans une zone, il y ajoute donc la crise. Jamais plus qu'avant : 85 % de sa
production du moment, plus son butin moyen. Ni la famine ni aucun chiffre du jeu ne changent.

Mesure avec la règle nouvelle, robot d'avant puis robot prévoyant, mêmes 41 mondes, médianes :

| Joueur          | Tout au rang 20 | Sortie des eaux | Puissance finale (milliers) | Rang     | Mondes avec famine | Cellules mortes de faim |
| --------------- | --------------- | --------------- | --------------------------- | -------- | ------------------ | ----------------------- |
| Présent         | jour 23 puis 24 | jour 25 puis 25 | 217 puis 227                | 1 puis 1 | 35 puis 10         | 6 957 puis 1 280        |
| Grand pilleur   | jour 23 puis 23 | jour 24 puis 24 | 253 puis 255                | 1 puis 1 | 19 puis 11         | 4 965 puis 2 949        |
| Quatre visites  | jour 22 puis 22 | jour 24 puis 23 | 169 puis 194                | 3 puis 2 | 18 puis 3          | 2 440 puis 413          |
| Ne pille jamais | jamais puis 26  | jamais          | 163 puis 173                | 4 puis 3 | 33 puis 8          | 5 553 puis 874          |

Une douzaine de conduites essayées ; celle-ci est retenue parce que tous les contrôles de rythme passent, aucun
n'étant modifié. Les écartées, pour les principales :

- ne compter que sur la production des mauvais jours : presque plus de famine, mais une réserve pleine à 39 % des
  connexions du présent (10 % au plus) et 12 % de puissance en moins ;
- prévoir la zone sans oxygène et la crise ensemble : moins de famine encore (3 mondes pour le présent), mais tout
  au rang 20 au jour 25 dans le monde du test (24 au plus) ;
- bloquer aussi les recherches quand le sucre baisse : le grand pilleur sort de ses jours prévus.

Le robot meurt encore de faim dans quelques mondes : la famine reste une pression, comme le veut le
propriétaire. Les mesures faites avant ce jour, avec l'ancien robot, ne se comparent pas à celles d'après.

**Pas mesuré** : de vrais joueurs.

**À surveiller** : `missingEvolutionLink`.

## 2026-12-28 — La récolte lointaine compte à la durée (ADR 0242)

**Intention :** une quête qu'on peut finir, et qui dit ce qu'elle demande.

**Changement :** `quests.longTripMinutes`, récolte 10 et chasse 8. Avant, seuls les lieux et les proies de la
bande la plus éloignée comptaient.

**Mesure, grand pilleur, 23 mondes** (graines 1 à 23, monde 1000 + 7 × graine), avant puis après :

| Quête finie             | Sortie des eaux (médiane) | Puissance (médiane)  | Place à la sortie   |
| ----------------------- | ------------------------- | -------------------- | ------------------- |
| 14 / 260 puis 226 / 261 | jour 24 puis 24           | 258 962 puis 257 605 | 1re dans 21 puis 23 |

Avant, les deux autres mondes donnaient les places 5 et 17.

**Dans le monde 27**, celui de `human.test.ts`, le grand pilleur : place 5 puis 11, sortie au jour 26 puis 26, plus
tard dans la même journée. La borne du contrôle était la dixième place au plus : **elle était dépassée, le contrôle
était rouge**. Le propriétaire l'a fait retirer dans ce seul monde (« Oui tu peux retirer », 28/12/2026, ADR 0242) ;
les huit mondes de `pnpm test:mondes` la gardent.

**Les autres rythmes**, avant puis après :

| Joueur          | Monde | Sortie des eaux     | Puissance            |
| --------------- | ----- | ------------------- | -------------------- |
| Présent         | 27    | jour 25 puis 25     | 204 275 puis 212 677 |
| Présent         | 1007  | jour 25 puis 23     | 213 415 puis 231 090 |
| Présent         | 1014  | jour 25 puis 24     | 229 710 puis 229 280 |
| Ne pille jamais | 27    | jamais puis jamais  | 163 255 puis 181 105 |
| Ne pille jamais | 1007  | jamais puis jour 26 | 160 925 puis 164 485 |

Toutes les saisons d'après ont été rejouées une fois la durée arrondie comme sur la fiche : mêmes chiffres.

**Pas mesuré** : le rythme « Quatre visites » ; le défi de chasse, que les robots ne gagnent jamais (0 sur 86 avant et
après) ; de vrais joueurs. `pnpm test:mondes` n'est pas encore lancé.

## 2026-12-28 — La première attaque contre un rival coûte 0 énergie (ADR 0241)

**Intention :** le tuto « Attaquer » ne bloque plus un joueur à court d'énergie.

**Changement :** `rivals.raid.firstEnergy`, 0, une fois par saison ; les suivantes coûtent toujours 2 (`rivals.raid.energy`). Aucun autre
chiffre : le petit cadeau du tuto se donne comme avant.

**Mesure**, avec et sans ce changement, sur la même base (`6a0e226b`, qui contient la récolte lointaine de l'ADR 0242).

**Joueur présent (dix connexions par jour), neuf mondes** : le jour où tout est au rang 20.

| Graine / monde / place | 7/27/4 | 7/27/5 | 7/31/4 | 7/33/12 | 1/27/4 | 1/31/4 | 1/33/12 | 3/27/4 | 3/33/12 | Médiane |
| ---------------------- | ------ | ------ | ------ | ------- | ------ | ------ | ------- | ------ | ------- | ------- |
| Avant                  | 24     | 24     | 24     | 24      | 21     | 25     | 23      | 23     | 22      | 24      |
| Après                  | 23     | 24     | 24     | 24      | 22     | 24     | 23      | 23     | 24      | 24      |

La médiane ne bouge pas, et la borne du jour 24 (`human.test.ts`, monde 7/27/4) tient. Chaque monde bouge de zéro à deux jours, dans les
deux sens : un départ différent change toute la suite de la saison du robot.

**Le tournoi, dans les mêmes mondes.** « Pilleur » : ses duels contre le présent, sur trois ; il lui en faut deux. « Lignée » : les
rencontres gagnées par la meilleure lignée, à armée égale, dans la pire des quatre parties (pilleur, présent, récolteur, paisible) ; huit est une lignée invincible, et le contrôle refuse.

| Graine / monde / place | 7/27/4 | 7/27/5 | 7/31/4 | 7/33/12 | 1/27/4 | 1/31/4 | 1/33/12 | 3/27/4 | 3/33/12 |
| ---------------------- | ------ | ------ | ------ | ------- | ------ | ------ | ------- | ------ | ------- |
| Pilleur, avant         | 2      | 2      | 2      | 2       | **1**  | 2      | 2       | 2      | 2       |
| Pilleur, après         | 2      | 2      | 2      | 2       | **1**  | 2      | 2       | 2      | 2       |
| Lignée, avant          | 7      | 7      | 6,5    | 6,5     | 7      | 7      | 6,5     | 7,5    | 6,5     |
| Lignée, après          | 7,5    | 7      | 6,5    | 7       | 6,5    | 7      | 6,5     | 7,5    | 7       |

Le pilleur bat le récolteur et le paisible dans les neuf mondes, avant et après.

**Les huit mondes de `pnpm test:mondes`.** « Tout au rang 20 » : pilleur / présent. Le récolteur ne bouge pas.

| Graine / monde / place | 1/11/3  | 2/22/7  | 3/33/12 | 4/44/20 | 5/55/31 | 6/66/3  | 7/77/10 | 8/88/17 |
| ---------------------- | ------- | ------- | ------- | ------- | ------- | ------- | ------- | ------- |
| Rang 20, avant         | 22 / 22 | 22 / 23 | 24 / 22 | 24 / 24 | 24 / 25 | 24 / 22 | 21 / 23 | 23 / 24 |
| Rang 20, après         | 23 / 24 | 23 / 22 | 24 / 24 | 24 / 23 | 24 / 25 | 23 / 24 | 23 / 23 | 23 / 23 |
| Pilleur, avant         | 2       | 2       | 2       | 2       | 2       | 2       | 2       | 2       |
| Pilleur, après         | 2       | 2       | 2       | 2       | 2       | 2       | 2       | 2       |
| Lignée, avant          | 6,5     | 6,5     | 6,5     | 6,5     | 7,5     | 6       | 6,5     | 7       |
| Lignée, après          | 6       | 7       | 7       | 6       | 7,5     | 6       | 6,5     | 6,5     |

**Tous les contrôles des robots sont verts**, avec et sans ce changement : 172 dans `packages/bots`, 32 dans les huit mondes. Sur les seize
mondes des deux tableaux (3/33/12 est dans les deux), le pilleur perd contre le présent dans un seul monde, avant comme après, et
aucune lignée n'est invincible.

**La marge est mince.** Sur la base d'avant la récolte lointaine (`23bf786f`), le même changement rendait trois contrôles rouges : dans le
monde 7/27/4, le pilleur gagnait 1 duel sur 3 et une lignée 8 rencontres ; dans le monde 44, le grand pilleur avait tout au rang 20 au
jour 25 au lieu de 24. Les bornes de ces trois contrôles, les mondes et les prix n'ont pas changé depuis ; seule la limite des dix premiers a quitté le monde 27 (ADR 0242). Un autre changement peut les faire revenir.

**Pas mesuré** : de vrais joueurs.

**À surveiller** : `raidFirst` par palier, et la part de `raidFirstTired`, les attaques que l'ancien prix aurait bloquées. La part des tutos
« Attaquer » finis monte aussi à cause des attaques rentrées avant le tuto : elle ne dit pas si l'énergie bloquait.

## 2026-12-28 — Le bouclier de nuit passe à 8 h 30 (ADR 0240)

**Demande.** Le propriétaire, le 27/12/2026 au soir : « Mettons un shield de nuit a 8h30. Vaut mieux plus que pas assez ».

**Intention.** Qui dort une vraie nuit n'est pas attaqué, et le joueur présent qui pille garde plus de 25 % de puissance sur celui qui récolte seulement (ADR 0080).

**Changement.** `rivals.night.hours` : 7,5 → **8,5**. Rien d'autre : les pertes de la défense restent à 15,5 %.

**Mesure avant et après**, robots, saisons entières, sur 28bbac63, les huit mondes de `pnpm test:mondes`, en médiane :

| Rythme                     | Rang final   | Puissance (milliers) | Tout au rang 20   | Sortie des eaux, au plus tard |
| -------------------------- | ------------ | -------------------- | ----------------- | ----------------------------- |
| Présent (10 visites)       | 1 puis 1     | 227 puis 228         | jour 23,5 puis 24 | jour 26 puis 26               |
| Grand pilleur (6 pillages) | 1 puis 1     | 257 puis 257         | jour 23 puis 24   | jour 25 puis 26               |
| Quatre visites             | 2 puis 2     | 186 puis 183         | jour 22 puis 22   | jour 24 puis 24               |
| Récolteur (aucun pillage)  | 3 puis 3     | 172 puis 174         | jour 26 puis 27   | jamais puis jamais            |
| Deux visites               | 29 puis 30,5 | 87 puis 90           | jour 22 puis 22   | jour 25 puis 25               |

Le grand pilleur face au récolteur, en puissance (%), et le jour où ses organites sont tous au rang 20. Graines 1 à 8, puis le monde 27 de `human.test.ts` :

| Nuit              | 1   | 2   | 3      | 4   | 5   | 6   | 7   | 8   | monde 27 | médiane des huit |
| ----------------- | --- | --- | ------ | --- | --- | --- | --- | --- | -------- | ---------------- |
| 7 h 30, puissance | 157 | 152 | 130    | 145 | 146 | 143 | 142 | 168 | 125      | 145              |
| 8 h 30, puissance | 160 | 147 | 124    | 148 | 144 | 131 | 141 | 167 | 129      | 146              |
| 7 h 30, jour      | 23  | 23  | 24     | 24  | 24  | 23  | 23  | 23  | 24       | 23               |
| 8 h 30, jour      | 23  | 23  | **25** | 24  | 24  | 24  | 23  | 24  | 25       | 24               |

**Deux contrôles rouges** sur 32 avec les bornes d'avant, dans le même monde 33 (graine 3) : le grand pilleur a tout au rang 20 au jour 25, pour 24 au plus (et sort des eaux au jour 26, pour 25 au plus) ; le
récolteur finit le même jour que lui, alors qu'il devait finir après. Les 172 contrôles de `packages/bots` sont verts.

**Vrai retard ou tirage ?** Les mêmes joueurs sur 40 mondes (graines 1 à 40) :

| Réglage                | Grand pilleur : jour moyen | après le jour 24 | sorti après le jour 25 | Quatre visites : jour moyen | après le jour 23 |
| ---------------------- | -------------------------- | ---------------- | ---------------------- | --------------------------- | ---------------- |
| Nuit de 7 h 30 (avant) | 23,25                      | 1 sur 40         | 1                      | 22,02                       | 0                |
| **Nuit de 8 h 30**     | **23,45**                  | **3 sur 40**     | **4**                  | **21,88**                   | **0**            |

Le grand pilleur finit plus tard dans 12 mondes, le même jour dans 23, plus tôt dans 5 : 0,2 jour de plus en moyenne, avec une erreur type de 0,11. C'est peut-être un léger retard, à peine
plus grand que le hasard des mondes.

**La marge est mince partout.** Avec 8 h 30, le grand pilleur est au jour 24, sa borne, dans quatre autres mondes. Le présent est au jour 25 dans un monde, le seul permis. Le récolteur est au
jour 25, sa borne, dans deux mondes.

**Compensations essayées, aucune retenue.** La prochaine attaque après 6 heures au lieu de 5 (`rivals.incoming.minHours`) remet le grand pilleur au jour 24 au plus dans les 40 mondes, mais le présent
passe au jour 25 dans deux mondes et au jour 26 dans un troisième. Après 4 heures, le grand pilleur du monde 66 passe au jour 25.

**La borne, décidée par le propriétaire le 28/12/2026** (« Oui aux trois, mets en ligne quand c'est prêt » ; la question est citée dans l'ADR 0240). Le grand pilleur a tout au rang 20 au jour 24 au
plus tard, et au jour 25 dans un monde sur huit au plus, jamais après. Dans ce monde-là seulement, il peut sortir des eaux au jour 26 et le récolteur peut finir le même jour que lui. Aucun chiffre du
jeu ne change. **Mesure après** : les 33 contrôles de `pnpm test:mondes` sont verts (32 avant, un de plus pour « un sur huit »).

| Nuit de 8 h 30, graine                | 1   | 2   | 3      | 4   | 5   | 6      | 7      | 8   |
| ------------------------------------- | --- | --- | ------ | --- | --- | ------ | ------ | --- |
| Grand pilleur, tout au rang 20 (jour) | 23  | 23  | **25** | 24  | 24  | 24     | 23     | 24  |
| Grand pilleur, sortie des eaux (jour) | 24  | 24  | **26** | 25  | 25  | 25     | 24     | 25  |
| Récolteur, tout au rang 20 (jour)     | 25  | 27  | **25** | 26  | 27  | jamais | jamais | 27  |

**Une première mesure**, le 27/12, sur 62aee8d3 et l'ancien robot, donnait d'autres rouges : quatre visites, au jour 24 dans les mondes 33, 66 et 88. Ils ont disparu avec la base actuelle.

**Pas mesuré** : une nuit posée sur le sommeil (dans cette mesure, le robot réglait la sienne à 23 h UTC, soit 15 h à son heure, et n'était couvert que 30 minutes pendant qu'il dormait ;
défaut présent depuis le 24/11/2026, corrigé le 28/12/2026, mesures refaites à l'entrée suivante) ; de vrais joueurs ; et les combats entre joueurs, qui tombent une heure de moins par jour sur chaque cible.

**À surveiller** : les attaques subies par palier, et les demi-tours pour cause de nuit. Aucune statistique ne les compte aujourd'hui : ces deux mesures restent à construire.

## 2026-12-28 — La nuit du robot couvre son sommeil (ADR 0240, aucun chiffre du jeu changé)

**Intention.** Le joueur simulé se protège quand il dort, comme le propose l'écran Défense à un vrai joueur.

**Le défaut.** Depuis le 24/11/2026 (cb35c73c), le robot réglait sa nuit à « 23 h » sans tenir compte de l'heure où sa saison commence, 8 h UTC. À son heure, sa nuit
commençait à 15 h et finissait à 23 h (8 heures, jusqu'au 08/12), puis à 22 h 30 (7 h 30), puis à 23 h 30 (8 h 30, ADR 0240). Lui dort de 23 h à 7 h : elle ne couvrait aucune minute
de son sommeil, et 30 minutes avec 8 h 30.

**Changement.** Sa nuit commence quand il se couche, à 23 h de son heure, calculée depuis le début de saison (`packages/bots/src/human.ts`). Un essai le garde (« la nuit du robot
couvre son sommeil », `human.test.ts`). Aucun chiffre du jeu, aucune borne, aucun monde ne change. Aucune autre heure du robot n'a cet oubli : la nuit est la seule heure que le
moteur lit en UTC, et les autres robots (`simulate.ts`, `first-session.ts`) ne règlent pas de nuit.

**Méthode.** Le jeu de eaa157d3 (nuit de 8 h 30), robot d'avant puis robot corrigé, mêmes graines, saisons entières. « Huit » : les mondes de `pnpm test:mondes`. « Quarante » : ces
huit et les graines 1 à 32 de l'audit (monde 1000 + 7 × graine, place 13 × graine modulo 500). Présent : 10 visites, 2 pillages ; grand pilleur : 10 et 6 ; quatre visites : 1
pillage ; récolteur : 10 visites, aucun ; deux visites de 10 minutes, aucun. Dans les moyennes, « jamais » compte pour le jour 28.
« Deux visites » n'est pas le même joueur que dans l'entrée précédente, qui simulait 2 visites de 5 minutes et 1 pillage par jour : ces deux lignes ne se comparent pas.

**Les dates**, tout au rang 20 :

| Mondes, rythme           | Jour moyen       | Médiane      | Pire            | Sortie des eaux, médiane | Sortie, pire    |
| ------------------------ | ---------------- | ------------ | --------------- | ------------------------ | --------------- |
| Huit, présent            | 23,50 puis 23,50 | 24 puis 24   | 25 puis 25      | 25 puis 25               | 26 puis 26      |
| Huit, grand pilleur      | 23,75 puis 23,13 | 24 puis 23,5 | **25 puis 24**  | 25 puis 24,5             | **26 puis 25**  |
| Huit, quatre visites     | 21,88 puis 22,25 | 22 puis 22   | 23 puis 23      | 23 puis 23               | 24 puis 24      |
| Huit, récolteur          | 26,63 puis 26,13 | 27 puis 26   | jamais des deux | jamais puis 27           | jamais des deux |
| Huit, deux visites       | 23,50 puis 23,50 | 24 puis 23,5 | 24 puis 24      | 25 puis 25               | 25 puis 25      |
| Quarante, présent        | 23,73 puis 23,50 | 24 puis 24   | 26 puis 26      | 25 puis 25               | 27 puis 27      |
| Quarante, grand pilleur  | 23,45 puis 23,30 | 24 puis 23   | 25 puis 25      | 25 puis 25               | 26 puis 26      |
| Quarante, quatre visites | 22,00 puis 21,95 | 22 puis 22   | 23 puis 23      | 23 puis 23               | 24 puis 24      |
| Quarante, récolteur      | 26,20 puis 26,30 | 26 puis 26   | jamais des deux | 27 puis 27               | jamais des deux |
| Quarante, deux visites   | 23,15 puis 23,20 | 23 puis 23   | 24 puis 24      | 25 puis 25               | 26 puis 25      |

**Monde par monde**, tout au rang 20, avant puis après :

| Graine / monde / place | 1/11/3     | 2/22/7     | 3/33/12        | 4/44/20    | 5/55/31    | 6/66/3         | 7/77/10         | 8/88/17        | 7/27/4         |
| ---------------------- | ---------- | ---------- | -------------- | ---------- | ---------- | -------------- | --------------- | -------------- | -------------- |
| Présent                | 22 puis 22 | 22 puis 22 | 24 puis 24     | 24 puis 24 | 24 puis 23 | 23 puis **25** | 24 puis 24      | **25** puis 24 | 24 puis 24     |
| Grand pilleur          | 23 puis 24 | 23 puis 22 | **25** puis 23 | 24 puis 24 | 24 puis 24 | 24 puis 23     | 23 puis 21      | 24 puis 24     | 25 puis 24     |
| Grand pilleur, sortie  | 24 puis 25 | 24 puis 23 | **26** puis 24 | 25 puis 25 | 25 puis 25 | 25 puis 24     | 24 puis 22      | 25 puis 25     | 26 puis 25     |
| Quatre visites         | 21 puis 22 | 21 puis 22 | 23 puis 22     | 22 puis 22 | 22 puis 23 | 22 puis 22     | 22 puis 22      | 22 puis 23     | 22 puis 22     |
| Récolteur              | 25 puis 25 | 27 puis 25 | 25 puis 26     | 26 puis 27 | 27 puis 26 | jamais puis 26 | jamais des deux | 27 puis 26     | 26 puis jamais |
| Deux visites           | 23 puis 23 | 24 puis 24 | 24 puis 23     | 24 puis 24 | 22 puis 23 | 23 puis 23     | 24 puis 24      | 24 puis 24     | 23 puis 23     |

**Le reste**, sur les quarante mondes (attaques en moyenne par saison ; puissance, rang et coffres en médiane) :

| Rythme         | Attaques subies | Repoussées | Puissance (milliers) | Rang (pire)            | Coffres      | Parties où une lignée gagne ses 8 rencontres |
| -------------- | --------------- | ---------- | -------------------- | ---------------------- | ------------ | -------------------------------------------- |
| Présent        | 0,70 puis 0,85  | 36 puis 43 | 229 puis 227         | 1 (2) puis 1 (2)       | 324 puis 324 | 1 puis 3                                     |
| Grand pilleur  | 0,35 puis 0,73  | 37 puis 43 | 258 puis 256         | 1 (1) puis 1 (1)       | 324 puis 324 | 3 puis 2                                     |
| Quatre visites | 0,40 puis 0,38  | 38 puis 43 | 186 puis 180         | 2 (4) puis 2 (13)      | 321 puis 320 | 0 puis 0                                     |
| Récolteur      | 0,93 puis 1,08  | 37 puis 36 | 176 puis 176         | 2 (6) puis 2 (5)       | 315 puis 316 | 0 puis 0                                     |
| Deux visites   | 0,40 puis 0,35  | 37 puis 37 | 103 puis 104         | 20 (53) puis 18,5 (44) | 314 puis 314 | 0 puis 0                                     |

**Les mondes 33 et 88**, avant puis après :

| Monde, rythme      | Rang 20        | Attaques subies | Repoussées | Puissance (milliers) | Rang       | Coffres      | Meilleure lignée |
| ------------------ | -------------- | --------------- | ---------- | -------------------- | ---------- | ------------ | ---------------- |
| 33, présent        | 24 puis 24     | 0 puis 2        | 37 puis 41 | 197 puis 195         | 1 puis 1   | 320 puis 319 | 7 puis 7         |
| 33, grand pilleur  | **25 puis 23** | 0 puis 2        | 37 puis 41 | 198 puis 207         | 1 puis 1   | 324 puis 321 | 6,5 puis 6       |
| 33, quatre visites | 23 puis 22     | 0 puis 1        | 37 puis 42 | 179 puis 179         | 3 puis 3   | 321 puis 318 | 6 puis 5,5       |
| 33, récolteur      | 25 puis 26     | 1 puis 2        | 41 puis 30 | 160 puis 166         | 3 puis 3   | 311 puis 308 | 5 puis 5         |
| 33, deux visites   | 24 puis 23     | 1 puis 0        | 41 puis 35 | 104 puis 115         | 18 puis 14 | 315 puis 318 | 6 puis 5         |
| 88, présent        | **25 puis 24** | 1 puis 0        | 32 puis 44 | 235 puis 235         | 1 puis 1   | 320 puis 318 | 6,5 puis **8**   |
| 88, grand pilleur  | 24 puis 24     | 1 puis 0        | 32 puis 44 | 281 puis 282         | 1 puis 1   | 324 puis 317 | 6,5 puis **8**   |
| 88, quatre visites | 22 puis 23     | 1 puis 0        | 36 puis 44 | 194 puis 193         | 1 puis 1   | 322 puis 319 | 6 puis 6,5       |
| 88, récolteur      | 27 puis 26     | 0 puis 1        | 39 puis 37 | 169 puis 175         | 5 puis 4   | 310 puis 312 | 5 puis 5,5       |
| 88, deux visites   | 24 puis 24     | 0 puis 1        | 39 puis 37 | 107 puis 108         | 18 puis 18 | 316 puis 313 | 6,5 puis 6,5     |

**Lecture.** Les anciennes mesures étaient peu faussées. Sur quarante comme sur 80 mondes, aucune date ne bouge de plus d'un quart de jour en moyenne. Le grand pilleur finit 0,15 jour plus
tôt sur quarante mondes (erreur type 0,14), mais 0,06 sur 80 (0,09), avec une médiane au jour 23 avant comme après ; le présent finit 0,2 jour plus tôt sur quarante (0,15) comme sur 80
(0,11). Sur les huit mondes seuls, les écarts sont plus grands et moins sûrs : grand pilleur 0,62 jour plus tôt (0,38), récolteur 0,50 plus tôt (0,42), quatre visites 0,38 plus tard
(0,26). Le joueur à quatre visites perd 3 % de puissance sur quarante mondes (erreur type 1) et 2 % sur 80 (0,6) ; son rang médian ne bouge pas, et le rang 13 est celui d'un seul monde,
le 22, où il était 4e. Le présent perd 1 % de puissance. Les combats, eux, changent : les trois rythmes qui attaquent sont plus souvent attaqués, et repoussent presque tout.

**Pourquoi ils sont plus attaqués.** Le robot se lève à 7 h et attaque aussitôt, alors que sa nuit dure jusqu'à 7 h 30 : 26 matins par saison, il perd ces 30 minutes et avance l'attaque
suivante. C'est la règle du jeu pour tous. Un robot qui attend la fin de sa nuit pour attaquer, essayé hors dépôt sur les quarante mondes, finit 0,5 jour plus tôt en grand pilleur
(erreur type 0,16) et 0,3 jour plus tôt en présent (0,16). Il n'est pas retenu : c'est un autre comportement, pas un correctif.

**Les bornes.** Toutes sont vertes avec le robot corrigé : 33 contrôles de `pnpm test:mondes` et 174 de `packages/bots` (33, et 173 sur 174 avec l'ancien robot, où seul l'essai neuf
échoue). Au ras de leur borne parmi les huit mondes :

- le présent : jour 25 dans un monde, le 66, le seul permis (c'était le 88) ; jour 22, son plancher, dans deux ;
- le grand pilleur : jour 21, son plancher, et sortie au jour 22, dans le monde 77 (sa borne à lui) ; jour 24 dans quatre mondes (11, 44, 55 et 88), avec une sortie au jour 25, la plus
  tardive permise à qui finit au jour 24 ; sortie au jour 23, son plancher, dans le monde 22 ;
- le joueur aux quatre visites : jour 23, son plafond, dans les mondes 55 et 88 (avant, dans le seul monde 33) ;
- le récolteur : jour 25, son plancher, dans les mondes 11 et 22 ; dans le monde 11, un seul jour après le grand pilleur, l'écart exigé ;
- dans le monde 88, une lignée gagne ses huit rencontres ; le contrôle juge la médiane des huit mondes, 7 au plus pour moins de 8.

**Le grand pilleur face au récolteur**, en puissance, médiane des huit mondes : 146 % avec l'ancien robot comme avec le robot corrigé, pour plus de 125 % exigés. Le monde le plus bas,
le 33, reste à 124 % ; la borne juge la médiane.

**Le jour 25 du grand pilleur sert-il encore ?** Pas parmi les huit mondes : les 32 contrôles d'avant l'ADR 0240, avec le jour 24 et la sortie au jour 25, sont verts eux aussi. Mais sur
80 mondes (graines 1 à 72 de l'audit), il sert toujours :

| Sur 80 mondes                                                        | Robot d'avant | Robot corrigé |
| -------------------------------------------------------------------- | ------------- | ------------- |
| Grand pilleur au jour 25 (jamais après)                              | 4             | 3             |
| Grand pilleur sorti des eaux au jour 26 (jamais après)               | 4             | 5             |
| dont fini au jour 24, ce que l'ADR 0240 refuse aussi                 | 0             | 2             |
| Récolteur qui finit le même jour que le grand pilleur (jamais avant) | 1             | 1             |
| Récolteur fini au jour 24, sous son plancher                         | 0             | 3             |
| Présent au jour 25                                                   | 15            | 6             |
| Présent au jour 26                                                   | 2             | 2             |

Si un prochain changement rebattait les huit mondes au hasard, les contrôles du grand pilleur tomberaient environ deux fois sur cinq avec le jour 24, une fois sur cinq avec
l'ADR 0240. Avec le plancher du récolteur, contrôlé dans les deux cas, ce serait environ trois fois sur cinq et deux fois sur cinq. Les bornes du présent et des quatre visites, communes
aux deux choix, ne sont pas comptées. Le choix entre les deux
revient au propriétaire ; aucune borne n'est touchée ici.

**La mesure qui avait fondé la nuit de 7 h 30** (ADR 0080, 08/12/2026), rejouée sur le jeu d'aujourd'hui, 72 mondes de l'audit. Rang médian de fin de saison, p90 entre parenthèses, et
attaques subies en tout ; « trois » : 3 visites, 1 pillage :

| Nuit, pertes de la défense | « trois », ancien robot | « trois », corrigé | « deux », ancien robot | « deux », corrigé |
| -------------------------- | ----------------------- | ------------------ | ---------------------- | ----------------- |
| 8 h, 15 %                  | 6 (11), 32              | 6,5 (12), 60       | 17 (32), 33            | 21,5 (35), 37     |
| 7 h 30, 15,5 %             | 6 (14), 24              | 6 (13), 40         | 20 (32), 25            | 21 (35), 43       |
| **8 h 30, 15,5 %**         | 6 (12), 20              | 6 (16), 49         | 19 (32), 28            | 19 (34), 25       |

- Le recul mesuré alors, de 8 h à 7 h 30, ne se voit presque plus : 0,2 rang pour « trois » (erreur type 0,5), 1,2 pour « deux » (0,8). Le jeu a changé depuis, le robot aussi.
- De 7 h 30 à 8 h 30, celui qui vient deux fois par jour gagne 4 % de puissance (erreur type 1,5) et 1,8 rang (0,9). Pour « trois », rien de mesurable.
- 7 h 45 avait été écarté parce que l'avance du pilleur sur le récolteur y tombait dans le monde 27. Le robot corrigé y trouve encore la plus petite : 19 %, contre 30 % à 7 h 30, 28 % à
  8 h 30, et 44 % à 8 h avec 15 % de pertes. Un seul monde : cela ne prouve rien sur la durée.

**Pas mesuré** : de vrais joueurs ; les combats entre joueurs ; ces mesures sur l'ancien jeu du 08/12 ; les autres tableaux du journal, qui n'ont pas été rejoués un par un.

## 2026-12-28 — La première heure, l'énergie se remplit dès qu'elle est vide (ADR 0246)

**Intention :** un nouveau joueur qui joue bien n'est jamais arrêté par l'énergie pendant sa première heure.

**Changement :** `energy.firstRefillSeconds`, 3 600. Pendant cette heure, une énergie trop basse pour la sortie la plus chère (3) revient à 10.
Aucun autre chiffre.

**Mesure**, avec et sans ce changement, sur `505ebf56` : ce chantier fusionné avec la nuit de 8 h 30 et le robot corrigé (ADR 0240). « Sans » : le même jeu,
`firstRefillSeconds` à 1 seconde. Il redonne monde par monde les dates de l'entrée précédente, « La nuit du robot couvre son sommeil ». Une seule mesure date d'avant cette fusion et est signalée.

**La première heure**, huit parties neuves. « Joue bien » fait un geste toutes les 2 secondes ; « guidé » n'envoie qu'une
sortie à la fois jusqu'au palier 4. Médiane, puis pire partie.

|                                        | Joue bien, avant      | Joue bien, après      | Guidé, avant          | Guidé, après          |
| -------------------------------------- | --------------------- | --------------------- | --------------------- | --------------------- |
| Temps en attentes d'une minute ou plus | 42 min 36 (45 min 27) | 26 min 17 (30 min 34) | 40 min 31 (48 min 48) | 26 min 46 (30 min 54) |
| La plus longue attente                 | 7 min 03 (9 min 55)   | 2 min 30 (3 min 07)   | 8 min 06 (12 min 05)  | 2 min 48 (2 min 59)   |
| Récoltes et chasses                    | 19                    | 56,5                  | 13                    | 53,5                  |
| Niveaux de bâtiments à 1 h             | 29,5                  | 30                    | 26,5                  | 28                    |

**Ce qui freine pendant ces attentes** (joue bien ; part du temps d'attente, plusieurs freins à la fois) :

|                                                      | Avant | Après |
| ---------------------------------------------------- | ----- | ----- |
| Plus d'énergie                                       | 91 %  | 0 %   |
| Les trois sorties sont dehors                        | 5 %   | 49 %  |
| Il reste une sortie, mais tous les lieux se reposent | 3 %   | 51 %  |
| Une récolte est en route                             | 12 %  | 77 %  |
| Un chantier est en cours                             | 78 %  | 83 %  |
| Les ressources manquent pour bâtir                   | 59 %  | 43 %  |

**Lecture :** l'énergie ne bloque plus. Les trajets et le repos des lieux prennent aussitôt sa place, à parts égales. La plus longue attente
est trois fois plus courte, pas nulle.

**La 61e minute** (mesurée avant la fusion, sur `28bbac63`) : l'énergie part pleine, le joueur envoie encore environ six sorties. De la 70e à la 80e minute, il ne peut plus rien
envoyer. Sans ce changement, il en est là depuis la 20e minute.

**Une partie née en cours de saison.** Les mêmes huit mondes et le même robot, nés aux jours 9, 14 et 20. Ce robot ne pille pas et ne se sert pas de l'alliance : l'énergie en plus
ne lui sert qu'à récolter et à chasser. Médiane, puis pire partie, sans la règle puis avec :

| Né au jour, robot | Attentes d'une minute ou plus                    | La plus longue attente                        | Récoltes et chasses | Palier à 1 h | Niveaux à 1 h |
| ----------------- | ------------------------------------------------ | --------------------------------------------- | ------------------- | ------------ | ------------- |
| 9, joue bien      | 39 min 13 (42 min 01) puis 22 min 17 (26 min 55) | 5 min 28 (10 min 55) puis 2 min 30 (3 min 04) | 19 puis 59,5        | 9 puis 9     | 29,5 puis 39  |
| 9, guidé          | 37 min 36 (42 min 15) puis 23 min 56 (30 min 27) | 5 min 21 (10 min 54) puis 2 min 39 (3 min 07) | 15,5 puis 53,5      | 9 puis 9     | 28,5 puis 35  |
| 14, joue bien     | 39 min 20 (41 min 02) puis 26 min 15 (31 min 03) | 7 min 37 (10 min 36) puis 3 min 01 (4 min 27) | 18,5 puis 50        | 10 puis 10   | 37 puis 39,5  |
| 14, guidé         | 36 min 33 (44 min 28) puis 25 min 49 (35 min 05) | 8 min 05 (10 min 45) puis 2 min 47 (4 min 20) | 17,5 puis 48        | 10 puis 10   | 36 puis 39,5  |
| 20, joue bien     | 38 min 23 (44 min 32) puis 26 min 16 (32 min 16) | 7 min 40 (10 min 13) puis 2 min 48 (3 min 44) | 18,5 puis 54        | 12 puis 12   | 34 puis 41    |
| 20, guidé         | 36 min 05 (43 min 18) puis 24 min 27 (31 min 50) | 5 min 11 (10 min 27) puis 2 min 29 (4 min 01) | 17 puis 48          | 12 puis 12   | 36 puis 41    |

Le gain est le même qu'au jour 1. En pleine saison, tout s'ouvre dès la première chasse gagnée : le joueur a plus à bâtir, et la règle lui donne jusqu'à dix niveaux de plus à une heure.

**Un présent qui reste toute sa première heure.** Le présent (dix visites, deux pillages par jour), première visite d'une heure entière au lieu de 15 minutes, né aux jours 1, 9 et 18,
mêmes huit mondes que la saison. Médianes, sans la règle puis avec :

| Né au jour | Sorties dans l'heure | Niveaux le soir même | Un jour après | Trois jours après | Puissance trois jours après | Puissance à la fin | Rang à la fin (pire)   |
| ---------- | -------------------- | -------------------- | ------------- | ----------------- | --------------------------- | ------------------ | ---------------------- |
| 1          | 12,5 puis 41,5       | 60 puis 60           | 81,5 puis 81  | 118 puis 118      | 9,2 k puis 9,3 k            | 227 k puis 224 k   | 1 (1) puis 1 (1)       |
| 9          | 16 puis 23           | 84 puis 84           | 109 puis 109  | 140 puis 140      | 18,9 k puis 18,9 k          | 163 k puis 158 k   | 3,5 (7) puis 4 (7)     |
| 18         | 16,5 puis 21,5       | 79 puis 83           | 109 puis 109  | 133 puis 134      | 16,1 k puis 18,0 k          | 58 k puis 60 k     | 60,5 (87) puis 58 (76) |

- Né au jour 1, avec la règle : tout au rang 20 aux jours 22, 22, 24, 23, 24, 24, 24, 23, sortie des eaux aux jours 23, 23, 25, 25, 25, 25, 25, 24. Il tient les bornes du présent
  (sans la règle : 23, 22, 24, 23, 23, 23, 24, 23).
- Né au jour 9 ou 18, il finit derrière le présent né au jour 1 du même monde, dans les huit mondes : au plus près, 190 k contre 230 k, monde 55. Un seul a tout au rang 20, au jour 27.
- Les niveaux gagnés dans la première heure sont rattrapés le lendemain. Né au jour 1 ou 9, la puissance l'est aussi. Né au jour 18, il en garde un peu : un jour après,
  6,1 k puis 8,1 k en médiane, soit 22 % de plus en moyenne (erreur type 14) ; 9 % à trois jours (6), 6 % à la fin (4). Trop peu de mondes pour en être sûr, et il finit à 30 % au plus de la
  puissance du joueur né au jour 1 et resté une heure dans le même monde (32 % au plus face au présent du tableau de saison).

**La saison** (`packages/bots/mondes`, mêmes huit mondes, même ordre qu'à l'entrée précédente : 11, 22, 33, 44, 55, 66, 77, 88). « Sans » est le robot corrigé, nuit de 8 h 30, sans la règle : ce sont les
dates de l'entrée précédente. Jour où tout est au rang 20, monde par monde ; sortie des eaux et puissance, médianes. « Jamais » compte pour le jour 28.

| Rythme         | Rang 20, sans la règle             | Rang 20, avec                  | Sortie, sans | Sortie, avec | Puissance, sans | Puissance, avec |
| -------------- | ---------------------------------- | ------------------------------ | ------------ | ------------ | --------------- | --------------- |
| Présent        | 22, 22, 24, 24, 23, 25, 24, 24     | 22, 24, 24, 23, 25, 23, 23, 24 | 25           | 24,5         | 226 k           | 225 k           |
| Grand pilleur  | 24, 22, 23, 24, 24, 23, 21, 24     | 23, 23, 24, 24, 24, 23, 21, 23 | 24,5         | 24           | 254 k           | 254 k           |
| Quatre visites | 22, 22, 22, 22, 23, 22, 22, 23     | les mêmes                      | 23           | 23           | 181 k           | 183 k           |
| Récolteur      | 25, 25, 26, 27, 26, 26, jamais, 26 | 25, 26, 27, 27, 26, 26, 27, 27 | 27           | 27,5         | 174 k           | 170 k           |
| Deux visites   | 23, 24, 23, 24, 23, 23, 24, 24     | 24, 23, 25, 23, 23, 23, 24, 24 | 25           | 25           | 112 k           | 114 k           |

La règle ne pousse personne : chez le présent, le grand pilleur et « deux visites », des mondes avancent et d'autres reculent, d'un jour en général,
de deux dans quatre mondes (présent, 22, 55 et 66 ; « deux visites », 33). Le récolteur recule d'un jour dans trois mondes et finit enfin dans le 77.
« Quatre visites » ne bouge que dans le monde 11, de 2 % de puissance : sa première
visite dure 15 minutes et la suivante vient quatre heures plus tard. « Deux visites » : deux visites de 10 minutes, aucun pillage, comme à l'entrée précédente.

**Les bornes.** Les 33 contrôles de `pnpm test:mondes` passent. Au ras de leur borne, avec la règle :

- le grand pilleur : aucun des huit mondes au jour 25. Jour 24 dans trois (33, 44 et 55), avec une sortie au jour 25, la plus tardive permise à qui finit au jour 24 ; jour 21, son plancher, et
  sortie au jour 22, dans le monde 77 ;
- le présent : jour 25 dans un monde, le 55, le seul permis (sans la règle, le 66) ; jour 22, son plancher, dans le 11 ;
- le joueur aux quatre visites : jour 23, son plafond, dans les mondes 55 et 88, comme sans la règle ;
- le récolteur : jour 25, son plancher, dans le monde 11, deux jours après le grand pilleur.

Les bornes, sur 96 mondes (les seize de l'ADR 0241, les 32 de ses duels et 48 autres), présent et grand pilleur seuls :

| Sur 96 mondes                                  | Sans la règle | Avec  |
| ---------------------------------------------- | ------------- | ----- |
| Grand pilleur au jour 25 (jamais après)        | 4             | 3     |
| Grand pilleur sorti des eaux au jour 26        | 5             | 4     |
| dont fini au jour 24, ce que l'ADR 0240 refuse | 1             | 1     |
| Présent au jour 25                             | 11            | 11    |
| Présent au jour 26 ou après                    | 2             | 4     |
| Tout au rang 20, jour moyen, grand pilleur     | 23,20         | 23,29 |
| Tout au rang 20, jour moyen, présent           | 23,36         | 23,49 |

La règle n'avance ni ne retarde ces deux joueurs : +0,09 jour pour le grand pilleur (erreur type 0,08), +0,13 pour le présent (0,09).

**Le défi du premier jour devient plus facile.** Sur 24 débutants, 12 le réussissaient avant, 20 après : plus d'énergie, plus de chasses et de
récoltes. Question posée au propriétaire le 28/12/2026 : « Acceptes-tu que le défi du premier jour devienne plus facile, avec environ
8 débutants sur 10 qui le réussissent ? » Sa réponse : « Accepté ». Le contrôle « le défi reste un défi » garde sa règle et se lit sur 24 graines ;
les huit premières le réussissent toutes.

**Le duel du grand pilleur contre le présent.** Un contrôle de `packages/bots` était rouge (191 verts sur 192) : « Le combattant passe devant le fermier », graine 7, monde 27, place 4. Le
pilleur y gagne 1 point sur 3 contre le présent, il lui en fallait 2. Rejoué sur `505ebf56` : il en gagne 2 contre le récolteur et 2 contre le paisible. Il ne perd que contre le présent, qui
pille aussi, deux fois par jour.

- **Sa cause.** Dans les 96 mondes essayés, celui qui attaque gagne toujours : chacun prend un point, et le troisième va à qui garde les troupes qui valent le plus. Ici, il se joue à 0,2 % :
  130 428 contre 130 710. Sans la règle, le pilleur l'emportait de 12 % (140 908 contre 125 792). Avec elle, il finit avec 1 924 troupes au lieu de 2 021, le présent avec 1 617 au lieu de
  1 588.
- **Sa fréquence.** Le pilleur perd dans 1 monde sur 96 sans la règle (1/27/4), dans 3 avec elle (7/27/4, 1/27/4 et 3/27/4). Les trois sont le monde 27, place 4 ; aucun ailleurs.
- **La règle n'affaiblit pas le pilleur.** Son avance médiane en troupes restantes passe de 22 % à 24 % ; monde par monde, elle monte de 0,8 % en moyenne (erreur type 0,7). Deux mondes de plus
  perdus sur 96, c'est ce que le hasard peut donner.
- **C'est ce monde qui est à part.** Avec seize autres graines (8 à 23) dans ce même monde 27, place 4, le pilleur perd 5 fois sans la règle et 2 fois avec. Les dix-neuf graines ensemble : 6 puis 5.
  Le contrôle passait avant par la graine choisie, pas parce que ce monde était sûr.
- **Décision du propriétaire, le 28/12/2026.** Question : « Es-tu d'accord pour que le gros attaquant doive battre au moins 8 fois sur 10, sur plusieurs mondes, un joueur qui attaque moins que lui,
  au lieu de devoir gagner dans ce seul monde d'essai ? » Réponse : « Oui tant que le gros joueur pilleur reste globalement plus puissant ça me va. » Le duel contre le présent se juge donc dans
  `tournoi-mondes.test.ts` seulement (80 % des paires de quatre mondes, inchangé) ; `tournoi.test.ts` garde ses 2 points sur 3 contre le récolteur et le paisible. Sa condition est tenue :
  93 mondes sur 96, et 254 k de puissance contre 225 k.

Ni borne, ni monde, ni prix n'ont été touchés.

**Pas mesuré** : de vrais joueurs ; les parties nées avant la mise en ligne, qui n'en profitent pas ; un joueur né en cours de saison qui pille ou se sert de l'alliance dès sa première
heure ; la 61e minute après la fusion.

**Pour rejouer.** Première heure : graine / monde / place 1/10/4, 2/17/10, 3/24/25, 4/31/60, 5/38/120, 6/45/200, 7/52/300, 8/59/450 (celles de
`first-session.test.ts`), nées au jour 1, dix heures après le début de la saison. « Joue bien » fait un geste toutes les 2 secondes ; « guidé », le
même, n'envoie qu'une sortie à la fois jusqu'au palier 4. Ce programme est hors du dépôt, avec sa façon de le lancer, dans
`C:/Users/thier/Desktop/origins-27/reports/outils-premiere-heure/`. Défi : `simulate(PROFILES.debutant, graine, 6 * 3600, { huntsWon: 99 })`,
graines 1 à 24. Nés en cours de saison : les mêmes graines, dix heures après le début du jour 9, 14 ou 20. Duels, 48 mondes : les seize de l'ADR 0241, puis graine 20 + i, monde 100 + 13 × i, place 1 + (7 × i modulo 50), i de 0 à 31 ; 48 autres : graine
101 + i, monde 2000 + 17 × i, place 1 + (11 × i modulo 500), i de 0 à 47.

## 2026-12-28 — Dix quêtes du jour de plus (ADR 0247)

**Intention :** des quêtes plus drôles, surtout d’alliance, sans changer le rythme de la saison.

**Changement :** dix quêtes de plus dans le tirage du jour, et `quests.approachHours` : 1, le prix au plus du rapprochement, en heures de
production. L’objectif d’aide est à 5.

**Les robots font ces quêtes exprès.** Sans cela, ils ne donnaient presque jamais pour la quête et ne se rapprochaient jamais : un joueur le
ferait (`packages/bots/src/quest-orders.ts`).

**Mesure**, saisons entières. « Sans » : le jeu en ligne, `2d7f01c1` (nuit de 8 h 30, robot corrigé, énergie de la première heure) ; il
redonne monde par monde les dates de l’entrée précédente. « Avec » : `bc726d93`, le même jeu et ce chantier. « Huit » : les mondes de
`pnpm test:mondes`. « Quarante » : ces huit et les graines 1 à 32 de l’audit (monde 1000 + 7 × graine, place 13 × graine modulo 500).
Paisible : deux visites de 10 minutes, aucun pillage. « Jamais » compte pour le jour 28. Entre parenthèses, l’erreur type.

**Quêtes et coffres**, quarante mondes, sans puis avec :

| Rythme         | Quêtes finies par jour (sur 5) | Jours où les cinq sont finies | Coffres de héros ouverts par saison |
| -------------- | ------------------------------ | ----------------------------- | ----------------------------------- |
| Grand pilleur  | 3,97 puis 4,28                 | 24 % puis 44 %                | 324 puis 337                        |
| Présent        | 3,97 puis 4,30                 | 25 % puis 45 %                | 324 puis 338                        |
| Quatre visites | 3,86 puis 4,22                 | 23 % puis 42 %                | 320 puis 335                        |
| Récolteur      | 3,95 puis 4,26                 | 23 % puis 43 %                | 314 puis 329                        |
| Paisible       | 3,65 puis 4,05                 | 17 % puis 32 %                | 313 puis 328                        |

**Les dates et la puissance**, quarante mondes, sans puis avec, en moyenne :

| Rythme         | Tout au rang 20 (jour) | Écart        | Sortie des eaux (jour) | Puissance (milliers) | Écart        |
| -------------- | ---------------------- | ------------ | ---------------------- | -------------------- | ------------ |
| Grand pilleur  | 23,13 puis 23,13       | 0,00 (0,19)  | 24,15 puis 24,18       | 255 puis 259         | +2,0 % (1,2) |
| Présent        | 23,60 puis 23,35       | −0,25 (0,19) | 24,63 puis 24,38       | 225 puis 227         | +0,8 % (0,7) |
| Quatre visites | 21,95 puis 21,68       | −0,28 (0,11) | 23,15 puis 22,82       | 178 puis 181         | +2,1 % (1,4) |
| Récolteur      | 26,30 puis 26,32       | +0,03 (0,17) | 27,45 puis 27,32       | 174 puis 177         | +1,8 % (0,9) |
| Paisible       | 23,25 puis 22,65       | −0,60 (0,09) | 24,52 puis 24,02       | 100 puis 94          | −5,0 % (2,2) |

**Les huit mondes**, tout au rang 20, dans l’ordre 11, 22, 33, 44, 55, 66, 77, 88 :

| Rythme                | Sans                           | Avec                               |
| --------------------- | ------------------------------ | ---------------------------------- |
| Présent               | 22, 24, 24, 23, 25, 23, 23, 24 | 22, 24, 22, 22, 23, 24, 25, 24     |
| Grand pilleur         | 23, 23, 24, 24, 24, 23, 21, 23 | 22, 23, 22, 23, 24, 22, 21, 24     |
| Grand pilleur, sortie | 24, 24, 25, 25, 25, 24, 22, 24 | 23, 24, 23, 24, **26**, 23, 22, 25 |
| Quatre visites        | 22, 22, 22, 22, 23, 22, 22, 23 | 21, 21, 23, 22, 22, 21, 20, 22     |
| Récolteur             | 25, 26, 27, 27, 26, 26, 27, 27 | 26, 27, 27, 27, 25, 26, jamais, 27 |

**Contrôles :** `packages/bots` 195 sur 195, « il n’est pas premier d’office » compris, rouge avant la fusion. `pnpm test:mondes` avait **un
rouge sur 33, le monde 55** (5/55/31) : le grand pilleur y a tout au rang 20 au jour 24, comme sans les quêtes, mais il sort des eaux au
jour 26. La borne était 25 pour qui finit au jour 24 (ADR 0240). Le propriétaire a accepté le jour 26 dans un monde sur huit au plus, quel que
soit le jour où il a fini (« Oui aux deux », ADR 0247). Le monde 88, rouge à la mesure d’avant, est vert : le présent y finit au jour 24.

**Vrai retard ou tirage ?** Sur quarante mondes, le grand pilleur sort au jour 26 dans 2 mondes sans les quêtes et dans 2 avec, et ses dates
moyennes ne bougent pas. Mais finir au jour 24 et sortir au jour 26, ce que la borne refusait, arrive dans 0 monde sans et dans 1 avec, celui-ci.
La même chose arrivait dans 1 monde sur 96 avant ce chantier (entrée précédente). Rien ne montre un retard ; un seul cas ne prouve pas non plus
son absence. Aucun monde, aucun prix n’a été touché.

**Le gros pilleur reste devant.** Il est plus puissant que le présent dans 38 mondes sur 40 sans les quêtes, dans les 40 avec. Il gagne le duel
contre le présent dans 38, puis 40, et contre le récolteur et le paisible dans les 40, avant comme après. Dans les huit mondes, sa puissance
médiane face au récolteur passe de 146 % à 152 %.

**Le paisible finit plus tôt, mais moins puissant** : 5 % de puissance en moins et environ 3 rangs perdus (22,4 puis 25,6 en moyenne, erreur
type 1,4). Quatre contrôles de `packages/bots/src/tournoi.test.ts` jouent ce rythme, dans un seul monde : le duel perdu contre le pilleur, la
part de son héros (deux contrôles) et ses lignées. Aucun ne surveille ses dates, sa puissance ni son rang.

**Pourquoi : le trajet vers l’allié.** Le paisible seul, sur 80 mondes (les quarante et les graines 33 à 72), comparé au jeu en ligne :

| Robot                             | Puissance    | Rangs perdus | Récoltes et chasses aux prédateurs, par saison | Quêtes finies par saison |
| --------------------------------- | ------------ | ------------ | ---------------------------------------------- | ------------------------ |
| Jeu en ligne, sans les dix quêtes | 102 326      |              | 245                                            | 98                       |
| Avec, tel quel                    | −5,8 % (1,5) | 4,1 (1,2)    | 226                                            | 110                      |
| Avec, sans faire de don exprès    | −6,7 % (1,5) | 4,8 (1,1)    | 226                                            | 105                      |
| Avec, sans partir vers l’allié    | −2,0 % (1,1) | 1,0 (0,7)    | 243                                            | 106                      |
| Avec, en partant en fin de visite | −0,8 % (1,4) | 0,6 (0,8)    | 244                                            | 107                      |

Le robot part au début de sa visite de 10 minutes, pour 23 minutes de trajet en moyenne, 3,8 fois par saison. Pendant ce temps, aucune cellule
ne sort : il perd presque toute la visite. S’il part en fin de visite, la perte ne se distingue plus du hasard, mais il ne finit qu’environ
la moitié de ces quêtes : ses cellules sont souvent dehors, et on ne part pas sans elles. Rien ne montre que le tirage y soit pour quelque chose : le paisible finit plus
de quêtes et ouvre plus de coffres presque chaque jour, et rate moins de quêtes hors de sa portée. L’écart de −2,0 % sans trajet
n’est pas expliqué ; il peut être du hasard. Le départ en fin de visite a été essayé hors du dépôt : le robot n’a pas changé.

**Le présent** finit au jour 26 dans 1 monde sur 40, dans aucun sans les quêtes ; au jour 25 ou après dans 5, contre 6 sans.

**Un biais des robots :** ils n’espionnent jamais. La quête d’espionnage, toujours ratée, sort moins souvent avec dix quêtes de plus : une
part de la hausse des quêtes finies vient de là, pas des quêtes.

**Pas mesuré :** le bonjour et l’émoji, qui demandent un autre humain dans l’alliance (les robots n’en ont pas) ; une visite par jour ; un
joueur né en cours de saison ; de vrais joueurs.

**À surveiller :** les coffres pris le jour même par quête (`QUEST_GESTURES`) ; ceux rangés à minuit ne sont pas comptés.

## 2026-12-28 — Un rival pillé garde sa rancune (ADR 0249, aucun chiffre du jeu changé)

**Intention :** un rival pillé cherche à se venger pendant environ 26 heures, comme annoncé le 07/12/2026. Le nombre d'attaques ne
devrait presque pas bouger : elles viennent plus souvent de ceux qu'on a pillés.

**Changement :** aucun chiffre. `grudgeHours` (24) et les envies de chaque caractère restent. Le moteur effaçait la rancune à minuit,
à chaque visite et à chaque ordre ; il la garde maintenant jusqu'à sa fin (`packages/core/src/grudge.ts`).

**Correction de l'entrée du 07/12/2026.** Elle disait que la rancune « vaut aussi après un pillage raté ». C'est faux, et ça l'était
déjà ce jour-là : seul un pillage réussi ferme la place, donc seul un pillage réussi laisse une rancune. La règle ne change pas.

**Méthode.** Le jeu de `2d7f01c1`, puis celui de `7cebea27`, saisons entières de 27 jours, mêmes graines. Quarante mondes : les huit de `pnpm test:mondes`, puis
graine 101 + i, monde 2000 + 17 × i, place 1 + (11 × i modulo 500), i de 0 à 31 ; « 160 » continue jusqu'à i = 151. « 10/2 » se lit 10 visites et 2 pillages par jour ;
les visites durent 5 minutes, ou 10 quand c'est écrit. « Le soir » : une visite à 7 h, l'autre à 23 h, au début de la nuit protégée, avec le pillage le soir. Le robot
habituel ne vient jamais le soir : pour lui, l'heure de la seconde visite a été changée dans une copie. L'erreur type est entre parenthèses, après l'écart moyen par saison.

**Avant puis après**, en moyenne par saison :

| Rythme              | Mondes | Puissance            | Écart            | Attaques subies | Écart        | Butin perdu, écart (milliers) | Rang, écart  |
| ------------------- | ------ | -------------------- | ---------------- | --------------- | ------------ | ----------------------------- | ------------ |
| 2/2                 | 160    | 42 922 puis 43 351   | +1,00 % (1,89 %) | 8,69 puis 8,56  | −0,14 (0,18) | −26 (27)                      | −1,17 (4,39) |
| 2/2, les quarante   | 40     | 51 673 puis 52 081   | +0,79 % (3,52 %) | 6,72 puis 6,70  | −0,03 (0,49) | +12 (76)                      | −1,05 (9,15) |
| 2 × 10 min, 1       | 40     | 115 972 puis 116 486 | +0,44 % (0,46 %) | 0,35 puis 0,35  | 0            | 0 (0)                         | −0,50 (0,39) |
| 2 × 10 min, 2       | 40     | 121 068 puis 121 399 | +0,27 % (0,47 %) | 0,88 puis 0,85  | −0,03 (0,03) | −7 (7)                        | −0,73 (0,72) |
| Le soir, 5 min, 1   | 160    | 35 521 puis 36 132   | +1,72 % (1,48 %) | 9,08 puis 8,91  | −0,17 (0,12) | −18 (15)                      | −2,25 (2,16) |
| Le soir, 10 min, 1  | 160    | 79 527 puis 80 131   | +0,76 % (0,59 %) | 1,27 puis 1,25  | −0,03 (0,06) | −12 (13)                      | −0,73 (0,92) |
| 3/1                 | 40     | 142 879 puis 142 608 | −0,19 % (0,23 %) | 0,40 puis 0,40  | 0            | 0 (0)                         | +0,13 (0,15) |
| 10/2                | 40     | 221 804 puis 222 467 | +0,30 % (0,26 %) | 1,00 puis 0,97  | −0,03 (0,03) | −2 (1)                        | 0            |
| 10/6, grand pilleur | 40     | 251 792 puis 251 762 | −0,01 % (0,05 %) | 0,95 puis 0,95  | 0            | −5 (3)                        | 0            |

La médiane des écarts est zéro partout, pour les quatre mesures. Le récolteur et le paisible, qui ne pillent jamais, sont identiques avant et après : ils n'ont pas
de rancune, ils servent seulement de témoins. En 2/2, l'écart en pourcentage pris monde par monde vaut +6,7 % (3,4 %), parce que quelques mondes très bas doublent ou triplent ; le tableau
donne l'écart entre les moyennes. La puissance médiane y passe de 33 420 à 31 309, avec 54 mondes en hausse, 48 égaux et 58 en baisse.

**Les limites.** Pas de perte visible. Avec une marge de deux erreurs types environ, une perte de moins de 3 % n'est pas exclue en 2/2, de moins de 1,2 % le soir en 5 minutes, de
moins de 1 % dans les autres rythmes qui pillent.

**La rancune est lue.** Sur les rancunes dues à une annonce, comptées avant puis après : 2/2, 736 sur 2 338 puis 2 377 sur 2 377 ; 10/2, 23 sur 756 puis 753 sur 753 ; 10/6, 84 sur 1 563 puis
toutes ; le soir, 10 minutes, 555 sur 1 434 puis 1 446 sur 1 446. Les annonces menées par un rival pillé : 1 496 puis 1 898, 428 puis 598, 970 puis 1 264, 746 puis 979.

**Sans effet boule de neige.** Une saison qui change au jour 5 change tout le reste. À chaque annonce hors de la nuit protégée, dans une partie de l'ancien moteur, on a donc calculé, sur le même état, la force attendue de
l'attaquant et la chance qu'il passe la défense, avec l'ancienne puis la nouvelle règle. À part, les annonces où aucun pillard n'est parmi les voisins :

| Rythme             | Annonces | Force attendue            | Chance de passer     | Sans pillard : force | Sans pillard : chance |
| ------------------ | -------- | ------------------------- | -------------------- | -------------------- | --------------------- |
| 2/2                | 6 871    | 1 945 puis 1 932 (−0,7 %) | 20,11 % puis 20,06 % | +0,9 %               | 7,64 % puis 7,93 %    |
| 2 × 10 min, 1      | 1 740    | 1 952 puis 1 937 (−0,8 %) | 1,43 % puis 1,43 %   | +0,6 %               | 0,88 % puis 0,88 %    |
| 2 × 10 min, 2      | 1 744    | 1 950 puis 1 925 (−1,3 %) | 2,27 % puis 2,17 %   | +1,4 %               | 0,64 % puis 0,64 %    |
| Le soir, 5 min, 1  | 11 711   | 2 025 puis 2 015 (−0,5 %) | 12,61 % puis 12,57 % | +0,4 %               | 3,15 % puis 3,19 %    |
| Le soir, 10 min, 1 | 11 887   | 2 064 puis 2 051 (−0,6 %) | 1,72 % puis 1,71 %   | +0,3 %               | 0,77 % puis 0,77 %    |
| 3/1                | 1 739    | 1 965 puis 1 945 (−1,0 %) | 2,05 % puis 2,06 %   | +0,8 %               | 1,05 % puis 1,05 %    |
| 10/2               | 1 743    | 1 977 puis 1 933 (−2,2 %) | 2,33 % puis 2,33 %   | +2,3 %               | 1,20 % puis 1,20 %    |
| 10/6               | 1 754    | 1 966 puis 1 866 (−5,1 %) | 1,86 % puis 1,85 %   | +2,0 %               | 0,69 % puis 0,74 %    |

Une rancune donne du poids au défensif et à l'opportuniste, donc en retire au pillard, qui frappe le plus fort. Sans pillard voisin, c'est l'inverse : l'attaque attendue monte un peu.

**Les duels du grand pilleur**, quarante mondes. Toutes paires, contre 10/2 : 94,0 % puis 93,9 % (il en faut 80) ; même monde : 40 puis 39 sur 40. Contre 3/1, 2/2, le récolteur et le paisible : toujours,
avant comme après. Aucune borne n'a bougé.

**Pourquoi 2/2 finit si bas.** Ce n'est pas la rancune, et c'était déjà vrai avant. Puissance médiane à l'ancien moteur, quarante mondes :

| Visites        | Aucun pillage | Un pillage | Deux pillages |
| -------------- | ------------- | ---------- | ------------- |
| 2 × 5 minutes  | 79 558        | 81 190     | **34 237**    |
| 2 × 10 minutes | 100 211       | 118 474    | 125 954       |

Ni les visites courtes seules, ni les pillages seuls : les deux ensemble. Sur seize mondes, nouveau moteur, une cause retirée à la fois :

| 2/2 en visites de 5 minutes                          | Puissance moyenne | Écart (erreur type) | Attaques subies |
| ---------------------------------------------------- | ----------------- | ------------------- | --------------- |
| Tel quel                                             | 53 940            |                     | 7,06            |
| Aucune rancune                                       | 54 038            | +98 (2 708)         | 6,44            |
| Pertes en pillage réduites (987 puis 411)            | 93 315            | +39 374 (7 506)     | 0,50            |
| Aucune attaque de rival ne passe                     | 99 716            | +45 776 (5 834)     | 0               |
| Un pillage à chaque visite, au lieu de deux le matin | 52 498            | −1 442 (9 493)      | 7,13            |

Il perd 987 cellules filles par saison en pillant, et part avant de les avoir remplacées : 5 naissances lancées par saison après un pillage du matin, contre 22 en visites de 10 minutes. Les rivaux passent
alors sa défense, surtout entre 12 h et 16 h, et emportent des ressources. Il finit avec 417 cellules filles au lieu de 1 016, et autant de niveaux d'organites. **Supposé :** qu'une petite armée se
refait mal ensuite, ce qui creuse l'écart de jour en jour ; et qu'un vrai joueur s'en sort mieux, car ce robot n'utilise pas la file des naissances. C'est un autre sujet, noté ici sans rien changer.

**Pas mesuré :** de vrais joueurs ; des pillages entre humains ; ce qui a changé depuis `2d7f01c1` (les dix quêtes). `pnpm test:mondes` est passé avec elles (34 sur 34, le 28/12 sur `cb66c63e`).

**Pour rejouer :** `C:/Users/thier/Desktop/origins-27/reports/rancune/saisons/LISEZ-MOI.txt`, hors du dépôt.

## 2026-12-28 — La première heure compte le temps joué (ADR 0248)

**Intention :** qui joue trois minutes puis revient deux heures plus tard retrouve le reste de sa première heure.

**Changement :** `energy.firstRefillPauseSeconds`, 120 : entre deux signes, l'heure perd deux minutes au
plus ; une absence en coûte donc deux, sauf si le réseau coupe au départ (ADR 0248). `energy.firstRefillWithinSeconds`, 86 400 :
l'heure se joue dans les 24 heures après la naissance. L'énergie est pleine à la fin de chaque fenêtre de deux minutes, et la récolte automatique
garde de quoi faire la sortie la plus chère (3) tant qu'il reste de l'heure. Aucun autre chiffre, aucune borne ne bouge.

**Correction pour tous**, aucun chiffre changé : au retour d'une récolte, la récolte automatique compte l'énergie revenue pendant le trajet, comme le faisait déjà
l'écran. Rien de plus pour un absent dans la goutte, presque rien vers le gisement le plus proche, moins d'une récolte en moyenne vers un
gisement lointain (ADR 0248). La rancune d'un rival pillé n'est pas touchée : elle dure ses 24 heures
après la réouverture de la place, pauses comprises (ADR 0249).

**Le robot au rythme humain** (`packages/bots/src/human.ts`) pose une présence au début et à la fin de chaque connexion, comme un vrai appareil.

**Mesuré sur la branche, avant la fusion avec les dix quêtes (ADR 0247).** « Avant » est l'énergie en ligne (ADR 0246). « Retour » y ajoute
seulement la correction du retour de récolte. « Après » est la branche. Médianes ; un écart « ± » donne la moyenne et son erreur type,
en vrais pourcentages. Les trois mesures du retour, de la première heure et du défi datent d'avant la dernière version de la correction du retour.

| Retour deux heures plus tard, puis une heure de jeu (huit parties) | avant     | après      |
| ------------------------------------------------------------------ | --------- | ---------- |
| après 3 minutes de jeu : reste de l'heure                          | 0         | 55 min     |
| — récoltes, chasses pendant l'heure rejouée                        | 7, 3      | 38,5, 18,5 |
| — temps sous 3 points d'énergie                                    | 58 min 55 | 41 s       |
| — la plus longue attente                                           | 8 min 54  | 2 min 31   |
| après 20 minutes de jeu : reste de l'heure                         | 0         | 38 min     |
| — récoltes, chasses pendant l'heure rejouée                        | 3, 4      | 26, 14     |
| — temps sous 3 points d'énergie                                    | 59 min 11 | 18 min 40  |
| — la plus longue attente                                           | 12 min 04 | 7 min 55   |

« Retour » y donne les mêmes chiffres que « avant ». Première heure d'une traite : rien ne change (26 min 17 d'attente, la plus longue 2 min 30).
Défi du premier jour : 20 débutants sur 24 avant et après, les mêmes (240 débutants plus bas).

| Saison, huit mondes              | tout au rang 20, jour médian | puissance finale (k) |
| -------------------------------- | ---------------------------- | -------------------- |
| (avant → retour → après) présent | 23,5 → 23,5 → 23,5           | 225 → 226 → 226      |
| grand pilleur                    | 23 → 23 → 23,5               | 254 → 254 → 254      |
| quatre visites                   | 22 → 22 → 22                 | 183 → 183 → 184      |
| récolteur                        | 26,5 → 27 → 27               | 170 → 170 → 173      |
| deux visites                     | 22 → 22 → 22                 | 88 → 88 → 72         |

Les dates tiennent dans leurs bornes : le présent finit au jour 25 dans un seul monde, comme avant ; le grand pilleur dans aucun. En
puissance, le pilleur finit devant le présent, le récolteur, les quatre et les deux visites dans les huit mondes. **Deux visites** : la baisse
ne se retrouve pas sur 48 autres mondes, +2,0 % ± 3,3 entre « retour » et « après » (−12,9 % ± 5,6 sur les huit). Ce rythme varie beaucoup d'une partie à l'autre.
Énergie dépensée le premier jour, de « retour » à « après » : 77 → 151 à dix visites, 58 → 116 à quatre, 35 → 39,5 à deux.

**Premier jour étalé**, huit mondes, saison entière. « Signe » est une variante écartée : la jauge ne se remplit qu'au signe suivant.

| (retour / après / signe)       | dix visites brèves  | dix, six pillages   | trente visites brèves | trente, six pillages  |
| ------------------------------ | ------------------- | ------------------- | --------------------- | --------------------- |
| énergie du premier jour        | 60,5 / 178 / 148,5  | 60,5 / 177,5 / 148  | 64 / 285 / 203,5      | 64 / 285 / 203,5      |
| — dont récolte automatique     | 22,5 / 115 / 85     | 22,5 / 114 / 84,5   | 10,5 / 174 / 92,5     | 10,5 / 174 / 92,5     |
| récoltes du premier jour       | 38,5 / 104,5 / 85,5 | 38,5 / 104,5 / 84,5 | 32 / 175,5 / 129,5    | 32 / 175,5 / 129,5    |
| niveaux au jour 1              | 53 / 53 / 53        | 53 / 53 / 53        | 58,5 / 59 / 60        | 58,5 / 59 / 60        |
| niveaux au jour 2              | 76 / 76 / 76        | 76 / 76 / 76        | 81,5 / 81,5 / 82      | 81,5 / 81,5 / 82      |
| niveaux au jour 7              | 149 / 148 / 148     | 150 / 150 / 150     | 133 / 134 / 133       | 139,5 / 140,5 / 139,5 |
| puissance finale (k)           | 169 / 169 / 169     | 248 / 247 / 247     | 154 / 154 / 158       | 209 / 211 / 213       |
| — écart avec « retour », après | 0,8 % ± 1,0         | −1,1 % ± 0,7        | 0,4 % ± 1,2           | −0,3 % ± 0,4          |
| — écart avec « retour », signe | 0,8 % ± 1,0         | −1,4 % ± 0,8        | 1,6 % ± 1,5           | 0,8 % ± 1,1           |
| tout au rang 20, jour médian   | 25 / 24 / 24        | 22 / 22 / 21,5      | jamais                | 25 / 25 / 25          |

Étaler rapporte beaucoup d'énergie le premier jour, et aucun gain visible ensuite. Avec 8 mondes, un écart de 2 % ne se verrait pas. Le
pilleur étalé reste plus puissant que le récolteur étalé dans les huit mondes et les trois versions, de 3 % au plus serré à trente visites et de 28 % à dix ; le pilleur ordinaire
aussi, dans « retour » et « après » (il n'a pas été joué avec « signe »).

À dix visites brèves, le récolteur finit avant le jour 25 dans 5 mondes au lieu de 3, avec « signe » aussi ; aucun
contrôle du dépôt ne surveille ce rythme. Dans le monde 5/55/31, il finit même au jour 23, avant le grand pilleur ordinaire (jour 24), avec ou sans
la branche ; il reste bien moins puissant (166 k contre 266 k). Sur ces quatre rythmes étalés, les seuls essayés, « signe » n'apporte rien de visible.

**À dix visites brèves, le pilleur perd un peu** : 7 mondes sur 8 baissent, dont un de 5,9 %. Rejoué sur 48 autres mondes, de « retour » à « après » :
−1,0 % ± 0,3 de puissance finale (32 baisses, de 10,5 % au pire), contre +0,8 % ± 0,5 pour le récolteur au même rythme. La cause n'est pas cherchée.
Il reste plus puissant que ce récolteur dans les 48 mondes, de 26 % au plus serré ; son avance moyenne passe de 51 à 48 %. Il a tout au rang 20
entre les jours 20 et 23, avec ou sans la branche.

| Nés en cours de saison, puissance (k) au soir de la naissance / 1 jour après / 3 jours après / à la fin | retour                   | après                    |
| ------------------------------------------------------------------------------------------------------- | ------------------------ | ------------------------ |
| présent, né au jour 9                                                                                   | 5,2 / 9,1 / 19,2 / 166,7 | 5,3 / 9,2 / 18,9 / 159,5 |
| présent, né au jour 18                                                                                  | 4,1 / 6,6 / 17,4 / 58,1  | 4,6 / 7,4 / 17,3 / 57,6  |
| pilleur, né au jour 9                                                                                   | 3,8 / 9,9 / 21,2 / 223,6 | 3,8 / 9,5 / 21,1 / 218,7 |
| pilleur, né au jour 18                                                                                  | 2,5 / 5,1 / 13,5 / 70,2  | 3,1 / 5,8 / 15,7 / 76,1  |
| présent, première visite de 60 minutes, né au jour 9 (« avant » à gauche)                               | 5,3 / 9,3 / 18,9 / 158,1 | 5,5 / 9,5 / 19,2 / 167,5 |
| présent, première visite de 60 minutes, né au jour 18 (« avant » à gauche)                              | 4,9 / 8,1 / 18,0 / 59,6  | 4,6 / 7,6 / 17,4 / 58,6  |

Aucun ne rattrape celui du jour 1 (226 pour le présent, 254 pour le pilleur).

| Grand pilleur contre présent, 96 mondes           | avant  | après  |
| ------------------------------------------------- | ------ | ------ |
| duels gagnés par le pilleur (il en faut 8 sur 10) | 93     | 92     |
| troupes restantes du pilleur en plus, médiane     | 23,7 % | 21,6 % |
| pilleur fini au jour 25 ; au jour 26 ou après     | 3 ; 0  | 6 ; 0  |
| pilleur fini au jour 24, sorti au jour 26         | 1      | 0      |
| présent fini au jour 25 ; au jour 26 ou après     | 11 ; 4 | 10 ; 1 |

Écart de puissance : pilleur −0,25 % ± 0,24, présent +0,70 % ± 0,28. L'avance du pilleur en troupes baisse de 1,9 point ± 0,7 en moyenne : petit, mais réel.
Le monde 7/27/4 reste perdu ; « retour » seul y repoussait le présent du jour 24 au 25, « après » le remet au jour 24.

**Mesuré après la fusion avec les dix quêtes.** « Quêtes » est `a9326b09`, le jeu en ligne ; « fusion » est `46a0ce18`, ce chantier
par-dessus, avant la rancune gardée (ADR 0249). Mêmes parties des deux côtés.

| Retour deux heures plus tard, puis une heure de jeu (huit parties) | quêtes    | fusion    |
| ------------------------------------------------------------------ | --------- | --------- |
| après 3 minutes de jeu : reste de l'heure                          | 0         | 55 min    |
| — récoltes, chasses pendant l'heure rejouée                        | 7, 3      | 37, 18,5  |
| — temps sous 3 points d'énergie                                    | 58 min 55 | 43 s      |
| — la plus longue attente                                           | 7 min 16  | 2 min 31  |
| après 20 minutes de jeu : reste de l'heure                         | 0         | 38 min    |
| — récoltes, chasses pendant l'heure rejouée                        | 3, 4      | 26, 14    |
| — temps sous 3 points d'énergie                                    | 59 min 08 | 18 min 41 |
| — la plus longue attente                                           | 13 min 14 | 8 min 03  |

Première heure d'une traite : rien ne change entre les deux (27 min 14 d'attente, la plus longue 2 min 25 ; en suivant le guide, 25 min 43 et
2 min 31).

**Défi du premier jour : l'heure de jeu réel n'y change rien, mais « 20 sur 24 » était un bon tirage.** Depuis les dix quêtes, le défi a son
propre tirage, et les 24 mêmes débutants ne sont plus que 14 à le réussir, avec ou sans ce chantier. Sur 240 débutants, graines fixées
d'avance : 74 % ± 3 avant les quêtes, 70 % ± 3 avec elles, 70 % ± 3 avec ce chantier, dont le résultat est le même pour les 240. L'écart dû
aux quêtes, −3,8 points ± 3,9, ne se distingue pas du hasard ; sans les 24 premiers, déjà vus, c'est 73 % et 72 %. Le propriétaire avait accepté « environ 8 débutants sur 10 » : c'est plutôt 7.

| Nés en cours de saison, huit mondes, puissance (k) au soir / 1 jour après / 3 jours après / à la fin | quêtes                   | fusion                   | écart à la fin |
| ---------------------------------------------------------------------------------------------------- | ------------------------ | ------------------------ | -------------- |
| présent, né au jour 9                                                                                | 5,2 / 9,3 / 18,9 / 169,8 | 5,3 / 9,4 / 19,4 / 171,4 | +1,5 % ± 1,1   |
| présent, né au jour 18                                                                               | 2,0 / 5,6 / 17,0 / 57,6  | 4,0 / 7,1 / 18,1 / 61,4  | +4,1 % ± 2,5   |
| pilleur, né au jour 9                                                                                | 4,4 / 9,8 / 20,9 / 215,4 | 4,3 / 9,5 / 20,9 / 222,3 | +2,0 % ± 1,7   |
| pilleur, né au jour 18                                                                               | 2,1 / 4,6 / 15,3 / 72,3  | 3,4 / 5,8 / 14,9 / 81,5  | +6,0 % ± 4,0   |
| présent, première visite de 60 minutes, né au jour 9                                                 | 5,4 / 9,7 / 18,6 / 170,1 | 5,4 / 9,5 / 17,7 / 169,3 | +1,7 % ± 1,5   |
| présent, première visite de 60 minutes, né au jour 18                                                | 4,8 / 7,5 / 18,5 / 60,0  | 4,1 / 6,6 / 17,8 / 56,7  | −3,0 % ± 2,2   |

Qui naît au jour 18 en courtes visites finit son premier soir plus fort (+54 % ± 21 pour le présent, +40 % ± 20 pour le pilleur). Le présent né au
jour 9, première visite de 60 minutes, est un peu moins fort trois jours après (−2,8 % ± 1,1). À la fin de la saison, aucun écart n'atteint
deux erreurs types ; avec huit mondes, un écart peut passer inaperçu jusqu'à environ 2 à 3,5 % pour qui naît au jour 9, et 4,5 à 8 % au jour 18.

**Les huit mondes** : `pnpm test:mondes` passe, 34 essais sur 34, médianes comprises. Le message « n'a pas laissé ses mesures », vu une fois
avant la fusion dans une course à un seul fil, n'est pas revenu ; sa cause n'est pas trouvée. `tournoi-mondes.test.ts` passe aussi : le pilleur
bat le présent et le récolteur dans 8 paires de mondes sur 10 au moins.

**Deux contrôles échouent dans `pnpm check`**, chacun sur les quelques parties qu'il regarde : `deplacements.test.ts` (graines 1 à 3, 3,97 h de
sucre pour traverser la zone 1, il en faut plus de 4) et `tournoi.test.ts` (monde 7/27/4, une lignée du présent gagne ses 8 rencontres sur 8).
Vraie baisse ou tirage ? Graines et mondes ont été écrits avant de lancer, et n'ont pas changé ensuite.

| Traversée, 24 groupes de trois graines (1 à 72), heures de production | médiane, quêtes → fusion | minimum     | groupes à 4 h ou moins | écart apparié |
| --------------------------------------------------------------------- | ------------------------ | ----------- | ---------------------- | ------------- |
| zone 0, sucre                                                         | 6,00 → 6,23              | 5,40 → 5,31 | 0 → 0                  | +0,17 ± 0,07  |
| zone 1, sucre                                                         | 6,08 → 6,12              | 4,34 → 3,97 | 0 → 1                  | −0,16 ± 0,10  |
| zone 2, sucre                                                         | 5,61 → 5,91              | 3,94 → 3,67 | 1 → 1                  | +0,07 ± 0,16  |
| zone 3, sucre                                                         | 6,11 → 5,88              | 5,13 → 4,88 | 0 → 0                  | −0,17 ± 0,13  |
| zone 0, briques                                                       | 6,95 → 6,95              | 6,77 → 6,77 | 0 → 0                  | −0,02 ± 0,03  |
| zone 1, briques                                                       | 4,94 → 4,94              | 4,70 → 4,70 | 0 → 0                  | +0,03 ± 0,02  |
| zone 2, briques                                                       | 4,79 → 4,79              | 4,79 → 4,79 | 0 → 0                  | −0,04 ± 0,03  |
| zone 3, briques                                                       | 4,40 → 4,40              | 4,40 → 4,37 | 0 → 0                  | +0,02 ± 0,01  |

Aucun groupe n'atteint 8 h. La baisse en zone 1 n'est pas démontrée : 1,6 erreur type, et −0,12 h ± 0,11 sur les 18 groupes jamais vus avant.
Elle reste possible, jusqu'à 0,36 h environ, ce qui laisserait la traversée près des six heures voulues. Avec les quêtes seules, les graines
55 à 57 auraient déjà fait échouer l'essai, en zone 2. **Le prix d'une case ne bouge pas.**

| Meilleure lignée sur 8 rencontres, 24 mondes | médiane, quêtes → fusion | mondes à 8 sur 8 | écart apparié |
| -------------------------------------------- | ------------------------ | ---------------- | ------------- |
| présent                                      | 6,5 → 6,75               | 1 → 2            | +0,13 ± 0,17  |
| grand pilleur                                | 6,5 → 6,5                | 2 → 1            | +0,06 ± 0,18  |
| récolteur                                    | 5,5 → 5,5                | 1 → 0            | +0,10 ± 0,16  |
| paisible                                     | 6 → 6                    | 0 → 0            | +0,02 ± 0,10  |

Aucune dérive ne se voit. Dans un seul monde, l'essai échouerait dans 2 mondes sur 24 avec les quêtes seules et dans 3 avec ce chantier. Les
deux essais ne sont pas changés ici : la question est posée au propriétaire.

**Sans la rancune gardée (ADR 0249)** : toutes les mesures de cette entrée datent d'avant sa fusion. Seule, elle ne changeait de
façon visible ni le nombre d'attaques subies (−0,14 par saison, erreur type 0,18, à deux visites et deux pillages par jour) ni la puissance (entrée précédente) ; les
deux ensemble n'ont pas été mesurées.

**Pas rejoué après la fusion avec les dix quêtes** : la saison en 40 mondes, le premier jour étalé et les 96 duels. Les tableaux du dessus datent d'avant.

## 2026-12-28 — Une ligue donne deux heures de production (ADR 0250)

**Intention :** la récompense de minuit compte vraiment (deux heures de production du milieu de la ligue), les cinq premiers de l'océan gagnent 5, 4, 3,
2, 1 coffres de héros, et la saison finit au même moment : le joueur à dix visites a tout au rang 20 au jour 22 ou après en moyenne, le grand pilleur au
jour 21 ou après et avant le récolteur.

**Changement :** `leagues` et `leagueReward` (`packages/data/src/league.ts`) : courbe puissance → ATP par heure, lipides à 38 %, protéines inchangées,
`topChests`. Avant : 100 ATP, 50 lipides, 10 protéines, multipliés par 3 à 0,5 selon la ligue.

**Mesure :** 40 mondes (les huit de `pnpm test:mondes`, puis les graines 1 à 32), 27 jours, sur la version ce61aa81, donc **sans l'heure de jeu réel**. Règle
essayée hors du dépôt, même calcul que le code ; seule différence, les coffres de héros y arrivent à minuit et non à l'ouverture. « Jamais » compte pour le jour 28.
Moyenne ± erreur type.

| avant → après  | tout au rang 20          | sortie des eaux | puissance (k) | coffres de ligue | jours premier |
| -------------- | ------------------------ | --------------- | ------------- | ---------------- | ------------- |
| dix visites    | 23,4 → 21,4 (−2,0 ± 0,2) | 24,4 → 22,4     | 226,6 → 231,8 | 86               | 5,0 → 7,6     |
| grand pilleur  | 23,1 → 21,5 (−1,7 ± 0,1) | 24,2 → 22,5     | 258,7 → 264,5 | 107              | 10,4 → 14,3   |
| quatre visites | 21,7 → 20,8 (−0,9 ± 0,1) | 22,8 → 22,0     | 181,2 → 191,3 | 25               | 0,9 → 1,7     |
| récolteur      | 26,3 → 23,9 (−2,4 ± 0,2) | 27,3 → 25,0     | 176,5 → 202,0 | 51               | 0,7 → 2,6     |
| deux visites   | 22,7 → 21,8 (−0,8 ± 0,1) | 24,0 → 23,3     | 94,1 → 100,2  | 5                | 0 → 0         |
| une visite     | jamais → jamais          | jamais → jamais | 18,9 → 22,2   | 0                | 0 → 0         |

**Lecture.** L'avance vient des ressources seules : les coffres seuls ne bougent ni la date ni la puissance. Dix visites sous le jour 22 dans 22 mondes sur 40 au lieu
de 0 ; récolteur avant le jour 25 dans 30 au lieu de 1. **Premier seuil manqué**, second tenu. Qui joue peu gagne le plus en puissance : +22 % ± 4,5 à une visite,
contre +2,3 % ± 0,5 à dix. Connexions où il manque de quoi bâtir : 36 → 52 par saison à dix visites, 32 → 53 pour le pilleur ; ce sont les coffres, dont les
accélérateurs vont plus vite que les ressources. Réserve pleine à quatre visites : 4 % → 24 % des connexions après le jour 10, et 31 % → 50 % à deux.

**Essai non appliqué, les niveaux 13 à 20 des bâtiments plus chers** (`higherRanks.late.costGrowthPercent`), mêmes 40 mondes, avec la règle entière. À 129, ces huit
niveaux coûtent ensemble 9 % de plus, le dernier 13 %.

| Tout au rang 20 | avant la règle | règle, 127 (actuel) | règle, 129 | règle, 131 |
| --------------- | -------------- | ------------------- | ---------- | ---------- |
| dix visites     | 23,4           | 21,4 ± 0,2          | 22,6 ± 0,2 | 24,0 ± 0,2 |
| grand pilleur   | 23,1           | 21,5 ± 0,1          | 22,8 ± 0,2 | 24,5 ± 0,2 |
| quatre visites  | 21,7           | 20,8 ± 0,1          | 21,5 ± 0,1 | 22,6 ± 0,1 |
| récolteur       | 26,3           | 23,9 ± 0,2          | 25,8 ± 0,2 | 27,5 ± 0,1 |

129 rend presque la date d'avant et tient les deux seuils ; restent 9 mondes sur 40 sous le jour 22 à dix visites, et 6 où le récolteur finit avant le jour 25. 131 va trop loin :
29 récolteurs sur 40 ne finissent plus. La valeur 129 est choisie parmi deux sur ces mêmes mondes : à confirmer sur d'autres.

**Pas mesuré :** le joueur né en cours de saison, les duels sur 96 mondes, les huit mondes de la CI et l'heure de jeu réel avec cette règle, un océan plein d'humains.

## 2026-12-28 — Les hauts niveaux plus chers et plus longs, pour la récompense de ligue (ADR 0250)

**Intention :** garder les deux heures de production, et rendre à la saison sa fin d'avant : dix visites au jour 22 ou après, grand pilleur sorti au jour 23 ou après, récolteur au
jour 25 ou après, 60 visites à court au plus.

**Changement** (`BALANCE.higherRanks`) : prix des rangs 6 à 12, 165 → 166 ; rangs 13 à 20, prix 127 → 128, durée 126 → 129. Accepté par le propriétaire le 28/12/2026.

**Mesure :** version fusionnée avec l'heure de jeu réel et les dix quêtes. Réglage choisi sur 40 mondes, vérifié sur 40 autres, puis sur les huit de la CI. Contrôles de `pnpm test:mondes`
hors limite, avec les limites d'avant (cinq lots de huit mondes, 34 contrôles chacun) :

| Réglage (prix 6 à 12, prix 13 à 20, durée 13 à 20) | 40 mondes du choix | 40 mondes neufs | huit mondes de la CI |
| -------------------------------------------------- | ------------------ | --------------- | -------------------- |
| sans la règle, 165, 127, 126                       | 5 sur 170          | 12 sur 170      | 0 sur 34             |
| règle, 165, 127, 126                               | 50                 | 49              | 9                    |
| règle, 165, 129, 126 (essai du dessus)             | 18                 | 19              | 3                    |
| règle, 165, 129, 129                               | 10                 | 19              | 3                    |
| **règle, 166, 128, 129 (retenu)**                  | **5**              | **16**          | **2**                |

129 seul ne suffisait pas, et il mettait le joueur à dix visites à court 60 fois par saison pour 60 permises. Les deux contrôles restants sont ceux que le propriétaire a acceptés, chacun dans un
monde sur huit au plus. Avec ces deux tolérances, les 80 mondes donnent 14 contrôles hors limite sur 340, comme sans la règle.

| Jour où tout est au rang 20, mondes 11 à 88 | avant la règle, moyenne | retenu                  | moyenne |
| ------------------------------------------- | ----------------------- | ----------------------- | ------- |
| dix visites                                 | 23,3                    | 21 23 24 22 23 22 22 24 | 22,6    |
| grand pilleur                               | 22,6                    | 22 22 24 23 25 21 22 23 | 22,8    |
| grand pilleur, sortie des eaux              | 23,8                    | 23 23 25 25 26 22 23 24 | 23,9    |
| quatre visites                              | 21,5                    | 23 23 23 23 22 22 21 23 | 22,5    |
| récolteur                                   | 26,8                    | 25 27 26 25 25 26 27 26 | 25,9    |

Monde 27 : dix visites au jour 23, sortie au jour 24, premier 4 jours, à court 49 visites, 38 étoiles, 413 coffres ; grand pilleur au jour 22, sortie au jour 23 ; récolteur au jour 25 ; quatre
visites au jour 22. À court, médiane des 40 mondes neufs : 34 sans la règle, 54 avec, 44,5 avec le réglage.

**Ce que cela coûte :** qui vient quatre fois par jour finit 0,7 jour plus tard qu'avant la règle, et au jour 24 dans 3 mondes sur 88 ; à deux visites, un jour plus tard. Le grand pilleur
reste plus puissant que le joueur à dix visites dans les 88 mondes.

**Contre-épreuve :** avec les anciens nombres, `pnpm test:mondes` échoue cinq fois et `human.test.ts` trois ; avec 165, 129 et 129, une fois (récolteur au jour 24).

**Pas mesuré :** le joueur né en cours de saison, un océan plein d'humains.

## 2026-12-28 — Des essences de héros gagnées au combat (ADR 0256)

**Intention :** un gros attaquant réunit 100 essences dans la saison, un joueur normal environ la moitié ; la puissance et la fin de saison ne bougent pas ; le grand pilleur bat un moins gros
pilleur au moins 8 fois sur 10 et reste devant qui n'attaque jamais.

**Changement** (`FIGHT_ESSENCES`, nouveau) : vengeance 4 (1 par jour, 24 heures), Léviathan 3 (1), ennemi nouveau 2 (2), attaque repoussée 1 (2). Ouvert au palier 8. Valeurs du propriétaire.

**Les robots :** ils suivent d'abord un héros placé dont la prochaine étoile manque d'essences, sinon le Légendaire le plus avancé. Ils vont se venger ou voir un ennemi nouveau
avant de piller le plus riche seulement si les essences seules manquent à l'étoile de ce héros, et jamais à perte. **Le robot de référence** n'affronte que le Léviathan qui le menace, comme
en ligne. **Le chasseur** (option `dailyLeviathan`) affronte aussi celui du jour, avec juste assez de troupes.

**Mesure, le jeu réuni** (concours ADR 0262, début sans attente ADR 0236, quête au choix ADR 0264), jouée le 29/12/2026, huit mondes (graines 1 à 8 de `test:mondes`). Essences, moyenne et écart entre
mondes ; les sources sont celles du chasseur :

| Rythme, visites / attaques | référence     | chasseur       | vengeance | Léviathan | ennemi nouveau | repoussée |
| -------------------------- | ------------- | -------------- | --------- | --------- | -------------- | --------- |
| grand pilleur, 10 / 6      | 113 [97, 132] | 170 [154, 185] | 33        | 57        | 61             | 19        |
| 10 / 2                     | 83 [62, 105]  | 138 [114, 158] | 17        | 57        | 45             | 19        |
| 4 / 1                      | 60 [39, 83]   | 112 [98, 135]  | 13        | 57        | 23             | 19        |
| 2 / 2                      | 79 [55, 101]  | 128 [112, 154] | 12        | 57        | 40             | 20        |
| 10 / 0                     | 21 [18, 26]   | 74 [70, 77]    | 0         | 57        | 0              | 17        |
| 1 / 0                      | 21 [14, 26]   | 56 [42, 71]    | 0         | 38        | 0              | 18        |

**Avant et après.** « Avant » est le même jeu sans les essences (`f84ef119d`). Huit mondes : puissance finale, étoiles payées, jour où tout est au rang 20, jour de sortie :

| Rythme        | référence, avant → après                                  | chasseur, avant → après                                   |
| ------------- | --------------------------------------------------------- | --------------------------------------------------------- |
| grand pilleur | 259 796 → 259 274 ; 8,8 → 8,8 ; 22,0 → 22,1 ; 23,1 → 23,3 | 259 316 → 257 955 ; 8,8 → 8,9 ; 23,1 → 22,9 ; 24,3 → 24,0 |
| 10 / 2        | 228 636 → 228 379 ; 8,4 → 8,5 ; 22,6 → 22,6 ; 23,6 → 23,6 | 228 407 → 227 896 ; 8,5 → 8,6 ; 23,3 → 23,4 ; 24,3 → 24,4 |
| 4 / 1         | 190 516 → 190 443 ; 8,4 → 8,5 ; 22,1 → 22,0 ; 23,4 → 23,5 | 192 876 → 193 865 ; 8,4 → 8,5 ; 22,1 → 22,1 ; 23,1 → 23,1 |
| 2 / 2         | 121 405 → 120 034 ; 8,4 → 8,5 ; 21,4 → 21,4 ; 22,6 → 22,5 | 141 088 → 134 678 ; 8,4 → 8,5 ; 21,5 → 21,3 ; 22,6 → 22,6 |
| 10 / 0        | 194 942, pareil ; 8,4 ; 26,4 ; 27,5                       | 194 806, pareil ; 8,4 → 8,5 ; 26,5 ; 27,6                 |
| 1 / 0         | 46 130, pareil ; 7,9 ; jamais                             | 54 220, pareil ; 8,0 ; jamais                             |

**Quarante mondes** (les huit, puis trente-deux autres), écart dans le même monde ± erreur type :

| Rythme        | ce que font les essences, robot de référence : tout au rang 20 ; étoiles payées ; puissance | ce que fait la chasse du jour : tout au rang 20 ; puissance |
| ------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| grand pilleur | +0,05 ± 0,09 ; +0,40 ± 0,11 ; +138 ± 401                                                    | +0,93 ± 0,18 ; +928 ± 648                                   |
| 10 / 2        | +0,13 ± 0,11 ; +0,30 ± 0,07 ; −333 ± 166                                                    | +0,57 ± 0,18 ; +758 ± 460                                   |
| 4 / 1         | +0,03 ± 0,06 ; +0,25 ± 0,07 ; −958 ± 683                                                    | +0,10 ± 0,07 ; +6 407 ± 1 070                               |

Avec le robot de référence, les essences ne changent presque rien. Avec le chasseur, la puissance baisse de 0,1 à 1,5 % selon le rythme, à peine plus que le hasard sauf pour le grand pilleur ; cela vient du robot, qui préfère les essences au butin (tableau suivant). La chasse, elle, retarde la fin de presque un jour pour le grand pilleur, un peu plus d'une demi-journée à dix visites. Part du héros au plus : 19,3 % pour la référence, 18,5 % pour
le chasseur.

**Le détour du robot, joué à part.** Même règle, mais le robot ne préfère plus un rival parce qu'il donne des essences. Puissance finale comparée au jeu sans essences, quarante mondes, écart dans le même monde ± erreur type :

| Rythme        | référence, avec détour | sans détour | chasseur, avec détour | sans détour | essences du chasseur, avec → sans |
| ------------- | ---------------------- | ----------- | --------------------- | ----------- | --------------------------------- |
| grand pilleur | +138 ± 401             | −50 ± 83    | −1 089 ± 496          | −121 ± 178  | 178 → 170                         |
| 10 / 2        | −333 ± 166             | 0           | −310 ± 179            | 0           | 141 → 130                         |
| 4 / 1         | −958 ± 683             | 0           | −740 ± 600            | 0           | 116 → 105                         |
| 2 / 2         | −2 120 ± 1 547         | +4 ± 4      | −2 152 ± 1 613        | +33 ± 30    | 133 → 122                         |

Sans détour, la puissance est la même dans 310 parties sur 320. Sur les huit premiers mondes à 2 / 2, le chasseur perdait 6 411 ± 2 528, soit 4,5 %, et perd 1,5 % sur les quarante.

**Les bornes de `test:mondes`, sur les quarante.** « Un monde sur huit au plus » fait 5, et les deux dernières lignes n'en permettent aucun :

| Mondes où…                              | avant | essences, référence | avant, chasseur | essences, chasseur |
| --------------------------------------- | ----- | ------------------- | --------------- | ------------------ |
| le grand pilleur finit au jour 25       | 1     | 1                   | 6               | 5                  |
| le grand pilleur sort au jour 26        | 1     | 1                   | 7               | 5                  |
| le grand pilleur sort au jour 22        | 3     | 3                   | 0               | 0                  |
| dix visites finissent au jour 21        | 2     | 2                   | 0               | 1                  |
| dix visites finissent au jour 25        | 1     | 2                   | 2               | 3                  |
| dix visites finissent après le jour 25  | 1     | 1                   | 0               | 0                  |
| quatre visites finissent hors des dates | 0     | 0                   | 0               | 0                  |

Le monde fini au jour 26 (graine 120) est le même avant et après ; la CI ne le joue pas. Le récolteur n'a pas été joué sur les trente-deux : ses essences ne changent rien à ses dates dans les huit.

Pris huit par huit, deux lots du chasseur sur cinq ont 3 et 2 mondes finis au jour 25, et autant sortis au jour 26, pour 1 permis, avec ou sans essences. Deux lots passent aussi les 9 jours à la première place : 12 et 10
avec les essences, 11 et 10 sans.

**Des limites dépassées par le chasseur, avec ou sans essences** (une sur les mondes de la CI, d'autres sur les quarante, tableau précédent).

| Mesure                                                         | limite     | avant | avant, chasseur | essences, référence | essences, chasseur |
| -------------------------------------------------------------- | ---------- | ----- | --------------- | ------------------- | ------------------ |
| traverser la zone 3, heures de sucre (monde 27, trois parties) | moins de 8 | 6,90  | 8,16            | 6,30                | 8,27               |
| jours premier à dix visites, milieu des huit mondes            | 9 sur 19   | 7,5   | 8,5             | 7,5                 | 8,5                |
| jours premier à dix visites, milieu des quarante               |            | 7     | 9               | 7                   | 9                  |
| étoiles payables, monde 27 (graine 7, place 4)                 | 38         | 34    | 34              | 34                  | 36                 |

Le chasseur qui ne suit aucun héros redonne celui du jeu sans essences dans 24 saisons sur 24 : la chasse seule fait ces dépassements. Les contrôles gardent le robot de référence, choix de Claude à
confirmer par le propriétaire (ADR 0256). La borne des étoiles, que le propriétaire avait acceptée à 39, reste à 38 : l'accord n'a pas servi (ADR 0236 et 0256).

**Étoiles payables à dix visites, les huit mondes :**

| Essai               | huit mondes             |
| ------------------- | ----------------------- |
| avant               | 39 34 38 36 33 37 35 38 |
| avant, chasseur     | 39 34 39 36 33 37 34 39 |
| essences, référence | 41 35 38 37 34 38 34 38 |
| essences, chasseur  | 40 35 40 37 34 39 35 40 |

**Le premier Légendaire** vient des coffres, au jour 1,4 en moyenne à dix visites, 1,5 à quatre, 2,5 à deux et 4,6 à une. Sur 288 parties avec essences, aucune n'en a formé un par les combats.

**Mesuré avant la réunion seulement** (`00baf24d`, ligue à coffres) : un chasseur qui étoile aussi ses Légendaires non placés, comparé au même robot sans aucune essence, passe de 11,5 à 12,0 étoiles (grand
pilleur), de 11,1 à 11,4 (dix visites), de 9,5 à 10,0 (deux visites). Dans quarante parties du grand pilleur, un Mythique menait 23 fois, et il ne se suit pas ; les 17 autres fois, l'ambre manquait à
l'étoile suivante dans 15 parties, les essences dans 6.

**Règle du propriétaire** (« Oui tant que le gros joueur pilleur reste globalement plus puissant ça me va. ») : dans le même monde, 80 rencontres gagnées sur 80 contre dix et quatre visites, et devant 80
fois sur 80, pour les deux robots. En croisant les huit mondes : 64 sur 64 contre chaque rythme, sauf dix visites, 63 (62 pour le chasseur). L'avance la plus faible du chasseur est de 8 % sur dix visites et de 26 % sur qui
n'attaque jamais.

**Un contrôle rouge à tort.** « À armée égale, aucune lignée ne gagne toutes ses rencontres » demande une médiane sous 8 rencontres gagnées sur 8, dans les huit mondes. Le grand pilleur y donnait 8. La cause est l'outil de mesure,
qui donnait à chaque lignée le héros de la lignée du robot (ADR 0266). Ni la borne ni une lignée n'ont bougé. Meilleure lignée, outil corrigé :

| Joueur        | huit mondes, sans les essences | huit mondes, avec | une lignée gagne tout, sans | avec     | écart dans le même monde, sur quarante |
| ------------- | ------------------------------ | ----------------- | --------------------------- | -------- | -------------------------------------- |
| grand pilleur | 7,25                           | 7                 | 2 sur 40                    | 3 sur 40 | −0,05 ± 0,05                           |
| dix visites   | 6,75                           | 7                 | 1 sur 40                    | 0 sur 40 | −0,06 ± 0,09                           |
| récolteur     | 6,25                           | 6,25              | 0 sur 40                    | 0 sur 40 | −0,01 ± 0,01                           |
| paisible      | 6,25                           | 6,25              | 1 sur 40                    | 1 sur 40 | 0,00 ± 0,02                            |

**Autre valeur, calculée et pas codée :** vengeance à 3. Essences, robot d'avant la correction : 160, 146, 108 et 150 (grand pilleur, dix, quatre et deux visites).

**Pas mesuré :** un océan plein d'humains, le joueur né en cours de saison.

**Pour rejouer :** `C:/Users/thier/Desktop/origins-27/reports/essences-au-combat/jeu-reuni/LISEZ-MOI.txt`, hors du dépôt.

## 2026-12-28 — « Finir » vaut aussi pour la recherche des cellules filles (ADR 0255, aucun chiffre changé)

**Demande.** Le propriétaire, le 28/12/2026 : « Oui aux essences et oui à « Finir » pour les troupes ».

**Changement.** Un accélérateur a une troisième cible, la recherche d'un niveau des cellules filles. Ni durée, ni prix, ni palier ne bougent. Les robots
n'accélèrent pas cette recherche : leur saison est la même, et `pnpm test:mondes` passe sans qu'une borne ait bougé.

**Essai non gardé**, huit mondes, quatre rythmes : un robot qui accélère aussi cette recherche. Son ordre : une évolution de plus de 20 minutes, un
chantier de plus de 8, une évolution de plus de 8, puis un niveau de plus de 8 (`boostTarget`, `packages/bots/src/habits.ts`). Il y met de 9 à 20 h par
saison, en médiane. Trois contrôles deviennent rouges : deux mondes où le présent a tout au rang 20 au jour 21 (un au plus), le monde 33 à quatre
visites au jour 24 (23 au plus), 39 étoiles payées par les essences dans le monde 27 (38 au plus). Puissance finale : +0,1 à +1,6 % selon le rythme, sans
erreur type. Les deux tableaux sont dans l'ADR 0255.

**Plafond, par le calcul** : 33 h 15 d'attente en moins sur la saison pour les niveaux 3, 4 et 5, avec le Réticulum au niveau exigé.

**Pas mesuré** : un joueur qui garde ses heures pour ses niveaux, et les duels du pilleur contre le présent avec ce robot.

**À surveiller** : `boostRankHour`, `boostRankFinish` et `boostRankAll` par palier.

## 2026-12-29 — Le concours donne des heures de production, et des coffres aux neuf premiers (ADR 0259)

**Demande.** Le propriétaire, le 29/12/2026 : « Pareil, le concours doit donner des coffres. Donnons en 10 pour le top 1 jusqu'à 1 pour le 9eme », puis, pour les ressources :
« D'accord oui pour les RSS du concours ».

**Changement.** Au lieu de 1 500 sucres au premier toute la saison : 8, 7, 6, 4 et 2 heures de production de la cellule au milieu de l'océan (rangs 1, 3, 10, 25, 50). 10, 8, 7, 6, 5, 4,
3, 2 et 1 coffres de héros aux neuf premiers. Accélérateurs et protéines inchangés. Le rang se lit au dernier instant du concours.

**Mesure**, 48 mondes, moyenne, avant → après :

| Rythme         | tout au rang 20 | puissance finale  | coffres de héros | étoiles     | premier Légendaire |
| -------------- | --------------- | ----------------- | ---------------- | ----------- | ------------------ |
| dix visites    | 22,7 → 22,4     | 229 500 → 229 600 | 416 → 438        | 39,9 → 41,3 | jour 1             |
| grand pilleur  | 22,5 → 22,4     | 262 500 → 262 700 | 441 → 466        | 41,2 → 42,7 | jour 1             |
| quatre visites | 22,4 → 22,1     | 183 200 → 186 600 | 358 → 370        | 36,5 → 37,4 | jour 2             |
| récolteur      | 25,8 → 25,3     | 196 800 → 198 900 | 378 → 385        | 37,7 → 38,2 | jour 1             |
| deux visites   | 22,6 → 22,5     | 42 900 → 44 300   | 324 → 334        | 34,4 → 35,0 | jour 3,4           |
| une visite     | jamais          | 11 300 → 11 200   | 269 → 272        | 29,6 → 30,0 | jour 6,4           |

Monde 27 : dix visites au jour 23, sortie au jour 24, premier 4 jours, 38 étoiles, 433 coffres. Le grand pilleur gagne tous ses duels, comme avant.

**La saison finit un peu plus tôt**, de 0,1 à 0,4 jour. 25 réglages essayés, 4 dans toutes les bornes des mondes. Aucune borne n'a bougé, mais celle-ci est tenue de peu : même les coffres seuls en franchissaient
une.

**La marge des essences est dépassée** : premier chaque nuit et aux trois concours utiles, les essences seules paient un Légendaire dans 7,1 % des cas, au-dessus des 5 % que le test de Claude permet. Rien n'est forcé ; le propriétaire tranche (ADR 0259).

**Pas mesuré** : un océan plein d'humains, un joueur né en cours de saison, un dernier concours fini un jour plus tôt.

**À surveiller** : `contest:opened` et `chests:contest`, surtout à la semaine du pillage, où tous les robots qui pillent finissent premiers.

## 2026-12-29 — Les coffres de héros vont au concours, pas au classement (ADR 0262)

**Demande.** Le propriétaire, le 29/12/2026 : « Ce top récompense toutes les semaines les gros farmers. Ça ne va pas. On doit plutôt récompenser les concours. Donc les coffres
iraient aux concours et pas au classement général. »

**Changement.** Le classement de minuit ne donne plus 5, 4, 3, 2 et 1 coffres de héros. Ses deux heures de production et ses protéines restent. Le concours garde 10, 8, 7, 6, 5, 4,
3, 2 et 1.

**Mesure**, 48 mondes, moyenne, en ligne → maintenant (le concours de l'ADR 0259 compris) :

| Rythme         | tout au rang 20 | puissance finale  | coffres de héros | étoiles     |
| -------------- | --------------- | ----------------- | ---------------- | ----------- |
| dix visites    | 22,7 → 22,4     | 229 500 → 229 200 | 416 → 357        | 39,9 → 36,3 |
| grand pilleur  | 22,5 → 22,4     | 262 500 → 261 800 | 441 → 361        | 41,2 → 36,8 |
| quatre visites | 22,4 → 22,1     | 183 200 → 182 800 | 358 → 347        | 36,5 → 35,5 |
| récolteur      | 25,8 → 25,4     | 196 800 → 196 200 | 378 → 337        | 37,7 → 35,1 |
| deux visites   | 22,6 → 22,5     | 42 900 → 44 000   | 324 → 331        | 34,4 → 34,7 |
| une visite     | jamais          | 11 300 → 11 200   | 269 → 272        | 29,6 → 30,0 |

Les huit mondes de la CI tiennent toutes leurs bornes, sans aucun monde en avance. Le grand pilleur gagne tous ses duels. Monde 27 : dix visites au jour 22, sortie au jour 23, premier 4
jours, 33 étoiles, 346 coffres.

**La marge des essences est rendue** : qui fait toutes ses tâches et gagne les trois concours ouvre 402 coffres, sans ceux d'ami, et les essences seules lui paient un Légendaire dans 0,5 % des cas (7,1 % avec les deux). Le contrôle à 5 % est
remis pour lui dans `human.test.ts`.

**À surveiller** : Croissance et Armée vont encore aux gros producteurs. À deux visites par jour, seul le Pillage paie.

## 2026-12-29 — Le début sans attente (ADR 0236)

**Intention :** dans la première heure, moitié moins d'attente, et jamais plus de deux minutes d'affilée ; la saison garde ses dates (tolérances de l'ADR 0250) et le grand pilleur
reste devant. « Avant » : 70e84f39, en ligne le 28/12/2026. « Après », dans les tableaux qui suivent : fc4a711ad, la version d'avant la revue. **La version finale est
mesurée à la fin de l'entrée.**

**Changements :** deuxième type de lieux en 1 minute au lieu de 3 ; repos 1 et 3 minutes au lieu de 2 et 10 ; l'heure du premier coffre sert dès le palier 1 ; la récolte automatique garde 6
points et repart seule quand l'énergie est pleine, jusqu'à 24 h après le dernier signe du joueur.

**La première heure.** Huit mondes, un joueur qui touche tout ce qu'il peut (« joue bien ») et un qui n'envoie qu'une sortie à la fois, comme le tuto (« guidé »). L'attente compte les moments d'une
minute ou plus sans aucun geste utile. Médiane, et pire monde entre parenthèses :

| Première heure                 | avant                 | après                 |
| ------------------------------ | --------------------- | --------------------- |
| joue bien, attente totale      | 27 min 14 (30 min 39) | 14 min 32 (20 min 03) |
| joue bien, plus longue attente | 2 min 25 (3 min 07)   | 1 min 44 (2 min 01)   |
| joue bien, 20 premières min    | 4 min 56              | 1 min 15              |
| joue bien, niveaux bâtis       | 28                    | 36                    |
| guidé, attente totale          | 25 min 43 (30 min 16) | 15 min 45 (28 min 45) |
| guidé, plus longue attente     | 2 min 31 (3 min 56)   | 2 min 36 (4 min 57)   |
| guidé, 20 premières min        | 4 min 58              | 1 min 03              |
| arrivé au jour 9, joue bien    | 21 min 42 (27 min 23) | 16 min 44 (29 min 42) |

**Cible manquée pour le guidé :** sa plus longue attente ne baisse pas, dans la deuxième demi-heure, quand sa seule sortie est partie pour 10 minutes et que l'heure offerte est dépensée. Dans la deuxième heure,
l'énergie ne revient plus que d'un point par 20 minutes : 77 à 83 minutes d'attente en deux heures, avant comme après.

**Mesuré puis corrigé :** la relance de la récolte automatique, active pendant la première heure, prenait les lieux proches avant le joueur : 19 min 35 d'attente au lieu de 14 min 32. Elle attend donc
la fin de l'heure.

**La saison, huit mondes du contrôle** (11 à 88) :

| Jour où tout est au rang 20    | avant                   | après                   |
| ------------------------------ | ----------------------- | ----------------------- |
| dix visites                    | 21 23 24 22 23 22 22 24 | 22 22 23 24 22 22 24 23 |
| grand pilleur                  | 22 22 24 23 25 21 22 23 | 23 22 23 23 24 22 22 22 |
| grand pilleur, sortie des eaux | 23 23 25 25 26 22 23 24 | 24 23 24 24 25 23 23 23 |
| quatre visites                 | 23 23 23 23 22 22 21 23 | 23 22 23 23 21 22 22 23 |
| récolteur                      | 25 27 26 25 25 26 27 26 | 26 26 26 26 27 25 25 26 |
| deux visites                   | 22 23 22 23 22 22 23 23 | 22 22 22 22 22 22 22 23 |

`pnpm test:mondes` : 36 contrôles sur 36, aucune borne changée. Monde 27 : dix visites 23 → 23, grand pilleur 22 → 24, quatre visites 22 → 22, récolteur 25 → 27 (il ne sort plus des eaux).

**24 autres mondes** (graines 100 à 123), moyenne « avant », puis écart dans le même monde ± erreur type :

| Mesure                                 | avant | sans relance | relance dès 7 points | **relance jauge pleine (retenu)** |
| -------------------------------------- | ----- | ------------ | -------------------- | --------------------------------- |
| dix visites, tout au rang 20           | 23,0  | +0,5 ± 0,2   | −0,5 ± 0,2           | −0,2 ± 0,2                        |
| dix visites, mondes au jour 21         | 1     | 2            | 5                    | 4                                 |
| grand pilleur, tout au rang 20         | 22,9  | +0,3 ± 0,2   | −0,6 ± 0,2           | −0,5 ± 0,2                        |
| quatre visites, tout au rang 20        | 22,4  | +0,1 ± 0,1   | −0,3 ± 0,1           | −0,3 ± 0,1                        |
| quatre visites, puissance (milliers)   | 188   | −4 ± 2       | −19 ± 3              | +2 ± 1                            |
| récolteur, tout au rang 20             | 25,8  | +0,4 ± 0,2   | −0,2 ± 0,2           | +0,3 ± 0,2                        |
| pilleur plus puissant que dix visites  | 24/24 | 24/24        | 24/24                | 24/24                             |
| pilleur plus puissant que le récolteur | 24/24 | 24/24        | 24/24                | 24/24                             |

**Le jour 21 arrive-t-il plus souvent ?** Dix visites, tout au rang 20 avant le jour 22 :

| Lot de mondes                  | avant  | après  |
| ------------------------------ | ------ | ------ |
| 24 mondes, graines 100 à 123   | 1      | 4      |
| 48 mondes, graines 124 à 171   | 4      | 6      |
| 96 mondes des duels (plus bas) | 13     | 12     |
| **les 168 mondes**             | **18** | **22** |

Le « 4 contre 1 » du premier lot vient surtout du tirage : sur 168 mondes, 11 % puis 13 %. La date moyenne avance de 0,2 à 0,3 jour (± 0,1). Au jour 20 : 1 monde avant, 3 après ; le grand pilleur, 0 puis 1 sur 120. La tolérance
d'un monde sur huit (12,5 %) tient dans les huit mondes du contrôle, mais elle était déjà juste au bord avant : un autre lot de huit peut la dépasser.

**Écarté :** prix des rangs 13 à 20 à 129 au lieu de 128, avec la jauge pleine. Le récolteur finit 0,9 jour plus tard, et ne sort plus des eaux dans 5 mondes du contrôle sur 8 (1 avec le réglage retenu) ; dix visites au jour 26 dans un monde.

**La récolte automatique pendant une absence.** Huit cellules au palier 6, réserve vide et énergie pleine au départ :

| Absence        | avant                  | relance dès 7 points   | relance jauge pleine   |
| -------------- | ---------------------- | ---------------------- | ---------------------- |
| goutte, 30 min | 7 récoltes, énergie 1  | 4 récoltes, énergie 6  | 3 récoltes, énergie 7  |
| goutte, 4 h    | 7 récoltes, énergie 10 | 14 récoltes, énergie 6 | 8 récoltes, énergie 9  |
| goutte, 8 h 30 | 7 récoltes, énergie 10 | 28 récoltes, énergie 6 | 20 récoltes, énergie 7 |
| océan, 8 h 30  | 5 récoltes, énergie 10 | 14 récoltes, énergie 7 | 14 récoltes, énergie 7 |

Une absence d'une demi-heure rapporte donc moins qu'avant : c'est le prix des 6 points gardés, demandés par le propriétaire.

**Les duels du grand pilleur contre le joueur à dix visites, au dernier jour, 96 mondes :**

| 96 mondes                                       | avant     | après     |
| ----------------------------------------------- | --------- | --------- |
| duels gagnés par le pilleur                     | 96        | 96        |
| marge médiane (log du rapport des restes × 100) | 20,5      | 20,9      |
| marges sous 5                                   | 1         | 1         |
| pilleur, tout au rang 20                        | jour 22,8 | jour 22,7 |
| dix visites, tout au rang 20                    | jour 22,8 | jour 22,6 |

Sa puissance bouge de +0,2 % ± 0,2, celle du joueur à dix visites de +0,1 % ± 0,2.

**Deux contrôles rouges dans le monde témoin (27).** Le propriétaire a accepté 39 étoiles le 28/12/2026, et le milieu de huit parties pour les lignées le 29/12/2026 (fin de l'entrée). Les mêmes mesures dans 25 mondes :

| Mesure                                                  | borne      | monde 27      | 25 mondes, avant  | 25 mondes, après  |
| ------------------------------------------------------- | ---------- | ------------- | ----------------- | ----------------- |
| étoiles de héros possibles, dix visites                 | 38 au plus | 38 → 39       | 39,9 en moyenne   | 40,4 en moyenne   |
| mondes au-dessus de 38                                  |            |               | 17 sur 25         | 20 sur 25         |
| une lignée du tournoi gagne ses 8 rencontres, 4 joueurs | jamais     | 0 → 2 joueurs | 3 parties sur 100 | 8 parties sur 100 |

Les étoiles viennent de 420 coffres de héros au lieu de 413 dans le monde 27 ; en moyenne, 420 au lieu de 416. Pour les lignées, la médiane des huit mondes tient (`pnpm test:mondes`, la mesure qui fait foi depuis l'ADR 0145).

**Avec « Finir » sur la recherche des cellules filles (ADR 0255).** Les deux changements réunis, les robots du dépôt jouent exactement la même saison : 45 parties sur 45 identiques, parce qu'ils
n'accélèrent pas cette recherche. Un robot d'essai, non gardé, le fait à partir du palier 7, dans l'ordre de l'ADR 0255. Il y met de 15 à 23 heures par saison (5 à deux visites).

| Jour où tout est au rang 20 | robots du dépôt         | robot qui accélère aussi ses niveaux |
| --------------------------- | ----------------------- | ------------------------------------ |
| dix visites                 | 22 22 23 24 22 22 24 23 | 23 23 24 23 23 21 22 22              |
| grand pilleur               | 23 22 23 23 24 22 22 22 | 22 22 24 24 24 22 21 22              |
| quatre visites              | 23 22 23 23 21 22 22 23 | 23 22 23 23 22 23 22 23              |
| récolteur                   | 26 26 26 26 27 25 25 26 | 26 26 26 27 27 25 25 26              |
| deux visites                | 22 22 22 22 22 22 22 23 | 22 22 22 22 22 22 22 24              |

Aucune limite n'est franchie avec ce robot : `pnpm test:mondes` 36 sur 36, et les 198 essais des robots passent, étoiles (39) et tournoi compris. Le tournoi redevient vert par le tirage du monde 27, pas par une
correction. L'ADR 0255 avait mesuré trois contrôles rouges avec un robot pareil, sur la version d'avant : dans ce lot-ci, le hasard des mondes est tombé de l'autre côté.

Dans 24 autres mondes (graines 100 à 123), écart dans le même monde ± erreur type :

| Mesure                        | sans  | avec  | écart      |
| ----------------------------- | ----- | ----- | ---------- |
| dix visites, tout au rang 20  | 22,8  | 22,5  | −0,3 ± 0,2 |
| dix visites, jour 21 ou avant | 4     | 5     |            |
| grand pilleur                 | 22,4  | 22,4  | 0,0 ± 0,2  |
| quatre visites                | 22,1  | 22,1  | 0,0 ± 0,1  |
| récolteur                     | 26,0  | 25,6  | −0,4 ± 0,2 |
| récolteur, jour 23            | 0     | 3     |            |
| pilleur plus puissant         | 24/24 | 24/24 |            |

Depuis 70e84f39, les deux changements ensemble avancent le joueur à dix visites de 0,5 jour ± 0,2, le grand pilleur de 0,5 ± 0,2, quatre visites de 0,3 ± 0,1. Cinq mondes sur 24 au jour 21 ou avant, un d'eux au jour 20, c'est plus que
le huitième toléré : la marge est mangée. La prochaine récompense qui accélère la saison demandera un réglage.

**La version finale, après la revue.** La récolte automatique allumée sans sortie part désormais à la jauge pleine, elle réessaie toutes les vingt minutes quand la réserve était pleine, et elle
suit la cellule qui change de place. Ni prix, ni durée, ni borne ne bougent. La première heure est la même à la seconde près, pour qui joue bien comme pour le guidé.

| Jour où tout est au rang 20    | avant la revue          | version finale          |
| ------------------------------ | ----------------------- | ----------------------- |
| dix visites                    | 22 22 23 24 22 22 24 23 | 23 23 24 23 22 22 23 23 |
| grand pilleur                  | 23 22 23 23 24 22 22 22 | 23 22 23 23 24 22 22 22 |
| grand pilleur, sortie des eaux | 24 23 24 24 25 23 23 23 | 24 23 24 24 25 23 23 23 |
| quatre visites                 | 23 22 23 23 21 22 22 23 | 22 22 22 23 21 22 21 23 |
| récolteur                      | 26 26 26 26 27 25 25 26 | 26 26 26 27 26 25 26 26 |
| deux visites                   | 22 22 22 22 22 22 22 23 | 22 22 22 22 22 22 22 22 |

Monde 27, version finale : dix visites 24, grand pilleur 23, quatre visites 22, récolteur 25. Le grand pilleur vaut 135 % de la puissance du récolteur, en médiane.

**Vingt-quatre autres mondes** (graines 100 à 123), écart avec la version du 28/12/2026 dans le même monde ± erreur type, version finale :

| Rythme         | tout au rang 20 | sortie des eaux | puissance (milliers) |
| -------------- | --------------- | --------------- | -------------------- |
| dix visites    | −0,25 ± 0,18    | −0,21 ± 0,18    | +0,8 ± 0,6           |
| grand pilleur  | −0,13 ± 0,18    | −0,08 ± 0,22    | 0,0 ± 0,8            |
| quatre visites | −0,33 ± 0,13    | −0,17 ± 0,10    | +3,0 ± 1,4           |
| récolteur      | +0,29 ± 0,24    | +0,38 ± 0,22    | +2,9 ± 1,3           |

Le grand pilleur est plus puissant que dix visites et que le récolteur dans les 24. Mondes hors des dates du contrôle, sur ces 24 qu'il ne joue pas (3 au plus seraient permis ; le récolteur, lui, se juge maintenant en médiane) :

| Date                                  | le 28/12/2026 | avant la revue | version finale | finale, robot qui accélère aussi ses niveaux |
| ------------------------------------- | ------------- | -------------- | -------------- | -------------------------------------------- |
| dix visites, avant le jour 22         | 1             | 4              | 3              | 3                                            |
| dix visites, avant le jour 21         | 0             | 0              | 0              | 1 (au jour 20)                               |
| grand pilleur sorti, avant le jour 23 | 2             | 3              | 4              | 4                                            |
| récolteur, avant le jour 25           | 4             | 3              | 2              | 2                                            |

La marge est donc un peu moins mangée qu'avant la revue (5, 1, 5 et 7 avec le même robot d'essai, non gardé), mais il n'y en a plus : la prochaine récompense qui accélère la saison demandera un réglage.

**Qui vient peu gagne le plus.** Sa jauge restait pleine pendant de longues absences, et cette énergie se perdait. Neuf mondes (les huit, puis le 27), puissance en milliers :

| Rythme                     | le 28/12/2026                           | version finale                               | moyenne  | rang médian |
| -------------------------- | --------------------------------------- | -------------------------------------------- | -------- | ----------- |
| deux visites, un pillage   | 104 70 80 79 65 93 29 108 112           | 125 103 103 112 124 132 110 112 125          | 82 → 116 | 36 → 12     |
| deux visites, sans pillage | 96 62 82 72 76 81 72 70 92              | 130 105 99 114 102 99 81 85 103              | 78 → 102 | 39 → 21     |
| une visite, un pillage     | 11,7 7,5 8,8 7,8 8,6 11,0 8,4 14,7 13,0 | 53,8 11,1 33,5 52,9 33,0 24,6 27,3 49,5 59,7 | 10 → 38  | 347 → 150   |

L'écart moyen est de +34 ± 8, +24 ± 4 et +28 ± 5. Avant la revue, il était de +33 ± 8, +22 ± 3 et +24 ± 4 : les corrections n'y changent presque rien. La cause est surtout la relance : dans les essais d'avant, à deux visites, 71 milliers sans elle et 122 avec. À une visite, il n'a jamais tout au rang 20, avant comme après.

Celui qui vient deux fois et pille une fois ne dépasse personne de plus présent : en médiane, 61 % de la puissance de quatre visites, 58 % du récolteur, 50 % de dix visites, 44 % du grand pilleur. Il passe en revanche plus souvent les
50 % qui interdisent une attaque entre humains : à la fermeture, dix visites pourrait l'attaquer dans 4 mondes sur 9 au lieu de 0, quatre visites dans 9 au lieu de 3, le grand pilleur dans 1 au lieu de 0. Sans pillage, dix visites dans 2
au lieu de 0, quatre visites dans 5 au lieu de 0. À une visite, jamais.

L'ADR 0073 voulait que deux visites sans pillage ne dépassent pas le rang 50 à 100. C'était déjà manqué avant (rang médian 39) ; ce l'est davantage (21). Aucun contrôle ne surveille ce rang ; le propriétaire garde les 24 heures (plus bas).

**Les duels du grand pilleur**, mêmes 96 mondes : 96 gagnés sur 96 par le grand pilleur, marge médiane 20,7 (20,5 le 28/12/2026), aucune sous 5. Dix visites y a tout au rang 20 avant le jour 22 dans 8 mondes (13 le 28/12/2026, 12 avant la revue). Avec les 24 mondes
du dessus : 11 sur 120, contre 14 le 28/12/2026 et 16 avant la revue.

**Le monde témoin (27) et 24 autres.** Étoiles à dix visites : 39 dans le monde 27 (38 au plus : voir la fin de l'entrée), 40,3 en moyenne. Coffres de héros : 424 dans le monde 27, 421 en moyenne. Dans le monde 27, une seule lignée gagne ses 8 rencontres, celle du récolteur, au lieu de
deux ; dans les 25 mondes, 8 parties sur 100, comme avant la revue (3 le 28/12/2026).

**Et si la récolte automatique s'arrêtait plus tôt ?** Mesuré le 29/12/2026 sur les neuf mêmes mondes. Rang médian, puis puissance moyenne en milliers :

| Limite d'absence                  | deux visites, sans pillage | deux visites, un pillage | une visite, un pillage |
| --------------------------------- | -------------------------- | ------------------------ | ---------------------- |
| le 28/12/2026, sans relance seule | 39 · 78                    | 36 · 82                  | 347 · 10               |
| **24 heures (gardé)**             | **21 · 102**               | **12 · 116**             | **150 · 38**           |
| 12 heures                         | 23 · 103                   | 13 · 113                 | 305 · 18               |
| 8 heures                          | 26 · 98                    | 17 · 102                 | 296 · 16               |
| 4 heures                          | 28 · 94                    | 14 · 102                 | 333 · 13               |
| une seule relance par absence     | 28 · 92                    | 23 · 97                  | 330 · 12               |
| 4 heures, moitié de butin         | 31 · 85                    | 22 · 91                  | 340 · 12               |
| aucune relance                    | 35 · 85                    | 32 · 83                  | 330 · 12               |

Toutes les limites de date tiennent dans les huit cas, et la première heure ne change pas. Dans 24 autres mondes, rangs médians le 28/12/2026 : 37, 40 et 332 ; avec 4 heures : 24, 18 et 305. Le propriétaire garde les 24 heures.

**Réunie avec le concours de la semaine (ADR 0259 et 0262).** Avant : `main` ff357f31. Après : 26ab4322b. Huit mondes du contrôle, puis le 27 :

| Mesure                                  | `main`                     | réunie                     |
| --------------------------------------- | -------------------------- | -------------------------- |
| récolteur, tout au rang 20              | 25 26 27 26 25 25 26 27 26 | 26 26 27 26 25 24 26 26 25 |
| dix visites, jours premier, sur 19      | 6 5 9 6 9 9 7 6 4          | 9 4 6 8 15 9 6 6 5         |
| dix visites, tout au rang 20, réunie    |                            | 23 22 23 23 22 22 22 24 23 |
| grand pilleur, tout au rang 20, réunie  |                            | 22 22 23 22 25 22 22 22 23 |
| quatre visites, tout au rang 20, réunie |                            | 22 22 22 22 22 22 22 23 22 |

Deux contrôles y deviennent rouges : un récolteur au jour 24, et cinq jours premier dans le monde 27 pour quatre permis. Dans 48 autres mondes (graines 100 à 147), écart dans le même monde ± erreur type : récolteur +0,50 jour ± 0,18, et
avant le jour 25 dans 6 mondes au lieu de 11 ; dix visites, +0,15 jour premier ± 0,18, et −0,17 jour ± 0,16 pour tout au rang 20. La branche n'accélère donc pas le récolteur : c'est le tirage. **Aucun réglage n'a été cherché pour faire passer ces
parties-là.** Avec l'accord du propriétaire (ADR 0236), le récolteur, le premier du classement et les lignées se jugent au milieu des huit mondes.

Étoiles à dix visites dans le monde 27 : 32 au lieu de 39, parce que le classement ne donne plus de coffres de héros. La limite reste à 38.

**Contre-épreuves**, réglage faussé exprès puis remis : brachiosaure à 20/70, médiane de 8 rencontres gagnées sur 8, rouge ; armées des Spécimens à −15 % dès le jour 17, 10,5 jours premier, rouge ; niveaux 13 à 20 à 120 % et 115 %, récolteur au
jour 20, rouge. Réglages qui ne suffisent pas à faire rougir le contrôle visé : ankylosaure à 50/60 ou 20/70 ; niveaux 13 à 20 à 127 % et 126 %.

**Près de la limite :** parmi six lots de huit autres mondes, un dépasse les 9 jours premier (un aussi avant), et deux ont deux mondes au jour 21 à dix visites au lieu d'un permis (un avant).

**Pour rejouer :** `C:/Users/thier/Desktop/origins-27/reports/debut-sans-attente/absence-et-48-mondes/LISEZ-MOI.txt`, hors du dépôt.

**Pas mesuré :** un océan plein d'humains, les attaques subies en cours de saison par qui vient peu, et de vrais joueurs dans leur première heure.

## 2026-12-29 — Une quête du jour laisse choisir l'organite (ADR 0264)

**Demande.** Le propriétaire, le 29/12/2026 : « Au lieu de seulement la vacuole a augmenter, proposons un bâtiment et ça validera ».

**Changement.** Aucun chiffre. Tout chantier d'organite terminé finit la quête qui demandait la Réserve, et elle ne sort jamais le même jour que « Chantiers à terminer ». Le tirage du jour change.

**Mesure**, 48 mondes, moyenne, `main` (`114d2e96`) → maintenant. Quatre visites, deux visites : une attaque par jour au plus ; récolteur, une visite : aucune.

| Rythme         | quête finie, par saison | coffres de héros | tout au rang 20 | sortie des eaux | puissance finale  |
| -------------- | ----------------------- | ---------------- | --------------- | --------------- | ----------------- |
| dix visites    | 3,5 → 6,8               | 358 → 360        | 22,6 → 22,5     | 23,7 → 23,5     | 229 100 → 229 000 |
| grand pilleur  | 3,9 → 6,9               | 362 → 365        | 22,6 → 22,5     | 23,8 → 23,6     | 260 800 → 260 800 |
| quatre visites | 3,5 → 6,8               | 348 → 351        | 22,0 → 22,0     | 23,2 → 23,2     | 189 800 → 190 500 |
| récolteur      | 3,7 → 6,8               | 337 → 339        | 25,6 → 25,8     | 26,3 → 26,4     | 196 300 → 197 000 |
| deux visites   | 3,7 → 6,5               | 342 → 343        | 21,8 → 21,9     | 23,2 → 23,1     | 115 600 → 114 000 |
| une visite     | 1,9 → 6,1               | 293 → 297        | jamais          | jamais          | 48 400 → 49 800   |

**La quête se finit presque chaque fois qu'elle sort**, et rapporte de 1 à 4 coffres de héros de plus par saison. Les deux quêtes sortaient ensemble de 1,2 à 1,6 jour par saison ; plus jamais maintenant.
Les dates et la puissance bougent moins que le hasard d'un monde à l'autre, sauf la puissance à une visite par jour, à la limite. Le récolteur sort des eaux dans 30 mondes sur 48 au lieu de 34.

**Les bornes** : les huit mondes de la CI les tiennent toutes. Dans les 48 : dix visites avant le jour 22, 3 → 3, et après le jour 24, 3 → 1 ; pilleur après le jour 24, 4 → 0 ; pilleur sorti avant le jour 23,
3 → 5, et après le jour 25, 4 → 0 ; récolteur avant le jour 25, 5 → 7. Premier du classement à dix visites, au milieu des huit mondes de la CI : 7 → 7,5 jours, pour 9 permis.

**Pas mesuré** : un joueur qui choisit un organite rapide exprès pour cette quête.

## 2026-12-29 — Chaque lignée se juge avec son propre héros (ADR 0266, aucun chiffre changé)

**L'outil se trompait depuis le 23/12/2026** (`cdd45843e`) : il donnait à chaque lignée le héros de la lignée du robot, alors que le jeu le limite à la moitié de l'APEX de chacune. Les phrases de ce journal sur la meilleure lignée,
écrites depuis cette date, sont donc à relire avec l'ADR 0266, ainsi que ses tableaux.

**Milieu des huit mondes**, grand pilleur, dix visites, récolteur, paisible : 7,75, 6,5, 6,75 et 6,25 avant ; **7,25, 6,75, 6,25 et 6,25** maintenant, pour moins de 8. Sur 160 parties, une lignée gagne tout 4 fois au lieu de 15.

**Le passage de l'ankylosaure à 71/53, auquel le propriétaire avait répondu « Oui », n'est pas fait** : la question reposait sur une mesure fausse. C'est un choix de Claude, à confirmer ; le propriétaire en a été prévenu et n'a rien
ajouté. L'ankylosaure reste à 62/56.

**Contre-épreuve**, jouée puis remise : la défense comptée autant que l'attaque (100 au lieu de 300, chaque lignée à 118), médiane de 8 chez les quatre joueurs, rouge.

**Pour rejouer :** `C:/Users/thier/Desktop/origins-27/reports/mesure-des-lignees/LISEZ-MOI.txt`, hors du dépôt.

## 2026-12-30 — Un concours tous les trois jours, trois thèmes (ADR 0271)

**Demande.** Le propriétaire, le 30/12/2026 : « Concours tous les 3 j pas 7. », puis « Oui spécimens plus forts » et « Oui 10 » (coffres au premier).

**Changement.** Huit concours de trois jours par saison, tous payés, au lieu de quatre dont trois payés. Lots par concours, du premier rang au dernier payé : 5, 4, 4, 3 et 2 heures de production au lieu de 8, 7, 6, 4 et 2 ;
4, 2, 2, 1 et 1 accélérateurs au lieu de 10, 6, 4, 2 et 1 ; 110, 75, 45, 20 et 10 protéines au lieu de 300, 200, 120, 60 et 30. Coffres de héros inchangés. Pillage médian des Spécimens :
2 000, 15 000, 40 000, 110 000 et 260 000 aux jours 4, 9, 13, 19 et 27, au lieu de 300, 2 000, 5 000, 13 000 et 30 000 ; dans la saison en cours, la même pente à partir du jour 10.

**Mesure de l'étude, avec 4 coffres au premier et sans l'énergie**, donc pas exactement ces lots. Coffres gagnés aux concours en une saison, moyenne de seize mondes, un robot seul face aux Spécimens, avant → après :

| Rythme         | Coffres     |
| -------------- | ----------- |
| une visite     | 9,6 → 1,3   |
| deux visites   | 10,0 → 15,8 |
| quatre visites | 10,6 → 13,4 |
| dix visites    | 17,8 → 22,9 |
| grand pilleur  | 22,6 → 27,1 |

Avec 10 coffres au premier, ces lots et l'énergie moins chère, seize mondes par rythme : 3, 42, 37, 60 et 69 en saison neuve ; 3, 33, 33, 55 et 63 dans la saison en cours. **Celui qui vient une fois par jour y perd dans tous les cas** : il gagnait faute d'adversaires.

**Le grand pilleur seul, sans l'énergie**, 88 mondes, avec 4 coffres, 2 heures et 1 accélérateur au premier : il sort avant le jour 23 dans 12 mondes au lieu de 6, et huit mondes au hasard cassent sa borne dans 30 % des cas au lieu de 10 %.
**Avec ces lots-ci et 10 coffres, toujours sans l'énergie**, 88 mondes, saison neuve : il sort trop tôt dans 18 mondes, dont deux des huit de la CI (au jour 22, pour un permis), et huit mondes au hasard cassent une borne dans 74 % des cas
(57 à 87) ; 49 % dans la saison en cours. Avec 2, 2, 1, 1 et 1 heures et un accélérateur partout : bornes de la CI tenues de justesse, 61 % (41 à 78). **Le concours et l'énergie sortent donc ensemble** (ADR 0271).

**Avec l'énergie moins chère (ADR 0272), ces lots-ci et 10 coffres**, saison neuve, 176 mondes : tout au rang 20 aux jours 23,3 (dix visites) et 23,7 (grand pilleur), au lieu de 22,5 et 22,4 ; grand pilleur sorti trop tôt dans 3 mondes, trop
tard dans 7. Huit mondes au hasard cassent une borne dans 32 % des cas, contre 22 % avant ; 14 % sur les 88 premiers mondes, 49 % sur les 88 autres. Avec 3, 3, 2, 2 et 1 heures, essayé d'abord : 45 % sur les 88 premiers. **La marge est mince.**
La saison en cours, avec sa grille et l'énergie changée au jour 10, 88 mondes : 23,0 et 23,1, et 40 % des cas.

Ce risque ne compte que les dates de deux rythmes, dix visites et grand pilleur. Et ces mesures paient le « meilleur tueur », que l'étape 1 ne paie pas encore.

**Le joueur qui fait tout et finit premier aux huit concours** ouvre 452 coffres au lieu de 402, et reçoit huit Légendaires garantis au lieu de sept. Les essences seules lui en paient un dans moins de 5 % des cas (`human.test.ts`).

**Pas mesuré** : un « meilleur tueur » qui ne paie personne ; « Cellules filles » à sa place, cette saison ; ces lots sans l'énergie pour les autres rythmes ; un océan plein d'humains ;
un joueur arrivé en cours de saison ; un joueur qui vise un concours, par exemple en gardant ses gains pour le bon thème.

**Pour rejouer :** `C:/Users/thier/Desktop/origins-27/reports/concours-trois-jours/`, hors du dépôt.

## 2026-12-30 — La chasse à un demi-point, l'attaque à un point (ADR 0272)

**Intention.** Le propriétaire, le 30/12/2026 : « Passons la conso d'énergie à un plus faible taux. 0.5 pour la chasse 1 pour les ennemies robots ou humains », puis « Les événements, on laisse 2. »

**Changement**, en points : chasse 1, 2, 3 → 0,5 partout ; attaque 2 → 1. Prédateurs, gisements, Léviathan, récoltes, coffres, jauge et réserve gardée : pareils. Dans `packages/data`, tout se compte en demi-points.

**Mesure de l'étude**, faite sur `d13dd335` avant ce code, avec les mêmes prix. Jour où tout est au rang 20, 88 mondes :

| Réglage                                                      | dix visites | grand pilleur | grand pilleur sorti avant le 23 / après le 25 | huit mondes au hasard cassent une borne |
| ------------------------------------------------------------ | ----------- | ------------- | --------------------------------------------- | --------------------------------------- |
| avant                                                        | 22,6        | 22,4          | 6 / 1                                         | 19 %                                    |
| **énergie seule**                                            | **23,3**    | **23,5**      | **0 / 9**                                     | **53 %**                                |
| énergie, et concours de trois jours avec ses lots (ADR 0271) | 23,4        | 23,7          | 2 / 2                                         | 14 %                                    |

**L'énergie seule casse aussi une borne des huit mondes de la CI** : dix visites, tout au rang 20 au jour 26 dans l'un d'eux, pour 25 au plus. Avec le concours, les huit mondes tiennent. L'énergie ne sort donc pas sans lui.

Lots du concours : 10 coffres et 5 heures de production au premier, puis 4, 4, 3 et 2 heures. **Les 14 % sont en partie de la chance** : 88 autres mondes donnent 49 %. Sur les 176 réunis : 32 %, contre 22 % avant ; tout au rang 20 aux
jours 23,3 et 23,7. L'énergie seule n'a pas été jouée sur les 88 autres. Ces mesures paient le « meilleur tueur », que la première étape du concours ne paie pas encore.

Trois robots « sans limite », qui attaquent tant qu'il reste de l'énergie, ont été ajoutés pour l'étude. Attaques par jour, jours 8 à 20, neuf mondes, et puissance finale, 17 mondes (neuf à quatre visites) :

| Sans limite    | attaques par jour | puissance finale  |
| -------------- | ----------------- | ----------------- |
| dix visites    | 13,2 → 31,3       | 323 000 → 491 000 |
| quatre visites | 11,8 → 22,9       | 265 000 → 333 000 |
| deux visites   | 5,6 → 12,5        | 146 000 → 213 000 |

Les robots habituels gardent leur nombre d'attaques et leur puissance : dix visites sans attaque, 197 000 → 198 000.

Autres effets, mêmes robots sans limite, neuf mondes, avant → maintenant ; pillage aux jours 8 à 20 :

| Sans limite                    | dix visites        | quatre visites     | deux visites      |
| ------------------------------ | ------------------ | ------------------ | ----------------- |
| ATP et lipides pillés par jour | 1,4 → 3,2 millions | 1,2 → 2,0 millions | 0,5 → 1,0 million |
| niveau du meilleur héros       | 12,1 → 15,7        | 8,9 → 12,8         | 5,9 → 9,1         |
| essences de combat, par saison | 128 → 163          | 123 → 148          | 118 → 143         |
| rivaux différents attaqués     | 57 → 89            | 49 → 77            | 47 → 82           |

Chaque rival battu pour la première fois donne un accélérateur. Le grand pilleur, à six attaques : essences 114 → 126, même butin à peu près.
**Deux visites tout en attaques battent dix visites sans attaque dans 84 % des duels, au lieu de 5 %.**

**À surveiller.** Le grand pilleur finit un jour plus tard ; la cause n'est pas isolée. Les protéines dorment à la fin chez qui attaque sans limite à dix visites (68 000 → 347 000). Dix visites sans attaque : la faim touche 2 parties
sur 17 au lieu de 0, trop peu pour conclure. Un humain peut être pillé plus vite : la limite par semaine ne change pas pour ses ressources, et ses troupes perdues n'en ont pas.

**Pas mesuré :** l'énergie achetée à la boutique d'alliance, qu'aucun robot n'achète : 150 crédits pour 5 points, sans limite, soit 35 à 50 points par jour avec les dons et les aides, et jusqu'à 70 avec la recherche des dons au plus haut.
Les 31 attaques par jour ne sont donc pas un maximum. Ni les pillages entre humains, un robot qui chasse d'abord pendant le premier jour, une armée géante dont le joueur s'arrête.

**Pour rejouer :** `C:/Users/thier/Desktop/origins-27/reports/energie-moins-chere/mesures` et `…/concours-trois-jours/mesures/energie`, hors du dépôt.

## 2027-01-01 — Un départ guidé pas à pas (ADR 0279)

**Intention :** qu'un nouveau joueur comprenne quoi faire, et voie bâtiments, troupes, récolte, héros, chasse et attaque dans sa première visite.

**Changement :**

| Chiffre                                                   | avant                           | maintenant                                        |
| --------------------------------------------------------- | ------------------------------- | ------------------------------------------------- |
| palier des héros, des coffres et du Symbiosome            | 0, bâti à la naissance          | 4, à bâtir (60 ATP, 20 lipides, 30 s)             |
| palier du Centrosome et des troupes                       | 4                               | 2                                                 |
| palier des lipides                                        | 2                               | 0                                                 |
| palier de la Vacuole et des Cils                          | 1                               | 3                                                 |
| palier des premiers gènes                                 | 2                               | 4                                                 |
| prix d'un gène pris seul                                  | impossible, deux d'un coup      | la moitié de la ligne                             |
| ouverture des rivaux (palier 5)                           | une chasse et le jour 2         | une chasse                                        |
| première récolte, quelle que soit la distance             | 30, 60 ou 600 s                 | 20 s, une seule à la fois                         |
| première chasse et première attaque                       | 68 s, trajet entier             | 24 s, une fois                                    |
| première Mitochondrie                                     | 3 s                             | 30 s                                              |
| « Finir » sur les naissances de cellules filles           | jamais avant le palier 7        | au palier 2 aussi, avec l'heure offerte           |
| réserve d'ATP sans Vacuole                                | 80                              | 160                                               |
| première heure d'accélérateur                             | avec les premiers coffres       | à la naissance, déduite des premiers coffres      |
| récompenses des tutos Build, Bricks, Nucleus, Expedition  | selon le chapitre               | le prix de l’étape suivante                       |
| organites demandés pour le Noyau au niveau 2              | 3 (Mitochondrie, Vacuole, Cils) | 2 (Mitochondrie, Ribosomes)                       |
| heure d'accélérateur d'une partie d'avant, coffres fermés | au premier coffre               | à la relecture, puis déduite des premiers coffres |
| quête de bienvenue                                        | aucune                          | ouvrir 3 coffres de héros                         |

**Mesure avant et après,** robot de la première session (`playFirstSession`, huit mondes, il récolte et finit ses chantiers), puis robot appliqué (`simulate`), en secondes depuis la naissance. Un robot ne lit pas : il va bien plus vite qu'un
humain, seuls l'ordre et l'écart se comparent.

| Étape                             | avant           | maintenant |
| --------------------------------- | --------------- | ---------- |
| première récolte rentrée          | 143             | 24         |
| chasse ouverte                    | 323 à 521       | 24         |
| coffres d'arrivée ouverts         | 0               | 25         |
| plus longue attente, 20 minutes   | 49 à 164        | 0 à 30     |
| premier gène (appliqué)           | 117             | 73         |
| première chasse gagnée (appliqué) | 458 à 551       | 49         |
| première attaque (appliqué)       | 86 400 (jour 2) | 49         |

Le guide entier, joué dans Edge en temps réel par un robot qui touche dès qu'il peut : 3 min 32 s.

Le robot appliqué prend son premier gène après sa première attaque, comme le joueur guidé ; sans cette attente il le prenait à 25 secondes. En six heures, il
gagne 16 ou 17 attaques selon le monde (quatre mondes).

**À surveiller.** Le Noyau passe au niveau 3 entre 35 et 1 005 secondes selon le monde, pour 633 à 1 467 avant ; au niveau 4, entre 1 422 et 3 535, à peu près comme avant. Attaquer dès la première visite expose aussi plus tôt : le
premier assaut d'un rival est mesuré plus de quatre heures après l'ouverture.

## 2027-01-01 — Toucher la cellule ne donne plus rien (ADR 0284)

**Intention :** retirer le clic répété, demandé par le propriétaire, sans rendre le départ plus lent ni bloquer personne.

**Changement :**

| Chiffre                                       | avant                                 | maintenant                                          |
| --------------------------------------------- | ------------------------------------- | --------------------------------------------------- |
| un toucher sur la cellule                     | 0,1 ATP, 10 touchers de suite au plus | rien                                                |
| réserve à la naissance                        | 0                                     | 20 ATP et 15 lipides                                |
| tuto « Récolter »                             | 10 touchers, 2 ATP et 1 lipide        | retiré, sa récompense entre dans la réserve         |
| quête « récoltez du sucre »                   | au toucher, 5 à 12 ATP                | sur la carte, 100 à 250 ATP, jamais avec sa jumelle |
| touchers à la première attaque, fiche ouverte | « Marche 1 », « Tout », « Attaquer »  | « Attaquer »                                        |
| touchers à la première chasse, fiche ouverte  | « Marche 1 », « Tout », « Chasser »   | « Chasser »                                         |

**Mesure, le début** (huit mondes ; le robot humain ne demande aucune récompense de tuto, comme qui refuse le guide) :

| Étape                                           | avant       | réserve 2 et 1 | maintenant, 20 et 15 |
| ----------------------------------------------- | ----------- | -------------- | -------------------- |
| avec le guide : premier bâtiment                | 0 s         | 0 s            | 0 s                  |
| avec le guide : carte, avec puis sans « Finir » | 24 et 485 s | 24 et 485 s    | 24 et 485 s          |
| avec le guide : plus longue attente du début    | 102 s       | 102 s          | 73 s                 |
| sans le guide : palier 1                        | 3,3 min     | 4,3 min        | 3,8 min              |
| sans le guide : palier 2                        | 6,8 min     | 8,3 min        | 7,8 min              |
| sans le guide : carte                           | 17 min      | 23,5 min       | 15 min               |
| sans le guide : rivaux                          | 18 min      | 24,5 min       | 16 min               |
| sans le guide : Noyau 3, médiane                | 23,4 min    | 32,1 min       | 21,4 min             |

La carte se gagne d'un coup, pas peu à peu : il faut assez de lipides (12 au moins) pour qu'après le Noyau 2 il en reste 20,
le prix de la Mitochondrie 2. L'ATP seul, même à 159, laissait la carte à 18,3 minutes et le Noyau 3 à plus de 25. Le robot ne regarde que tous les quarts de minute : avec certaines réserves (17, 32 ou 47 ATP), il lui manque 1 ATP
à cet instant et il passe son tour, ce qu'un joueur ne ferait pas.

**Mesure, la saison** (`pnpm test:mondes`, 38 essais, médianes des huit mondes). « Avant » est le commit 6f900ad19 : les ADR 0279 et 0280 y sont déjà.

| Joueur                              | avant | réserve 2 et 1 | maintenant, 20 et 15 |
| ----------------------------------- | ----- | -------------- | -------------------- |
| présent : tout au maximum, jour     | 24    | 24             | 24                   |
| présent : jours premier (au plus 9) | 8,5   | 9              | 8                    |
| pilleur : tout au maximum, jour     | 24    | 24             | 24                   |
| récolteur : tout au maximum, jour   | 27    | 26,5           | 26                   |
| paisible : tout au maximum, jour    | 23    | 23             | 23                   |
| paisible : terre ferme, jour        | 25    | 24             | 24                   |

Réserves voisines essayées, jours premier : 5 et 12 : 9 ; 12 et 12 : 10 ; 12 et 15 : 9,5 ; 15 et 15 : 9,5 ; 20 et 20 : 9,5. Sur huit
autres mondes, hors des essais du dépôt : 9,5 avec 2 et 1, 10 avec 20 et 15, 8,5 avec 5 et 12, qui y manque deux autres
seuils. Sur les seize mondes réunis, la moyenne est la même avec ou sans la réserve (9,75 et 9,7). La réserve ne change donc
pas ce chiffre : il est au ras du seuil et bouge d'un jour au hasard des mondes.

**La cible de la quête.** À 5 à 12 ATP, une seule récolte, 60 ATP au moins, la finissait toujours. Elle prend la cible de sa jumelle, 100 à 250 ; les quêtes déjà
tirées gardent la leur, et le tirage des autres ne bouge pas. Joueur à dix visites, 48 mondes hors du contrôle : 8,56 jours premier avant, 8,54 après, écart −0,02
(erreur type 0,02).

**Le lot entier face au jeu en ligne.** Joueur à dix visites, mondes hors du contrôle (graine 201 + i, océan 3000 + 17 i, place 1 + 11 i modulo 500), jours premier sur 19, en moyenne (médiane) :

| Mondes           | en ligne, 0500caf5 | ce lot entier | écart dans le même monde |
| ---------------- | ------------------ | ------------- | ------------------------ |
| 48, i de 0 à 47  | 8,23 (8)           | 8,54 (8)      | +0,31 ± 0,15             |
| 48 neufs, i à 95 | 9,88 (9)           | 10,25 (10)    | +0,38 ± 0,26             |
| les 96           | 9,05 (9)           | 9,40 (9)      | +0,34 ± 0,15             |

L'écart est petit mais dépasse deux erreurs types (2,3) : le lot fait gagner un tiers de jour à la première place. **Au propriétaire de décider : garder ainsi, ou régler.** Aucun chiffre
du jeu n'a été changé pour cela. Le jeu en ligne donne déjà 8,2 ou 9,9 selon les 48 mondes : les 9,7 jours lus plus haut viennent surtout du tirage des mondes.

**Décision du 02/01/2027.** Deux choix proposés : A, garder, l'écart est petit ; B, régler pour revenir au chiffre d'avant. Claude conseillait A. Réponse du propriétaire, mot pour mot : « Change toutes les recommandations proposées elles sont cohérentes ». Elle vaut pour l'ensemble des recommandations, pas pour ce seul point : c'est donc A. **On garde ainsi**, aucun chiffre du jeu ne change (T1-27).

Retirer la quête au lieu de la faire compter la carte donnait 10 jours premier au présent, au-dessus du seuil : elle est donc gardée.

**À surveiller.** Le seuil des jours premier : n'importe quel petit changement peut le faire passer ou échouer sans raison.

## 2027-01-02 — Un pouvoir aux héros Légendaires et Mythiques, à quatorze héros (ADR 0293, proposé)

**Intention :** donner à Liopleurodon, Mosasaure et Mégalodon un effet propre, sûr et calculé d'avance, qui grandit d'un point par étoile, sans
creuser l'écart entre petits et grands joueurs ni rendre un héros obligatoire.

**Changement :** Liopleurodon, charge +15 % → Critique, attaque +10 à +15 %. Mosasaure, pertes −15 % → Esquive, −15 à −20 %. Mégalodon, charge +25 % →
Mâchoires, attaque +15 à +20 % et pertes −20 à −25 %. Les onze autres ne changent pas.

**Mesure, la saison** (huit mondes, médianes, mêmes graines ; « avant » est le commit 9dcede4f6). Attaque réelle, pouvoirs face à aujourd'hui :

| Joueur               | jour 1 | jour 3 | jour 10 | jour 20 | jour 27 | puissance, jour 27 | pertes en sortie |
| -------------------- | ------ | ------ | ------- | ------- | ------- | ------------------ | ---------------- |
| petit, 2 visites     | 0 %    | +8,6 % | +4,4 %  | +4,7 %  | +3,1 %  | 123 206 → 119 396  | 207 → 177        |
| moyen, 4 visites     | 0 %    | +5,9 % | +3,9 %  | +3,8 %  | +4,0 %  | 196 285 → 200 317  | 3 599 → 3 058    |
| présent, 10 visites  | +3,3 % | +7,9 % | +7,4 %  | +5,7 %  | +5,2 %  | 229 101 → 230 277  | 6 958 → 6 255    |
| récolteur, 0 attaque | +4,5 % | +7,1 % | +5,5 %  | +0,3 %  | +4,2 %  | 199 458 → 199 800  | 295 → 231        |
| pilleur, 6 attaques  | +6,8 % | +7,1 % | +8,1 %  | +5,1 %  | +7,0 %  | 260 439 → 260 561  | 20 923 → 18 003  |

| Contrôle                                                          | avant            | après            |
| ----------------------------------------------------------------- | ---------------- | ---------------- |
| attaque du pilleur face au petit, jours 3, 10, 27                 | 1,83 2,06 2,87   | 1,81 2,13 2,97   |
| tout au maximum, jour (petit, moyen, présent, récolteur, pilleur) | 23 22 24 26 24   | 23 21 24 26 24   |
| tournoi : le pilleur bat petit, moyen, présent, récolteur         | 64 sur 64 chacun | 64 sur 64 chacun |
| meilleure lignée, victoires sur 9 (les cinq joueurs)              | 5,5 à 7,25       | 6 à 7,5          |
| part des héros dans la force, pilleur                             | 18,5 %           | 20,6 %           |

**Mesure, chaque héros** (ce qu'il vaut en tournoi, en pour cent d'armée en plus face à une équipe jumelle sans héros ; 16 armées) :

| Héros                       | niveau 1, 0 étoile | niveau 8, 2 étoiles | niveau 30, 5 étoiles |
| --------------------------- | ------------------ | ------------------- | -------------------- |
| Helicoprion, sans pouvoir   | 4,0                | 4,4                 | 6,3                  |
| Dunkleosteus, sans pouvoir  | 6,2                | 6,6                 | 8,2                  |
| Liopleurodon, avant → après | 4,0 → 4,5          | 4,8 → 5,7           | 7,6 → 7,6            |
| Mosasaure, avant → après    | 7,2 → 7,2          | 8,2 → 8,5           | 10,6 → 11,6          |
| Mégalodon, avant → après    | 4,0 → 9,5          | 5,3 → 11,3          | 7,6 → 13,0           |

**Mesure, avec ou sans Légendaire** (premier Légendaire ou Mythique garanti au jour 1 pour qui joue beaucoup, au jour 2 ou 3 pour le petit joueur). Attaque du joueur
présent face au même joueur qui n'en reçoit jamais de garanti : Critique +8,6 % au jour 1 et +8,1 % au jour 27 ; Mâchoires +13,3 % puis +12,4 % ;
Esquive −0,1 % puis +3,5 %. Aujourd'hui : −0,1 à +0,5 % au jour 1, +3,4 à +5,1 % au jour 27.

**À surveiller.** Le meilleur score de lignée passe de 7,25 à 7,5 chez le pilleur, pour un seuil à 8. Liopleurodon reste derrière Dunkleosteus en tournoi.
Les robots affrontent surtout des rivaux simulés : la force des pouvoirs entre vrais joueurs n'est mesurée que par le tournoi et les armées jumelles.

## 2027-01-02 — Six géants de plus, neuf porteurs de pouvoir (ADR 0293, proposé)

**Intention :** faire entrer six géants d'un coup, chacun avec un pouvoir qui sert, sans creuser l'écart entre petits et gros joueurs, sans toucher aux chances
des coffres, et sans qu'une paire de héros écrase les autres.

**Changement :** trois Légendaires (Xiphactinus en attaque, Sarcosuchus et Jaekelopterus en défense), trois Mythiques (Livyatan et Spinosaure en attaque, Leedsichthys
en défense). Les pertes évitées par les deux héros réunis s'arrêtent à 25 %. Voile est passé de 15 à 20 % pendant le réglage.

**Mesure, la saison** (huit mondes, médianes, mêmes graines). « Avant » : commit 9dcede4f6. « Trois » : l'entrée précédente. « Neuf » : ce changement.

| Contrôle                                   | avant       | trois       | neuf        |
| ------------------------------------------ | ----------- | ----------- | ----------- |
| petit : attaque, jour 27                   | 85 229      | 87 870      | 87 585      |
| moyen : attaque, jour 27                   | 154 251     | 160 447     | 155 376     |
| présent : attaque, jour 27                 | 194 934     | 205 144     | 200 500     |
| récolteur : attaque, jour 27               | 157 556     | 164 138     | 163 079     |
| pilleur : attaque, jour 27                 | 244 365     | 261 367     | 251 141     |
| pilleur face au petit : attaque, jour 3    | 1,83        | 1,81        | 1,86        |
| pilleur face au petit : attaque, jour 10   | 2,06        | 2,13        | 2,08        |
| pilleur face au petit : attaque, jour 20   | 3,16        | 3,17        | 3,22        |
| pilleur face au petit : attaque, jour 27   | 2,87        | 2,97        | 2,87        |
| pilleur face au petit : défense, jour 27   | 2,16        | 2,26        | 2,30        |
| pilleur : puissance, jour 27               | 260 439     | 260 561     | 258 527     |
| pilleur : cellules perdues en sortie       | 20 923      | 18 003      | 16 573      |
| pilleur : tout au maximum, jour            | 24          | 24          | 24          |
| meilleure lignée, la plus haute des cinq   | 7,25        | 7,5         | 7,5         |
| part des héros, pilleur                    | 18,5 %      | 20,6 %      | 20,5 %      |
| tournoi : le pilleur bat les quatre autres | 256 sur 256 | 256 sur 256 | 256 sur 256 |

**Mesure, chaque géant** (ce qu'il vaut en tournoi, en pour cent d'armée en plus, niveau 8 et 2 étoiles ; 16 armées) : Xiphactinus 4,8 ; Sarcosuchus 4,9 ; Liopleurodon 5,7 ;
Jaekelopterus 7,5 ; Spinosaure 8,1 ; Mosasaure 8,5 ; Leedsichthys 9,9 ; Livyatan 10,5 ; Mégalodon 11,3. Repères : Archelon 3,4, Dunkleosteus 6,6. Défense ajoutée :
Jaekelopterus +6,4 %, Sarcosuchus +11,0 %, Leedsichthys +15,4 % ; Archelon +2,2 %.

**Mesure, les paires** (même unité). Sans la limite de 25 % sur les pertes évitées, Mégalodon avec Leedsichthys valait 17,7. Avec elle : Mégalodon 13,9, Livyatan 14,2, Spinosaure 14,3, chacun avec
Leedsichthys. Un Épique avec un Peu commun : 6,9.

**Mesure, les coffres** (3 000 saisons par ligne, vrais tirages, avec les coffres ouverts par les robots). Étoiles : les saisons complètes des robots, moyenne de huit mondes.

| Joueur                                                    | petit, 355 coffres | moyen, 378 | gros, 406 |
| --------------------------------------------------------- | ------------------ | ---------- | --------- |
| géants obtenus                                            | 2,6 → 4,3          | 2,7 → 4,7  | 2,7 → 4,7 |
| chance d'avoir un Légendaire précis                       | 95 → 65 %          | 97 → 71 %  | 97 → 71 % |
| chance d'avoir un Mythique précis                         | 73 → 26 %          | 79 → 30 %  | 79 → 30 % |
| essences de coffre du Légendaire le mieux doté            | 254 → 123          | 338 → 132  | 341 → 134 |
| essences de coffre du Mythique le mieux doté              | 76 → 26            | 91 → 28    | 95 → 30   |
| étoiles du meilleur géant, jour 27                        | 1,8 → 1,1          | 2,1 → 1,8  | 2,5 → 2,1 |
| les mêmes, étoile légendaire à 70 essences au lieu de 100 | 1,1                | 2,4        | 3,1       |

**À surveiller.** Les étoiles du petit joueur. Liopleurodon et Xiphactinus, derrière Dunkleosteus en tournoi. Les robots choisissent leur héros à sa seule force, sans regarder les pouvoirs.

**Deux essais des robots échouent, leurs seuils n'ont pas été touchés** (`packages/bots/src/human.test.ts`) :

- « tous ses organites au rang 20 au jour 23, à un jour près » : jour 25 dans son seul monde. Sur 24 mondes, 23,71 jours avant et 23,75 après, écart +0,04 (erreur type
  0,20) ; 2 mondes sur 24 dépassent le jour 24, avant comme après. Ce n'est pas un retard, c'est le tirage de ce monde.
- « les essences seules ne forment presque jamais un Légendaire » : le Mythique le mieux doté finit à 27 essences sur 500, l'essai en veut plus de 30. C'est l'éparpillement
  du tableau ci-dessus. Seul le versement des essences au héros suivi le ramènerait au-dessus (39 dans le modèle, pour le petit joueur).

## 2027-01-02 — Aucun Légendaire sous un Épique (ADR 0293, proposé)

**Intention :** au niveau 8 avec 2 étoiles, Liopleurodon, Sarcosuchus et Xiphactinus passent Dunkleosteus (6,6) avec une marge claire, et restent sous Spinosaure (8,1), le plus faible des
Mythiques. Dunkleosteus ne bouge pas.

**Changement :** chacun garde son effet et évite aussi des pertes, un point de plus par étoile. Liopleurodon : attaque +10 → +12 %, pertes −7 %. Sarcosuchus : défense +10 → +14 %, pertes −10 % ;
son pouvoir s'appelle « Écailles ». Xiphactinus : pertes −10 % en plus de ses trajets. L'attaque ou la défense seules n'y suffisaient pas : Critique à 20 % donnait 6,3, Écailles à 20 % 5,6, Sprint avec
14 % d'attaque 6,1. Dans le schéma, un Mythique devait avoir plus d'effets qu'un Légendaire ; il doit maintenant en avoir au moins autant, avec un total plus grand et chaque effet commun plus fort.

**Mesure, chaque héros** (valeur au tournoi, en pour cent d'armée en plus ; 16 armées) :

| Héros                  | niveau 1, 0 étoile | niveau 8, 2 étoiles | niveau 30, 5 étoiles |
| ---------------------- | ------------------ | ------------------- | -------------------- |
| Dunkleosteus, repère   | 6,2                | 6,6                 | 8,2                  |
| Liopleurodon           | 4,5 → 6,1          | 5,7 → 7,3           | 7,6 → 10,0           |
| Sarcosuchus            | 6,2                | 4,9 → 7,3           | 11,0                 |
| Xiphactinus            | 6,2                | 4,8 → 7,3           | 10,6                 |
| Spinosaure, non touché | 6,8                | 8,1                 | 8,8                  |

Le pas de la mesure est de 0,25 : au niveau 1, les trois sont à égalité avec Dunkleosteus. Paires au niveau 8 : Mégalodon avec Sarcosuchus 13,5, sous Mégalodon avec Leedsichthys (13,9).

**Un premier réglage a été refusé par un essai.** Avec Sarcosuchus à +10 % et −12 % (puis −11 %), le présent était premier du classement 9,5 jours sur 19, en médiane des huit mondes, pour 9 au plus
(ADR 0236). Avec +14 % et −10 %, la médiane revient à 9. Le seuil n'a pas bougé, mais on est à sa limite : sans les pouvoirs, la médiane est à 8 ; avec les neuf d'avant ce réglage, à 9.

**Mesure, la saison** (huit mondes, médianes, mêmes graines) :

| Contrôle                                           | avant les pouvoirs | neuf pouvoirs | trois renforcés |
| -------------------------------------------------- | ------------------ | ------------- | --------------- |
| pilleur face au petit : attaque, jour 27           | 2,87               | 2,87          | 2,78            |
| pilleur face au petit : défense, jour 27           | 2,16               | 2,30          | 2,46            |
| petit : attaque, jour 27                           | 85 229             | 87 585        | 90 222          |
| pilleur : attaque, jour 27                         | 244 365            | 251 141       | 251 146         |
| pilleur : cellules perdues en sortie               | 20 923             | 16 573        | 15 931          |
| part des héros, pilleur                            | 18,5 %             | 20,5 %        | 20,4 %          |
| meilleure lignée, la plus haute des cinq (seuil 8) | 7,25               | 7,5           | 7               |
| tournoi : le pilleur bat les quatre autres         | 256 sur 256        | 256 sur 256   | 256 sur 256     |

**Le rang 20 au jour 25 : la preuve.** Jour où le présent a tout au rang 20, dans les mêmes 24 mondes (huit de l'ADR 0142, puis seize de plus) :

- avant les pouvoirs : 24 24 24 23 23 23 24 24 24 24 24 25 24 24 24 23 24 24 24 22 23 22 25 24, moyenne 23,71 ;
- avec les neuf, trois renforcés : 24 23 24 24 25 23 24 23 23 24 23 24 24 24 24 23 24 25 23 23 23 24 24 24, moyenne 23,71.

Écart 0,00 (erreur type 0,18) ; 2 mondes sur 24 au jour 25, avant comme après. L'essai (`human.test.ts`) lit un seul monde, la graine 7 : il échouait ce matin et passe maintenant, sans que rien n'ait
visé cette date. **Correction proposée, pas appliquée :** lire la médiane des huit mondes dans `packages/bots/mondes/equilibre.test.ts`, entre les jours 22 et 24, à côté de la règle « un monde sur huit au
plus au jour 25 » qui y est déjà, et retirer la lecture du seul monde. Elle relâche l'exigence sur ce monde : elle attend un accord.

**Les 30 essences mythiques : d'où vient le seuil.** Claude l'a posé le 19/12/2026 (commit `ab0da3595`), comme plancher sous une mesure de 70 (ADR 0139) ; aucun mot du propriétaire ne le demande. Il n'y avait alors
qu'un Mythique. Le joueur de l'essai reçoit toujours 70 essences mythiques, partagées entre quatre : le mieux doté finit à 27.

| Réglage possible, non appliqué                                                    | le mieux doté | essences mythiques en tout |
| --------------------------------------------------------------------------------- | ------------- | -------------------------- |
| rien                                                                              | 27            | 70                         |
| un coffre d'essences mythiques sur trois versé au Mythique possédé le plus avancé | 29            | 70                         |
| le même, un sur deux                                                              | 32            | 70                         |
| une essence de plus par coffre d'essences mythiques                               | 34            | 87                         |

Le plus petit qui passe est « un sur deux ». Aucun ne donne une étoile : il en faut 500, et aucun des 400 joueurs n'atteint 100. La dernière ligne sort des « 3 à 10 » essences choisies par le propriétaire.

**À surveiller.** Huit pouvoirs sur neuf évitent maintenant des pertes : c'est ce que le tournoi récompense, et cela les rend un peu moins différents. La défense du pilleur face au petit monte de 2,30 à 2,46.

## 2027-01-02 — Les étoiles changent plus le héros (ADR 0293, proposé)

**Intention :** le propriétaire, devant le tableau des neuf : « Le nombre d'étoiles change trop peu le héros. J'aimerais partir de plus bas mais augmenter plus avec les étoiles en plus ». Lu pour les pouvoirs
seulement (lecture de la session qui coordonne). Chaque pouvoir au moins doublé en cinq étoiles, sa valeur à 2 étoiles proche du réglage d'avant, les Légendaires devant Dunkleosteus dès 2 étoiles, chaque Mythique au-dessus de chaque
Légendaire à étoiles égales.

**Changement :** les neuf pouvoirs (tableau de l'ADR 0293). Jaekelopterus passe d'Esquive à « Pinces » : attaque et défense. Dans le schéma, un Mythique pèse plus lourd qu'un Légendaire à zéro et à cinq étoiles, un point de
pertes comptant pour trois ; un effet double au moins ; deux effets au plus ; la limite de 25 % ne porte plus sur l'attaque et la défense, déjà tenues par le plafond de l'armée.

**Mesure, chaque héros, niveau 8** (valeur au tournoi, en pour cent d'armée en plus ; 16 armées ; le pas est de 0,2 environ) :

| Héros, réglage d'avant → nouveau | 0 étoile   | 1          | 2           | 3           | 5           |
| -------------------------------- | ---------- | ---------- | ----------- | ----------- | ----------- |
| Dunkleosteus, Épique, non touché | 6,6        | 6,6        | 6,7         | 6,8         | 7,1         |
| Liopleurodon                     | 6,9 → 6,0  | 7,4 → 6,8  | 7,5 → 7,6   | 8,3 → 8,1   | 9,1 → 9,4   |
| Mosasaure                        | 7,9 → 6,1  | 8,3 → 6,7  | 8,6 → 7,5   | 9,2 → 8,2   | 9,9 → 9,2   |
| Xiphactinus                      | 6,8 → 6,1  | 7,3 → 6,7  | 7,5 → 7,2   | 8,2 → 7,7   | 9,0 → 9,2   |
| Sarcosuchus                      | 6,7 → 5,7  | 7,3 → 6,5  | 7,5 → 7,5   | 8,3 → 8,3   | 9,0 → 9,6   |
| Jaekelopterus                    | 6,9 → 5,8  | 7,4 → 6,4  | 7,6 → 7,3   | 8,1 → 8,3   | 8,9 → 9,6   |
| Mégalodon                        | 10,2 → 7,7 | 11,0 → 9,0 | 11,4 → 10,0 | 12,0 → 10,8 | 13,1 → 13,1 |
| Livyatan                         | 9,7 → 7,4  | 10,0 → 8,3 | 10,7 → 9,1  | 11,2 → 10,2 | 12,2 → 11,4 |
| Spinosaure                       | 7,4 → 6,9  | 7,8 → 7,8  | 8,3 → 8,8   | 8,8 → 9,0   | 8,9 → 9,7   |
| Leedsichthys                     | 8,9 → 6,7  | 9,5 → 7,5  | 10,0 → 8,7  | 10,5 → 9,3  | 11,6 → 11,2 |

Au niveau 1, même héros, 0, 1, 2, 3 et 5 étoiles : Dunkleosteus 6,3 6,3 6,5 6,6 6,6 ; le plus faible des Légendaires 5,4 5,8 6,5 6,8 8,0. Sans étoile, un Légendaire vaut donc 0,5 à 0,9 de moins que l'Épique ; à deux
étoiles il est au moins à égalité au niveau 1, et devant de 0,4 à 0,9 au niveau 8. Au niveau 15, à partir de 3 étoiles, Spinosaure passe sous certains Légendaires : sa force bute sur le plafond de 25 %.

**Mesure, les saisons** (8 mondes, médianes au jour 27, 10 parties par jour pour le joueur présent ; 24 mondes là où c'est écrit) :

|                                                                                | Avant les pouvoirs | Réglage d'avant | Nouveau     |
| ------------------------------------------------------------------------------ | ------------------ | --------------- | ----------- |
| Attaque du pilleur face au petit                                               | × 2,87             | × 2,78          | × 2,83      |
| Défense du pilleur face au petit                                               | × 2,16             | × 2,46          | × 2,25      |
| Cellules perdues en sortie, pilleur                                            | 20 923             | 15 931          | 16 970      |
| Part des héros dans la force du pilleur                                        | 18,5 %             | 20,4 %          | 21,4 %      |
| Jour où le joueur présent a tout au rang 20, moyenne de 24 mondes              | 23,71              | 23,71           | 23,79       |
| Jours en tête du joueur présent, 8 premiers mondes, médiane basse (limite 9)   | 8                  | 9               | 9           |
| Jours en tête du joueur présent, 8 premiers mondes, moyenne                    | 8,9                | 9,1             | 8,6         |
| Jours en tête du joueur présent, 24 mondes, médiane et moyenne                 | 7,5 et 7,71        | 9 et 7,96       | 8 et 7,67   |
| Tournoi, duels gagnés par le pilleur, le même contre les quatre autres profils | 256 sur 256        | 256 sur 256     | 256 sur 256 |
| `test:mondes`                                                                  | 38 sur 38          | 38 sur 38       | 38 sur 38   |

**Le classement n'a pas de vraie marge sur les huit mondes de l'essai.** Quinze réglages essayés donnent 9 ou 9,5 ; aucun ne descend à 8. Sur 24 mondes, le joueur présent mène aussi longtemps qu'avant les pouvoirs. La limite
n'a pas été touchée.

**Cas extrême** (armées du jour 27, héros au niveau 8 contre niveau 2) :

| Le pilleur face au petit                                                        | Attaque | Défense | Pertes | Tournoi |
| ------------------------------------------------------------------------------- | ------- | ------- | ------ | ------- |
| Sans héros                                                                      | × 3,03  | × 2,00  | × 1,00 | 8 sur 8 |
| Mêmes géants, 0 étoile des deux côtés                                           | × 2,97  | × 1,99  | × 1,00 | 8 sur 8 |
| Mégalodon 5 étoiles contre Liopleurodon 0 étoile                                | × 3,44  | × 2,01  | × 0,78 | 8 sur 8 |
| Mégalodon et Leedsichthys 5 étoiles contre Liopleurodon et Sarcosuchus 0 étoile | × 3,44  | × 2,43  | × 0,85 | 8 sur 8 |

Avec le réglage d'avant, la dernière ligne donnait × 3,36 et × 2,25. L'armée fait l'écart, les héros y ajoutent un huitième.

**Les étoiles atteintes** sur le meilleur géant, à la fin de la saison. Modèle : 1 500 saisons de coffres par profil, un joueur qui mise tout sur son meilleur choix. C'est un plafond : les robots, qui dispersent leurs
essences, font moins (petit 6, 3, 0, 0, 0 mondes sur 8 pour 1, 2, 3, 4, 5 étoiles ; moyen 7, 4, 3, 0, 0 ; pilleur 8, 5, 3, 1, 0).

| Au moins     | 1 étoile | 2    | 3    | 4   | 5   |
| ------------ | -------- | ---- | ---- | --- | --- |
| Petit joueur | 93 %     | 31 % | 4 %  | 0 % | 0 % |
| Joueur moyen | 99 %     | 55 % | 13 % | 2 % | 0 % |
| Gros joueur  | 100 %    | 95 % | 42 % | 8 % | 0 % |

Un Mythique atteint 1 étoile chez 18 à 23 % des joueurs, 2 étoiles chez 2 à 3 %. La 5e étoile est hors de portée : elle demande 1 500 d'ambre en tout, une saison en donne 1 208 à 1 498.

**Proposé, non appliqué : l'étoile légendaire à 70 essences au lieu de 100**, former un héros restant à 100.

| Au moins 2, 3, 4 étoiles | 100 (aujourd'hui) | 80           | 70           |
| ------------------------ | ----------------- | ------------ | ------------ |
| Petit joueur             | 31, 4, 0 %        | 40, 24, 4 %  | 82, 29, 4 %  |
| Joueur moyen             | 55, 13, 2 %       | 95, 42, 8 %  | 95, 44, 37 % |
| Gros joueur              | 95, 42, 8 %       | 95, 63, 40 % | 99, 94, 42 % |

À 80, la montée se voit chez le joueur moyen ; à 70, chez le petit aussi. Coût mesuré à 70 sur 8 mondes : écart d'attaque entre pilleur et petit × 2,88 au lieu de × 2,83, part des héros du pilleur 22,4 % au lieu de 21,4 %. Dans cette mesure le
double d'un héros rend aussi 70 au lieu de 100, et les robots petits n'y gagnent rien. Il faut un champ à part dans les données, donc une petite règle du moteur : `cells` sert aujourd'hui aux deux. Le classement à 70 n'a pas été mesuré.

**Ce que j'ai essayé de casser :**

- Mythique contre Légendaire : au niveau 15, dès 3 étoiles, Spinosaure passe sous Sarcosuchus et les autres (jusqu'à 1,0). Aucun robot n'y arrive. Au niveau 8, à 5 étoiles, l'avance n'est que de 0,1, dans le bruit.
- Niveau 1, 2 étoiles : Jaekelopterus est à égalité avec Dunkleosteus (6,5), pas devant.
- Mosasaure, déjà en ligne avec −15 % de pertes, tomberait à −7 % sans étoile. Une mise en ligne en pleine saison retirerait un acquis.
- L'essai « les essences seules ne forment presque jamais un Légendaire » reste rouge (27 contre 30 attendu) depuis l'ajout des six géants. Seuil non touché.

**À surveiller :** les jours en tête après la mise en ligne, et la part des joueurs à 2 étoiles et plus au jour 14.
