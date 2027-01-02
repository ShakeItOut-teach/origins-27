-- La remise à zéro de la base en ligne après la refonte v3 (ADR 0153) : les parties de la
-- saison 1 s'effacent, les comptes et leurs connexions restent, une saison neuve commence.
--
-- Ce n'est pas une migration : une migration se rejoue sur toute base neuve et ne perd jamais
-- de données de joueurs (règle B-11). C'est une opération unique, lancée à la main par le flux
-- « Remise à zéro de la saison » (`.github/workflows/remise-a-zero.yml`), après un essai à
-- blanc sur une base jetable. Testée par `supabase/tests/remise-a-zero.sql`.
--
-- Un seul bloc `do`, donc une seule transaction : à la moindre erreur, ou si une vérification
-- échoue, tout est annulé et la base reste telle qu'avant. Garde-fous :
--   1. il refuse de tourner s'il trouve dans `public` une table qu'il ne connaît pas (le schéma
--      a changé depuis ce fichier : il faut le relire) ; il connaît les trois tables du premier
--      brouillon, qu'il retire si elles sont là (ADR 0007) ;
--   2. il abandonne s'il n'a pas obtenu tous ses verrous sur des tables en 15 secondes au total ;
--   3. il refuse de tourner si la base a une autre saison que la 1 : une deuxième exécution
--      n'efface donc jamais la saison neuve ;
--   4. il se termine par des vérifications : tables des parties vides, tables et fonction du
--      brouillon retirées, aucun compte disparu, saison neuve présente et lue par le serveur.
-- Les trois tables du premier brouillon (`profiles`, `saves`, `leaderboard`, créées à la main par
-- `supabase/001_init.sql` de la branche `archive/brouillon-v1`, jamais par une migration) et sa
-- fonction `delete_me()` sont retirées dans la même transaction, après les garde-fous ;
-- absentes, rien ne change.
-- Il n'écrit dans le journal que des nombres : aucun identifiant, aucune donnée personnelle.

do $$
declare
  -- Ce qui part (27 tables), dans l'ordre où le bloc les verrouille (étape 2) : les parties,
  -- les combats, les alliances, puis les souvenirs de la saison 1 (podium, Hall of Fame,
  -- Muséum, triche).
  v_effacees constant text[] := array[
    'notifications_prevues', 'renforts', 'attaques', 'espionnages', 'signalements_messages',
    'masques_discussion', 'messages_alliance', 'votes_chef', 'guerres', 'vitrines', 'prises',
    'fins_de_saison', 'clotures_monde', 'podium_lignes', 'podium_lignees',
    'podiums', 'palmares_apex', 'palmares', 'planches', 'sanctions', 'signalements_comptes',
    'signalements_triche', 'annonces_heros', 'places', 'sauvegardes', 'etats_joueur', 'ordres'
  ];
  v_gardees constant text[] := array[
    'saisons', 'gardiens', 'arrivees', 'abonnements_push', 'demenagements', 'marques_adresse',
    'debits', 'avis', 'presences', 'parts_mutations', 'mesures_terre', 'mesures_heros',
    'mesures_reserve', 'usage_ordres', 'usage_refus', 'usage_gestes', 'stats_notifications',
    'stats_demenagements', 'appels_pousser', 'codes_ami', 'invitations', 'amities',
    'nouvelles_ami', 'demandes_ami', 'comptes_ayant_joue', 'passage_visiteurs',
    'noms', 'noms_precedents', 'signalements_nom', 'signalements_nom_joueurs', 'noms_retires',
    'passages', 'rythmes_joueur', 'passage_rythmes'
  ];
  -- Ce qui est retiré s'il est là (3 tables du premier brouillon) : aucune ne pointe vers une
  -- autre, toutes pointent vers `auth.users`, et aucune table du jeu ne pointe vers elles.
  v_brouillon constant text[] := array['profiles', 'saves', 'leaderboard'];
  v_brouillon_la text[];
  v_inconnues text;
  v_saisons bigint;
  v_derniere bigint;
  v_graine bigint;
  v_comptes uuid[];
  v_bilan jsonb := '{}'::jsonb;
  v_t text;
  v_n bigint;
  v_fin timestamptz;
  v_reste bigint;
  v_neuve bigint;
  v_lue record;
begin
  -- 1. Le bloc connaît chaque table de `public` (une vue matérialisée garde aussi des lignes).
  select string_agg(c.relname, ', ' order by c.relname) into v_inconnues
  from pg_catalog.pg_class c
  join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r', 'p', 'f', 'm')
    and c.relname <> all (v_effacees || v_gardees || v_brouillon);
  if v_inconnues is not null then
    raise exception 'Tables inconnues de la remise à zéro : %. Rien n''est effacé : relire le bloc.',
      v_inconnues;
  end if;
  v_brouillon_la := array(
    select c.relname::text
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p', 'f', 'm')
      and c.relname = any (v_brouillon)
    order by c.relname
  );

  -- 2. Les verrous : la saison d'abord, puis ce qui part. Une requête du jeu qui n'a encore pris
  -- aucune de ces tables attend la fin du bloc. Pour deux paires, le bloc suit l'ordre du jeu :
  -- `attaques` avant `etats_joueur` (`regler_attaque`), `etats_joueur` avant `ordres`
  -- (`enregistrer`). D'autres appels prennent ces tables dans un autre ordre (`regler_attaque`
  -- par le déclencheur `attaques_prevenir`, `noter_attaque`, `transferer`, la première écriture
  -- d'une partie) : aucun ordre ne les satisfait tous (ADR 0153, « Ce qui arrive à un joueur
  -- connecté »). Si l'un d'eux tourne pendant la prise des verrous, PostgreSQL arrête l'un des
  -- deux : si c'est le bloc, rien n'est changé et on relance le flux. Les tables du brouillon, que
  -- le jeu ne lit jamais, viennent en dernier, si elles sont là. Hors de cette boucle, deux
  -- verrous de plus portent sur `auth.users`, chacun sous le reste de l'échéance : la lecture des
  -- comptes (étape 3, ACCESS SHARE) et, si les tables du brouillon sont là, leur retrait (étape 4,
  -- ACCESS EXCLUSIVE). Tous les verrous sur des tables ont 15 secondes au total : avant chaque
  -- verrou sur une table, `lock_timeout` reçoit ce qu'il reste de cette échéance, jamais 0 (0
  -- voudrait dire « attendre sans fin »). Deux verrous pris ensuite n'ont pas de recalcul : le
  -- retrait de `delete_me()`, quand elle existe, et l'insert de la saison neuve, qui prend la
  -- séquence d'identité de `saisons`. Seul un changement de schéma concurrent peut les faire
  -- attendre ; ils gardent le dernier `lock_timeout` posé. `clock_timestamp()` : l'heure réelle,
  -- qui avance pendant le bloc.
  v_fin := clock_timestamp() + interval '15 seconds';
  foreach v_t in array array['saisons'] || v_effacees || v_brouillon_la loop
    v_reste := floor(extract(epoch from v_fin - clock_timestamp()) * 1000);
    if v_reste <= 0 then
      raise exception 'Verrous non obtenus en 15 secondes : rien n''est effacé.';
    end if;
    perform set_config('lock_timeout', v_reste::text, true);
    execute format('lock table public.%I in access exclusive mode', v_t);
  end loop;

  -- 3. La base est celle d'avant la remise à zéro : une seule saison, la 1.
  select count(*), max(s.id) into v_saisons, v_derniere from public.saisons s;
  if v_saisons <> 1 or v_derniere is distinct from 1 then
    raise exception 'La dernière saison n''est pas la 1 (% saisons, la dernière est la %) : la remise à zéro a déjà eu lieu, ou la base a changé. Rien n''est effacé.',
      v_saisons, v_derniere;
  end if;
  -- La saison neuve garde la goutte de la saison 1.
  select s.graine into strict v_graine from public.saisons s where s.id = 1;

  -- Les comptes, relus à la fin pour vérifier qu'aucun ne disparaît. Cette lecture verrouille
  -- `auth.users` en ACCESS SHARE jusqu'à la fin du bloc (elle ne gêne ni connexion ni
  -- suppression de compte, seulement un verrou ACCESS EXCLUSIVE sur la table) : elle a, elle
  -- aussi, le reste de l'échéance de 15 secondes, recalculé ici.
  v_reste := floor(extract(epoch from v_fin - clock_timestamp()) * 1000);
  if v_reste <= 0 then
    raise exception 'Verrous non obtenus en 15 secondes : rien n''est effacé.';
  end if;
  perform set_config('lock_timeout', v_reste::text, true);
  v_comptes := array(select u.id from auth.users u);

  -- 4. L'effacement : le bilan d'abord, puis un seul `truncate` des 27 tables, en un temps qui ne
  -- dépend pas du nombre de lignes, puis le retrait des tables du brouillon. Sans `cascade` : une
  -- table gardée qui pointerait vers une table effacée, ou un objet inattendu qui dépendrait d'une
  -- table du brouillon (une vue), fait échouer le bloc au lieu de partir avec elle. Leurs règles
  -- d'accès, droits, index et clés partent avec elles.
  foreach v_t in array v_effacees || v_brouillon_la loop
    execute format('select count(*) from public.%I', v_t) into v_n;
    v_bilan := v_bilan || jsonb_build_object(v_t, v_n);
  end loop;
  execute 'truncate table '
    || (select string_agg(format('public.%I', t), ', ') from unnest(v_effacees) as t);
  -- Retirer les tables du brouillon retire aussi leurs clés vers `auth.users` : PostgreSQL
  -- verrouille alors `auth.users` en ACCESS EXCLUSIVE jusqu'à la fin du bloc. Toute requête
  -- d'auth attend ; une suppression de compte (`/supprimer`) peut se bloquer avec le bloc, et
  -- PostgreSQL arrête alors l'un des deux. Ce verrou n'est pas dans la boucle de l'étape 2 : il a
  -- le reste de l'échéance de 15 secondes, recalculé ici. Sans tables du brouillon, `auth.users`
  -- est seulement lue (ACCESS SHARE, sous le reste de l'échéance), pour vérifier qu'aucun compte
  -- ne disparaît.
  if cardinality(v_brouillon_la) > 0 then
    v_reste := floor(extract(epoch from v_fin - clock_timestamp()) * 1000);
    if v_reste <= 0 then
      raise exception 'Verrous non obtenus en 15 secondes : rien n''est effacé.';
    end if;
    perform set_config('lock_timeout', v_reste::text, true);
  end if;
  drop table if exists public.profiles, public.saves, public.leaderboard;
  -- La fonction du brouillon qui efface le compte de celui qui l'appelle, avec les droits de son
  -- auteur et sans `search_path` vide (règle B-10) : seul `/supprimer` doit effacer un compte.
  drop function if exists public.delete_me();

  -- 5. La saison neuve : elle commence à l'instant, monde 1, place 0.
  insert into public.saisons (debut, graine) values (now(), v_graine) returning id into v_neuve;

  -- 6. Les vérifications : une seule qui échoue annule tout le bloc.
  if exists (
    select 1 from unnest(v_comptes) as k(id)
    where not exists (select 1 from auth.users u where u.id = k.id)
  ) then
    raise exception 'Vérification : un compte a disparu. Tout est annulé.';
  end if;
  foreach v_t in array v_effacees loop
    execute format('select count(*) from public.%I', v_t) into v_n;
    if v_n <> 0 then
      raise exception 'Vérification : % a encore % lignes. Tout est annulé.', v_t, v_n;
    end if;
  end loop;
  if exists (
    select 1
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname = any (v_brouillon)
  ) then
    raise exception 'Vérification : une table du brouillon est encore là. Tout est annulé.';
  end if;
  if to_regprocedure('public.delete_me()') is not null then
    raise exception 'Vérification : la fonction du brouillon est encore là. Tout est annulé.';
  end if;
  -- La saison que le serveur lira (`latestSeason`, packages/server/src/season.ts).
  select s.id, s.debut, s.graine, s.prochaine_place, s.monde_ouvert into v_lue
  from public.saisons s
  where s.debut <= now()
  order by s.debut desc
  limit 1;
  if (select count(*) from public.saisons) <> 2 or v_lue.id is distinct from v_neuve
    or v_lue.debut <> now() or v_lue.graine <> v_graine or v_lue.prochaine_place <> 0
    or v_lue.monde_ouvert <> 1 then
    raise exception 'Vérification : la saison neuve n''est pas celle attendue (%). Tout est annulé.',
      to_jsonb(v_lue);
  end if;

  raise notice 'Remise à zéro faite. Effacé : %. Comptes gardés : %. Saison % ouverte le %.',
    v_bilan, cardinality(v_comptes), v_neuve, now();
end;
$$;
