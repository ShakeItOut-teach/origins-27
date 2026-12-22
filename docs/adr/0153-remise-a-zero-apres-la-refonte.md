# ADR 0153 — La remise à zéro de la base en ligne après la refonte v3

Date : 2026-12-22 · État : décidé par le propriétaire (20/12/2026 et 22/12/2026), construit, pas
encore lancé. C'est l'« accord écrit du propriétaire » que la règle B-27 demande pour un
effacement de données de joueurs. Il fait une exception, pour la saison d'essai seulement, à
l'ADR 0027 (« sont gardés pour toujours : le compte, la planche du Muséum, la médaille, le podium
et le récapitulatif ») : ici, seuls les comptes restent.

Fichiers de la barrière touchés :

- `.github/workflows/remise-a-zero.yml` (ajouté) : le bouton de la remise à zéro ;
- `.github/workflows/ci.yml` : le travail « Base de données » lance aussi le test du bloc,
  `supabase/tests/remise-a-zero.sql`.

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
> sanctions de triche. Ce qui reste : les comptes et les connexions, ainsi que les mesures
> d'audience. La saison neuve commencera au moment de l'effacement et durera 27 jours. […] On
> part sur la solution A ? »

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
   - il abandonne si un verrou n'est pas obtenu en 15 secondes ;
   - il refuse de tourner si la base a une autre saison que la 1 : une deuxième exécution ne
     touche jamais la saison neuve ;
   - il finit par des vérifications : les 25 tables de partie vides, aucun compte disparu, les
     connexions gardées entières, la saison neuve présente et lue par le serveur
     (`latestSeason`).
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
5. **Le test dans la CI normale** : `supabase/tests/remise-a-zero.sql`, lancé par le travail
   « Base de données » de `ci.yml` à chaque demande de fusion. Il remplit chaque table de partie
   et de compte, lance le bloc, et vérifie que les parties sont effacées, que les comptes sont
   gardés, et qu'une deuxième exécution est refusée. Deux contre-épreuves : une table inconnue
   arrête le bloc avant tout effacement ; un compte qui disparaît pendant le bloc l'annule en
   entier.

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

- **Pendant le bloc** (quelques secondes au plus) : ses requêtes attendent les verrous. Si le bloc
  et une requête du jeu se bloquent l'un l'autre, PostgreSQL arrête l'un des deux : si c'est le
  bloc, rien n'est changé et on relance le flux.
- **Une requête partie juste avant** lit encore la saison 1. Comme elle est fermée, le serveur
  refuse d'y créer une partie (`closed`, `loadOrCreate` dans `packages/server/src/service.ts`) ;
  le client redemande alors l'état (`sendOrder` → `fetchState`, `packages/client/src/game/api.ts`).
  Aucune partie ne peut renaître dans la saison 1.
- **Son compte et sa connexion** ne bougent pas : même compte, même jeton, aucune reconnexion.
- **Sa prochaine visite** : le serveur ne trouve plus de partie, en crée une neuve dans la saison
  neuve, avec une place dans le monde 1. Il retrouve l'arrivée (« Naître »). Les tutoriels
  repartent de zéro, ils sont rangés par début de saison (`turnSeason`).
- **Un onglet resté ouvert** reçoit l'état neuf du serveur à sa prochaine visite et remplace ce
  qu'il affichait (`adopt`, `packages/client/src/game/store.ts`), la partie gardée sur l'appareil
  comprise. Ce qu'il avait prévu localement disparaît.
- **Ses notifications** prévues pour l'ancienne partie ne partiront pas ; son abonnement reste.
- **Le Hall of Fame** peut rester affiché jusqu'à 10 minutes (mémoire de chaque instance du
  serveur, `HALL_OF_FAME_MS`), puis il se vide.
- **Les onglets déjà vus** (`o27.onglets.v1`) et les étapes de l'arrivée déjà comptées restent
  sur l'appareil : le client ne les oublie qu'en cas de nouvelle partie, de compte effacé ou de
  retour par e-mail (`forgetArrival`), pas quand la saison change. Sur un appareil qui a déjà
  joué, les onglets de la partie neuve se montrent sans l'annonce une à une (ADR 0147). Rien ne
  casse ; la mise en scène de l'arrivée est seulement plus courte. Le corriger touche à
  l'interface : ce n'est pas dans ce changement.

## Ce qui n'est pas vérifié ici

- Le flux n'a jamais tourné : il ne se lance que depuis `main`, à la main. Le test du bloc tourne
  dans la CI d'une demande de fusion ; le poste de travail n'a ni Docker ni `psql`.
- La connexion à la base en ligne par le pooler n'a jamais été essayée depuis GitHub ; la
  documentation de Supabase en donne la forme. Si elle échoue, le second travail s'arrête avant
  le bloc, sans rien changer.
- Un verrou attendu plus de 15 secondes n'a pas de test (il en faudrait deux sessions) : c'est
  PostgreSQL qui l'arrête, et le bloc entier est annulé.

## Conséquences

- L'effacement est sans retour : le flux ne garde aucune copie de ce qui part (« On se fiche des
  parties actuelles »). Seules les sauvegardes propres à Supabase pourraient le rendre, selon
  l'offre du projet, ce qui n'est pas vérifié ici.
- Le flux reste dans le dépôt après usage : son garde-fou refuse toute nouvelle exécution, la
  saison 1 n'étant plus la dernière. Une autre remise à zéro demandera un autre bloc, un autre
  ADR et un autre accord écrit du propriétaire.
- La remise à zéro sera faite quand ce changement sera sur `main` et que quelqu'un, avec l'accord
  ci-dessus, lancera le flux en écrivant la phrase de confirmation.
