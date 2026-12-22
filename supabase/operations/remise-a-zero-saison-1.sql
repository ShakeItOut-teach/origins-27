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
--      a changé depuis ce fichier : il faut le relire) ;
--   2. il abandonne si un verrou n'est pas obtenu en 15 secondes ;
--   3. il refuse de tourner si la base a une autre saison que la 1 : une deuxième exécution
--      n'efface donc jamais la saison neuve ;
--   4. il se termine par des vérifications : tables des parties vides, aucun compte disparu,
--      tables de connexion entières, saison neuve présente et lue par le serveur.
-- Il n'écrit dans le journal que des nombres : aucun identifiant, aucune donnée personnelle.

do $$
declare
  -- Ce qui part (25 tables), les filles avant leurs mères : les parties, les combats, les
  -- alliances, puis les souvenirs de la saison 1 (podium, Hall of Fame, Muséum, triche).
  v_effacees constant text[] := array[
    'notifications_prevues', 'renforts', 'attaques', 'espionnages', 'signalements_messages',
    'masques_discussion', 'messages_alliance', 'votes_chef', 'guerres', 'vitrines', 'prises',
    'fins_de_saison', 'clotures_monde', 'podium_lignes', 'podium_lignees',
    'podiums', 'palmares', 'planches', 'sanctions', 'signalements_comptes', 'signalements_triche',
    'places', 'sauvegardes', 'ordres', 'etats_joueur'
  ];
  -- Ce qui reste (19 tables) : les saisons, les connexions, les avis et les mesures sans partie.
  v_gardees constant text[] := array[
    'saisons', 'gardiens', 'arrivees', 'abonnements_push', 'demenagements', 'marques_adresse',
    'debits', 'avis', 'presences', 'parts_mutations', 'mesures_terre', 'mesures_heros',
    'mesures_reserve', 'usage_ordres', 'usage_refus', 'usage_gestes', 'stats_notifications',
    'stats_demenagements', 'appels_pousser'
  ];
  -- Les connexions qu'on garde, comptées avant et après.
  v_connexions constant text[] := array[
    'gardiens', 'arrivees', 'abonnements_push', 'demenagements'
  ];
  v_inconnues text;
  v_saisons bigint;
  v_derniere bigint;
  v_graine bigint;
  v_comptes uuid[];
  v_avant jsonb := '{}'::jsonb;
  v_bilan jsonb := '{}'::jsonb;
  v_t text;
  v_n bigint;
  v_neuve bigint;
  v_lue record;
begin
  perform set_config('lock_timeout', '15s', true);

  -- 1. Le bloc connaît chaque table de `public`.
  select string_agg(c.relname, ', ' order by c.relname) into v_inconnues
  from pg_catalog.pg_class c
  join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r', 'p', 'f')
    and c.relname <> all (v_effacees || v_gardees);
  if v_inconnues is not null then
    raise exception 'Tables inconnues de la remise à zéro : %. Rien n''est effacé : relire le bloc.',
      v_inconnues;
  end if;

  -- 2. Les verrous : la saison d'abord (chaque requête du jeu commence par la lire), puis ce qui
  -- part. Les requêtes du jeu attendent la fin du bloc.
  lock table public.saisons in access exclusive mode;
  foreach v_t in array v_effacees loop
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

  v_comptes := array(select u.id from auth.users u);
  foreach v_t in array v_connexions loop
    execute format('select count(*) from public.%I', v_t) into v_n;
    v_avant := v_avant || jsonb_build_object(v_t, v_n);
  end loop;

  -- 4. L'effacement.
  foreach v_t in array v_effacees loop
    execute format('delete from public.%I', v_t);
    get diagnostics v_n = row_count;
    v_bilan := v_bilan || jsonb_build_object(v_t, v_n);
  end loop;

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
  foreach v_t in array v_connexions loop
    execute format('select count(*) from public.%I', v_t) into v_n;
    if v_n < (v_avant ->> v_t)::bigint then
      raise exception 'Vérification : des lignes de % ont disparu. Tout est annulé.', v_t;
    end if;
  end loop;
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

  raise notice 'Remise à zéro faite. Effacé : %. Comptes gardés : %. Connexions gardées : %. Saison % ouverte le %.',
    v_bilan, cardinality(v_comptes), v_avant, v_neuve, now();
end;
$$;
