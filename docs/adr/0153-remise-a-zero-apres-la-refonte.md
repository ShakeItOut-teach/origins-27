# ADR 0153 — La remise à zéro de la base en ligne après la refonte v3

Date : 2026-12-22 · État : décidé par le propriétaire (20/12/2026 et 22/12/2026), construit, pas
encore lancé. C'est l'« accord écrit du propriétaire » que la règle B-27 demande pour un
effacement de données de joueurs. Il fait une exception, pour la saison d'essai seulement, à
l'ADR 0027 (« sont gardés pour toujours : le compte, la planche du Muséum, la médaille, le podium
et le récapitulatif ») : ici, seuls les comptes restent.

Fichiers de la barrière touchés :

- `.github/workflows/remise-a-zero.yml` (ajouté) : le bouton de la remise à zéro ;
- `.github/workflows/ci.yml` : le travail « Base de données » démarre sa base avec `supabase` en
  version exacte, `supabase@2.122.1`, la même que l'essai à blanc du flux (règle C-18). Le test
  du bloc n'y tourne pas (point 5).

## Contexte

Ce qui n'est pas entre guillemets n'est pas de lui.

La première saison en ligne (la saison 1, ouverte le 23/11/2026) a servi d'essai. Elle est fermée
depuis le 20/12/2026. La refonte v3 (nouvelle interface, nouvelle arrivée) est en ligne. Rien ne
remettait encore les parties à zéro : l'ADR 0022 le disait (« Rien ne remet aujourd'hui les
parties en cours à zéro quand une saison commence »), et chaque partie garde son propre début de
saison. Ajouter une saison sans effacer les parties laisserait donc chaque ancien joueur dans sa
partie fermée.

Les mots du propriétaire, le 20/12/2026 :

> « Quand on aura tout fait, relance le server à 0 que je puisse recommencer une saison au jour 0
> avec la toute nouvelle interface et l'UX améliorée. On se fiche des parties actuelles.
> Effaçons les. »

> « on garde les connexions on efface les parties »

Le 22/12/2026, la question posée, mot pour mot dans ses passages cités :

> « Deux façons de la faire : A, que je recommande : j'ajoute au dépôt un bouton « remise à
> zéro », que GitHub exécute avec sa propre clé. Le bouton fait d'abord un essai à blanc sur une
> base d'essai, qu'on jette ensuite. Puis il efface en ligne, en un seul bloc qui s'annule
> entièrement à la moindre erreur. […] B : vous ouvrez Supabase avec votre compte et vous y
> collez trois blocs de texte que je vous donne. […] Ce qui part : les parties, les combats et
> les alliances ; les souvenirs de la saison d'essai : podium, Hall of Fame, Muséum, et les
> sanctions de triche (les sanctions repartaient déjà à zéro d'après une décision précédente).
> Ce qui reste : les comptes et les connexions, ainsi que les mesures d'audience. La saison
> neuve commencera au moment de l'effacement et durera 27 jours. […] On part sur la solution
> A ? »

Réponse : « A ».

## Décision

1. **Pas une migration.** Une migration se rejoue sur toute base neuve et ne perd jamais de
   données de joueurs (B-11). La remise à zéro est une opération unique, rangée à part, dans
   `supabase/operations/` :
   - `supabase/operations/remise-a-zero-saison-1.sql` : le bloc ;
   - `supabase/operations/remise-a-zero-comptes.sql` : les comptes avant et après, en lecture
     seule, que des nombres ;
   - `supabase/operations/remise-a-zero.sh` : la commande, la même pour l'essai et la base en
     ligne (comptes avant, bloc en une seule transaction, comptes après).
2. **Un seul bloc, une seule transaction.** À la moindre erreur, ou si une vérification échoue,
   tout est annulé et la base reste telle qu'avant. Ses garde-fous :
   - il refuse de tourner s'il trouve dans `public` une table qu'il ne connaît pas (le schéma a
     changé : il faut relire le bloc) ;
   - il abandonne s'il n'a pas obtenu tous ses verrous en 15 secondes au total : une seule
     échéance, et avant chaque verrou `lock_timeout` reçoit ce qu'il en reste ;
   - il refuse de tourner si la base a une autre saison que la 1 : une deuxième exécution ne
     touche jamais la saison neuve ;
   - il finit par des vérifications : les 25 tables de partie vides, aucun compte disparu, la
     saison neuve présente et lue par le serveur (`latestSeason`). Il ne compte pas les
     connexions (`gardiens`, `arrivees`, `abonnements_push`, `demenagements`,
     `marques_adresse`, `debits`) : aucune clé ne mène d'une table effacée vers elles (voir « Ce
     qui reste »), donc un tel compte ne verrait aucune perte due au bloc, alors qu'un
     désabonnement ou un ménage validé pendant le bloc le ferait échouer et annulerait tout. Le
     test du bloc vérifie qu'elles restent entières.
3. **La saison neuve** est une ligne de `public.saisons` : elle commence à l'instant de
   l'effacement, avec la goutte (graine) de la saison 1, au monde 1, place 0. Sa durée de 27 jours
   vient de `data`, comme pour la saison 1 : rien de chiffré dans le bloc.
4. **Le bouton** : le flux GitHub « Remise à zéro de la saison »
   (`.github/workflows/remise-a-zero.yml`), déclenché seulement à la main, depuis `main`, avec la
   phrase de confirmation exacte `EFFACER-SAISON-1` dans l'entrée `confirmation`. Sinon il refuse
   sans rien lancer.
   - Premier travail, « Essai à blanc sur une base jetable » : une base locale où les migrations
     sont rejouées (`supabase db start`, comme le travail « Base de données »), le test du bloc,
     la commande d'en ligne sur cette base, puis une deuxième exécution qui doit être refusée.
   - Second travail, « Remise à zéro en ligne », seulement si l'essai a réussi : la même commande,
     sur la base en ligne. Il se connecte avec les deux secrets que lit déjà la mise en ligne du
     serveur (`SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`) : le jeton demande l'adresse de la
     base à l'API de gestion de Supabase (« Get pooler config »,
     `GET /v1/projects/{ref}/config/database/pooler`, base `PRIMARY`), et `psql` s'y connecte par
     le pooler, en TLS, le mot de passe dans `PGPASSWORD`. Il ne tourne jamais en même temps
     qu'une mise en ligne du serveur (même groupe `supabase`). Il finit par vérifier que la
     fonction du jeu répond (401 sans jeton).
   - Le journal montre les comptes avant et après, et le bilan du bloc : que des nombres et la
     date de la saison neuve. Aucun secret, aucun identifiant, aucune donnée personnelle.
   - Permissions du flux : `contents: read`, rien d'autre.
5. **Le test, dans l'essai à blanc seulement** : `supabase/tests/remise-a-zero.sql`, lancé par
   le premier travail du flux, avant la base en ligne, et pas par la CI de chaque demande de
   fusion. Il vérifie une opération faite une seule fois : dans la CI, la première migration qui
   ajouterait une table à `public` le ferait échouer (garde-fou « table inconnue ») et
   bloquerait toute mise en ligne. Il remplit chaque table de `public` et échoue s'il en manque
   une, lance le bloc, et vérifie que les parties sont effacées, que les comptes et les tables
   gardées sont intacts, et qu'une deuxième exécution est refusée. Ses contre-épreuves : une
   table ou une vue matérialisée inconnue, un compte disparu, une table de partie encore pleine,
   une saison neuve faussée. Chacune vérifie que le bloc lève son erreur ; qu'il n'ait alors
   rien changé vient de ce qu'il est un seul `do`, lancé en une seule transaction
   (`--single-transaction`, `supabase/operations/remise-a-zero.sh`).

## Ce qui part (25 tables)

- **Les parties** : `etats_joueur` (la partie), `ordres`, `sauvegardes`, `places`, `vitrines`,
  `prises` (les gisements pris).
- **Les combats** : `attaques`, `renforts`, `espionnages`, `notifications_prevues` (les
  notifications prévues pour l'ancienne partie).
- **Les alliances** : `votes_chef`, `guerres`, `messages_alliance`, `signalements_messages`,
  `masques_discussion`.
- **La fermeture de la saison 1** : `fins_de_saison`, `clotures_monde`, `podium_lignes`,
  `podium_lignees`.
- **Les souvenirs de la saison d'essai** : `podiums` (podium), `palmares` (Hall of Fame),
  `planches` (Muséum), `signalements_triche`, `signalements_comptes` et `sanctions` (triche).

## Ce qui reste (19 tables, et tout `auth`)

- **Les comptes et leurs connexions** : rien n'est touché dans `auth` (comptes, identités,
  sessions, jetons) ; `gardiens`, `arrivees`, `abonnements_push`, `demenagements`,
  `marques_adresse`, `debits`.
- **Les avis et les mesures d'audience** : `avis`, `presences`, `usage_ordres`, `usage_refus`,
  `usage_gestes`, `stats_notifications`, `stats_demenagements`, `appels_pousser`.
- **Les mesures de la saison 1, sans nom de joueur** : `parts_mutations`, `mesures_terre`,
  `mesures_heros`, `mesures_reserve`, rangées sous la saison 1, invisibles en jeu.
- **La ligne de la saison 1** dans `saisons` ; la saison neuve s'y ajoute.

Aucune table gardée ne pointe vers une table effacée : le sens des clés est toujours « partie →
compte », jamais l'inverse (relu contre chaque `references` de `supabase/migrations`).

## Ce qui arrive à un joueur connecté

- **Pendant le bloc** (tous ses verrous en 15 secondes au total, puis un seul `truncate`) : ses
  requêtes attendent les verrous. Le bloc les prend dans l'ordre où le jeu prend les siens
  (`attaques` avant `etats_joueur`, comme `regler_attaque` ; `etats_joueur` avant `ordres`, comme
  `enregistrer`). Un cas reste : la première écriture d'une partie (`enregistrer` insère dans
  `etats_joueur`, puis sa clé vers `saisons`, déjà verrouillée par le bloc, la fait attendre)
  peut se bloquer avec le bloc, qui attend `etats_joueur`. PostgreSQL arrête alors l'un des deux :
  si c'est le bloc, rien n'est changé et on relance le flux.
- **Une requête partie juste avant** lit encore la saison 1. Comme elle est fermée, le serveur
  refuse d'y créer une partie (`closed`, `loadOrCreate` dans `packages/server/src/service.ts`) ;
  le client redemande alors l'état (`sendOrder` → `fetchState`, `packages/client/src/game/api.ts`).
  Aucune partie ne peut renaître dans la saison 1.
- **Son compte et sa connexion** ne bougent pas : même compte, même jeton, aucune reconnexion.
- **Sa prochaine visite** : le serveur ne trouve plus de partie, en crée une neuve dans la saison
  neuve, avec une place dans le monde 1. Il retrouve l'arrivée (« Naître »). Les tutoriels
  finis pendant la saison 1 reviennent, et peuvent être passés d'un coup (« J'ai déjà joué ») ;
  ceux qu'il avait passés restent passés (`turnSeason`,
  `packages/client/src/game/tutorialSeason.ts`, voulu par QV-19).
- **Un onglet resté ouvert** reçoit l'état neuf du serveur à sa prochaine visite et remplace ce
  qu'il affichait (`adopt`, `packages/client/src/game/store.ts`), la partie gardée sur l'appareil
  comprise. Ce qu'il avait prévu localement disparaît.
- **Ses notifications** prévues pour l'ancienne partie ne partiront pas ; son abonnement reste.
- **Le Hall of Fame** peut rester affiché jusqu'à 10 minutes (mémoire de chaque instance du
  serveur, `HALL_OF_FAME_MS`), puis il se vide.
- **Les pas de l'arrivée** repartent de zéro : « Naître » les remet à zéro (`onBorn`,
  `packages/client/src/game/useArrival.ts`), et ils sont recomptés pour la partie neuve.
- **Seuls les onglets déjà vus** (`o27.onglets.v1`) restent sur l'appareil : le client ne les
  oublie qu'en cas de nouvelle partie, de compte effacé ou de retour par e-mail
  (`forgetArrival`), pas quand la saison change. Sur un appareil qui a déjà joué, les onglets de
  la partie neuve se montrent sans l'annonce une à une (ADR 0147). Rien ne casse ; la mise en
  scène de l'arrivée est seulement plus courte. Le corriger touche à l'interface : ce n'est pas
  dans ce changement.

## Ce qui n'est pas vérifié ici

- Le flux n'a jamais tourné : il ne se lance que depuis `main`, à la main. Le poste de travail
  n'a ni Docker ni `psql`. Le test du bloc a tourné dans la CI de la demande de fusion, avec une
  étape temporaire, retirée ensuite : elle cassait le bloc ou le test de sept façons, et chaque
  fois le test échouait avec le message attendu. Désormais, il ne tourne que dans l'essai à
  blanc du flux.
- La connexion à la base en ligne par le pooler n'a jamais été essayée depuis GitHub ; la
  documentation de Supabase en donne la forme. Si elle échoue, le second travail s'arrête avant
  le bloc, sans rien changer.
- Le rôle par lequel le pooler se connecte doit pouvoir vider les 25 tables (`truncate`). Le
  propriétaire des tables, celui qui joue les migrations, le peut ; que le pooler se connecte
  bien sous ce rôle n'a pas été vérifié en ligne. Sinon, le bloc échoue sans rien changer.
- Des verrous attendus plus de 15 secondes au total n'ont pas de test à deux sessions : c'est
  PostgreSQL qui arrête l'attente (`lock_timeout`), ou le bloc lui-même quand l'échéance est
  déjà passée (vérifié par l'une des sept mutations), et le bloc entier est annulé.
- Le garde de branche (« seulement depuis `main` ») et la phrase de confirmation arrêtent une
  erreur, pas une copie modifiée du flux : lancée depuis une autre branche par l'API, ou poussée
  telle quelle sur `main`, qui n'est pas protégée, une copie modifiée recevrait les mêmes
  secrets. C'est le trou que décrit déjà `docs/regles/README.md` : protéger `main` demande une
  décision du propriétaire (ADR 0017).

## Conséquences

- L'effacement est sans retour : le flux ne garde aucune copie de ce qui part (« On se fiche des
  parties actuelles »). Seules les sauvegardes propres à Supabase pourraient le rendre, selon
  l'offre du projet, ce qui n'est pas vérifié ici.
- Le flux reste dans le dépôt après usage : son garde-fou refuse toute nouvelle exécution, la
  saison 1 n'étant plus la dernière. Une autre remise à zéro demandera un autre bloc, un autre
  ADR et un autre accord écrit du propriétaire.
- La remise à zéro sera faite quand ce changement sera sur `main` et que quelqu'un, avec l'accord
  ci-dessus, lancera le flux en écrivant la phrase de confirmation.
