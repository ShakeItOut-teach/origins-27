# ADR 0275 — Un bouton réutilisable ouvre une saison neuve et garde les comptes

Date : 2026-12-30 · État : proposée ; ce que le propriétaire a dit est cité entre guillemets, le reste est un choix de Claude, à confirmer.
Branche `ouvrir-saison-bloc`, partie de `prochaine-version` (8d431dc0). **Aucun effacement n'est accordé par cette décision** : elle construit
le bouton, elle ne le lance pas. Chaque usage en ligne demande un accord écrit du propriétaire pour cette saison-là (B-27).

Change en partie l'ADR 0153 : son flux et ses fichiers, qui ne servaient qu'une fois, sont retirés, et la table `ordres` n'est plus vidée.
Change en partie l'ADR 0187 : le titre d'APEX se lit dans la planche de la dernière saison jouée en entier, pas toujours celle « juste avant ».
Complète l'ADR 0209 : ce qu'elle demandait à la prochaine remise à zéro est fait ici.

Fichiers de la barrière touchés (C-02), aucun contrôle retiré ni assoupli :

- `.github/workflows/ouvrir-saison.yml` (ajouté) : le bouton ;
- `.github/workflows/remise-a-zero.yml` (retiré) : l'ancien bouton, à usage unique ;
- `.github/workflows/ci.yml` : une étape de plus au travail « Base de données » ;
- `docs/regles/dette.json` : trois lignes en moins, celles des fichiers retirés.

## Contexte

La remise à zéro du 22/12/2026 refusait toute saison autre que la 1. Le propriétaire, mot pour mot :

- le 22/12/2026 : « on créera un deuxième bouton pour un restart des serveurs et cette fois ci avec les données gardées comme prévu dans ce que
  j'avais dit, le hall of fame de la saison passée les podiums et le museum. » ;
- le 30/12/2026, quand on lui dit que l'ancien bouton « ne servait qu'une fois et refuserait de repartir » : « Il serait bien qu'on ait ce genre
  de bouton utilisable à volonté non ? » ;
- le 30/12/2026, à la question « Quelle version veux-tu que je prépare : la simple, qui garde les comptes, ou la totale, qui ne garde que le
  tien ? » : « La version qui garde les comptes pour préparer les nouvelles saisons. »

Ajouter une ligne dans `saisons` ne suffit pas : le serveur rend à chacun sa partie, même d'une saison finie. Il faut vider les parties dans la
même transaction.

## Décision

### 1. Un seul bloc, deux usages

`public.ouvrir_saison (p_usage, p_phrase, p_debut, p_graine, p_reglages)`, posée par migration. La créer n'efface rien. Elle rend un bilan fait
de nombres. Une fonction est une seule transaction : à la moindre erreur, rien n'est changé.

| Usage         | Bouton                | Quand                                 | Phrase, avec le numéro de la dernière saison  |
| ------------- | --------------------- | ------------------------------------- | --------------------------------------------- |
| `suivante`    | « Ouvrir maintenant » | la saison est finie, palmarès complet | `OUVRIR-APRES-SAISON-2`                       |
| `recommencer` | « Recommencer »       | la saison est encore en cours         | `EFFACER-LES-PARTIES-DE-LA-SAISON-2-EN-COURS` |

La saison neuve prend le numéro suivant : une phrase déjà servie est donc toujours refusée. C'est ce qui bloque une deuxième exécution.
Le numéro ne saute pas après un essai annulé : la séquence est recalée sur la dernière saison, sous verrou.

Elle refuse, sans rien changer :

- une phrase qui n'est pas celle de l'usage et de la dernière saison ;
- `suivante` avant la fin (`debut` + 27 jours), ou si le palmarès n'est pas complet : podium pas prêt (`pret_le`), rangs pas tous numérotés
  (`rangs_finis_le`), ou un monde compté sans sa ligne au Hall of Fame. Une saison que personne n'a jouée n'a pas de palmarès : elle passe ;
- `recommencer` une fois la saison finie : ce serait un moyen de perdre le palmarès sans le dire ;
- une table de `public` pas classée, classée mais absente, ou gardée alors qu'elle partirait en cascade avec une table vidée ;
- des verrous pas obtenus en quinze secondes ; un début dans l'avenir, vieux de plus d'une heure, ou avant la fin de la saison d'avant ; une
  graine hors bornes ; un réglage absent.

### 2. Table par table

Le classement est une table, `public.sort_des_tables`. Une migration qui crée une table y ajoute sa ligne, sinon la CI échoue le jour même
(`supabase/tests/ouvrir-saison.sql`), au lieu d'une surprise le jour J. Quatre sorts :

| Sort       | Tables                                                                                                                                                                                                                                 |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `archivee` | `etats_joueur`, `places`, `vitrines` : copiées trente jours, puis vidées                                                                                                                                                               |
| `effacee`  | `attaques`, `espionnages`, `guerres`, `masques_discussion`, `messages_alliance`, `notifications_prevues`, `prises`, `renforts`, `sauvegardes`, `signalements_messages`, `votes_chef`                                                   |
| `souvenir` | `palmares`, `palmares_apex` (Hall of Fame), `podiums`, `planches` (Muséum), `amities`, `noms`, `rangs_saison` : gardées, et recomptées à la fin, le bloc s'annule si une ligne manque                                                  |
| `gardee`   | toutes les autres : `saisons`, `ordres`, la clôture (`fins_de_saison`, `clotures_monde`, `podium_lignes`, `podium_lignees`), les amis, les noms, les connexions, les avis, la triche, les mesures. Leurs purges habituelles continuent |

**`ordres` est gardée**, contrairement au 22/12. Un ordre envoyé juste avant la fin, dont la réponse s'est perdue, peut repartir après
l'ouverture. Table vidée, il s'appliquerait à la partie neuve ; gardée, il est reconnu et ne change rien (B-05).

**`attaques` est vidée par `delete`**, le reste par `truncate`. `signalements_comptes`, gardée, pointe vers elle (`on delete set null`), et
PostgreSQL refuse alors de la tronquer. Le signalement reste, il ne nomme plus l'attaque. La conception ne l'avait pas vu ; le premier essai, si.

**Ce que devient chaque donnée quand on recommence en pleine saison.** Le même classement, avec ces différences :

| Donnée                                       | « Ouvrir maintenant »                 | « Recommencer »                                                                         |
| -------------------------------------------- | ------------------------------------- | --------------------------------------------------------------------------------------- |
| la partie de chacun                          | figée, puis copiée et effacée         | **perdue**, seule la copie de trente jours reste                                        |
| Hall of Fame, podium, planche au Muséum      | écrits par la clôture                 | **aucun pour la saison interrompue** ; ceux des saisons d'avant restent                 |
| rang                                         | recopié                               | aucun                                                                                   |
| titre d'APEX gagné la saison d'avant         | celui de la saison finie le remplace  | **gardé** : la saison interrompue ne compte pas (`saisons.interrompue`, `apexTitle.ts`) |
| amis arrivés au palier 4, pas encore comptés | comptés avant d'effacer               | pareil                                                                                  |
| coffres d'ami gagnés, pas ouverts            | gardés                                | pareil ; les trente amis payés par saison repartent de zéro                             |
| avertissements pour triche                   | ne comptent plus dans la saison neuve | pareil : un avertissement de la saison interrompue ne compte plus                       |
| comptes, noms, amis, réglages                | gardés                                | pareil                                                                                  |

### 3. L'ordre des verrous

1. Tous les comptes (`auth.users`, `for key share`, par identifiant croissant) : une suppression de compte attend, une connexion non.
2. `saisons`, puis les tables à vider par ordre alphabétique, puis `codes_ami` (`exclusive`), puis `etats_joueur` en dernier (ADR 0209).
3. Les souvenirs, en lecture seule (`share`).

`lock_timeout` est recalculé avant chaque verrou, sur une échéance commune de quinze secondes. Comme le 22/12, un appel du jeu peut tenir ces
tables dans un autre ordre : PostgreSQL arrête alors l'un des deux. Si c'est l'ouverture, rien n'est changé et on relance.

### 4. Une partie qui naît pendant l'ouverture

Une requête partie juste avant l'ouverture connaît encore l'ancienne saison. En pleine saison, elle y écrirait une partie neuve, et ce joueur
resterait dans une saison remplacée. `saisons.remplacee_le` est posée par le bloc, et un déclencheur refuse toute naissance dans une saison
remplacée. `enregistrer` répond alors « faux », le serveur 409, et l'appareil redemande : il naît dans la saison neuve.

### 5. Les copies de trente jours et les rangs

`archives.lignes` : une ligne par ligne copiée, en `jsonb`, donc une colonne ajoutée demain sera copiée sans rien changer. Le schéma est fermé à
tous, au serveur aussi. La copie s'efface avec le compte (`on delete cascade`), suit le compte si une partie est portée, et part après trente
jours (`purger_archives`, lancée par une visite, au plus une fois par heure, par lots de 500 ; la base refuse d'effacer plus tôt). Elle sert à
réparer à la main une erreur vue tout de suite. Dès que des joueurs ont rejoué, on ne revient plus en arrière.

`rangs_saison` garde pour toujours le rang de chacun au monde et à la saison. Il n'est aujourd'hui que dans `fins_de_saison`, effacée trente jours
après la fin, alors que les médailles acceptées le 30/11/2026 (ADR 0026) ne sont pas construites. Si deux comptes n'en font qu'un, le meilleur
rang reste.

### 6. Les amis en attente

`compter_amis` lit le palier dans la partie. Le bloc l'appelle donc pour chaque inviteur en attente **avant** d'effacer, avec la saison qui
finit, et écrit la mesure par `noter_gestes`, au plafond des gestes. L'écart à B-12 (une boucle sans borne) est celui, assumé, de l'ADR 0209.

### 7. Les chiffres viennent de `data`

Les 27 jours, les règles des amis, le plafond des gestes et les graines sont donnés à la fonction (B-03). Ils sont dans
`supabase/operations/ouvrir-saison-reglages.json`, pour que le travail qui tient les secrets n'installe aucun paquet. C'est une copie ;
`packages/server/src/openSeason.test.ts` échoue si elle s'écarte de `packages/data`. La conception les avait oubliés.

### 8. La carte de l'océan (la graine)

Par défaut : dans la liste `SEASON_OPENING.worldSeeds`, **la première graine jamais jouée**, sinon celle jouée il y a le plus longtemps. La liste
est faite des huit mondes que l'équilibrage rejoue à chaque changement (`packages/bots/mondes`) ; un essai lie les deux. Pourquoi : les saisons
1 et 2 avaient la même carte (graine 27), et l'ADR 0066 retient « un océan neuf à chaque saison » ; et une carte jamais mesurée peut être plus
dure ou plus facile sans qu'on le sache. L'ordre met d'abord 22, 44 et 55, sur lesquelles aucun ADR ne note d'écart. Le bouton accepte un autre
nombre.

### 9. Le bouton

GitHub, « Actions », « Ouvrir une saison », « Run workflow », depuis `main` :

- **Essayer** : ne touche jamais à la base en ligne ;
- **Ouvrir maintenant** et **Recommencer** : l'essai d'abord, puis la même commande en ligne.

L'essai démarre une base jetable, joue le test du bloc, puis les commandes d'en ligne dans les deux usages, et vérifie les refus. Le journal
montre des nombres. `VERBOSITY=terse` retire le détail des erreurs de PostgreSQL, qui peut contenir l'identifiant d'un compte.

« Préparer » (ouvrir à l'heure dite) n'est pas fait ici. `p_debut` est là pour lui : une tâche lancée quelques minutes après l'heure ouvrira la
saison à l'heure exacte.

## À confirmer

Les quatre premières questions ont été posées au propriétaire ; **aucune n'est tranchée**.

1. **La date** de la prochaine ouverture.
2. **Les coffres d'ami gagnés mais pas ouverts** : gardés, par défaut.
3. **La copie de trente jours** : faite, par défaut. Si c'est oui, une phrase est à ajouter à « Ce que nous gardons » (`legal.ts`) avant la
   première ouverture ; ce fichier est modifié par la branche `purge-ordres`, il n'est donc pas touché ici.
4. **La suite des saisons** : enchaîner, ou attendre le 1er du mois.
5. L'ordre des graines (partie 8), et le titre d'APEX gardé quand on recommence (partie 2).

## Contrôles

- `supabase/tests/ouvrir-saison.sql` (CI et bouton) : une base remplie, chaque refus, avec la preuve que rien n'a bougé ; les deux usages ;
  comptes, noms, amis, Muséum, podiums, Hall of Fame intacts ; ordre d'avant sans effet ; copies, purge, droits.
- `supabase/tests/deux-sessions-ouverture.cjs` (CI) : deux ouvertures en même temps ; une partie qui naît pendant l'ouverture.
- `supabase/tests/ouvrir-saison-essai.sh` (CI et bouton) : les commandes d'en ligne.
- `packages/server/src/openSeason.test.ts` : l'ancien joueur qui revient, l'ordre renvoyé, la purge.

**Où le SQL a tourné.** Sur le poste qui l'a écrit, dans PGlite 0.6.3 (PostgreSQL 19, un seul client), hors du dépôt : toutes les migrations,
`acces.sql`, `ouvrir-saison.sql`, le script d'essai avec un faux `psql`, et le vrai serveur branché sur cette base, d'une clôture complète à la
visite d'après. **Pas exécutés** : l'essai à deux sessions, le bouton, le vrai PostgreSQL 17 de Supabase. La CI jouera le premier et le dernier.

**Durée mesurée** dans PGlite : 0,8 s pour 5 000 comptes, 510 parties (37 Mo de copies) et 20 000 attaques.

## Conséquences

- Pendant l'ouverture, les requêtes du jeu attendent, puis repartent. Un joueur présent voit une partie neuve à sa requête suivante.
- La page Amis se rouvre au palier 4 de la saison neuve, comme à la première : les amitiés sont gardées, mais cachées jusque-là.
- Il faut ouvrir dans les trente jours après la fin : au-delà, `fins_de_saison` est effacée et les rangs ne peuvent plus être recopiés.
- Une clôture qui n'avance que si des joueurs viennent (conception, branche 3) peut bloquer « Ouvrir maintenant ». Le refus le dit ; ce filet
  n'est pas fait ici.
- Comme le 22/12, le garde de branche arrête une erreur, pas une copie modifiée du flux (ADR 0017).
