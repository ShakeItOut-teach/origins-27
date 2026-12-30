# La fin de saison : fermeture, podium, médailles, saison suivante — conception (proposition)

Date : 2026-11-30 · État : **proposition ; le propriétaire a répondu aux 16 questions
le 01/12/2026 (ADR 0026 à 0037), puis aux points restants le 02/12/2026 (ADR 0042 à 0045) et le 03/12/2026 (ADR 0051 à 0053), qui l'emportent sur ce document là où ils diffèrent.** Tâche R-139 du plan
`docs/plans/2026-11-29-mise-aux-regles.md`. Mise à jour du 03/12/2026 : la fin de saison se
construit en parallèle (ADR 0053, section 2), par étapes (partie 14 ; le découpage est une
proposition, pas de lui) ; les parties 3 à 7, 11 (ses tables de l'étape A), 14 et 15 sont
réécrites pour l'étape A, « la saison se ferme », avec les décisions des ADR 0023 à 0053 ; les
parties 8 à 10 décrivent les étapes suivantes et n'ont pas été remises à jour (là où elles
diffèrent d'un ADR, l'ADR l'emporte). Le propriétaire a répondu le 03/12/2026 aux deux questions
de l'étape A (ADR 0056, partie 12 bis) ; celle du changement d'heure reste à lui faire confirmer
avant mars 2027. Ce qui est entre guillemets
et attribué au propriétaire est copié de l'ADR cité ; tout le reste est une proposition ou une
lecture, et c'est dit à chaque fois. Les questions à lui poser sont regroupées en partie 12.
Un texte du jeu qui existe est cité avec sa clé (`museum.aquatic`) ; un texte d'écran entre
guillemets sans clé (« Le podium se compte », « Entrer dans la saison II »…) est un texte
nouveau proposé, à écrire dans `data` en français et en anglais.

Relevé de départ : ce que faisait l'ancien jeu (branche `archive/brouillon-v1`) et ce qui existe
dans le nouveau, fait par `memoire-ancien-jeu` le 30/11/2026 ; chaque fait repris ici a été relu
dans le code de cette branche.

## 1. Ce que le propriétaire a décidé

Mot pour mot, avec l'ADR qui le garde.

- **La fermeture et le podium** (ADR 0023, décision 1) : « Fermeture du server le jour 28.
  Podium des meilleurs joueurs, alliances, apex et choix réalisés. »
- **Le moment** (ADR 0024, décision 2) : « après le jour 27 ». _Lecture retenue par l'ADR, à
  confirmer :_ le serveur ferme au minuit qui clôt le jour 27.
- **La semaine d'après** (ADR 0024, décision 3) : « Oui il peut encore l'ouvrir pendant une
  semaine et parler avec son alliance ».
- **Le podium de tout le serveur** (ADR 0024, décision 4) : « le podium est celui de la saison,
  de tout le server ».
- **Les choix réalisés** (ADR 0024, décision 5) : « Qu'est ce qui à fait que c'est devenu un
  trex ou d'un velociraptor ». _Lecture, à confirmer :_ le podium montre, pour chaque
  organisme, les choix du joueur qui l'ont mené à sa forme finale.
- **Le rythme** (ADR 0024, décision 6) : « on peut dire tous les mois un nouveau server lance
  une saison ». Première réponse, à confirmer (« on peut dire »).
- **Deux classements, une médaille, une apparence** (ADR 0025, premier message) : « donc
  classement du server + un classement saison. Le joueur se voit attribuer une médaille
  d'honneur avec en récompense un skin de cellule gold qui se voit sur la map et sur sa
  cellule. argent pour le second, bronze pour le troisième. » _Lecture, à confirmer :_ « Le
  joueur » est le premier.
- **Après la semaine** (ADR 0025, deuxième message) : « Il peut y avoir un récap des temps
  forts de la saison, des plus gros tops et destructions ou anéantissements et ça passe en
  boucle sur la map. rien de plus ». Première réponse, à confirmer (« Il peut y avoir ») ;
  _lecture, à confirmer :_ « rien de plus » veut dire que le joueur n'y fait plus rien
  d'autre, et que la discussion se ferme.
- **La saison suivante** (ADR 0025, troisième message) : « Un lien d'inscription est
  directement proposé aux joueurs pour la deuxième saison, possibilité de jouer entre amis et
  donc se regrouper après avoir rejoint une alliance dans une même zone. Il y a déjà dans les
  fonctions la possibilité de se téléporter quand on rentre dans une alliance ? auprès du chef
  par exemple ». La dernière phrase est une question ; la réponse (ADR 0025) est non.
- **Les mondes** (ADR 0023, décision 5) : « Pour l'instant deux mondes ne peuvent et ne
  pourront jamais communiquer. » Un monde a 500 places (ADR 0018, D2 ; ADR 0022).
- **Pas de hasard dans un affrontement.** Pour les combats, décision du 26/11/2026, gardée par
  la règle `B-25` ; pour les chasses, ADR 0018, D1 (29/11/2026). Rien de ce qui suit ne tire
  au sort : chaque égalité a un ordre fixe.
- **Les données d'une saison finie** (ADR 0020) : espionnages, renforts, prises, votes,
  guerres et vitrines, « Oui, 30 jours après » la fin de la saison, comme les combats
  (ADR 0018, D3). Effacer des données de joueurs demande son accord écrit.

Ce que le jeu promet déjà au joueur, et que cette conception doit tenir :

- `apex.text` : « Aucune forme aquatique ne gagne : pour finir la saison, votre lignée doit
  sortir des eaux. Elle le peut depuis la zone éclairée, avec un Noyau de niveau {n}. »
- `museum.text` : « À la fin de la saison, votre espèce entre au Muséum, telle qu’elle est ce
  jour-là. » (La phrase « Les planches sont gardées avec votre partie » est retirée le 14/12/2026 :
  elle disait comment c’est rangé, la rubrique des planches le montre ; ADR 0100, point 8.)
- `tuto.Museum.know` (le tuto « Le Muséum », qui remplace la fiche du guide depuis le
  07/12/2026) : « En fin de saison, votre espèce y entre telle qu’elle est. Vos planches
  restent. »
- `ranking.power.text` : « La cellule et ses troupes, ensemble. C’est ce classement qui fixe
  votre ligue. »
- `docs/CONCEPT.md` : « La victoire, c'est sortir de l'eau. » et « On repart de zéro à la
  saison suivante, avec ce souvenir. »

## 2. Ce qui existe aujourd'hui (relu dans le code)

- **La durée** : `SEASON_DAYS = 27` (`packages/data/src/ids.ts:77`). Le jour de saison est
  `floor((maintenant − début) / 24 h) + 1` (`seasonDay`, `packages/core/src/unlock.ts:9`).
  Le « minuit » du jeu tombe donc à l'heure du début de la saison, pas à 0 h à l'horloge.
- **Le début** : une ligne de `saisons (id, debut, graine)`. La première a été écrite par
  `now()` quand la première migration a tourné (`supabase/migrations/20261123000001_socle.sql:90`) :
  l'heure exacte n'est pas dans le dépôt ; elle a été lue en ligne le 03/12/2026 (partie 4.1).
- **Après le jour 27, avant la tâche A1** : `inSeason` (`packages/core/src/advance.ts`) ne
  programmait plus rien après `début + 27 × 24 h` (ni quêtes du jour, ni ligue, ni attaque de
  rival simulé), mais la production, les chantiers, les naissances et les expéditions
  continuaient, et le serveur acceptait les ordres : `handleOrder` et `handleState`
  (`packages/server/src/service.ts`) ne refusaient qu'avant le début de la saison
  (`status: "closed"`). **Depuis la tâche A1** : `advance` s'arrête à `F`, un ordre après `F`
  répond `closed`, aucune partie neuve n'est créée et aucun combat n'est joué après `F`.
- **Le serveur ne connaît qu'une saison** : la dernière commencée (`latestSeason`,
  `packages/server/src/season.ts`). Il n'a pas d'état « saison fermée ».
- **La planche du Muséum** (`museumPlate`, `packages/core/src/museum.ts:30`) : saison, nom,
  cousin, rang, total, ligue, lignée et place APEX, grande crise traversée. Elle est réécrite à
  chaque visite (`describeVisit`, `packages/server/src/community.ts:76` ; table `planches`,
  clé `(joueur, saison)`, `saison` = début en millisecondes, sans lien avec `saisons`) : après
  le jour 27, elle pouvait encore changer. **Depuis la tâche A2** : une visite après `F`
  n'écrit plus la planche (`describeVisit` donne `null`) ; seule la clôture l'écrit, depuis la
  partie figée à `F` (partie 4.3, point 3). Elle ne change donc plus après `F`.
- **Les classements** : six (`RANKING_IDS`, `packages/data/src/ids.ts:379`), calculés sur les
  500 places du monde du joueur, humains et organismes simulés mêlés (`ranking`,
  `packages/core/src/power.ts`). Aucun classement de toute la saison.
- **La lignée APEX** : `apexLineage` (`packages/core/src/apex.ts:51`) prend la famille de gènes
  la plus forte, nuancée par la seconde (table `LINEAGES`, neuf lignées). Le compte par
  famille vient des mutations choisies (`familyGenes`, `packages/core/src/genes.ts:11`), et la
  liste des mutations garde l'ordre des choix (`apply.ts:172`). La sortie des eaux est
  `state.apex = { endsAt, place }`.
- **Les combats entre humains** : table `attaques`, avec `resultat` (`DuelSummary`,
  `packages/core/src/versus.ts:303` : forces, cellules perdues de chaque côté, butin) et
  `detail` (`Battle` : chaque camp, ses troupes, `lossPercent`). Un camp perd au plus
  `maxLossPercent` (90) de ses cellules (`BALANCE.rivals.combat`).
- **La discussion d'alliance** : `ecrire_message`, `lire_messages`, `signaler_message`, avec
  sa limite par minute et la limite de débit du chemin `discussion` (`RATE_LIMITS`). Elle lit
  la saison en cours du serveur et le monde par `monde_de`.
- **Les places** : table `places`, **`joueur` est la clé primaire** ; `prendre_place` réécrit
  la ligne (`on conflict (joueur) do update`) quand le joueur prend une place dans une autre
  saison (`20261130000005_un_monde_de_500_places.sql`). `etats_joueur` a aussi `joueur` pour
  clé : une seule partie par compte.
- **Se déplacer** : `migrate` monte d'une zone, payant. Depuis, on peut aussi changer de case dans sa zone
  (`moveCell`) et redescendre d'une zone (`descend`, ADR 0243).
  La case d'un joueur se déduit de sa place et de sa zone (`cellIn`, `ocean.ts:140`).
- **Rien** : ni podium, ni médaille, ni apparence gagnée, ni récapitulatif, ni lien vers la
  saison suivante.

## 3. Le calendrier

Mise à jour du 03/12/2026 (étape A, partie 14) : le calendrier proposé ici le 30/11/2026 est
remplacé par les décisions du propriétaire.

- **Le rythme** (ADR 0026, réponse 3) : « 1er jour du mois = début saison. Puis 27 jours pleins
  plus tard elle se termine. Saison suivante le 1er du mois prochain. »
- **L'heure** (ADR 0027, « L'heure d'ouverture ») : « 8h » ; c'est l'heure de Paris (ADR 0028,
  « L'heure » : « oui »). Une saison ouvre le 1er à 8 h et ferme le 28 à 8 h, heure de Paris.
- **La semaine d'après** (ADR 0027) : elle reste entière, « meme après le début d'une
  nouvelle ».
- **Aucune vraie saison n'est en cours** (ADR 0026, réponse 1) : « on commencera le server quand
  on sera prêt ». La première vraie saison ouvrira « Dans l'idée debut janvier » (ADR 0053,
  section 1 ; lecture, à confirmer : début janvier 2027, une intention qui peut bouger, donc
  le 1er janvier 2027 à 8 h si le rythme du 1er du mois s'applique).

`F` est l'instant de la fermeture.

| Quand                       | Ce qui se passe                                                                                        |
| --------------------------- | ------------------------------------------------------------------------------------------------------ |
| Le 1er, 8 h                 | La saison ouvre (étape B : comment la ligne de la saison est écrite).                                  |
| Jour 27                     | Le compte à rebours dit l'heure exacte de la fermeture (proposition).                                  |
| `F`, le 28 à 8 h            | Tout s'arrête. Chaque partie est figée à `F`, le classement est compté, le podium s'affiche.           |
| `F` à `F` + 7 jours         | La semaine : on voit sa cellule figée, sa planche, ses rangs et le podium, on parle avec son alliance. |
| `F` + 7 jours               | La discussion se ferme ; ne reste que le récapitulatif en boucle (étape B).                            |
| Le 1er du mois suivant, 8 h | La saison suivante ouvre (étape B).                                                                    |

**Le changement d'heure** (question A1 de la partie 12 bis). Décidé (ADR 0028, « L'heure ») :
la saison ferme le 28 à 8 h, heure de Paris, et l'heure suit le passage à l'heure d'été et
d'hiver. Le moteur compte la saison en jours de 24 h (`seasonDay`) : `F = début + 27 × 24 h`.
Les deux donnent le même instant tant qu'aucun changement d'heure ne tombe entre l'ouverture et
la fermeture : c'est le cas de la saison de test en cours (du 23/11 au 20/12/2026) et des
saisons de janvier et février 2027. La première saison touchée est celle de mars 2027 (heure
d'été le dimanche 28 mars 2027 à 2 h) : avec des jours de 24 h, elle fermerait à 9 h. L'étape A
construit `F = début + 27 × 24 h` ; rien de contraire à l'ADR 0028 n'est mis en ligne pour une
saison touchée tant qu'un ADR nouveau n'a pas gardé la réponse du propriétaire à la question
A1. L'écran dit toujours l'heure exacte. Sa réponse du 03/12/2026 (ADR 0056, section 3) :
« On peut se fier à l'horaire des gens et de leur localisation. S'ils sont aux states ils
auront quand même un 8h de dodo, plus sain comme jeu ». Elle ne choisit aucun des deux choix
proposés ; l'ADR en garde deux lectures, à lui faire confirmer avant la saison de mars 2027.
D'ici là, rien ne change.

## 4. La fermeture

### 4.1 L'heure

`F = saisons.debut + SEASON_DAYS × 24 h`, le même instant pour tous les mondes de la saison
(proposition, construite à l'étape A). Le moteur le calcule (`seasonEndOf` et `seasonEndsAt`, dans
`packages/core/src/unlock.ts` ; `seasonOver`, dans `museum.ts`, s'en sert) ; le serveur, le
client et les robots lisent la même fonction. La saison en cours
n'est pas une vraie saison (partie 3) : elle a commencé le 23/11/2026 à l'heure où la première
migration a tourné, et ferme 27 jours plus tard, le 20/12/2026, à la même heure. La tâche 1 a écrit
dans le plan une fourchette tirée des heures de la CI : le 20/12/2026 entre 20 h 59 et 21 h 10,
heure de Paris. **Lu en ligne le 03/12/2026** dans la partie de test, rouverte avec l'accord du
propriétaire (ADR 0056, section 1) : `seasonStart` = 1795464623278, soit le 23/11/2026 à
20 h 10 min 23 s UTC. La saison ferme donc le **20/12/2026 à 21 h 10 min 23 s, heure de
Paris**, et le propriétaire la laisse fermer (ADR 0056, section 2 : « La laisser fermer »). L'écran ne dit jamais
« minuit » : il dit l'heure.

### 4.2 Ce qui s'arrête

Proposition, construite à l'étape A (tâche 1).

- **Le moteur** : une partie n'avance jamais au-delà de `F`. `advance` s'arrête à `F` quelle que
  soit l'heure demandée, pour le serveur, l'écran et les robots. La production, les chantiers,
  les naissances, les expéditions, les chasses, la recherche et la sortie des eaux s'arrêtent à
  `F`, là où elles en sont. Ce qui n'est pas fini ne l'est pas : une sortie des eaux qui arrive
  après `F` ne compte pas. Une partie avancée à `F`, puis à `F` + 1 an, est identique.
- **Les ordres** : refusés à partir de `F`, avec le code existant `closed` (règle `B-15`, liste
  fermée). Aucun code nouveau. Un ordre déjà traité avant `F` et renvoyé ensuite rend sa
  première réponse (`B-05`).
- **Un nouveau venu après `F`** : le serveur ne crée pas de partie dans une saison fermée ; il
  répond `closed`. Entrer dans la saison suivante est l'étape B.
- **Les combats entre humains** : une attaque dont le combat tombe à `F` ou avant est réglée
  comme aujourd'hui. Une attaque ou des renforts encore en route à `F` ne combattent jamais :
  les troupes restent « en sortie » dans la partie figée, et la puissance les compte
  (`ranking.troops.text` : « Toutes vos cellules filles, à la maison comme en sortie. »).
  Personne ne perd de troupes à cause de la fermeture. Leur ligne reste dans la file des
  attaques sans être jouée. Elle doit partir avec les combats, 30 jours après la fin (ADR 0018,
  D3) : cette purge est décidée mais pas encore construite (R-12).
- **Les votes et les guerres** passent par des ordres : refusés aussi.
- **La discussion d'alliance** ne change pas à l'étape A : elle reste ouverte comme aujourd'hui.
  La fermer à `F` + 7 jours est l'étape B (la semaine de discussion de l'ADR 0053, section 2 : proposition, pas de lui).
- **Les vitrines** : la dernière écriture est celle de la partie figée à `F`.

Le coût reste borné (`B-22`) : s'arrêter à `F` rend le rattrapage plus court, jamais plus long
(`packages/core/src/budget.test.ts`, « un an après la fin de la saison »).

### 4.3 Figer toutes les parties, même celles qui dorment

Un joueur qui n'est pas revenu depuis trois jours doit être classé avec ce qu'il aurait eu à
`F`, pas avec sa dernière visite : « un joueur qui dort ne doit pas tout perdre » (principe du
rôle `equilibrage`, `.claude/agents/equilibrage.md`). Proposition, construite à l'étape A
(tâches A2 et A4). **Chaque étape travaille dans un seul monde, ou sur un nombre fixe de
lignes** : aucune requête d'un joueur ne coûte selon le nombre de joueurs ni le nombre de
mondes (`B-12`, `B-14`).

1. **Une table `fins_de_saison`** : une ligne par joueur et par saison — saison, joueur, monde,
   place, la partie figée à `F` (l'état sérialisé, avec son numéro de version), le résultat de
   la saison calculé par le moteur (scores des six classements, sortie des eaux et son jour,
   lignée, familles de gènes, mutations dans l'ordre, zone, niveau du Noyau, troupes tuées,
   bannière, nom de l'espèce), la clé de classement calculée par le moteur, le rang dans son
   monde et dans la saison. Tant que la ligne est gardée, les versions suivantes de
   `deserializeState` relisent son état (`B-20`) ; un exemple figé d'une ligne est gardé dans
   les tests. Elle est effacée avec le compte du joueur et suit `transferer` (`C-09`, R-106).
2. **Une table `clotures_monde`** : une ligne par monde et par saison, qui dit si la file de ce
   monde est prête et si ce monde est compté. Aucun compteur n'y est tenu à chaque lot : les
   mesures comptent les lignes de `fins_de_saison` quand on les lit (partie 13), pour qu'aucune
   ligne ne devienne un passage obligé que tous les lots verrouillent tour à tour.
3. **Figer par lots**, dans la fonction du serveur (le moteur est en TypeScript). Chaque requête
   reçue après `F` (état, ordre, podium) prend d'abord un lot, **dans le monde du joueur**.
   Depuis la tâche A2, ce sont la visite (`/etat`) et l'ordre (`/ordre`), et depuis la tâche A4
   la lecture du podium (`/podium`) ; les autres chemins n'en prennent pas. Après son lot, chacune
   fait un pas de la clôture (points 4 à 7) : compter un monde, faire avancer le podium, ou
   numéroter un lot de rangs ; au plus deux appels de plus à la base :
   - quand le monde du joueur est déjà compté, le lot est pris dans le premier monde pas encore
     compté (point 6) : un monde où personne ne revient avance quand même, grâce aux joueurs des
     autres mondes ;
   - la première fois, la file de ce monde est remplie : une ligne par place de ce monde qui a
     une partie, au plus la taille d'un monde (500, `data`) ; une place dont la partie n'a
     jamais été créée n'a rien à figer ;
   - les lignes du lot sont prises sans attendre celles qu'un autre traite
     (`for update skip locked`, `B-28`), dans l'ordre croissant des joueurs (`B-29`), et
     réservées un moment ;
   - le serveur avance chaque partie à `F` avec la foule de ce monde, calcule son résultat, sa
     vitrine et sa planche, puis écrit tout le lot en un seul appel : la partie (avec son
     numéro de version, `B-06`), sa ligne de `fins_de_saison`, sa vitrine et sa planche (aucune
     planche pour une partie sans récolte). Une partie dont la version a bougé entre-temps est
     reprise au lot suivant. L'écriture verrouille la partie avant sa ligne de
     `fins_de_saison`, dans le même ordre que `transferer` (`B-29`). Si la foule de ce monde ne peut pas être lue, le lot n'est pas
     écrit : une partie figée seule au monde aurait un faux rang ; il reste réservé, puis il est
     repris ;
   - une ligne qui échoue plusieurs fois est mise de côté (`B-28`) : elle ne bloque pas les
     autres et ne compte pas dans le podium ; la mesure la montre ;
   - la taille du lot, le nombre d'essais et la durée de réservation sont des données (`data`).
     Une panne du lot ne fait jamais échouer la requête du joueur : elle est écrite au journal du
     serveur et la requête continue. Un combat dû fait de même (`settleFirst`,
     `packages/server/src/service.ts`), sauf si la foule est illisible et que le joueur y prend part :
     sa requête est refusée et sera refaite (ADR 0015). Le nombre d'appels à la base reste fixe et petit.
4. **Compter un monde.** Quand toutes les parties d'un monde sont figées (ou mises de côté), la
   requête suivante qui travaille dans ce monde le compte : celle d'un de ses joueurs, ou celle
   d'un joueur d'un autre monde déjà compté (point 3). Elle lit ses lignes (au plus la taille d'un monde) ; le moteur
   calcule le rang de chacun dans son monde, les trois premières bannières de ce monde, le
   premier de ce monde dans chacune des cinq autres catégories, et, pour chaque lignée sortie
   des eaux, son compte et son APEX dans ce monde (le plus puissant, ADR 0056). Le tout est écrit en un appel, dans des lignes de travail de ce monde
   (au plus 3 bannières, 5 premiers, 9 lignées), chacune avec sa clé de classement.
5. **Le podium de la saison se lit par index.** Le moteur fabrique chaque clé (partie 6.2 pour
   les joueurs, partie 7 pour les bannières et les catégories) ; la base ne fait que trier par
   cette clé, qu'elle ne sait pas fabriquer (`B-03`). Les trois premiers joueurs, l'APEX de
   chaque lignée, les trois premières bannières et le premier de chaque catégorie de la saison
   sont les premières lignes d'un index trié par clé : leur lecture coûte le même prix avec un
   monde ou mille. Le compte des lignées de la saison est tenu par lignée (9 lignes), augmenté
   une fois par monde compté.
6. **Le podium est prêt** quand chaque monde de la saison, du monde 1 au monde `monde_ouvert`
   de `saisons`, est compté. **Un monde qui n'a plus aucune place** (tous ses joueurs ont
   supprimé leur compte, et leurs places sont parties avec, section 9 de
   `supabase/tests/acces.sql`) n'a rien à
   figer : il compte comme compté, sans quoi le podium attendrait pour toujours. La ligne de la
   saison de `podiums` garde le premier monde pas encore compté ; une requête le regarde et
   avance d'au plus un nombre fixe de mondes (`data`) : une écriture par monde, jamais par lot.
   Quand il dépasse `monde_ouvert`, le podium est copié une fois dans `podiums` (une ligne par
   saison, partie 11). Les lignes de travail des mondes et le compte des lignées sont effacés
   30 jours après la fin, par lots, avec les parties figées (point 10) : les effacer d'un coup
   coûterait selon le nombre de mondes (`B-14`).
   **Les verrous (`B-29`)** : un monde compté verrouille toujours dans le même ordre : d'abord la
   ligne de la saison de `podiums`, puis la ligne de ce monde dans `clotures_monde` (qui dit
   qu'il est compté), puis ses parties figées par joueur croissant (pour écrire leur rang dans
   le monde), puis les 9 compteurs de lignées de la saison (point 5) dans l'ordre de leur
   identifiant. Les lignes de travail du monde lui-même (point 4) ne sont écrites que par
   lui. Deux mondes comptés en même temps passent donc l'un après l'autre, sans
   s'attendre en croix. **Personne n'attend la ligne de la saison (`B-14`)** : un podium prêt
   ou un monde déjà compté se voit sans verrou, et la requête rend la main sans rien écrire ;
   sinon la ligne de la saison est prise en `skip locked` : occupée, la requête n'attend pas,
   ne fait rien, et une requête suivante reprendra. Une visite n'attend donc jamais selon le
   nombre de mondes actifs.
7. **Le rang dans la saison ne commence qu'une fois le podium prêt** (point 6) : avant, un monde
   compté plus tard glisserait ses joueurs au milieu de rangs déjà écrits, et les rangs seraient
   faux ou en double. Ce sont pourtant eux qui donnent les médailles du top 50 (ADR 0027,
   réponse 5). Il se compte alors par lots, dans l'ordre de la clé : chaque lot reprend où le
   précédent s'est arrêté et numérote un nombre fixe de lignes. Un seul lot à la fois (les
   autres requêtes ne l'attendent pas : `skip locked`) ; ses lignes sont verrouillées par joueur
   croissant (`B-29`). Jusque-là, le joueur voit déjà son rang
   dans son monde et ses résultats, et l'écran dit que son rang dans la saison se compte
   (proposition, pas de lui).
8. **Sans appel planifié à l'étape A** (proposition) : c'est l'écran de fermeture qui fait
   avancer la clôture. Tant que le podium se compte, il le redemande à intervalle régulier, et
   chaque demande fige un lot de son monde, ou du premier monde pas encore compté. Un monde dont
   aucun joueur ne revient est figé puis compté grâce aux requêtes des autres mondes (points 3
   et 4) ; si plus personne ne vient du tout, la clôture
   attend : **un filet reste à construire**, l'appel planifié (`pg_cron` et `pg_net`, une dépendance
   nouvelle avec son ADR, règle `C-07`), qui vient avec R-12 ; d'ici là, la mesure « parties à
   figer » le montre. Tant que les vraies saisons n'ont qu'un monde, chaque joueur qui revient
   fait avancer la clôture de tous.
9. Tant que ce n'est pas fini, l'écran de fermeture montre déjà les résultats du joueur et dit
   « Le podium se compte » ; il n'invente aucun chiffre provisoire.
10. **L'effacement** (accord écrit du propriétaire, ADR 0027, question 16 : « oui ») : les
    lignes de `fins_de_saison` et de `clotures_monde` d'une saison sont effacées 30 jours après
    sa fin, par lots. Ce n'est pas un appel planifié : les visites (`/etat`) le lancent après leur
    réponse, au plus une fois par heure et par instance du serveur, que la saison en cours soit
    fermée ou non (sinon une saison ne serait effacée qu'à la clôture d'une suivante, parfois
    plus de 30 jours après). La durée, la taille d'un lot et la période sont des données
    (`data`). Une saison assez vieille pour être effacée n'est plus figée : le serveur ne prend
    plus de lot 30 jours après `F`, et la base refuse d'en remplir la file (elle reçoit la même
    date que l'effacement) ; sans cela, la requête suivante remettrait la saison effacée dans la
    file. La ligne d'un monde dans `clotures_monde` part quand plus aucune partie figée de sa
    saison ne reste. La
    partie du joueur dans `etats_joueur` n'est pas touchée à l'étape A (elle n'est remplacée
    qu'à l'entrée dans la saison suivante, étape B), ni sa planche, ni le podium.

### 4.4 Ce qui reste permis pendant la semaine

Décision (ADR 0024, décision 3) : « Oui il peut encore l'ouvrir pendant une semaine et parler
avec son alliance ». Proposition pour l'écran, construite à l'étape A (tâche 6) :

- **Voir sa cellule** : la partie figée, dessinée comme en jeu, avec ses niveaux, sans aucun
  bouton d'action. Les ordres n'existent plus à l'écran : la fermeture n'est pas un palier,
  c'est `seasonOver` (moteur) qui la dit ; `src/game/unlock.ts` en tient compte (`F-03`).
- **Voir sa planche** (Muséum), ses rangs dans son monde et dans la saison, sa ligue finale,
  et la grande crise traversée s'il l'a traversée (`museum.survivor` : « Survivant : {name} »)
  — ce que l'ancien jeu donnait à chacun dans sa fenêtre de fin, même au 400e.
- **Voir le podium** (partie 7).
- **Parler avec son alliance** : la discussion reste ouverte comme en saison (partie 4.2).
- **Voir l'océan de son monde, figé à `F`**, et **entrer dans la saison suivante** : étape B.

## 5. Ce qui est figé à la fermeture

Proposition. Écrit une fois, à `F`, et ne change plus :

- **La partie** : figée à `F` (partie 4.2), gardée dans `fins_de_saison` jusqu'à 30 jours après
  la fin (partie 4.3).
- **La planche du Muséum** : écrite par la clôture depuis la partie figée ; une visite après `F`
  ne la réécrit plus. Ses champs ne changent pas à l'étape A. La médaille et le rang dans la
  saison y entrent à l'étape B, avec les médailles (lisibles par l'ancien client, `C-16`).
- **La lignée et ce qui l'explique** : la famille la plus forte et la seconde, avec leur nombre
  de gènes ; c'est ce que lit `apexLineage`. Si la sortie des eaux n'est pas finie à `F`, le
  résultat dit « restée dans l’eau » (`museum.aquatic`) et montre quand même la lignée que
  « Vos gènes dessinent » (`apex.lineage`).
- **Les choix** (accordés par le propriétaire, ADR 0026, réponse 2 : « Oui ») : la lignée, les
  deux familles de gènes les plus fortes avec leur nombre de gènes, les mutations dans l'ordre
  où elles ont été choisies, la zone atteinte, le niveau du Noyau et le jour de la sortie des
  eaux.
- **Les rangs** : dans son monde et dans la saison.

## 6. Les deux classements, et ce qui classe

### 6.1 Les deux classements

Décision (ADR 0026, réponse 8 : « Oui ») :

1. **Le classement de son monde** (500 places), celui d'aujourd'hui, avec ses six catégories,
   visible pendant toute la saison.
2. **Le classement de toute la saison**, tous mondes confondus, humains seulement, montré à la
   fermeture : c'est le podium (ADR 0024, décision 4 : « le podium est celui de la saison, de
   tout le server »).

Voir un classement n'est pas communiquer : aucun joueur ne touche un autre monde (ADR 0023,
décision 5). Tant qu'un seul monde est ouvert, les deux ne diffèrent que par les organismes
simulés.

### 6.2 Ce qui classe les joueurs

Décision (ADR 0026, réponse 13 : « Oui ») : d'abord ceux qui sont sortis des eaux avant la
fermeture, puis la puissance. Seuls les humains sont classés : un organisme simulé ne reçoit
pas de médaille. Dans l'ordre :

1. **Sortis des eaux avant `F` d'abord.** Le jeu le promet : « Aucune forme aquatique ne
   gagne » (`apex.text`).
2. **Puis la puissance à `F`** (`power` : cellule et troupes), troupes en sortie comprises.
3. **À égalité** (proposition) : le score de cellule (`cell`), puis la place prise le plus tôt
   dans la saison (`places.pris_le`), puis le numéro du monde et celui de la place. Pas de
   tirage : deux joueurs n'ont jamais le même rang.

Le moteur fabrique de ces quatre critères une clé de classement ; la base ne fait que trier
par cette clé (partie 4.3).

**Les médailles** (ADR 0027, réponse 5) : les 50 premiers de ce classement reçoivent une
médaille avec leur rang écrit dessus. L'étape A compte et garde le rang de chacun ; la médaille
elle-même, son dessin « génétique » et les cellules or, argent et bronze sont l'étape B.

Les cinq autres catégories (cellule, troupes, pillards, défense, duels) ont chacune leur
premier sur la page du podium, nommé, sans médaille (proposition) : l'ancien jeu avait cinq
façons d'être premier, le nouveau en a six, un podium à une colonne les écraserait.

Mesure de départ (partie 13) : les robots au rythme humain sortent tous des eaux le jour 22 ;
la règle 1 ne trie donc que les joueurs qui ont lâché la course, et la puissance départage les
autres, de peu ; deux robots peuvent finir à la même puissance exacte, d'où la règle 3.

## 7. Le podium

Une page d'atlas (« Planche », titre en capitales, double filet), lisible au téléphone.
Construite à l'étape A (tâches 5 et 6).

- **Les joueurs** : les trois premiers de la saison (6.2). Pour chacun : le nom de son
  espèce, son rang, son monde (« Monde 2 »), sa bannière, la figure de sa lignée
  (`/apex/<lignée>.webp`, une gravure depuis l'ADR 0065), et ses choix réalisés (partie 5). Le nom choisi existe,
  sans code (ADR 0228) : le podium le montre, ajouté à la lecture ; il garde le nom de l'espèce.
- **Les choix réalisés** : une ligne qui dit pourquoi, puis le détail. Exemple pour un
  Dromaéosaure : « Prédation, 5 gènes ; puis Mobilité, 3 gènes → Dromaéosaure. » En dessous,
  les mutations dans l'ordre où le joueur les a choisies, chacune avec le pictogramme de sa
  famille ; la zone, le Noyau, le jour de sortie des eaux. Les noms viennent de `data`
  (`lineage.<id>.name`, `family.<id>.name`, `mutation.<id>.name`).
- **Les alliances** (proposition) : les trois premières bannières de la saison. Une bannière se
  compte dans son monde (« Abysses, monde 1 ») : deux mondes ne partagent rien. Ce qui les
  classe : la puissance à `F` de leurs membres humains, additionnée ; à égalité, le plus de
  membres, puis le numéro du monde, puis l'ordre des bannières. Les organismes simulés ne
  comptent pas. Pour chacune : son nom, son monde, son nombre d'humains, la lignée la plus
  fréquente chez ses membres. Les alliances créées par les joueurs (R-140) s'y ajouteront
  quand elles existeront. Leurs membres recevront une mention sur leur planche (ADR 0027,
  réponse 10 : « oui ») à l'étape B, avec les médailles.
- **L'APEX** (ADR 0027, réponse 12 ; ADR 0028, « Le podium APEX » : « oui » ; ADR 0056,
  section 4 : « Un par lignée ») : « un récap des APEX les plus puissants découverts et quel
  joueur l'avait ». **Un APEX par lignée** : pour chaque lignée sortie des eaux avant `F`, le
  joueur le plus puissant à la fermeture ; pour chacun : son espèce et sa lignée, le jour où il
  est sorti des eaux, les troupes qu'il a tuées (montrées, sans compter pour le rang). _Lecture,
  à confirmer_ (ADR 0056) : les lignées sont montrées dans l'ordre de la puissance de leur
  APEX, départagées sans hasard par la clé de la partie 6.2 ; une lignée que personne n'a fait
  sortir des eaux n'a pas de place. _Lecture, à confirmer_ (question A2) : les
  troupes tuées sont les cellules adverses détruites dans les combats entre humains, que le
  jeu compte déjà (`duelPoints`) ; les proies, prédateurs et organismes simulés tués ne sont
  pas comptés aujourd'hui. Cela corrige le « Fait » de l'ADR 0027 (réponse 12 : « le jeu ne
  compte pas aujourd'hui les troupes tuées sur toute une saison ») : les cellules détruites
  dans les combats entre humains sont comptées, sur toute la saison. Sous le podium (proposition), le compte des lignées qui ont pris
  pied sur la terre ferme cette saison (« 12 Tyrannosaures, 7 Ptérosaures… »).
- **Le joueur lui-même**, en bas, toujours : son rang dans la saison et dans son monde, sa
  ligue, ses choix. Celui qui n'est pas sur le podium voit sa place.

**Le podium APEX et celui des joueurs** (question A2, tranchée le 03/12/2026). Classés tous
ensemble par la puissance, les trois APEX auraient été les trois mêmes joueurs que le podium
des joueurs, puisque les sortis des eaux passent devant (6.2). À la question, le propriétaire a
choisi « Un par lignée » (ADR 0056, section 4) : le podium APEX montre le plus puissant de
chaque lignée (au plus neuf, table `LINEAGES`), et l'étape A le construit ainsi (tâche A4).

## 8. La médaille d'honneur et l'apparence

Étape B (partie 14). Écrite le 30/11/2026, pas remise à jour : les ADR 0026 (réponse 5), 0027
(réponses 5 et 11), 0031 et 0032 l'emportent (médailles du top 50 avec leur rang ; cellules or,
argent et bronze pour toute la saison suivante ; hors de la boutique, ADR 0035).

### 8.1 Qui reçoit quoi

Propositions sur les questions 4, 5 et 10 :

- Le premier du classement de la saison (6.2) reçoit la **médaille d'honneur d'or** et
  l'**apparence dorée** ; le deuxième, la médaille et l'apparence d'**argent** ; le troisième,
  celles de **bronze**.
- Les alliances et l'APEX ne reçoivent pas de médaille : leurs trois premiers ont une
  **mention** gravée sur la planche de chaque membre (« Abysses, 1re alliance de la saison » ;
  « 2e à sortir des eaux de la saison »). Une seule médaille par saison et par métal garde sa
  valeur.
- Une médaille est au joueur pour toujours : elle se voit sur sa planche, dans son Muséum, et
  sur le podium de la saison.

### 8.2 L'apparence

« un skin de cellule gold qui se voit sur la map et sur sa cellule ». Proposition, dans la
charte Atlas (`docs/identite/charte.md`) et la règle `F-14` :

- **Sur sa cellule** : le trait de la membrane et son lavis prennent le métal (or : la
  gomme-gutte de la planche noire, `--plate-gamboge`, déjà la teinte de « Récompenser » ;
  argent et bronze : deux jetons nouveaux, à ajouter à la charte et à `tokens.css`, sur
  captures, avec l'accord du propriétaire). Une petite médaille gravée, au chiffre romain
  (I, II, III), est accrochée au bord de la planche comme les étiquettes de niveau.
- **Ce qui ne change pas** : la forme de la cellule, ses organites, leurs médaillons et leurs
  étiquettes de niveau, la lisibilité des alliés et ennemis (cernes bleu, blanc, rouge). Rien
  ne brille : ni halo, ni dégradé, ni scintillement (charte, parties 2 et 7). La médaille dit
  son rang par le chiffre, pas par la couleur seule (charte, partie 10).
- **Sur la carte** : l'organisme garde sa teinte et son cerne ; la même petite médaille est
  posée à côté, jamais dessus.
- **Aucune force** : l'apparence ne change aucun chiffre du jeu (précaution du projet, ADR
  0025, à confirmer avec lui).
- **Qui la voit, combien de temps** (question 11, proposition) : tous les joueurs de son monde,
  pendant toute la saison suivante où il joue ; ensuite elle s'en va, la médaille reste. Les
  autres mondes ne la voient pas : rien ne passe d'un monde à l'autre.

Côté technique (proposition) : la médaille vit dans une table `medailles`, hors des tables de
saison ; à la création de sa partie de la saison suivante, le serveur la donne au moteur, la
partie la garde, et la vitrine gagne un champ `medal` (I, II, III ou rien), ajouté à la liste
fermée de ce que les autres voient (`B-18`) et lisible par l'ancien client (`C-16`).

## 9. La saison suivante

### 9.1 Le lien d'inscription

Propositions sur les questions 7 et 15 :

- **Dès `F`**, l'écran de fermeture a un seul bouton principal : « Entrer dans la saison II ».
  Il reste là pendant la semaine, puis sous le récapitulatif. On n'est jamais emmené de
  soi-même : le joueur clique.
- Pas d'e-mail pour l'instant : seulement dans le jeu.
- Entrer crée la partie de la saison suivante : une place dans le monde ouvert de cette saison
  (`prendre_place`), une partie neuve au palier 0, la médaille portée. La saison finie reste
  visible depuis un onglet « Saison I » tant que dure sa semaine.

### 9.2 Les places et les parties

Proposition technique, pour `backend-senior` (un ADR la fixera) :

- **`places`** prend la clé `(joueur, saison)` : une ligne par saison jouée. Aujourd'hui
  `joueur` seul est la clé et la ligne est réécrite : un joueur entré dans la saison 2 perdrait
  le monde de sa saison 1, alors que la discussion de la semaine et sa vitrine figée en ont
  besoin (`monde_de` retomberait sur le monde 1). `prendre_place`, `monde_de` et `transferer`
  changent dans la même migration ; les lignes d'une saison finie partent 30 jours après sa
  fin, avec les autres tables de saison.
- **`etats_joueur`** garde une partie par compte : celle de la saison en cours. La partie
  finie vit dans `fins_de_saison`. Le serveur reconnaît une partie d'une saison finie à sa
  date de début, et ne la fait plus avancer.
- **La ligne de la saison suivante** dans `saisons` est écrite à l'avance par la clôture :
  début = `F` (la durée vient de `data`, aucun chiffre dans le SQL, règle `B-03`), une graine
  nouvelle écrite dans la ligne.

### 9.3 Jouer entre amis

« se regrouper après avoir rejoint une alliance dans une même zone ». Le jeu ne le permet pas
aujourd'hui. Propositions (question 15), deux pièces :

1. **Le même monde** : le lien d'inscription d'un joueur peut être partagé ; un ami qui entre
   par ce lien est placé dans le même monde que lui s'il y reste de la place. Sans effet tant
   qu'un seul monde est ouvert ; c'est le point 7 laissé ouvert par l'ADR 0022.
2. **Se rapprocher de son alliance** — une mécanique nouvelle, qui demande une règle du moteur
   (ordre nouveau, position gardée dans la partie) : décrite ici, construite par
   `backend-senior`. Inspirée de « Migrer ici » de l'ancien jeu (portée, coût par case,
   durée, cellules rentrées) :
   - **Quand** : une fois l'alliance rejointe (palier 9, jour 9), **une fois par saison**.
   - **Où** : une case d'eau libre de sa zone, à portée de renfort (`reinforcements.cells`,
     25 cases) d'un humain de sa bannière dans son monde, le chef par défaut. Une case, un
     organisme.
   - **Ce qu'elle coûte** : un prix par case parcourue et la durée d'un trajet d'attaque sur la
     même distance (même calcul de temps de trajet). Chiffres dans `data`, réglés pour une
     intention écrite en test des robots : « pour la portée la plus longue, un joueur appliqué
     au jour 9 paie environ une heure de sa production ».
   - **Ce qui l'empêche de servir à fuir** : refusée tant qu'une attaque le vise ou que ses
     propres cellules sont dehors ; pendant le trajet il reste attaquable, et une attaque vise
     un joueur (sa place), pas une case : partir ne l'évite pas. Elle ne peut que rapprocher
     d'un allié, jamais éloigner d'un ennemi choisi.
   - **Ce qui l'empêche de servir à s'entasser** : une fois par saison, une case libre, et un
     banc déjà borné à 20 humains par bannière (`benchHumans`).
   - Pas de hasard, pas de téléportation gratuite.

## 10. Après la semaine : le récapitulatif des temps forts

« des plus gros tops et destructions ou anéantissements et ça passe en boucle sur la map ».
Propositions (question 14), toutes mesurées dans ce que la base garde :

- **Une destruction** : un combat entre humains réglé (`attaques.etat = 'resolue'`, `fought`).
  Sa taille : les cellules détruites des deux côtés,
  `attackerLost + defenderLost + helpersLost` (`resultat`).
- **Un anéantissement** : une destruction où un camp perd la plus grande part possible de ses
  cellules (`detail.attacker.lossPercent` ou `detail.defender.lossPercent` au moins égal à
  `BALANCE.rivals.combat.maxLossPercent`, aujourd'hui 90 %). Le moteur laisse toujours des
  survivants : c'est la pire défaite que les règles permettent.
- **Les tops** de la saison, chacun avec ses deux espèces, leurs places et le jour :
  le plus gros butin en une attaque (`loot`) ; la plus grande bataille
  (`attackerForce + defenderForce`) ; les trois plus grandes destructions ; les trois plus
  grands anéantissements ; la première sortie des eaux ; l'espèce qui a détruit le plus de
  cellules sur toute la saison (`duelPoints`, un temps fort à part des destructions, qui
  comptent un seul combat) ; puis le podium. Dix lignes au plus par saison.
- **La carte** : l'océan de la saison finie, redessiné depuis sa graine (le même pour tous ses
  mondes). Chaque temps fort est une scène de quelques secondes : les deux places marquées, un
  trait de l'une à l'autre, une légende « Fig. 3. — … ». La boucle se termine sur le podium.
  « Réduire les animations » montre les scènes une à une, sans mouvement.
- **Quand et combien de temps** : calculé à `F` + 7 jours, dans une table `temps_forts` (dix
  lignes au plus par saison, partie 11), avant l'effacement des combats 30 jours après la fin. Visible
  à la place du jeu de la saison finie dès la fin de la semaine, puis pour toujours dans le
  Muséum, avec les planches des saisons passées (texte existant `museum.kept` : « Planches des
  saisons passées »).
- Chaque ligne garde le joueur, effacé avec son compte (`on delete set null`) : l'espèce d'un
  compte supprimé devient « une espèce disparue » (`C-09`).

## 11. Ce que le joueur garde, ce qui suit son compte, ce qui s'efface

| Donnée                              | Où (proposé)                    | Durée (proposée)                                     | Suit le compte relié à un e-mail (R-106) |
| ----------------------------------- | ------------------------------- | ---------------------------------------------------- | ---------------------------------------- |
| Planche du Muséum                   | `planches` (existe)             | toujours (comme aujourd'hui)                         | oui                                      |
| Médaille                            | `medailles` (nouvelle)          | toujours                                             | oui                                      |
| Apparence de métal                  | la partie de la saison suivante | la saison suivante                                   | oui (avec la partie)                     |
| Partie figée, rangs, choix          | `fins_de_saison` (nouvelle)     | 30 jours après la fin de la saison (question 16)     | oui                                      |
| Place dans un monde                 | `places` (clé changée)          | 30 jours après la fin de la saison (question 16)     | oui (existe)                             |
| Podium de la saison                 | `podiums` (nouvelle)            | toujours ; aucun identifiant de joueur               | sans objet                               |
| Temps forts                         | `temps_forts` (nouvelle)        | toujours ; le lien au joueur s'efface avec le compte | oui                                      |
| Combats, vitrines, votes, guerres … | tables existantes               | 30 jours après la fin (ADR 0018, 0020)               | R-106                                    |

- Rien d'autre ne passe d'une saison à l'autre : ressources, troupes, alliance, ligue
  repartent de zéro (CONCEPT : « On repart de zéro à la saison suivante, avec ce souvenir. »).
- Un compte supprimé : tout ce qui est à lui part ; il reste sur le podium et les temps forts
  le nom de l'espèce (fabriqué par le jeu, pas écrit par le joueur), sans lien avec lui (`C-09`).
- `planches.saison` est le début en millisecondes, sans clé vers `saisons` : la planche survit à
  l'effacement des tables de saison. `medailles`, `podiums` et `temps_forts` suivent la même
  règle : aucune cascade depuis `saisons`.
- **Comment chaque table nouvelle tient `B-13`** (« sa règle de purge ou d'archivage écrite
  dans la migration qui la crée, et testée ») ; mise à jour du 03/12/2026 pour les tables de
  l'étape A (partie 4.3) :
  - `fins_de_saison` et les lignes de `places` d'une saison finie : une ligne par joueur et par
    saison, elles grandissent avec le nombre de joueurs. **Purge** 30 jours après la fin de la
    saison, acceptée par écrit (ADR 0027, question 16 : « oui »). `fins_de_saison` est aussi
    effacée avec le compte du joueur et suit `transferer` dès l'étape A ; `places` change à
    l'étape B.
  - `clotures_monde` : une ligne par monde et par saison, **purgée avec `fins_de_saison`**.
  - Les lignes de travail de chaque monde (`podium_lignes` : au plus 3 bannières, 5 premiers de
    catégorie et 9 APEX par monde) et le compte des lignées de la saison (`podium_lignees`,
    9 lignes, et jamais plus de 50 lues pour le podium) grandissent avec le nombre de mondes : **purgées avec `fins_de_saison`**, 30 jours
    après la fin, par lots (tâche A4 : les effacer d'un coup quand le podium est prêt coûterait
    selon le nombre de mondes). Elles ne gardent aucun identifiant de joueur.
  - `podiums` (le podium de la saison) : **archive bornée**, une ligne par saison (au plus
    3 joueurs, 9 APEX (un par lignée), 3 alliances, 5 premiers de catégorie et 9 lignées), quel que soit le
    nombre de joueurs ou de mondes. Elle ne garde aucun identifiant de joueur : le nom de
    l'espèce, le monde, la place, la bannière et les choix. Rien n'y est donc à effacer avec un
    compte ; le joueur s'y reconnaît par sa ligne de `fins_de_saison`, tant qu'elle existe.
  - `medailles` (étape B) : **archive bornée**, 50 lignes au plus par saison (le top 50, ADR
    0027, réponse 5).
  - `temps_forts` : **archive bornée**, 10 lignes au plus par saison (partie 10).
  - Avec une saison par mois, ces trois archives ajoutent au plus 61 lignes par saison, environ
    730 lignes par an, en tout. La migration écrit ce plafond par saison (`avancer_podium`
    refuse plus de 10 lignes d'une sorte et plus de 10 joueurs), et les tests vérifient qu'une
    clôture n'écrit jamais plus que lui (moteur : un monde n'écrit jamais plus de lignes que le
    podium n'en lit ; base : une ligne de `podiums` par saison, 99 places refusées).
- `transferer` déplace chaque table nouvelle (R-106) ; le test de suppression du compte les
  couvre (`C-09`).
- Un médaillé sans e-mail perd tout s'il perd son appareil : l'écran de fermeture lui propose
  de relier son compte à un e-mail pour garder sa médaille.

## 12. Questions au propriétaire

Chacune a une proposition. Répondre « oui » suffit ; sinon, corriger.

**À confirmer**

1. **L'heure de fermeture.** La saison 1 se ferme le 20/12/2026 à la même heure qu'elle a
   commencé le 23/11 (c'est le « minuit » du jeu). Cette heure n'est pas encore connue : elle
   sera lue dans la base, et elle peut tomber la nuit. L'écran affichera l'heure exacte. On la
   garde, même si elle tombe la nuit ? (Sinon, la saison 1 serait un peu allongée ou
   raccourcie.)
2. **Les choix réalisés.** Sous chaque organisme du podium : sa lignée (par exemple
   Dromaéosaure), sa famille de gènes la plus forte et la seconde avec leur nombre de gènes,
   ses mutations dans l'ordre où il les a choisies, la zone atteinte, le niveau de son Noyau
   et le jour où il est sorti des eaux. Oui ?
3. **Le rythme.** La saison suivante s'ouvre dès la fermeture : saison 2 le 20/12/2026, puis
   une nouvelle saison tous les 27 jours (à peu près un mois). Oui ? Ou une date fixe chaque
   mois (quelques jours sans jeu entre deux saisons) ?
4. **La médaille d'honneur.** « Le joueur » qui la reçoit est le premier du classement de la
   saison. Oui ?
5. **Le 2e et le 3e.** Le 2e reçoit une médaille d'argent et une apparence argentée, le 3e une
   médaille de bronze et une apparence bronze. Oui ? Ou la médaille seulement ?
6. **Après la semaine.** Le jeu de la saison finie ne montre plus que le récapitulatif en
   boucle, et la discussion d'alliance se ferme. Oui ?
7. **Le lien.** On entre dans la saison suivante seulement en cliquant sur le lien (un bouton
   dans le jeu, pas d'e-mail pour l'instant). Oui ?

**À préciser**

8. **Les deux classements, et quand ils se voient.** (1) Celui de votre monde de 500, visible
   pendant toute la saison, comme aujourd'hui ; (2) celui de toute la saison, tous mondes
   ensemble, montré à la fermeture (c'est le podium). Le montrer aussi pendant la saison
   pourra venir plus tard, si vous le voulez. Oui ? Ou vouliez-vous dire un classement qui
   dure de saison en saison ?
9. **Quel classement donne les médailles.** Celui de toute la saison. Oui ?
10. **Alliances et APEX.** Pas de médaille pour eux : une mention sur la planche de chaque
    membre (« 1re alliance de la saison », « 2e à sortir des eaux »). Oui ?
11. **L'apparence.** Tous les joueurs de son monde la voient, sur la carte et sur sa cellule,
    pendant toute la saison suivante ; ensuite elle s'en va, la médaille reste pour toujours.
    Les joueurs des autres mondes ne la voient pas. Elle ne donne aucune force. Oui ?
12. **Le podium APEX.** Les premiers sortis des eaux, comptés par jour d'arrivée, puis
    départagés par la puissance, pour que personne n'ait à veiller la nuit. Oui ?
13. **Ce qui classe les joueurs.** D'abord ceux qui sont sortis des eaux avant la fermeture
    (« Aucune forme aquatique ne gagne »), puis la puissance (cellule et troupes). Oui ?
14. **Le récapitulatif.** Sur la carte de la saison finie ; les « tops » sont : le plus gros
    butin en une attaque, la plus grande bataille, les trois combats qui ont détruit le plus
    de cellules, les trois anéantissements les plus grands (un camp qui perd presque tout),
    la première sortie des eaux, l'espèce qui a détruit le plus de cellules sur toute la
    saison, puis le podium. Visible pour toujours dans le Muséum. Oui ?
15. **Jouer entre amis.** Le lien est proposé dès la fermeture. Un ami qui entre par votre lien
    va dans votre monde s'il y a de la place. Après avoir rejoint une alliance (jour 9), on
    peut une fois par saison s'installer près d'un allié (le chef par défaut), en payant et en
    voyageant, jamais pendant une attaque. Oui ?
16. **Effacer la cellule figée.** C'est un effacement nouveau : l'ADR 0018 (D3) dit que les
    parties, les comptes et le Muséum ne sont jamais effacés par les purges. Voici exactement
    ce qui se passerait :
    - **À la fermeture**, une copie figée de la partie de chaque joueur est faite (sa cellule
      telle qu'elle est à la fermeture, ses rangs, ses choix).
    - **Quand il entre dans la saison suivante**, sa partie de la saison finie est remplacée
      par sa partie neuve (une seule partie par compte). Il ne reste alors de la saison finie
      que la copie figée.
    - **30 jours après la fin de la saison**, la copie figée et sa place dans le monde sont
      effacées, comme les combats. Cela recommence à la fin de chaque saison : la partie de la
      saison suivante sera à son tour figée, puis effacée 30 jours après sa fin.
    - **Un joueur qui ne revient pas** : sa partie reste dans la base et n'avance plus (§9.2) ;
      elle n'est pas effacée. Seules sa copie figée et sa place le sont.
    - **Gardés pour toujours**, et seulement eux : son compte, sa planche du Muséum, sa
      médaille, le podium et le récapitulatif.

    Oui ?

## 12 bis. Questions de l'étape A (03/12/2026)

Les réponses des ADR 0026 à 0053 tranchaient ce que l'étape A construit, sauf deux points. Le
propriétaire a répondu le 03/12/2026 (ADR 0056) : A2 est tranchée ; A1 reste ouverte, sans
effet avant la saison de mars 2027.

- **A1. Le changement d'heure.** Décidé : « 8h » (ADR 0027), heure de Paris (ADR 0028 : à la
  question « Les 8 h sont-elles l'heure de Paris », réponse « oui »). Le jeu compte des jours de
  24 h : une saison qui traverse le passage à l'heure d'été (la première : mars 2027) fermerait
  le 28 à 9 h, au lieu de 8 h. Rien ne change pour la saison de test en cours ni pour celles de
  janvier et février 2027. Proposition, pas de lui : pour ces saisons-là, raccourcir le dernier
  jour d'une heure, pour fermer à 8 h comme décidé (et l'allonger d'une heure quand une saison
  traverse le passage à l'heure d'hiver). Autre choix : garder des jours de 24 h et fermer à
  9 h (ou 7 h) ces mois-là. **Sa réponse** (ADR 0056, section 3) : « On peut se fier à
  l'horaire des gens et de leur localisation. S'ils sont aux states ils auront quand même un
  8h de dodo, plus sain comme jeu ». Elle ne choisit aucun des deux ; deux lectures sont dans
  l'ADR, à lui faire confirmer avant mars 2027.
- **A2. Le podium APEX.** À la question « Le podium APEX se classe-t-il par la puissance, avec
  les troupes tuées affichées à côté ? », il a répondu « oui » (ADR 0028). Comme les joueurs
  sortis des eaux passent devant les autres (ADR 0026, réponse 13), les trois APEX sont alors
  les trois mêmes joueurs que le podium des joueurs, présentés autrement. Proposition, pas de
  lui : le plus puissant de chaque lignée (Tyrannosaure, Dromaéosaure…). **Sa réponse** (ADR
  0056, section 4) : « Un par lignée ». L'étape A construit donc un APEX par lignée (partie 7,
  tâche A4). Et pour les troupes tuées : les cellules adverses détruites
  dans les combats entre joueurs, que le jeu compte déjà (`duelPoints`) ; les proies et les
  organismes simulés tués ne sont pas comptés.

## 13. Mesures

**Mesure de départ** (robots, 30/11/2026, `simulateHuman` de `packages/bots/src/human.ts`,
saison entière de 27 jours, graines 1 à 8, graine du monde 27). « Dix » : 10 connexions de
5 min par jour, 2 attaques par jour ; « trois » : 3 connexions de 5 min, 1 attaque ;
« agressif » : 10 connexions de 5 min, 6 attaques ; « absent » (03/12/2026, tâche A3) : comme
« dix » jusqu'au jour 24, puis plus aucune connexion les trois derniers jours. Deux séries : la place dans l'océan
(`slot`) égale à la graine, puis la place 4 pour toutes les graines. La puissance est
`totalPower`, lue à la fin du jour 27, une minute avant `F` ; le rang est parmi les 500 places
du monde, organismes simulés compris. Le script et la commande pour la rejouer sont dans
`docs/equilibrage/journal.md` (entrée du 30/11/2026), avec chaque partie.

| Profil   | Place   | Zone éclairée | Sortie des eaux | Puissance au jour 27 | Rang au jour 27 |
| -------- | ------- | ------------- | --------------- | -------------------- | --------------- |
| dix      | graine  | jour 18 (8/8) | jour 22 (8/8)   | 38 832 à 48 347      | 3 à 6           |
| trois    | graine  | jour 18 (8/8) | jour 22 (8/8)   | 24 272 à 43 602      | 4 à 41          |
| agressif | graine  | jour 18 (8/8) | jour 22 (8/8)   | 39 882 à 44 172      | 3 à 5           |
| dix      | place 4 | jour 18 (8/8) | jour 22 (8/8)   | 39 877 à 44 607      | 3 à 5           |
| trois    | place 4 | jour 18 (8/8) | jour 22 (8/8)   | 30 845 à 38 267      | 6 à 16          |
| agressif | place 4 | jour 18 (8/8) | jour 22 (8/8)   | 38 735 à 43 705      | 4 à 6           |
| absent   | graine  | jour 18 (8/8) | jour 22 (8/8)   | 25 122 à 34 932      | 8 à 35          |
| absent   | place 4 | jour 18 (8/8) | jour 22 (8/8)   | 29 692 à 33 625      | 11 à 20         |

Ce que cela dit :

- Tous sortent des eaux le même jour : un podium APEX par jour d'arrivée ne les départagerait
  pas (la puissance classe, dans chaque lignée : partie 7, ADR 0056), et la règle « sortis des
  eaux d'abord » (6.2) ne trie que ceux qui ont lâché la course.
- La puissance ne sépare les joueurs que de peu. À place égale (place 4), les robots qui
  viennent dix fois par jour finissent devant ceux qui viennent trois fois (39 877 au moins
  contre 38 267 au plus). Mais quand la place change avec la graine, les écarts se recouvrent :
  un robot « trois » (43 602) passe devant quatre des huit robots « dix ». Entre robots d'un
  même profil, le plus fort a de 11 % à 25 % de puissance de plus que le plus faible, et 80 %
  pour « trois » quand la place change (24 272 à 43 602). La place reçue à l'arrivée pèse donc
  autant que l'assiduité, ce qui est à suivre sur les vrais joueurs (mesure « écart de puissance »
  ci-dessous).
- **Des égalités exactes existent** : à la place 4, deux robots « agressif » finissent tous
  deux à 40 485, et deux autres à 39 882. Les règles de départage (6.2) ne sont donc pas
  théoriques.
- Les organismes simulés les plus ambitieux restent devant : d'où un podium d'humains
  seulement.
- **Le joueur absent les trois derniers jours ne perd pas tout** (tâche A3, 03/12/2026) : sa
  partie avance seule jusqu'à `F`, et sa puissance figée à `F` est celle de la fin du jour 27.
  Il perd de 3 à 15 % de sa puissance du jour 24, et de 4 à 12 rangs : seule son armée baisse,
  de 19 à 56 cellules filles perdues en repoussant 4 à 6 attaques, sans attaque perdue ni faim
  pendant l'absence (la cellule ne perd aucun niveau). Il finit derrière les robots « dix »
  de même graine et de même place, et le plus souvent derrière les robots « trois » aussi :
  devant eux dans 4 parties sur 16, à égalité dans 1. Le détail et le script pour rejouer sont
  dans `docs/equilibrage/journal.md`, entrée du 03/12/2026.

Une première version de ce tableau, non publiée, donnait d'autres chiffres : la place y
était `graine × 37 modulo 500`, sans que ce soit écrit. Elle est remplacée par celle-ci, qui se
rejoue.

**Intentions écrites en tests** (proposition) :

- à `F`, une partie ne bouge plus, quelle que soit l'heure de la visite ;
- un joueur absent les trois derniers jours est classé comme s'il avait été figé à `F` ;
- le classement ne dépend jamais du hasard, et l'heure d'inscription ne départage que deux
  joueurs à égalité de puissance et de score de cellule ;
- se rapprocher de son alliance coûte environ une heure de production d'un joueur appliqué au
  jour 9 pour la portée la plus longue.

**Mesures de l'étape A** (proposition, règle `C-17`, sans donnée personnelle) : les parties à
figer, figées et mises de côté se comptent dans `fins_de_saison` quand on les lit, sans
compteur tenu à chaque lot (partie 4.3) ; `clotures_monde` garde l'heure où la file de chaque
monde est prête et celle où il est compté (donc les minutes pour tout figer). Les ordres
refusés `closed` après `F` sont comptés avec les autres refus, par `noter_refus` avec le code
`closed` (`packages/server/src/play.ts`, tâche A1 ; test `router.test.ts`, « après la
fermeture »). Le
reste de la liste ci-dessous suit chaque étape.

**Mesures en ligne** (règle `C-17`, sans donnée personnelle, sur l'écran du gardien) :

- la clôture : parties à figer, parties figées, minutes pour tout figer, parties mises de côté ;
  ordres refusés `closed` après `F` ;
- la semaine : joueurs revenus chaque jour, ouvertures du podium, messages et signalements de
  la discussion par jour ;
- le passage : part des joueurs de la saison finie entrés dans la suivante, jour par jour ;
  temps entre `F` et l'entrée ; nouveaux venus de la saison suivante ; entrées par le lien d'un
  ami ;
- les médailles : médaillés revenus dans la saison suivante ;
- le récapitulatif : ouvertures, et jusqu'où il est regardé ;
- le classement : écart de puissance entre le 1er et le dernier humain, sorties des eaux par
  jour, lignées sur la terre ferme ;
- le regroupement : déplacements, distance moyenne, attaques subies dans les 24 h avant et
  après.

## 14. Découpage en tâches

**Les étapes** (03/12/2026). Décision (ADR 0053, section 2) : « On va essayer en parallèle »,
pour la première vraie saison visée « Dans l'idée debut janvier » (ADR 0053, section 1). Le
découpage ci-dessous est celui de l'ADR 0053 : **une proposition, pas de lui** ; qu'il l'accepte
est une lecture, à confirmer.

| Étape | Ce qu'elle livre (ADR 0053, section 2)                                                                                         | Tâches ci-dessous                     | Quand (proposition)                                    |
| ----- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------- | ------------------------------------------------------ |
| A     | **La saison se ferme** : fermeture, parties figées, classement, podium, écran de fermeture                                     | 1, 3, 4, 5, 6                         | commencée le 03/12/2026                                |
| B     | **La saison suivante** : une place par saison, lien d'inscription, semaine de discussion, médaille et apparence, récapitulatif | 2, 7, 8, 9, 10, 11, 12                | après A, dont elle a besoin                            |
| C     | **La vie d'alliance** : rangs, vice-chefs, chef inactif, vote, groupement caché                                                | —                                     | avec l'arbre d'alliance, R-140                         |
| D     | **Le stock et les téléportations**                                                                                             | une tâche R-141, à créer dans le plan | commencée le 03/12/2026, une autre session             |
| E     | **La lutte contre la triche**                                                                                                  | une tâche R-142, à créer dans le plan | commencée le 03/12/2026, une autre session             |
| F     | **La boutique**                                                                                                                | —                                     | après le lancement en réel (ADR 0036 : « oui et oui ») |

La tâche 11 (ce qui suit le compte) commence dès l'étape A pour les tables que celle-ci crée :
`fins_de_saison` est effacée avec le compte et suit `transferer` (`C-09`, R-106).

**Ce que l'étape A livre, tâche par tâche** (proposition ; mise à jour des tâches 1, 3, 4, 5
et 6 ci-dessous) :

- **A1 — Le moteur et le serveur s'arrêtent à `F`** (tâche 1). `seasonEndsAt` ; `advance` ne
  dépasse jamais `F` ; ordres refusés `closed` après `F`, sauf un ordre déjà traité qui se
  rejoue ; aucune partie neuve après `F` ; aucun combat entre humains après `F`. Terminé
  quand : test du moteur, une partie avancée à `F` puis à `F + 1 an` est identique ; tests du
  serveur, un ordre après `F` répond `closed`, une visite après `F` rend la partie figée, un
  combat dû après `F` n'est pas joué ; l'heure de `F` de la saison en cours est lue en ligne et
  écrite dans le plan.
- **A2 — Figer toutes les parties par lots** (tâche 3, partie 4.3). Migration nouvelle
  (`fins_de_saison`, `clotures_monde`, prise du lot dans un monde, écriture du lot,
  effacement à 30 jours, effacement avec le compte, `transferer`),
  `packages/core` (résultat de la saison d'une partie), `packages/server` (lots), `data`
  (taille du lot, essais, réservation, délai d'effacement, taille d'un lot d'effacement,
  période de l'effacement), `supabase/tests/acces.sql`.
  Terminé quand : tests du serveur, une partie absente est figée à `F`, une panne du lot ne
  fait pas échouer la requête du joueur, la planche ne change plus après `F`, l'effacement est
  lancé après la réponse au plus une fois par période et par instance et sa panne ne touche pas
  le joueur, un lot dont la foule n'a pas pu être lue n'est pas écrit, plus aucun lot 30 jours
  après `F` ; test SQL, des
  parties de deux mondes figées par lots, prises sans attente et par joueur croissant, une
  ligne qui échoue mise de côté sans bloquer les autres, l'effacement à 30 jours par index, une
  saison effacée jamais remise dans la file ; la section 9
  de `supabase/tests/acces.sql` (suppression du compte) couvre `fins_de_saison`, et
  `transferer` la déplace ; un exemple figé d'une ligne de `fins_de_saison` est relu par
  `deserializeState`.
- **A3 — Le robot « absent »** (tâche 4), inchangée.
- **A4 — Le classement de la saison et le podium** (tâche 5, partie 4.3, points 4 à 7, et le lot pris dans le premier monde pas encore compté du point 3).
  `packages/core` (clés de classement, rangs et résultats d'un monde, dont l'APEX de chaque
  lignée, ADR 0056), migration (lignes de
  travail des mondes, `podiums`, rang dans la saison par lots), chemin `podium` et sa limite
  (`B-08`). Terminé quand : tests du moteur sur les règles de 6.2 et 7 (égalités comprises,
  aucun hasard ; un APEX par lignée, une lignée sans joueur sorti des eaux sans place) ; test SQL, podium de deux mondes lu par index, un monde sans partie compté comme compté, un
  monde dont aucun joueur ne revient figé puis compté par les seules requêtes d'un autre monde
  jusqu'au podium prêt, un monde compté une seule fois, une partie mise de côté qui n'arrête pas
  son monde, rang dans la saison compté par lots et seulement une fois le podium prêt, lignes
  de travail et compte des lignées effacés 30 jours après la fin et le podium gardé (`B-13`),
  `podiums` sans identifiant de joueur (`C-09`), plans par index (`B-12`) ; test du moteur,
  un monde n'écrit jamais plus de lignes que le podium n'en lit ; l'ordre des verrous (`B-29`)
  relu par le gardien, le test à deux sessions de `B-29` restant à construire ; tests du
  serveur du chemin `podium` ; la mesure de la clôture (parties à figer, figées, mises de côté, partie 13) se lit sur l'écran du gardien. Les médailles sont l'étape B.
- **A5 — L'écran de fermeture** (tâche 6). Terminé quand : au jour 27, le compte à rebours dit
  l'heure ; après `F`, plus aucun bouton d'action, la cellule figée, la planche, les rangs, le
  podium (dont l'APEX de chaque lignée, ADR 0056) et ses choix réalisés, « Le podium se compte » tant qu'il n'est pas prêt ; captures
  téléphone et ordinateur. L'onglet de la saison finie et le bouton « Entrer dans la saison
  II » sont l'étape B.
  _Construit le 03/12/2026 :_ dès `F`, l'écran de fermeture prend la place du jeu
  (`ui/SeasonGate.tsx`, `ui/ClosedSeason.tsx`). Il garde le compte, où se change la langue
  (ADR 0245), et la discussion de l'alliance (partie 4.4). Le magasin du jeu y tourne encore : la partie montrée est celle
  que le serveur a figée, et la visite est comptée. L'écran montre la cellule figée avec le
  niveau de chaque organite (des étiquettes à lire : ni la cellule ni ses organites ne se
  touchent), la planche (avec la ligue et la crise traversée), le podium, puis en bas la place
  du joueur : ses deux rangs, son espèce et ses choix réalisés. Il redemande le podium chaque
  minute tant que le podium ou un rang du joueur se compte
  (`SEASON_CLOSING.podiumPollSeconds`). Une panne se dit à l'écran ; l'attente double alors
  à chaque échec, jusqu'à dix minutes, et chaque joueur y ajoute de 0 à 30 secondes tirées de
  sa graine, sans hasard (`src/game/podium-poll.ts`) ; au retour du réseau, il redemande tout
  de suite (règle `F-04`). Sans serveur, il dit que le podium se lit en ligne. Écarts,
  propositions pas de lui :
  - le compte à rebours du jour 27 donne l'heure de l'appareil du joueur : c'est la « lecture 2 »
    de l'ADR 0056 (section 3), qui n'a pas encore de décision ; la fermeture reste le même
    instant pour tous ;
  - les mutations sont nommées avec leur famille en toutes lettres, faute de pictogramme de
    famille dessiné (à dessiner dans la charte, avec son accord) ;
  - les APEX sont rangés par puissance, puis cellule, puis monde, puis ordre des lignées, car le
    podium ne garde pas l'heure de prise de place qui départage la clé de la partie 6.2 ;
  - « un client trop ancien propose de recharger » (ancienne tâche 6) n'est pas fait : ce n'est
    pas un critère de A5 ;
  - la fermeture est tenue par la porte `SeasonGate` (`ui/SeasonGate.tsx`), pas par
    `src/game/unlock.ts` comme le dit la partie 4.4 : la table de déblocage dit ce qu'un palier
    montre, la porte dit si la saison est encore ouverte ; la cellule figée ne montre ses niveaux
    que si les emplacements étaient débloqués (`frozenLevels`).

**Vérifier en ligne.** La seule saison en ligne ferme le 20/12/2026 à 21 h 10 min 23 s, heure
de Paris (partie 4.1), et le propriétaire la laisse fermer (ADR 0056, section 2). Avant, la
partie de test en ligne ne peut montrer que ce qui précède `F` (le compte à rebours, rien de
cassé) ; la fermeture elle-même, le podium et l'écran se vérifient en ligne ce jour-là, sur
cette partie, et d'ici là par les tests du moteur, du serveur et de la base, et par l'écran
lancé en local avec une partie avancée après `F`.

Les tâches telles qu'écrites le 30/11/2026 :

Dans l'ordre. Les tâches 1 à 8 doivent être en ligne **avant la fermeture du 20/12/2026** si la
question 3 reçoit « oui » (la saison 2 s'ouvre à `F`) ; sinon la tâche 8 peut attendre la date
choisie. Chaque tâche : une branche, le test d'abord, `pnpm check`, le gardien, une
vérification sur la partie de test en ligne. Toute tâche qui touche l'écran donne des captures
téléphone et ordinateur. Une tâche qui change la forme de l'état sauvegardé tient `B-20` et
`C-16` : la version de l'état monte, un exemple figé de la nouvelle version est ajouté aux
tests, l'ancienne version se relit, et le client d'avant reste compatible (il ignore un champ
qu'il ne connaît pas, ou propose de recharger, sans jamais boucler).

1. **Le moteur et le serveur s'arrêtent à `F`** — `backend-senior`, avec `equilibrage`.
   Fichiers : `packages/core/src/museum.ts` (`seasonEndsAt`), `advance.ts`, `versus.ts`
   (annulation à `F`), `packages/server/src/service.ts`, `war.ts`, `packages/data/src/balance.ts`
   et `schema.ts` (durée de la semaine), l'ADR de la fin de saison. Terminé quand : test du
   moteur, une partie avancée à `F` puis à `F + 1 an` est identique ; test du serveur, un ordre
   après `F` répond `closed` ; une attaque dont le combat tombe après `F` est annulée sans
   perte ; l'heure de `F` de la saison 1 est lue et écrite dans le plan.
2. **Une place par joueur et par saison** — `backend-senior`. Avant les tâches 7 et 8.
   Fichiers : migration nouvelle (`places` à clé `(joueur, saison)`, `prendre_place`,
   `monde_de`, `transferer`), `supabase/tests/acces.sql`. Terminé quand : l'essai
   « ECHEC : le joueur n° 501 » reste vert (501 appels, le 501e dans un deuxième monde ; une place tenue est sautée ; un
   joueur qui a déjà sa place la retrouve) et `B-14` reste tenue ; test SQL nouveau, un joueur
   qui prend une place dans la saison 2 garde sa ligne de la saison 1, et `monde_de` rend le
   bon monde pour chacune ; `transferer` déplace toutes ses lignes ; le serveur d'avant marche
   encore pendant la mise en ligne (`B-11`, `C-16`).
3. **Figer toutes les parties par lots** — `backend-senior`. Fichiers : migration nouvelle
   (`fins_de_saison`, lot avec `skip locked`, purge), `packages/server/src/play.ts`,
   `community.ts` (la planche n'est plus réécrite après `F`), `supabase/tests/acces.sql`.
   Terminé quand : test SQL, 600 parties sur deux mondes figées par lots, verrouillées par
   identifiant croissant (`B-29`), une ligne illisible mise de côté sans bloquer les autres
   (`B-28`) ; une panne du lot ne fait pas échouer la requête du joueur ; la planche ne change
   plus après `F` ; un joueur absent est figé à `F` ; un exemple figé d'une ligne de
   `fins_de_saison` est relu par `deserializeState`, et le reste à chaque version suivante tant
   que ces lignes sont gardées (`B-20`).
4. **Le robot « absent » sur une saison entière** — `equilibrage`. Fichiers :
   `packages/bots/src/human.ts`, `human.test.ts`, `docs/equilibrage/journal.md`. Terminé
   quand : un profil qui ne vient plus les trois derniers jours est mesuré à côté des trois
   autres (partie 13), avec sa puissance à `F` et son rang.
5. **Le classement de la saison et le podium** — `backend-senior`, avec `equilibrage`.
   Fichiers : `packages/core/src/` (fichier nouveau : classement final, podiums, choix
   réalisés), migration (`podiums`, `medailles`, plafond de lignes par saison),
   `packages/data/src/limits.ts` (chemin `podium` et sa limite, `B-08`). Terminé quand : tests
   du moteur sur les règles de 6.2 et 7 (égalités comprises, aucun hasard) ; podium de deux
   mondes fusionné, podiums des mondes effacés ensuite ; médailles écrites une fois ; une
   clôture n'écrit jamais plus que le plafond par saison (`B-13`) ; tableau de mesure
   avant/après dans `docs/equilibrage/journal.md`.
6. **L'écran de fermeture** — `interface-senior`. Fichiers : `packages/client/src/ui/`
   (`SeasonSheets.tsx`, une page de podium, le mode lecture seule), `src/game/unlock.ts`,
   `packages/data/src/i18n/fr` et `en` (textes nouveaux). Terminé quand : au jour 27, le compte
   à rebours dit l'heure ; après `F`, plus aucun bouton d'action, la cellule figée, la planche,
   les rangs, le podium et ses choix réalisés, « Le podium se compte » tant qu'il n'est pas
   prêt ; un client trop ancien propose de recharger (`C-16`, `F-21`) ; captures.
7. **La discussion pendant la semaine** — `backend-senior`, puis `interface-senior`. Attend la
   tâche 2. Fichiers : `packages/server/src/chat.ts`, `router.ts`, migration (`ecrire_message`,
   `lire_messages` lisent le monde de la saison visée), `ChatPanel.tsx`. Terminé quand : test
   serveur, on écrit dans la discussion de sa saison finie jusqu'à `F + 7 jours`, plus après ;
   la limite par minute, la limite de débit et les signalements marchent comme en saison ; un
   joueur entré dans la saison suivante parle encore à son ancienne alliance pendant la
   semaine.
8. **Le lien et la saison suivante** — `backend-senior`, puis `interface-senior`. Attend la
   tâche 2. Fichiers : `packages/server/src/season.ts`, `service.ts`, `repositories.ts`,
   migration (ligne de la saison suivante), le bouton « Entrer dans la saison II », l'onglet de
   la saison finie. Terminé quand : test serveur, une partie de la saison finie n'avance plus
   et se lit ; entrer crée une partie neuve dans le monde ouvert de la saison suivante ; la
   saison finie reste lisible pendant la semaine ; un nouveau venu entre directement dans la
   saison ouverte.
9. **Médailles et apparence** — `interface-senior`, avec `backend-senior` (médaille gardée dans
   la partie neuve, champ de vitrine). Peut venir **pendant la semaine** : l'apparence ne se
   voit que dans la saison suivante, mais doit être en ligne avant que les médaillés y entrent
   (le même jour si la question 3 reçoit « oui » : à défaut, elle apparaît à leur visite
   suivante). Fichiers : `packages/core/src/player.ts` (forme de l'état), `vitrine.ts`,
   `packages/client/src/cell/draw.ts`, `OceanCanvas.tsx`, `plate.ts`, `theme/tokens.css`,
   `docs/identite/charte.md` et `jetons.json`. Terminé quand : la version de l'état monte, un
   exemple figé est ajouté, une partie de la version d'avant se relit sans médaille, le client
   d'avant affiche sans erreur une vitrine qui porte `medal` (`B-20`, `C-16`) ; test de la
   vitrine (le champ `medal` sort, rien d'autre de neuf, `B-18`) ; captures avant/après d'une
   cellule et de la carte, niveaux lisibles ; aucun chiffre du jeu ne change.
10. **Le récapitulatif des temps forts** — `backend-senior` (calcul, table `temps_forts`), puis
    `interface-senior` (la boucle sur la carte). Doit être en ligne **avant `F` + 7 jours**
    (27/12/2026 pour la saison 1), et calculé avant l'effacement des combats (`F` + 30 jours).
    Terminé quand : test SQL ou serveur sur des combats d'exemple (chaque top, une
    destruction, un anéantissement) ; dix lignes au plus par saison ; la boucle respecte
    « Réduire les animations » ; captures.
11. **Ce qui suit le compte, ce qui s'efface** — `backend-senior`. Avec R-106 et R-12 : les
    tables nouvelles suivent `transferer`, ont leur purge ou leur plafond (partie 11), et sont
    couvertes par le test de suppression du compte. Après la réponse à la question 16 ; avant
    `F` + 30 jours.
12. **Jouer entre amis** — `equilibrage` (règle et chiffres), `backend-senior` (ordre nouveau,
    position gardée dans la partie, lien d'ami), `interface-senior` (choisir l'allié et la
    case). Après le 20/12, avant le jour 9 de la saison 2. Terminé quand : test du moteur (une
    fois par saison, refus pendant une attaque, case libre, portée) ; la version de l'état
    monte, un exemple figé est ajouté, l'ancienne version se relit sans position propre, le
    client d'avant reste compatible (`B-20`, `C-16`) ; mesure des robots avant/après dans le
    journal d'équilibrage ; captures.

Chaque tâche ajoute sa mesure (partie 13) à l'écran du gardien.

## 15. Risques

- **Le délai** (mis à jour le 03/12/2026). L'échéance du 20/12/2026 est levée (ADR 0026,
  réponse 1) ; la première vraie saison est visée « Dans l'idée debut janvier » (ADR 0053). Les
  étapes A et B doivent être en ligne avant sa fermeture, et A avant son ouverture. Repli
  proposé : la tâche A1 seule suffit pour que rien ne bouge après `F`.
- **L'heure de `F`** (mis à jour le 03/12/2026). Une vraie saison ouvre le 1er à 8 h, heure de
  Paris (ADR 0027, 0028) ; l'écart d'une heure les mois de changement d'heure est la question
  A1 (partie 12 bis), à laquelle sa réponse (ADR 0056, section 3) laisse deux lectures à lui
  faire confirmer avant mars 2027. La saison de test en cours ferme à l'heure où la première migration a
  tourné, qui peut tomber la nuit : sans effet, aucun vrai joueur n'y joue (ADR 0026,
  réponse 1).
- **Une partie figée trop tard.** Si la clôture par lots s'arrête, le podium n'est pas compté.
  Le filet (appel planifié) et la mesure « parties à figer » le montrent ; un joueur absent
  reste classé avec ce qu'il aurait eu à `F`.
- **Les clients anciens.** Un joueur resté sur une ancienne version verrait encore des boutons
  et recevrait `closed`. La version qui sait fermer doit être en ligne quelques jours avant
  `F`, et un client qui ne comprend pas la réponse doit proposer de recharger, jamais boucler.
- **Changer la clé de `places`.** C'est la table qui tient la limite de 500 par monde : l'essai
  « ECHEC : le joueur n° 501 » de `supabase/tests/acces.sql` doit rester vert, compteur compris.
- **Plusieurs comptes pour une médaille.** Un joueur pourrait nourrir son compte principal avec
  d'autres comptes (pillages arrangés). Les garde-fous entre humains existent déjà (écart de
  puissance, trois attaques par jour contre une même cible, la moitié de la réserve par semaine
  au plus) ; la mesure de l'écart de puissance et des pillages par paire de joueurs le
  surveillera.
- **Un médaillé devenu une cible.** Il repart de zéro dans la saison suivante, avec une
  apparence que tous voient. La protection des débutants (pas d'attaque entre humains avant le
  palier 6) le couvre au début ; à surveiller.
- **La lecture de « server ».** Le propriétaire emploie « server » pour la saison et pour
  « classement du server » ; ses réponses aux questions 3, 8 et 9 (ADR 0026) ont tranché.
- **Se rapprocher de son alliance** change le jeu (les renforts portent à 25 cases) : c'est une
  mécanique nouvelle, réglée et mesurée par `equilibrage` avant de sortir, après la saison 1.
- **Effacer des données.** Rien de la partie 11 n'est effacé sans la réponse à la question 16.
  Elle est donnée (ADR 0027 : « oui ») pour cet effacement-là seulement.
- **Le 20/12/2026, la seule saison en ligne ferme** (partie 4.1). Dès l'étape A en ligne, la
  partie de test et toutes les vérifications en ligne des autres sessions (R-140, R-141,
  R-142…) trouveront une saison fermée : plus aucun ordre accepté. À la question, le
  propriétaire a répondu « La laisser fermer » (ADR 0056, section 2) : elle n'est pas
  repoussée ; après le 20/12, les vérifications en ligne ne voient que la saison fermée,
  jusqu'à l'étape B.
