# La lutte contre la triche — conception (proposition)

Date : 2026-12-03 · État : **proposition ; le propriétaire a répondu le 03/12/2026 aux
questions qu'elle posait (ADR 0054, ADR 0055, ADR 0057 et ADR 0058), puis le 04/12/2026 à la
dernière (ADR 0061). Ces ADR l'emportent sur ce
document pour ce qu'ils décident. Construit : R-142a, aucun échange entre joueurs, R-142b, la
marque de l'IP, et R-142c, les signalements, avec leur onglet (R-142c2, partie 13) ; contrôle
de l'en-tête fabriqué réussi en ligne le 04/12/2026 (partie 13).** Tâche R-142
du plan `docs/plans/2026-11-29-mise-aux-regles.md`.

Mise à jour du 25/12/2026 : entre amis (signalement `amis_pillages`), l'ami pillé est puni aussi, mais pas comme la
« nourrissière » de ce document : il reçoit un avertissement à lui. Le 26/12/2026, le propriétaire a répondu « Avertissement » pour la
première fois ; rien de plus ensuite est un choix de Claude, à confirmer. R-142e et R-142f le laissent de côté (ADR 0211). Le signal des
amis (R-142g) est écrit, écrans compris, par la branche `amis-triche`.

Ce qui est entre guillemets et attribué au propriétaire est copié de l'ADR cité. Tout le reste
est marqué : un **fait** se vérifie dans le dépôt ; une **lecture** est notre façon de
comprendre ses mots, à lui faire confirmer ; une **proposition** est de nous, pas de lui, et
attend son choix. Les points qui restent à lui faire préciser sont en partie 11. Un texte
d'écran entre guillemets sans clé est un texte nouveau proposé, à écrire dans `data` en
français et en anglais.

## 1. Ce que le propriétaire a décidé

- **Détecter, signaler, bannir** (ADR 0035, section 6) : « AUcun échange avec les joueurs. » /
  « Ni dons. » / « D'ailleurs il faut détecter le multi comptes et signaler puis bannir. »
- **Les dons à l'alliance restent** (ADR 0036, section 6) : « Ni dons » vise les dons entre
  joueurs ; les dons à l'alliance se font dans un espace dédié de ses menus.
- **Un bannissement automatique, qu'il peut annuler** (ADR 0036, section 5) :
  « Bannissement automatique puis l'annulation de la décision sera faite par moi le cas
  échéant. »
- **Ce que perd un compte banni** (ADR 0036, section 5) : « Il se retrouve téléporté à la
  première zone et des monstre leviathans de la dernière zone l'attaque en boucle jusqu'à ce
  qu'il n'ai plus une troupe. »
- **Un avertissement d'abord** (ADR 0037, section 3) : « Un premier avertissement avant ».
- **Les comptes du tricheur** (ADR 0037, section 8) : « tous les comptes » sont ceux de la
  personne qui triche ; « sans delai il est possible de supprimer les comptes qui sont là pour
  nourrir les autres. »
- **La récidive** (ADR 0037, section 8) : « c'est ré ittérer une tricherie du même genre ».
- **On efface la cellule, pas le compte** (ADR 0037, section 9) : « Pas le compte, la cellule du
  server ».
- **Les léviathans tout de suite** (ADR 0042, section 4) : à « les léviathans attaquent-ils tout
  de suite, avant que vous puissiez annuler ? », il répond « Oui ».
- **Rendre ou non les troupes** (ADR 0042, section 4) : « On peut avoir le choix de le faire
  oui ».
- **L'ordre des sanctions** (ADR 0042, section 7) : « Avertissement, puis rétrogradation de zone
  avec attaques de léviathans surpuissants avec une fenetre de pop up qui apparait à sa
  connection pour lui expliquer ce qui s'est passé et pourquoi et la qui explique la prochaine
  récidive : Suppression cellule pure et simple. »
- **Les comptes « nourrissière »** (ADR 0042, section 8) : sans avertissement et sans
  léviathans (« oui ») ; « oui cellules. Si récidive, compte pour les "nourrissière" ».
- **Son accord écrit pour effacer** : la cellule d'un tricheur qui récidive (ADR 0042,
  section 9 : « oui. ») ; la cellule des comptes « nourrissière » et, s'ils récidivent, ces
  comptes eux-mêmes (ADR 0044, section 3 : « Oui » et « Oui »).
- **Jusqu'à la première zone** (ADR 0043, section 4) : « descend toutes les zones à la
  premiere ».
- **La deuxième sanction est le bannissement** (ADR 0045, section 2) : « oui » ; il peut
  l'annuler, en rendant ou non les troupes.
- **Ce qui fait un tricheur** (ADR 0054, section 1) : « Il faut check si c'est la même IP qui a
  deux villages. Les liens amis aussi, s'ils sont à sens unique c'est de la triche. » Il a
  choisi : la même IP avec des pillages, c'est de la triche et la sanction part toute seule ;
  la même IP seule ne fait qu'un signalement, qu'il regarde. « à sens unique », c'est « Un seul
  profite ».
- **Les effacements partent tout seuls** (ADR 0054, section 2) : « Non, tout seul ».
- **Les léviathans partent avec la dernière troupe** (ADR 0054, section 3) : « Partent
  aussitôt ». Mais pas avant d'avoir repris le préjudice (ADR 0058, sections 2 et 3).
- **Une cellule neuve** (ADR 0054, section 4) : après l'effacement, il repart de zéro dans la
  même saison.
- **Une marque brouillée de l'IP** (ADR 0054, section 5) : gardée 30 jours, dite dans la page de
  confidentialité.
- **Une saison, des sanctions neuves** (ADR 0054, section 6) : « Non, repart à zéro ».
- **Deux amis, et un seul profite** (ADR 0055, section 1) : la sanction part toute seule
  (« Oui, toute seule (Recommandé) »).
- **Des pillages seuls, sans même IP ni lien d'amis** (ADR 0055, section 2) : « Aucun
  signalement. C'est le jeu. ni sanction ».
- **La « nourrissière » à la saison suivante** (ADR 0055, section 3) : « Effacer la cellule
  (Recommandé) » : sa cellule est effacée, son compte gardé ; il n'est supprimé que si elle
  récidive dans la même saison.
- **La partie de test, gardien le temps de vérifier** (ADR 0055, section 4) : « Oui, le temps
  de vérifier ».
- **La récidive** (ADR 0057, section 1) : « Oui (Recommandé) » : une nouvelle triche du même
  genre, vue après la sanction précédente ; les pillages déjà punis ne comptent pas deux fois.
- **L'annulation remet la zone** (ADR 0057, section 2) : « Oui, elle remonte (Recommandé) ».
- **Les léviathans prennent aussi les réserves** (ADR 0057, section 3) : « Aussi les
  réserves ».
- **Les réserves à l'annulation** (ADR 0058, section 1) : « Même choix (Recommandé) » : ce que
  les léviathans ont pris suit le choix fait pour les troupes.
- **Le banni sans troupes** (ADR 0058, section 2) : « attaques en boucle jusqu'a ce qu'il soit
  attaqué même s'il se déplace. C'est cheaté il doit perdre ».
- **Le préjudice repris** (ADR 0058, section 3) : « il vole autant de rss que le préjudice cause
  pour ré équilibrer la balance de la triche. Donc meme ce qui est protégé ça le vole. Et s'il
  faut ré attaquer plus tard il ré apparait là ou il est et le ré attaque. » Le préjudice :
  « Butin arrangé (Recommandé) », le butin des pillages arrangés qui ont fait le signalement.
  En plus : « Préjudice + une part », une part des réserves à chaque frappe, comme une amende.
  Rien de ce qui protège d'un pillage ne les retient, et ils partent quand la dernière troupe
  est détruite et tout le préjudice repris : « Oui (Recommandé) », deux fois (ADR 0058,
  section 4).
- **Rien à rendre** (ADR 0058, section 5) : « S'il ne doit rien, c'est qu'il n'a pas
  triché. »
- **Rendre à un joueur gracié** (ADR 0058, section 4) : « Oui, tout (Recommandé) » : en entier,
  même au-delà de la capacité de sa réserve.
- **Pas de hasard** (ADR 0018, règle `B-25`) : les attaques des léviathans se décident par la
  puissance, comme tout combat.

Ce qu'il n'a **pas** accordé : supprimer le compte principal d'un tricheur. Ce document ne le
prévoit nulle part. Tout autre effacement demandera un autre accord.

## 2. Ce qui existe aujourd'hui

Faits, au 03/12/2026 sur `main` :

- **Le seul passage de ressources d'un joueur à un autre est le pillage** (ordres `sendRaid`
  et `strikeRaid` contre un humain, `packages/core/src/versus.ts`). Aucun ordre ne donne, ne
  prête ni n'échange quoi que ce soit entre joueurs (`ORDER_TYPES`, `packages/data/src/ids.ts`).
  Les renforts (`reinforceAlly`) prêtent des troupes pour une défense, sans ressources ; aider
  ses alliés (`helpAllies`) rapporte des crédits et des points d'alliance à celui qui aide ;
  demander de l'aide (`askHelp`) raccourcit son propre chantier ; le don (`donate`) va à
  l'alliance, pas à un joueur.
- **Les garde-fous du pillage entre humains** (`BALANCE.rivals.versus`) : pas avant le
  palier 6 ; pas de cible deux fois plus faible (`minPowerPercent` : 50) ; trois attaques par
  jour au plus contre la même cible (`perTargetPerDay` : 3) ; un humain ne perd pas plus de
  70 % de sa réserve de chaque ressource par semaine de saison au profit d'autres humains
  (`weeklyLootPercent` : 70, la moitié avant l'ADR 0073).
- **Chaque attaque entre humains est gardée** dans la table `attaques` : attaquant,
  défenseur, état, et le résultat (`resultat.loot`, le butin ; forces et pertes).
- **Les signalements existants** ne visent que les messages de la discussion d'alliance
  (`signalements_messages`) : un message signalé par plusieurs membres est masqué.
- **Un gardien** est un compte inscrit dans la table `gardiens` ; seul un gardien reçoit les
  statistiques (`POST …/stats`, `packages/server/src/stats.ts`), qu'il lit dans la fiche du
  compte (`AccountSheet`, `StatsPanel`).
- **Les présences** (`presences`) gardent, par joueur et par jour, le nombre de visites, la
  première et la dernière heure, le palier, la puissance et la sorte d'appareil.
- **Aucune adresse IP n'est lue ni gardée.** La fonction du serveur ne passe au jeu que la
  méthode, le chemin, l'en-tête `Authorization` et le corps (`GameRequest`,
  `packages/server/src/http.ts`).
- **La page « Règles et confidentialité »** (`menu.legal`) dit déjà « Un seul compte par
  personne. » et « Un compte qui triche peut être fermé. » (`legal.fair.text`) ; elle liste ce
  que le jeu garde (`legal.data.text`), sans adresse IP.
- **Rien ne détecte ni ne sanctionne** les comptes multiples.
- **Supprimer un compte** existe pour le joueur lui-même (`POST …/supprimer`) : tout ce qui
  est à lui part avec (`on delete cascade`).
- **Le Léviathan** existe : un événement de zone qui frappe à heure fixe les cellules à sa
  portée, sans hasard (`packages/core/src/leviathan.ts`). Un bouclier, le mode absent ou la nuit
  le tiennent à l'écart.
- **Le lien d'amis** n'existe pas encore (ADR 0037, section 7).

## 3. L'idée, en une phrase

**Quand les faits sont réunis — la même IP et des pillages où un seul profite — les sanctions
partent toutes seules, dans l'ordre fixé par le propriétaire ; deux amis où un seul profite
aussi. La même IP seule ne fait qu'un signalement, qu'il regarde ; des pillages seuls ne font
rien : c'est le jeu.** (ADR 0054, section 1 ; ADR 0055, sections 1 et 2.) La même IP ne
compte qu'une fois prouvé que le client ne peut pas la fabriquer (partie 5.1).

## 4. Qui décide

| Ce que le jeu voit                                           | Qui décide          | Ce qui se passe                                                                                   |
| ------------------------------------------------------------ | ------------------- | ------------------------------------------------------------------------------------------------- |
| La même IP et des pillages où un seul profite                | le jeu, tout seul   | **Triche** : la sanction suivante de chaque compte part (voir plus bas).                          |
| Deux amis liés, et un seul profite                           | le jeu, tout seul   | **Triche**, comme ci-dessus. L'ami pillé, s'il était prévenu : un avertissement à lui (ADR 0211). |
| La même IP seule                                             | **le propriétaire** | Un **signalement**. Personne n'est puni ; le joueur ne voit rien.                                 |
| Des pillages où un seul profite, sans même IP ni lien d'amis | personne            | **Rien** : c'est le jeu. Ni signalement ni sanction.                                              |

- Décision : la même IP avec des pillages, c'est de la triche ; la même IP seule, un
  signalement (ADR 0054, section 1).
- Proposition : tant que la source de l'adresse n'est pas prouvée sûre (partie 5.1), la même
  IP avec des pillages ne fait qu'un signalement. C'est une précaution, pas un changement de
  sa décision : elle s'applique dès que le contrôle existe.
- Décision (ADR 0055, sections 1 et 2) : deux amis où un seul profite valent la même IP avec
  des pillages, et la sanction part toute seule ; des pillages seuls, sans même IP ni lien
  d'amis, ne font ni signalement ni sanction : « C'est le jeu. »
- Proposition : sur un signalement, le propriétaire choisit « Triche » ou « Pas de triche ».
  « Triche » fait partir les mêmes sanctions qu'une triche vue par le jeu.

**Qui est qui.** Proposition : dans une triche, le compte qui profite des pillages est le
**tricheur** ; le compte pillé est la **« nourrissière »**. Un même tricheur peut avoir
plusieurs « nourrissière ».

**Les sanctions, dans l'ordre**, comptées dans la saison (ADR 0054, section 6) :

| Compte       | 1re triche                                                     | 2e triche (récidive)                                                                        | 3e triche                                      |
| ------------ | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| tricheur     | **avertissement**, avec sa fenêtre                             | **bannissement** : première zone, léviathans tout de suite ; le propriétaire peut l'annuler | **effacement de sa cellule** ; le compte reste |
| nourrissière | **effacement de sa cellule**, sans avertissement ni léviathans | **suppression du compte**                                                                   | —                                              |

- Décision : tout part tout seul, effacements compris (ADR 0036, section 5 ; ADR 0054,
  section 2). Le propriétaire garde l'annulation d'un bannissement.
- Décision (ADR 0037, section 8 ; ADR 0057, section 1) : une « récidive », c'est une nouvelle
  triche **du même genre**, vue après la sanction précédente ; les mêmes pillages ne comptent
  pas deux fois.
- Proposition : un effacement ou une suppression ne part jamais sur un simple signalement :
  seulement sur une triche vue par le jeu, ou jugée par le propriétaire.
- Décision (ADR 0055, section 3) : les sanctions se comptent dans la saison ; à la saison
  suivante, une « nourrissière » qui triche de nouveau perd sa cellule et garde son compte.
- Rien ne supprime le compte d'un tricheur. Après l'effacement de sa cellule, il repart de
  zéro (ADR 0054, section 4) ; s'il triche encore, il reçoit de nouveau l'effacement de sa
  cellule (proposition).

## 5. La détection

### 5.1 La marque de l'IP

Proposition, dans le cadre décidé (ADR 0054, section 5) :

- **Une adresse que le client ne peut pas écrire.** Le premier élément de l'en-tête
  `x-forwarded-for` peut être écrit par le client lui-même : en général, les relais ajoutent
  leur adresse à la fin, ils n'effacent pas ce qu'il y a mis. Le jeu ne le lit donc jamais (règles `B-01`,
  `B-02`). Il lit l'adresse posée par le relais de la plateforme, qui remplace ce que le client
  aurait envoyé. Le candidat est `cf-connecting-ip`, si Cloudflare est bien devant Supabase et
  le pose lui-même.
  La documentation de Supabase ne dit pas quel en-tête ses relais réécrivent. Fait, vérifié
  en ligne le 04/12/2026 par le contrôle de l'en-tête fabriqué (partie 13) : la plateforme
  refuse une visite qui porte un `cf-connecting-ip` écrit par le client, avant qu'elle
  n'arrive à la fonction.
- La fonction du serveur passe au jeu cet en-tête, tel quel, comme elle passe déjà l'en-tête
  `Authorization` : rien de plus (règle `B-04`).
- `packages/server` en fait une **marque** : une empreinte HMAC-SHA-256, faite avec une clé
  secrète à part (`IP_MARK_KEY`), lue dans l'environnement par la fonction et réservée à cet
  usage (règles `C-08`, `B-17`). Changer la clé de service, après une fuite par exemple, ne
  change donc pas les marques. Sans la clé, on ne peut pas retrouver l'adresse en essayant
  toutes les adresses. Sans clé posée, aucune marque n'est faite. L'adresse elle-même n'est
  jamais gardée.
- La base garde une ligne par joueur, par jour et par marque (`marques_adresse`), écrite à
  chaque visite (`POST …/etat`) si elle n'existe pas encore : une adresse qui change dans la
  journée est vue aussi. Elle est **effacée au bout de 30 jours** (règle `B-13`).
- La marque n'apparaît jamais dans un journal, une statistique, une réponse au client, ni dans
  l'écran du propriétaire : il voit seulement « même IP : oui » (règles `C-09`, `B-16`,
  `B-18`).
- **Tant que la source n'est pas prouvée sûre**, par le contrôle de la partie 13 (R-142b, réussi
  le 04/12/2026), la même IP ne fait partir **aucune** sanction automatique : seulement un signalement, que le
  propriétaire regarde. Sinon, quelqu'un qui connaît l'IP d'un joueur pourrait la recopier
  dans l'en-tête, le piller, et faire effacer sa cellule.

### 5.2 « Un seul profite »

Proposition. Pour une paire « A pille B », sur une fenêtre glissante de `windowDays` jours :

- A a réussi au moins `minRaids` pillages contre B, chacun gagné **et** qui a rapporté
  quelque chose : un pillage gagné mais vide ne compte pas. Lecture, pas de lui, de « S'il ne
  doit rien, c'est qu'il n'a pas triché. » (ADR 0058, section 5) ;
- B n'a jamais pillé A sur la fenêtre.

Décision du 04/12/2026 (ADR 0061, « Oui (Recommandé) ») : le jeu ne juge tout seul que si B
n'a rien pris à A de toute la saison. Sinon, ce sont peut-être des amis qui jouent ensemble : le
signalement reste à regarder, et le propriétaire juge, avec les 20 % d'écart.

Lecture, pas de lui, quand un signalement réunit plus de deux comptes (une autre détection peut
y ajouter un compte, et changer le rôle d'un compte déjà là) : le jeu ne juge tout seul que si,
sur toute la saison et entre tous les comptes du signalement, le butin va dans un seul sens :
personne n'a rien pris à un compte qui profite, et un compte pillé n'a rien pris à personne.
Sinon, le signalement reste à regarder. Avec deux comptes, c'est la décision ci-dessus.

Avec la même IP (une marque commune aux deux comptes dans les `markDays` jours, 30, avant le
combat), c'est une **triche**. Sans la même IP ni lien d'amis, le jeu ne fait rien : ni
signalement ni sanction (ADR 0055, section 2).

Proposition de départ, à régler par `equilibrage` : `windowDays` 7 ; `minRaids` 3. Ces
chiffres sont des données (`CHEAT`, dans `packages/data/src/cheat.ts`, règle `B-03`), passées
à la base en paramètres, jamais écrits en SQL. Un même tricheur et ses « nourrissière »
forment **un seul signalement**.

### 5.3 La même IP seule

Proposition : les joueurs du même monde, cette saison, qui ont une marque commune dans les
`markDays` derniers jours (30) forment **un signalement**, qui les montre tous. Un monde ne
regarde jamais un autre monde (règle `B-14`) : deux joueurs de mondes différents venus de la
même adresse ne font rien. Le signalement ne garde pas la marque : il réunit des comptes. Un
compte qui arrive par la même adresse rejoint le signalement ouvert qui tient déjà l'un des
autres. Une IP partagée par beaucoup de monde (un réseau mobile, un lycée) ne remplit donc pas
l'écran du propriétaire d'une ligne par paire. Un signalement tient **21 comptes au plus**
(`CHEAT_REPORT_ACCOUNTS`, règle `B-12`) : au-delà, un autre s'ouvre, et un même compte peut
alors être dans les deux. Des pillages entre eux font en plus le signalement de la partie 5.2,
d'une autre sorte.

### 5.4 Quand le jeu regarde

Proposition : au moment où une attaque entre humains est réglée, dans la même écriture que le
combat (règle `B-06`), la base regarde la paire et écrit le signalement ou la triche. La même
IP seule est regardée quand une marque nouvelle est écrite pour le joueur. Le coût est fixe :
une paire, ou une marque, des index (règle `B-12`). Rien ne tourne en tâche de fond.

### 5.5 Le lien d'amis, et ce que le jeu ne cherche pas encore

- **Le lien d'amis** : cherché depuis l'ADR 0211 (signalement `amis_pillages`). Décision
  (ADR 0055, section 1) : deux amis liés où un seul profite, c'est de la triche, et la sanction
  part toute seule. « Un seul profite » se lit comme en 5.2, sur deux amis liés, cette saison.
- Proposition : un compte de plus peut aussi servir à voter pour un chef, ou à donner à
  l'alliance de son compte principal. Ces signaux viendront après, s'ils se voient dans les
  mesures (partie 12).

## 6. Ce que voit et fait le propriétaire

Proposition. Un onglet **« Triche »** dans la fiche du compte, à côté des statistiques, pour un
gardien seulement (un nouveau chemin `POST …/triche`, avec sa limite de débit, règle `B-08`).
Un compte qui n'est pas gardien reçoit `403`, comme pour les statistiques.

### 6.1 Ce qu'il voit

- **Les signalements à regarder** (un point rouge sur l'onglet tant qu'il en reste) : les
  comptes, et pour chacun son nom, sa place et sa zone, son palier, sa puissance, l'âge du
  compte, s'il est relié à un e-mail ou de visiteur (oui ou non, jamais l'e-mail), ses jours
  de visite. Les faits : « même IP : oui » ou non ; pour chaque paire, le nombre de pillages, le
  butin, la part de ce que B a perdu qui est allée à A, les dates.
- **Les sanctions de la saison** : qui, quoi, quand, pourquoi (triche vue par le jeu, ou jugée
  par lui), et l'état (en cours, annulée).

Construit par R-142c (la base et le serveur) : pour chaque compte, son nom, sa place, sa zone,
son monde, son palier, s'il est de visiteur ou relié à un e-mail (oui ou non), son rôle (« profite »
ou « pille ») et le nombre de pillages ; la date du signalement ; et le nombre de marques du
compte du gardien pour le jour (contrôle de l'en-tête fabriqué, partie 13). Construit par
R-142d1 (la base et le serveur) : pour chaque compte, son numéro dans le signalement, le butin
qu'il a pris aux autres comptes du signalement et celui qu'ils lui ont pris, cette saison, et si
« Tricheur » lui est possible ; les sanctions de la saison et leurs mesures. Montré par l'écran
(R-142d2) : tout cela, le butin sur la ligne de chaque compte, les sanctions et les mesures sous
les signalements. Viendront avec R-142d3 : la puissance, l'âge du compte, les jours de visite,
la part et les dates de chaque pillage ; les sanctions du bannissement, avec R-142e.

### 6.2 Ce qu'il fait

- Sur un signalement : **« Pas de triche »** (écarte ; les mêmes faits ne reviennent pas) ou
  **« Triche »**, qui ouvre un choix par compte : « Tricheur », « Nourrissière » ou « Pas
  concerné ». Lecture, pas de lui : « Tricheur » n'est proposé que pour un compte qui a un
  préjudice, puisque « S'il ne doit rien, c'est qu'il n'a pas triché. » (ADR 0058, section 5).
  Une confirmation résume ce qui va arriver à chacun (règle `F-13`).
- Sur un bannissement : **« Annuler le bannissement »**, avec deux choix : « Rendre ses
  troupes » ou « Ne pas les rendre » (ADR 0042, section 4). Le même choix rend aussi les réserves
  prises par les léviathans, ou ne les rend pas (ADR 0058, section 1).

Chaque bouton est un ordre du gardien, vérifié par un schéma strict (règle `B-02`), qui écrit
d'un seul coup (règle `B-06`). « Pas de triche » et « Triche » n'ont pas d'identifiant d'ordre :
la base vérifie, sous verrou, que le signalement est encore à regarder, et c'est ce qui les
rend sans effet s'ils sont rejoués (règle `B-05`). Écarter ou juger un signalement déjà décidé
ne change rien, et la réponse est la même liste (R-142c, R-142d1). « Triche » désigne chaque
compte par son numéro dans le signalement, jamais par son identifiant de compte (règle
`B-18`) ; un choix qui ne va pas reçoit `400 { status: "invalid" }` (règle `B-15`). Le
bouton « Annuler le bannissement » (R-142e) suivra la même règle. Il n'y a pas de bouton pour
effacer : les effacements partent tout seuls (ADR 0054, section 2).

## 7. Ce que voit le joueur sanctionné

Proposition. Chaque sanction ouvre **une fenêtre à sa connexion** (ADR 0042, section 7), qui
reste tant qu'il n'a pas touché « J'ai compris », puis se range dans son journal. Aucune
fenêtre ne nomme un autre joueur.

- **Avertissement** : « Votre cellule a reçu des ressources d'un autre compte par des pillages
  arrangés. C'est interdit. Si cela recommence, votre cellule redescendra à la première zone,
  et des léviathans détruiront vos troupes et reprendront tout ce que ces pillages vous ont
  rapporté, plus une part de vos réserves à chaque frappe. »
- **Bannissement** : ce qui s'est passé et pourquoi ; que sa cellule est redescendue à la
  première zone ; que des léviathans détruisent ses troupes jusqu'à la dernière, reprennent
  tout le butin des pillages arrangés (combien, et combien il en reste), même ce qu'un pillage
  ne peut pas prendre, et prennent à chaque frappe une part de ses réserves ; qu'ils reviennent là
  où est sa cellule tant que ce butin n'est pas repris, même s'il n'a plus de troupes (ADR
  0057, section 3 ; ADR 0058, sections 2 et 3) ; et la prochaine sanction, dans les mots du
  propriétaire : « Suppression cellule pure et simple ». Sur la
  carte, les léviathans sont à côté de sa cellule ; chaque frappe a son rapport.
- **Annulation** : « Votre bannissement est annulé. » et, selon le choix du propriétaire,
  « Vos troupes et ce que les léviathans vous ont pris vous sont rendus. » (ce qu'ils ont pris
  suit le même choix que les troupes, ADR 0058, section 1). Sa cellule retourne dans sa zone
  (ADR 0057, section 2 : annuler défait aussi la descente).
- **Cellule effacée** (tricheur ou « nourrissière ») : à sa connexion suivante, « Votre cellule
  a été effacée pour triche. Vous repartez de zéro. » puis il recommence une cellule neuve
  (ADR 0054, section 4).
- **Compte supprimé** (« nourrissière » qui récidive) : il ne voit plus rien ; il revient comme
  un nouveau visiteur.
- Proposition : un joueur qui conteste le dit par « Donner mon avis » (`menu.feedback`), qui
  existe déjà.

**La page « Règles et confidentialité ».** Proposition : `legal.data.text` ajoute « Une marque
brouillée de votre adresse IP, effacée au bout de 30 jours, pour repérer les comptes
multiples. » ; `legal.fair.text` remplace « Un compte qui triche peut être fermé. » par ce qui
arrive vraiment : un avertissement, puis le retour à la première zone, puis l'effacement de la
cellule.

## 8. Le bannissement, dans le moteur

Proposition, dans `core`, sans hasard (règle `B-25`) :

- **La descente** : la cellule passe en zone 0, à la case que sa place donne dans cette zone
  (`cellIn`), comme une montée à l'envers. Les groupes partis (expéditions, attaques, renforts)
  rentrent aussitôt, sans rien rapporter.
- **Les léviathans** arrivent à l'heure du bannissement. Ils frappent toutes les
  `strikeMinutes` minutes (proposition : 10). À chaque frappe, ils détruisent `lossPercent` % des
  troupes du joueur (proposition : 50, au moins une), reprennent le **préjudice** et prennent en
  plus `reservePercent` % de ses
  réserves, comme une amende (ADR 0057, section 3 ; ADR 0058, section 3 ; proposition à régler
  par `equilibrage`). Ils sont « surpuissants » par construction : leur frappe ne se compare à
  aucune défense ; ni bouclier, ni mode absent, ni nuit ne les écartent.
- **Le préjudice** (ADR 0058, section 3) : le butin des pillages arrangés qui ont fait le
  signalement, ressource par ressource, écrit dans la sanction au bannissement. Chaque frappe en
  reprend tout ce qu'elle trouve, jusqu'à ce qu'il soit repris en entier : « meme ce qui est
  protégé » : le plafond de pillage de la semaine (`weeklyLootPercent`) et la part des
  protéines qu'un pillage laisse (`lootable`) ne comptent pas (ADR 0058, section 4). Un banni a
  toujours un préjudice : « S'il ne doit rien, c'est qu'il n'a pas triché. » (ADR
  0058, section 5), et ne compte qu'un pillage qui a rapporté quelque chose (partie 5.2).
- **Quand ils partent** : avec la dernière troupe (ADR 0054, section 3), mais pas avant que le
  préjudice soit repris en entier (ADR 0058, sections 3 et 4) : ils partent pour de bon quand
  les deux sont faits. Un banni sans troupes ne les fait donc pas partir (ADR
  0058, section 2) : s'il manque du préjudice, ils reviennent « là ou il est », toutes les
  `strikeMinutes` minutes, même s'il s'est déplacé, et reprennent ce que sa cellule a produit
  entre-temps. Se vider de ses troupes après l'avertissement ne protège donc rien.
- **Un coût borné** (règle `B-22`). Proposition : avec la moitié des troupes à chaque frappe,
  il faut au plus une vingtaine de frappes pour la dernière troupe, même pour une très grande
  armée. Ensuite, le rattrapage d'une longue absence ne parcourt pas chaque frappe : il se
  calcule par bonds, d'un instant où la cellule a de quoi rendre au suivant, avec un nombre de
  pas borné quelle que soit la durée de l'absence. L'amende de chaque frappe se compte d'un
  coup sur le bond. Un test du moteur le prouve dans le budget d'`advance` (`budget.test.ts`),
  pour une absence de toute la saison.
- **Ce qu'on garde pour une annulation**, dans la sanction : la zone et les troupes d'avant le
  bannissement, et le **cumul de ce que les léviathans ont pris** (préjudice et amende),
  ressource par ressource ; jamais une image des réserves d'avant, qui effacerait ce que le
  joueur a produit ou dépensé depuis. Annuler remet la zone (ADR 0057, section 2). Les troupes
  sont rendues ou non, selon le choix du propriétaire (ADR 0042, section 4), et le cumul suit
  le même choix (ADR 0058, section 1). Rendu, il l'est en entier, même au-delà de la capacité de la
  réserve (ADR 0058, section 4).
  Le moteur garde aujourd'hui des réserves au plus à leur capacité, et une propriété le vérifie
  (`engine.test.ts`) : R-142e y écrit l'exception du joueur gracié, en citant l'ADR 0058.
- **Tout de suite** : le moteur rattrape le temps d'un bond. Si le joueur est absent, les
  frappes passées sont comptées à sa visite suivante, comme si elles avaient eu lieu.

L'état du joueur gagne un champ `sanction` : son numéro de version monte, et l'ancien état se
relit (règle `B-20`).

## 9. Aucun échange ni don entre joueurs

Fait : rien ne le permet aujourd'hui (partie 2). Pour que cela dure, la tâche R-142a ajoute des
tests du moteur, qui gardent le chemin du combat et du pillage : ce que perd un défenseur pillé
est exactement ce que porte l'attaquant, une attaque repoussée ne fait rien passer, un allié
venu en renfort ne donne ni ne reçoit rien, et aucune troupe ne change de camp, ni pendant le
combat ni au retour. Au retour, l'attaquant ne garde que ce qui tient dans sa réserve : le reste
est perdu, jamais donné. Ces tests ne gardent pas les autres ordres : un nouvel ordre qui ferait
passer quelque chose d'un joueur à un autre demanderait une décision du propriétaire, un ADR et
ses propres tests.

## 10. La base

Proposition (migrations nouvelles, à leur date ; règles `B-09` à `B-13`). Chaque table a sa
RLS, aucun droit pour les joueurs, et part avec le compte s'il est supprimé (`on delete
cascade`, règle `C-09`).

- `marques_adresse` : le joueur, le jour, la marque. Purge : 30 jours, au plus 100 lignes à
  chaque visite, les plus vieilles d'abord, pour un coût fixe (règles `B-12`, `B-14`).
- `signalements_triche` : la saison, les comptes, les faits, l'état (à regarder, écarté,
  jugé), les dates. Purge : `reportDays` jours (30) après la fin de sa saison, quel que soit son
  état, par lots bornés, avec l'effacement des saisons finies que lancent les visites (au plus
  une fois par heure ; `purger_signalements`), et non quand le gardien ouvre l'onglet.
- `sanctions` : la saison, le compte, la sorte (avertissement, bannissement, effacement,
  suppression), le rôle (tricheur, nourrissière), l'état (en cours, annulée), le signalement
  d'origine, les dates, et qui l'a fait partir (le jeu ou le gardien). Les sanctions repartent
  à zéro à chaque saison (ADR 0054, section 6) ; une ligne est purgée 30 jours après la fin de
  sa saison. Une ligne de suppression de compte ne garde aucun identifiant du compte supprimé :
  seulement la saison, la sorte et la date, pour la mesure.
- Le serveur lit les sanctions en attente d'un joueur à chaque visite et les fait appliquer
  par le moteur, dans l'écriture protégée de son état (règle `B-06`).
- L'effacement d'une cellule passe par une seule fonction de la base, qui retire d'un coup la
  partie de la saison, sa place et sa vitrine, et garde la ligne de sanction. La suppression
  d'un compte passe par celle qui existe (`deleteUser`).
- Aucun effacement n'est essayé sur un vrai joueur : les tests tournent sur une base vide, et
  la vérification en ligne sur la partie de test autorisée.

## 11. Ce qui reste à préciser avec le propriétaire

Les trois lectures qui restaient (la récidive, l'annulation qui remet la zone, les léviathans et
les réserves) ont leur réponse le 03/12/2026 (ADR 0057). La décision sur les
réserves en ouvrait de nouvelles, qui ont aussi leur réponse le 03/12/2026 (ADR 0058) :

- **Les réserves à l'annulation** : « Même choix (Recommandé) ». Elles suivent le choix fait
  pour les troupes.
- **Un joueur sans troupes au bannissement** : « attaques en boucle jusqu'a ce qu'il soit
  attaqué même s'il se déplace. C'est cheaté il doit perdre ». Il a ensuite
  précisé : « il vole autant de rss que le préjudice cause pour ré équilibrer la balance de la
  triche. Donc meme ce qui est protégé ça le vole. Et s'il faut ré attaquer plus tard il ré
  apparait là ou il est et le ré attaque. » ; le préjudice, « Butin arrangé (Recommandé) » ; en
  plus, « Préjudice + une part » (ADR 0058, sections 2 et 3).
- **Les lectures de ces mots, et la réserve pleine à l'annulation** : confirmées, « Oui
  (Recommandé) » et « Oui, tout (Recommandé) » (ADR 0058, section 4).

La question restée ouverte après l'ADR 0058 (section 5) a sa réponse le 04/12/2026.

- **Le préjudice d'une même IP seule, jugée « Tricheur ».** Question : « Triche : vous jugez
  « Tricheur » un compte signalé pour la même IP, sans pillage arrangé vu par le jeu. Quel est
  son préjudice, que les léviathans reprennent ? » Proposition, pas de lui : tout le butin pris
  entre les comptes du signalement, cette saison ; s'il est nul, le compte n'a pas triché
  (section 5 de l'ADR 0058). Tant que R-142d n'est pas construit, R-142c ne fait qu'écarter :
  aucun signalement ne peut être jugé « Triche ». Reposée le 04/12/2026, il a répondu « Butin
  entre eux (Recommandé) », puis il a écrit : « S'il ne se volent pas des ressources ou que
  c'est à l'équilibre de 20% d'écart ce n'est pas grave. ce ne sont pas des tricheurs ce sont
  juste des amis qui jouent ensemble » (ADR 0061). Notre lecture de ces 20 %, qu'il peut
  corriger, est dans l'ADR 0061 (section 2) : pour un compte, ce qu'il a pris aux autres comptes
  du signalement, cette saison, toutes ressources additionnées, comparé à ce qu'ils lui ont
  pris ; à 20 % d'écart ou moins, « Tricheur » ne lui est pas proposé.
- **Le jeu seul, sur la saison.** Question du 04/12/2026 : « Triche : le jeu avertit tout seul
  un compte de la même IP qui en pille un autre 3 fois en 7 jours sans être pillé en retour.
  Mais l'autre a pu le piller plus tôt dans la saison : ce seraient alors peut-être des amis
  (vos 20 %). Proposition, pas de vous : le jeu n'avertit tout seul que si l'autre ne lui a
  rien pris de toute la saison ; sinon, c'est vous qui jugez dans l'onglet Triche.
  D'accord ? » Réponse : « Oui (Recommandé) », le choix qui disait : « Pillage dans un seul
  sens toute la saison : avertissement tout seul. Pillages dans les deux sens : vous décidez,
  en voyant ce que chacun a pris. » (ADR 0061, note du 04/12/2026).

Les 3 points de l'ADR 0054 (« Ce qui reste à préciser pour R-142 ») ont leur réponse le
03/12/2026 (ADR 0055) :

1. Deux amis liés où un seul profite : la sanction part toute seule (« Oui, toute seule
   (Recommandé) »).
2. Des pillages en sens unique, sans même IP ni lien d'amis : ni signalement ni sanction
   (« Aucun signalement. C'est le jeu. ni sanction »).
3. Un compte « nourrissière » qui triche à la saison suivante : sa cellule est effacée de
   nouveau, et le compte est gardé (« Effacer la cellule (Recommandé) »).

## 12. Mesures

Proposition (règle `C-17`), sans donnée personnelle, dans les statistiques du gardien :
signalements ouverts, écartés et jugés ; triches vues par le jeu ; avertissements,
bannissements, annulations (avec ou sans troupes), cellules effacées, comptes supprimés ;
récidives ; délai entre un signalement et sa décision.

## 13. Ce qu'il faudra construire

Chaque tâche est une branche, avec son test d'abord, la relecture du gardien et une
vérification en ligne.

1. **R-142a — Aucun échange entre joueurs** : construite. Les tests de la partie 9 sont dans
   `packages/core/src/versus.test.ts`, `describe` « aucun échange entre joueurs : le pillage
   est le seul passage ».
2. **R-142b — La marque de l'IP** : construite. La fonction passe l'en-tête
   `cf-connecting-ip` (jamais `x-forwarded-for`) ; la clé `IP_MARK_KEY` est lue dans
   l'environnement, et sans elle aucune marque n'est faite ; la marque est dans
   `packages/server/src/mark.ts` (tests : `mark.test.ts`) ; `marques_adresse` et sa purge
   bornée (tests : `supabase/tests/acces.sql`, section 8 quater) ; le texte de la page de
   confidentialité (test : `packages/client/src/ui/LegalPanel.test.ts`).
   La clé `IP_MARK_KEY` est posée par le propriétaire, une fois, dans les réglages des
   fonctions de Supabase. Le **contrôle de l'en-tête fabriqué**, sa seule définition :
   sur la partie de test autorisée, le même jour, une visite `/etat` sans en-tête ajouté, deux
   visites portant chacune un `cf-connecting-ip` fabriqué différent, et une visite portant un
   `x-forwarded-for` fabriqué, doivent toutes donner la même marque : une seule ligne dans
   `marques_adresse` pour ce jour. Il se fait en ligne seulement, car aucun test local ne
   montre ce que fait le relais de la vraie plateforme ; ses résultats sont écrits ici. Avant
   lui, la même IP ne faisait qu'un signalement.
   **Fait le 04/12/2026, réussi**, sur la partie de test devenue gardien, la clé posée. Des
   visites `POST …/etat` du même jour, avec, lu après chacune dans l'onglet « Triche », le
   nombre de marques du jour (`marquesDuJour`) : avant, 1 (la visite du navigateur) ; sans
   en-tête ajouté, réponse 200, toujours 1 ; un `cf-connecting-ip` fabriqué (203.0.113.7),
   réponse 403, 1 ; un autre (198.51.100.9), réponse 403, 1 ; un `x-forwarded-for` fabriqué
   (192.0.2.44), réponse 200, 1. Une seule marque pour le jour. La plateforme (Cloudflare,
   « error code: 1000 ») refuse la visite qui porte un `cf-connecting-ip` venu du client,
   avant la fonction ; un `x-forwarded-for` fabriqué arrive, mais le jeu ne le lit pas. La
   condition de la partie 5.1 est donc remplie ; ce que la même IP pourra faire partir reste
   décidé par les parties 5 et 6 et par les ADR.
3. **R-142c — Les signalements** : la base et le serveur sont construits (`CHEAT.windowDays`,
   `CHEAT.minRaids`, `signalements_triche` et `signalements_comptes`, la détection dans
   `noter_marque` et `regler_attaque`, `POST …/triche` dans `packages/server/src/cheat.ts` ;
   la purge `purger_signalements` ; tests : `cheat.test.ts`, `router-closing.test.ts`,
   `supabase/tests/acces.sql` section 8 octies). L'écran, **R-142c2**, est construit :
   l'entrée « Triche » de « Ma partie », pour un gardien seulement, avec un point rouge qui
   compte les signalements à regarder, et l'onglet qui les montre compte par compte, avec son
   bouton « Pas de triche » (`packages/client/src/game/cheat.ts`,
   `packages/client/src/ui/CheatPanel.tsx`, `CountDot.tsx` ; tests :
   `packages/client/src/game/cheat.test.ts`, `community.test.ts`,
   `packages/client/src/ui/CheatPanel.test.ts`). Une panne garde la carte et le dit sur elle.
   En attendant R-142d, un signalement, même IP seule (partie 5.3) ou avec pillages, ne peut
   qu'être écarté. **Vérifié en ligne le 04/12/2026** avec la partie de test, qui a reçu le
   droit de gardien le temps de vérifier (ADR 0055, section 4) : ce droit s'inscrit dans la
   table `gardiens` de la base en ligne, que seul le propriétaire peut toucher. Reste à le
   lui retirer à la fin des vérifications de R-142. Les entrées « Statistiques » et « Triche » de « Ma partie » apparaissent ;
   l'onglet dit « Aucun signalement à regarder. » et « Vos visites marquées aujourd'hui : 1 ».
4. **R-142d — L'avertissement** : le bouton « Triche » et son choix par compte (« Tricheur »,
   « Nourrissière », « Pas concerné », partie 6.2), avec ce qu'il faut pour juger (partie 6.1) ;
   `sanctions`, le champ `sanction` de la réponse de `/etat`, l'avertissement qui part tout seul,
   sa fenêtre.
   Côté client, la vue se relit par un schéma qui écarte les champs inconnus au lieu de tout
   refuser (`CheatViewReadSchema`, `packages/data/src/cheat.ts`) : un champ nouveau ne doit pas
   cacher l'onglet à un gardien dont le site n'est pas encore à jour (le serveur garde son
   schéma strict, qui empêche un e-mail de sortir). **Fait et mis en ligne seul, avant tout
   changement du serveur de R-142d**, pour que le site déjà ouvert lise le serveur suivant.
   L'ADR 0061 inscrit la réponse du 04/12/2026 sur le préjudice d'une même IP seule jugée
   « Tricheur », et les 20 % d'écart des amis qui jouent ensemble (partie 11).
   **R-142d1, la base et le serveur, construits** (migration
   `20261204000001_sanctions_triche.sql`, `packages/server/src/cheat.ts` et `sanction.ts` ;
   tests : `supabase/tests/acces.sql` section 8 nonies, `cheat.test.ts`, `sanction.test.ts`,
   `router-closing.test.ts`, `packages/data/src/cheat.test.ts`) :
   - la table `sanctions` (à R-142d1, seul l'avertissement existait ; depuis l'ADR 0211, aussi
     `avertissement_pille`, pour l'ami pillé ; une de chaque sorte au plus par joueur et par saison) et sa
     purge bornée (`purger_sanctions`, lancée après celle des signalements) ;
   - le jugement compte par compte (`POST …/triche { juger }`, `juger_signalement`), chaque
     compte désigné par son numéro dans le signalement (règle `B-18`) : un verdict par compte, au moins un « Tricheur » ou « Nourrissière » ; « Tricheur » seulement
     pour un compte qui a un préjudice et dont l'écart, sur la saison, dépasse
     `CHEAT.friendsGapPercent` (20 %, ADR 0061), pour les deux sortes de signalement ;
     rejoué, il ne change rien ; un choix qui ne va pas reçoit `400 { status: "invalid" }` ;
   - la même IP avec des pillages où un seul profite est jugée par le jeu, tout de suite, si
     le butin de la saison va dans un seul sens entre tous les comptes du signalement : rien
     n'a été pris à un compte qui profite, et un compte pillé n'a rien pris à personne (ADR
     0061, section 2, et notre lecture pour plus de deux comptes, partie 5.2) :
     celui qui profite est « Tricheur » et averti, celui qui est pillé « Nourrissière » ; une
     paire déjà jugée ne rouvre pas de signalement. Sinon, le signalement reste à regarder ;
   - la sanction pas encore vue est jointe à la réponse de `/etat` (champ `sanction`) ; « J'ai
     compris » la range (`POST …/sanction`) ;
   - la vue nouvelle du gardien (`lire_triche_et_amis` ; `lire_triche_et_sanctions` ne reste que pour le serveur d'avant, ADR 0211) donne, pour chaque compte, son
     numéro dans le signalement (jamais son identifiant de compte), le butin pris aux autres comptes du
     signalement et celui qu'ils lui ont pris, et si « Tricheur » lui est possible ; puis les
     sanctions de la saison et ses mesures (règle `C-17`) : signalements écartés et jugés,
     avertissements, ceux que le jeu a fait partir, ceux qui ont été vus ;
   - l'ancienne lecture (`lire_triche`) reste telle quelle le temps d'une mise en ligne, pour
     le serveur d'avant (règle `C-16`) ; une migration suivante la retirera. Le site de
     R-142d1 ne lisait que les champs de R-142c et ignorait les nouveaux ; celui de R-142d2 les
     lit « s'ils sont là » (ci-dessous).
     Ne part pas encore : le bannissement d'un tricheur déjà averti (R-142e), l'effacement de la
     cellule d'une « nourrissière » (R-142f) ; leur verdict est gardé sur le compte du
     signalement, sans ligne de sanction.
   - **R-142d2, l'écran** : le bouton « Triche » à côté de « Pas de triche » ; un verdict par
     compte, « Pas concerné » au départ, « Tricheur » seulement là où le serveur le dit
     possible, au moins un tricheur ou une nourrissière (sinon, c'est « Pas de triche », et
     l'écran le dit) ; puis une confirmation qui dit ce qui va arriver à chacun et que ce choix
     ne se défait pas (règle `F-13`). Un choix que le serveur refuse (`400`) se dit sur la
     carte (règle `F-05`). Le butin de la saison est sur la ligne de chaque compte ; les
     sanctions de la saison et ses mesures sont sous les signalements. Le site lit ces champs
     « s'ils sont là » (`CheatViewReadSchema`) : la réponse d'un serveur d'avant se lit encore,
     sans « Triche », sans butin ni sanctions ; une sorte de sanction que le site ne connaît pas
     encore (le bannissement) se montre sous le nom « sanction ». La fenêtre de l'avertissement
     s'ouvre à la connexion, ne se ferme que par « J'ai compris », et revient à la visite
     suivante si le serveur ne l'a pas entendu ; une sorte que le site ne connaît pas encore n'a
     pas de fenêtre (elle s'ouvrira avec le site qui la connaît). La page « Règles et
     confidentialité » dit l'avertissement, la première zone puis l'effacement, la « nourrissière »
     et l'interdiction des dons et des échanges.
   - **Reste R-142d3** : les faits qui manquent encore pour juger (partie 6.1 : puissance, âge du
     compte, jours de visite, part et dates des pillages), avec la base et le serveur.
5. **R-142e — Le bannissement** : la descente, les léviathans, la fenêtre, l'annulation avec
   ou sans troupes.
6. **R-142f — Les effacements** : la cellule du tricheur qui récidive, la cellule de la
   « nourrissière », puis la suppression de la « nourrissière » qui récidive ; la fenêtre de la
   cellule neuve. Les verdicts venus d'`amis_pillages` en sont exclus pour l'ami pillé (ADR 0211).
7. **R-142g — Le signal des amis** : écrit, écrans compris (ADR 0211, branche `amis-triche`).

## 14. Risques

- **Une IP partagée** (une famille, un lycée, un réseau mobile). Le propriétaire l'a vu
  (ADR 0054, section 1) : la même IP seule ne punit pas ; il faut aussi des pillages où un seul
  profite.
- **Un effacement à tort ne se défait pas.** Les effacements partent tout seuls (ADR 0054,
  section 2). D'où des faits réunis exigés, et un avertissement d'abord pour le tricheur. Une
  « nourrissière », elle, perd sa cellule dès la première triche (ADR 0042, section 8).
- **Une adresse fabriquée.** Si le jeu lisait un en-tête que le client peut écrire, un
  tricheur échapperait à la détection, et pourrait faire effacer la cellule d'un innocent en
  recopiant son IP. D'où le contrôle de l'en-tête fabriqué, en ligne (partie 13, réussi le
  04/12/2026), et aucune sanction automatique sur la même IP avant ce contrôle (partie 5.1).
- **Un pillé de la même box.** Même avec une IP lue de façon sûre, un joueur pillé 3 fois par
  quelqu'un de la même box ou du même réseau perd sa cellule sans avertissement : c'est la
  règle des « nourrissière » (ADR 0042, section 8 ; ADR 0054, section 1).
- **Un tricheur qui change d'IP** (un réseau privé, un réseau mobile) n'est pas vu, sauf par
  le lien d'amis quand il existera : des pillages seuls ne font rien, c'est le choix du
  propriétaire (« C'est le jeu. », ADR 0055, section 2).
- **Un tricheur qui ne se laisse pas piller** (il passe par l'alliance, les votes) n'est pas
  vu par la première version (partie 5.5).
- **Le monde voit le banni en retard.** Sa vitrine change à sa visite suivante ; d'ici là,
  les autres le voient encore dans son ancienne zone.
- **L'état du joueur change de version** en même temps que d'autres chantiers : le numéro est
  pris au moment de construire, sur `main` à jour.
- **Une donnée personnelle nouvelle.** La marque de l'IP ne sert qu'à la détection, est effacée
  au bout de 30 jours, et la page de confidentialité le dit avant qu'elle soit gardée.
