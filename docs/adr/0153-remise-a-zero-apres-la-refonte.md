# ADR 0153 — La remise à zéro de la base en ligne après la refonte v3

Date : 2026-12-22 · État : décidé par le propriétaire (20/12/2026 et 22/12/2026), construit, pas
encore lancé. C'est l'« accord écrit du propriétaire » que la règle B-27 demande pour un
effacement de données de joueurs. Il fait une exception, pour la saison d'essai seulement, à
l'ADR 0027 (« sont gardés pour toujours : le compte, la planche du Muséum, la médaille, le podium
et le récapitulatif ») : ici, seuls les comptes restent.

Changée en partie par l'ADR 0275 (30/12/2026) : le flux et les fichiers décrits ici, à usage unique, sont retirés du dépôt. Un bouton
réutilisable les remplace ; il garde les souvenirs et la table `ordres`.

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

Le même jour, une deuxième question, sur ce qui restait du premier brouillon, posée mot pour mot :

> « Une décision vous revient. La base en ligne contient encore 3 tables du tout premier
> brouillon du jeu, que personne n'a jamais retirées :
>
> - une liste de profils, avec 1 profil, lisible par n'importe qui sur internet ;
> - un ancien classement, vide ;
> - d'anciennes sauvegardes, protégées. Je n'ai pas pu compter leurs lignes.
>
> Le bouton s'arrête sans rien effacer dès qu'il trouve une table qu'il ne connaît pas. Tel
> quel, il refuserait donc de faire la remise à zéro.
>
> - A, que je recommande : les effacer avec le reste. Une ancienne décision prévoyait déjà de les
>   retirer, et le profil ne serait plus visible de tous.
> - B : les laisser telles quelles ; le bouton les ignore.
>
> A ou B ? »

Réponse : « A ».

Ce n'est pas de lui : ces trois tables (`profiles`, `leaderboard`, `saves`) ont été créées à la
main par `supabase/001_init.sql` et `002_droits.sql` de la branche `archive/brouillon-v1`,
jamais par une migration. Mesure du 22/12/2026 par l'API publique, en lisant seulement les
comptes : `profiles` a 1 ligne, lisible par la clé publique ; `leaderboard` en a 0 ; `saves`
répond 401 à la clé publique. Les retirer applique l'ADR 0007 (« Les anciennes tables de
sauvegarde sont retirées à la bascule »), qui ne l'avait jamais été.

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
     changé : il faut relire le bloc) ; il connaît les trois tables du brouillon ;
   - il abandonne s'il n'a pas obtenu tous ses verrous sur des tables en 15 secondes au total :
     une seule échéance, et avant chaque verrou sur une table `lock_timeout` reçoit ce qu'il en
     reste, y compris avant la lecture des comptes et le retrait des tables du brouillon, qui
     verrouillent aussi `auth.users`. Deux verrous pris ensuite n'ont pas de recalcul : le
     retrait de `delete_me()`, quand elle existe, et l'insert de la saison neuve, qui prend la
     séquence d'identité de `saisons`. Seul un changement de schéma concurrent peut les faire
     attendre ; ils gardent le dernier `lock_timeout` posé ;
   - il refuse de tourner si la base a une autre saison que la 1 : une deuxième exécution ne
     touche jamais la saison neuve ;
   - il finit par des vérifications : les 25 tables de partie vides, les tables et la fonction
     du brouillon retirées, aucun compte disparu, la saison neuve présente et lue par le serveur
     (`latestSeason`). Il ne compte pas les connexions (`gardiens`, `arrivees`,
     `abonnements_push`, `demenagements`, `marques_adresse`, `debits`) : aucune clé ne mène
     d'une table effacée vers elles (voir « Ce qui reste »), donc un tel compte ne verrait aucune
     perte due au bloc, alors qu'un désabonnement ou un ménage validé pendant le bloc le ferait
     échouer et annulerait tout. Le test du bloc vérifie qu'elles restent entières.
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
   - Le journal montre les comptes avant et après (les tables du brouillon comprises si elles
     sont là, « aucune » sinon, et si sa fonction est là), et le bilan du bloc : que des nombres et la
     date de la saison neuve. Aucun secret, aucun identifiant, aucune donnée personnelle.
   - Permissions du flux : `contents: read`, rien d'autre.
5. **Le test, dans l'essai à blanc seulement** : `supabase/tests/remise-a-zero.sql`, lancé par
   le premier travail du flux, avant la base en ligne, et pas par la CI de chaque demande de
   fusion. Il vérifie une opération faite une seule fois : dans la CI, la première migration qui
   ajouterait une table à `public` le ferait échouer (garde-fou « table inconnue ») et
   bloquerait toute mise en ligne. Il remplit chaque table de `public` et échoue s'il en manque
   une, lance le bloc, et vérifie que les parties sont effacées, que les comptes et les tables
   gardées sont intacts, que les trois tables du brouillon sont retirées, ainsi que sa fonction
   `delete_me()`, et qu'une deuxième exécution est refusée. Il lance aussi le bloc sans les
   tables ni la fonction du brouillon (le cas de l'essai à blanc), qui doit aller au bout. Ses
   contre-épreuves : une table ou une vue matérialisée inconnue (qui arrête le bloc sans citer le
   brouillon), une vue qui lit une table du brouillon, un compte disparu, une table de partie
   encore pleine, une saison neuve faussée. Chacune vérifie que le bloc lève son erreur ; qu'il
   n'ait alors rien changé vient de ce qu'il est un seul `do`, lancé en une seule transaction
   (`--single-transaction`, `supabase/operations/remise-a-zero.sh`).

## Ce qui part (25 tables, et les 3 tables et la fonction du brouillon)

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

- **Les trois tables du premier brouillon**, si elles sont là (ADR 0007, réponse « A » du
  22/12/2026) : `profiles` (les pseudos, lisibles par tous), `leaderboard` (l'ancien classement)
  et `saves` (les anciennes sauvegardes). Elles ne sont pas vidées mais retirées
  (`drop table if exists`, sans `cascade`), après les garde-fous, dans la même transaction et
  sous la même échéance de 15 secondes pour les verrous. Leurs règles d'accès, leurs droits
  (`002_droits.sql`), leurs index et leurs clés vers `auth.users` partent avec elles. Aucune ne
  pointe vers une autre, et aucune table du jeu ne pointe vers elles : l'ordre de retrait est
  sans effet. Un objet inattendu qui en dépendrait (une vue, par exemple) fait échouer et annuler
  tout le bloc. Sur une base où seules les migrations ont été rejouées, elles n'existent pas et
  rien ne change.
- **La fonction `public.delete_me()` du brouillon** (`001_init.sql`), si elle est là (pas vérifié
  en ligne : la mesure du 22/12 n'a lu que des tables). Elle efface le compte de celui qui
  l'appelle, avec les droits de son auteur (`security definer`, `search_path = public, auth`), et
  le brouillon donnait à tout joueur connecté (`authenticated`) le droit de l'appeler : sans la
  confirmation, la limite de débit ni le journal de `/supprimer` (`handleDelete`,
  `packages/server/src/account.ts`). Elle enfreint la règle B-10, et rien d'autre ne la retire.
  Ce n'est pas une décision du propriétaire : B-10 s'applique, et retirer une fonction n'efface
  aucune donnée de joueur (B-27). Elle part juste après les tables (`drop function if exists`,
  sans `cascade`), dans la même transaction ; le bloc vérifie à la fin qu'elle n'est plus là.
  Absente, rien ne change. `/supprimer` reste la seule façon d'effacer un compte.

## Ce qui reste (19 tables, et tout `auth`)

La prochaine remise à zéro, un autre bloc, devra compter les amis en attente (ADR 0209, « Ce qui efface les parties
aujourd'hui ») : sinon, un ami arrivé au palier 4 et pas encore compté serait perdu. Dans sa transaction, elle devra :

1. verrouiller aussi `codes_ami`, en mode `exclusive`, après `places` et juste avant `etats_joueur` ;
2. après ses verrous et avant d'effacer `etats_joueur`, appeler `compter_amis` pour chaque inviteur qui a une
   invitation en attente, avec les chiffres de `data` et la saison qui finit, sans borne (écart à B-12, dit dans
   l'ADR 0209) ;
3. écrire chaque réponse par `noter_gestes` : `friendCounted`, `friendSameAddress`, `friendTenth`,
   `friendThirtieth`.

Depuis le 25/12/2026 (ADR 0194, point 10), le bloc garde aussi `codes_ami`, `invitations` et `amities`, et
`nouvelles_ami` (ADR 0199, point 11). Depuis le 26/12/2026 (ADR 0214), il garde aussi `comptes_ayant_joue` et `passage_visiteurs`.
Depuis le 27/12/2026, il garde aussi `demandes_ami` (ADR 0225), `noms` et `noms_precedents`, et efface `palmares_apex` avec `palmares` (ADR 0228, point 17). Il garde encore
`signalements_nom`, `signalements_nom_joueurs` et `noms_retires` (ADR 0230, point 22) :
26 tables partent. Il garde aussi `passages` (ADR 0237) et, depuis le 29/12/2026, `rythmes_joueur` et `passage_rythmes` (ADR 0257).

- **Les comptes et leurs connexions** : aucune donnée de `auth` n'est touchée (comptes,
  identités, sessions, jetons). Quand les tables du brouillon existent, les déclencheurs de leurs
  clés vers `auth.users` partent avec elles, et `auth.users` est verrouillée (ACCESS EXCLUSIVE)
  jusqu'à la fin du bloc ; sans elles, `auth.users` est seulement lue (ACCESS SHARE, sous le
  reste de l'échéance), pour vérifier qu'aucun compte ne disparaît. Restent aussi
  `gardiens`, `arrivees`, `abonnements_push`, `demenagements`, `marques_adresse`, `debits`.
- **Les avis et les mesures d'audience** : `avis`, `presences`, `usage_ordres`, `usage_refus`,
  `usage_gestes`, `stats_notifications`, `stats_demenagements`, `appels_pousser`.
- **Les mesures de la saison 1, sans nom de joueur** : `parts_mutations`, `mesures_terre`,
  `mesures_heros`, `mesures_reserve`, rangées sous la saison 1, invisibles en jeu.
- **La ligne de la saison 1** dans `saisons` ; la saison neuve s'y ajoute.

Aucune table gardée ne pointe vers une table effacée : le sens des clés est toujours « partie →
compte », jamais l'inverse (relu contre chaque `references` de `supabase/migrations`).

Du brouillon, ne reste que le droit `usage` sur le schéma `public` (`002_droits.sql`) : Supabase
le donne de toute façon. Les fichiers SQL du brouillon n'ont ni déclencheur ni autre fonction que
`delete_me()`.

## Ce qui arrive à un joueur connecté

- **Pendant le bloc** (tous ses verrous sur des tables en 15 secondes au total, puis un seul
  `truncate`) : une requête qui n'a encore pris aucune des tables du bloc attend ses verrous.
  Pour deux paires, le bloc prend les tables dans l'ordre du jeu : `attaques` avant
  `etats_joueur`, comme `regler_attaque` ; `etats_joueur` avant `ordres`, comme `enregistrer`.
  Il ne suit pas l'ordre de tous les verrous du jeu : aucun ordre ne le peut, car d'autres appels
  prennent ces tables dans un autre ordre, et forment ensemble un cycle :
  - `regler_attaque` prend `attaques`, puis `notifications_prevues` par le déclencheur
    `attaques_prevenir` ;
  - `noter_attaque` prend `places` et `vitrines`, puis `attaques`, puis `saisons` par le
    contrôle de clé ;
  - `transferer` et `reprendre_partie` prennent `auth.users`, puis `etats_joueur`, puis `ordres`, `places`,
    `fins_de_saison`, `planches`, `marques_adresse` et `sanctions`, puis `codes_ami` (ADR 0209) ;
  - `enregistrer_coffres_ami` prend `etats_joueur`, puis `codes_ami` (ADR 0205) ;
  - la première écriture d'une partie (`enregistrer` insère dans `etats_joueur`, puis sa clé
    vers `saisons`, déjà verrouillée par le bloc, la fait attendre) peut se bloquer avec le bloc,
    qui attend `etats_joueur` ;
  - quand les tables du brouillon existent, leur retrait verrouille `auth.users` (ACCESS
    EXCLUSIVE), après la boucle des verrous, sous le reste de l'échéance, et jusqu'à la fin du
    bloc. Toute requête d'auth (connexion, jeton) attend alors la fin du bloc, et une suppression
    de compte (`/supprimer`) peut se bloquer avec lui.

  Si l'un d'eux tourne pendant la prise des verrous, il peut se bloquer avec le bloc. PostgreSQL
  arrête alors l'un des deux : si c'est le bloc, rien n'est changé et on relance le flux.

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
  serveur, `HALL_OF_FAME_MS` ; une minute depuis l'ADR 0228), puis il se vide.
- **Les pas de l'arrivée** repartent de zéro : « Naître » les remet à zéro (`onBorn`,
  `packages/client/src/game/useArrival.ts`), et ils sont recomptés pour la partie neuve.
- **Seuls les onglets déjà vus** (`o27.onglets.v1`) et déjà annoncés (`o27.onglets-annonces.v1`,
  depuis le 23/12/2026) restent sur l'appareil : le client ne les
  oublie qu'en cas de nouvelle partie, de compte effacé ou de retour par e-mail
  (`forgetArrival`), pas quand la saison change. Sur un appareil qui a déjà joué, les onglets de
  la partie neuve se montrent sans l'annonce une à une (ADR 0147). Rien ne casse ; la mise en
  scène de l'arrivée est seulement plus courte. Le corriger touche à l'interface : ce n'est pas
  dans ce changement.

## Ce qui n'est pas vérifié ici

- Le flux n'a jamais tourné : il ne se lance que depuis `main`, à la main. Le poste de travail
  n'a ni Docker ni `psql`. Le test du bloc a tourné dans la CI de la demande de fusion, avec une
  étape temporaire, retirée ensuite : elle cassait le bloc ou le test de sept façons, et chaque
  fois le test échouait avec le message attendu. Pour les tables du brouillon, une deuxième
  étape temporaire, retirée aussi, l'a relancé : il passait ; cinq mutations du bloc (le
  brouillon inconnu du bloc, gardé, retiré en cascade, gardé sans la vérification du bloc, retiré
  sans `if exists`) le faisaient échouer chacune avec le message attendu ; et le bouton entier,
  sur une base qui avait les trois tables, les retirait puis refusait une deuxième exécution.
  Pour la fonction `delete_me()`, une troisième étape temporaire, retirée aussi, a refait ces
  cinq mutations et en a ajouté trois (la ligne `drop function` retirée, retirée avec la
  vérification du bloc, `drop function` sans `if exists`) : chacune faisait échouer le test avec
  le message attendu ; le bouton entier, sur une base qui avait aussi la fonction, la retirait et
  gardait le compte. Désormais, il ne tourne que dans l'essai à blanc du flux.
- La connexion à la base en ligne par le pooler n'a jamais été essayée depuis GitHub ; la
  documentation de Supabase en donne la forme. Si elle échoue, le second travail s'arrête avant
  le bloc, sans rien changer.
- Le rôle par lequel le pooler se connecte doit pouvoir vider les 25 tables (`truncate`) et
  retirer les trois tables et la fonction du brouillon (`drop`). Le propriétaire des tables,
  celui qui joue les migrations, le peut ; les objets du brouillon ont été créés depuis l'éditeur
  SQL de Supabase, donc sans doute par ce même rôle. Ni l'un ni l'autre n'a été vérifié en ligne.
  Sinon, le bloc échoue sans rien changer.
- Des verrous attendus plus de 15 secondes au total n'ont pas de test à deux sessions : c'est
  PostgreSQL qui arrête l'attente (`lock_timeout`), ou le bloc lui-même quand l'échéance est
  déjà passée (vérifié par l'une des sept mutations), et le bloc entier est annulé. Cela vaut
  aussi pour les deux verrous sur `auth.users` pris hors de la boucle : la lecture des comptes
  (ACCESS SHARE, toujours) et le retrait des tables du brouillon (ACCESS EXCLUSIVE, quand elles
  existent). Juste avant chacun, le bloc recalcule le reste de l'échéance et le donne à
  `lock_timeout`, ou s'arrête s'il n'en reste rien. Une quatrième étape temporaire de la CI,
  retirée aussi, l'a vérifié : l'échéance passée juste avant la lecture des comptes, puis juste
  avant le retrait des tables du brouillon, faisait chaque fois échouer le test avec « Verrous non
  obtenus en 15 secondes » ; les huit mutations des deuxième et troisième étapes échouaient
  encore comme attendu.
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
