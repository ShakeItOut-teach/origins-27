# Palier 9 (jour 9) : événements de zone, alliances, Gazette — conception

Date : 2026-11-24 · État : **demandé par le propriétaire** (« passe au palier 9 »). Les
mécaniques reprennent celles de l'ancien jeu (`js/12-evenements.js`, `js/26-alliances.js`,
`js/27-saison.js` sur la branche `main`), adaptées à l'océan du nouveau jeu. Les chiffres sont
proposés par l'agent, à régler en jouant.

## Ce que le joueur vit

1. Jour 9, minuit : « L'océan s'organise ». Une bannière l'a recruté d'office.
2. Sur la carte de l'océan, de grandes auréoles apparaissent : orange (éruption), verte
   (plancton), rouge (Léviathan), violette (zone sans oxygène). Un bouton **Événements** les
   liste ; en toucher un centre la carte dessus.
3. Sur l'écran de la cellule, trois boutons de plus : **Événements**, **Alliance**, **Gazette**.
   Si sa cellule manque d'oxygène ou si un Léviathan la tient à sa portée, l'icône garance
   « Alertes », dans la barre du haut, à gauche de la bouée (ADR 0085, ADR 0128), le dit, avec le
   compte à rebours.

## Les événements de zone

L'océan est découpé en quartiers de 24 cases. Toutes les 12 heures, chaque quartier a 14 chances
sur 100 de voir naître un événement. Tout se calcule à partir de la graine du monde et de
l'heure : tous les joueurs voient les mêmes événements, et rien n'est stocké.

| Événement              | Durée | Rayon    | Ce qu'il fait                                                                                                     |
| ---------------------- | ----- | -------- | ----------------------------------------------------------------------------------------------------------------- |
| Éruption hydrothermale | 48 h  | 6 cases  | Cinq gisements trois fois plus riches autour d'une cheminée. Ils se vident comme les autres : premier arrivé…     |
| Efflorescence          | 48 h  | 10 cases | Six gisements qui ne se vident pas, et toute récolte dans la zone rapporte moitié plus.                           |
| Léviathan              | 36 h  | 12 cases | Toutes les 6 h, il frappe les cellules à sa portée. On peut l'affronter : vaincu, il ne menace plus le joueur.    |
| Zone anoxique          | 16 h  | 9 cases  | Les cellules de la zone produisent 30 % de moins. Les organismes qui s'y trouvent ont une garde 30 % plus faible. |

- **Le Léviathan.** Sa force : 400, plus 30 par jour de saison, multipliée par la force des
  gardes de sa zone. Sa frappe vaut la moitié de sa force, contre la défense du joueur (cellules
  à la maison, Paroi, renforts des alliés). Si la défense cède : un dixième des cellules filles
  et de chaque réserve est perdu. Un joueur à l'abri (bouclier, mode absent, nuit) n'est pas
  trouvé. Le vaincre : 400 protéines (plus près de la surface) et 5 d'énergie. On peut
  l'affronter même s'il est dans la zone du dessus, dès lors qu'il tient la cellule à sa portée.
- **La zone anoxique** est une bonne heure pour attaquer : la fiche d'un organisme affaibli le
  signale.
- Mesure sur trois saisons simulées : environ 38 événements en cours dans tout l'océan ; un
  joueur des abysses subit en moyenne une zone anoxique sur deux saisons, et un Léviathan deux
  saisons sur trois.

### Sur la terre ferme (ADR 0115, décision 5)

Une lignée sortie des eaux (un APEX : `apex.place > 0`) reste sur la même carte. Les mêmes
événements la touchent, mais lui rapportent `events.land.gainPercent` % de ce qu'ils rapportent
sous la mer (200 : deux fois plus), et elle les lit sous un nom de terre.

| Événement     | Nom de terre (FR · EN)                  | Ce qui double pour l'APEX                                                                                                     | Ce qui reste tel quel                                      |
| ------------- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Éruption      | Éruption volcanique · Volcanic eruption | Chaque récolte dans un de ses gisements rapporte le double ; le gisement ne perd que ce qu'il aurait perdu sous la mer.       | Le nombre et la place des gisements ; ce qu'ils perdent.   |
| Efflorescence | Prairie en fleur · Meadow in bloom      | Ses gisements rapportent le double ; sur un gisement ordinaire de sa zone, son supplément de récolte double (+50 % → +100 %). | Ses gisements ne se vident toujours pas.                   |
| Léviathan     | Grand prédateur · Great predator        | Les protéines de son coffre, quand on le vainc.                                                                               | Sa force, ses frappes, l'énergie et l'accélérateur rendus. |
| Zone anoxique | Nuée de cendres · Ash cloud             | Rien : c'est une gêne.                                                                                                        | La production perdue, la garde affaiblie des organismes.   |

Le moteur décide (`onLand`, `landGainPercent`, `gatherOffer`, `leviathanOffer`) ; l'écran choisit
le nom par `zoneEventKeys` (`packages/client/src/game/eventNames.ts`).

Ce qu'un gisement perd est le même pour tous : `gatherOffer` sépare le butin rapporté
(`loot`) de ce que la récolte retire (`drawn`), seul compté dans `taken`. Le serveur note pour
les autres humains ce retrait, relu depuis l'expédition par `gatherDrawn` (`describeTake`, puis
`prendre_gisement`) : un APEX ne vide pas un gisement deux fois plus vite pour les autres, et ne
voit pas sa propre récolte revenir comme une prise d'un autre.

Ce que ces événements rapportent aux vrais joueurs se mesure (règle C-17) : `gather:<événement>`
et `gather:<événement>:zone`, nombre de récoltes et butin par saison, sans le joueur ; voir la
mesure du palier 12 (`2026-11-25-palier-12-design.md`).

Tout ce qui parle d'un événement à l'APEX suit le nom de terre : le repère et la fiche sur la
carte, la liste des événements, la fiche d'un gisement en fleur (« Prairie en fleur : récolte
+100 % »), les alertes (nuée de cendres, grand prédateur à portée), la note d'une frappe, les
rapports, le coffre gagné contre lui (« Coffre du grand prédateur »), la garde affaiblie d'un
rival et la ligne du détail d'un combat (« par les cendres »), et les nouvelles de la Gazette.
Les formes de terre sont dans `LAND_WORD_KEYS` (`packages/data/src/i18n/keys.ts`), l'écran les
choisit par `landWordKey`. Le texte de la Gazette copié pour Discord garde le nom de mer : ceux
qui le lisent là sont surtout sous la mer, et c'est ce nom qu'ils voient sur leur carte.

## Les alliances

- **Six bannières** : [ABY] Les Abyssaux, [KRK] Le Kraken, [MER] La Mer, [TOX] Les Toxiques,
  [LUM] Les Lumineux, [NOX] La Nuit. Chaque organisme en a une ; deux sur trois suivent celle
  qui tient leur sixième d'océan.
- **Recrutement d'office** au jour 9, par la bannière la plus présente à 30 cases. On en
  change librement pendant 24 h ; ensuite, changer fait perdre sa contribution et ses crédits.
- **Ce qu'une alliance apporte** : ses membres ne vous attaquent pas (et on ne les attaque
  pas) ; les alliés à moins de 25 cases envoient 2 % de leur garde en renfort quand on vous
  attaque (15 % avant l'ADR 0073, quand leur garde était sept fois plus petite) ; 5 % de production en plus.
- **Neuf technologies**, trois directions, cinq niveaux (400, 800, 1 600, 3 200, 6 400 points) :

  | Direction  | Technologie        | Par niveau                  |
  | ---------- | ------------------ | --------------------------- |
  | Croissance | Réseau nutritif    | production +2 %             |
  | Croissance | Réserves partagées | réserves +4 %               |
  | Croissance | Chantiers communs  | durée des chantiers −3 %    |
  | Conquête   | Meute              | attaque +3 %                |
  | Conquête   | Pillage organisé   | butin porté +4 %            |
  | Conquête   | Courants rapides   | durée des trajets −3 %      |
  | Rempart    | Membrane commune   | défense +3 %                |
  | Rempart    | Renforts           | renforts des alliés +15 %   |
  | Rempart    | Entretien partagé  | entretien des cellules −3 % |

- **Qui paie ?** Chaque membre simulé verse 50 points par jour dans la technologie
  « recommandée ». Dès qu'elle gagne un niveau, la recommandation passe à la moins avancée.
- **Dons** : 100 ATP et 60 lipides, 20 par jour. Un don rapporte 40 points (60 sur la
  recommandée) à la technologie, à la contribution du joueur et à ses crédits.
- **Officier** à 600 points de contribution : on choisit soi-même la recommandation.
- **Entraide** : les demandes des autres arrivent au fil du jour (5 à minuit, puis une toutes
  les 30 minutes, 30 par jour). Y répondre : 10 crédits et 2 points chacune. On peut demander
  de l'aide pour son chantier : 20 % du temps restant en moins, une fois par chantier.
- **Cadeau du jour** : 80 ATP, 50 lipides, 10 protéines, 2 d'énergie ; × 1,5 au niveau 5,
  × 2,2 au niveau 12, × 3 au niveau 25.
- **Boutique** (crédits) : +5 énergie (150), 60 protéines (450), bouclier de 4 h (700),
  chantier terminé sur-le-champ (1 600).

## La Gazette

Un résumé du jour, que l'on peut copier pour Discord : la nouvelle du jour (zone qui s'ouvre,
événement né aujourd'hui, derniers jours), les trois plus puissants, l'alliance en tête, le
pillard le plus redouté, la journée du joueur (rang, ligue, victoires et défaites), les brèves,
et **le fossile du jour** : 27 fossiles réels, un par jour de saison, dans un ordre différent à
chaque saison (stromatolithes, Dickinsonia, Opabinia, Tiktaalik, cœlacanthe…).

## Accélérateur, alerte et rapports

Demandés par le propriétaire le 2026-11-24, après la première mise en ligne du palier.

- **Accélérateur.** Vaincre un Léviathan en donne un. Il retire jusqu'à une heure au chantier
  ou à l'évolution en cours, jamais plus que le temps qui reste (boutons « Accélérer » et « Finir »,
  ADR 0219, dans la fiche de l'organite et dans l'onglet Évoluer), et depuis l'ADR 0255 à la
  recherche des cellules filles.
  Aujourd'hui un chantier dure au plus un quart d'heure : un accélérateur termine donc
  n'importe quel chantier ; il pèse surtout sur les évolutions de haut niveau.
- **Alerte.** Dix minutes avant qu'un rival n'attaque, le joueur est prévenu : une bande
  « Une attaque approche », avec le compte à rebours, se pose sous les compteurs sur chaque écran
  (ADR 0102), le lecteur d'écran l'annonce, et les bords de l'écran rougissent d'un filet
  épais jusqu'au combat.
  Ils rougissent aussi dix minutes avant une frappe du Léviathan, et quelques secondes après
  un coup reçu. Pas d'alerte si l'attaque doit tomber pendant la nuit protégée du joueur.
- **Rapports.** Un journal tenu par le moteur, dans l'état du joueur : on le retrouve sur un
  autre appareil et après une longue absence. Il garde les 40 derniers rapports (15 récoltes
  au plus) : attaques envoyées, attaques subies, chasses, récoltes dans la goutte et dans
  l'océan, frappes du Léviathan, famines. Trois onglets : Tous, Combats, Récoltes. Le bouton
  « Rapports » porte le nombre de rapports pas encore lus. Un combat (attaque, chasse, défense,
  Léviathan, renfort d'un allié) s'ouvre en un rapport (ADR 0168) ; un rapport d'avant, sans son
  détail, s'ouvre aussi et dit qu'il ne l'a pas gardé.

## Dans le code

- `data` : `ZONE_EVENT_KINDS`, `BANNER_IDS`, `ALLIANCE_TECH_IDS`, `ALLIANCE_SHOP_IDS`,
  `FOSSIL_AGES` ; `BALANCE.events`, `BALANCE.alliance` ; huit ordres de plus.
- `core` : `events.ts` (événements, gisements d'événement, zone anoxique), `leviathan.ts`,
  `banners.ts` (bannières et technologies), `alliance.ts` (ordres), `gather.ts` (récolte),
  `daily.ts` et `gazette.ts`. État en version 11 (`alliance`, `daily`, `construction.helped`).
- Le moteur s'arrête aux instants où un bonus change tout seul (niveau de technologie gagné,
  arrivée ou fin d'une zone anoxique) : avancer d'une traite ou en plusieurs fois donne le
  même état, au millième de seconde près. Deux tests le vérifient.
- `client` : `EventsSheet.tsx`, `AllianceSheet.tsx`, `GazetteSheet.tsx` ; les auréoles et le
  Léviathan (un orthocône géant) dans `oceanLife.ts`.

## Corrigé au passage

- **Les ordres de l'océan étaient refusés par le serveur.** Depuis le palier 6, deux
  vérifications d'identifiants étaient fausses : celle des gisements (« d:… ») et celle des
  organismes de l'océan (« o:… »). En ligne, récolter un gisement, espionner ou attaquer un
  organisme de l'océan était donc refusé comme « ordre invalide ». Les tests ne jouaient ces
  ordres que sans serveur. Un test serveur les joue maintenant.
- L'énergie offerte au-delà de la jauge (coffre) était perdue à la relecture de la sauvegarde.

## Limites connues

- Les autres organismes sont simulés : un Léviathan « vaincu » ne l'est que pour le joueur qui
  l'a battu, et les membres des alliances ne sont pas de vrais joueurs.
- Pas de discussion entre alliés dans le jeu : le lien mène au Discord.
- On ne peut pas se déplacer de côté pour sortir d'une zone anoxique : on attend, ou l'on
  remonte d'une zone.
- Les rivaux simulés n'ont pas de technologies d'alliance.
- Chiffres jamais joués sur une saison entière.
