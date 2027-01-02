# server — Supabase

Le serveur fait foi. Il reçoit des ordres, appelle `core`, écrit en base.

- Aucune règle de jeu réécrite ici : tout passe par `core`.
- Toute entrée du client est validée par schéma ; l'heure envoyée par le client est ignorée.
- Ordres idempotents (identifiant unique) et transactionnels (verrou sur l'état du joueur).
- Accès refusé par défaut ; chaque règle d'accès a son test.
- Migrations numérotées, en avant seulement, rejouables sur une base vide. Ne jamais modifier une migration fusionnée.
- Aucun secret dans le dépôt.

## Où est quoi

- `router.ts` (`createGame`) : la porte d'entrée du jeu — méthode, jeton, choix du chemin,
  saison, réponses. La fonction Supabase (`supabase/functions/jeu/index.ts`) ne fait que lire
  l'environnement, créer le client Supabase, le brancher ici et traduire la réponse en HTTP
  (règle B-04).
- `db.ts` : ce que le serveur attend de la base (`DbClient`, `AuthClient`), sans importer
  `supabase-js`. Tout ce qui en revient est `unknown` et se vérifie (règle C-01).
- `repositories.ts` (`createSupabaseRepositories`) : les adaptateurs vers les fonctions SQL.
- `season.ts` (saison en cours ; foule du monde du joueur, gardée une minute par monde —
  un monde a 500 places, ADR 0022, et dix d'invités, ADR 0192 — ; illisible, on joue sans elle, sauf
  pour passer minuit ou régler un combat : la requête échoue, le combat attend (un tiers, ni attaquant, ni défenseur, ni allié dont les renforts attendent ce combat, joue), ADR 0015 —, avec le Hall of Fame des saisons passées, `lire_palmares`,
  relu au plus une fois par minute, ADR 0111 et 0228 ; la fin de protection, `shield`, recalculée par le moteur à chaque réponse (`withShields.ts`) d'après `gardes`, qui ne sort jamais du serveur, ADR 0282 ; chaque vitrine dit depuis quand sa place est tenue, `since`, ADR 0198),
  `account.ts` (`/reprendre`, qui amène la partie et ses amis par `reprendre_partie`, avec ses bornes de `data`, ADR 0209, ou dit `kept` quand elle reste sur l'ancien compte, ADR 0238 ;
  `/supprimer`, `/musee`), `stats.ts`, `play.ts` (`/etat`, `/ordre` et les travaux d'après la
  réponse), `http.ts` (CORS, codes).
- `heroNews.ts` (ADR 0291) : annonce les héros rares après chaque écriture d'un état (`announceHeroes`, `annoncer_heros`), et les
  relit avec la foule, une fois par minute et par monde (`heroNewsOf`, `lire_annonces_heros`) : un nom, un héros,
  une heure, pendant dix minutes.
- `rate.ts` (`takeToken`) : la limite de débit de chaque chemin (règle B-08), prise dans la base
  (`prendre_jeton`) avant tout autre travail, avec les chiffres de `data` (`RATE_LIMITS`), avant même de vérifier la session :
  `token.ts` (`claimedPlayer`) lit qui le jeton dit être, sans le croire, puis `getUser` doit rendre le même joueur (ADR 0214). Un
  joueur arrêté compte une fois par fenêtre et par chemin dans `usage_refus`. La
  table des chemins du routeur a les mêmes clés que `SERVER_ROUTES` : un chemin sans limite ne
  se compile pas, et `limits.test.ts` les essaie tous.
- `freeze.ts` : la clôture de la saison (R-139) — après la fermeture, chaque visite (`/etat`) et
  chaque ordre (`/ordre`) et chaque lecture du podium (`/podium`) fige d'abord un lot de
  parties (`prendre_lot_a_figer`, `ecrire_lot_fige`, appelés par `play.ts`) ; les autres
  chemins n'en figent pas. Une visite lance aussi,
  au plus une fois par heure, l'effacement des saisons finies depuis 30 jours. Plus aucun lot
  n'est pris 30 jours après la fermeture, ni sans la foule du monde du lot.
- `podium.ts` : le classement de la saison et le podium (R-139, tâche A4) — après le lot à
  figer, chaque requête fait un pas de la clôture (`monde_a_compter`, puis `ecrire_monde_compte`,
  `avancer_podium` ou `numeroter_rangs`) : le moteur compte un monde (`worldTally`), la base
  trie par les clés. Le chemin `podium` en fait un pas lui aussi, puis lit le podium et la
  ligne du joueur (`lire_podium`), sans identifiant de joueur.
- `tournament.ts` : le tournoi des APEX (ADR 0111). L'entrée de chaque APEX est faite par
  `frozenRow` et gardée avec sa partie figée ; le compte d'un monde joue son tournoi
  (`tournamentRecord`) et l'écrit avec `ecrire_monde_compte` (classement, Hall of Fame `palmares`,
  mesure) ; le chemin `tournoi` (`readTournament`, par `play.ts`) lit le monde du joueur
  (`lire_tournoi`) et refait ses rencontres par le moteur, sans jamais rendre l'entrée d'un autre.
- `tournament-read.ts` : relit ce que la base garde pour le tournoi (entrée, classement,
  bannières) champ par champ, par des gardes de type et sans `as` : un champ inconnu ne passe pas.
  Le Hall of Fame d'un monde est relu par `readTournamentFame` du moteur, appelé par `tournament.ts`.
- `mark.ts` : la marque brouillée de l'adresse IP d'une visite `/etat` (R-142b, ADR 0054),
  une empreinte HMAC-SHA-256 faite avec la clé secrète `IP_MARK_KEY` (réglages des fonctions de
  Supabase ; sans elle, aucune marque). Le calcul (`crypto.subtle`) est branché par la fonction.
  L'adresse n'est jamais gardée ni journalisée ; la marque va dans `marques_adresse` (30 jours).
- `cheat.ts` : `/triche`, pour un gardien seulement (R-142c) : les signalements de triche à
  regarder (`lire_triche`) et « Pas de triche » (`ecarter_signalement`). La base les écrit seule :
  la même IP quand une marque est nouvelle (`noter_marque`), la même IP avec des pillages où un
  seul profite quand un combat est réglé (`regler_attaque`, fenêtre et seuil pris dans `CHEAT`).
  Les vieux signalements partent avec l'effacement des saisons finies (`purger_signalements`,
  lancé par `router.ts` après une visite). R-142d : « Triche » juge un signalement compte par
  compte, chaque compte désigné par son numéro dans le signalement (`juger_signalement`), et la
  vue se lit par `lire_triche_et_amis` (ADR 0211 ; `lire_triche_et_sanctions` reste pour le serveur d'avant) ; la même IP avec des pillages est jugée par la base
  elle-même (`signaler`), si le butin de la saison va dans un seul sens entre tous les comptes
  du signalement (rien pris à un compte qui profite, rien pris par un compte pillé), et celui
  qui profite est averti (table `sanctions`, purgée par `purger_sanctions`) ; sinon, le
  signalement reste à regarder.
- `sanction.ts` : la sanction qu'un joueur n'a pas encore vue, jointe à la réponse de `/etat`
  (`sanction_a_voir`), et `/sanction`, « J'ai compris » (`voir_sanction`).
- `notify.ts` : `/notifications` (QV-20, ADR 0083) — lire, s'abonner, se désabonner pour
  l'appareil du joueur ; `plannedNotifications` (les moments que `play.ts` envoie à
  `prevoir_notifications` après une visite ou un ordre) ; `createPusher`, branché par la
  fonction `supabase/functions/pousser` qu'une tâche de la base (pg_cron) appelle chaque minute
  avec la clé du coffre `cle_pousser`. `push.ts` : le chiffrement (RFC 8291) et la signature
  VAPID (RFC 8292), écrits à la main sur `crypto.subtle`, branché par la fonction.
- `sortieMeasure.ts` : la mesure des sorties (règle C-17, ADR 0161) — à chaque départ accepté, combien
  de sorties sont dehors (`noter_gestes`, noms `SORTIE_GESTURES` que le client ne peut pas envoyer).
- `notes.ts` (`later`, `noteGestures`) : un travail d'après la réponse, qui ne la retarde ni ne la fait échouer ; lu par `play.ts` et
  `friendChests.ts`.
- `acceptedOrder.ts` : l'ordre d'un corps, seulement s'il est accepté et pas rejoué ; lu par `sortieMeasure.ts`,
  `donationMeasure.ts`, `splicingMeasure.ts`, `boostMeasure.ts`, `questMeasure.ts` et `friendChests.ts`.
- `donationMeasure.ts` : la mesure des dons (règle C-17, ADR 0203) — à chaque `donate` accepté, un don seul ou un lot,
  combien de dons, et combien à `donations` ou à `helping`, sous un nom à part (`noter_gestes`, noms `DONATION_GESTURES`
  que le client ne peut pas envoyer).
- `splicingMeasure.ts` : la mesure du Spliceosome (règle C-17, ADR 0197) — à chaque `transformTroop`
  accepté, un lot d'un niveau ou de plusieurs, et ses cellules (`noter_gestes`, noms `SPLICING_GESTURES`
  que le client ne peut pas envoyer, 1000 cellules comptées par lot au plus).
- `boostMeasure.ts` : la mesure des accélérateurs (règle C-17, ADR 0219) — à chaque `useBoost` accepté, une heure,
  « Finir » ou toute la réserve, à part pour la recherche des cellules filles (ADR 0255) et pour leurs naissances (`boostBirth`, ADR 0279 ; `noter_gestes`, noms `BOOST_GESTURES` que le client ne peut pas envoyer).
- `marchMeasure.ts` : la mesure des marches (règle C-17, ADR 0280) — à chaque ordre accepté, un départ avec une marche, une marche
  enregistrée, des cellules placées à la Paroi (`noter_gestes`, noms `MARCH_GESTURES` que le client ne peut pas envoyer).
- `questMeasure.ts` : la mesure des quêtes (règle C-17, ADR 0247) — à chaque coffre de tâche pris le jour même (`claimQuest` ; ceux rangés à minuit ne sont pas comptés), un nom par quête
  nouvelle, un seul pour toutes les autres (`noter_gestes`, noms `QUEST_GESTURES` que le client ne peut pas envoyer).
- `chatQuest.ts` : les quêtes « dites bonjour » et « envoyez un émoji » (ADR 0247) — appelé par `chat.ts` à chaque lecture seule de la
  discussion, jamais pendant l'envoi : il cherche dans les messages du joueur de moins de deux minutes (`CHAT_COMFORT.questSeconds`) ;
  `chatWords.ts` reconnaît le bonjour et l'émoji, `handleSaid` (`service.ts`) fait avancer la quête. Seul l'avancement est gardé, jamais le
  message ; une panne va au journal et la lecture suivante recommence. La réponse dit `quest: true` si elle a avancé.
- `portraitMeasure.ts` : la mesure de la photo (règle C-17, ADR 0187) — à chaque `choosePortrait`
  accepté, la figure, l'eau et le contour qui changent (`noter_gestes`, sous les noms de
  `portraitGestures`, que le client ne peut pas envoyer). La partie d'avant et celle d'après
  viennent de `onAccepted`, appelé une fois l'ordre écrit.
- `firstRaidMeasure.ts` : la mesure de l'attaque offerte (règle C-17, ADR 0241) — au départ de la première attaque, `raidFirst`, et
  `raidFirstTired` si l'énergie ne suffisait pas au prix des suivantes (`noter_gestes`, noms `FIRST_RAID_GESTURES` que le client ne
  peut pas envoyer). Lue par `onAccepted`, comme la photo.
- `firstHourMeasure.ts` : la mesure de l'énergie de la première heure (règle C-17, ADR 0246 et 0248) — `hourRefill` au départ d'une sortie qui l'a
  remplie (lue par `onAccepted`) ; `hourBack` à une visite qui se dit `retour` (la page s'ouvre ou revient), plus de cinq minutes après le dernier signe,
  avec du temps restant, `hourUsed` quand l'heure est jouée
  en entier, `hourLost` quand le jour est passé avant (lues par `onKept`, à chaque visite, à chaque ordre et à chaque message qui
  écrit la partie, `chatQuest.ts`). Une heure finie par un combat
  entre joueurs, joué avant la visite, n'est pas comptée. `hourStayed` et `hourLater` ne s'écrivent plus. Noms `FIRST_HOUR_GESTURES`, que
  le client ne peut pas envoyer.
- `friends.ts` : naître par le lien d'un ami (ADR 0194) — `/etat` lit `ami` quand la partie n'existe pas ; le moteur range les places
  (`friendPlaces`), la base donne la première libre (`lire_hote_ami`, `accueillir_joueur`, qui garde aussi 300 invitations en attente au plus ; en panne, `prendre_place_ami` seule, sans compter ; le code passé au compte
  pendant l'arrivée : l'ami va au compte ; le code qui ne marche plus : la place reste, sans ami ni coffre, ADR 0215). Un code inconnu ou une panne
  n'empêche jamais d'entrer. L'arrivée est comptée par `play.ts` (`FRIEND_ARRIVAL_GESTURES`).
- `friendsPage.ts` : `/amis` (ADR 0199) — `{}` la page (`lire_amis`, et un code la première fois : `donner_code_ami`), `{ regarder }` qui
  invite (`regarder_code_ami`), `{ finir }` (`finir_ami`, toujours la même réponse), `{ vues }` (`voir_nouvelles_ami`, jusqu'au numéro donné). Avant
  le palier de l'élément `friends`, la page est vide, `{ finir }` et `{ vues }` répondent comme d'habitude mais ne changent rien ;
  `{ regarder }` reste ouvert à tous ; dès ce palier, il dit aussi la place de qui invite dans le même océan (`slot`), ou `otherOcean`, sans dire lequel (`situer_hote_ami`, ADR 0227) ; en panne, `slot` vaut `null` : on ne sait pas. `{ compris }` ferme la fenêtre de l'ami pillé (`friendRaids.ts`), au même palier. D'un ami, une liste fermée : la place seulement dans le même océan, la zone seulement si la carte est ouverte à qui regarde. La purge des nouvelles
  (`purger_nouvelles_ami`) suit celle des sanctions.
- `visitors.ts` : la purge des visiteurs qui n'ont jamais joué (`purger_visiteurs`, 30 jours, ADR 0214), après celle des nouvelles. Un
  appel de moins de 30 jours (`debits`) retient le compte, un plus vieux non ; toute autre ligne qui pointe vers lui le retient toujours : une table nouvelle qui nomme un joueur a donc une clé vers `auth.users`, et son index.
- `rhythm.ts` : le rythme de jeu (ADR 0257) — `/stats` avec le corps `{ rythmes: true }` rend à un gardien des totaux sans aucun nom
  (`statistiques_rythmes`) ; tout autre corps va à `stats.ts`. Le compte (`compter_rythmes`, lancé par `router.ts` après la purge des visiteurs)
  résume un jour fini d'`ordres`, par compte, dans `rythmes_joueur`, gardé 30 jours. Un effacement d'`ordres` garde donc tout jour pas encore
  compté, et la veille du premier d'entre eux (`passage_rythmes.jour`), que le compte relit.
- `friendRaids.ts` : le pillage à sens unique entre amis (ADR 0211) — `friendRaidWarning` lit `avertissements_ami` à chaque visite dès le palier des
  amis, et `/etat` rend `friendRaids` (`raiding` : les places des amis à ne plus piller ; `raidedBy` : qui vous pille), absent s'il n'y a rien ; une
  panne va au journal et rend `friendRaids: null` (la base n'a pas répondu, l'appareil garde ce qu'il savait), la visite répond. `closeRaidWarning` (`voir_avertissement_ami`) note que la fenêtre est fermée, et la compte (`FRIEND_RAIDED_GESTURE`).
  Le signalement et les sanctions sont écrits par la base, dans `regler_attaque` (`signaler_amis`).
- `friendRequests.ts` : demander en ami et répondre (ADR 0225) — `{ demander }` et `{ repondre, accepte }` de `/amis`, une place de l'océan (`demander_ami`,
  `repondre_ami`) ; la réponse est un mot d'une liste fermée, `locked` avant le palier des amis, et un refus ne se lit nulle part. La page y ajoute `requests` et `sent`
  (`lire_demandes_ami`), `null` si la base n'a pas répondu, sans empêcher le reste de la page ; `/etat` rend `friendRequests` (`demandes_ami_recues`), absent s'il n'y en a pas, `null` si la base n'a pas répondu. Les mesures
  (`FRIEND_ASK_GESTURES`) ne comptent pas un rejeu. La purge (`purger_demandes_ami`, sept jours) suit celle des nouvelles. `friendFace.ts` : ce qu'on montre d'un joueur dans ces listes.
- `playerName.ts` : `/nom` (ADR 0228) — `{}` le nom choisi et le prochain changement, `{ choisir }` un nom neuf, dès le palier des amis. Le moteur juge
  l'écriture (`nameProblem`), `nameInsults.ts` les insultes, qui ne sortent jamais du serveur, et la base le reste (`choisir_nom` : déjà pris, une fois par
  semaine, sanction). La réponse est un mot d'une liste fermée. La base pose le nom sur la vitrine, à chaque écriture ; l'espèce va dans `species`. Les
  noms de visiteurs partis se libèrent après une visite (`purger_noms`).
- `nameReports.ts` : les noms signalés (ADR 0230) — `{ signaler: { place, nom } }` de `/nom` (`signaler_nom`), le nom vu et non celui d’à présent ; `reportedNames` de `/etat`
  (`noms_caches`), à tout palier, absent s’il n’y en a pas, `null` si la base n’a pas répondu ; `/noms`, pour un gardien seulement et même hors saison : lire, `{ garder }`,
  `{ retirer }` (`retirer_nom`, qui nettoie toutes les copies). Un nom retiré est refusé d’un mot que les anciens sites connaissent (`insult`). La purge suit celle des noms.
- `friendChests.ts` : les coffres d'ami (ADR 0205) — `countFriends` compte les invités arrivés au palier 4 (`compter_amis`), à chaque visite à
  partir de ce palier et avant de lire la page, sans jamais les faire échouer ; les mesures (`FRIEND_CHEST_GESTURES`). `friendCount.ts` : les
  chiffres envoyés à la base et la lecture de sa réponse. L'ordre `takeFriendChests`, ouvert au palier 4 (ADR 0216), lit _n_ (`coffres_ami`) dans `service.ts` ;
  `repositories.ts` l'écrit avec la partie (`enregistrer_coffres_ami`). `/etat` rend `friendChests`, les coffres à prendre, absent s'il n'y en a pas,
  `null` si la base n'a pas répondu (l'appareil garde le compte qu'il savait).
- `apexTitle.ts` : le titre d'APEX (ADR 0187) — la lignée de la planche du joueur pour la saison juste
  avant, ou « aucun », lu à la naissance de sa partie, puis à une visite suivante si la lecture a
  échoué. Une erreur de la base va au journal et la visite répond ; une base qui ne répond pas la
  retient, comme pour tout autre appel (tâche R-19).
- `landMeasure.ts` : la mesure de la terre ferme (règle C-17, ADR 0115) — après un ordre accepté
  d'un APEX, les rangs 21 lancés et les récoltes que les événements grossissent, en totaux par
  saison sans le joueur (`noter_terre`) ; un gardien les lit dans `/stats` (`statistiques_terre`).
- `heroMeasure.ts` : la mesure des héros (règle C-17, ADR 0135, 0145, 0173, 0256) — après un ordre accepté,
  et hors d'un ordre accepté (`onCatchUp`) : une visite, un ordre refusé, un duel réglé, alliés en
  renfort compris. Elle compte les coffres gagnés et ouverts, leurs rangs, les coffres de ligue
  ouverts (`league:opened`, ADR 0250) et ceux du concours (`contest:opened`, ADR 0259), les concours finis avec au moins un point, par thème
  (`contest:<thème>`, ADR 0271), les coffres de
  héros qu'ils donnent en s'ouvrant (`chests:contest` ; `chests:league`, seulement ceux d'avant
  l'ADR 0262), les accélérateurs, les raretés obtenues, les héros mis en place, les étoiles payées,
  les héros dévorés, les essences gagnées au combat (`essences:<source>`), celles gagnées sans héros
  suivi, qui attendent un choix (`essences:waiting`), les choix d'un héros à suivre (`hero:followed`),
  les héros formés par les combats (`hero:byFights`), l'expérience gagnée (`experience:pve`, `leviathan`, `human`), les recherches des
  héros, l'ambre gagnée et payée, en totaux par saison sans le joueur, toutes les mesures d'un
  ordre en un seul appel (`noter_heros_lot`) ; un gardien les lit dans `/stats`
  (`statistiques_heros`).
- `reserveMeasure.ts` : la mesure de la réserve de départ (règle C-17, ADR 0141) — après une
  visite (`/etat`) d'une partie qui existait déjà, les retours des jours 1 à 10 et ceux où un
  stock dépasse la réserve ordinaire, les retours du jour 11 et ceux où un stock dépasse le
  plafond, en totaux par saison sans le joueur (`noter_reserve`) ; un gardien les lit dans
  `/stats` (`statistiques_reserve`).
- `move.ts` : `/demenagement` (ADR 0132), le déménagement d'une partie vers la nouvelle adresse
  du jeu — l'ancienne adresse confie sa session, liée à l'empreinte du secret de l'appareil
  d'arrivée, contre un code à usage unique (`donner`) ; la nouvelle l'échange en présentant ce
  secret (`prendre`), et redemande une réponse perdue ; un compte d'arrivée qui a un courriel, une
  récolte, une planche ou un nom choisi ne laisse pas sa place (`conflit`) ; l'ancienne reprend
  la main s'il n'a pas été pris, ou s'il a été annulé depuis (`reprendre`). La base n'a que les empreintes du code et du secret, et la
  session chiffrée par le code ; le calcul (`crypto.subtle`) est branché par la fonction. Les
  issues sont comptées par jour (`stats_demenagements`), lues dans `/stats` (`stats.ts`).
- `passage.ts` : `/passage` et `/passage-code` (ADR 0237), le passage d'une partie dans
  l'application installée. L'application demande un code (`{ouvrir, cle, sel}`), l'attend
  (`{attendre, choisi}`), y renonce (`{fermer}`) ou accuse réception (`{finir}`) ; le navigateur
  regarde le code (`{voir}`), donne sa session (`{donner, jeton, recu}`) et demande ce qu'elle
  est devenue (`{reprendre, annuler}`). La session est chiffrée pour l'application, la base ne garde ni
  les secrets ni les jetons en clair, et chaque ordre se rejoue sans rien changer. Ici, rien n'est
  effacé : la partie écartée part ensuite par `/supprimer`, demandé par l'application.
- `service.ts`, `war.ts`, `politics.ts`, `community.ts`, `chat.ts` : la logique, derrière des
  interfaces. `memory.ts` et `fake-db.ts` sont des bases pour les tests.
