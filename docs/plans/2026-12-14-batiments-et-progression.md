# Plan — quatorze organites, une progression qui se tient, l'APEX et son tournoi

Date : 2026-12-14 · Décision : ADR 0104

Le propriétaire veut que chaque organite ait un rôle clair et abrite sa part du jeu. Il veut aussi
que les niveaux se tiennent : le Noyau monte par rotation, les rangs de troupes s'ouvrent par
combinaison de la base et de l'armée. L'APEX demande tout au rang 20 puis la sortie des eaux, et
un tournoi des APEX aux jours 26 et 27 fait gagner le serveur à une alliance (ADR 0104).

Chaque lot est une branche courte depuis `main`. Chaque lot est mesuré par les robots avant et
après (C-17, B-24), ses chiffres sont notés au journal d'équilibrage, et ce qui se voit est
montré au propriétaire, téléphone et ordinateur, avant la mise en ligne.

### BP-01 — Mesurer l'APEX sans la barrière des jours

- **Fait :** le 14/12/2026 (branche `mesures-apex`) : `docs/audits/2026-12-14-apex-sans-barriere.md`.

### BP-02 — Quatorze organites

- **Quoi :** décisions 3A, 4A et 5A. Le Plasmide, le Réticulum, le Symbiosome et les Jonctions
  rejoignent la cellule. Chaque mécanique demande son organite au niveau 1. Le refus nomme ce qui
  manque et y mène. La fiche d'un organite dit ce qu'on y trouve. Sauvegarde version 24 (la 23
  est l'attaque annoncée, ADR 0105).
- **Branche :** `batiments-quatorze`.

### BP-03 — Le Noyau par rotation, les rangs de troupes par combinaison

- **Quoi :** décisions 1A et 6B, et les mots du propriétaire cités dans l'ADR 0104.
  - Pour monter le Noyau d'un rang : environ six organites (cinq à sept) au bon niveau. Ce ne
    sont pas les mêmes d'un rang à l'autre.
  - Rangs de troupes 2, 3, 4 et 5 aux niveaux 4, 8, 12 et 16. Chaque seuil demande l'armée
    (Centrosome, Réticulum) et des organites de la base. Ensuite, la recherche du rang au
    Réticulum : c'est la seule recherche qui reste.
  - Plus de dates pour les troupes de rang 3 à 5. Les organismes simulés sont renforcés en
    conséquence.
  - Les rangs 13 à 20 sont réglés pour que les meilleurs aient tout au rang 20 vers le jour 22
    à 24.
  - Le refus dit le chemin : « Il vous manque : Paroi 8, Estomac 7 ».
- **Mesure préparée :** hors dépôt, `research_notes/apex-sans-barriere/equilibrage/lot3.md`.
- **Question au propriétaire avant de coder :** les joueurs qui viennent deux fois par jour, ou
  qui arrivent tard, n'auraient pas l'APEX cette saison. La sortie des eaux dure-t-elle 24 h ou
  12 h ?

### BP-04 — Le nouvel APEX

- **Quoi :** décision 2A et cahier du 14/12. L'APEX demande tous les organites au rang 20, puis
  la sortie des eaux, sans date. Les récompenses des premiers arrivés restent. Chaque APEX est
  inscrit à la Gazette. Depuis l'ADR 0115 (15/12/2026), l'arrivée ne donne plus de coffre ; ce
  que gagne un APEX est le lot `apex-recompenses`.
- **Branche :** `apex-tout-au-rang-20`. Mesuré (journal d'équilibrage, 15/12/2026, deux
  entrées) : la nouvelle règle seule faisait manquer d'un jour la cible de l'ADR 0108 (12A) ;
  trois chiffres la tiennent (durées des rangs 13 à 20 +22 % par rang, sortie des eaux à
  200 000 de sucre, organismes simulés sortis à partir du jour 25, 12 par jour) : le grand
  pilleur prend pied au jour 25, vers la 5ᵉ place ; le présent au jour 27, vers la 32ᵉ.

### BP-04b — La place de l'APEX comptée aussi entre humains

- **Quoi :** deux humains d'un même monde arrivés le même matin ont aujourd'hui la même place,
  car elle ne compte que les organismes simulés. La place comptera aussi les humains arrivés
  avant soi, gardés par le serveur avec la partie (« Et les récompenses des premiers
  arrivés à l'avoir », cahier du 14/12).
- **Branche :** `apex-place-humains` (préparée, refusée par le gardien le 15/12 avec le lot
  BP-04, puis sortie de ce lot pour être relue à part). À corriger avant sa relecture : le test
  SQL (délimiteurs `$$` de ses blocs), prouvé sur une vraie base ; l'écran n'annonce plus une
  place que le serveur n'a pas confirmée ; le compte des « déjà sortis des eaux » ne compte pas
  deux fois une place tenue par un humain.

### BP-04c — Ce que gagne un APEX

- **Quoi :** ADR 0115. Plus de coffre à l'arrivée ; sur la terre ferme, les événements
  rapportent deux fois plus et portent un nom de terre ; tout APEX gagne un contour et l'icône
  de son APEX pour la saison suivante ; le bouton « Ma partie » devient l'icône de profil ; les
  10 premiers sortis des eaux de chaque serveur ont leur coin au Hall of Fame, avec un
  classement mondial.
- **Branche :** `apex-recompenses`. Fait : le coffre retiré, les événements doublés et leurs
  noms de terre partout où un APEX les voit (décisions 1 et 5) ; sur la terre ferme, le rang 21
  de chaque organite, où la réserve double (décision 6), dans le moteur, le serveur et les
  robots, et à l'écran : le rang 21 proposé à un APEX, le refus « sortir des eaux » sous la mer
  avec la course à l'APEX en lien, la réserve doublée dite avant l'achat. Reste à faire, après le
  tournoi des APEX (BP-05) dont il reprend le Hall of Fame : le contour, l'icône de profil et le coin
  des 10 premiers (décisions 2 à 4).

### BP-05 — Le tournoi des APEX, jour 27

- **Quoi :** ADR 0111. Tous contre tous, le jour 27 seulement : chaque APEX affronte chaque
  autre APEX avec lui-même comme unité, ses troupes et son héros, son armée figée à l'entrée, en
  combats automatiques sans hasard (ADR 0018). Le score d'une alliance est la somme des points de
  tous ses APEX ; la plus forte gagne le serveur. Un APEX
  sans alliance joue pour lui seul : il peut entrer au Hall of Fame, sans faire gagner
  d'alliance. Le Hall of Fame est inscrit au journal du serveur et du serveur suivant.
- **Mesure à reprendre :** le temps mort après que tout est au rang 20. La cible des robots
  « sans rien à bâtir » ne le compte plus (ADR 0109) : ce lot le mesure à son tour, profil par
  profil, et dit ce qui occupe ces connexions.
- **Branche :** `tournoi-des-apex`. L'APEX en unité est sa gravure réduite (choix du
  propriétaire, ADR 0116, `ApexUnitIcon`) ; ses cellules filles sont deux fois plus petites à côté
  de lui (`TroopIcon`, `small`). La page du tournoi le montre ainsi dans le classement, les
  rencontres et le Hall of Fame, en vignette de 64 px ; cerné d'os sur la planche noire ; sa
  planche en grand (`ApexEngraving`) reste pour les grandes vues. Le bloc « Ce qui est entré au
  tournoi » dessine l'armée figée du joueur : l'APEX en unité, son compagnon et sa forme, ses
  cellules filles réduites avec leur nombre.
- **Reste à faire :** la une du journal la semaine de la fermeture et, avant le palier 9, le Hall
  of Fame à côté du podium de la saison passée (spécification du tournoi, partie 11).

### BP-06 — L'interface par les organites

- **Quoi :** la cellule devient l'entrée par les organites ; les onglets restent (ADR 0062). La
  charte stricte s'applique (ADR 0100).

### BP-07 — Le héros grandit par les combats

Abandonné sous cette forme : les héros viennent des coffres (ADR 0135) et le compagnon n’existe plus
(ADR 0170, 23/12/2026).

- **Quoi :** décision 3 de l'ADR 0108, qui reprend la décision 8 de l'ADR 0073. Le compagnon
  devient le héros : il gagne de l'expérience à chaque combat et renforce les troupes qu'il
  mène. Le joueur qui ne fait que récolter ne rattrape jamais celui qui combat. Son classement
  vient avec lui (ADR 0080, décision 6). Maquettes montrées au propriétaire avant de coder.
- **Remplacé (19/12/2026, ADR 0135) :** le héros ne vient plus du compagnon mais de coffres
  gagnés (dix à l'arrivée, un par tâche du jour). Il grandissait par l'ambre, gagnée au combat :
  le joueur qui combattait le montait plus vite. Le compagnon reste cette saison ; son apprivoisement
  partira avec l'arrivée de l'écran des héros.
- **Remplacé à nouveau (23/12/2026, ADR 0173) :** il monte par l'expérience des combats ; l'ambre, venue
  des coffres et un peu des unités tuées, paie ses étoiles.

### BP-08 — La carte agrandie de 30 %

- **Quoi :** décision 4 de l'ADR 0108. Les trajets, leurs coûts et le rythme des pillages
  s'allongent. Mesuré par les robots sur l'équilibrage du lot 3 ; les parties en cours gardent
  leur place sur la carte.
