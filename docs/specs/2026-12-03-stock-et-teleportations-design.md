# Le stock, les téléportations, les déplacements et les amis — conception (proposition)

Date : 2026-12-03 · État : **proposition**, à faire accepter par le propriétaire · Tâche R-141

Mise à jour du 24/12/2026 : la partie 10 (l'ami) est reprise et changée par
`2026-12-24-amis-et-photo-de-profil-design.md` et l'ADR 0186 : 30 amis au lieu de 4. Les places
501 à 510 (partie 13, question 2) y sont confirmées par le propriétaire et conçues. Depuis le 25/12/2026,
deux joueurs du même océan peuvent aussi devenir amis en cours de saison (10.3 le laissait ouvert).
Le 25/12/2026 aussi, « 21 oui ils restent amis » : les liens ne s'effacent plus avec la saison (parties 11 et 15, tâche 6).

Cette spécification réunit ce que le propriétaire a décidé, du 01 au 03/12/2026, sur huit
sujets : le « stock » à ouvrir ; son point rouge et l'effet de l'objet qui part vers lui ; les
rappels ; la téléportation près du chef ; la téléportation offerte en montant d'étage ; les
coordonnées sur la carte ; les petits déplacements ; l'arrivée avec un ami et le coin « amis ».

Comment la lire :

- Ce qui est **entre guillemets et suivi du numéro d'un ADR** est du propriétaire, mot pour
  mot, fautes comprises. Entre guillemets sans numéro d'ADR : le nom d'un bouton ou d'un écran
  qui existe déjà dans le jeu, une expression reprise d'une phrase déjà citée, ou une phrase
  d'un autre document, qui est alors nommé.
- Ce qui est **en italique** est un texte d'écran que nous proposons : il n'est pas de lui.
- **Décision** : ce que ses mots décident, tel que l'ADR l'a noté.
- **Lecture, à confirmer** : une façon de comprendre ses mots, qu'il n'a pas encore confirmée.
- **Proposition, pas de lui** : une idée des agents. Elle attend son accord (partie 13).
- **Fait** : ce que dit le code d'aujourd'hui, avec le fichier.

Cette spécification ne change aucune règle d'alliance. R-140
(`2026-12-01-arbre-d-alliance-design.md`) conçoit l'arbre, le placement d'office dans la
première alliance, la candidature et l'alliance créée par un joueur. Quitter une alliance, les
24 h sans alliance, les rangs, le chef inactif et le vote sont décidés (ADR 0032, 0036, 0043,
0051, 0052) mais n'ont pas encore de tâche dans le plan. Cette spécification s'y branche
(partie 12).

## 1. Ce que le propriétaire a décidé

### 1.1 Le stock

- « rappels par messages, il faut un espace genre "stock" à ouvrir » (ADR 0034).
- Ce qu'il garde : « Oui et tous objets qui viendront compléter cela par la suite ça pourrait
  se mettre là. Les coffres non ouvert par exemple » (ADR 0035) ; puis, pour les
  accélérateurs et le lien des rappels, « oui et oui » (ADR 0036, section 8).
- Décision : le stock garde les téléportations, les accélérateurs et les coffres pas encore
  ouverts. Les objets qui viendront plus tard pourront s'y mettre. Le lien des rappels mène au
  stock.

### 1.2 Le point rouge et l'effet

- « Il est possible d'ajouter un effet qui montre où vont les objets avec l'apparition d'un
  petit point sur le stock (type notif point rouge) et qui montre aussi avec un point rouge
  dans le stock ce qui est nouveau. Il faut le voir pour que le point rouge disparaisse »
  (ADR 0042, section 10), puis « Oui oui et oui » (ADR 0045, section 3).
- Décision : un point sur le stock quand un objet y arrive ; un point sur chaque objet nouveau
  dans le stock, qui disparaît quand le joueur l'a vu ; l'effet est l'objet qu'on voit partir
  vers le stock ; les objets autres que les téléportations n'ont que le point rouge, sans
  rappel.

### 1.3 Les rappels

- « Avec rappels d'utilisation et ou le trouver avec un lien direct » (ADR 0032) ; « ils
  pointent oui et peuvent même rediriger » ; « message du jeu » (ADR 0035).
- « Quand on obtient la chose et quand on se reconnecte le lendemain et le surlendemain »
  (ADR 0037, section 5) ; « Plus particulièrement les téléportations » (ADR 0042, section 10).
- Décision : les rappels ne visent que les téléportations. Ils arrivent par un message du jeu,
  qui montre où trouver la téléportation et y mène directement. Un rappel arrive quand on
  l'obtient, puis à la reconnexion du lendemain et à celle du surlendemain.

### 1.4 La téléportation près du chef

- « c'est une fois qu'on rejoint une alliance que l'on peut se téléporter près du chef »
  (ADR 0030) ; « Dans l'idée une fois quand on rejoint l'alliance » ; « Aucun, offert. » ;
  « Oui c'est immédiat » ; impossible si on est attaqué, « Oui » (ADR 0031).
- « Le tp d'alliance valide 3 j aussi » (ADR 0032) ; changer d'alliance en donne une
  nouvelle, « Oui mais 24h de sans alliance obligatoire. » (ADR 0032).
- Chef dans une autre zone : « Non il faut un message l'expliquant et dès qu'il est remonté
  dans la zone il peut » (ADR 0032) ; « Ils ne commencent que lorsqu'il peut officiellement se
  déplacer, avant le tp n'est pas valide. Pareil quand un chef d'alliance change de zone, ou
  qu'un membre d'une alliance change de zone, tous les autres devront être liés à la même
  zone » (ADR 0035) ; chef plus profond : « Il faudra que le chef remonte. » (ADR 0035).
- Décision : on la reçoit en entrant dans une alliance. Elle est gratuite, immédiate,
  impossible si on est attaqué, et ne fait pas changer de zone. Elle reste valable 3 jours, qui
  ne commencent que lorsque le joueur peut vraiment s'en servir, c'est-à-dire quand il est dans
  la zone du chef. Un message explique pourquoi elle attend.

### 1.5 La téléportation offerte en montant d'étage

- « pourquoi pas quand on monte d'étage on pourrait en fournir un. Attention qu'une fois par
  étage, redescendre et remonter ne ferait rien de plus » (ADR 0031) ; « Valide 3j » ; un étage
  est une zone et monter d'étage, c'est « Remonter » : « Oui » ; « Aucune liaison de ce tp à
  l'alliance, ce sont deux différents. » (ADR 0032).
- Où elle mène : « Aléatoirement si pas de lien avec un allié ou un chef » (ADR 0034) ; dans
  la zone où l'on vient de monter, « oui » ; un lien, c'est « Ami venu avec nous ou lien avec
  le chef de son alliance. Poser la question si cela arrive et laisser le choix au joueur. » ;
  l'endroit : « Un endroit déterminé par le jeu qui est adequat avec la place suffisante »
  (ADR 0035).
- « Oui, et prévenu biensur. Et que les deux soient dans la meme zone. Une fois liés, ils
  monteront de zone ensemble. » (ADR 0036) ; qui est prévenu : « la personne choisie »
  (ADR 0042, section 6).
- « Alors ce lien c'est juste pour se rejoindre dans une meme zone quand l'autre décide de
  monter aussi il payera aussi et sera localisé à ses côtés, c'est tout. » (ADR 0037,
  section 7).
- Décision : une seule par étage, valable 3 jours. Sans lien dans la zone, elle mène à un
  endroit pris au hasard dans la zone où l'on vient de monter. Avec un lien (l'ami venu avec
  nous, ou le chef de son alliance) dans la même zone, elle mène à un endroit adéquat près de
  lui, choisi par le jeu ; avec les deux, le joueur choisit. La personne choisie est prévenue.
  Personne ne monte à la place de l'autre.

### 1.6 Les coordonnées

- « On pourrait rajouter un système de coordonnées pour se repérer dans la map. » (ADR 0031) ;
  « Dès le jour ou elle ouvre il doit y avoir les coordonnées sur la carte » (ADR 0032), puis
  « oui » à « dès l'ouverture de la saison » (ADR 0034).
- Décision : les coordonnées sont sur la carte dès l'ouverture de la première vraie saison.
- Le 03/12/2026, à la question 5 (partie 13), il a choisi la réponse que nous lui proposions,
  « Océan seulement (Recommandé) ». Décision : les coordonnées sont sur la carte de l'océan,
  pas sur la goutte. Ce choix n'a pas encore d'ADR.

### 1.7 Les petits déplacements

- « J'aimerai la possibilité de léger déplacements, lents mais possibles et couteux. »
  (ADR 0029).
- Avant l'alliance : « oui mais c'est lent et ça permet d'accéder à des zones plus riches, ça
  coute des rss. » ; il choisit la lecture a, « oui » : on reste dans sa zone et on change de
  zone avec « Remonter » ; distance : « pas de limite si ce n'est la zone dans laquelle on se
  trouve » ; pendant une attaque : « Oui impossible si attaqué » (ADR 0030) ; nombre : « Bonne
  proposition » (sans limite de nombre, ADR 0031).
- Décision : un déplacement lent, payé en ressources, sans limite de distance ni de nombre,
  qui reste dans sa zone et mène vers des endroits plus riches de cette zone ; permis avant
  l'alliance ; impossible quand on est attaqué.

### 1.8 L'ami et le coin « amis »

- « Quand on s'inscrit on peut dire que l'on est ami du compte (donner ID) » (ADR 0027).
- « On est pas spécialement très proche, ça peut être trop fort, assez éloignés quand même
  mais une fois les alliances ouvrent, on peut rejoindre oui. » (ADR 0029) ; « Obligatoirement
  dans le même monde mais placés aléatoirement. » (ADR 0031) ; « Laissons les un peu
  éloignés » (ADR 0032).
- « on peut dire que nous ne sommes plus amis oui dans un coin "amis" » (ADR 0037, section 7).
- Décision : à l'inscription, on peut donner l'identifiant d'un ami. Les deux sont
  obligatoirement dans le même monde, placés au hasard mais un peu éloignés. Dans un coin
  « amis », on peut dire qu'on n'est plus amis.
- Le 03/12/2026, dans la session R-141 : « Il est aussi possible de défendre un allié de
  guilde comme un allié ami. l'allié ami ne peut être connu que par un haut niveau de
  renseignement (genre 3 ou 4 du bat d'espionnage) ». Ce n'est pas encore dans un ADR.
- **Décision** (réponses à la question 7, partie 13) : on peut envoyer des renforts à un ami comme à un membre de son
  alliance (les renforts existent déjà entre membres d'une alliance, `RULES.reinforcements`,
  `packages/core/src/alliance.ts`). Qu'un joueur a un ami, les autres ne le savent que par un
  espionnage fait avec les Récepteurs (l'organite qui loge les sondes, `balance.ts`) au
  niveau 3 ou plus (il a choisi le niveau 3).

## 2. Ce qui existe aujourd'hui (relu dans le code)

- **La place d'un joueur** n'est gardée nulle part : elle se calcule à partir de la graine du
  monde, du numéro de place et de la zone (`cellIn`, `playerCell` dans
  `packages/core/src/ocean.ts`). Les cases sont des entiers ; `0:0` est le centre du monde, la
  terre ferme. Le monde a un rayon de 140 cases, en quatre zones (`ocean.zones`, dans
  `packages/data/src/ocean.ts` depuis la tâche 3). Depuis la tâche 3 (03/12/2026), un joueur qui
  s'est déplacé garde sa case propre dans sa partie (`place`) ; sans elle, c'est toujours la case
  calculée.
- **La distance compte déjà** : la durée d'une récolte sur la carte dépend de la distance
  entre la cellule et le gisement (`gather.ts`, `expeditions.ts`). Se rapprocher d'un endroit
  riche fait donc gagner du temps.
- **Avant la tâche 3, aucun endroit d'une zone n'était plus riche qu'un autre** : la charge d'un
  gisement dépendait de son type et de sa zone (`depositLoad`, `ocean.ts`). Depuis, un gisement
  né dans des eaux riches a une charge plus grande (partie 9, `richWaters`).
- **« Remonter »** (`migrate`, dans `moves.ts` depuis la tâche 3) : payant (on peut redescendre depuis
  l'ADR 0243, `descent.ts`), refusé si
  des cellules sont dehors (`busy`) ou si la zone n'est pas ouverte. La cellule arrive à sa case
  habituelle de la nouvelle zone (`place` remis à `null`), ou, si elle est prise, à la case libre
  la plus proche, gardée dans `place` (ADR 0189).
- **Les coffres** attendent dans `state.chests`. Depuis la tâche 2 (03/12/2026), ils s'ouvrent
  depuis le stock (`ui/Stock.tsx`), qui a pris la place du bouton « Coffres à ouvrir » ; le coffre
  s'ouvre toujours avec `ChestOverlay.tsx` et `SporeChest.tsx`. **Les accélérateurs** sont un
  temps (`state.boostMs`, montré en heures arrondies depuis l'ADR 0219), montré sous un chantier, une évolution ou une recherche de cellules filles en cours (ADR 0255), et dans le
  stock.
- **L'effet de vol** existe pour les ressources : des grains partent de l'endroit touché et
  volent jusqu'au compteur (`GainFlights.tsx`, charte section 8).
- **Être attaqué** : l'attaque d'un rival simulé est annoncée quelques minutes avant
  (`attackWarning` dans `rivals.ts`). L'attaque d'un autre joueur attend son combat dans la
  file du serveur (`war.ts`, table des attaques) ; la partie du joueur visé ne la connaît pas.
- **Ce que les autres voient** d'un joueur passe par la vitrine (`HumanCard` dans
  `types/crowd.ts`, `vitrine.ts`) : sa place et sa zone ; depuis la tâche 3, aussi sa case propre
  (`x`, `y`) s'il en a une.
- **Le chef** de chaque bannière vient du serveur (`politics.leaders`, `types/crowd.ts`).
- **La goutte** (palier 3, `MapView.tsx`, `packages/core/src/world.ts`) est une autre carte :
  elle montre les lieux autour de la cellule, placés par rapport à elle, sur sa propre grille,
  qui n'est pas celle de l'océan. La carte de l'océan arrive au palier 6 (`worldMap`).
- **Il n'existait**, à l'écriture de cette spécification, ni messagerie du jeu, ni liste
  d'amis, ni identifiant d'ami, ni téléportation, ni coordonnées montrées au joueur. Les
  coordonnées sont arrivées avec la tâche 1 (partie 15) : `packages/client/src/game/coords.ts`,
  `WorldRuler.tsx`, `CoordsGo.tsx`.

## 3. Ce qui arrive, et à quel palier (règle n° 1)

Une seule table de déblocage pilote tout (`packages/data/src/unlocks.ts`). **Proposition, pas
de lui** : chaque morceau arrive avec ce qui lui donne un sens.

| Morceau                         | Palier                                                                                                                           | Pourquoi ce palier                                |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Le stock et son point rouge     | 4 (les coffres arrivent)                                                                                                         | le premier objet à garder est un coffre           |
| Les accélérateurs dans le stock | 7 (tous servent dès ce palier ; avant, seule l'heure offerte à la naissance sert, depuis la fiche du chantier, ADR 0236 et 0279) | ils n'y apparaissent qu'une fois utiles           |
| Les coordonnées                 | 6 (la carte de l'océan), choisi                                                                                                  | elles servent à se repérer dans l'océan           |
| Les petits déplacements         | 6 (avec « Remonter »)                                                                                                            | on se déplace dans sa zone dès qu'on voit l'océan |
| La téléportation de l'étage     | 6 (avec « Remonter »)                                                                                                            | elle naît d'une montée                            |
| La téléportation près du chef   | 9 (les alliances)                                                                                                                | elle naît de l'entrée dans une alliance           |
| Le coin « amis »                | 6, et seulement pour qui a un ami                                                                                                | l'ami se retrouve sur la carte de l'océan         |
| Les messages du jeu             | dès le premier message reçu                                                                                                      | un écran vide n'est jamais montré                 |

Avant son palier, un morceau n'existe pas à l'écran et ses ordres sont refusés, avec la même
table côté moteur, serveur et écran (`B-23`, `F-03`).

## 4. Le stock

> **Changé le 04/12/2026 (ADR 0062, le jeu par onglets).** Il n'y a plus de bouton _Stock_ sous
> la cellule : le stock est la rubrique _Stock_ de l'onglet _Quêtes_. Ce n'est plus une fiche qui
> s'ouvre mais la page de cette rubrique, avec les mêmes trois rangées, dans le même ordre.

**Proposition, pas de lui** :

- Un bouton _Stock_ prend la place du bouton « Coffres à ouvrir » d'aujourd'hui. Il ouvre une fiche
  (le composant de dialogue commun, `F-12`) en trois rangées, dans cet ordre : les
  téléportations, les coffres pas encore ouverts, les accélérateurs. Une rangée vide n'est pas
  montrée.
- **Une téléportation** montre son nom, ce qu'elle fait, son temps restant, et un bouton
  _Se téléporter_. Si elle attend (chef dans une autre zone), le bouton est éteint et dit
  pourquoi, à côté : _Votre chef vit dans la zone … Remontez jusqu'à elle : vos 3 jours
  commenceront alors._ (`F-03` : un bouton éteint dit ce qui manque et où le trouver.)
- **Un coffre** s'ouvre depuis le stock, comme aujourd'hui (le champignon, `SporeChest`).
- **Les accélérateurs** montrent leur nombre. Le bouton _S'en servir_ mène au chantier ou à
  l'évolution en cours ; sans rien en cours, il est éteint et dit _Lancez un chantier ou une
  évolution_.
  Construit le 03/12/2026 avec deux boutons au lieu d'un (**proposition, pas de lui**) :
  _Accélérer le chantier_ et _Accélérer l'évolution_ agissent tout de suite. Sans chantier ou
  sans évolution en cours, le bouton est éteint et dit à côté ce qui manque et où le trouver
  (_lancez-en un en touchant un organite de la cellule_, _lancez-en une dans Recherche_ ;
  règle F-03). Les boutons d'accélérateur du chantier et de l'évolution restent aussi où ils
  étaient. Depuis l'ADR 0219, un second bouton finit le travail ou, si la réserve est trop
  courte, la dépense toute ; quand un seul geste suffit, il n'y a qu'un bouton (tableau de l'ADR, point 9).
  Depuis l'ADR 0255, une troisième rangée, _Accélérer la recherche_, tant qu'il reste un niveau de cellules filles à acquérir.
- Les objets qui viendront plus tard prendront une rangée de plus, sans changer la fiche.

## 5. Le point rouge et l'effet

> **Changé le 04/12/2026 (ADR 0062).** Le point du bouton _Stock_ est remplacé par une pastille
> carrée de garance qui porte le nombre d'objets nouveaux, sur la rubrique _Stock_ et sur
> l'onglet _Quêtes_ ; un lecteur d'écran entend « Stock, 2 en attente » (les libellés propres au
> stock ont disparu). Le point sur chaque objet nouveau, dans la page, ne change pas. Les signes
> volent jusqu'à l'onglet _Quêtes_, qui sursaute une fois.

**Proposition, pas de lui** :

- **Le point** est un petit rond plein de garance cerné d'encre (`--madder`, la teinte
  « Alerter » de la charte). Il ne porte pas l'information seul : le bouton dit aussi, pour un
  lecteur d'écran, _Stock, 2 nouveaux objets_ (`F-11`).
- Il apparaît sur le bouton _Stock_ dès qu'un objet nouveau y est, et sur chaque objet
  nouveau dans la fiche. Il disparaît d'un objet quand le joueur a ouvert la fiche et que
  l'objet y a été affiché ; il disparaît du bouton quand plus aucun objet n'est nouveau.
- _Vu_ est gardé sur l'appareil (clé `o27.stockSeen.v1`, `F-19`) : l'identifiant de chaque
  objet vu, et le nombre d'accélérateurs vus. Sur un autre appareil, les points reviennent une
  fois ; c'est sans conséquence, et cela évite un ordre au serveur à chaque coup d'œil.
- **L'effet** : quand un objet arrive (un coffre gagné, une téléportation reçue, des
  accélérateurs), son signe part du milieu de l'écran, ou de l'endroit touché, et vole jusqu'au
  bouton _Stock_, qui sursaute une fois. Même façon que les grains de ressources
  (`GainFlights.tsx`, charte section 8), moins d'une seconde. Avec « Réduire les animations »,
  rien ne vole : le point apparaît, c'est tout.

## 6. Les deux téléportations

### 6.1 Ce qu'elles ont en commun

- Ce sont des objets du stock (ADR 0036, section 8). Une téléportation se sert d'un geste, _Se téléporter_ ; la
  cellule change de case aussitôt, sans trajet ni coût (ADR 0031).
- Elle ne fait jamais changer de zone (ADR 0032).
- **Valable 3 jours** à partir du moment où elle peut servir (ADR 0035). **Proposition, pas de
  lui** : passé ce délai, elle disparaît du stock.
- **Impossible si on est attaqué** (ADR 0031). **Proposition, pas de lui** : « attaqué » veut
  dire qu'une attaque vise le joueur et n'a pas encore eu son combat : l'attaque d'un rival
  simulé déjà annoncée (`attackWarning`), ou celle d'un autre joueur qui attend dans la file du
  serveur. Le serveur le dit au moteur pour chaque ordre de déplacement (`B-01`). Comme
  « Remonter », elle est aussi refusée tant que des cellules du joueur sont dehors.
- **Un endroit adéquat, où il y a assez de place** (ADR 0035). **Proposition, pas de lui** : le
  moteur cherche la case libre la plus proche de la personne visée, dans sa zone, en tournant
  autour d'elle anneau par anneau, toujours dans le même ordre (aucun tirage). Une case est
  libre si aucun organisme, humain ou simulé, n'est à moins de 2 cases (chiffre de `data`). Il
  ne s'approche pas à moins de 2 cases de la personne visée. Si rien n'est libre à 10 cases,
  la téléportation est refusée et reste au stock ; c'est rarissime, puisqu'une zone a des
  centaines de cases libres.
- **La personne près de qui on arrive est prévenue** (ADR 0042, section 6). **Proposition, pas
  de lui** : par un message du jeu, _… s'est installé près de vous._ **Lecture, à confirmer** : c'est vrai aussi pour le chef
  quand un membre utilise la téléportation d'alliance.

### 6.2 La téléportation près du chef

- **Reçue** en rejoignant une alliance (ADR 0031). **Lecture, à confirmer** : aussi quand le jeu
  place lui-même le joueur dans sa première alliance (R-140) ; il a dit « quand on rejoint
  l'alliance » (ADR 0031), sans parler du placement d'office. Une nouvelle alliance, après les 24 h sans alliance, en donne
  une nouvelle (ADR 0032).
- **Proposition, pas de lui** : un joueur n'en garde qu'une. Quitter son alliance retire celle
  qu'il n'a pas utilisée : elle menait près d'un chef qui n'est plus le sien.
- **Valable** quand le joueur et son chef sont dans la même zone (ADR 0035). Sinon, elle
  attend au stock, avec le message qui l'explique (ADR 0032).
- **Lecture, à confirmer** (question 1, partie 13) : une fois les 3 jours commencés, si le
  chef (ou le joueur) change de zone, le temps restant s'arrête et reprend quand ils sont de
  nouveau dans la même zone. C'est ce que nous comprenons de « Pareil quand un chef d'alliance
  change de zone ».
- **Proposition, pas de lui** : sans chef (aucun chef élu, ou chef retiré), elle attend de la
  même façon.
- Le chef plus profond : « Il faudra que le chef remonte. » (ADR 0035). Rien de plus à
  construire ici ; le chef inactif n'a pas encore de tâche (partie 12).

### 6.3 La téléportation de l'étage

- **Reçue** en remontant dans une zone pour la première fois. Le moteur garde la zone la plus
  haute déjà récompensée : redescendre puis remonter n'en donne pas
  d'autre (ADR 0031). La sanction qui fait redescendre est décidée (ADR 0042, section 7 ;
  ADR 0043, section 4).
- **Valable aussitôt**, 3 jours, dans la zone où l'on vient de monter.
- **Proposition, pas de lui** : remonter encore avant de s'en servir la remplace par celle de
  la nouvelle zone ; elle ne vaut que pour la zone où elle a été reçue.
- **Où elle mène** (ADR 0034 à 0037) :
  - sans lien dans la zone : un endroit libre pris au hasard dans la zone. Le hasard est semé,
    comme le placement des cellules (`createRng`, `B-19`) ; il ne touche à aucun combat
    (`B-25`) ;
  - avec un lien dans la même zone, l'ami venu avec nous ou le chef de son alliance : un
    endroit adéquat près de lui (6.1) ;
  - avec les deux dans la même zone : le jeu demande à qui aller (ADR 0035, 0036). **Proposition, pas de
    lui** : _Près de qui vous installer ?_, avec leurs deux noms.
- **Proposition, pas de lui** : juste après « Remonter », si un lien est déjà dans la nouvelle
  zone, la fiche de la montée propose tout de suite _S'installer près de …_. Le joueur peut
  aussi refuser : la téléportation reste au stock. C'est ainsi que « il payera aussi et sera
  localisé à ses côtés » (ADR 0037) se fait sans geste de trop.

### 6.4 Le groupement de l'alliance

Le groupement attitré de chaque alliance dans chaque zone, caché aux autres (ADR 0036,
section 3 ; ADR 0043, section 5 ; ADR 0051, section 3), n'est ni dans R-140 ni dans cette
tâche. **Proposition, pas de lui** : la recherche d'un « endroit adéquat » (6.1) est écrite
une fois, dans le moteur, pour servir aussi au groupement quand il sera construit ; cette
spécification garde le groupement comme un point à attribuer (partie 15).

## 7. Les rappels

- **Par où** : un message du jeu (ADR 0035), avec un lien qui ouvre le stock sur la
  téléportation (ADR 0036, section 8).
- **Quand** (ADR 0037) : un message quand on reçoit la téléportation ; puis un rappel à la
  première visite du lendemain, et un à la première visite du surlendemain. **Proposition, pas
  de lui** : « le lendemain » se compte en jours de la saison (le jour change à 8 h, heure de
  Paris, comme la saison, ADR 0028). Un rappel ne part pas si la téléportation a servi ou
  expiré. Une téléportation qui attend le chef ne compte ses rappels qu'à partir du jour où
  elle devient valable ; son premier message dit pourquoi elle attend.
- **Les autres objets** n'ont pas de rappel, seulement le point rouge (ADR 0045).
- **Proposition, pas de lui** : le moteur décide quand un rappel est dû (une règle, `B-03`) et
  le dit par un événement ; le serveur en fait un message. Le moteur garde, pour chaque
  téléportation, combien de rappels sont partis : un rappel ne part jamais deux fois.

### 7.1 La messagerie du jeu

Les rappels et « prévenu » demandent une messagerie du jeu : une liste de messages personnels,
que le joueur lit dans le jeu. Elle n'existe pas (ADR 0029), et la fin de saison en a besoin
aussi (le message de la saison suivante, ADR 0029). **Proposition, pas de lui** : une seule
messagerie, partagée. Le 03/12/2026, la session de R-139 a répondu que son étape A ne construit
ni la messagerie, ni le nom et le code, ni l'inscription avec un ami : la messagerie se
construit dans R-141 (tâche 5).
Elle tient en peu de choses : une table de messages par joueur (type de message, paramètres,
lien, lu ou non), écrite par le serveur seulement, lue par son destinataire seulement
(`B-09`), bornée à 50 messages par joueur et vidée avec la saison (`B-13`, `C-09`). Les textes
sont dans `data`, en français et en anglais (`F-07`) ; un message ne porte que des
paramètres, jamais du texte libre.

## 8. Les coordonnées

**Proposition, pas de lui** :

- **La forme** : deux nombres entiers, est-ouest puis nord-sud, à partir du centre de la terre
  ferme : _12 E · 40 N_. Le zéro est le centre ; le nord est en haut de la carte. C'est la
  convention d'une carte marine, qui va avec l'atlas (charte, section 1).
- **Où on les voit** : au bas de la carte, après le nom de la zone et la profondeur, la case
  de sa propre cellule ; sur la fiche d'un gisement, d'un prédateur et d'un rival, au même
  endroit ; plus tard, dans le coin « amis » et, pour la case du chef, sur la fiche de
  l'alliance.
- **Les graduations** : des méridiens et des parallèles en pointillé, numérotés en haut de la
  carte (est-ouest) et à gauche (nord-sud), comme sur une carte marine. Le pas suit le recul,
  5, 10, 20 ou 50 cases, pour qu'ils ne se chevauchent jamais sur un téléphone.
- **Aller à** : un petit champ _Aller à…_ centre la carte sur une case donnée. Il ne
  déplace pas la cellule : il ne fait que montrer.
- Aucune règle de jeu nouvelle : le moteur connaît déjà chaque case (`ocean.ts`). C'est une
  tâche de l'écran seulement.

## 9. Les petits déplacements

**Proposition, pas de lui**, pour tout ce qui suit, sauf ce qui cite l'ADR :

- **L'ordre** : _Se déplacer ici_, sur une case libre de la carte, dans sa zone (ADR 0030).
  Pas de limite de distance ni de nombre (ADR 0030, 0031). Refusé si on est attaqué (ADR 0030),
  si des cellules sont dehors, si un déplacement est déjà en cours, ou si les ressources
  manquent.
- **Coûteux** : un prix par case parcourue, en sucre et en briques. **Lent** : un temps par
  case, bien plus long qu'une récolte. Les chiffres viennent de `data`, réglés par
  `equilibrage` pour une intention écrite dans un test des robots : _traverser sa zone
  d'un bout à l'autre coûte environ six heures de production et dure environ six heures_.
  Le journal d'équilibrage note la mesure (`B-24`).
- **Pendant le trajet** : la cellule reste à sa case de départ jusqu'à l'arrivée ; la carte
  montre son chemin en pointillé et l'heure d'arrivée. Elle reste attaquable : une attaque vise
  le joueur, pas une case. Elle ne peut pas envoyer de cellules dehors pendant le trajet. On ne
  peut pas annuler : le prix est payé au départ.
- **À l'arrivée** : la cellule s'installe. Si la case a été prise entre-temps, elle s'installe
  à la case libre la plus proche (6.1), à 10 cases au plus. Si rien n'est libre à 10 cases
  (rarissime), elle s'installe quand même à la case visée : le trajet est déjà payé, on ne le
  rend pas pour rien. Seule la téléportation, qui se vérifie avant de partir, est refusée dans
  ce cas (6.1).
- **« des zones plus riches »** (ADR 0030) : avant cette tâche, aucun endroit d'une zone n'était
  plus riche qu'un autre (partie 2). Nous proposons des _eaux riches_ : dans chaque zone, trois ou
  quatre grands secteurs, tirés de la graine du monde, où les gisements sont plus chargés
  (+50 %, chiffre de `data`). La carte les montre d'un lavis plus soutenu, avec leur nom dans
  la légende. Ils changent de place chaque semaine de la saison : on a une raison de se
  déplacer plus d'une fois. Ce sont les mêmes pour tous les joueurs d'un monde.
- Après « Remonter », on arrive à sa case habituelle de la nouvelle zone, ou à la case libre la
  plus proche si quelqu'un s'y est déplacé (ADR 0189), puis on peut se déplacer ou se téléporter.
  Un nouvel inscrit naît de la même façon, dans la première zone.

## 10. L'ami et le coin « amis »

### 10.1 L'identifiant

Donner « l'ID » d'un ami (ADR 0027) demande que chaque joueur ait un identifiant à donner :
le nom choisi suivi d'un code, par exemple _Thierry#4821_ (ADR 0028). La spécification
de R-139 les conçoit, mais son étape A ne les construit pas (partie 12) : tant qu'aucune
autre tâche ne les prend, la tâche 6 les construit.

### 10.2 L'arrivée avec un ami

- On donne l'identifiant d'un ami « Quand on s'inscrit » (ADR 0027). **Proposition, pas de
  lui** : à la première visite d'une saison, et aussi en entrant dans la saison suivante par le
  bouton de R-139.
- **Le même monde**, obligatoirement (ADR 0031). **Placés au hasard, un peu éloignés**
  (ADR 0031, 0032). **Proposition, pas de lui** : le serveur prend au hasard une place libre
  du monde de l'ami dont la case, dans la zone de l'ami, est à plus de 25 cases et à moins de
  60 cases de lui (chiffres de `data`). Pas trop près, comme il le veut, mais assez près pour
  le trouver sur la carte.
- **Si le monde de l'ami est plein** : **lecture, à confirmer** de sa réponse à la question 2
  (partie 13), le monde peut monter jusqu'à 510 joueurs pour accueillir l'ami.
- **Proposition, pas de lui** : un joueur ne donne qu'un ami à l'inscription, et un même joueur
  ne peut être donné comme ami que par 4 joueurs au plus (chiffre de `data`), pour qu'un
  groupe ne se rassemble pas en entier dans un monde (« ça peut être trop fort », ADR 0029).
- **Proposition, pas de lui** : l'ami est prévenu par un message du jeu, _… est arrivé dans
  votre monde. Vous êtes amis._ Le « prévenu » décidé (ADR 0042, section 6) vise seulement la
  téléportation près d'un lien.
- L'alliance : l'ami peut ensuite rejoindre la même alliance quand les alliances s'ouvrent
  (ADR 0029) ; c'est R-140 qui dit comment on entre dans une alliance.

### 10.3 Le coin « amis »

- **Proposition, pas de lui** : une rangée _Amis_ dans la fiche du compte, qui n'existe que
  pour un joueur qui a un ami. Pour chaque ami : son nom et son code, sa zone, ses coordonnées,
  et _Montrer sur la carte_. Sur la carte, un ami porte une petite marque à lui.
- **« nous ne sommes plus amis »** (ADR 0037) : un bouton _Ne plus être amis_. C'est la
  perte d'un acquis : confirmation en deux temps qui dit ce qui sera perdu, la téléportation
  de l'étage près de lui (`F-13`, l'ordre entre dans la liste de `data`). Il suffit que
  l'un des deux le dise (réponse à la question 4) ; le lien disparaît pour les deux, et
  l'autre est prévenu (réponse à la question 4). **Proposition, pas de lui** : il l'est par un
  message du jeu.
- **Défendre un ami** : voir la partie 1.8 et la question 7.
- Aucun autre moyen de devenir amis en cours de saison : ce n'est pas décidé.

## 11. Ce qui change dans la partie sauvegardée

**Proposition, pas de lui**, à détailler par `backend-senior` à la construction :

- **La partie** gagne : la case propre de la cellule (`place`, absente : la case habituelle de
  sa zone, comme aujourd'hui) ; le déplacement en cours (`move`) ; les téléportations au stock
  (deux au plus, une de chaque sorte : leur sorte, leur zone, leur date de réception, le temps
  valable restant, le moment où le décompte a commencé, les rappels partis) ; la zone la plus
  haute déjà récompensée d'une téléportation d'étage.
- **`B-20`, `C-16`** : la version de la partie monte (11 aujourd'hui ; le numéro est pris à la
  construction, après relecture de `main`, puisque R-139 et R-140 la font monter aussi). Un
  exemple figé de la nouvelle version est ajouté aux tests ; une partie de la version d'avant
  se relit sans case propre, sans déplacement et sans téléportation ; le client d'avant ignore
  ces champs.
- **`B-21`** : les listes sont bornées (deux téléportations au plus).
- **La vitrine** (`B-18`) gagne la case propre d'un joueur qui en a une (deux nombres). Une
  vitrine sans case garde la case habituelle, dans la zone de la vitrine (ADR 0189). Un client
  d'avant l'ADR 0189 la dessine encore à la case de l'organisme simulé de sa place, jusqu'au
  rechargement, sans erreur.
- **La foule** que le serveur donne au moteur gagne la place de l'ami, quand il y en a un, pour
  savoir où mène la téléportation de l'étage.
- **La base** gagne : la messagerie (7.1), les liens d'amitié (deux joueurs, une saison ; lus
  par eux seuls, `B-09` ; effacés avec la saison et avec le compte, `B-13`, `C-09` ; suivis par
  `transferer`), et une lecture _une attaque attend-elle contre ce joueur ?_, appuyée sur un
  index (`B-12`).
- **Les ordres nouveaux** : `moveCell` (une case), `teleport` (la sorte, et près de qui quand
  on a le choix), `unfriend`. Chacun a son schéma strict (`B-02`), son palier dans la table de
  déblocage (`B-23`), et rejoué, il ne change rien (`B-05`).

## 12. Avec les autres tâches

- **R-139 (la fin de saison)** : le nom et le code (ADR 0028) et l'entrée dans la saison
  suivante. La messagerie se construit ici (7.1). Le nom et le code ne sont pas dans l'étape A
  de R-139 : tant qu'aucune tâche ne les prend, la tâche 6 les construit (10.1).
- **R-139 et les amis : un recouvrement.** La spécification de R-139
  (`2026-11-30-fin-de-saison-design.md`) garde une partie 9.3, _Jouer entre amis_, et une
  tâche 12 du même nom : le même monde par le lien, une position propre gardée dans la partie,
  un lien d'ami, un rapprochement « une fois par saison », « Pas de hasard, pas de
  téléportation gratuite ». Elle a été écrite avant les réponses du propriétaire. Celles-ci la
  remplacent : un petit déplacement sans limite de nombre (ADR 0031), deux téléportations
  gratuites (ADR 0031, 0032), deux amis placés au hasard (ADR 0031). **Proposition, pas de
  lui** : cette tâche, R-141, construit l'ami, son placement et la case propre (partie 15,
  tâches 3 et 6) ; la partie 9.3 et la tâche 12 de R-139 sont remplacées par les ADR 0029 à
  0032 et par cette spécification. La spécification de R-139 est mise à jour avec sa session.
- **R-140 (l'alliance)** : elle conçoit le placement d'office dans la première alliance, la
  candidature et l'alliance créée. Cette tâche se branche sur ce qui fait entrer un joueur dans
  une alliance (aujourd'hui `join` et `ensureAlliance`, `packages/core/src/alliance.ts`) pour
  donner la téléportation près du chef.
- **Sans tâche au plan** : quitter une alliance et les 24 h sans alliance (ADR 0032, 0036),
  les rangs, le chef inactif et le vote (ADR 0043, 0051, 0052). Ils sont décidés ; aucune
  tâche ne les construit encore. Retirer la téléportation d'alliance quand on quitte son
  alliance attend celle qui construira la sortie. Cette tâche ne change aucune de ces règles.
- **La sanction qui fait redescendre** jusqu'à la première zone (ADR 0042, section 7 ;
  ADR 0043, section 4) : **Proposition, pas de lui** : elle remet la case propre à zéro ; la
  zone la plus haute récompensée ne baisse pas.

## 13. Questions au propriétaire

Ce que ses réponses ne disent pas encore. Une question à la fois, en français simple, en citant
ce qui est décidé.

1. **Le chef qui change de zone après coup.** Vous avez dit : « Ils ne commencent que lorsqu'il
   peut officiellement se déplacer, avant le tp n'est pas valide. Pareil quand un chef
   d'alliance change de zone ». Si les 3 jours ont déjà commencé et que le chef remonte,
   le temps qui reste s'arrête-t-il jusqu'à ce que le joueur le rejoigne ?
   **Réponse du 03/12/2026** : il a choisi « Le temps s'arrête ». La réponse, écrite par nous,
   disait : le compte des 3 jours s'arrête et reprend le jour où le joueur peut à nouveau
   rejoindre son chef. C'est la décision.
2. **Le monde de l'ami est plein.** Vous avez dit « Obligatoirement dans le même monde ». S'il
   n'y a plus de place dans ce monde, que fait-on : le joueur entre dans un autre monde sans
   son ami, ou il attend qu'une place se libère ?
   **Réponse du 03/12/2026**, écrite par lui : « on peut déroger et passer à 501 jusqu'a 510 ».
   **Lecture, à confirmer** : un monde plein (500 places, ADR 0022) accepte jusqu'à 510
   joueurs, seulement pour un joueur qui arrive avec un ami de ce monde. Au-delà de 510, la
   question reste ouverte. L'ADR 0022 et le contrôle de la règle `B-14` envoient aujourd'hui le
   501ᵉ joueur dans un deuxième monde : la tâche 6 demandera un nouvel ADR.
3. **Les endroits plus riches.** Vous avez dit que le déplacement « permet d'accéder à des
   zones plus riches ». Nous proposons des _eaux riches_ : dans chaque zone, quelques grands
   secteurs où les gisements sont plus chargés, montrés sur la carte, qui changent de place
   chaque semaine. Cela vous va-t-il ?
   **Réponse du 03/12/2026** : il a choisi « Oui, comme proposé » (gisements +50 %, quelques
   secteurs par zone, montrés sur la carte, qui bougent chaque semaine).
4. **Ne plus être amis.** Suffit-il que l'un des deux le dise ?
   **Réponse du 03/12/2026** : il a choisi « Oui, un seul suffit ». La réponse, écrite par
   nous, disait aussi : avec une confirmation ; l'autre joueur est prévenu. Cela remplace le
   « sans message à l'autre » de la partie 10.3.
5. **Les coordonnées, dès quelle carte ?** Vous avez dit : « Dès le jour ou elle ouvre il doit
   y avoir les coordonnées sur la carte ». Le joueur voit d'abord une petite carte autour de
   sa cellule, la goutte, puis, à partir du jour 3, la carte de tout l'océan. Nous proposons
   les coordonnées sur la carte de l'océan seulement, puisque la goutte n'a pas de place dans
   l'océan. Cela vous va-t-il ?
   **Réponse du 03/12/2026** : il a choisi « Océan seulement (Recommandé) » (partie 1.6).
6. **Les chiffres proposés**, à valider ensemble : traverser sa zone coûte environ six heures
   de production et dure environ six heures ; deux amis arrivent entre 25 et 60 cases l'un de
   l'autre ; un joueur peut être donné comme ami par 4 joueurs au plus.
   **Réponse du 03/12/2026** : il a choisi « Oui, pour commencer » : on part de ces chiffres
   et on les ajuste après les premières mesures.
7. **Défendre un ami, et le savoir.** Vous avez dit : « l'allié ami ne peut être connu que par
   un haut niveau de renseignement (genre 3 ou 4 du bat d'espionnage) ». Niveau 3 ou niveau 4
   des Récepteurs ? Et « défendre », est-ce envoyer des renforts, comme à un membre de son
   alliance ?
   **Réponses du 03/12/2026** : il a choisi « Niveau 3 » et « Oui, des renforts ». Décision : on
   envoie des renforts à un ami avec les mêmes règles qu'à un membre de son alliance ; un
   espionnage fait avec des Récepteurs de niveau 3 ou plus montre l'ami du joueur espionné.

Les autres propositions (le stock à la place du bouton « Coffres à ouvrir », les coordonnées en _E_ et
_N_, la messagerie partagée, la fiche de la montée qui propose aussitôt de s'installer près
d'un lien) lui sont montrées avec cette spécification ; il peut les refuser une par une.

## 14. Mesures (`C-17`)

Sans donnée personnelle, par palier et par jour de saison :

- le stock : ouvertures par joueur et par jour ; temps entre l'arrivée d'un objet et sa vue ;
- les téléportations : reçues, utilisées, expirées, par sorte ; temps entre la réception (ou
  le début du décompte) et l'usage ; le choix fait quand il y a deux liens ;
- les rappels : envoyés, et ouverts par leur lien ;
- les petits déplacements : nombre, distance, prix payé, part qui finit dans des eaux riches ;
- les coordonnées : usages du champ « Aller à » ;
- les amis : arrivées avec un ami, distance à l'arrivée, liens défaits.

## 15. Découpage en tâches

Chaque tâche : une branche qui part de `main`, le test d'abord, `pnpm check`, la relecture du
gardien, la fusion, la CI au vert, une vérification sur la partie de test en ligne, des
captures téléphone et ordinateur. Une tâche qui change la partie sauvegardée tient `B-20` et
`C-16`.

1. **Les coordonnées sur la carte** (8) — `interface-senior`. **Faite le 03/12/2026**
   (branche `r-141-coordonnees`). Fichiers :
   `packages/client/src/ui/WorldView.tsx` et `RivalsView.tsx` (sans grossir : ils sont en
   dette), deux composants à part (les graduations, _Aller à…_), `src/game/` (la forme
   _12 E · 40 N_, testée), `packages/data/src/i18n/fr` et `en`. Terminé quand : la case de la
   cellule, d'un gisement, d'un prédateur et d'un rival, les graduations et _Aller à…_ sont là
   sur la carte de l'océan (palier 6) et absents avant ; captures.
2. **Le stock, son point rouge et l'effet** (4, 5) — `interface-senior`. Fichiers :
   `packages/data/src/unlocks.ts` (l'élément `stock`), un composant `StockSheet`, le module du
   stockage local (clé `o27.stockSeen.v1`), `App.tsx` (le bouton remplace « Coffres à ouvrir »,
   sans grossir : `App.tsx` est en dette), textes. Terminé quand : test du point rouge (objet
   nouveau, vu, autre appareil), test de la clé (absente, ancienne, abîmée, `F-19`), l'effet
   coupé avec « Réduire les animations » ; captures.
3. **La case propre et les petits déplacements** (9) — `equilibrage` (chiffres, eaux
   riches), `backend-senior` (moteur, serveur), puis `interface-senior`. Fichiers :
   `packages/core/src/ocean.ts`, `apply.ts`, `types/state.ts`, `vitrine.ts`, un fichier
   nouveau pour le déplacement, `packages/data/src/balance.ts` et `schema.ts`,
   `packages/server/src/war.ts` et une migration (« attaqué »), `WorldView.tsx`. Terminé
   quand : tests du moteur (zone, case libre, prix, durée, refus si attaqué ou cellules
   dehors, arrivée sur une case prise) ; test serveur de « attaqué » ; version de la partie
   montée, exemple figé, ancienne version relue ; vitrine testée ; mesure des robots dans le
   journal ; captures.
4. **Les deux téléportations** (6) — `backend-senior`, puis `interface-senior`. Attend la
   tâche 3. Fichiers : un fichier nouveau du moteur (téléportations, endroit adéquat),
   `apply.ts` (« Remonter » donne celle de l'étage), `alliance.ts` (l'entrée dans une alliance
   donne celle du chef), `advance.ts` (le décompte), le stock à l'écran. Terminé quand : tests
   du moteur (une par étage, 3 jours, attente du chef, refus si attaqué, choix entre deux
   liens, hasard semé : même graine, même case) ; captures.
5. **La messagerie et les rappels** (7) — `backend-senior`, puis `interface-senior`. Partagée
   avec R-139 (7.1), construite ici. Terminé quand : test serveur (un message à la réception, un le lendemain,
   un le surlendemain, jamais deux fois, jamais après usage) ; « prévenu » ; le lien ouvre le
   stock ; purge et suppression du compte testées ; captures.
6. **L'ami et le coin « amis »** (10) — `backend-senior`, puis `interface-senior`. Attend le
   nom et le code (R-139) et la réponse à la question 7. Terminé quand : test SQL (même
   monde, distance, 4 au plus, lien effacé avec la saison et le compte) ; confirmation en deux
   temps ; captures.

Les mesures de l'écran (partie 14), dont les usages du champ « Aller à », demandent de compter
un geste fait à l'écran, sans donnée personnelle. La tâche 1 ne le fait pas. La tâche 2 construit
ce compte, pour le stock, et y branche « Aller à ». Fait le 03/12/2026, avant le stock, dans sa
propre PR : l'appareil compte ses gestes (`client/src/game/gestures.ts`, clé `o27.gestes.v1`)
et les envoie avec sa visite suivante ; la base n'en garde que des totaux par jour, palier et
geste (`usage_gestes`), lus par un gardien dans `/stats` (`gestes`). L'écran des statistiques
ne les montre pas encore : `StatsPanel.tsx` et `game/community.ts` sont en dette et ne peuvent
pas grossir ; les montrer demande d'abord d'en sortir du code, dans une tâche à part.

Le stock lui-même (tâche 2) est fait le 03/12/2026, dans une seconde PR : l'élément `stock`
(palier 4) remplace `chests` ; `client/src/game/stock.ts` (ce qui est nouveau, clé
`o27.stockSeen.v1`, testée : absente, ancienne, abîmée, bloquée) ; `ui/Stock.tsx` (le bouton,
son point rouge et le vol d'un objet qui arrive, coupé avec « Réduire les animations ») ; deux
gestes comptés, `stockOpen` (le stock ouvert) et `stockNewSeen` (un objet nouveau vu). Le
temps entre l'arrivée d'un objet et sa vue (partie 14) n'est pas encore mesuré : il demande de
dater l'arrivée sur l'appareil, ce que le compte des gestes ne fait pas. Captures :
`capture/r-141-stock/` (hors dépôt).

La tâche 3 se fait en deux PR. **La première, le moteur et le serveur, est faite le 03/12/2026**
(branche `r-141-deplacements`) :

- l'ordre `moveCell` (palier 6, comme « Remonter ») ; `packages/core/src/moves.ts` : le prix et la
  durée (`moveOffer`), les refus (`moveBlocked` : `moving`, `otherZone`, `underAttack`, `busy`,
  `cellTaken`, `insufficient`), l'arrivée (`moveArrives`, un événement daté d'`advance`, comme
  la fin d'un chantier) et la case libre la plus proche (`nearestFree`) ; « Remonter » y est
  déplacé et remet la case propre à `null` ; pendant un trajet, les ordres qui envoient des
  cellules dehors et « Remonter » sont refusés (`moving`) ;
- la partie passe en version 12 (`place`, `move`, relus dans `save-parts.ts`) ; deux exemples
  figés, version 11 et version 12 (`saves.fixture.ts`) ;
- la vitrine porte la case d'un joueur déplacé (`x`, `y`) ; `seenOrganisms` place chaque autre
  humain à sa case, pour la carte, les rivaux et les renforts ;
- les eaux riches (`richWaters`, `ocean.ts`) : des places de la zone tirées de la graine du monde,
  tout en entiers ; « chaque semaine de la saison » compte les semaines depuis le début de la
  saison (`richWeek`) ; un gisement né dans des eaux riches le reste jusqu'à sa fin ;
- « attaqué » : `attaque_en_attente` (migration `20261203000020`, index partiel sur les attaques
  en route), lue par le serveur avant chaque ordre `moveCell` (`war.ts`, `contextFor`) ;
- les chiffres : `BALANCE.ocean.move` et `BALANCE.ocean.richWaters` (`packages/data/src/ocean.ts`),
  mesurés par `equilibrage` (journal du 03/12/2026) et tenus par un test des robots
  (`packages/bots/src/deplacements.test.ts`). La mesure montre deux risques, à montrer au
  propriétaire : la réserve ne contient pas le prix d'une traversée entière (elle se fait en
  plusieurs trajets), et des gisements à +50 % ne remboursent pas une grande traversée.

**La seconde, l'écran, est faite le 04/12/2026** (branche `r-141-deplacements-ecran`) :

- **Proposition, pas de lui** : l'eau elle-même se touche. Toucher une case vide de la carte de
  l'océan (de près, comme pour un organisme) ouvre la fiche _Se déplacer ici_ (`MoveSheet.tsx`) :
  la case (_86 O · 85 S_), le prix, la distance et la durée, l'heure d'arrivée, et la mention des
  eaux riches si la case en fait partie. C'est un vrai bouton sous les organismes
  (`MovePick`, `MoveMarks.tsx`) ; au clavier, il choisit la case au centre de la vue ;
- un refus dit le chemin, avec le texte prévu par le moteur (`moveBlocked`, `game/move.ts`) :
  une autre zone renvoie au bouton aux flèches, « Changer de zone » (ADR 0243), une case prise à une case un
  peu plus loin, des cellules dehors à les attendre ou à les rappeler, et à éteindre la récolte automatique si
  elle les renvoie. Des renforts s'attendent : ils ne se rappellent pas. Une attaque d'un autre joueur, seul le serveur la connaît :
  la fiche dit la règle (« Impossible tant qu'une attaque vous vise »), et le serveur refuse.
  Ce refus-là arrive après coup : le trajet disparaît de l'écran sans un mot. « Redescendre » dit le sien
  depuis l'ADR 0243, pas encore le petit déplacement, et ce manque est celui de R-38 (_Un ordre refusé dit pourquoi_) ;
- pendant le trajet, chaque fiche qui ferait sortir des cellules (récolte, expédition, chasse,
  prédateur, Léviathan, attaque d'un rival, renforts) et « Remonter » s'éteignent et disent
  « Un trajet est déjà en cours » : la raison vient du moteur (`waitsForMove`,
  `migrateBlocked`), dite par `game/blocked.ts` et `game/move.ts` ;
- les textes prennent leurs chiffres dans `data` : la charge des eaux riches et leur durée
  (`BALANCE.ocean.richWaters`), la ligne du trajet en un seul texte, au singulier pour une case ;
- pendant le trajet, un pointillé va de la cellule à la case visée, qui porte l'heure d'arrivée
  (`oceanMove.ts`) ; les eaux riches sont un lavis de bleu de Prusse cerné d'un pointillé, avec
  leur nom de près ; la carte montre les autres humains à leur case propre (`seenOrganisms`) ;
- avant, un remaniement seul (`C-13`) : la fiche « Remonter » sort de `WorldView.tsx`
  (`MigrateSheet.tsx`), le dessin des trajets d'`OceanCanvas.tsx` (`oceanTrails.ts`) ; puis
  un second (`C-13`) : les refus des fiches sortent des écrans (`game/blocked.ts`), celui de
  « Remonter » vient du moteur (`migrateBlocked`) ;
- captures : `capture/r-141-deplacements-ecran/` (hors dépôt). Reste, pour la mesure de la
  partie 14 : la distance, le prix payé et la part des trajets qui finissent dans des eaux
  riches ne sont pas encore comptés (seul le nombre d'ordres l'est, par le serveur) : la
  tâche R-141 du plan le garde (`C-17`).

Le groupement de l'alliance (6.4) reste à attribuer : il n'est dans aucune de ces tâches.

## 16. Risques

- **Trois tâches font monter la version de la partie en même temps** (R-139, R-140, R-141) :
  chacune relit `main` avant de prendre son numéro, et garde l'exemple figé des autres.
- **La case propre change où l'on voit les joueurs** : un oubli dans la vitrine ou dans la
  carte dessinerait un joueur à son ancienne case. Un test passe par `playerCell` partout.
- **Les eaux riches changent la charge des gisements** pour tout un monde : sans joueur réel
  aujourd'hui, c'est sans perte ; la mesure avant et après va au journal d'équilibrage.
- **Fuir une attaque** : refusé par « attaqué » ; et une attaque vise un joueur, pas une case.
- **S'entasser** : une case libre à 2 cases au moins de tout organisme, une téléportation de
  chaque sorte au plus, et au plus 4 amis arrivés près d'un même joueur.
