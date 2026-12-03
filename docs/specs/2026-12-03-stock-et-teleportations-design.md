# Le stock, les téléportations, les déplacements et les amis — conception (proposition)

Date : 2026-12-03 · État : **proposition**, à faire accepter par le propriétaire · Tâche R-141

Cette spécification réunit ce que le propriétaire a décidé, du 01 au 03/12/2026, sur huit
sujets : le « stock » à ouvrir ; son point rouge et l'effet de l'objet qui part vers lui ; les
rappels ; la téléportation près du chef ; la téléportation offerte en montant d'étage ; les
coordonnées sur la carte ; les petits déplacements ; l'arrivée avec un ami et le coin « amis ».

Comment la lire :

- Ce qui est **entre guillemets** est du propriétaire, mot pour mot, fautes comprises. Le
  numéro de l'ADR où il l'a écrit suit.
- **Décision** : ce que ses mots décident, tel que l'ADR l'a noté.
- **Lecture, à confirmer** : une façon de comprendre ses mots, qu'il n'a pas encore confirmée.
- **Proposition, pas de lui** : une idée des agents. Elle attend son accord (partie 13).
- **Fait** : ce que dit le code d'aujourd'hui, avec le fichier.

Les alliances, leurs rangs, leur chef, l'entrée et la sortie d'une alliance et les 24 h sans
alliance sont conçus par R-140 (`2026-12-01-arbre-d-alliance-design.md` et les ADR 0036 à
0052). Cette spécification ne les change pas : elle s'y branche (partie 12).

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

## 2. Ce qui existe aujourd'hui (relu dans le code)

- **La place d'un joueur** n'est gardée nulle part : elle se calcule à partir de la graine du
  monde, du numéro de place et de la zone (`cellIn`, `playerCell` dans
  `packages/core/src/ocean.ts`). Les cases sont des entiers ; `0:0` est le centre du monde, la
  terre ferme. Le monde a un rayon de 140 cases, en quatre zones (`ocean.zones` dans
  `packages/data/src/balance.ts`).
- **La distance compte déjà** : la durée d'une récolte sur la carte dépend de la distance
  entre la cellule et le gisement (`gather.ts`, `expeditions.ts`). Se rapprocher d'un endroit
  riche fait donc gagner du temps.
- **Aucun endroit d'une zone n'est plus riche qu'un autre** : la charge d'un gisement dépend de
  son type et de sa zone (`depositLoad`, `ocean.ts`).
- **« Remonter »** (`migrate` dans `apply.ts`) : payant, définitif, refusé si des cellules sont
  dehors (`busy`) ou si la zone n'est pas ouverte. La cellule arrive à sa case de la nouvelle
  zone.
- **Les coffres** attendent dans `state.chests` et s'ouvrent depuis le bouton « Coffres »
  (`App.tsx`, `ChestOverlay.tsx`, `SporeChest.tsx`). **Les accélérateurs** sont un simple
  nombre (`state.boosts`), montré sous un chantier ou une évolution en cours.
- **L'effet de vol** existe pour les ressources : des grains partent de l'endroit touché et
  volent jusqu'au compteur (`GainFlights.tsx`, charte section 8).
- **Être attaqué** : l'attaque d'un rival simulé est annoncée quelques minutes avant
  (`attackWarning` dans `rivals.ts`). L'attaque d'un autre joueur attend son combat dans la
  file du serveur (`war.ts`, table des attaques) ; la partie du joueur visé ne la connaît pas.
- **Ce que les autres voient** d'un joueur passe par la vitrine (`HumanCard` dans
  `types/crowd.ts`, `vitrine.ts`) : sa place et sa zone, pas de case propre.
- **Le chef** de chaque bannière vient du serveur (`politics.leaders`, `types/crowd.ts`).
- **Il n'existe** ni messagerie du jeu, ni liste d'amis, ni identifiant d'ami, ni
  téléportation, ni coordonnées montrées au joueur.

## 3. Ce qui arrive, et à quel palier (règle n° 1)

Une seule table de déblocage pilote tout (`packages/data/src/unlocks.ts`). **Proposition, pas
de lui** : chaque morceau arrive avec ce qui lui donne un sens.

| Morceau                         | Palier                            | Pourquoi ce palier                                |
| ------------------------------- | --------------------------------- | ------------------------------------------------- |
| Le stock et son point rouge     | 4 (les coffres arrivent)          | le premier objet à garder est un coffre           |
| Les accélérateurs dans le stock | 7 (ils servent dès ce palier)     | ils n'y apparaissent qu'une fois utiles           |
| Les coordonnées                 | 6 (la carte de l'océan)           | elles servent à se repérer dans l'océan           |
| Les petits déplacements         | 6 (avec « Remonter »)             | on se déplace dans sa zone dès qu'on voit l'océan |
| La téléportation de l'étage     | 6 (avec « Remonter »)             | elle naît d'une montée                            |
| La téléportation près du chef   | 9 (les alliances)                 | elle naît de l'entrée dans une alliance           |
| Le coin « amis »                | 6, et seulement pour qui a un ami | l'ami se retrouve sur la carte de l'océan         |
| Les messages du jeu             | dès le premier message reçu       | un écran vide n'est jamais montré                 |

Avant son palier, un morceau n'existe pas à l'écran et ses ordres sont refusés, avec la même
table côté moteur, serveur et écran (`B-23`, `F-03`).

## 4. Le stock

**Proposition, pas de lui** :

- Un bouton « Stock » prend la place du bouton « Coffres » d'aujourd'hui. Il ouvre une fiche
  (le composant de dialogue commun, `F-12`) en trois rangées, dans cet ordre : les
  téléportations, les coffres pas encore ouverts, les accélérateurs. Une rangée vide n'est pas
  montrée.
- **Une téléportation** montre son nom, ce qu'elle fait, son temps restant, et un bouton
  « Se téléporter ». Si elle attend (chef dans une autre zone), le bouton est éteint et dit
  pourquoi, à côté : « Votre chef vit dans la zone … Remontez jusqu'à elle : vos 3 jours
  commenceront alors. » (`F-03` : un bouton éteint dit ce qui manque et où le trouver.)
- **Un coffre** s'ouvre depuis le stock, comme aujourd'hui (le champignon, `SporeChest`).
- **Les accélérateurs** montrent leur nombre. Le bouton « S'en servir » mène au chantier ou à
  l'évolution en cours ; sans rien en cours, il est éteint et dit « Lancez un chantier ou une
  évolution ».
- Les objets qui viendront plus tard prendront une rangée de plus, sans changer la fiche.

## 5. Le point rouge et l'effet

**Proposition, pas de lui** :

- **Le point** est un petit rond plein de garance cerné d'encre (`--madder`, la teinte
  « Alerter » de la charte). Il ne porte pas l'information seul : le bouton dit aussi, pour un
  lecteur d'écran, « Stock, 2 nouveaux objets » (`F-11`).
- Il apparaît sur le bouton « Stock » dès qu'un objet nouveau y est, et sur chaque objet
  nouveau dans la fiche. Il disparaît d'un objet quand le joueur a ouvert la fiche et que
  l'objet y a été affiché ; il disparaît du bouton quand plus aucun objet n'est nouveau.
- « Vu » est gardé sur l'appareil (clé `o27.stockSeen.v1`, `F-19`) : l'identifiant de chaque
  objet vu, et le nombre d'accélérateurs vus. Sur un autre appareil, les points reviennent une
  fois ; c'est sans conséquence, et cela évite un ordre au serveur à chaque coup d'œil.
- **L'effet** : quand un objet arrive (un coffre gagné, une téléportation reçue, des
  accélérateurs), son signe part du milieu de l'écran, ou de l'endroit touché, et vole jusqu'au
  bouton « Stock », qui sursaute une fois. Même façon que les grains de ressources
  (`GainFlights.tsx`, charte section 8), moins d'une seconde. Avec « Réduire les animations »,
  rien ne vole : le point apparaît, c'est tout.

## 6. Les deux téléportations

### 6.1 Ce qu'elles ont en commun

- Ce sont des objets du stock. Une téléportation se sert d'un geste, « Se téléporter » ; la
  cellule change de case aussitôt, sans trajet ni coût (ADR 0031).
- Elle ne fait jamais changer de zone (ADR 0032).
- **Valable 3 jours** à partir du moment où elle peut servir (ADR 0035). Passé ce délai, elle
  disparaît du stock.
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
- **La personne près de qui on arrive est prévenue** par un message du jeu (ADR 0042, section 6) :
  « … s'est installé près de vous. » **Lecture, à confirmer** : c'est vrai aussi pour le chef
  quand un membre utilise la téléportation d'alliance.

### 6.2 La téléportation près du chef

- **Reçue** en entrant dans une alliance : en rejoignant, ou quand le jeu place le joueur dans
  sa première alliance (R-140). Une nouvelle alliance, après les 24 h sans alliance, en donne
  une nouvelle (ADR 0032).
- **Proposition, pas de lui** : un joueur n'en garde qu'une. Quitter son alliance retire celle
  qu'il n'a pas utilisée : elle menait près d'un chef qui n'est plus le sien.
- **Valable** quand le joueur et son chef sont dans la même zone (ADR 0035). Sinon, elle
  attend au stock, avec le message qui l'explique (ADR 0032).
- **Lecture, à confirmer** (question 1, partie 13) : une fois les 3 jours commencés, si le
  chef (ou le joueur) change de zone, le temps restant s'arrête et reprend quand ils sont de
  nouveau dans la même zone. C'est ce que nous comprenons de « Pareil quand un chef d'alliance
  change de zone ».
- **Sans chef** (aucun chef élu, ou chef retiré, R-140), elle attend de la même façon.
- Le chef plus profond : « Il faudra que le chef remonte. » (ADR 0035). Rien de plus à
  construire ici ; le chef inactif est l'affaire de R-140.

### 6.3 La téléportation de l'étage

- **Reçue** en remontant dans une zone pour la première fois. Le moteur garde la zone la plus
  haute déjà récompensée : redescendre (par une sanction, R-142) puis remonter n'en donne pas
  d'autre (ADR 0031).
- **Valable aussitôt**, 3 jours, dans la zone où l'on vient de monter.
- **Proposition, pas de lui** : remonter encore avant de s'en servir la remplace par celle de
  la nouvelle zone ; elle ne vaut que pour la zone où elle a été reçue.
- **Où elle mène** (ADR 0034 à 0037) :
  - sans lien dans la zone : un endroit libre pris au hasard dans la zone. Le hasard est semé,
    comme le placement des cellules (`createRng`, `B-19`) ; il ne touche à aucun combat
    (`B-25`) ;
  - avec un lien dans la même zone, l'ami venu avec nous ou le chef de son alliance : un
    endroit adéquat près de lui (6.1) ;
  - avec les deux dans la même zone : le jeu demande « Près de qui vous installer ? », avec
    leurs deux noms.
- **Proposition, pas de lui** : juste après « Remonter », si un lien est déjà dans la nouvelle
  zone, la fiche de la montée propose tout de suite « S'installer près de … ». Le joueur peut
  aussi refuser : la téléportation reste au stock. C'est ainsi que « il payera aussi et sera
  localisé à ses côtés » (ADR 0037) se fait sans geste de trop.

### 6.4 Le groupement de l'alliance

Le groupement attitré de chaque alliance dans chaque zone, caché aux autres (ADR 0036,
section 3 ; ADR 0043, section 5 ; ADR 0051, section 3), n'est ni dans R-140 ni dans cette
tâche. **Proposition, pas de lui** : la recherche d'un « endroit adéquat » (6.1) est écrite
une fois, dans le moteur, pour servir aussi au groupement quand il sera construit ; le plan
garde le groupement comme un point à attribuer (partie 14).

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
messagerie, construite par la tâche qui en a besoin la première, R-139 ou R-141, et partagée.
Elle tient en peu de choses : une table de messages par joueur (type de message, paramètres,
lien, lu ou non), écrite par le serveur seulement, lue par son destinataire seulement
(`B-09`), bornée à 50 messages par joueur et vidée avec la saison (`B-13`, `C-09`). Les textes
sont dans `data`, en français et en anglais (`F-07`) ; un message ne porte que des
paramètres, jamais du texte libre.

## 8. Les coordonnées

**Proposition, pas de lui** :

- **La forme** : deux nombres entiers, est-ouest puis nord-sud, à partir du centre de la terre
  ferme : « 12 E · 40 N ». Le zéro est le centre ; le nord est en haut de la carte. C'est la
  convention d'une carte marine, qui va avec l'atlas (charte, section 1).
- **Où on les voit** : sous le nom de la zone, la case de sa propre cellule ; sur la fiche de
  tout ce qu'on touche sur la carte (gisement, prédateur, rival, allié, ami) ; dans le coin
  « amis » ; et sur la fiche de l'alliance, la case du chef.
- **Le cercle gradué** qui borde la planche (charte, section 1) porte les graduations des
  coordonnées, toutes les 20 cases.
- **Aller à** : un petit champ « Aller à … » centre la carte sur une case donnée. Il ne
  déplace pas la cellule : il ne fait que montrer.
- Aucune règle de jeu nouvelle : le moteur connaît déjà chaque case (`ocean.ts`). C'est une
  tâche de l'écran seulement.

## 9. Les petits déplacements

**Proposition, pas de lui**, pour tout ce qui suit, sauf ce qui cite l'ADR :

- **L'ordre** : « Se déplacer ici », sur une case libre de la carte, dans sa zone (ADR 0030).
  Pas de limite de distance ni de nombre (ADR 0030, 0031). Refusé si on est attaqué (ADR 0030),
  si des cellules sont dehors, si un déplacement est déjà en cours, ou si les ressources
  manquent.
- **Coûteux** : un prix par case parcourue, en sucre et en briques. **Lent** : un temps par
  case, bien plus long qu'une récolte. Les chiffres viennent de `data`, réglés par
  `equilibrage` pour une intention écrite dans un test des robots : « traverser sa zone
  d'un bout à l'autre coûte environ six heures de production et dure environ six heures ».
  Le journal d'équilibrage note la mesure (`B-24`).
- **Pendant le trajet** : la cellule reste à sa case de départ jusqu'à l'arrivée ; la carte
  montre son chemin en pointillé et l'heure d'arrivée. Elle reste attaquable : une attaque vise
  le joueur, pas une case. Elle ne peut pas envoyer de cellules dehors pendant le trajet. On ne
  peut pas annuler : le prix est payé au départ.
- **À l'arrivée** : la cellule s'installe. Si la case a été prise entre-temps, elle s'installe
  à la case libre la plus proche (6.1).
- **« des zones plus riches »** (ADR 0030) : aujourd'hui, aucun endroit d'une zone n'est plus
  riche qu'un autre (partie 2). Nous proposons des **eaux riches** : dans chaque zone, trois ou
  quatre grands secteurs, tirés de la graine du monde, où les gisements sont plus chargés
  (+50 %, chiffre de `data`). La carte les montre d'un lavis plus soutenu, avec leur nom dans
  la légende. Ils changent de place chaque semaine de la saison : on a une raison de se
  déplacer plus d'une fois. Ce sont les mêmes pour tous les joueurs d'un monde.
- Après « Remonter », on arrive à sa case habituelle de la nouvelle zone, comme aujourd'hui,
  puis on peut se déplacer ou se téléporter.

## 10. L'ami et le coin « amis »

### 10.1 L'identifiant

Donner « l'ID » d'un ami (ADR 0027) demande que chaque joueur ait un identifiant à donner :
le nom choisi suivi d'un code, par exemple « Thierry#4821 » (ADR 0028). Ce nom et ce code
sont conçus par R-139. Cette tâche s'en sert ; elle ne les construit pas, sauf accord des deux
tâches (partie 12).

### 10.2 L'arrivée avec un ami

- On donne l'identifiant d'un ami en entrant dans une saison : à la première visite, ou par le
  bouton de la saison suivante (R-139).
- **Le même monde**, obligatoirement (ADR 0031). **Placés au hasard, un peu éloignés**
  (ADR 0031, 0032). **Proposition, pas de lui** : le serveur prend au hasard une place libre
  du monde de l'ami dont la case, dans la zone de l'ami, est à plus de 25 cases et à moins de
  60 cases de lui (chiffres de `data`). Pas trop près, comme il le veut, mais assez près pour
  le trouver sur la carte.
- **Si le monde de l'ami est plein** : question 2 (partie 13).
- **Proposition, pas de lui** : un joueur ne donne qu'un ami à l'inscription, et un même joueur
  ne peut être donné comme ami que par 4 joueurs au plus (chiffre de `data`), pour qu'un
  groupe ne se rassemble pas en entier dans un monde (« ça peut être trop fort », ADR 0029).
- L'ami est prévenu par un message du jeu : « … est arrivé dans votre monde. Vous êtes amis. »
- L'alliance : l'ami peut ensuite rejoindre la même alliance quand les alliances s'ouvrent
  (ADR 0029) ; c'est R-140 qui dit comment on entre dans une alliance.

### 10.3 Le coin « amis »

- **Proposition, pas de lui** : une rangée « Amis » dans la fiche du compte, qui n'existe que
  pour un joueur qui a un ami. Pour chaque ami : son nom et son code, sa zone, ses coordonnées,
  et « Montrer sur la carte ». Sur la carte, un ami porte une petite marque à lui.
- **« nous ne sommes plus amis »** (ADR 0037) : un bouton « Ne plus être amis ». C'est la
  perte d'un acquis : confirmation en deux temps qui dit ce qui sera perdu, la téléportation
  de l'étage près de lui (`F-13`, l'ordre entre dans la liste de `data`). **Proposition, pas
  de lui** : il suffit que l'un des deux le dise ; le lien disparaît pour les deux, sans
  message à l'autre.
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
- **La vitrine** (`B-18`) gagne la case d'un joueur qui s'est déplacé (deux nombres). Une
  vitrine sans case garde la case habituelle : un ancien client dessine un joueur déplacé à sa
  case habituelle, sans erreur.
- **La foule** que le serveur donne au moteur gagne la place de l'ami, quand il y en a un, pour
  savoir où mène la téléportation de l'étage.
- **La base** gagne : la messagerie (7.1), les liens d'amitié (deux joueurs, une saison ; lus
  par eux seuls, `B-09` ; effacés avec la saison et avec le compte, `B-13`, `C-09` ; suivis par
  `transferer`), et une lecture « une attaque attend-elle contre ce joueur ? », appuyée sur un
  index (`B-12`).
- **Les ordres nouveaux** : `moveCell` (une case), `teleport` (la sorte, et près de qui quand
  on a le choix), `unfriend`. Chacun a son schéma strict (`B-02`), son palier dans la table de
  déblocage (`B-23`), et rejoué, il ne change rien (`B-05`).

## 12. Avec les autres tâches

- **R-139 (la fin de saison)** : le nom et le code (ADR 0028), l'entrée dans la saison
  suivante, et la messagerie si elle la construit la première (7.1). Cette tâche attend le
  nom et le code pour l'ami (10.1).
- **R-140 (l'alliance)** : entrer dans une alliance, la quitter, les 24 h sans alliance, le
  chef. Cette tâche se branche sur « le joueur entre dans une alliance » pour donner la
  téléportation près du chef, et sur « le joueur quitte son alliance » pour la retirer. Elle ne
  change aucune de ces règles.
- **R-142 (la triche)** : la sanction qui fait redescendre jusqu'à la première zone (ADR 0043).
  Elle remet la case propre à zéro ; la zone la plus haute récompensée ne baisse pas.

## 13. Questions au propriétaire

Ce que ses réponses ne disent pas encore. Une question à la fois, en français simple, en citant
ce qui est décidé.

1. **Le chef qui change de zone après coup.** Vous avez dit : « Ils ne commencent que lorsqu'il
   peut officiellement se déplacer, avant le tp n'est pas valide. Pareil quand un chef
   d'alliance change de zone ». Si les 3 jours ont déjà commencé et que le chef remonte,
   le temps qui reste s'arrête-t-il jusqu'à ce que le joueur le rejoigne ?
2. **Le monde de l'ami est plein.** Vous avez dit « Obligatoirement dans le même monde ». S'il
   n'y a plus de place dans ce monde, que fait-on : le joueur entre dans un autre monde sans
   son ami, ou il attend qu'une place se libère ?
3. **Les endroits plus riches.** Vous avez dit que le déplacement « permet d'accéder à des
   zones plus riches ». Nous proposons des « eaux riches » : dans chaque zone, quelques grands
   secteurs où les gisements sont plus chargés, montrés sur la carte, qui changent de place
   chaque semaine. Cela vous va-t-il ?
4. **Ne plus être amis.** Suffit-il que l'un des deux le dise ?
5. **Les chiffres proposés**, à valider ensemble : traverser sa zone coûte environ six heures
   de production et dure environ six heures ; deux amis arrivent entre 25 et 60 cases l'un de
   l'autre ; un joueur peut être donné comme ami par 4 joueurs au plus.

Les autres propositions (le stock à la place du bouton « Coffres », les coordonnées en « E » et
« N », la messagerie partagée, la fiche de la montée qui propose aussitôt de s'installer près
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

1. **Les coordonnées sur la carte** (8) — `interface-senior`. Fichiers :
   `packages/client/src/ui/WorldView.tsx` (ou un composant à part), `src/game/` (la forme
   « 12 E · 40 N », testée), `packages/data/src/i18n/fr` et `en`. Terminé quand : la case de
   la cellule, de chaque élément touché, les graduations et « Aller à » sont là au palier 6 et
   absents avant ; captures.
2. **Le stock, son point rouge et l'effet** (4, 5) — `interface-senior`. Fichiers :
   `packages/data/src/unlocks.ts` (l'élément `stock`), un composant `StockSheet`, le module du
   stockage local (clé `o27.stockSeen.v1`), `App.tsx` (le bouton remplace « Coffres »,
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
   avec R-139 (7.1). Terminé quand : test serveur (un message à la réception, un le lendemain,
   un le surlendemain, jamais deux fois, jamais après usage) ; « prévenu » ; le lien ouvre le
   stock ; purge et suppression du compte testées ; captures.
6. **L'ami et le coin « amis »** (10) — `backend-senior`, puis `interface-senior`. Attend le
   nom et le code (R-139) et les réponses aux questions 2 et 4. Terminé quand : test SQL (même
   monde, distance, 4 au plus, lien effacé avec la saison et le compte) ; confirmation en deux
   temps ; captures.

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
