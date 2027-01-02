-- Tests de la base : règles d'accès et écriture d'un seul coup.
-- Lancé par la CI sur une base vide où les migrations viennent d'être rejouées.
-- Toute ligne « ECHEC » arrête le script et fait échouer la CI. Rien n'est gardé (rollback).
begin;

insert into auth.users (id) values
  ('00000000-0000-4000-8000-00000000000a'),
  ('00000000-0000-4000-8000-00000000000b');

-- 1. Écriture par le serveur : versions et ordres rejoués.
do $$
declare
  alice constant uuid := '00000000-0000-4000-8000-00000000000a';
  bob constant uuid := '00000000-0000-4000-8000-00000000000b';
  ordre constant uuid := '00000000-0000-4000-8000-000000000001';
  saison bigint;
begin
  select id into strict saison from public.saisons order by debut desc limit 1;

  if not public.enregistrer(alice, saison, 0, '{"n":1}', null, null) then
    raise exception 'ECHEC : la création du joueur est refusée';
  end if;
  if public.enregistrer(alice, saison, 0, '{"n":99}', null, null) then
    raise exception 'ECHEC : le joueur a été créé deux fois';
  end if;
  if not public.enregistrer(alice, saison, 1, '{"n":2}', ordre, '{"ok":true}') then
    raise exception 'ECHEC : un ordre normal est refusé';
  end if;
  if public.enregistrer(alice, saison, 1, '{"n":99}', null, null) then
    raise exception 'ECHEC : une version périmée a été acceptée';
  end if;
  if public.enregistrer(alice, saison, 2, '{"n":99}', ordre, '{"ok":true}') then
    raise exception 'ECHEC : le même ordre a été compté deux fois';
  end if;
  if (select etat ->> 'n' from public.etats_joueur where joueur = alice) <> '2' then
    raise exception 'ECHEC : un ordre refusé a quand même modifié l''état';
  end if;
  if (select version from public.etats_joueur where joueur = alice) <> 2 then
    raise exception 'ECHEC : la version a bougé sur un ordre refusé';
  end if;

  perform public.enregistrer(bob, saison, 0, '{"n":7}', null, null);
end;
$$;

-- 2. Un joueur connecté : il lit son état, rien d'autre, et n'écrit rien.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}';

do $$
declare
  alice constant uuid := '00000000-0000-4000-8000-00000000000a';
  bob constant uuid := '00000000-0000-4000-8000-00000000000b';
begin
  if (select count(*) from public.etats_joueur) <> 1 then
    raise exception 'ECHEC : un joueur voit autre chose que son propre état';
  end if;
  if (select count(*) from public.etats_joueur where joueur = bob) <> 0 then
    raise exception 'ECHEC : un joueur lit l''état d''un autre';
  end if;

  begin
    update public.etats_joueur set etat = '{"n":1000}' where joueur = alice;
    raise exception 'ECHEC : un joueur a modifié son état directement';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.etats_joueur (joueur, saison, etat, version) values (alice, 1, '{}', 1);
    raise exception 'ECHEC : un joueur a écrit un état directement';
  exception when insufficient_privilege then null;
  end;

  begin
    delete from public.etats_joueur where joueur = alice;
    raise exception 'ECHEC : un joueur a effacé un état directement';
  exception when insufficient_privilege then null;
  end;

  begin
    perform count(*) from public.ordres;
    raise exception 'ECHEC : un joueur lit la table des ordres';
  exception when insufficient_privilege then null;
  end;

  begin
    perform public.enregistrer(alice, 1, 2, '{"n":1000}', null, null);
    raise exception 'ECHEC : un joueur appelle la fonction d''écriture du serveur';
  exception when insufficient_privilege then null;
  end;
end;
$$;

-- 3. Un visiteur non connecté : rien du tout.
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';

do $$
begin
  begin
    perform count(*) from public.etats_joueur;
    raise exception 'ECHEC : un visiteur non connecté lit les états';
  exception when insufficient_privilege then null;
  end;

  begin
    perform count(*) from public.saisons;
    raise exception 'ECHEC : un visiteur non connecté lit les saisons';
  exception when insufficient_privilege then null;
  end;
end;
$$;

-- 4. Le serveur (clé de service) : il lit et écrit tout ce dont il a besoin.
set local role service_role;
set local request.jwt.claims = '{"role":"service_role"}';

do $$
declare
  alice constant uuid := '00000000-0000-4000-8000-00000000000a';
  saison bigint;
begin
  select id into strict saison from public.saisons order by debut desc limit 1;
  if (select count(*) from public.etats_joueur) <> 2 then
    raise exception 'ECHEC : le serveur ne voit pas tous les états';
  end if;
  if (select count(*) from public.ordres) <> 1 then
    raise exception 'ECHEC : le serveur ne lit pas les ordres';
  end if;
  if not public.enregistrer(alice, saison, 2, '{"n":3}', null, null) then
    raise exception 'ECHEC : le serveur ne peut pas enregistrer';
  end if;
end;
$$;

-- 5. Transfert de partie : un anonyme qui se connecte à un compte garde sa partie.
reset role;

insert into auth.users (id, is_anonymous) values
  ('00000000-0000-4000-8000-00000000000c', true),
  ('00000000-0000-4000-8000-00000000000d', false),
  ('00000000-0000-4000-8000-00000000000e', true);

do $$
declare
  alice constant uuid := '00000000-0000-4000-8000-00000000000a';
  bob constant uuid := '00000000-0000-4000-8000-00000000000b';
  carl constant uuid := '00000000-0000-4000-8000-00000000000c';
  dora constant uuid := '00000000-0000-4000-8000-00000000000d';
  eve constant uuid := '00000000-0000-4000-8000-00000000000e';
  ordre constant uuid := '00000000-0000-4000-8000-000000000002';
  saison bigint;
begin
  select id into strict saison from public.saisons order by debut desc limit 1;
  perform public.enregistrer(carl, saison, 0, '{"counters":{"harvests":12}}', ordre, '{"ok":true}');
  perform public.enregistrer(eve, saison, 0, '{"counters":{"harvests":5}}', null, null);

  -- Vers un compte sans partie : la partie et ses ordres suivent.
  if not public.transferer(carl, dora) then
    raise exception 'ECHEC : transfert refusé vers un compte sans partie';
  end if;
  if (select etat -> 'counters' ->> 'harvests' from public.etats_joueur where joueur = dora) <> '12' then
    raise exception 'ECHEC : la partie n''a pas suivi le joueur';
  end if;
  if exists (select 1 from public.etats_joueur where joueur = carl) then
    raise exception 'ECHEC : la partie existe encore sous l''ancien compte';
  end if;
  if (select count(*) from public.ordres where joueur = dora and id = ordre) <> 1 then
    raise exception 'ECHEC : les ordres déjà traités n''ont pas suivi';
  end if;

  -- Vers un compte qui a déjà joué : rien ne bouge, sa partie n'est jamais écrasée.
  if public.transferer(eve, dora) then
    raise exception 'ECHEC : une partie déjà jouée a été écrasée';
  end if;
  if (select etat -> 'counters' ->> 'harvests' from public.etats_joueur where joueur = dora) <> '12' then
    raise exception 'ECHEC : la partie du compte a changé après un transfert refusé';
  end if;

  -- D'un compte non anonyme : refusé (on ne déplace pas la partie d'un vrai compte).
  if public.transferer(dora, alice) then
    raise exception 'ECHEC : la partie d''un compte non anonyme a été déplacée';
  end if;

  -- Vers un compte dont la partie est vierge (rien de récolté) : elle est remplacée.
  if not public.transferer(eve, bob) then
    raise exception 'ECHEC : transfert refusé vers un compte à la partie vierge';
  end if;
  if (select etat -> 'counters' ->> 'harvests' from public.etats_joueur where joueur = bob) <> '5' then
    raise exception 'ECHEC : la partie vierge n''a pas été remplacée';
  end if;
end;
$$;

-- 6. Places dans la goutte : distribuées dans l'ordre, jamais deux fois la même.
do $$
declare
  saison bigint;
  premiere integer;
begin
  select id into strict saison from public.saisons order by debut desc limit 1;
  premiere := public.prendre_place(saison);
  if public.prendre_place(saison) <> premiere + 1 then
    raise exception 'ECHEC : les places ne se suivent pas';
  end if;
end;
$$;

-- Un joueur ne peut pas déclencher lui-même un transfert, ni se donner une place.
set local role authenticated;
do $$
begin
  begin
    perform public.prendre_place(1);
    raise exception 'ECHEC : un joueur appelle la fonction des places';
  exception when insufficient_privilege then null;
  end;
end;
$$;
do $$
begin
  begin
    perform public.transferer(
      '00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-00000000000b');
    raise exception 'ECHEC : un joueur appelle la fonction de transfert';
  exception when insufficient_privilege then null;
  end;
end;
$$;

-- 7. Autour du jeu : visites, ordres comptés, sauvegardes, avis, Muséum, statistiques.
reset role;

do $$
declare
  alice constant uuid := '00000000-0000-4000-8000-00000000000a';
  bob constant uuid := '00000000-0000-4000-8000-00000000000b';
  jour constant date := '2027-01-10';
  saison constant bigint := 1800000000000;
  stats jsonb;
begin
  -- Deux visites le même jour : une arrivée, une présence, une sauvegarde, une planche.
  perform public.noter_visite(alice, jour, 10, 9, 3845, 'fr', 'phone', true, 'discord', saison, null);
  perform public.noter_visite(
    alice, jour, 10, 9, 3900, null, null, null, 'ailleurs', saison, '{"name":"Protomonas originis"}');
  if (select count(*) from public.arrivees a where a.joueur = alice and a.source = 'discord') <> 1 then
    raise exception 'ECHEC : l''arrivée n''est pas notée une seule fois, avec sa première source';
  end if;
  if (select p.visites from public.presences p where p.joueur = alice) <> 2 then
    raise exception 'ECHEC : les visites du jour ne sont pas comptées';
  end if;
  if (select p.langue || '/' || p.puissance from public.presences p where p.joueur = alice) <> 'fr/3900' then
    raise exception 'ECHEC : la présence ne garde pas la langue connue et la dernière puissance';
  end if;
  if (select count(*) from public.sauvegardes s where s.joueur = alice and s.jour = '2027-01-10') <> 1 then
    raise exception 'ECHEC : la sauvegarde du jour n''est pas prise une seule fois';
  end if;
  if (select s.etat from public.sauvegardes s where s.joueur = alice)
     <> (select e.etat from public.etats_joueur e where e.joueur = alice) then
    raise exception 'ECHEC : la sauvegarde n''est pas la partie du joueur';
  end if;
  if jsonb_array_length(public.lire_planches(alice)) <> 1 then
    raise exception 'ECHEC : la planche du Muséum n''est pas gardée';
  end if;
  if public.lire_planches(bob) <> '[]'::jsonb then
    raise exception 'ECHEC : un joueur sans planche ne reçoit pas une liste vide';
  end if;

  -- Les ordres : comptés par type, acceptés ou refusés ; le joueur est présent ce jour-là.
  perform public.noter_ordre(alice, jour, 10, 9, 'harvest', true);
  perform public.noter_ordre(alice, jour, 10, 9, 'harvest', true);
  perform public.noter_ordre(alice, jour, 10, 9, 'build', false);
  perform public.noter_ordre(bob, jour + 1, 11, 4, 'harvest', true);
  if (select u.acceptes from public.usage_ordres u where u.jour = '2027-01-10' and u.type = 'harvest') <> 2 then
    raise exception 'ECHEC : les ordres acceptés ne sont pas comptés';
  end if;
  if (select u.refuses from public.usage_ordres u where u.jour = '2027-01-10' and u.type = 'build') <> 1 then
    raise exception 'ECHEC : les ordres refusés ne sont pas comptés';
  end if;
  if (select p.ordres from public.presences p where p.joueur = alice) <> 3 then
    raise exception 'ECHEC : les ordres du joueur ne sont pas comptés dans sa présence';
  end if;
  if (select p.visites from public.presences p where p.joueur = bob) <> 0 then
    raise exception 'ECHEC : un ordre sans visite ne crée pas une présence sans visite';
  end if;

  -- Sauvegardes : sept jours gardés, les plus vieilles s'en vont.
  insert into public.sauvegardes (joueur, jour, etat, version) values
    (alice, jour - 8, '{}', 1),
    (alice, jour - 6, '{}', 1);
  perform public.noter_visite(alice, jour + 1, 11, 9, 4000, 'fr', 'phone', true, null, saison, null);
  if exists (select 1 from public.sauvegardes s where s.joueur = alice and s.jour = '2027-01-02') then
    raise exception 'ECHEC : une sauvegarde de plus de sept jours est restée';
  end if;
  if (select count(*) from public.sauvegardes s where s.joueur = alice) <> 3 then
    raise exception 'ECHEC : les sauvegardes récentes ne sont pas toutes gardées';
  end if;

  -- Avis : gardés jusqu'à la limite du jour, pas au-delà.
  if not public.donner_avis(alice, jour, 10, 9, 4::smallint, 'Bien', 'fr', 2) then
    raise exception 'ECHEC : un premier avis est refusé';
  end if;
  if not public.donner_avis(alice, jour, 10, 9, null, 'Encore', 'fr', 2) then
    raise exception 'ECHEC : un avis sans note est refusé';
  end if;
  if public.donner_avis(alice, jour, 10, 9, 5::smallint, '', 'fr', 2) then
    raise exception 'ECHEC : un avis au-delà de la limite du jour est accepté';
  end if;
  if (select count(*) from public.avis) <> 2 then
    raise exception 'ECHEC : le nombre d''avis gardés n''est pas le bon';
  end if;

  -- Statistiques : pour un gardien seulement, et sans aucun identifiant de joueur.
  if public.statistiques(alice, jour + 1) is not null then
    raise exception 'ECHEC : un compte qui n''est pas gardien lit les statistiques';
  end if;
  insert into public.gardiens (joueur) values (alice);
  stats := public.statistiques(alice, jour + 1);
  if (stats ->> 'joueurs')::integer <> 1 then
    raise exception 'ECHEC : statistiques, nombre de joueurs arrivés : %', stats ->> 'joueurs';
  end if;
  if (stats ->> 'actifsAujourdhui')::integer <> 2 then
    raise exception 'ECHEC : statistiques, joueurs actifs du jour : %', stats ->> 'actifsAujourdhui';
  end if;
  if jsonb_array_length(stats -> 'jours') <> 30 then
    raise exception 'ECHEC : statistiques, il faut trente jours';
  end if;
  if (
    select (r ->> 'arrives') || '/' || (r ->> 'revenus')
    from jsonb_array_elements(stats -> 'retention') r
    where (r ->> 'jour')::integer = 1
  ) <> '1/1' then
    raise exception 'ECHEC : statistiques, retour au lendemain : %', stats -> 'retention';
  end if;
  if (stats -> 'avis' ->> 'nombre')::integer <> 2 then
    raise exception 'ECHEC : statistiques, nombre d''avis';
  end if;
  if stats::text like '%00000000-0000-4000-8000%' then
    raise exception 'ECHEC : les statistiques laissent sortir un identifiant de joueur';
  end if;
end;
$$;

-- Le serveur peut tout noter.
set local role service_role;
do $$
begin
  perform public.noter_visite(
    '00000000-0000-4000-8000-00000000000b', '2027-01-11', 11, 4, 10, 'en', 'desktop', false, null,
    1800000000000, null);
  perform public.noter_ordre('00000000-0000-4000-8000-00000000000b', '2027-01-11', 11, 4, 'harvest', true);
  if (select count(*) from public.presences) < 3 then
    raise exception 'ECHEC : le serveur ne lit pas les présences';
  end if;
end;
$$;

-- Un joueur connecté : il ne lit aucune de ces tables et n'appelle aucune de ces fonctions.
set local role authenticated;
do $$
declare
  alice constant uuid := '00000000-0000-4000-8000-00000000000a';
  nom text;
begin
  foreach nom in array array[
    'arrivees', 'presences', 'usage_ordres', 'avis', 'planches', 'sauvegardes', 'gardiens']
  loop
    begin
      execute format('select count(*) from public.%I', nom);
      raise exception 'ECHEC : un joueur lit la table %', nom;
    exception when insufficient_privilege then null;
    end;
  end loop;

  begin
    insert into public.gardiens (joueur) values (alice);
    raise exception 'ECHEC : un joueur se nomme gardien';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.statistiques(alice, '2027-01-11');
    raise exception 'ECHEC : un joueur appelle les statistiques';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.lire_planches(alice);
    raise exception 'ECHEC : un joueur appelle la lecture des planches';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.donner_avis(alice, '2027-01-11', 11, 9, 5::smallint, '', 'fr', 5);
    raise exception 'ECHEC : un joueur écrit un avis sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.noter_visite(alice, '2027-01-11', 11, 9, 1, null, null, null, null, 1, null);
    raise exception 'ECHEC : un joueur note lui-même une visite';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.noter_ordre(alice, '2027-01-11', 11, 9, 'harvest', true);
    raise exception 'ECHEC : un joueur note lui-même un ordre';
  exception when insufficient_privilege then null;
  end;
end;
$$;

-- 7 bis. Le même océan : les vitrines des joueurs, écrites et lues par le serveur seulement.
reset role;
do $$
declare
  alice constant uuid := '00000000-0000-4000-8000-00000000000a';
  bob constant uuid := '00000000-0000-4000-8000-00000000000b';
  saison bigint;
  toutes jsonb;
begin
  select id into strict saison from public.saisons order by debut desc limit 1;
  perform public.montrer_vitrine(alice, saison, 3, '{"slot":3,"name":"Alicia prima"}');
  perform public.montrer_vitrine(bob, saison, 5, '{"slot":5,"name":"Bobus"}');
  -- Une nouvelle visite remplace la vitrine, sans la dédoubler.
  perform public.montrer_vitrine(alice, saison, 3, '{"slot":3,"name":"Alicia secunda"}');
  toutes := public.lire_foule_du_monde(saison, 1, 500, 5000) -> 'cards';
  if jsonb_array_length(toutes) <> 2 then
    raise exception 'ECHEC : % vitrines au lieu de 2', jsonb_array_length(toutes);
  end if;
  if toutes -> 0 ->> 'name' <> 'Alicia secunda' then
    raise exception 'ECHEC : la vitrine n''a pas été remplacée';
  end if;
  if toutes::text like '%00000000-0000-4000-8000%' then
    raise exception 'ECHEC : une vitrine dit à quel compte elle appartient';
  end if;
  if toutes -> 0 ? 'since' or toutes -> 1 ? 'since' then
    raise exception 'ECHEC : une vitrine sans place connue porte une date d''arrivée';
  end if;
  if public.lire_foule_du_monde(saison + 1000, 1, 500, 5000) -> 'cards' <> '[]'::jsonb then
    raise exception 'ECHEC : une autre saison voit ces vitrines';
  end if;
end;
$$;

do $$
declare
  alice constant uuid := '00000000-0000-4000-8000-00000000000a';
  bob constant uuid := '00000000-0000-4000-8000-00000000000b';
  la_saison bigint;
  essai record;
  vue jsonb;
begin
  select id into strict la_saison from public.saisons order by debut desc limit 1;
  for essai in
    select * from (values
      (1, 'une première vitrine', alice, 0, 480, null::jsonb),
      (2, 'une visite dans la même semaine', alice, 0, 500, null),
      (3, 'la semaine suivante', alice, 1, 20, '{"0":500}'),
      (4, 'une autre visite de cette semaine', alice, 1, 30, '{"0":500}'),
      (5, 'une écriture en retard', alice, 0, 490, '{"0":500}'),
      (6, 'la visite d''après', alice, 1, 30, '{"0":490}'),
      (7, 'une semaine sautée', alice, 3, 7, '{"0":490,"1":30}'),
      (8, 'la saison fermée', alice, 0, 0, '{"0":490,"1":30}'),
      (9, 'un autre joueur à cette place', bob, 3, 9, null)
    ) as e (rang, quoi, joueur, semaine, score, attendu)
    order by rang
  loop
    perform public.montrer_vitrine(essai.joueur, la_saison, 40, jsonb_build_object(
      'slot', 40, 'name', 'Concours', 'week', essai.semaine, 'contest', essai.score));
    select c into strict vue
    from jsonb_array_elements(public.lire_foule_du_monde(la_saison, 1, 500, 5000) -> 'cards') c
    where c ->> 'slot' = '40';
    if vue -> 'ended' is distinct from essai.attendu
      or vue -> 'week' is distinct from to_jsonb(essai.semaine)
      or vue -> 'contest' is distinct from to_jsonb(essai.score) then
      raise exception 'ECHEC : concours fini, % : %', essai.quoi, vue;
    end if;
  end loop;
  delete from public.vitrines where saison = la_saison and place = 40;
end;
$$;

savepoint avant_les_gardes;
do $$
declare
  alice constant uuid := '00000000-0000-4000-8000-00000000000a';
  bob constant uuid := '00000000-0000-4000-8000-00000000000b';
  la_saison bigint;
  foule jsonb;
begin
  select id into strict la_saison from public.saisons order by debut desc limit 1;
  delete from public.etats_joueur where joueur = bob;
  insert into public.etats_joueur (joueur, saison, etat, version)
  values (
    alice, la_saison,
    '{"shieldUntil":1800000000000,"nightStart":1320,"nightOffUntil":7,"seed":99,"nightReadyAt":5}', 1
  )
  on conflict (joueur) do update set etat = excluded.etat;
  foule := public.lire_foule_du_monde(la_saison, 1, 500, 5000);
  if foule -> 'gardes' is distinct from
    '{"3":{"shieldUntil":1800000000000,"nightStart":1320,"nightOffUntil":7}}'::jsonb then
    raise exception 'ECHEC : les protections lues avec la foule sont fausses : %', foule -> 'gardes';
  end if;
  if jsonb_array_length(foule -> 'cards') <> 2 then
    raise exception 'ECHEC : une vitrine sans partie disparaît de la foule';
  end if;
  if (foule -> 'cards')::text like '%nightStart%' then
    raise exception 'ECHEC : une vitrine porte le réglage de la nuit';
  end if;
  update public.etats_joueur set etat = '{}' where joueur = alice;
  if public.lire_foule_du_monde(la_saison, 1, 500, 5000) -> 'gardes' is distinct from
    '{"3":{"shieldUntil":null,"nightStart":null,"nightOffUntil":null}}'::jsonb then
    raise exception 'ECHEC : une partie sans protection fait échouer ou fausse la foule';
  end if;
  if public.lire_foule_du_monde(la_saison, 1, 0, 5000) -> 'gardes' <> '{}'::jsonb
    or public.lire_foule_du_monde(la_saison, 2, 500, 5000) -> 'gardes' <> '{}'::jsonb
    or public.lire_foule_du_monde(la_saison + 1000, 1, 500, 5000) -> 'gardes' <> '{}'::jsonb then
    raise exception 'ECHEC : les protections sortent de leur monde, de leur saison ou de la borne';
  end if;
end;
$$;
rollback to savepoint avant_les_gardes;

set local role authenticated;
do $$
declare
  alice constant uuid := '00000000-0000-4000-8000-00000000000a';
begin
  begin
    perform 1 from public.vitrines;
    raise exception 'ECHEC : un joueur lit les vitrines sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.lire_foule_du_monde(1, 1, 500, 5000);
    raise exception 'ECHEC : un joueur appelle lire_foule_du_monde';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.montrer_vitrine(alice, 1, 0, '{}');
    raise exception 'ECHEC : un joueur écrit lui-même sa vitrine';
  exception when insufficient_privilege then null;
  end;
end;
$$;

set local role anon;
do $$
begin
  begin
    perform public.lire_foule_du_monde(1, 1, 500, 5000);
    raise exception 'ECHEC : un visiteur lit les vitrines';
  exception when insufficient_privilege then null;
  end;
end;
$$;

-- 7 ter. Gisements partagés, motifs de refus, statistiques du monde partagé.
reset role;
do $$
declare
  alice constant uuid := '00000000-0000-4000-8000-00000000000a';
  bob constant uuid := '00000000-0000-4000-8000-00000000000b';
  saison bigint;
  foule jsonb;
  stats jsonb;
begin
  select id into strict saison from public.saisons order by debut desc limit 1;
  perform public.prendre_gisement(saison, 'd:3:-2:17', 1000000);
  perform public.prendre_gisement(saison, 'd:3:-2:17', 500000);
  perform public.prendre_gisement(saison, 'd:0:0:18', 20);
  foule := public.lire_foule_du_monde(saison, 1, 500, 5000);
  if (foule -> 'taken' ->> 'd:3:-2:17')::bigint <> 1500000 then
    raise exception 'ECHEC : les prises d''un gisement ne s''additionnent pas : %', foule;
  end if;
  if jsonb_array_length(foule -> 'cards') <> 2 then
    raise exception 'ECHEC : la foule n''a pas les vitrines de la saison : %', foule;
  end if;
  -- L'ancienne lecture, celle du serveur d'avant les mondes, répond toujours la même chose.
  if public.lire_foule(saison) -> 'cards' <> foule -> 'cards'
    or public.lire_foule(saison) -> 'taken' <> foule -> 'taken' then
    raise exception 'ECHEC : l''ancienne lecture de la foule ne répond plus pareil : %',
      public.lire_foule(saison);
  end if;
  begin
    perform public.prendre_gisement(saison, 'pas un gisement', 1);
    raise exception 'ECHEC : un identifiant de gisement invalide est accepté';
  exception when check_violation then null;
  end;

  perform public.noter_refus('2027-01-11', 'human');
  perform public.noter_refus('2027-01-11', 'human');
  perform public.noter_refus('2027-01-11', 'depleted');

  if public.statistiques_ocean(bob, saison, '2027-01-11') is not null then
    raise exception 'ECHEC : un joueur ordinaire lit les statistiques du monde partagé';
  end if;
  perform public.montrer_vitrine(bob, saison, 5, '{"slot":5,"name":"Bobus","banner":"tox","given":120}');
  insert into public.gardiens (joueur) values (bob) on conflict do nothing;
  stats := public.statistiques_ocean(bob, saison, '2027-01-11');
  if (stats ->> 'humains')::integer <> 2 or (stats ->> 'prises')::bigint <> 1500020 then
    raise exception 'ECHEC : statistiques du monde partagé fausses : %', stats;
  end if;
  if stats -> 'refus' -> 0 ->> 'code' <> 'human' or (stats -> 'refus' -> 0 ->> 'nombre')::integer <> 2 then
    raise exception 'ECHEC : les refus ne sont pas comptés par motif : %', stats;
  end if;
  if stats -> 'bancs' -> 0 ->> 'nom' <> 'tox' or (stats -> 'bancs' -> 0 ->> 'verse')::integer <> 120 then
    raise exception 'ECHEC : les bancs ne sont pas comptés : %', stats;
  end if;
  if stats::text like '%00000000-0000-4000-8000%' then
    raise exception 'ECHEC : les statistiques contiennent un identifiant de joueur';
  end if;
  delete from public.gardiens where joueur = bob;
end;
$$;

set local role authenticated;
do $$
declare
  nom text;
begin
  foreach nom in array array['prises', 'usage_refus'] loop
    begin
      execute format('select count(*) from public.%I', nom);
      raise exception 'ECHEC : un joueur lit la table %', nom;
    exception when insufficient_privilege then null;
    end;
  end loop;
  begin
    perform public.lire_foule_du_monde(1, 1, 500, 5000);
    raise exception 'ECHEC : un joueur lit la foule sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.lire_foule(1);
    raise exception 'ECHEC : un joueur appelle l''ancienne lecture de la foule';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.prendre_gisement(1, 'd:0:0:1', 1);
    raise exception 'ECHEC : un joueur vide lui-même un gisement';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.rendre_gisement(1, 'd:0:0:1', 1, '00000000-0000-4000-8000-00000000000a');
    raise exception 'ECHEC : un joueur remplit lui-même un gisement';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.noter_refus('2027-01-11', 'x');
    raise exception 'ECHEC : un joueur note lui-même un refus';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.statistiques_ocean('00000000-0000-4000-8000-00000000000a', 1, '2027-01-11');
    raise exception 'ECHEC : un joueur appelle les statistiques du monde partagé';
  exception when insufficient_privilege then null;
  end;
end;
$$;

-- 7 quater. Combats entre humains : la file des attaques, les renforts, les espionnages, les
-- fils d'alliance. Le serveur seul y touche ; un combat s'écrit d'un seul coup ou pas du tout.
reset role;
insert into auth.users (id) values ('00000000-0000-4000-8000-0000000000f1');

do $$
declare
  alice constant uuid := '00000000-0000-4000-8000-00000000000a';
  bob constant uuid := '00000000-0000-4000-8000-00000000000b';
  fred constant uuid := '00000000-0000-4000-8000-0000000000f1';
  saison bigint;
  maintenant bigint := (extract(epoch from now()) * 1000)::bigint;
  attaque uuid;
  version_a integer;
  version_b integer;
  fils jsonb;
  stats jsonb;
begin
  select id into strict saison from public.saisons order by debut desc limit 1;
  -- Alice tient la place 3, Bob la place 5 (sous la bannière « tox ») : vitrines de 7 bis et 7 ter.
  perform public.noter_attaque(saison, alice, jsonb_build_object(
    'attackerSlot', 3, 'attackerName', 'Alicia', 'attackerBanner', 'aby',
    'defenderSlot', 5, 'defenderName', 'Bobus', 'defenderBanner', 'tox',
    'party', '{"hunter":4}'::jsonb, 'startedAt', maintenant, 'arrivesAt', maintenant + 1000,
    'resolveAt', maintenant + 2000, 'cancelled', false));
  -- Rejouée, la même attaque ne se dédouble pas.
  perform public.noter_attaque(saison, alice, jsonb_build_object(
    'attackerSlot', 3, 'attackerName', 'Alicia', 'defenderSlot', 5, 'defenderName', 'Bobus',
    'startedAt', maintenant, 'arrivesAt', maintenant + 1000, 'resolveAt', maintenant + 2000));
  -- Une place que personne ne tient : rien n'entre dans la file.
  perform public.noter_attaque(saison, alice, jsonb_build_object(
    'attackerSlot', 3, 'defenderSlot', 999, 'startedAt', maintenant + 1,
    'arrivesAt', maintenant + 2, 'resolveAt', maintenant + 3));
  if (select count(*) from public.attaques) <> 1 then
    raise exception 'ECHEC : % attaques dans la file au lieu de 1', (select count(*) from public.attaques);
  end if;
  select id into strict attaque from public.attaques;
  if (select defenseur from public.attaques where id = attaque) <> bob then
    raise exception 'ECHEC : le défenseur n''est pas le joueur de la place visée';
  end if;
  if public.place_de(saison, 5) <> bob then
    raise exception 'ECHEC : place_de ne trouve pas le joueur d''une place';
  end if;
  -- « Attaqué » (R-141) : Bob est visé par une attaque en route ; Alice, l''attaquante, non.
  if not public.attaque_en_attente(saison, bob) or public.attaque_en_attente(saison, alice) then
    raise exception 'ECHEC : attaque_en_attente ne dit pas qui est attaqué';
  end if;
  -- Dans une autre saison, cette attaque en route ne retient pas Bob (règle B-14).
  if public.attaque_en_attente(saison + 1, bob) then
    raise exception 'ECHEC : une attaque d''une autre saison retient le joueur';
  end if;
  if (public.trouver_attaque(attaque) ->> 'slot')::integer <> 5 then
    raise exception 'ECHEC : trouver_attaque ne dit pas la place visée';
  end if;
  if jsonb_array_length(public.attaques_dues(saison, maintenant + 1999, alice, 5)) <> 0 then
    raise exception 'ECHEC : une attaque est jouée avant l''heure du combat';
  end if;
  if public.attaques_dues(saison, maintenant + 2000, fred, 5) -> 0 ->> 'id' <> attaque::text then
    raise exception 'ECHEC : une attaque à l''heure du combat n''est pas proposée';
  end if;

  -- Renforts : Fred peut venir ; l'attaquant, non ; une mauvaise place, non.
  perform public.noter_renfort(fred, jsonb_build_object(
    'attack', attaque, 'slot', 5, 'helperName', 'Fredus', 'party', '{"hunter":2}'::jsonb,
    'arrivesAt', maintenant + 500));
  perform public.noter_renfort(alice, jsonb_build_object(
    'attack', attaque, 'slot', 5, 'helperName', 'Alicia', 'arrivesAt', maintenant + 500));
  perform public.noter_renfort(bob, jsonb_build_object(
    'attack', attaque, 'slot', 4, 'helperName', 'Bobus', 'arrivesAt', maintenant + 500));
  if public.renforts_de(attaque) <> jsonb_build_array(fred) then
    raise exception 'ECHEC : renforts faux : %', public.renforts_de(attaque);
  end if;

  if public.attaques_dues(saison, maintenant + 2000, fred, 5) -> 0 ->> 'friends'
    is distinct from 'false' then
    raise exception 'ECHEC : deux joueurs sans amitié passent pour des amis';
  end if;
  insert into public.amities (petit, grand) values (alice, bob);
  if public.attaques_dues(saison, maintenant + 2000, fred, 5) -> 0 ->> 'friends'
    is distinct from 'true' then
    raise exception 'ECHEC : une attaque entre amis n''est pas reconnue';
  end if;
  update public.attaques a set attaquant = bob, defenseur = alice where a.id = attaque;
  if public.attaques_dues(saison, maintenant + 2000, fred, 5) -> 0 ->> 'friends'
    is distinct from 'true' then
    raise exception 'ECHEC : une attaque entre amis n''est pas reconnue dans l''autre sens';
  end if;
  update public.attaques a set attaquant = alice, defenseur = bob where a.id = attaque;
  update public.amities a set finie_le = s.debut + interval '1 day'
    from public.saisons s where s.id = saison and a.petit = alice and a.grand = bob;
  if public.attaques_dues(saison, maintenant + 2000, fred, 5) -> 0 ->> 'friends'
    is distinct from 'true' then
    raise exception 'ECHEC : rompre dans la saison suffit pour se payer des essences';
  end if;
  update public.amities a set finie_le = s.debut - interval '1 day'
    from public.saisons s where s.id = saison and a.petit = alice and a.grand = bob;
  if public.attaques_dues(saison, maintenant + 2000, fred, 5) -> 0 ->> 'friends'
    is distinct from 'false' then
    raise exception 'ECHEC : une amitié d''une saison finie compte encore';
  end if;
  delete from public.amities a where a.petit = alice and a.grand = bob;

  -- Le combat : une version périmée, et rien n'est écrit.
  select version into strict version_a from public.etats_joueur where joueur = alice;
  select version into strict version_b from public.etats_joueur where joueur = bob;
  if public.regler_attaque(attaque, jsonb_build_array(
    jsonb_build_object('joueur', alice, 'version', version_a, 'etat', '{"duel":"a"}'::jsonb),
    jsonb_build_object('joueur', bob, 'version', version_b + 7, 'etat', '{"duel":"b"}'::jsonb)
  ), '{"fought":true,"attackerWon":true}', '{"mine":"attacker"}') then
    raise exception 'ECHEC : un combat s''est écrit malgré une version périmée';
  end if;
  if (select version from public.etats_joueur where joueur = alice) <> version_a
    or (select etat from public.attaques where id = attaque) <> 'en_route' then
    raise exception 'ECHEC : un combat refusé a quand même écrit une partie';
  end if;
  if not public.regler_attaque(attaque, jsonb_build_array(
    jsonb_build_object('joueur', alice, 'version', version_a, 'etat', '{"duel":"a"}'::jsonb),
    jsonb_build_object('joueur', bob, 'version', version_b, 'etat', '{"duel":"b"}'::jsonb)
  ), '{"fought":true,"attackerWon":true,"attackerLost":2,"defenderLost":3,"helpers":1,"loot":40}',
    -- Le héros de chaque camp et le niveau de la Paroi (ADR 0146) : gardés tels quels.
    ('{"mine":"attacker","attacker":{"hero":{"hero":"heros-helicoprion","level":4,"stars":2,"percent":3}},'
    || '"defender":{"lines":[{"key":"wall","value":9,"percent":0,"level":2}],'
    || '"hero":{"hero":"heros-limule","level":3,"stars":1,"percent":4}}}')::jsonb) then
    raise exception 'ECHEC : un combat juste est refusé';
  end if;
  if (select etat ->> 'duel' from public.etats_joueur where joueur = bob) <> 'b'
    or (select version from public.etats_joueur where joueur = bob) <> version_b + 1
    or (select etat from public.attaques where id = attaque) <> 'resolue' then
    raise exception 'ECHEC : le combat n''est pas écrit dans les deux parties';
  end if;
  if public.regler_attaque(attaque, '[]', '{"fought":true}', null) then
    raise exception 'ECHEC : le même combat a été joué deux fois';
  end if;
  if public.trouver_attaque(attaque) is not null then
    raise exception 'ECHEC : une attaque jouée attend encore des renforts';
  end if;
  if public.attaque_en_attente(saison, bob) then
    raise exception 'ECHEC : une attaque jouée retient encore son défenseur';
  end if;

  -- Une attaque rappelée : close sans combat.
  perform public.noter_attaque(saison, alice, jsonb_build_object(
    'attackerSlot', 3, 'defenderSlot', 5, 'startedAt', maintenant + 10,
    'arrivesAt', maintenant + 20, 'resolveAt', maintenant + 30, 'cancelled', false));
  perform public.noter_attaque(saison, alice, jsonb_build_object(
    'attackerSlot', 3, 'defenderSlot', 5, 'startedAt', maintenant + 10,
    'arrivesAt', maintenant + 20, 'resolveAt', maintenant + 30, 'cancelled', true));
  if (select etat from public.attaques where depart = maintenant + 10) <> 'annulee' then
    raise exception 'ECHEC : une attaque rappelée attend encore son combat';
  end if;

  insert into public.vitrines (saison, monde, place, joueur, carte)
  values (saison, public.monde_de(saison, alice), 41, fred, '{}'::jsonb);
  perform public.noter_attaques(saison, alice, jsonb_build_array(
    jsonb_build_object(
      'attackerSlot', 3, 'defenderSlot', 41, 'startedAt', maintenant + 40,
      'arrivesAt', maintenant + 50, 'resolveAt', maintenant + 60),
    jsonb_build_object(
      'attackerSlot', 3, 'defenderSlot', 5, 'startedAt', maintenant + 40,
      'arrivesAt', maintenant + 50, 'resolveAt', maintenant + 60)));
  begin
    perform public.noter_attaques(saison, alice, (
      select jsonb_agg(jsonb_build_object('startedAt', n, 'defenderSlot', n))
      from generate_series(1, 11) n));
    raise exception 'ECHEC : plus de dix attaques passent dans un seul appel';
  exception when raise_exception then
    if sqlerrm like 'ECHEC%' then raise; end if;
  end;
  perform public.noter_attaque(saison, alice, jsonb_build_object(
    'attackerSlot', 3, 'defenderSlot', 41, 'startedAt', maintenant + 40,
    'arrivesAt', maintenant + 50, 'resolveAt', maintenant + 60, 'cancelled', true));
  if (select count(*) from public.attaques where depart = maintenant + 40) <> 2
    or (select etat from public.attaques where depart = maintenant + 40 and place_defenseur = 5)
      <> 'en_route'
    or (select etat from public.attaques
      where depart = maintenant + 40 and place_defenseur = 41) <> 'annulee' then
    raise exception 'ECHEC : deux attaques parties au même instant se confondent';
  end if;
  if jsonb_array_length(public.attaques_dues(saison, maintenant + 60, alice, 5)) <> 1 then
    raise exception 'ECHEC : une des attaques parties ensemble n''est pas proposée';
  end if;
  delete from public.attaques where depart = maintenant + 40;
  delete from public.vitrines where joueur = fred;

  -- L'espionnage, et les fils : Bob (bannière « tox ») voit l'attaque et l'espionnage.
  perform public.noter_espionnage(saison, jsonb_build_object(
    'spy', alice, 'target', bob, 'spySlot', 3, 'targetSlot', 5, 'spyName', 'Alicia',
    'targetName', 'Bobus', 'spyBanner', 'aby', 'targetBanner', 'tox', 'success', false,
    'at', maintenant));
  fils := public.lire_fils(bob, saison, maintenant);
  if jsonb_array_length(fils -> 'attacks') <> 2 or jsonb_array_length(fils -> 'spies') <> 1 then
    raise exception 'ECHEC : les fils de Bob sont faux : %', fils;
  end if;
  if not (fils -> 'spies' -> 0 ->> 'aimed')::boolean
    or (fils -> 'spies' -> 0 ->> 'success')::boolean then
    raise exception 'ECHEC : Bob ne voit pas qu''on l''a espionné sans succès : %', fils;
  end if;
  if fils::text like '%00000000-0000-4000-8000-00000000000%' then
    raise exception 'ECHEC : un fil d''alliance contient un identifiant de joueur';
  end if;
  -- Le détail du combat garde le héros de chaque camp et le niveau de la Paroi (ADR 0146).
  if not exists (
    select 1 from jsonb_array_elements(fils -> 'attacks') e
    where e -> 'battle' -> 'defender' -> 'hero' ->> 'hero' = 'heros-limule'
      and e -> 'battle' -> 'attacker' -> 'hero' ->> 'hero' = 'heros-helicoprion'
      and (e -> 'battle' -> 'defender' -> 'lines' -> 0 ->> 'level')::integer = 2
  ) then
    raise exception 'ECHEC : le fil perd le héros ou le niveau de la Paroi : %', fils;
  end if;
  -- Fred n'est d'aucun banc et n'a rien fait de visible : il ne voit rien.
  fils := public.lire_fils(fred, saison, maintenant);
  if jsonb_array_length(fils -> 'attacks') <> 0 or jsonb_array_length(fils -> 'spies') <> 0 then
    raise exception 'ECHEC : un joueur hors du banc lit ses fils : %', fils;
  end if;

  -- Les mesures du gardien : des totaux, rien d'autre.
  if public.statistiques_combats(bob, saison, current_date) is not null then
    raise exception 'ECHEC : un joueur ordinaire lit les statistiques des combats';
  end if;
  insert into public.gardiens (joueur) values (bob) on conflict do nothing;
  stats := public.statistiques_combats(bob, saison, current_date);
  if (stats ->> 'attaques')::integer <> 2 or (stats ->> 'espionnages')::integer <> 1
    or (stats -> 'jours' -> 0 ->> 'victoires')::integer <> 1
    or (stats -> 'jours' -> 0 ->> 'rappels')::integer <> 1 then
    raise exception 'ECHEC : statistiques des combats fausses : %', stats;
  end if;
  if stats::text like '%00000000-0000-4000-8000%' then
    raise exception 'ECHEC : les statistiques des combats contiennent un identifiant de joueur';
  end if;
  delete from public.gardiens where joueur = bob;
end;
$$;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}';
do $$
declare
  nom text;
begin
  foreach nom in array array['attaques', 'renforts', 'espionnages'] loop
    begin
      execute format('select count(*) from public.%I', nom);
      raise exception 'ECHEC : un joueur lit la table %', nom;
    exception when insufficient_privilege then null;
    end;
  end loop;
  begin
    insert into public.attaques (saison, attaquant, defenseur, place_attaquant, place_defenseur,
      nom_attaquant, nom_defenseur, troupes, depart, arrivee, combat)
    values (1, '00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-00000000000b',
      3, 5, 'a', 'b', '{}', 1, 2, 3);
    raise exception 'ECHEC : un joueur inscrit lui-même une attaque';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.lire_fils('00000000-0000-4000-8000-00000000000b', 1, 0);
    raise exception 'ECHEC : un joueur lit les fils d''un autre sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.regler_attaque(gen_random_uuid(), '[]', null, null);
    raise exception 'ECHEC : un joueur joue lui-même un combat';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.noter_attaque(1, '00000000-0000-4000-8000-00000000000a', '{}');
    raise exception 'ECHEC : un joueur écrit lui-même dans la file des attaques';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.noter_attaques(1, '00000000-0000-4000-8000-00000000000a', '[]');
    raise exception 'ECHEC : un joueur écrit plusieurs attaques dans la file';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.statistiques_combats('00000000-0000-4000-8000-00000000000a', 1, current_date);
    raise exception 'ECHEC : un joueur appelle les statistiques des combats';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.attaque_en_attente(1, '00000000-0000-4000-8000-00000000000b');
    raise exception 'ECHEC : un joueur demande si un autre est attaqué';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.attaques_dues(1, 0, '00000000-0000-4000-8000-00000000000a', 1);
    raise exception 'ECHEC : un joueur lit la file des attaques et ses amitiés';
  exception when insufficient_privilege then null;
  end;
end;
$$;

set local role anon;
do $$
begin
  begin
    perform public.attaques_dues(1, 0, '00000000-0000-4000-8000-00000000000a', 1);
    raise exception 'ECHEC : un visiteur lit la file des attaques';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.attaque_en_attente(1, '00000000-0000-4000-8000-00000000000b');
    raise exception 'ECHEC : un visiteur demande si un joueur est attaqué';
  exception when insufficient_privilege then null;
  end;
end;
$$;

set local role service_role;
do $$
begin
  if public.attaques_dues(1, 0, '00000000-0000-4000-8000-00000000000a', 1) is null then
    raise exception 'ECHEC : le serveur ne lit pas la file des attaques';
  end if;
end;
$$;

-- 7 quinquies. Politique des bannières et discussion d'alliance : le chef élu par le banc, la
-- guerre déclarée par lui seul, une discussion qui ne sort pas du banc, avec ses garde-fous.
reset role;
do $$
declare
  alice constant uuid := '00000000-0000-4000-8000-00000000000a';
  bob constant uuid := '00000000-0000-4000-8000-00000000000b';
  fred constant uuid := '00000000-0000-4000-8000-0000000000f1';
  saison bigint;
  foule jsonb;
  lus jsonb;
  stats jsonb;
  message bigint;
begin
  select id into strict saison from public.saisons order by debut desc limit 1;
  -- Alice (place 3) et Bob (place 5) sous « tox » ; Fred (place 7) sous « aby ».
  perform public.montrer_vitrine(alice, saison, 3, '{"slot":3,"name":"Alicia","banner":"tox","tier":9}');
  perform public.montrer_vitrine(bob, saison, 5, '{"slot":5,"name":"Bobus","banner":"tox","tier":9}');
  perform public.montrer_vitrine(fred, saison, 7, '{"slot":7,"name":"Fredus","banner":"aby","tier":9}');

  -- Le vote : un membre vote pour un membre de son banc, ou pour lui-même.
  if not public.voter_chef(saison, alice, 5) then
    raise exception 'ECHEC : un vote pour un membre du banc est refusé';
  end if;
  if public.chef_de(saison, 1, 'tox') <> 5 then
    raise exception 'ECHEC : le seul candidat qui a une voix n''est pas chef';
  end if;
  if public.voter_chef(saison, fred, 5) then
    raise exception 'ECHEC : un joueur vote pour le chef d''une autre bannière';
  end if;
  -- Alice change d'avis et vote pour elle-même : égalité, la plus petite place l'emporte.
  perform public.voter_chef(saison, alice, 3);
  perform public.voter_chef(saison, bob, 5);
  if public.chef_de(saison, 1, 'tox') <> 3 then
    raise exception 'ECHEC : à égalité, la plus petite place n''est pas cheffe';
  end if;
  perform public.voter_chef(saison, bob, 3);
  if (select count(*) from public.votes_chef) <> 2 then
    raise exception 'ECHEC : un vote changé s''est dédoublé';
  end if;

  -- La guerre : seul le chef la déclare, et seul lui fait la paix.
  if public.declarer_guerre(saison, bob, 'aby', true) then
    raise exception 'ECHEC : un membre qui n''est pas chef déclare la guerre';
  end if;
  if not public.declarer_guerre(saison, alice, 'aby', true) then
    raise exception 'ECHEC : la cheffe ne peut pas déclarer la guerre';
  end if;
  if public.declarer_guerre(saison, alice, 'tox', true) then
    raise exception 'ECHEC : une bannière se déclare la guerre à elle-même';
  end if;
  foule := public.lire_foule_du_monde(saison, 1, 500, 5000);
  if foule -> 'politics' -> 'wars' <> '[["tox","aby"]]'::jsonb
    or (foule -> 'politics' -> 'leaders' ->> 'tox')::integer <> 3
    or (foule -> 'politics' -> 'votes' -> 'tox' ->> '3')::integer <> 2 then
    raise exception 'ECHEC : la politique de la foule est fausse : %', foule -> 'politics';
  end if;
  if (foule -> 'politics')::text like '%00000000-0000-4000-8000%' then
    raise exception 'ECHEC : la politique dit à quels comptes appartiennent les voix';
  end if;
  perform public.declarer_guerre(saison, alice, 'aby', false);
  if exists (select 1 from public.guerres) then
    raise exception 'ECHEC : la paix n''a pas mis fin à la guerre';
  end if;

  -- La discussion : seulement dans son banc, quelques messages par minute.
  if public.ecrire_message(saison, alice, 'On tient la ligne', 9, 2, 7) <> 'ok' then
    raise exception 'ECHEC : un membre ne peut pas écrire à son banc';
  end if;
  perform public.ecrire_message(saison, alice, 'Deuxième', 9, 2, 7);
  if public.ecrire_message(saison, alice, 'Troisième', 9, 2, 7) <> 'trop' then
    raise exception 'ECHEC : le rythme des messages n''est pas limité';
  end if;
  if public.ecrire_message(saison, fred, 'Bonjour', 10, 2, 7) <> 'banc' then
    raise exception 'ECHEC : un joueur sous le palier des alliances écrit';
  end if;
  if public.ecrire_message(saison, '00000000-0000-4000-8000-00000000000e', 'x', 9, 2, 7) <> 'banc' then
    raise exception 'ECHEC : un joueur sans vitrine écrit';
  end if;
  lus := public.lire_messages(saison, bob, 9, 7);
  if jsonb_array_length(lus) <> 2 or lus -> 0 ->> 'text' <> 'On tient la ligne'
    or (lus -> 0 ->> 'mine')::boolean then
    raise exception 'ECHEC : Bob ne lit pas la discussion de son banc : %', lus;
  end if;
  if lus::text like '%00000000-0000-4000-8000%' then
    raise exception 'ECHEC : la discussion dit à quel compte appartient un message';
  end if;
  if jsonb_array_length(public.lire_messages(saison, fred, 9, 7)) <> 0 then
    raise exception 'ECHEC : un message est sorti de son banc';
  end if;
  if public.lire_messages(saison, '00000000-0000-4000-8000-00000000000e', 9, 7) is not null then
    raise exception 'ECHEC : un joueur sans banc lit une discussion';
  end if;

  -- Signaler : pas son propre message, pas celui d'un autre banc ; masqué après assez de voix.
  message := (lus -> 0 ->> 'id')::bigint;
  if public.signaler_message(saison, alice, message, 1) then
    raise exception 'ECHEC : on signale son propre message';
  end if;
  if public.signaler_message(saison, fred, message, 1) then
    raise exception 'ECHEC : on signale le message d''un autre banc';
  end if;
  if not public.signaler_message(saison, bob, message, 1) then
    raise exception 'ECHEC : un membre ne peut pas signaler';
  end if;
  if jsonb_array_length(public.lire_messages(saison, alice, 9, 7)) <> 1 then
    raise exception 'ECHEC : un message signalé n''est pas masqué';
  end if;

  -- Une semaine plus tard, les messages s'effacent à la prochaine écriture.
  update public.messages_alliance set cree_le = now() - interval '8 days';
  perform public.ecrire_message(saison, bob, 'Nouveau', 9, 2, 7);
  if (select count(*) from public.messages_alliance) <> 1 then
    raise exception 'ECHEC : les messages de plus d''une semaine ne sont pas effacés';
  end if;

  -- Le gardien : des totaux seulement.
  if public.statistiques_alliances(bob, saison) is not null then
    raise exception 'ECHEC : un joueur ordinaire lit les statistiques des alliances';
  end if;
  insert into public.gardiens (joueur) values (bob) on conflict do nothing;
  stats := public.statistiques_alliances(bob, saison);
  if (stats ->> 'votants')::integer <> 2 or (stats ->> 'messages7j')::integer <> 1
    or (stats ->> 'guerres')::integer <> 0 then
    raise exception 'ECHEC : statistiques des alliances fausses : %', stats;
  end if;
  delete from public.gardiens where joueur = bob;
end;
$$;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}';
do $$
declare
  nom text;
begin
  foreach nom in array array['votes_chef', 'guerres', 'messages_alliance', 'signalements_messages'] loop
    begin
      execute format('select count(*) from public.%I', nom);
      raise exception 'ECHEC : un joueur lit la table %', nom;
    exception when insufficient_privilege then null;
    end;
  end loop;
  begin
    insert into public.messages_alliance (saison, banniere, auteur, place, nom, texte)
    values (1, 'tox', '00000000-0000-4000-8000-00000000000a', 3, 'a', 'sans filtre');
    raise exception 'ECHEC : un joueur écrit un message sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.lire_messages(1, '00000000-0000-4000-8000-00000000000b', 9, 7);
    raise exception 'ECHEC : un joueur lit la discussion sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.declarer_guerre(1, '00000000-0000-4000-8000-00000000000a', 'aby', true);
    raise exception 'ECHEC : un joueur déclare la guerre sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.voter_chef(1, '00000000-0000-4000-8000-00000000000a', 3);
    raise exception 'ECHEC : un joueur vote sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
end;
$$;

set local role anon;
do $$
begin
  begin
    perform public.ecrire_message(1, '00000000-0000-4000-8000-00000000000a', 'x', 9, 2, 7);
    raise exception 'ECHEC : un visiteur écrit dans une discussion';
  exception when insufficient_privilege then null;
  end;
end;
$$;

-- 8. Limites de débit (règle B-08) : une fenêtre par joueur et par chemin, tenue par la base, et
-- un verrou par joueur avant de compter les avis et les messages.
reset role;
do $$
declare
  alice constant uuid := '00000000-0000-4000-8000-00000000000a';
  bob constant uuid := '00000000-0000-4000-8000-00000000000b';
  fred constant uuid := '00000000-0000-4000-8000-0000000000f1';
  saison bigint;
begin
  select id into strict saison from public.saisons order by debut desc limit 1;

  -- Trois demandes par minute : trois passent, la quatrième et les suivantes non.
  for i in 1..3 loop
    if not public.prendre_jeton(alice, 'etat', 3, 60000, 1000 + i) then
      raise exception 'ECHEC : une demande dans la limite est refusée (n° %)', i;
    end if;
  end loop;
  if public.prendre_jeton(alice, 'etat', 3, 60000, 2000)
    or public.prendre_jeton(alice, 'etat', 3, 60000, 3000) then
    raise exception 'ECHEC : une demande au-delà de la limite passe';
  end if;
  if (select nombre from public.debits where joueur = alice and chemin = 'etat') <> 4 then
    raise exception 'ECHEC : le compte des demandes refusées n''est pas plafonné';
  end if;

  -- Un autre chemin, un autre joueur : chacun sa fenêtre.
  if not public.prendre_jeton(alice, 'ordre', 3, 60000, 3000) then
    raise exception 'ECHEC : la limite d''un chemin bloque un autre chemin';
  end if;
  if not public.prendre_jeton(bob, 'etat', 3, 60000, 3000) then
    raise exception 'ECHEC : la limite d''un joueur bloque un autre joueur';
  end if;

  -- La fenêtre dure 60 s à partir de la première demande, pas de la dernière refusée.
  if public.prendre_jeton(alice, 'etat', 3, 60000, 61000) then
    raise exception 'ECHEC : la fenêtre se rouvre avant sa fin';
  end if;
  if not public.prendre_jeton(alice, 'etat', 3, 60000, 61001) then
    raise exception 'ECHEC : la fenêtre ne se rouvre pas à sa fin';
  end if;
  if (select debut from public.debits where joueur = alice and chemin = 'etat') <> 61001
    or (select nombre from public.debits where joueur = alice and chemin = 'etat') <> 1 then
    raise exception 'ECHEC : la nouvelle fenêtre ne repart pas de zéro';
  end if;
  -- Une heure qui recule (une autre instance du serveur) compte dans la fenêtre en cours.
  perform public.prendre_jeton(alice, 'etat', 3, 60000, 50000);
  if (select debut from public.debits where joueur = alice and chemin = 'etat') <> 61001
    or (select nombre from public.debits where joueur = alice and chemin = 'etat') <> 2 then
    raise exception 'ECHEC : une heure qui recule ouvre une nouvelle fenêtre';
  end if;

  -- La table ne grossit pas avec le temps : une ligne par joueur et par chemin, réécrite.
  for i in 1..50 loop
    perform public.prendre_jeton(alice, 'etat', 3, 60000, 100000 + i * 60000);
  end loop;
  if (select count(*) from public.debits where joueur = alice) <> 2 then
    raise exception 'ECHEC : la table des débits garde une ligne par fenêtre';
  end if;

  -- Le verrou est pris avant de compter : il tient jusqu'à la fin de la transaction.
  perform public.donner_avis(bob, '2027-01-12', 12, 9, 4::smallint, 'Bien', 'fr', 5);
  if not exists (
    select 1 from pg_locks l
    where l.locktype = 'advisory' and l.pid = pg_backend_pid() and l.objsubid = 2
      and l.classid::text::bigint = 27001
      and l.objid::text::bigint = (hashtext(bob::text)::bigint & 4294967295)
  ) then
    raise exception 'ECHEC : donner_avis compte les avis sans verrou';
  end if;
  if public.ecrire_message(saison, bob, 'Encore', 9, 2, 7) <> 'ok' then
    raise exception 'ECHEC : un membre du banc ne peut plus écrire';
  end if;
  if not exists (
    select 1 from pg_locks l
    where l.locktype = 'advisory' and l.pid = pg_backend_pid() and l.objsubid = 2
      and l.classid::text::bigint = 27002
      and l.objid::text::bigint = (hashtext(bob::text)::bigint & 4294967295)
  ) then
    raise exception 'ECHEC : ecrire_message compte les messages sans verrou';
  end if;
  -- Fred n'a pas le palier de la discussion : refusé avant de compter, sans verrou.
  if public.ecrire_message(saison, fred, 'x', 10, 2, 7) <> 'banc' then
    raise exception 'ECHEC : un joueur sous le palier écrit dans la discussion';
  end if;
  if exists (
    select 1 from pg_locks l
    where l.locktype = 'advisory' and l.pid = pg_backend_pid() and l.classid::text::bigint = 27002
      and l.objid::text::bigint = (hashtext(fred::text)::bigint & 4294967295)
  ) then
    raise exception 'ECHEC : le verrou des messages est pris pour un joueur sans banc';
  end if;
end;
$$;

-- Un joueur, ou un visiteur, ne lit pas les débits et ne prend pas de jeton lui-même.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}';
do $$
begin
  begin
    perform count(*) from public.debits;
    raise exception 'ECHEC : un joueur lit la table des débits';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.prendre_jeton('00000000-0000-4000-8000-00000000000a', 'etat', 1000, 1, 0);
    raise exception 'ECHEC : un joueur prend un jeton sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.debits;
    raise exception 'ECHEC : un joueur efface ses débits';
  exception when insufficient_privilege then null;
  end;
end;
$$;

set local role anon;
do $$
begin
  begin
    perform public.prendre_jeton('00000000-0000-4000-8000-00000000000a', 'etat', 1000, 1, 0);
    raise exception 'ECHEC : un visiteur prend un jeton';
  exception when insufficient_privilege then null;
  end;
end;
$$;

reset role;
insert into auth.users (id, is_anonymous) values
  ('00000000-0000-4000-8000-0000000005a1', true),
  ('00000000-0000-4000-8000-0000000005a2', false),
  ('00000000-0000-4000-8000-0000000005a3', false);

do $$
declare
  anonyme constant uuid := '00000000-0000-4000-8000-0000000005a1';
  cible constant uuid := '00000000-0000-4000-8000-0000000005a2';
  intrus constant uuid := '00000000-0000-4000-8000-0000000005a3';
  maintenant bigint := (extract(epoch from now()) * 1000)::bigint;
  la_saison bigint;
  joueurs uuid[];
  place_501 integer;
  foule jsonb;
  attaque uuid;
  message bigint;
begin
  -- Une saison à part, commencée il y a longtemps : elle ne devient jamais « la saison en cours »
  -- des autres sections.
  insert into public.saisons (debut, graine) values ('2000-01-01', 5) returning id into la_saison;
  select array_agg(gen_random_uuid()) into joueurs from generate_series(1, 501);
  insert into auth.users (id) select unnest(joueurs);

  -- 501 appels à prendre_place : les 500 premiers dans le monde 1, aux places 0 à 499.
  for i in 1..500 loop
    if public.prendre_place(la_saison, joueurs[i], 500) <> i - 1 then
      raise exception 'ECHEC : la place n° % n''est pas donnée dans l''ordre', i;
    end if;
  end loop;
  -- Le 501e : le monde 1 est plein, il ouvre le monde 2 et y prend la première place.
  place_501 := public.prendre_place(la_saison, joueurs[501], 500);
  if place_501 <> 0 or public.monde_de(la_saison, joueurs[501]) <> 2 then
    raise exception 'ECHEC : le joueur n° 501 n''est pas dans un deuxième monde (place %, monde %)',
      place_501, public.monde_de(la_saison, joueurs[501]);
  end if;
  if (select count(*) from public.places p where p.saison = la_saison and p.monde = 1) <> 500
    or (select count(distinct p.place) from public.places p
      where p.saison = la_saison and p.monde = 1) <> 500
    or (select max(p.place) from public.places p where p.saison = la_saison and p.monde = 1) <> 499
    or public.monde_de(la_saison, joueurs[500]) <> 1 then
    raise exception 'ECHEC : le monde 1 n''a pas exactement 500 places distinctes';
  end if;
  if (select s.monde_ouvert from public.saisons s where s.id = la_saison) <> 2 then
    raise exception 'ECHEC : la saison ne sait pas qu''un deuxième monde est ouvert';
  end if;
  -- L'appel du serveur d'avant les mondes (sans joueur ni taille) ne sait pas dans quel monde
  -- il range le joueur : refusé dès qu'un deuxième monde est ouvert.
  begin
    perform public.prendre_place(la_saison);
    raise exception 'ECHEC : l''ancien appel donne une place alors que deux mondes sont ouverts';
  exception when object_not_in_prerequisite_state then null;
  end;
  begin
    perform public.prendre_place(la_saison, intrus);
    raise exception 'ECHEC : une place est prise pour un joueur sans taille de monde';
  exception when invalid_parameter_value then null;
  end;

  -- Un joueur qui a déjà sa place la retrouve, sans en prendre une autre.
  if public.prendre_place(la_saison, joueurs[7], 500) <> 6
    or (select s.prochaine_place from public.saisons s where s.id = la_saison) <> 1 then
    raise exception 'ECHEC : un joueur qui a déjà sa place en reçoit une autre';
  end if;
  -- La base elle-même refuse deux joueurs à la même place d'un monde.
  begin
    insert into public.places (joueur, saison, monde, place) values (intrus, la_saison, 1, 0);
    raise exception 'ECHEC : deux joueurs tiennent la même place d''un monde';
  exception when unique_violation then null;
  end;
  -- Une taille de monde impossible est refusée, sans rien prendre.
  begin
    perform public.prendre_place(la_saison, intrus, 0);
    raise exception 'ECHEC : une taille de monde nulle est acceptée';
  exception when invalid_parameter_value then null;
  end;
  if exists (select 1 from public.places p where p.joueur = intrus) then
    raise exception 'ECHEC : une place refusée a quand même été prise';
  end if;

  -- Une place déjà tenue (par une partie recopiée, par exemple) est sautée, jamais redonnée :
  -- une saison à part, des mondes de 3 places. La place 1 du monde 1 est tenue d'avance.
  -- Chaque appel qui écrit est dans sa propre instruction, et sa lecture dans la suivante :
  -- `monde_de` est `stable`, elle lit avec l'instantané pris au début de l'instruction qui
  -- l'appelle et ne verrait pas une place écrite plus tôt dans cette même instruction.
  declare
    petite bigint;
    autres uuid[];
    rendue integer;
  begin
    insert into public.saisons (debut, graine) values ('2000-01-02', 6) returning id into petite;
    select array_agg(gen_random_uuid()) into autres from generate_series(1, 7);
    insert into auth.users (id) select unnest(autres);
    insert into public.places (joueur, saison, monde, place) values (autres[1], petite, 1, 1);
    rendue := public.prendre_place(petite, autres[2], 3);
    if rendue <> 0 then
      raise exception 'ECHEC : la première place libre n''est pas donnée (place %)', rendue;
    end if;
    rendue := public.prendre_place(petite, autres[3], 3);
    if rendue <> 2 or public.monde_de(petite, autres[3]) <> 1 then
      raise exception 'ECHEC : une place tenue d''avance n''est pas sautée (place %)', rendue;
    end if;
    -- Le monde 1 est plein (0, 1 et 2 tenues) : le suivant va au monde 2.
    rendue := public.prendre_place(petite, autres[4], 3);
    if rendue <> 0 or public.monde_de(petite, autres[4]) <> 2 then
      raise exception 'ECHEC : un monde plein par des places tenues n''ouvre pas le suivant (place %, monde %)',
        rendue, public.monde_de(petite, autres[4]);
    end if;
    -- Toutes les places restantes du monde 2 sont tenues : le monde 3 s'ouvre.
    insert into public.places (joueur, saison, monde, place) values
      (autres[5], petite, 2, 1),
      (autres[6], petite, 2, 2);
    rendue := public.prendre_place(petite, autres[7], 3);
    if rendue <> 0 or public.monde_de(petite, autres[7]) <> 3 then
      raise exception 'ECHEC : un monde dont les places restantes sont tenues n''ouvre pas le suivant (place %, monde %)',
        rendue, public.monde_de(petite, autres[7]);
    end if;
    if (select count(*) from public.places p where p.saison = petite) <> 7 then
      raise exception 'ECHEC : des places en trop ou en moins dans la petite saison';
    end if;
  end;

  -- Les vitrines : les trois premiers du monde 1 et le joueur du monde 2 sous « tox ».
  for i in 1..501 loop
    perform public.montrer_vitrine(joueurs[i], la_saison,
      (select p.place from public.places p where p.joueur = joueurs[i]),
      jsonb_build_object('name', case when i = 501 then 'Monde deux' else 'Monde un' end,
        'banner', case when i <= 3 or i = 501 then 'tox' end, 'tier', 9));
  end loop;
  insert into public.vitrines (saison, monde, place, joueur, carte)
  select la_saison, 1, 499 + g, intrus, '{"name":"De trop"}' from generate_series(1, 100) g;

  foule := public.lire_foule_du_monde(la_saison, 1, 500, 5000);
  if jsonb_array_length(foule -> 'cards') <> 500 then
    raise exception 'ECHEC : la foule n''est pas bornée à la taille du monde : % vitrines',
      jsonb_array_length(foule -> 'cards');
  end if;
  if (foule -> 'cards')::text like '%Monde deux%' or (foule -> 'cards')::text like '%De trop%' then
    raise exception 'ECHEC : la foule du monde 1 montre une vitrine qui n''y est pas';
  end if;
  foule := public.lire_foule_du_monde(la_saison, 2, 500, 5000);
  if jsonb_array_length(foule -> 'cards') <> 1 or foule -> 'cards' -> 0 ->> 'name' <> 'Monde deux' then
    raise exception 'ECHEC : la foule du monde 2 est fausse : %', foule -> 'cards';
  end if;
  if jsonb_array_length(public.lire_foule_du_monde(la_saison, 1, null, null) -> 'cards') <> 0 then
    raise exception 'ECHEC : sans borne, la foule n''est pas vide';
  end if;
  -- L'ancienne lecture, gardée pour le serveur d'avant les mondes, lit tous les mondes de la
  -- saison (jusqu'à son retrait) : elle ne casse pas avec la nouvelle clé des vitrines.
  if jsonb_array_length(public.lire_foule(la_saison) -> 'cards') <> 601 then
    raise exception 'ECHEC : l''ancienne lecture de la foule ne lit plus les vitrines : %',
      jsonb_array_length(public.lire_foule(la_saison) -> 'cards');
  end if;

  -- Les gisements : chaque monde a les siens ; la liste des prises est bornée.
  perform public.prendre_gisement(la_saison, 'd:1:1:1', 5, joueurs[1]);
  perform public.prendre_gisement(la_saison, 'd:1:1:2', 5, joueurs[1]);
  perform public.prendre_gisement(la_saison, 'd:1:1:3', 5, joueurs[1]);
  perform public.prendre_gisement(la_saison, 'd:1:1:1', 7, joueurs[501]);
  if (public.lire_foule_du_monde(la_saison, 1, 500, 5000) -> 'taken' ->> 'd:1:1:1')::bigint <> 5
    or (public.lire_foule_du_monde(la_saison, 2, 500, 5000) -> 'taken' ->> 'd:1:1:1')::bigint <> 7 then
    raise exception 'ECHEC : un gisement est partagé entre deux mondes';
  end if;
  perform public.prendre_gisement(la_saison, 'd:1:1:1', 9, joueurs[1]);
  perform public.rendre_gisement(la_saison, 'd:1:1:1', 9, joueurs[1]);
  if (public.lire_foule_du_monde(la_saison, 1, 500, 5000) -> 'taken' ->> 'd:1:1:1')::bigint <> 5
    or (public.lire_foule_du_monde(la_saison, 2, 500, 5000) -> 'taken' ->> 'd:1:1:1')::bigint <> 7 then
    raise exception 'ECHEC : prendre puis rendre ne redonne pas le total d''avant';
  end if;
  perform public.rendre_gisement(la_saison, 'd:1:1:1', -4, joueurs[501]);
  perform public.rendre_gisement(la_saison, 'd:1:1:3', 50, joueurs[1]);
  perform public.rendre_gisement(la_saison, 'd:1:1:9', 50, joueurs[1]);
  if (select p.quantite from public.prises p
        where p.saison = la_saison and p.monde = 2 and p.gisement = 'd:1:1:1') <> 7
    or (select p.quantite from public.prises p
        where p.saison = la_saison and p.monde = 1 and p.gisement = 'd:1:1:3') <> 0
    or exists (select 1 from public.prises p
        where p.saison = la_saison and p.gisement = 'd:1:1:9') then
    raise exception 'ECHEC : rendre une prise passe sous zéro, prend, ou invente un gisement';
  end if;
  perform public.prendre_gisement(la_saison, 'd:1:1:3', 5, joueurs[1]);
  if (select count(*) from jsonb_object_keys(public.lire_foule_du_monde(la_saison, 1, 500, 2) -> 'taken')) <> 2 then
    raise exception 'ECHEC : la liste des prises n''est pas bornée';
  end if;

  -- Une place se lit dans son monde : la place 0 n'est pas au même joueur dans les deux.
  if public.place_de(la_saison, 0, joueurs[2]) <> joueurs[1]
    or public.place_de(la_saison, 0, joueurs[501]) <> joueurs[501]
    or public.place_de(la_saison, 5, joueurs[501]) is not null then
    raise exception 'ECHEC : place_de sort du monde du joueur';
  end if;

  -- Une attaque ne vise que son monde : du monde 2 vers la place 5, personne n'est touché.
  perform public.noter_attaque(la_saison, joueurs[501], jsonb_build_object(
    'attackerSlot', 0, 'defenderSlot', 5, 'startedAt', maintenant, 'arrivesAt', maintenant + 1,
    'resolveAt', maintenant + 2));
  if exists (select 1 from public.attaques a where a.attaquant = joueurs[501]) then
    raise exception 'ECHEC : une attaque a traversé deux mondes';
  end if;
  perform public.noter_attaque(la_saison, joueurs[1], jsonb_build_object(
    'attackerSlot', 0, 'attackerBanner', 'tox', 'defenderSlot', 5, 'startedAt', maintenant,
    'arrivesAt', maintenant + 1, 'resolveAt', maintenant + 2));
  select a.id into strict attaque from public.attaques a where a.attaquant = joueurs[1];
  if (select a.defenseur from public.attaques a where a.id = attaque) <> joueurs[6]
    or (select a.monde from public.attaques a where a.id = attaque) <> 1 then
    raise exception 'ECHEC : l''attaque n''est pas inscrite dans le monde 1';
  end if;
  if jsonb_array_length(public.attaques_dues(la_saison, maintenant + 9, joueurs[501], 5)) <> 0
    or jsonb_array_length(public.attaques_dues(la_saison, maintenant + 9, joueurs[2], 5)) <> 1 then
    raise exception 'ECHEC : les attaques dues sortent de leur monde';
  end if;
  declare
    dues jsonb;
  begin
    perform public.noter_attaque(la_saison, joueurs[10], jsonb_build_object(
      'attackerSlot', 9, 'defenderSlot', 19, 'startedAt', maintenant, 'arrivesAt', maintenant + 3,
      'resolveAt', maintenant + 4));
    for cible in 19..21 loop
      perform public.noter_attaque(la_saison, joueurs[11], jsonb_build_object(
        'attackerSlot', 10, 'defenderSlot', cible, 'startedAt', maintenant,
        'arrivesAt', maintenant + 4, 'resolveAt', maintenant + cible - 14));
    end loop;
    dues := public.attaques_dues(la_saison, maintenant + 9, joueurs[11], 3);
    if jsonb_array_length(dues) <> 3
      or dues -> 0 ->> 'attacker' <> joueurs[10]::text
      or dues -> 1 ->> 'attacker' <> joueurs[11]::text
      or dues -> 1 ->> 'defender' <> joueurs[20]::text then
      raise exception
        'ECHEC : le combat le plus ancien contre la même cible ne passe pas avant celui du visiteur : %',
        dues;
    end if;
    dues := public.attaques_dues(la_saison, maintenant + 9, joueurs[2], 1);
    if dues -> 0 ->> 'id' <> attaque::text then
      raise exception 'ECHEC : sans combat à soi, le plus ancien ne passe pas en premier : %', dues;
    end if;
    raise exception using errcode = 'ZZ001';
  exception when sqlstate 'ZZ001' then null;
  end;
  if public.trouver_attaque(attaque, joueurs[501]) is not null
    or public.trouver_attaque(attaque, joueurs[2]) is null then
    raise exception 'ECHEC : trouver_attaque sort du monde du joueur';
  end if;
  perform public.noter_renfort(joueurs[501], jsonb_build_object(
    'attack', attaque, 'slot', 5, 'helperName', 'Monde deux', 'arrivesAt', maintenant + 1));
  if public.renforts_de(attaque) <> '[]'::jsonb then
    raise exception 'ECHEC : des renforts viennent d''un autre monde';
  end if;
  perform public.noter_espionnage(la_saison, jsonb_build_object(
    'spy', joueurs[501], 'target', joueurs[6], 'spySlot', 0, 'targetSlot', 5,
    'success', true, 'at', maintenant));
  if exists (select 1 from public.espionnages e where e.espion = joueurs[501]) then
    raise exception 'ECHEC : un espionnage a traversé deux mondes';
  end if;
  -- Même bannière « tox » : le fil du monde 2 ne montre pas l'attaque du monde 1.
  if jsonb_array_length(public.lire_fils(joueurs[501], la_saison, maintenant) -> 'attacks') <> 0
    or jsonb_array_length(public.lire_fils(joueurs[3], la_saison, maintenant) -> 'attacks') <> 1 then
    raise exception 'ECHEC : les fils d''alliance sortent de leur monde';
  end if;

  -- La politique : un chef et une guerre par monde, même sous la même bannière.
  if not public.voter_chef(la_saison, joueurs[2], 0) or not public.voter_chef(la_saison, joueurs[501], 0) then
    raise exception 'ECHEC : un vote dans son propre monde est refusé';
  end if;
  if public.chef_de(la_saison, 1, 'tox') <> 0 or public.chef_de(la_saison, 2, 'tox') <> 0
    or (public.lire_foule_du_monde(la_saison, 1, 500, 5000) -> 'politics' -> 'votes' -> 'tox' ->> '0')::integer <> 1 then
    raise exception 'ECHEC : les voix de deux mondes se mélangent';
  end if;
  if not public.declarer_guerre(la_saison, joueurs[501], 'aby', true) then
    raise exception 'ECHEC : le chef du monde 2 ne peut pas déclarer la guerre';
  end if;
  if public.lire_foule_du_monde(la_saison, 1, 500, 5000) -> 'politics' -> 'wars' <> '[]'::jsonb
    or public.lire_foule_du_monde(la_saison, 2, 500, 5000) -> 'politics' -> 'wars' <> '[["tox","aby"]]'::jsonb then
    raise exception 'ECHEC : une guerre déclarée dans un monde se voit dans l''autre';
  end if;

  -- La discussion : même bannière, autre monde, autre banc.
  if public.ecrire_message(la_saison, joueurs[501], 'Bonjour du monde deux', 9, 2, 7) <> 'ok' then
    raise exception 'ECHEC : le joueur du monde 2 ne peut pas écrire à son banc';
  end if;
  if jsonb_array_length(public.lire_messages(la_saison, joueurs[2], 9, 7)) <> 0
    or jsonb_array_length(public.lire_messages(la_saison, joueurs[501], 9, 7)) <> 1 then
    raise exception 'ECHEC : un message est sorti de son monde';
  end if;
  select m.id into strict message from public.messages_alliance m where m.auteur = joueurs[501];
  if public.signaler_message(la_saison, joueurs[2], message, 1) then
    raise exception 'ECHEC : on signale le message d''un autre monde';
  end if;

  -- Le transfert : la place suit la partie, et donc le monde.
  if public.prendre_place(la_saison, anonyme, 500) <> 1 then
    raise exception 'ECHEC : la deuxième place du monde 2 n''est pas donnée';
  end if;
  perform public.enregistrer(anonyme, la_saison, 0, '{"counters":{"harvests":3}}', null, null);
  perform public.montrer_vitrine(anonyme, la_saison, 1, '{"name":"Partie transférée"}');
  update public.places set pris_le = '2000-01-05 00:00:00+00' where joueur = anonyme;
  -- Le transfert écrit, puis on lit dans une autre instruction (même piège que plus haut).
  if not public.transferer(anonyme, cible) then
    raise exception 'ECHEC : le transfert vers un compte sans partie est refusé';
  end if;
  if public.monde_de(la_saison, cible) <> 2
    or exists (select 1 from public.places p where p.joueur = anonyme) then
    raise exception 'ECHEC : la place n''a pas suivi la partie transférée';
  end if;
  foule := public.lire_foule_du_monde(la_saison, 2, 500, 5000) -> 'cards';
  if (select c -> 'since' from jsonb_array_elements(foule) c where c ->> 'name' = 'Partie transférée')
      is distinct from to_jsonb(947030400000) then
    raise exception 'ECHEC : la vitrine d''une partie transférée a perdu sa date d''arrivée';
  end if;

  -- Supprimer un compte efface sa place.
  delete from auth.users where id = joueurs[500];
  if exists (select 1 from public.places p where p.joueur = joueurs[500]) then
    raise exception 'ECHEC : la place d''un compte supprimé reste';
  end if;

  update public.places set pris_le = '2000-01-04 05:06:07.891999+00' where joueur = joueurs[499];
  perform public.montrer_vitrine(joueurs[499], la_saison, 498, '{"name":"Occupant daté","since":1}');
  foule := public.lire_foule_du_monde(la_saison, 1, 500, 5000) -> 'cards';
  if (select c -> 'since' from jsonb_array_elements(foule) c where c ->> 'name' = 'Occupant daté')
      is distinct from to_jsonb(946962367891) then
    raise exception 'ECHEC : la vitrine ne dit pas depuis quand sa place est tenue : %',
      (select c from jsonb_array_elements(foule) c where c ->> 'name' = 'Occupant daté');
  end if;
  delete from auth.users where id = joueurs[499];
  insert into public.places (joueur, saison, monde, place, pris_le)
  values (intrus, la_saison, 1, 498, '2000-01-09 00:00:00+00');
  perform public.montrer_vitrine(intrus, la_saison, 498, '{"name":"Occupant suivant"}');
  foule := public.lire_foule_du_monde(la_saison, 1, 500, 5000) -> 'cards';
  if (select count(*) from jsonb_array_elements(foule) c
        where c ->> 'name' = 'Occupant suivant' and c -> 'since' = to_jsonb(947376000000)) <> 1
    or foule::text like '%Occupant daté%' then
    raise exception 'ECHEC : la place reprise ne porte pas la date de son nouvel occupant';
  end if;
  if exists (select 1 from jsonb_array_elements(foule) c
        where not c ? 'since' and c ->> 'name' is distinct from 'De trop') then
    raise exception 'ECHEC : une vitrine du monde n''a pas la date d''arrivée de son joueur';
  end if;
  if (select bool_or(c ? 'since') from jsonb_array_elements(foule) c
        where c ->> 'name' = 'De trop') is distinct from false then
    raise exception 'ECHEC : une vitrine dont la place n''est plus tenue porte la date d''une autre place';
  end if;
end;
$$;

-- Un joueur, ou un visiteur, ne lit pas les places et ne s'en donne pas une.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}';
do $$
begin
  begin
    perform count(*) from public.places;
    raise exception 'ECHEC : un joueur lit la table des places';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.prendre_place(1, '00000000-0000-4000-8000-00000000000a', 500);
    raise exception 'ECHEC : un joueur se donne une place';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.monde_de(1, '00000000-0000-4000-8000-00000000000a');
    raise exception 'ECHEC : un joueur appelle monde_de';
  exception when insufficient_privilege then null;
  end;
end;
$$;

set local role anon;
do $$
begin
  begin
    perform public.prendre_place(1, '00000000-0000-4000-8000-00000000000a', 500);
    raise exception 'ECHEC : un visiteur se donne une place';
  exception when insufficient_privilege then null;
  end;
end;
$$;

reset role;

do $$
declare
  la_saison bigint;
  joueurs uuid[];
  invites uuid[];
  onzieme uuid;
  rendue integer;
  foule jsonb;
begin
  insert into public.saisons (debut, graine) values ('2000-01-03', 7) returning id into la_saison;
  select array_agg(gen_random_uuid()) into joueurs from generate_series(1, 501);
  select array_agg(gen_random_uuid()) into invites from generate_series(1, 11);
  insert into auth.users (id) select unnest(joueurs || invites);
  onzieme := invites[11];

  insert into public.places (joueur, saison, monde, place)
  select invites[g], la_saison, 1, 499 + g from generate_series(1, 10) g;

  for i in 1..500 loop
    if public.prendre_place(la_saison, joueurs[i], 500) <> i - 1 then
      raise exception 'ECHEC : avec dix invités, la place n° % n''est pas donnée dans l''ordre', i;
    end if;
  end loop;
  rendue := public.prendre_place(la_saison, joueurs[501], 500);
  if rendue <> 0 or public.monde_de(la_saison, joueurs[501]) <> 2 then
    raise exception 'ECHEC : dix invités changent où va le 501e joueur (place %, monde %)',
      rendue, public.monde_de(la_saison, joueurs[501]);
  end if;
  if (select count(*) from public.places p where p.saison = la_saison and p.monde = 1) <> 510
    or (select max(p.place) from public.places p where p.saison = la_saison and p.monde = 1) <> 509
  then
    raise exception 'ECHEC : le monde 1 ne tient pas ses 500 places et ses dix places d''invités';
  end if;

  begin
    insert into public.places (joueur, saison, monde, place) values (onzieme, la_saison, 1, 509);
    raise exception 'ECHEC : un onzième invité prend la place du dixième';
  exception when unique_violation then null;
  end;

  for i in 1..500 loop
    perform public.montrer_vitrine(joueurs[i], la_saison, i - 1, '{"name":"Du monde"}');
  end loop;
  for i in 1..10 loop
    perform public.montrer_vitrine(invites[i], la_saison, 499 + i,
      jsonb_build_object('name', 'Invité ' || i));
  end loop;
  insert into public.vitrines (saison, monde, place, joueur, carte)
  values (la_saison, 1, 510, onzieme, '{"name":"De trop"}');

  foule := public.lire_foule_du_monde(la_saison, 1, 510, 5000) -> 'cards';
  if jsonb_array_length(foule) <> 510 then
    raise exception 'ECHEC : la foule d''un océan de 510 compte % vitrines', jsonb_array_length(foule);
  end if;
  if (select count(*) from jsonb_array_elements(foule) c where c ->> 'name' like 'Invité %') <> 10
    or foule::text like '%De trop%' then
    raise exception 'ECHEC : la foule perd un invité, ou montre une vitrine hors de l''océan';
  end if;
end;
$$;

-- 8 ter. Les plans d'exécution (règle B-12) : chaque requête nouvelle entre joueurs, sur une
-- table qui grossit, passe par son index. Les tables sont remplies (quatre mondes, des centaines
-- à des milliers de lignes), analysées, puis le parcours séquentiel est découragé : si une
-- requête parcourt quand même toute la table, c'est qu'aucun index ne peut la servir. Le plan
-- est dans le message d'échec, lisible dans l'annotation de la CI.
reset role;

create function pg_temp.plan_de (p_requete text) returns text
language plpgsql
as $$
declare
  v_ligne text;
  v_plan text := '';
begin
  for v_ligne in execute 'explain (costs off) ' || p_requete loop
    v_plan := v_plan || v_ligne || chr(10);
  end loop;
  return v_plan;
end;
$$;

create function pg_temp.plan_par_index (p_requete text, p_table text, p_index text)
returns void
language plpgsql
as $$
declare
  v_plan text := pg_temp.plan_de(p_requete);
begin
  -- Sans index nommé (`p_index` nul) : n'importe quel index de cette table convient, pourvu que
  -- la table ne soit pas parcourue en entier.
  if v_plan ~ ('Seq Scan on ' || p_table || '\M')
    or (p_index is null and v_plan !~ (
      '(Index (Only )?Scan (Backward )?using \S+|Bitmap Heap Scan) on ' || p_table || '\M'))
    or (p_index is not null and v_plan !~ ('\m(' || p_index || ')\M')) then
    raise exception 'ECHEC : % devrait passer par % (B-12). Plan : %',
      p_table, coalesce(p_index, 'un index'), v_plan;
  end if;
end;
$$;

do $$
declare
  la_saison bigint;
  gens uuid[];
begin
  insert into public.saisons (debut, graine) values ('2001-01-01', 7) returning id into la_saison;
  select array_agg(gen_random_uuid()) into gens from generate_series(1, 400);
  insert into auth.users (id) select unnest(gens);

  insert into public.places (joueur, saison, monde, place)
  select gens[i], la_saison, i % 4 + 1, (i - 1) / 4 from generate_series(1, 400) i;
  insert into public.vitrines (saison, monde, place, joueur, carte)
  select la_saison, m, p, gens[p + 1], jsonb_build_object('name', 'Plan', 'banner', 'b' || (p % 6))
  from generate_series(1, 4) m, generate_series(0, 399) p;
  insert into public.prises (saison, monde, gisement, quantite)
  select la_saison, m, 'd:1:1:' || g, g from generate_series(1, 4) m, generate_series(1, 300) g;
  insert into public.guerres (saison, monde, banniere, ennemie)
  select la_saison, m, 'b' || a, 'b' || b
  from generate_series(1, 4) m, generate_series(0, 5) a, generate_series(0, 5) b
  where a <> b;
  insert into public.votes_chef (saison, monde, votant, candidat)
  select la_saison, i % 4 + 1, gens[i], i % 100 from generate_series(1, 400) i;
  insert into public.attaques (saison, monde, attaquant, defenseur, place_attaquant,
    place_defenseur, nom_attaquant, nom_defenseur, banniere_attaquant, troupes, depart, arrivee,
    combat, etat)
  select la_saison, i % 4 + 1, gens[i % 400 + 1], gens[(i + 1) % 400 + 1], 0, 1, 'A', 'B',
    'b' || (i % 6), '{}', i, i + 1, i + 2, case when i % 3 = 0 then 'en_route' else 'resolue' end
  from generate_series(1, 2000) i;
  insert into public.espionnages (saison, monde, espion, cible, place_espion, place_cible,
    nom_espion, nom_cible, banniere_espion, reussi, moment)
  select la_saison, i % 4 + 1, gens[i % 400 + 1], gens[(i + 1) % 400 + 1], 0, 1, 'A', 'B',
    'b' || (i % 6), true, i
  from generate_series(1, 2000) i;
  insert into public.messages_alliance (saison, monde, banniere, auteur, place, nom, texte)
  select la_saison, i % 4 + 1, 'b' || (i % 50), gens[i % 400 + 1], 0, 'N', 'Bonjour'
  from generate_series(1, 2000) i;
end;
$$;

analyze public.places, public.vitrines, public.prises, public.guerres, public.votes_chef,
  public.attaques, public.espionnages, public.messages_alliance;
set local enable_seqscan = off;

do $$
declare
  s bigint;
  j uuid;
begin
  select id into strict s from public.saisons where debut = '2001-01-01';
  select p.joueur into strict j from public.places p where p.saison = s and p.monde = 2 and p.place = 7;

  -- monde_de, et prendre_place pour un joueur qui a déjà sa place : la clé de places (joueur).
  perform pg_temp.plan_par_index(format(
    'select p.monde from public.places p where p.joueur = %L and p.saison = %s', j, s),
    'places', 'places_pkey');
  -- prendre_place : une place déjà tenue ? La contrainte unique (saison, monde, place).
  perform pg_temp.plan_par_index(format(
    'select 1 from public.places p where p.saison = %s and p.monde = 2 and p.place = 7', s),
    'places', 'places_saison_monde_place_key');
  perform pg_temp.plan_par_index(format(
    'select v.carte, (select p.pris_le from public.places p where p.saison = v.saison '
    'and p.monde = v.monde and p.place = v.place) from public.vitrines v '
    'where v.saison = %s and v.monde = 2 order by v.place limit 500', s),
    'vitrines', 'vitrines_pkey');
  perform pg_temp.plan_par_index(format(
    'select v.carte, (select p.pris_le from public.places p where p.saison = v.saison '
    'and p.monde = v.monde and p.place = v.place) from public.vitrines v '
    'where v.saison = %s and v.monde = 2 order by v.place limit 500', s),
    'places', 'places_saison_monde_place_key');
  -- lire_foule_du_monde, les prises d'un monde : la clé des prises (saison, monde, gisement).
  perform pg_temp.plan_par_index(format(
    'select p.gisement, p.quantite from public.prises p where p.saison = %s and p.monde = 2 '
    'and p.mis_a_jour > now() - interval ''3 days'' order by p.mis_a_jour desc, p.gisement '
    'limit 5000', s),
    'prises', 'prises_pkey');
  -- lire_foule_du_monde, les guerres d'un monde : la clé des guerres.
  perform pg_temp.plan_par_index(format(
    'select g.banniere, g.ennemie from public.guerres g where g.saison = %s and g.monde = 2', s),
    'guerres', 'guerres_pkey');
  -- voix_du_monde : les votes d'un monde, puis les deux vitrines de chaque vote.
  perform pg_temp.plan_par_index(format(
    'select vc.carte ->> ''banner'', v.candidat, count(*) from public.votes_chef v '
    'join public.vitrines vv on vv.saison = v.saison and vv.monde = v.monde and vv.joueur = v.votant '
    'join public.vitrines vc on vc.saison = v.saison and vc.monde = v.monde and vc.place = v.candidat '
    'where v.saison = %s and v.monde = 2 group by 1, 2', s),
    'votes_chef', 'votes_par_monde|votes_chef_pkey|votes_par_votant');
  perform pg_temp.plan_par_index(format(
    'select vc.carte ->> ''banner'', v.candidat, count(*) from public.votes_chef v '
    'join public.vitrines vv on vv.saison = v.saison and vv.monde = v.monde and vv.joueur = v.votant '
    'join public.vitrines vc on vc.saison = v.saison and vc.monde = v.monde and vc.place = v.candidat '
    'where v.saison = %s and v.monde = 2 group by 1, 2', s),
    'vitrines', 'vitrines_pkey|vitrines_par_joueur');
  -- place_de, et la cible de noter_attaque et de voter_chef : la clé des vitrines.
  perform pg_temp.plan_par_index(format(
    'select v.joueur from public.vitrines v where v.saison = %s and v.monde = 2 and v.place = 7', s),
    'vitrines', 'vitrines_pkey');
  -- vitrine_de : la vitrine d'un joueur, par son compte ou par la clé du monde.
  perform pg_temp.plan_par_index(format(
    'select v.carte from public.vitrines v where v.saison = %s and v.joueur = %L and v.monde = 2 '
    'order by v.mis_a_jour desc, v.place limit 1', s, j),
    'vitrines', 'vitrines_par_joueur|vitrines_pkey');
  -- attaques_dues : les attaques en route d'un monde arrivées à l'heure, par l'index partiel
  -- des attaques en route ou par celui du monde.
  perform pg_temp.plan_par_index(format(
    'with dues as (select a.id, a.attaquant, a.defenseur, a.combat from public.attaques a '
    'where a.saison = %s and a.monde = 2 and a.etat = ''en_route'' and a.combat <= 1500) '
    'select r.id from dues r order by exists (select 1 from dues m '
    'where (m.attaquant = %L or m.defenseur = %L) and m.defenseur = r.defenseur '
    'and r.combat <= m.combat) desc, r.combat, r.id limit 10', s, j, j),
    'attaques', 'attaques_dues|attaques_par_monde');
  -- attaque_en_attente (R-141) : une attaque en route contre ce joueur, dans sa saison et son
  -- monde ? Par l'index partiel des attaques en route d'un défenseur, ou par celui du défenseur.
  perform pg_temp.plan_par_index(format(
    'select 1 from public.attaques a where a.defenseur = %L and a.saison = %s '
    'and a.etat = ''en_route'' and a.monde = 2 limit 1', j, s),
    'attaques', 'attaques_en_route_par_defenseur|attaques_par_defenseur');
  -- lire_fils : les attaques et les espionnages récents d'un monde, par les index du monde.
  perform pg_temp.plan_par_index(format(
    'select a.id from public.attaques a where a.saison = %s and a.monde = 2 and a.depart > 1000 '
    'and (a.attaquant = %L or a.defenseur = %L or a.banniere_attaquant = ''b1'' '
    'or a.banniere_defenseur = ''b1'') order by a.depart desc limit 40', s, j, j),
    'attaques', 'attaques_par_monde');
  perform pg_temp.plan_par_index(format(
    'select e.id from public.espionnages e where e.saison = %s and e.monde = 2 and e.moment > 1000 '
    'and (e.espion = %L or e.cible = %L or e.banniere_espion = ''b1'' '
    'or e.banniere_cible = ''b1'') order by e.moment desc limit 40', s, j, j),
    'espionnages', 'espionnages_par_monde');
  -- lire_messages : la discussion d'un banc dans un monde. `messages_par_monde` est fait pour
  -- elle, mais Postgres peut aussi remonter la clé `id` à l'envers jusqu'à 60 lignes : tout
  -- index convient, pourvu que la table ne soit pas parcourue en entier.
  perform pg_temp.plan_par_index(format(
    'select m.id from public.messages_alliance m where m.saison = %s and m.monde = 2 '
    'and m.banniere = ''b1'' and not m.masque and m.cree_le > now() - make_interval(days => 7) '
    'order by m.id desc limit 60', s),
    'messages_alliance', null);
end;
$$;

savepoint avant_les_parties;
do $$
declare
  s bigint;
begin
  select id into strict s from public.saisons where debut = '2001-01-01';
  insert into auth.users (id)
  select md5('hors du monde ' || i)::uuid from generate_series(1, 6000) i;
  insert into public.etats_joueur (joueur, saison, etat, version)
  select x.joueur, s, jsonb_build_object('nightStart', 1320, 'reste', repeat('x', 1200)), 1
  from (
    select p.joueur from public.places p where p.saison = s
    union all
    select md5('hors du monde ' || i)::uuid from generate_series(1, 6000) i
  ) x;
end;
$$;

analyze public.etats_joueur;

do $$
declare
  s bigint;
  requete text;
  plan text;
begin
  select id into strict s from public.saisons where debut = '2001-01-01';
  requete := format(
    'select jsonb_object_agg(g.place::text, jsonb_build_object(''shieldUntil'', r."shieldUntil", '
    '''nightStart'', r."nightStart", ''nightOffUntil'', r."nightOffUntil")) '
    'from (select v.place, v.joueur from public.vitrines v where v.saison = %s and v.monde = 2 '
    'order by v.place limit 500) g '
    'join public.etats_joueur e on e.joueur = g.joueur '
    'cross join lateral jsonb_to_record(e.etat) '
    'as r ("shieldUntil" jsonb, "nightStart" jsonb, "nightOffUntil" jsonb)', s);
  perform pg_temp.plan_par_index(requete, 'etats_joueur', 'etats_joueur_pkey');
  plan := pg_temp.plan_de(requete);
  if plan !~ 'etats_joueur_pkey on etats_joueur[^\n]*\n\s*Index Cond: \(joueur = ' then
    raise exception 'ECHEC : etats_joueur, lue clé par clé, devrait passer par etats_joueur_pkey (B-12). Plan : %',
      plan;
  end if;
end;
$$;
rollback to savepoint avant_les_parties;

set local enable_seqscan = on;

-- 8 quater. La saison se ferme (R-139, tâche A2) : les parties de chaque monde sont figées par
-- lots, prises sans attendre les autres et par joueur croissant ; une ligne qui échoue est mise
-- de côté sans bloquer les autres ; tout s'efface 30 jours après la fin ; la partie figée suit
-- le transfert vers un compte.
reset role;
insert into auth.users (id, is_anonymous) values
  ('00000000-0000-4000-8000-0000000006a1', false),
  ('00000000-0000-4000-8000-0000000006a2', false),
  ('00000000-0000-4000-8000-0000000006a3', false),
  ('00000000-0000-4000-8000-0000000006a4', false),
  ('00000000-0000-4000-8000-0000000006a5', false),
  ('00000000-0000-4000-8000-0000000006a6', false),
  ('00000000-0000-4000-8000-0000000006a7', false),
  ('00000000-0000-4000-8000-0000000006b1', true),
  ('00000000-0000-4000-8000-0000000006b2', false);

do $$
declare
  -- Créés dans le désordre : le lot doit quand même les prendre par joueur croissant.
  joueurs constant uuid[] := array[
    '00000000-0000-4000-8000-0000000006a4',
    '00000000-0000-4000-8000-0000000006a2',
    '00000000-0000-4000-8000-0000000006a1',
    '00000000-0000-4000-8000-0000000006a3',
    '00000000-0000-4000-8000-0000000006a5',
    '00000000-0000-4000-8000-0000000006a6',
    '00000000-0000-4000-8000-0000000006a7'
  ]::uuid[];
  sans_partie constant uuid := '00000000-0000-4000-8000-0000000006a7';
  anonyme constant uuid := '00000000-0000-4000-8000-0000000006b1';
  compte constant uuid := '00000000-0000-4000-8000-0000000006b2';
  -- La date d'effacement que le serveur donnerait : la saison de cette section est plus jeune.
  vieux constant timestamptz := '2000-01-15';
  la_saison bigint;
  en_cours bigint;
  pris jsonb;
  lignes jsonb;
  ecrites integer;
begin
  -- Une saison à part, commencée il y a longtemps, de mondes de 4 places.
  insert into public.saisons (debut, graine) values ('2000-02-01', 6) returning id into la_saison;
  for i in 1..7 loop
    perform public.prendre_place(la_saison, joueurs[i], 4);
  end loop;
  -- Six parties sur sept : la septième place n'a pas de partie (sa création a échoué).
  for i in 1..6 loop
    insert into public.etats_joueur (joueur, saison, etat, version)
    values (joueurs[i], la_saison, jsonb_build_object('n', i), 1);
  end loop;
  if public.monde_de(la_saison, joueurs[1]) <> 1 or public.monde_de(la_saison, joueurs[5]) <> 2 then
    raise exception 'ECHEC : les places de la section 8 quater ne sont pas dans deux mondes';
  end if;

  -- Un joueur sans place dans la saison : rien à prendre.
  if public.prendre_lot_a_figer(la_saison, compte, 4, 2, 3, 60, vieux) is not null then
    raise exception 'ECHEC : un lot est pris pour un joueur sans place';
  end if;

  -- Le premier lot du monde 1 : la file de ce monde seulement est remplie, le lot est pris par
  -- joueur croissant.
  pris := public.prendre_lot_a_figer(la_saison, joueurs[1], 4, 2, 3, 60, vieux);
  if (pris ->> 'monde')::integer <> 1 then
    raise exception 'ECHEC : le lot n''est pas pris dans le monde du joueur : %', pris;
  end if;
  if jsonb_array_length(pris -> 'lot') <> 2
    or (pris -> 'lot' -> 0 ->> 'joueur')::uuid <> '00000000-0000-4000-8000-0000000006a1'
    or (pris -> 'lot' -> 1 ->> 'joueur')::uuid <> '00000000-0000-4000-8000-0000000006a2' then
    raise exception 'ECHEC : le lot n''est pas pris par joueur croissant : %', pris;
  end if;
  if (pris -> 'lot' -> 0 ->> 'version')::integer <> 1
    or (pris -> 'lot' -> 0 -> 'etat' ->> 'n')::integer <> 3
    or (pris -> 'lot' -> 0 ->> 'place')::integer <> 2
    or (pris -> 'lot' -> 0 ->> 'prisLe')::bigint <= 0 then
    raise exception 'ECHEC : le lot ne donne pas la partie, sa version et sa place : %', pris;
  end if;
  if (select count(*) from public.fins_de_saison f where f.saison = la_saison) <> 4
    or exists (select 1 from public.fins_de_saison f where f.saison = la_saison and f.monde <> 1)
    or (select count(*) from public.clotures_monde c where c.saison = la_saison) <> 1 then
    raise exception 'ECHEC : la file d''un autre monde est remplie, ou celle-ci ne l''est pas';
  end if;

  -- Le lot suivant ne reprend pas les lignes réservées : il prend les deux autres.
  pris := public.prendre_lot_a_figer(la_saison, joueurs[2], 4, 2, 3, 60, vieux);
  if jsonb_array_length(pris -> 'lot') <> 2
    or (pris -> 'lot' -> 0 ->> 'joueur')::uuid <> '00000000-0000-4000-8000-0000000006a3'
    or (pris -> 'lot' -> 1 ->> 'joueur')::uuid <> '00000000-0000-4000-8000-0000000006a4' then
    raise exception 'ECHEC : un lot reprend des lignes réservées : %', pris;
  end if;
  if jsonb_array_length(public.prendre_lot_a_figer(la_saison, joueurs[1], 4, 2, 3, 60, vieux) -> 'lot') <> 0 then
    raise exception 'ECHEC : une ligne réservée est reprise avant la fin de sa réservation';
  end if;
  -- Les lignes sont prises sans attendre celles qu'un autre traite (B-28).
  if pg_get_functiondef('public.prendre_lot_a_figer(bigint, uuid, integer, integer, integer, integer, timestamptz)'::regprocedure)
    !~ 'for update skip locked' then
    raise exception 'ECHEC : le lot attend les lignes qu''un autre traite';
  end if;

  -- Écrire le lot : trois parties figées ; la quatrième (a4) a une version périmée, elle n'est
  -- pas écrite et reste à figer.
  lignes := jsonb_build_array(
    jsonb_build_object('joueur', '00000000-0000-4000-8000-0000000006a4', 'version', 7,
      'etat', '{"n":40}'::jsonb, 'resultat', '{"kills":0}'::jsonb, 'cle', '04',
      'carte', null, 'planche', null),
    jsonb_build_object('joueur', '00000000-0000-4000-8000-0000000006a1', 'version', 1,
      'etat', '{"n":30}'::jsonb, 'resultat', '{"kills":2}'::jsonb, 'cle', '03',
      'carte', '{"name":"Prima"}'::jsonb, 'planche', '{"name":"Prima"}'::jsonb),
    jsonb_build_object('joueur', '00000000-0000-4000-8000-0000000006a2', 'version', 1,
      'etat', '{"n":20}'::jsonb, 'resultat', '{"kills":0}'::jsonb, 'cle', '02',
      'carte', null, 'planche', null),
    jsonb_build_object('joueur', '00000000-0000-4000-8000-0000000006a3', 'version', 1,
      'etat', '{"n":10}'::jsonb, 'resultat', '{"kills":1}'::jsonb, 'cle', '01',
      'carte', null, 'planche', null)
  );
  ecrites := public.ecrire_lot_fige(la_saison, 949363200000, lignes);
  if ecrites <> 3 then
    raise exception 'ECHEC : % parties figées au lieu de 3', ecrites;
  end if;
  if (select e.version from public.etats_joueur e where e.joueur = joueurs[3]) <> 2
    or (select e.etat ->> 'n' from public.etats_joueur e where e.joueur = joueurs[3]) <> '30'
    or (select f.cle from public.fins_de_saison f where f.saison = la_saison and f.joueur = joueurs[3]) <> '03'
    or (select f.resultat ->> 'kills' from public.fins_de_saison f
      where f.saison = la_saison and f.joueur = joueurs[3]) <> '2' then
    raise exception 'ECHEC : la partie figée, son résultat ou sa clé ne sont pas écrits';
  end if;
  if (select e.version from public.etats_joueur e where e.joueur = joueurs[1]) <> 1
    or exists (select 1 from public.fins_de_saison f
      where f.saison = la_saison and f.joueur = joueurs[1] and f.etat is not null) then
    raise exception 'ECHEC : une partie dont la version a bougé a été figée';
  end if;
  if (select v.carte ->> 'name' from public.vitrines v
      where v.saison = la_saison and v.joueur = joueurs[3]) <> 'Prima'
    or (select p.planche ->> 'name' from public.planches p
      where p.joueur = joueurs[3] and p.saison = 949363200000) <> 'Prima' then
    raise exception 'ECHEC : la vitrine ou la planche de la partie figée ne sont pas écrites';
  end if;
  -- Écrire deux fois le même lot ne refige rien.
  if public.ecrire_lot_fige(la_saison, 949363200000, lignes) <> 0 then
    raise exception 'ECHEC : une partie figée a été figée une seconde fois';
  end if;
  begin
    perform public.ecrire_lot_fige(la_saison, 949363200000,
      (select jsonb_agg(lignes -> 0) from generate_series(1, 101)));
    raise exception 'ECHEC : un lot de plus de 100 lignes est accepté';
  exception when raise_exception then
    if sqlerrm like 'ECHEC%' then raise; end if;
  end;

  -- Mise de côté (B-28) : réservée zéro seconde, la ligne de a4 est reprise, puis, au troisième
  -- essai manqué, elle n'est plus prise ; elle ne bloque pas le reste.
  update public.fins_de_saison set reservee_jusqu_a = now() where saison = la_saison;
  pris := public.prendre_lot_a_figer(la_saison, joueurs[1], 4, 2, 3, 0, vieux);
  if jsonb_array_length(pris -> 'lot') <> 1
    or (pris -> 'lot' -> 0 ->> 'joueur')::uuid <> joueurs[1] then
    raise exception 'ECHEC : la ligne à refaire n''est pas reprise : %', pris;
  end if;
  perform public.prendre_lot_a_figer(la_saison, joueurs[1], 4, 2, 3, 0, vieux);
  if jsonb_array_length(public.prendre_lot_a_figer(la_saison, joueurs[1], 4, 2, 3, 0, vieux) -> 'lot') <> 0 then
    raise exception 'ECHEC : une ligne qui a échoué trois fois est reprise encore';
  end if;
  if (select f.essais from public.fins_de_saison f
      where f.saison = la_saison and f.joueur = joueurs[1]) <> 3 then
    raise exception 'ECHEC : les essais de la ligne mise de côté ne sont pas comptés';
  end if;

  -- Le monde 2 : sa file est remplie à son premier lot, sans la place qui n'a pas de partie.
  pris := public.prendre_lot_a_figer(la_saison, joueurs[6], 4, 10, 3, 60, vieux);
  if (pris ->> 'monde')::integer <> 2 or jsonb_array_length(pris -> 'lot') <> 2
    or (pris -> 'lot' -> 0 ->> 'joueur')::uuid <> joueurs[5]
    or exists (select 1 from public.fins_de_saison f
      where f.saison = la_saison and f.joueur = sans_partie) then
    raise exception 'ECHEC : le monde 2 n''est pas pris à part, ou une place sans partie est dans la file : %', pris;
  end if;
  -- Et il est figé comme le monde 1 : sa vitrine va dans le monde 2.
  ecrites := public.ecrire_lot_fige(la_saison, 949363200000, jsonb_build_array(
    jsonb_build_object('joueur', joueurs[5], 'version', 1, 'etat', '{"n":50}'::jsonb,
      'resultat', '{"kills":0}'::jsonb, 'cle', '05', 'carte', '{"name":"Quinta"}'::jsonb,
      'planche', null),
    jsonb_build_object('joueur', joueurs[6], 'version', 1, 'etat', '{"n":60}'::jsonb,
      'resultat', '{"kills":0}'::jsonb, 'cle', '06', 'carte', null, 'planche', null)));
  if ecrites <> 2
    or exists (select 1 from public.fins_de_saison f
      where f.saison = la_saison and f.monde = 2 and f.etat is null)
    or (select v.monde from public.vitrines v
      where v.saison = la_saison and v.joueur = joueurs[5]) <> 2 then
    raise exception 'ECHEC : le monde 2 n''est pas figé : % parties', ecrites;
  end if;

  -- Les bornes : un lot sans borne est refusé.
  begin
    perform public.prendre_lot_a_figer(la_saison, joueurs[1], 4, 1000, 3, 60, vieux);
    raise exception 'ECHEC : un lot de 1000 lignes est accepté';
  exception when raise_exception then
    if sqlerrm like 'ECHEC%' then raise; end if;
  end;

  -- La partie figée suit le transfert d'une partie anonyme vers un compte (C-09, R-106).
  select id into strict en_cours from public.saisons order by debut desc limit 1;
  perform public.enregistrer(anonyme, en_cours, 0, '{"counters":{"harvests":3}}', null, null);
  insert into public.fins_de_saison (saison, joueur, monde, place, pris_le)
  values (la_saison, anonyme, 1, 3, now());
  if not public.transferer(anonyme, compte) then
    raise exception 'ECHEC : le transfert de la section 8 quater est refusé';
  end if;
  if exists (select 1 from public.fins_de_saison f where f.joueur = anonyme)
    or not exists (select 1 from public.fins_de_saison f
      where f.joueur = compte and f.saison = la_saison) then
    raise exception 'ECHEC : la partie figée n''a pas suivi le transfert';
  end if;

  -- L'effacement à 30 jours, par lots : une saison plus jeune que la date n'est pas touchée.
  insert into public.fins_de_saison (saison, joueur, monde, place, pris_le)
  values (en_cours, compte, 1, 0, now());
  if public.effacer_saisons_finies('2000-01-15', 100) <> 0 then
    raise exception 'ECHEC : une saison trop jeune est effacée';
  end if;
  if public.effacer_saisons_finies('2000-03-01', 3) <> 3 then
    raise exception 'ECHEC : l''effacement ne va pas par lots';
  end if;
  -- Tant qu'une partie figée de la saison reste, ses mondes gardent leur ligne.
  if (select count(*) from public.clotures_monde c where c.saison = la_saison) <> 2 then
    raise exception 'ECHEC : la clôture d''un monde est effacée avant ses parties figées';
  end if;
  perform public.effacer_saisons_finies('2000-03-01', 100);
  if exists (select 1 from public.fins_de_saison f where f.saison = la_saison)
    or exists (select 1 from public.clotures_monde c where c.saison = la_saison) then
    raise exception 'ECHEC : il reste des lignes d''une saison finie depuis plus de 30 jours';
  end if;
  -- Une fois effacée, la saison n'est plus figée : la file ne se remplit pas à nouveau (B-13).
  -- L'appel et la lecture des tables en deux instructions : dans une seule, la lecture verrait
  -- les tables d'avant l'appel.
  if public.prendre_lot_a_figer(la_saison, joueurs[1], 4, 2, 3, 60, '2000-03-01') is not null then
    raise exception 'ECHEC : une saison effacée est remise dans la file';
  end if;
  if exists (select 1 from public.fins_de_saison f where f.saison = la_saison)
    or exists (select 1 from public.clotures_monde c where c.saison = la_saison) then
    raise exception 'ECHEC : une saison effacée laisse des lignes dans la file';
  end if;
  if not exists (select 1 from public.fins_de_saison f where f.saison = en_cours and f.joueur = compte) then
    raise exception 'ECHEC : l''effacement touche la saison en cours';
  end if;
  delete from public.fins_de_saison where saison = en_cours and joueur = compte;
end;
$$;

-- Les plans des requêtes de la clôture (B-12) : la file d'un monde, l'écriture d'une ligne,
-- l'effacement et le compte passent par leurs index. La saison de la section 8 ter (quatre
-- mondes de 100 parties) est mise dans la file ; la moitié est figée.
do $$
declare
  s bigint;
begin
  select id into strict s from public.saisons where debut = '2001-01-01';
  insert into public.fins_de_saison (saison, joueur, monde, place, pris_le, etat, resultat, cle)
  select p.saison, p.joueur, p.monde, p.place, p.pris_le,
    case when p.place % 2 = 0 then '{}'::jsonb end,
    case when p.place % 2 = 0 then '{}'::jsonb end,
    case when p.place % 2 = 0 then lpad(p.place::text, 8, '0') end
  from public.places p where p.saison = s;
end;
$$;

analyze public.fins_de_saison;
set local enable_seqscan = off;

do $$
declare
  s bigint;
  j uuid;
begin
  select id into strict s from public.saisons where debut = '2001-01-01';
  select p.joueur into strict j from public.places p where p.saison = s and p.monde = 2 and p.place = 7;
  -- prendre_lot_a_figer : les lignes à figer d'un monde, par joueur croissant.
  perform pg_temp.plan_par_index(format(
    'select f.joueur from public.fins_de_saison f where f.saison = %s and f.monde = 2 '
    'and f.etat is null and f.essais < 3 and (f.reservee_jusqu_a is null or f.reservee_jusqu_a <= now()) '
    'order by f.joueur limit 25 for update skip locked', s),
    'fins_de_saison', 'fins_a_figer');
  -- ecrire_lot_fige : la ligne d'un joueur, par la clé.
  perform pg_temp.plan_par_index(format(
    'select f.monde, f.place from public.fins_de_saison f where f.saison = %s and f.joueur = %L '
    'and f.etat is null', s, j),
    'fins_de_saison', 'fins_de_saison_pkey|fins_par_joueur');
  -- effacer_saisons_finies : les lignes des vieilles saisons, par la clé.
  perform pg_temp.plan_par_index(
    'select f.saison, f.joueur from public.fins_de_saison f where f.saison in '
    '(select x.id from public.saisons x where x.debut < ''2001-06-01'') '
    'order by f.saison, f.joueur limit 100',
    'fins_de_saison', 'fins_de_saison_pkey');
  -- effacer_saisons_finies : reste-t-il une partie figée de la saison ? Par la clé.
  perform pg_temp.plan_par_index(format(
    'select 1 from public.fins_de_saison f where f.saison = %s limit 1', s),
    'fins_de_saison', 'fins_de_saison_pkey|fins_a_figer|fins_par_cle');
  -- effacer_saisons_finies : les mondes des vieilles saisons, par la clé.
  perform pg_temp.plan_par_index(
    'select c.saison, c.monde from public.clotures_monde c where c.saison in '
    '(select x.id from public.saisons x where x.debut < ''2001-06-01'') '
    'order by c.saison, c.monde limit 100',
    'clotures_monde', 'clotures_monde_pkey');
  -- transferer, et l'effacement avec le compte : par le joueur.
  perform pg_temp.plan_par_index(format(
    'select 1 from public.fins_de_saison f where f.joueur = %L', j),
    'fins_de_saison', 'fins_par_joueur|fins_de_saison_pkey');
  -- Le classement de la saison (tâche A4) : les premières clés.
  perform pg_temp.plan_par_index(format(
    'select f.joueur from public.fins_de_saison f where f.saison = %s and f.cle is not null '
    'order by f.cle desc limit 3', s),
    'fins_de_saison', 'fins_par_cle');
end;
$$;

set local enable_seqscan = on;
delete from public.fins_de_saison
where saison = (select id from public.saisons where debut = '2001-01-01');

set local role authenticated;
do $$
begin
  begin
    perform 1 from public.fins_de_saison;
    raise exception 'ECHEC : un joueur lit les parties figées sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.clotures_monde;
    raise exception 'ECHEC : un joueur lit les clôtures des mondes';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.prendre_lot_a_figer(1, '00000000-0000-4000-8000-00000000000a', 4, 2, 3, 60, now());
    raise exception 'ECHEC : un joueur prend un lot à figer';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.ecrire_lot_fige(1, 0, '[]');
    raise exception 'ECHEC : un joueur écrit un lot figé';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.effacer_saisons_finies(now(), 1);
    raise exception 'ECHEC : un joueur efface des saisons';
  exception when insufficient_privilege then null;
  end;
end;
$$;

set local role anon;
do $$
begin
  begin
    perform public.prendre_lot_a_figer(1, '00000000-0000-4000-8000-00000000000a', 4, 2, 3, 60, now());
    raise exception 'ECHEC : un visiteur prend un lot à figer';
  exception when insufficient_privilege then null;
  end;
end;
$$;

-- 8 quinquies. La marque brouillée de l'adresse (R-142b, ADR 0054) : écrite par le serveur seulement,
-- une ligne par joueur, par jour et par marque, effacée au bout de la durée donnée (30 jours).
reset role;
do $$
declare
  alice constant uuid := '00000000-0000-4000-8000-00000000000a';
  bob constant uuid := '00000000-0000-4000-8000-00000000000b';
  m1 constant text := repeat('a', 64);
  m2 constant text := repeat('b', 64);
begin
  perform public.noter_marque(alice, date '2027-02-01', m1, 30);
  perform public.noter_marque(alice, date '2027-02-01', m1, 30);
  if (select count(*) from public.marques_adresse where joueur = alice) <> 1 then
    raise exception 'ECHEC : la même marque du même jour est gardée deux fois';
  end if;
  -- Une adresse qui change dans la journée est vue aussi.
  perform public.noter_marque(alice, date '2027-02-01', m2, 30);
  if (select count(*) from public.marques_adresse where joueur = alice) <> 2 then
    raise exception 'ECHEC : une deuxième marque du même jour n''est pas gardée';
  end if;

  -- 30 jours plus tard, la marque du 1er février s'en va ; celle du lendemain reste.
  perform public.noter_marque(bob, date '2027-02-02', m1, 30);
  perform public.noter_marque(bob, date '2027-03-03', m2, 30);
  if exists (select 1 from public.marques_adresse where jour = date '2027-02-01') then
    raise exception 'ECHEC : une marque de 30 jours n''est pas effacée';
  end if;
  if not exists (select 1 from public.marques_adresse where joueur = bob and jour = date '2027-02-02') then
    raise exception 'ECHEC : une marque de 29 jours est effacée trop tôt';
  end if;

  begin
    perform public.noter_marque(alice, date '2027-03-03', m1, 31);
    raise exception 'ECHEC : une garde de plus de 30 jours est acceptée';
  exception when raise_exception then
    if sqlerrm <> 'garder_jours' then raise; end if;
  end;
  begin
    insert into public.marques_adresse (joueur, jour, marque) values (alice, date '2027-03-03', 'abc');
    raise exception 'ECHEC : une marque mal formée est acceptée';
  exception when check_violation then null;
  end;

  -- Pour la section 9 : une marque d'Alice, qui doit partir avec son compte.
  perform public.noter_marque(alice, date '2027-03-03', m1, 30);
end;
$$;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}';
do $$
begin
  begin
    perform count(*) from public.marques_adresse;
    raise exception 'ECHEC : un joueur lit les marques d''adresse';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.noter_marque(
      '00000000-0000-4000-8000-00000000000a', date '2027-03-03', repeat('c', 64), 30);
    raise exception 'ECHEC : un joueur écrit une marque d''adresse';
  exception when insufficient_privilege then null;
  end;
end;
$$;

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
do $$
begin
  begin
    perform count(*) from public.marques_adresse;
    raise exception 'ECHEC : un visiteur non connecté lit les marques d''adresse';
  exception when insufficient_privilege then null;
  end;
end;
$$;

set local role service_role;
set local request.jwt.claims = '{"role":"service_role"}';
do $$
begin
  perform public.noter_marque(
    '00000000-0000-4000-8000-00000000000b', date '2027-03-03', repeat('d', 64), 30);
end;
$$;

-- La purge est bornée (règles B-12, B-14) : un appel efface au plus 100 marques expirées, les
-- plus vieilles d'abord ; les appels suivants continuent.
reset role;
insert into public.marques_adresse (joueur, jour, marque)
select '00000000-0000-4000-8000-00000000000b', date '2027-01-01' + (i % 20), md5(i::text) || md5((-i)::text)
from generate_series(1, 250) as i;
do $$
declare
  bob constant uuid := '00000000-0000-4000-8000-00000000000b';
  restent bigint;
begin
  perform public.noter_marque(bob, date '2027-03-03', repeat('e', 64), 30);
  restent := (select count(*) from public.marques_adresse where jour <= date '2027-02-01');
  if restent <> 150 then
    raise exception 'ECHEC : un appel devait effacer 100 marques expirées, il en reste %', restent;
  end if;
  -- Les 7 premiers jours tiennent 90 marques, le 8e en tient 13 : il ne reste rien avant le 8.
  if exists (select 1 from public.marques_adresse where jour < date '2027-01-08') then
    raise exception 'ECHEC : la purge n''efface pas les plus vieilles marques d''abord';
  end if;
  perform public.noter_marque(bob, date '2027-03-03', repeat('e', 64), 30);
  perform public.noter_marque(bob, date '2027-03-03', repeat('e', 64), 30);
  if exists (select 1 from public.marques_adresse where jour <= date '2027-02-01') then
    raise exception 'ECHEC : les appels suivants ne finissent pas la purge';
  end if;
  if not exists (select 1 from public.marques_adresse where joueur = bob and jour = date '2027-03-03') then
    raise exception 'ECHEC : la purge efface une marque du jour';
  end if;
end;
$$;

-- Les plans (règle B-12) : retrouver une marque, et purger par jour, passent par leur index.
reset role;
insert into public.marques_adresse (joueur, jour, marque)
select '00000000-0000-4000-8000-00000000000b', date '2027-03-03' - (i % 30), md5(i::text) || md5((i + 1)::text)
from generate_series(1, 3000) as i
on conflict do nothing;
analyze public.marques_adresse;
set local enable_seqscan = off;
do $$
begin
  perform pg_temp.plan_par_index(format(
    'select m.joueur from public.marques_adresse m where m.marque = %L and m.jour > date %L',
    repeat('a', 64), '2027-02-01'),
    'marques_adresse', 'marques_adresse_par_marque');
  -- La purge de noter_marque : les plus vieilles d'abord, 100 au plus.
  perform pg_temp.plan_par_index(
    'select v.joueur from public.marques_adresse v where v.jour <= date ''2027-02-01'' '
    'order by v.jour limit 100',
    'marques_adresse', 'marques_adresse_par_jour');
  -- Et le delete lui-même : la ligne à effacer est retrouvée par un index, jamais en parcourant
  -- toute la table (explain seul, rien n'est effacé).
  perform pg_temp.plan_par_index(
    'delete from public.marques_adresse m where (m.joueur, m.jour, m.marque) in ('
    'select v.joueur, v.jour, v.marque from public.marques_adresse v '
    'where v.jour <= date ''2027-02-01'' order by v.jour limit 100 for update skip locked)',
    'marques_adresse', null);
end;
$$;
set local enable_seqscan = on;
delete from public.marques_adresse where joueur = '00000000-0000-4000-8000-00000000000b';

-- 8 sexies. Le compte des gestes faits à l'écran (R-141, règle C-17) : des totaux par jour,
-- palier et geste, sans joueur ; écrit par le serveur, lu par un gardien seulement.
reset role;
do $$
declare
  alice constant uuid := '00000000-0000-4000-8000-00000000000a';
  bob constant uuid := '00000000-0000-4000-8000-00000000000b';
  stats jsonb;
begin
  perform public.noter_gestes(date '2027-02-01', 6, '{"goTo": 2}', 100, 400);
  perform public.noter_gestes(date '2027-02-01', 6, '{"goTo": 3}', 100, 400);
  perform public.noter_gestes(date '2027-02-01', 7, '{"goTo": 1}', 100, 400);
  if (select u.nombre from public.usage_gestes u
      where u.jour = date '2027-02-01' and u.palier = 6 and u.geste = 'goTo') <> 5 then
    raise exception 'ECHEC : les gestes du même jour et du même palier ne s''additionnent pas';
  end if;
  -- Ce qui est mal formé est laissé, sans faire échouer le reste.
  perform public.noter_gestes(date '2027-02-01', 6,
    '{"goTo": 1, "pas un nom": 2, "zero": 0, "trop": 5000, "audela": 101, "demi": 1.5, "texte": "3", "liste": [1]}', 100, 400);
  perform public.noter_gestes(date '2027-02-01', 6, '[1, 2]', 100, 400);
  perform public.noter_gestes(date '2027-02-01', 6, null, 100, 400);
  perform public.noter_gestes(date '2027-02-01', -1, '{"goTo": 1}', 100, 400);
  if (select count(*) from public.usage_gestes) <> 2 then
    raise exception 'ECHEC : un geste mal formé est gardé : %',
      (select jsonb_agg(u) from public.usage_gestes u);
  end if;
  if (select u.nombre from public.usage_gestes u where u.palier = 6) <> 6 then
    raise exception 'ECHEC : un geste bien formé est perdu à côté d''un mal formé';
  end if;
  begin
    insert into public.usage_gestes (jour, palier, geste, nombre)
    values (date '2027-02-02', 1, 'goTo', -1);
    raise exception 'ECHEC : un nombre négatif est accepté';
  exception when check_violation then null;
  end;

  -- Un plafond ou une durée hors des bornes est refusé : la base ne croit pas le serveur sur
  -- parole.
  begin
    perform public.noter_gestes(date '2027-02-01', 6, '{"goTo": 1}', 0, 400);
    raise exception 'ECHEC : un plafond de zéro est accepté';
  exception when raise_exception then
    if sqlerrm <> 'plafond' then raise; end if;
  end;
  begin
    perform public.noter_gestes(date '2027-02-01', 6, '{"goTo": 1}', 1001, 400);
    raise exception 'ECHEC : un plafond au-delà de mille est accepté';
  exception when raise_exception then
    if sqlerrm <> 'plafond' then raise; end if;
  end;
  begin
    perform public.noter_gestes(date '2027-02-01', 6, '{"goTo": 1}', 100, 29);
    raise exception 'ECHEC : des totaux gardés moins de trente jours';
  exception when raise_exception then
    if sqlerrm <> 'garder_jours' then raise; end if;
  end;
  begin
    perform public.noter_gestes(date '2027-02-01', 6, '{"goTo": 1}', 100, null);
    raise exception 'ECHEC : une durée vide est acceptée';
  exception when raise_exception then
    if sqlerrm <> 'garder_jours' then raise; end if;
  end;
  if (select u.nombre from public.usage_gestes u where u.palier = 6) <> 6 then
    raise exception 'ECHEC : un appel refusé a quand même compté ses gestes';
  end if;

  -- La purge (règle B-13) : à chaque appel, au plus cent lignes de 400 jours ou plus partent,
  -- les plus vieilles d'abord ; une ligne de 399 jours reste.
  insert into public.usage_gestes (jour, palier, geste, nombre)
  select date '2027-02-01' - 500 + i, 1, 'goTo', 1 from generate_series(0, 100) i;
  insert into public.usage_gestes (jour, palier, geste, nombre) values
    (date '2027-02-01' - 400, 2, 'goTo', 1),
    (date '2027-02-01' - 399, 2, 'goTo', 1);
  perform public.noter_gestes(date '2027-02-01', 6, '{}', 100, 400);
  if (select count(*) from public.usage_gestes where jour <= date '2027-02-01' - 400) <> 2 then
    raise exception 'ECHEC : la purge n''efface pas cent lignes, les plus vieilles d''abord : %',
      (select jsonb_agg(u.jour) from public.usage_gestes u where u.palier in (1, 2));
  end if;
  if not exists (select 1 from public.usage_gestes
                 where jour = date '2027-02-01' - 400 and palier = 2) then
    raise exception 'ECHEC : la purge n''a pas pris les plus vieilles lignes d''abord';
  end if;
  perform public.noter_gestes(date '2027-02-01', 6, '{}', 100, 400);
  if exists (select 1 from public.usage_gestes where jour <= date '2027-02-01' - 400) then
    raise exception 'ECHEC : une ligne de 400 jours reste après la purge';
  end if;
  if not exists (select 1 from public.usage_gestes
                 where jour = date '2027-02-01' - 399 and palier = 2) then
    raise exception 'ECHEC : la purge efface une ligne de 399 jours';
  end if;
  delete from public.usage_gestes where palier in (1, 2);
  if (select count(*) from public.usage_gestes) <> 2 then
    raise exception 'ECHEC : la purge touche aux totaux récents';
  end if;

  -- Les totaux : à un gardien seulement, et sans aucun identifiant de joueur.
  if public.statistiques_gestes(bob, date '2027-02-01') is not null then
    raise exception 'ECHEC : un compte qui n''est pas gardien lit les gestes';
  end if;
  stats := public.statistiques_gestes(alice, date '2027-02-01');
  if jsonb_array_length(stats) <> 2 then
    raise exception 'ECHEC : statistiques des gestes : %', stats;
  end if;
  if public.statistiques_gestes(alice, date '2027-03-10') <> '[]'::jsonb then
    raise exception 'ECHEC : les gestes de plus de trente jours sont encore lus';
  end if;
  if stats::text like '%00000000-0000-4000-8000%' then
    raise exception 'ECHEC : les gestes laissent sortir un identifiant de joueur';
  end if;
end;
$$;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}';
do $$
begin
  begin
    perform count(*) from public.usage_gestes;
    raise exception 'ECHEC : un joueur lit le compte des gestes';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.noter_gestes(date '2027-02-01', 6, '{"goTo": 1}', 100, 400);
    raise exception 'ECHEC : un joueur écrit dans le compte des gestes';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.statistiques_gestes('00000000-0000-4000-8000-00000000000a', date '2027-02-01');
    raise exception 'ECHEC : un joueur appelle les statistiques des gestes';
  exception when insufficient_privilege then null;
  end;
end;
$$;

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
do $$
begin
  begin
    perform count(*) from public.usage_gestes;
    raise exception 'ECHEC : un visiteur non connecté lit le compte des gestes';
  exception when insufficient_privilege then null;
  end;
end;
$$;

set local role service_role;
set local request.jwt.claims = '{"role":"service_role"}';
do $$
begin
  perform public.noter_gestes(date '2027-02-03', 6, '{"goTo": 1}', 100, 400);
end;
$$;

-- 8 septies. Le classement de la saison et le podium (R-139, tâche A4) : un monde se compte quand
-- toutes ses parties sont figées ou mises de côté ; un monde où personne ne revient est figé par
-- les requêtes d'un autre monde ; un monde sans partie compte comme compté ; le podium est copié
-- une fois, sans identifiant de joueur, et lu par index ; les rangs de la saison sont numérotés
-- par lots, seulement une fois le podium prêt ; tout s'efface 30 jours après la fin, sauf le
-- podium.
reset role;
insert into auth.users (id, is_anonymous) values
  ('00000000-0000-4000-8000-0000000007a1', false),
  ('00000000-0000-4000-8000-0000000007a2', false),
  ('00000000-0000-4000-8000-0000000007a3', false),
  ('00000000-0000-4000-8000-0000000007a4', false),
  ('00000000-0000-4000-8000-0000000007a5', false);

do $$
declare
  p1 constant uuid := '00000000-0000-4000-8000-0000000007a1';
  p2 constant uuid := '00000000-0000-4000-8000-0000000007a2';
  p3 constant uuid := '00000000-0000-4000-8000-0000000007a3';
  p4 constant uuid := '00000000-0000-4000-8000-0000000007a4';
  -- Une place sans partie : son monde n'a rien à figer.
  p5 constant uuid := '00000000-0000-4000-8000-0000000007a5';
  vieux constant timestamptz := '2000-01-15';
  sortes constant jsonb := '[{"sorte": "banner", "nombre": 3}, {"sorte": "apex:pterosaur", "nombre": 1},
    {"sorte": "apex:earlyBird", "nombre": 1}, {"sorte": "first:cell", "nombre": 1}]';
  la_saison bigint;
  j uuid;
  n1 integer;
  n2 integer;
  n3 integer;
  reponse jsonb;
  le_podium jsonb;
  pret boolean;
begin
  insert into public.saisons (debut, graine) values ('2002-03-01', 8) returning id into la_saison;
  foreach j in array array[p1, p2, p3, p4, p5] loop
    perform public.prendre_place(la_saison, j, 2);
  end loop;
  insert into public.etats_joueur (joueur, saison, etat, version)
  select u.joueur, la_saison, '{}'::jsonb, 1 from unnest(array[p1, p2, p3, p4]) as u(joueur);
  if public.monde_de(la_saison, p1) <> 1 or public.monde_de(la_saison, p3) <> 2
    or public.monde_de(la_saison, p5) <> 3
    or (select s.monde_ouvert from public.saisons s where s.id = la_saison) <> 3 then
    raise exception 'ECHEC : les places de la section 8 septies ne sont pas dans trois mondes';
  end if;

  -- Rien n'est figé : rien à compter, on attend.
  if public.monde_a_compter(la_saison, p1, 2, 3) is not null then
    raise exception 'ECHEC : un monde se compte avant d''être figé';
  end if;

  -- Le monde 1 est figé.
  perform public.prendre_lot_a_figer(la_saison, p1, 2, 10, 3, 60, vieux);
  perform public.ecrire_lot_fige(la_saison, 0, jsonb_build_array(
    jsonb_build_object('joueur', p1, 'version', 1, 'etat', '{}'::jsonb,
      'resultat', '{"qui": "un"}'::jsonb, 'cle', '0500'),
    jsonb_build_object('joueur', p2, 'version', 1, 'etat', '{}'::jsonb,
      'resultat', '{"qui": "deux"}'::jsonb, 'cle', '0400')));

  -- Le monde 2 n'a pas encore sa file : ses joueurs attendent.
  if public.monde_a_compter(la_saison, p3, 2, 3) is not null then
    raise exception 'ECHEC : un monde sans file se compte';
  end if;

  reponse := public.monde_a_compter(la_saison, p1, 2, 3);
  if reponse ->> 'etat' <> 'compter' or (reponse ->> 'monde')::integer <> 1
    or jsonb_array_length(reponse -> 'lignes') <> 2
    or reponse #>> '{lignes,0,joueur}' <> p1::text
    or reponse #>> '{lignes,1,cle}' <> '0400'
    or reponse #>> '{lignes,1,resultat,qui}' <> 'deux' then
    raise exception 'ECHEC : le monde 1 prêt ne se compte pas : %', reponse;
  end if;

  pret := public.ecrire_monde_compte(la_saison, 1,
    jsonb_build_array(jsonb_build_object('joueur', p1, 'rang', 1), jsonb_build_object('joueur', p2, 'rang', 2)),
    '[{"sorte": "banner", "cle": "0100", "entree": {"banniere": "aby"}},
      {"sorte": "apex:pterosaur", "cle": "1900", "entree": {"qui": "un"}},
      {"sorte": "first:cell", "cle": "0050", "entree": {"qui": "deux"}}]',
    '[{"lignee": "pterosaur", "nombre": 1}]', 3, 5, sortes, 3);
  if pret
    or (select f.rang_monde from public.fins_de_saison f where f.saison = la_saison and f.joueur = p2) <> 2
    or not exists (select 1 from public.clotures_monde c
      where c.saison = la_saison and c.monde = 1 and c.comptee_le is not null)
    or (select p.prochain_monde from public.podiums p where p.saison = la_saison) <> 2
    or (select count(*) from public.podium_lignes l where l.saison = la_saison) <> 3 then
    raise exception 'ECHEC : le décompte du monde 1 n''est pas écrit comme il faut';
  end if;

  -- Un monde déjà compté n'est pas réécrit : les compteurs ne doublent pas.
  perform public.ecrire_monde_compte(la_saison, 1, '[]', '[]',
    '[{"lignee": "pterosaur", "nombre": 1}]', 3, 5, sortes, 3);
  if (select g.nombre from public.podium_lignees g
      where g.saison = la_saison and g.lignee = 'pterosaur') <> 1 then
    raise exception 'ECHEC : un monde compté deux fois';
  end if;

  -- Le podium n'est pas prêt : aucun rang de la saison n'est numéroté.
  n1 := public.numeroter_rangs(la_saison, 2);
  if n1 <> 0 or exists (select 1 from public.fins_de_saison f
      where f.saison = la_saison and f.rang_saison is not null)
    or (select p.rangs_numerotes from public.podiums p where p.saison = la_saison) <> 0 then
    raise exception 'ECHEC : des rangs de la saison sont numérotés avant que le podium soit prêt';
  end if;

  -- Personne ne revient dans le monde 2 : les requêtes du monde 1, déjà compté, le figent.
  reponse := public.prendre_lot_a_figer(la_saison, p1, 2, 1, 3, 60, vieux);
  if (reponse ->> 'monde')::integer <> 2 or reponse #>> '{lot,0,joueur}' <> p3::text then
    raise exception 'ECHEC : le lot n''est pas pris dans le premier monde pas encore compté : %', reponse;
  end if;
  perform public.ecrire_lot_fige(la_saison, 0, jsonb_build_array(
    jsonb_build_object('joueur', p3, 'version', 1, 'etat', '{}'::jsonb,
      'resultat', '{"qui": "trois"}'::jsonb, 'cle', '0600')));
  -- Le monde 2 a encore une partie à figer : on attend.
  if public.monde_a_compter(la_saison, p1, 2, 3) is not null then
    raise exception 'ECHEC : un monde se compte avant que toutes ses parties soient figées';
  end if;
  -- Celle-ci a échoué trop de fois : mise de côté, elle n'arrête plus le monde.
  update public.fins_de_saison set essais = 3, reservee_jusqu_a = null
  where saison = la_saison and joueur = p4;
  reponse := public.monde_a_compter(la_saison, p1, 2, 3);
  if reponse ->> 'etat' <> 'compter' or (reponse ->> 'monde')::integer <> 2
    or jsonb_array_length(reponse -> 'lignes') <> 1 then
    raise exception 'ECHEC : le monde 2 ne se compte pas sans sa partie mise de côté : %', reponse;
  end if;

  -- Le monde 2 compté, le monde 3 n'a aucune partie : le podium est prêt.
  pret := public.ecrire_monde_compte(la_saison, 2,
    jsonb_build_array(jsonb_build_object('joueur', p3, 'rang', 1)),
    '[{"sorte": "banner", "cle": "0300", "entree": {"banniere": "krk"}},
      {"sorte": "apex:pterosaur", "cle": "1800", "entree": {"qui": "trois"}},
      {"sorte": "apex:earlyBird", "cle": "1700", "entree": {"qui": "oiseau"}}]',
    '[{"lignee": "pterosaur", "nombre": 1}, {"lignee": "earlyBird", "nombre": 1}]', 3, 5, sortes, 3);
  select p.podium into le_podium from public.podiums p where p.saison = la_saison;
  if not pret or le_podium is null
    or jsonb_array_length(le_podium -> 'joueurs') <> 3
    or le_podium #>> '{joueurs,0,resultat,qui}' <> 'trois'
    or le_podium #>> '{joueurs,0,monde}' <> '2'
    or le_podium #>> '{joueurs,2,resultat,qui}' <> 'deux'
    or le_podium -> 'lignes' <> '[{"sorte": "banner", "entree": {"banniere": "krk"}},
      {"sorte": "banner", "entree": {"banniere": "aby"}},
      {"sorte": "apex:pterosaur", "entree": {"qui": "un"}},
      {"sorte": "apex:earlyBird", "entree": {"qui": "oiseau"}},
      {"sorte": "first:cell", "entree": {"qui": "deux"}}]'::jsonb
    or le_podium -> 'lignees' <> '[{"lignee": "earlyBird", "nombre": 1},
      {"lignee": "pterosaur", "nombre": 2}]'::jsonb then
    raise exception 'ECHEC : le podium n''est pas celui attendu : %', le_podium;
  end if;
  -- Aucun identifiant de joueur dans le podium (C-09).
  if le_podium::text ~ '0000000007a' then
    raise exception 'ECHEC : le podium porte un identifiant de joueur';
  end if;
  -- Prêt, il ne bouge plus.
  pret := public.avancer_podium(la_saison, 5, sortes, 3);
  if not pret or (select p.podium from public.podiums p where p.saison = la_saison) <> le_podium then
    raise exception 'ECHEC : le podium prêt a changé';
  end if;
  -- Prêt, un décompte en retard rend la main sans rien écrire (le chemin sans verrou, B-14).
  pret := public.ecrire_monde_compte(la_saison, 2, '[]',
    '[{"sorte": "banner", "cle": "9999", "entree": {"banniere": "tard"}}]',
    '[{"lignee": "pterosaur", "nombre": 5}]', 3, 5, sortes, 3);
  if not pret
    or (select g.nombre from public.podium_lignees g
      where g.saison = la_saison and g.lignee = 'pterosaur') <> 2
    or exists (select 1 from public.podium_lignes l where l.saison = la_saison and l.cle = '9999') then
    raise exception 'ECHEC : un décompte écrit après que le podium est prêt';
  end if;

  -- Les rangs de la saison, par lots de deux, dans l'ordre de la clé. Un appel par instruction :
  -- l'ordre des termes d'un « or » n'est pas garanti.
  if public.monde_a_compter(la_saison, p1, 2, 3) ->> 'etat' <> 'numeroter' then
    raise exception 'ECHEC : le podium prêt ne demande pas de numéroter les rangs';
  end if;
  n1 := public.numeroter_rangs(la_saison, 2);
  n2 := public.numeroter_rangs(la_saison, 2);
  n3 := public.numeroter_rangs(la_saison, 2);
  if n1 <> 2 or n2 <> 1 or n3 <> 0
    or (select f.rang_saison from public.fins_de_saison f where f.saison = la_saison and f.joueur = p3) <> 1
    or (select f.rang_saison from public.fins_de_saison f where f.saison = la_saison and f.joueur = p1) <> 2
    or (select f.rang_saison from public.fins_de_saison f where f.saison = la_saison and f.joueur = p2) <> 3
    or exists (select 1 from public.fins_de_saison f
      where f.saison = la_saison and f.joueur = p4 and f.rang_saison is not null)
    or public.monde_a_compter(la_saison, p1, 2, 3) ->> 'etat' <> 'fini' then
    raise exception 'ECHEC : les rangs de la saison ne sont pas numérotés comme il faut';
  end if;

  -- Ce que le joueur lit : le podium, son monde et ses rangs ; rien pour une partie mise de côté.
  reponse := public.lire_podium(la_saison, p1);
  if reponse -> 'podium' <> le_podium or reponse #>> '{joueur,rangMonde}' <> '1'
    or reponse #>> '{joueur,rangSaison}' <> '2' or reponse #>> '{joueur,monde}' <> '1'
    or public.lire_podium(la_saison, p4) -> 'joueur' <> 'null'::jsonb then
    raise exception 'ECHEC : lire_podium ne rend pas ce qu''il faut : %', reponse;
  end if;

  -- La mesure, pour un gardien seulement.
  if public.statistiques_cloture(p1, la_saison, 3) is not null then
    raise exception 'ECHEC : la mesure de la clôture est donnée à un joueur';
  end if;
  insert into public.gardiens (joueur) values (p1);
  if public.statistiques_cloture(p1, la_saison, 3) <> '{"aFiger": 0, "figees": 3, "deCote": 1,
      "mondes": 2, "mondesComptes": 2, "podiumPret": true, "rangs": 3}'::jsonb then
    raise exception 'ECHEC : la mesure de la clôture : %', public.statistiques_cloture(p1, la_saison, 3);
  end if;
  delete from public.gardiens where joueur = p1;

  -- Des paramètres hors bornes sont refusés.
  begin
    perform public.avancer_podium(la_saison, 5, '[{"sorte": "banner", "nombre": 99}]', 3);
    raise exception 'ECHEC : avancer_podium accepte 99 places';
  exception when raise_exception then
    if sqlerrm like 'ECHEC%' then raise; end if;
  end;

  -- 30 jours après la fin : les lignes de travail et les compteurs s'effacent, le podium reste.
  perform public.effacer_saisons_finies('2002-06-01', 100);
  if exists (select 1 from public.podium_lignes l where l.saison = la_saison)
    or exists (select 1 from public.podium_lignees g where g.saison = la_saison)
    or exists (select 1 from public.fins_de_saison f where f.saison = la_saison)
    or (select p.podium from public.podiums p where p.saison = la_saison) <> le_podium then
    raise exception 'ECHEC : l''effacement de la saison du podium n''est pas complet';
  end if;
end;
$$;

-- Les plans des requêtes du décompte (B-12) : la saison de la section 8 ter, remise dans la file
-- (quatre mondes de 100 parties, la moitié figée).
do $$
declare
  s bigint;
begin
  select id into strict s from public.saisons where debut = '2001-01-01';
  insert into public.fins_de_saison (saison, joueur, monde, place, pris_le, etat, resultat, cle)
  select p.saison, p.joueur, p.monde, p.place, p.pris_le,
    case when p.place % 2 = 0 then '{}'::jsonb end,
    case when p.place % 2 = 0 then '{}'::jsonb end,
    case when p.place % 2 = 0 then lpad(p.place::text, 8, '0') || lpad(p.monde::text, 2, '0') end
  from public.places p where p.saison = s;
  insert into public.podium_lignes (saison, sorte, cle, monde, entree)
  select s, 'banner', lpad(g::text, 8, '0'), 1 + g % 4, '{}'::jsonb from generate_series(1, 200) g;
end;
$$;

analyze public.fins_de_saison;
analyze public.podium_lignes;
set local enable_seqscan = off;

do $$
declare
  s bigint;
begin
  select id into strict s from public.saisons where debut = '2001-01-01';
  -- monde_a_compter : les parties figées d'un monde.
  perform pg_temp.plan_par_index(format(
    'select x.joueur, x.cle, x.resultat from public.fins_de_saison x where x.saison = %s '
    'and x.monde = 2 and x.cle is not null order by x.joueur limit 500', s),
    'fins_de_saison', 'fins_figees_par_monde');
  -- monde_pret : reste-t-il une partie à figer dans ce monde ?
  perform pg_temp.plan_par_index(format(
    'select 1 from public.fins_de_saison f where f.saison = %s and f.monde = 2 and f.etat is null '
    'and (f.essais < 3 or f.reservee_jusqu_a > now())', s),
    'fins_de_saison', 'fins_a_figer');
  -- monde_sans_partie : une place de ce monde a-t-elle une partie ?
  perform pg_temp.plan_par_index(format(
    'select 1 from public.places p join public.etats_joueur e on e.joueur = p.joueur '
    'and e.saison = p.saison where p.saison = %s and p.monde = 2', s),
    'places', null);
  -- numeroter_rangs : le lot suivant, dans l'ordre de la clé.
  perform pg_temp.plan_par_index(format(
    'select f.joueur, f.cle from public.fins_de_saison f where f.saison = %s and f.cle is not null '
    'and f.cle < %L order by f.cle desc limit 100', s, '0000005002'),
    'fins_de_saison', 'fins_par_cle');
  -- avancer_podium : les premières lignes d'une sorte, tous mondes confondus.
  perform pg_temp.plan_par_index(format(
    'select pl.cle, pl.entree from public.podium_lignes pl where pl.saison = %s '
    'and pl.sorte = %L order by pl.cle desc limit 3', s, 'banner'),
    'podium_lignes', 'podium_lignes_pkey');
  -- effacer_saisons_finies : les lignes de travail des vieilles saisons, par la clé.
  perform pg_temp.plan_par_index(
    'select l.saison, l.sorte, l.cle from public.podium_lignes l where l.saison in '
    '(select x.id from public.saisons x where x.debut < ''2001-06-01'') '
    'order by l.saison, l.sorte, l.cle limit 100',
    'podium_lignes', 'podium_lignes_pkey');
  -- Le tournoi des APEX (ADR 0111). monde_a_compter : les places des humains d'un monde.
  perform pg_temp.plan_par_index(format(
    'select x.place from public.fins_de_saison x where x.saison = %s and x.monde = 2 '
    'order by x.place limit 500', s),
    'fins_de_saison', 'fins_par_monde');
  -- lire_tournoi : les entrées des APEX d'un monde.
  perform pg_temp.plan_par_index(format(
    'select x.place, x.tournoi from public.fins_de_saison x where x.saison = %s and x.monde = 2 '
    'and x.tournoi is not null order by x.place limit 500', s),
    'fins_de_saison', 'fins_par_monde');
  -- lire_tournoi : le classement et le Hall of Fame d'un monde, par leur clé.
  perform pg_temp.plan_par_index(format(
    'select c.tournoi from public.clotures_monde c where c.saison = %s and c.monde = 2', s),
    'clotures_monde', 'clotures_monde_pkey');
  -- Sa clé (saison, monde) ou `palmares_recents` (saison desc, monde) : les deux index répondent
  -- à l'égalité sur les deux colonnes sans parcourir la table ; la base choisit l'un ou l'autre.
  perform pg_temp.plan_par_index(format(
    'select p.entree from public.palmares p where p.saison = %s and p.monde = 2', s),
    'palmares', 'palmares_pkey|palmares_recents');
end;
$$;

set local enable_seqscan = on;
delete from public.fins_de_saison
where saison = (select id from public.saisons where debut = '2001-01-01');
delete from public.podium_lignes
where saison = (select id from public.saisons where debut = '2001-01-01');

-- Ni un joueur ni un visiteur ne lit le podium ou ne fait avancer la clôture sans le serveur.
set local role authenticated;
do $$
begin
  begin
    perform 1 from public.podiums;
    raise exception 'ECHEC : un joueur lit les podiums sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.podium_lignes;
    raise exception 'ECHEC : un joueur lit les lignes de travail du podium';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.podium_lignees;
    raise exception 'ECHEC : un joueur lit le compte des lignées';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.monde_a_compter(1, '00000000-0000-4000-8000-00000000000a', 4, 3);
    raise exception 'ECHEC : un joueur demande un monde à compter';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.ecrire_monde_compte(1, 1, '[]', '[]', '[]', 3, 5, '[]', 3);
    raise exception 'ECHEC : un joueur écrit le décompte d''un monde';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.avancer_podium(1, 5, '[]', 3);
    raise exception 'ECHEC : un joueur fait avancer le podium';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.numeroter_rangs(1, 10);
    raise exception 'ECHEC : un joueur numérote les rangs';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.lire_podium(1, '00000000-0000-4000-8000-00000000000a');
    raise exception 'ECHEC : un joueur lit le podium sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.statistiques_cloture('00000000-0000-4000-8000-00000000000a', 1, 3);
    raise exception 'ECHEC : un joueur lit la mesure de la clôture';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.monde_pret(1, 1, 3);
    raise exception 'ECHEC : un joueur appelle une fonction interne de la clôture';
  exception when insufficient_privilege then null;
  end;
end;
$$;

set local role anon;
do $$
begin
  begin
    perform public.lire_podium(1, '00000000-0000-4000-8000-00000000000a');
    raise exception 'ECHEC : un visiteur lit le podium sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.monde_a_compter(1, '00000000-0000-4000-8000-00000000000a', 4, 3);
    raise exception 'ECHEC : un visiteur demande un monde à compter';
  exception when insufficient_privilege then null;
  end;
end;
$$;

-- 8 septies bis. Le tournoi des APEX (ADR 0111) : l'entrée de chaque APEX est écrite avec sa
-- partie figée, dans le même appel, et un lot rejoué ne la change pas ; le compte du monde rend
-- les entrées et les places des humains, puis écrit le classement et le Hall of Fame une seule
-- fois, sans identifiant de joueur ; le serveur d'avant compte encore un monde, sans tournoi ;
-- la lecture ne rend que le monde du joueur, et les entrées seulement à un APEX ; l'entrée suit
-- le transfert ; 30 jours après la fin, les entrées et le classement partent, le Hall of Fame
-- reste ; personne ne lit ni n'écrit rien de tout cela sans le serveur.
reset role;
insert into auth.users (id, is_anonymous) values
  ('00000000-0000-4000-8000-0000000007b1', false),
  ('00000000-0000-4000-8000-0000000007b2', false),
  ('00000000-0000-4000-8000-0000000007b3', false),
  ('00000000-0000-4000-8000-0000000007b4', true),
  ('00000000-0000-4000-8000-0000000007b5', false),
  ('00000000-0000-4000-8000-0000000007b6', false);

do $$
declare
  -- Deux APEX et une partie restée dans l'eau, au monde 1.
  a1 constant uuid := '00000000-0000-4000-8000-0000000007b1';
  a2 constant uuid := '00000000-0000-4000-8000-0000000007b2';
  eau constant uuid := '00000000-0000-4000-8000-0000000007b3';
  -- Un APEX visiteur au monde 2, puis le compte qui reprend sa partie.
  visiteur constant uuid := '00000000-0000-4000-8000-0000000007b4';
  compte constant uuid := '00000000-0000-4000-8000-0000000007b5';
  -- Un compte sans partie cette saison.
  absent constant uuid := '00000000-0000-4000-8000-0000000007b6';
  vieux constant timestamptz := '2000-01-15';
  entree1 constant jsonb := '{"name": "Velum", "lineage": "tyrannosaur", "slot": 0}';
  entree2 constant jsonb := '{"name": "Corail", "lineage": "pterosaur", "slot": 1}';
  le_tournoi constant jsonb := '{"classement": {"standings": [{"name": "Velum", "points": 3}],
    "humains": [0, 1, 2]}, "palmares": {"winner": {"banner": "aby", "points": 3}},
    "mesure": {"meetings": 1}}';
  la_saison bigint;
  j uuid;
  reponse jsonb;
  le_palmares jsonb;
  -- Ce que rend une fonction qui écrit est gardé dans une variable, puis vérifié dans une
  -- instruction à part : une instruction lit la base telle qu'elle était à son début, et ne voit
  -- pas ce qu'écrivent les fonctions qu'elle appelle elle-même.
  rendu boolean;
  n integer;
  lu jsonb;
  lu2 jsonb;
begin
  insert into public.saisons (debut, graine) values ('2003-03-01', 5) returning id into la_saison;
  foreach j in array array[a1, a2, eau, visiteur] loop
    perform public.prendre_place(la_saison, j, 3);
  end loop;
  insert into public.etats_joueur (joueur, saison, etat, version)
  select u.joueur, la_saison, '{}'::jsonb, 1 from unnest(array[a1, a2, eau, visiteur]) as u(joueur);
  if public.monde_de(la_saison, a1) is distinct from 1 or public.monde_de(la_saison, eau) is distinct from 1
    or public.monde_de(la_saison, visiteur) is distinct from 2 then
    raise exception 'ECHEC : les places de la section 8 septies bis ne sont pas dans deux mondes : a1 au monde %, eau au monde %, visiteur au monde %',
      public.monde_de(la_saison, a1), public.monde_de(la_saison, eau),
      public.monde_de(la_saison, visiteur);
  end if;

  -- Le monde 1 est figé : l'entrée de chaque APEX avec sa partie, dans le même appel. Une entrée
  -- qui n'est pas un objet n'est pas gardée.
  reponse := public.prendre_lot_a_figer(la_saison, a1, 3, 10, 3, 60, vieux);
  if reponse ->> 'monde' is distinct from '1' or jsonb_array_length(reponse -> 'lot') is distinct from 3 then
    raise exception 'ECHEC : le lot du monde 1 n''est pas pris : %', reponse;
  end if;
  n := public.ecrire_lot_fige(la_saison, 0, jsonb_build_array(
    jsonb_build_object('joueur', a1, 'version', 1, 'etat', '{}'::jsonb,
      'resultat', '{"qui": "a1"}'::jsonb, 'cle', '0500', 'tournoi', entree1),
    jsonb_build_object('joueur', a2, 'version', 1, 'etat', '{}'::jsonb,
      'resultat', '{"qui": "a2"}'::jsonb, 'cle', '0400', 'tournoi', entree2),
    jsonb_build_object('joueur', eau, 'version', 1, 'etat', '{}'::jsonb,
      'resultat', '{"qui": "eau"}'::jsonb, 'cle', '0300', 'tournoi', '"faux"'::jsonb)));
  if n is distinct from 3 then
    raise exception 'ECHEC : % parties figées au monde 1 au lieu de 3', n;
  end if;
  lu := (select f.tournoi from public.fins_de_saison f where f.saison = la_saison and f.joueur = a1);
  if lu is distinct from entree1 then
    raise exception 'ECHEC : l''entrée du tournoi de a1 n''est pas écrite avec la partie figée : %', lu;
  end if;
  lu := (select f.tournoi from public.fins_de_saison f where f.saison = la_saison and f.joueur = eau);
  if lu is not null then
    raise exception 'ECHEC : une entrée du tournoi qui n''est pas un objet est gardée : %', lu;
  end if;

  -- Un lot rejoué ne change rien : la partie a déjà bougé (B-05, B-06).
  n := public.ecrire_lot_fige(la_saison, 0, jsonb_build_array(
    jsonb_build_object('joueur', a1, 'version', 1, 'etat', '{}'::jsonb,
      'resultat', '{"qui": "a1"}'::jsonb, 'cle', '0500', 'tournoi', entree2)));
  if n is distinct from 0 then
    raise exception 'ECHEC : un lot rejoué fige encore % parties', n;
  end if;
  lu := (select f.tournoi from public.fins_de_saison f where f.saison = la_saison and f.joueur = a1);
  if lu is distinct from entree1 then
    raise exception 'ECHEC : un lot rejoué a changé l''entrée du tournoi : %', lu;
  end if;

  -- Avant le compte du monde : ni classement ni entrées.
  reponse := public.lire_tournoi(la_saison, a1, 3);
  if reponse ->> 'monde' is distinct from '1' then
    raise exception 'ECHEC : avant le compte, lire_tournoi ne rend pas le monde 1 : %', reponse;
  end if;
  if reponse -> 'classement' is distinct from 'null'::jsonb then
    raise exception 'ECHEC : le classement se lit avant le compte du monde : %', reponse;
  end if;
  if reponse -> 'palmares' is distinct from 'null'::jsonb then
    raise exception 'ECHEC : le Hall of Fame se lit avant le compte du monde : %', reponse;
  end if;
  if reponse -> 'entrees' is distinct from '[]'::jsonb then
    raise exception 'ECHEC : les entrées se lisent avant le compte du monde : %', reponse;
  end if;
  reponse := public.lire_tournoi(la_saison, absent, 3);
  if reponse is not null then
    raise exception 'ECHEC : un compte sans partie lit un tournoi : %', reponse;
  end if;

  -- Le compte du monde rend la place et l'entrée de chaque partie figée, et les places de ses
  -- trois humains.
  reponse := public.monde_a_compter(la_saison, a1, 3, 3);
  if reponse ->> 'etat' is distinct from 'compter' or reponse ->> 'monde' is distinct from '1' then
    raise exception 'ECHEC : le monde 1 ne se compte pas : %', reponse;
  end if;
  if jsonb_array_length(reponse -> 'lignes') is distinct from 3 then
    raise exception 'ECHEC : le monde 1 ne rend pas ses trois parties figées : %', reponse;
  end if;
  if reponse #> '{lignes,0,tournoi}' is distinct from entree1 then
    raise exception 'ECHEC : le monde 1 ne rend pas l''entrée de a1 : %', reponse;
  end if;
  if reponse #> '{lignes,2,tournoi}' is distinct from 'null'::jsonb then
    raise exception 'ECHEC : le monde 1 rend une entrée pour la partie restée dans l''eau : %', reponse;
  end if;
  if reponse #>> '{lignes,1,place}' is null then
    raise exception 'ECHEC : le monde 1 ne rend pas la place de ses parties : %', reponse;
  end if;
  if jsonb_array_length(reponse -> 'humains') is distinct from 3 then
    raise exception 'ECHEC : le monde 1 ne rend pas les places de ses trois humains : %', reponse;
  end if;

  -- Un tournoi illisible est refusé, et rien n'est écrit.
  begin
    perform public.ecrire_monde_compte(la_saison, 1, '[]', '[]', '[]', 3, 5, '[]', 3,
      '{"classement": [], "palmares": {}, "mesure": {}}');
    raise exception 'ECHEC : ecrire_monde_compte accepte un tournoi illisible';
  exception when raise_exception then
    if sqlerrm like 'ECHEC%' then raise; end if;
  end;
  if exists (select 1 from public.clotures_monde c
      where c.saison = la_saison and c.monde = 1 and c.comptee_le is not null) then
    raise exception 'ECHEC : un tournoi illisible a compté le monde';
  end if;

  -- Le monde 1 compté : le classement sur la ligne du monde, le Hall of Fame une fois.
  perform public.ecrire_monde_compte(la_saison, 1,
    jsonb_build_array(jsonb_build_object('joueur', a1, 'rang', 1)), '[]', '[]', 3, 5, '[]', 3,
    le_tournoi);
  lu := (select c.tournoi from public.clotures_monde c where c.saison = la_saison and c.monde = 1);
  if lu is distinct from le_tournoi -> 'classement' then
    raise exception 'ECHEC : le classement du monde 1 n''est pas écrit sur sa ligne : %', lu;
  end if;
  select p.entree, p.mesure into le_palmares, lu from public.palmares p
  where p.saison = la_saison and p.monde = 1;
  if le_palmares is distinct from le_tournoi -> 'palmares' then
    raise exception 'ECHEC : le Hall of Fame du monde 1 n''est pas écrit : %', le_palmares;
  end if;
  if lu is distinct from le_tournoi -> 'mesure' then
    raise exception 'ECHEC : la mesure du tournoi du monde 1 n''est pas écrite : %', lu;
  end if;

  -- Compté, le monde ne réécrit ni son classement ni son Hall of Fame.
  perform public.ecrire_monde_compte(la_saison, 1, '[]', '[]', '[]', 3, 5, '[]', 3,
    jsonb_set(le_tournoi, '{palmares}', '{"winner": {"banner": "krk"}}'));
  n := (select count(*) from public.palmares p where p.saison = la_saison);
  if n is distinct from 1 then
    raise exception 'ECHEC : % lignes au Hall of Fame de la saison au lieu de 1', n;
  end if;
  lu := (select p.entree from public.palmares p where p.saison = la_saison and p.monde = 1);
  if lu is distinct from le_palmares then
    raise exception 'ECHEC : le Hall of Fame d''un monde compté est réécrit : %', lu;
  end if;
  lu := (select c.tournoi from public.clotures_monde c where c.saison = la_saison and c.monde = 1);
  if lu is distinct from le_tournoi -> 'classement' then
    raise exception 'ECHEC : le classement d''un monde compté est réécrit : %', lu;
  end if;

  -- Ce que le joueur lit : son monde seulement ; les entrées des APEX à un APEX seulement.
  reponse := public.lire_tournoi(la_saison, a1, 3);
  if reponse -> 'classement' is distinct from le_tournoi -> 'classement' then
    raise exception 'ECHEC : lire_tournoi ne rend pas le classement du monde 1 : %', reponse;
  end if;
  if reponse -> 'palmares' is distinct from le_palmares then
    raise exception 'ECHEC : lire_tournoi ne rend pas le Hall of Fame du monde 1 : %', reponse;
  end if;
  if reponse -> 'entrees' is distinct from jsonb_build_array(entree1, entree2) then
    raise exception 'ECHEC : lire_tournoi ne rend pas les entrées des APEX du monde 1 : %', reponse;
  end if;
  reponse := public.lire_tournoi(la_saison, eau, 3);
  if reponse -> 'classement' is distinct from le_tournoi -> 'classement' then
    raise exception 'ECHEC : une partie restée dans l''eau ne lit pas le classement : %', reponse;
  end if;
  if reponse -> 'entrees' is distinct from '[]'::jsonb then
    raise exception 'ECHEC : une partie restée dans l''eau lit les entrées des APEX : %', reponse;
  end if;
  begin
    perform public.lire_tournoi(la_saison, a1, 0);
    raise exception 'ECHEC : lire_tournoi accepte un monde vide';
  exception when raise_exception then
    if sqlerrm like 'ECHEC%' then raise; end if;
  end;

  -- Aucun identifiant de joueur dans ce qui est écrit pour le monde (C-09).
  if (select c.tournoi::text from public.clotures_monde c
      where c.saison = la_saison and c.monde = 1) ~ '0000000007b' then
    raise exception 'ECHEC : le classement d''un monde porte un identifiant de joueur';
  end if;
  if le_palmares::text ~ '0000000007b' then
    raise exception 'ECHEC : le Hall of Fame d''un monde porte un identifiant de joueur';
  end if;

  -- Le monde 2 : l'APEX visiteur est figé, puis sa partie passe à un compte ; son entrée suit.
  reponse := public.prendre_lot_a_figer(la_saison, visiteur, 3, 10, 3, 60, vieux);
  if reponse ->> 'monde' is distinct from '2' or jsonb_array_length(reponse -> 'lot') is distinct from 1
    or reponse #>> '{lot,0,joueur}' is distinct from visiteur::text
    or reponse #>> '{lot,0,version}' is distinct from '1' then
    raise exception 'ECHEC : le lot du monde 2 n''est pas la partie du visiteur, version 1 : %', reponse;
  end if;
  -- Une entrée sans partie figée est refusée par la base.
  if not exists (select 1 from public.fins_de_saison f
      where f.saison = la_saison and f.joueur = visiteur and f.cle is null) then
    raise exception 'ECHEC : la file du monde 2 n''est pas remplie';
  end if;
  begin
    update public.fins_de_saison set tournoi = entree1
    where saison = la_saison and joueur = visiteur;
    raise exception 'ECHEC : une entrée du tournoi est gardée sans partie figée';
  exception when check_violation then null;
  end;
  n := public.ecrire_lot_fige(la_saison, 0, jsonb_build_array(
    jsonb_build_object('joueur', visiteur, 'version', 1, 'etat', '{}'::jsonb,
      'resultat', '{"qui": "visiteur"}'::jsonb, 'cle', '0200', 'tournoi', entree2)));
  if n is distinct from 1 then
    raise exception 'ECHEC : la partie du visiteur n''est pas figée (% parties figées) ; sa partie : %, sa ligne : %',
      n,
      (select to_jsonb(e) - 'etat' from public.etats_joueur e where e.joueur = visiteur),
      (select to_jsonb(f) - 'etat' - 'resultat' from public.fins_de_saison f
        where f.saison = la_saison and f.joueur = visiteur);
  end if;
  lu := (select f.tournoi from public.fins_de_saison f where f.saison = la_saison and f.joueur = visiteur);
  if lu is distinct from entree2 then
    raise exception 'ECHEC : l''entrée du tournoi du visiteur n''est pas écrite : %', lu;
  end if;
  -- Le transfert, puis ce qu'il a déplacé : deux instructions (voir `rendu`).
  rendu := public.transferer(visiteur, compte);
  if rendu is distinct from true then
    raise exception 'ECHEC : le transfert du visiteur vers le compte est refusé : %', rendu;
  end if;
  lu := (select f.tournoi from public.fins_de_saison f where f.saison = la_saison and f.joueur = compte);
  if lu is distinct from entree2 then
    raise exception 'ECHEC : l''entrée du tournoi ne suit pas le transfert : %, ligne du visiteur : %',
      lu,
      (select to_jsonb(f) - 'etat' - 'resultat' from public.fins_de_saison f
        where f.saison = la_saison and f.joueur = visiteur);
  end if;
  if exists (select 1 from public.fins_de_saison f where f.saison = la_saison and f.joueur = visiteur) then
    raise exception 'ECHEC : la partie figée du visiteur reste à son nom après le transfert';
  end if;

  -- Le serveur d'avant compte le monde 2 comme avant, sans tournoi (C-16).
  reponse := public.monde_a_compter(la_saison, compte, 3, 3);
  if reponse ->> 'etat' is distinct from 'compter' or reponse ->> 'monde' is distinct from '2' then
    raise exception 'ECHEC : le monde 2 ne se compte pas : %', reponse;
  end if;
  rendu := public.ecrire_monde_compte(la_saison, 2,
    jsonb_build_array(jsonb_build_object('joueur', compte, 'rang', 1)), '[]', '[]', 3, 5, '[]', 3);
  if rendu is distinct from true then
    raise exception 'ECHEC : le serveur d''avant compte le dernier monde sans finir le podium : %', rendu;
  end if;
  lu := (select to_jsonb(c) from public.clotures_monde c where c.saison = la_saison and c.monde = 2);
  if lu ->> 'comptee_le' is null then
    raise exception 'ECHEC : le serveur d''avant ne compte plus un monde : %', lu;
  end if;
  if lu -> 'tournoi' is distinct from 'null'::jsonb then
    raise exception 'ECHEC : le serveur d''avant écrit un tournoi : %', lu;
  end if;
  if exists (select 1 from public.palmares p where p.saison = la_saison and p.monde = 2) then
    raise exception 'ECHEC : le serveur d''avant écrit un Hall of Fame';
  end if;
  reponse := public.lire_tournoi(la_saison, compte, 3);
  if reponse -> 'classement' is distinct from 'null'::jsonb then
    raise exception 'ECHEC : un monde compté sans tournoi rend un classement : %', reponse;
  end if;
  if reponse -> 'entrees' is distinct from '[]'::jsonb then
    raise exception 'ECHEC : un monde compté sans tournoi rend des entrées : %', reponse;
  end if;

  -- 30 jours après la fin : les entrées et le classement partent, le Hall of Fame reste (28A).
  n := public.effacer_saisons_finies('2003-06-01', 100);
  lu := jsonb_build_object(
    'effacees', n,
    'parties', (select count(*) from public.fins_de_saison f where f.saison = la_saison),
    'mondes', (select count(*) from public.clotures_monde c where c.saison = la_saison));
  if (lu ->> 'parties')::integer <> 0 then
    raise exception 'ECHEC : des parties figées de la saison du tournoi restent après l''effacement : %', lu;
  end if;
  if (lu ->> 'mondes')::integer <> 0 then
    raise exception 'ECHEC : des mondes de la saison du tournoi restent après l''effacement : %', lu;
  end if;
  lu2 := (select p.entree from public.palmares p where p.saison = la_saison and p.monde = 1);
  if lu2 is distinct from le_palmares then
    raise exception 'ECHEC : le Hall of Fame part avec l''effacement de la saison : %', lu2;
  end if;
  reponse := public.lire_tournoi(la_saison, a1, 3);
  if reponse is not null then
    raise exception 'ECHEC : le tournoi se lit encore après l''effacement : %', reponse;
  end if;
end;
$$;

-- Ni un joueur ni un visiteur ne lit le tournoi ou le Hall of Fame sans le serveur.
set local role authenticated;
do $$
begin
  begin
    perform 1 from public.palmares;
    raise exception 'ECHEC : un joueur lit le Hall of Fame sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.lire_tournoi(1, '00000000-0000-4000-8000-00000000000a', 3);
    raise exception 'ECHEC : un joueur lit le tournoi sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.ecrire_monde_compte(1, 1, '[]', '[]', '[]', 3, 5, '[]', 3, '{}');
    raise exception 'ECHEC : un joueur écrit le tournoi d''un monde';
  exception when insufficient_privilege then null;
  end;
end;
$$;

set local role anon;
do $$
begin
  begin
    perform 1 from public.palmares;
    raise exception 'ECHEC : un visiteur lit le Hall of Fame';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.lire_tournoi(1, '00000000-0000-4000-8000-00000000000a', 3);
    raise exception 'ECHEC : un visiteur lit le tournoi sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
end;
$$;

-- 8 septies ter. Le Hall of Fame des saisons passées (ADR 0111, 26B) : la dernière saison en
-- tête, puis les mondes dans l'ordre ; borné en lignes et en APEX par ligne ; le nombre d'APEX de
-- la bannière gagnante reste entier ; une ligne sans bannière gagnante ni meilleur APEX se lit ;
-- aucun identifiant de joueur ; lu par son index ; personne ne le lit sans le serveur.
reset role;
do $$
declare
  membres constant jsonb := '[
    {"name": "Velum", "lineage": "tyrannosaur", "banner": "aby", "points": 61, "won": 20, "rank": 1},
    {"name": "Corail", "lineage": "pterosaur", "banner": "aby", "points": 40, "won": 13, "rank": 4},
    {"name": "Brume", "lineage": "earlyBird", "banner": "aby", "points": 22, "won": 7, "rank": 9}]';
  apexes constant jsonb := '{"humans": 3, "simulated": 0}';
  s1 bigint;
  s2 bigint;
  debut2 bigint;
  lu jsonb;
begin
  insert into public.saisons (debut, graine) values ('2004-01-01', 1) returning id into s1;
  insert into public.saisons (debut, graine) values ('2004-02-01', 2) returning id into s2;
  select (extract(epoch from s.debut) * 1000)::bigint into debut2
  from public.saisons s where s.id = s2;
  insert into public.palmares (saison, monde, entree, mesure) values
    (s1, 1, jsonb_build_object('winner', jsonb_build_object('banner', 'krk', 'points', 50,
      'members', membres), 'champion', membres -> 0, 'apexes', apexes), '{}'),
    (s2, 2, jsonb_build_object('winner', null, 'champion', null, 'apexes', apexes), '{}'),
    (s2, 1, jsonb_build_object('winner', jsonb_build_object('banner', 'aby', 'points', 123,
      'members', membres), 'champion', membres -> 1, 'apexes', apexes), '{}');

  -- Trois lignes, deux APEX par ligne : la saison 2 d'abord (monde 1, puis monde 2), puis la 1.
  lu := public.lire_palmares(3, 2);
  if jsonb_array_length(lu) <> 3
    or (lu #>> '{0,seasonStart}')::bigint <> debut2
    or lu #>> '{0,world}' <> '1'
    or lu #>> '{0,winner,banner}' <> 'aby'
    or lu #>> '{0,winner,points}' <> '123'
    or lu #>> '{0,winner,apexes}' <> '3'
    or lu #> '{0,winner,members}' <> jsonb_build_array(membres -> 0, membres -> 1)
    or lu #> '{0,champion}' <> membres -> 1
    or lu #>> '{1,world}' <> '2'
    or lu #> '{1,winner}' <> 'null'::jsonb
    or lu #> '{1,champion}' <> 'null'::jsonb
    or lu #>> '{2,winner,banner}' <> 'krk' then
    raise exception 'ECHEC : lire_palmares ne rend pas le Hall of Fame attendu : %', lu;
  end if;

  -- Borné : une seule ligne demandée, une seule rendue ; avec une borne large, toutes les lignes
  -- dont la saison existe (celles des sections d'avant comprises), et pas une de plus.
  if jsonb_array_length(public.lire_palmares(1, 5)) is distinct from 1 then
    raise exception 'ECHEC : lire_palmares rend % lignes pour une demandée',
      jsonb_array_length(public.lire_palmares(1, 5));
  end if;
  if jsonb_array_length(public.lire_palmares(100, 5)) is distinct from least(100, (
      select count(*) from public.palmares x join public.saisons s on s.id = x.saison)) then
    raise exception 'ECHEC : lire_palmares rend % lignes avec une borne large, pour % lignes au Hall of Fame',
      jsonb_array_length(public.lire_palmares(100, 5)),
      (select count(*) from public.palmares x join public.saisons s on s.id = x.saison);
  end if;
  begin
    perform public.lire_palmares(101, 5);
    raise exception 'ECHEC : lire_palmares accepte 101 lignes';
  exception when raise_exception then
    if sqlerrm like 'ECHEC%' then raise; end if;
  end;
  begin
    perform public.lire_palmares(5, 0);
    raise exception 'ECHEC : lire_palmares accepte zéro APEX par ligne';
  exception when raise_exception then
    if sqlerrm like 'ECHEC%' then raise; end if;
  end;

  -- Aucun identifiant de joueur, même pour les mondes écrits par le compte (section 8 septies bis).
  if public.lire_palmares(100, 50)::text ~ '0000000007b' then
    raise exception 'ECHEC : le Hall of Fame porte un identifiant de joueur';
  end if;
end;
$$;

-- Le plan (règle B-12) : le Hall of Fame grandit pour toujours, il se lit par son index.
set local enable_seqscan = off;
do $$
begin
  perform pg_temp.plan_par_index(
    'select x.saison, x.monde, x.entree from public.palmares x '
    'order by x.saison desc, x.monde limit 20',
    'palmares', 'palmares_recents');
end;
$$;
set local enable_seqscan = on;

-- Ni un joueur ni un visiteur ne lit le Hall of Fame sans le serveur.
set local role authenticated;
do $$
begin
  begin
    perform public.lire_palmares(20, 5);
    raise exception 'ECHEC : un joueur lit le Hall of Fame sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
end;
$$;

set local role anon;
do $$
begin
  begin
    perform public.lire_palmares(20, 5);
    raise exception 'ECHEC : un visiteur lit le Hall of Fame sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
end;
$$;

-- 8 octies. Les signalements de triche (R-142c ; ADR 0054, ADR 0055) : la même IP seule, puis la
-- même IP avec des pillages où un seul profite ; lus et écartés par un gardien seulement ; des
-- faits écartés ne reviennent pas ; jamais la marque elle-même dans ce que lit le gardien.
reset role;
insert into auth.users (id, is_anonymous) values
  ('00000000-0000-4000-8000-000000000101', true),
  ('00000000-0000-4000-8000-000000000102', true),
  ('00000000-0000-4000-8000-000000000103', false),
  ('00000000-0000-4000-8000-000000000104', true),
  ('00000000-0000-4000-8000-000000000105', false),
  ('00000000-0000-4000-8000-000000000106', true),
  ('00000000-0000-4000-8000-000000000107', true);
do $$
declare
  t1 constant uuid := '00000000-0000-4000-8000-000000000101';
  t2 constant uuid := '00000000-0000-4000-8000-000000000102';
  t3 constant uuid := '00000000-0000-4000-8000-000000000103';
  t4 constant uuid := '00000000-0000-4000-8000-000000000104';
  g constant uuid := '00000000-0000-4000-8000-000000000105';
  t5 constant uuid := '00000000-0000-4000-8000-000000000106';
  t6 constant uuid := '00000000-0000-4000-8000-000000000107';
  alice constant uuid := '00000000-0000-4000-8000-00000000000a';
  m constant text := repeat('c', 64);
  m2 constant text := repeat('d', 64);
  m3 constant text := repeat('e', 64);
  m4 constant text := repeat('f', 64);
  semaine constant bigint := 7 * 86400000;
  -- Les combats ont lieu le 3 mars 2027, juste après les marques (gardées 30 jours).
  mars constant bigint := (extract(epoch from timestamptz '2027-03-03 00:00+00') * 1000)::bigint;
  mai constant bigint := (extract(epoch from timestamptz '2027-05-01 00:00+00') * 1000)::bigint;
  foule uuid[] := '{}';
  u uuid;
  pille constant jsonb := '{"fought":true,"attackerWon":true,"loot":5}';
  s bigint;
  v jsonb;
  ident bigint;
  attaque uuid;
  i integer;
begin
  insert into public.saisons (debut, graine) values ('2001-01-01', 9) returning id into s;
  -- t3 vient de la même adresse, mais ne joue pas cette saison.
  insert into public.places (joueur, saison, monde, place) values
    (t1, s, 1, 1), (t2, s, 1, 2), (t4, s, 1, 4), (g, s, 1, 5), (t5, s, 2, 1), (t6, s, 1, 6);

  -- La même IP seule.
  perform public.noter_marque(t1, date '2027-03-01', m, 30, s);
  perform public.noter_marque(t3, date '2027-03-01', m, 30, s);
  if exists (select 1 from public.signalements_triche where saison = s) then
    raise exception 'ECHEC : un joueur seul, ou un compte hors de la saison, fait un signalement';
  end if;
  perform public.noter_marque(t2, date '2027-03-01', m, 30, s);
  perform public.noter_marque(t2, date '2027-03-01', m, 30, s);
  if (select count(*) from public.signalements_triche where saison = s and sorte = 'meme_ip') <> 1
    or (select count(*) from public.signalements_comptes c
        join public.signalements_triche st on st.id = c.signalement where st.saison = s) <> 2
    or exists (select 1 from public.signalements_comptes c where c.joueur = t3) then
    raise exception 'ECHEC : la même IP seule ne fait pas un seul signalement de t1 et t2';
  end if;
  -- Un troisième compte de la même adresse rejoint le signalement ouvert.
  perform public.noter_marque(t4, date '2027-03-02', m, 30, s);
  if (select count(*) from public.signalements_triche where saison = s) <> 1
    or (select count(*) from public.signalements_comptes c
        join public.signalements_triche st on st.id = c.signalement where st.saison = s) <> 3 then
    raise exception 'ECHEC : un troisième compte de la même adresse ne rejoint pas le signalement';
  end if;
  select id into ident from public.signalements_triche where saison = s;

  -- Ce que lit le gardien, et lui seul.
  if public.lire_triche(t1, s, date '2027-03-01') is not null then
    raise exception 'ECHEC : un joueur lit les signalements';
  end if;
  insert into public.gardiens (joueur) values (g) on conflict do nothing;
  perform public.noter_marque(g, date '2027-03-01', m2, 30, s);
  v := public.lire_triche(g, s, date '2027-03-01');
  if jsonb_array_length(v -> 'signalements') <> 1
    or v -> 'signalements' -> 0 ->> 'sorte' <> 'meme_ip'
    or jsonb_array_length(v -> 'signalements' -> 0 -> 'comptes') <> 3
    or (v ->> 'marquesDuJour')::integer <> 1 then
    raise exception 'ECHEC : le gardien ne lit pas le signalement et ses marques du jour : %', v;
  end if;
  if v::text like '%' || m || '%' or v::text like '%' || m2 || '%' then
    raise exception 'ECHEC : une marque sort vers le gardien';
  end if;

  -- « Pas de triche » : par un gardien seulement, une fois ; les mêmes faits ne reviennent pas.
  if public.ecarter_signalement(t1, ident) is not null then
    raise exception 'ECHEC : un joueur écarte un signalement';
  end if;
  if not public.ecarter_signalement(g, ident) or public.ecarter_signalement(g, ident) then
    raise exception 'ECHEC : un signalement ne s''écarte pas une fois, et une seule';
  end if;
  perform public.noter_marque(t1, date '2027-03-03', m, 30, s);
  if exists (select 1 from public.signalements_triche where saison = s and etat = 'a_regarder') then
    raise exception 'ECHEC : des faits écartés reviennent';
  end if;

  -- La même IP et des pillages où un seul profite : t1 pille t2 trois fois.
  for i in 1..3 loop
    insert into public.attaques (saison, attaquant, defenseur, place_attaquant, place_defenseur,
      nom_attaquant, nom_defenseur, troupes, depart, arrivee, combat)
    values (s, t1, t2, 1, 2, 'a', 'b', '{}', mars + i * 1000, mars + i * 1000 + 1, mars + i * 1000 + 2)
    returning id into attaque;
    if not public.regler_attaque(attaque, '[]', pille, null, semaine, 3, 30) then
      raise exception 'ECHEC : un pillage ne se règle pas';
    end if;
    if i < 3 and exists (select 1 from public.signalements_triche
                         where saison = s and sorte = 'meme_ip_pillages') then
      raise exception 'ECHEC : un signalement de pillages avant le seuil';
    end if;
  end loop;
  if (select count(*) from public.signalements_triche
      where saison = s and sorte = 'meme_ip_pillages') <> 1
    or not exists (select 1 from public.signalements_comptes c
                   join public.signalements_triche st on st.id = c.signalement
                   where st.sorte = 'meme_ip_pillages' and c.joueur = t1 and c.role = 'profite'
                     and c.pillages = 3)
    or not exists (select 1 from public.signalements_comptes c
                   join public.signalements_triche st on st.id = c.signalement
                   where st.sorte = 'meme_ip_pillages' and c.joueur = t2 and c.role = 'pille') then
    raise exception 'ECHEC : trois pillages de la même adresse ne font pas un signalement';
  end if;

  -- Sans la même IP : t4 pille g (une autre marque) trois fois, rien.
  for i in 1..3 loop
    insert into public.attaques (saison, attaquant, defenseur, place_attaquant, place_defenseur,
      nom_attaquant, nom_defenseur, troupes, depart, arrivee, combat)
    values (s, t4, g, 4, 5, 'a', 'b', '{}', mars + i * 1000, mars + i * 1000 + 1, mars + i * 1000 + 2)
    returning id into attaque;
    perform public.regler_attaque(attaque, '[]', pille, null, semaine, 3, 30);
  end loop;
  -- Pillé en retour : t4 a pillé t1 une fois, puis t1 pille t4 trois fois ; même adresse, rien.
  for i in 0..3 loop
    insert into public.attaques (saison, attaquant, defenseur, place_attaquant, place_defenseur,
      nom_attaquant, nom_defenseur, troupes, depart, arrivee, combat)
    values (s, case when i = 0 then t4 else t1 end, case when i = 0 then t1 else t4 end,
      1, 4, 'a', 'b', '{}', mars + 10000 + i * 1000, mars + 10001 + i * 1000,
      mars + 10002 + i * 1000)
    returning id into attaque;
    perform public.regler_attaque(attaque, '[]', pille, null, semaine, 3, 30);
  end loop;
  -- Sans fenêtre ni seuil (l'appel d'avant) : rien n'est regardé.
  for i in 1..3 loop
    insert into public.attaques (saison, attaquant, defenseur, place_attaquant, place_defenseur,
      nom_attaquant, nom_defenseur, troupes, depart, arrivee, combat)
    values (s, t2, t4, 2, 4, 'a', 'b', '{}', mars + 20000 + i * 1000, mars + 20001 + i * 1000,
      mars + 20002 + i * 1000)
    returning id into attaque;
    perform public.regler_attaque(attaque, '[]', pille, null);
  end loop;
  -- Une marque commune trop vieille : t2 pille t1 trois fois en mai, deux mois après leurs
  -- marques de mars. Rien de neuf : t2 reste « pillé » dans le seul signalement de pillages.
  for i in 1..3 loop
    insert into public.attaques (saison, attaquant, defenseur, place_attaquant, place_defenseur,
      nom_attaquant, nom_defenseur, troupes, depart, arrivee, combat)
    values (s, t2, t1, 2, 1, 'a', 'b', '{}', mai + i * 1000, mai + i * 1000 + 1, mai + i * 1000 + 2)
    returning id into attaque;
    perform public.regler_attaque(attaque, '[]', pille, null, semaine, 3, 30);
  end loop;
  -- Le seul signalement de pillages de la saison, jugé par le jeu (R-142d) : rien de neuf.
  if (select count(*) from public.signalements_triche where saison = s and sorte = 'meme_ip_pillages') <> 1
    or exists (select 1 from public.signalements_triche where saison = s and etat = 'a_regarder')
    or exists (select 1 from public.signalements_comptes c where c.joueur = t2 and c.role = 'profite') then
    raise exception 'ECHEC : des pillages sans même IP, rendus, sans seuil, ou avec une marque trop vieille font un signalement';
  end if;

  -- Deux mondes, la même adresse : rien (règle B-14, un monde ne regarde pas un autre monde).
  perform public.noter_marque(t5, date '2027-03-04', m3, 30, s);
  perform public.noter_marque(t6, date '2027-03-04', m3, 30, s);
  if exists (select 1 from public.signalements_comptes c where c.joueur in (t5, t6)) then
    raise exception 'ECHEC : deux joueurs de mondes différents font un signalement';
  end if;

  -- Une adresse partagée par 25 joueurs d'un même monde (un lycée) : plusieurs signalements, 21
  -- comptes au plus chacun ; chacun des 25 est dans l'un d'eux ; le gardien n'en lit pas plus.
  for i in 1..25 loop
    insert into auth.users (id, is_anonymous) values (gen_random_uuid(), true) returning id into u;
    foule := foule || u;
    insert into public.places (joueur, saison, monde, place) values (u, s, 3, i);
    perform public.noter_marque(u, date '2027-03-04', m4, 30, s);
  end loop;
  if exists (
      select 1 from public.signalements_comptes c
      join public.signalements_triche st on st.id = c.signalement
      where st.saison = s
      group by c.signalement having count(*) > 21)
    or (select count(distinct c.joueur) from public.signalements_comptes c
        where c.joueur = any (foule)) <> 25
    or (select count(distinct c.signalement) from public.signalements_comptes c
        where c.joueur = any (foule)) < 2 then
    raise exception 'ECHEC : une adresse partagée fait un signalement de plus de 21 comptes, ou en oublie';
  end if;
  v := public.lire_triche(g, s, date '2027-03-04');
  if exists (select 1 from jsonb_array_elements(v -> 'signalements') e
             where jsonb_array_length(e -> 'comptes') > 21) then
    raise exception 'ECHEC : le gardien lit un signalement de plus de 21 comptes';
  end if;

  -- La purge, par lots bornés : les signalements d'une saison commencée avant la date donnée
  -- s'en vont, `p_limite` à la fois ; ceux des autres saisons restent.
  if public.purger_signalements('1990-01-01', 100) <> 0 then
    raise exception 'ECHEC : la purge efface les signalements d''une saison récente';
  end if;
  -- L'appel et la lecture de la table en deux instructions (même raison qu'au-dessus).
  if public.purger_signalements('2001-01-02', 1) <> 1 then
    raise exception 'ECHEC : la purge n''est pas bornée';
  end if;
  if not exists (select 1 from public.signalements_triche where saison = s) then
    raise exception 'ECHEC : la purge bornée à 1 efface plus d''un signalement';
  end if;
  perform public.purger_signalements('2001-01-02', 10000);
  if exists (select 1 from public.signalements_triche where saison = s) then
    raise exception 'ECHEC : les signalements d''une saison finie depuis longtemps restent';
  end if;
  begin
    perform public.purger_signalements('2001-01-02', 0);
    raise exception 'ECHEC : une purge sans borne passe';
  exception when raise_exception then
    if sqlerrm like 'ECHEC%' then raise; end if;
  end;

  -- Pour la section 9 : un signalement d'Alice, qui doit partir avec son compte.
  perform public.signaler(s, 'meme_ip', jsonb_build_array(
    jsonb_build_object('joueur', alice), jsonb_build_object('joueur', t1)));
end;
$$;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000105","role":"authenticated"}';
do $$
declare
  nom text;
begin
  foreach nom in array array['signalements_triche', 'signalements_comptes'] loop
    begin
      execute format('select count(*) from public.%I', nom);
      raise exception 'ECHEC : un joueur lit la table %', nom;
    exception when insufficient_privilege then null;
    end;
  end loop;
  begin
    perform public.lire_triche('00000000-0000-4000-8000-000000000105', 1, current_date);
    raise exception 'ECHEC : un joueur lit les signalements sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.ecarter_signalement('00000000-0000-4000-8000-000000000105', 1);
    raise exception 'ECHEC : un joueur écarte un signalement sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.signaler(1, 'meme_ip', '[]');
    raise exception 'ECHEC : un joueur écrit un signalement';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.purger_signalements(now(), 1);
    raise exception 'ECHEC : un joueur purge les signalements';
  exception when insufficient_privilege then null;
  end;
end;
$$;

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
do $$
begin
  begin
    perform count(*) from public.signalements_triche;
    raise exception 'ECHEC : un visiteur non connecté lit les signalements';
  exception when insufficient_privilege then null;
  end;
end;
$$;

-- Les plans (règle B-12) : compter les pillages d'une paire, retrouver les signalements d'un
-- compte, passent par un index.
reset role;
set local enable_seqscan = off;
do $$
begin
  perform pg_temp.plan_par_index(format(
    'select count(*) from public.attaques a where a.attaquant = %L and a.defenseur = %L '
    'and a.combat > 0', '00000000-0000-4000-8000-000000000101',
    '00000000-0000-4000-8000-000000000102'),
    'attaques', null);
  perform pg_temp.plan_par_index(format(
    'select c.signalement from public.signalements_comptes c where c.joueur = %L',
    '00000000-0000-4000-8000-000000000101'),
    'signalements_comptes', null);
end;
$$;
set local enable_seqscan = on;

-- 8 nonies. Les sanctions de triche (R-142d ; ADR 0054, ADR 0058, ADR 0061) : la même IP avec des
-- pillages où un seul profite est jugée par le jeu et avertit tout de suite celui qui profite ;
-- le gardien juge la même IP seule compte par compte, « Tricheur » seulement pour un compte qui a
-- un préjudice et dont l'écart dépasse 20 % ; un seul avertissement par saison ; le joueur le
-- voit jusqu'à « J'ai compris » ; la purge est bornée.
reset role;
-- Le numéro d'un compte dans un signalement : le gardien le désigne par lui (règle B-18).
create function pg_temp.numero_de (p_signalement bigint, p_joueur uuid)
returns bigint
language sql
as $$
  select c.numero from public.signalements_comptes c
  where c.signalement = p_signalement and c.joueur = p_joueur;
$$;
insert into auth.users (id, is_anonymous) values
  ('00000000-0000-4000-8000-000000000201', true),
  ('00000000-0000-4000-8000-000000000202', true),
  ('00000000-0000-4000-8000-000000000203', true),
  ('00000000-0000-4000-8000-000000000204', true),
  ('00000000-0000-4000-8000-000000000205', true),
  ('00000000-0000-4000-8000-000000000206', true),
  ('00000000-0000-4000-8000-000000000207', true),
  ('00000000-0000-4000-8000-000000000208', true),
  ('00000000-0000-4000-8000-000000000209', true);
do $$
declare
  n1 constant uuid := '00000000-0000-4000-8000-000000000201';
  n2 constant uuid := '00000000-0000-4000-8000-000000000202';
  n3 constant uuid := '00000000-0000-4000-8000-000000000203';
  n4 constant uuid := '00000000-0000-4000-8000-000000000204';
  n5 constant uuid := '00000000-0000-4000-8000-000000000205';
  n6 constant uuid := '00000000-0000-4000-8000-000000000206';
  xa constant uuid := '00000000-0000-4000-8000-000000000207';
  xx constant uuid := '00000000-0000-4000-8000-000000000208';
  xy constant uuid := '00000000-0000-4000-8000-000000000209';
  g constant uuid := '00000000-0000-4000-8000-000000000105';
  alice constant uuid := '00000000-0000-4000-8000-00000000000a';
  m5 constant text := repeat('a', 64);
  m6 constant text := repeat('b', 64);
  m7 constant text := repeat('9', 64);
  m8 constant text := repeat('8', 64);
  semaine constant bigint := 7 * 86400000;
  avril constant bigint := (extract(epoch from timestamptz '2027-04-02 00:00+00') * 1000)::bigint;
  pille constant jsonb := '{"fought":true,"attackerWon":true,"loot":5}';
  s bigint;
  v jsonb;
  ip_seule bigint;
  pillages bigint;
  amis bigint;
  avertissement bigint;
  attaque uuid;
  i integer;
begin
  insert into public.saisons (debut, graine) values ('2002-01-01', 10) returning id into s;
  insert into public.places (joueur, saison, monde, place) values
    (n1, s, 1, 1), (n2, s, 1, 2), (n3, s, 1, 3), (n4, s, 1, 4), (n5, s, 1, 5), (n6, s, 1, 6),
    (xa, s, 1, 7), (xx, s, 1, 8), (xy, s, 1, 9);
  insert into public.gardiens (joueur) values (g) on conflict do nothing;

  -- Les calculs de « Tricheur possible » (ADR 0061, section 2 : l'écart se mesure sur ce qu'il a pris).
  if public.tricheur_possible(1000, 850, 20)
    or not public.tricheur_possible(1000, 300, 20)
    or public.tricheur_possible(300, 1000, 20)
    or public.tricheur_possible(0, 0, 20)
    or public.tricheur_possible(1000, 800, 20)
    or not public.tricheur_possible(1000, 799, 20)
    or not public.tricheur_possible(15, 0, 20)
    or public.tricheur_possible(0, 15, 20) then
    raise exception 'ECHEC : « Tricheur possible » ne suit pas la lecture de l''ADR 0061';
  end if;

  -- La même IP seule : n1 et n2 forment un signalement à regarder.
  perform public.noter_marque(n1, date '2027-04-01', m5, 30, s);
  perform public.noter_marque(n2, date '2027-04-01', m5, 30, s);
  select id into ip_seule from public.signalements_triche
  where saison = s and sorte = 'meme_ip' and etat = 'a_regarder';
  if ip_seule is null then
    raise exception 'ECHEC : la même IP seule ne fait pas de signalement';
  end if;

  -- Puis n1 pille n2 trois fois : une triche vue par le jeu, jugée tout de suite.
  for i in 1..4 loop
    insert into public.attaques (saison, attaquant, defenseur, place_attaquant, place_defenseur,
      nom_attaquant, nom_defenseur, troupes, depart, arrivee, combat)
    values (s, n1, n2, 1, 2, 'a', 'b', '{}', avril + i * 1000, avril + i * 1000 + 1, avril + i * 1000 + 2)
    returning id into attaque;
    perform public.regler_attaque(attaque, '[]', pille, null, semaine, 3, 30);
  end loop;
  if (select count(*) from public.signalements_triche
      where saison = s and sorte = 'meme_ip_pillages') <> 1
    or exists (select 1 from public.signalements_triche
               where saison = s and sorte = 'meme_ip_pillages' and etat <> 'juge')
    or not exists (select 1 from public.signalements_comptes c
                   join public.signalements_triche st on st.id = c.signalement
                   where st.saison = s and st.sorte = 'meme_ip_pillages'
                     and c.joueur = n1 and c.verdict = 'tricheur' and c.pillages = 4)
    or not exists (select 1 from public.signalements_comptes c
                   join public.signalements_triche st on st.id = c.signalement
                   where st.saison = s and st.sorte = 'meme_ip_pillages'
                     and c.joueur = n2 and c.verdict = 'nourrissiere') then
    raise exception 'ECHEC : la même IP avec des pillages n''est pas jugée par le jeu, une fois';
  end if;
  if (select count(*) from public.sanctions where saison = s) <> 1
    or not exists (select 1 from public.sanctions where saison = s and joueur = n1
                   and sorte = 'avertissement' and role = 'tricheur' and par = 'jeu'
                   and etat = 'en_cours') then
    raise exception 'ECHEC : celui qui profite n''est pas averti, une fois, par le jeu';
  end if;
  select id into pillages from public.signalements_triche
  where saison = s and sorte = 'meme_ip_pillages';

  -- Le joueur voit son avertissement jusqu'à « J'ai compris » ; personne d'autre ne le range.
  v := public.sanction_a_voir(n1, s);
  avertissement := (v ->> 'id')::bigint;
  if v ->> 'sorte' <> 'avertissement' or public.sanction_a_voir(n2, s) is not null
    or public.sanction_a_voir(n1, s + 1) is not null then
    raise exception 'ECHEC : la sanction à voir n''est pas celle du joueur : %', v;
  end if;
  if public.voir_sanction(n2, avertissement) or not public.voir_sanction(n1, avertissement)
    or public.voir_sanction(n1, avertissement) then
    raise exception 'ECHEC : « J''ai compris » ne range pas la sanction, une fois, pour lui seul';
  end if;
  -- Une autre instruction : une fonction `stable` lit la base comme au début de l'instruction
  -- qui l'appelle, avant ce que `voir_sanction` vient d'y écrire.
  if public.sanction_a_voir(n1, s) is not null then
    raise exception 'ECHEC : la sanction rangée par « J''ai compris » revient';
  end if;

  -- Ce que lit le gardien : le butin entre eux, « Tricheur » possible pour n1 seul, la sanction.
  if public.lire_triche_et_sanctions(n1, s, date '2027-04-01', 20) is not null then
    raise exception 'ECHEC : un joueur lit les sanctions';
  end if;
  v := public.lire_triche_et_sanctions(g, s, date '2027-04-01', 20);
  if jsonb_array_length(v -> 'signalements') <> 1
    or (v -> 'signalements' -> 0 ->> 'id')::bigint <> ip_seule
    or not exists (select 1 from jsonb_array_elements(v -> 'signalements' -> 0 -> 'comptes') e
                   where (e ->> 'numero')::bigint = pg_temp.numero_de(ip_seule, n1)
                     and (e ->> 'pris')::integer = 20
                     and (e ->> 'subi')::integer = 0 and (e ->> 'tricheurPossible')::boolean)
    or not exists (select 1 from jsonb_array_elements(v -> 'signalements' -> 0 -> 'comptes') e
                   where (e ->> 'numero')::bigint = pg_temp.numero_de(ip_seule, n2)
                     and (e ->> 'subi')::integer = 20
                     and not (e ->> 'tricheurPossible')::boolean)
    or jsonb_array_length(v -> 'sanctions') <> 1
    or v -> 'sanctions' -> 0 ->> 'par' <> 'jeu'
    or not (v -> 'sanctions' -> 0 ->> 'vue')::boolean
    or v -> 'mesures' <> jsonb_build_object('ecartes', 0, 'juges', 1, 'avertissements', 1,
                                          'parLeJeu', 1, 'vues', 1) then
    raise exception 'ECHEC : le gardien ne lit pas le butin, ce qui est possible, et les sanctions : %', v;
  end if;
  if v::text like '%' || m5 || '%' then
    raise exception 'ECHEC : une marque sort vers le gardien';
  end if;
  if v::text like '%' || n1 || '%' or v::text like '%' || n2 || '%' then
    raise exception 'ECHEC : un identifiant de compte sort vers le gardien (B-18)';
  end if;
  -- L'ancienne lecture reste, pour le serveur d'avant : elle ne voit que les signalements.
  v := public.lire_triche(g, s, date '2027-04-01');
  if v -> 'signalements' -> 0 ->> 'id' <> ip_seule::text or v ? 'sanctions'
    or v -> 'signalements' -> 0 -> 'comptes' -> 0 ? 'numero' then
    raise exception 'ECHEC : l''ancienne lecture du gardien a changé : %', v;
  end if;

  -- « Triche » sur la même IP seule : par un gardien seulement, avec un choix qui va.
  if public.juger_signalement(n1, ip_seule, '[]', 20) is not null then
    raise exception 'ECHEC : un joueur juge un signalement';
  end if;
  if public.juger_signalement(g, ip_seule, jsonb_build_array(
      jsonb_build_object('numero', pg_temp.numero_de(ip_seule, n1), 'verdict', 'tricheur')), 20) <> 'choix' then
    raise exception 'ECHEC : un choix qui oublie un compte passe';
  end if;
  if public.juger_signalement(g, ip_seule, jsonb_build_array(
      jsonb_build_object('numero', pg_temp.numero_de(ip_seule, n1), 'verdict', 'nourrissiere'),
      jsonb_build_object('numero', pg_temp.numero_de(ip_seule, n2), 'verdict', 'tricheur')), 20) <> 'choix' then
    raise exception 'ECHEC : « Tricheur » passe pour un compte qui n''a rien pris';
  end if;
  if public.juger_signalement(g, ip_seule, jsonb_build_array(
      jsonb_build_object('numero', pg_temp.numero_de(ip_seule, n1), 'verdict', 'pas_concerne'),
      jsonb_build_object('numero', pg_temp.numero_de(ip_seule, n2), 'verdict', 'pas_concerne')), 20) <> 'choix' then
    raise exception 'ECHEC : « Triche » passe sans tricheur ni nourrissière';
  end if;
  if public.juger_signalement(g, ip_seule, jsonb_build_array(
      jsonb_build_object('numero', pg_temp.numero_de(ip_seule, n1), 'verdict', 'tricheur'),
      jsonb_build_object('numero', pg_temp.numero_de(pillages, n2), 'verdict', 'nourrissiere')), 20) <> 'choix' then
    raise exception 'ECHEC : un compte qui n''est pas du signalement passe';
  end if;
  if public.juger_signalement(g, ip_seule, jsonb_build_array(
      jsonb_build_object('numero', pg_temp.numero_de(ip_seule, n1), 'verdict', 'tricheur'),
      jsonb_build_object('numero', pg_temp.numero_de(ip_seule, n2), 'verdict', 'nourrissiere')), 101) <> 'choix' then
    raise exception 'ECHEC : un écart hors bornes passe';
  end if;
  if exists (select 1 from public.signalements_triche where id = ip_seule and etat <> 'a_regarder') then
    raise exception 'ECHEC : un choix refusé change le signalement';
  end if;
  if public.juger_signalement(g, ip_seule, jsonb_build_array(
      jsonb_build_object('numero', pg_temp.numero_de(ip_seule, n1), 'verdict', 'tricheur'),
      jsonb_build_object('numero', pg_temp.numero_de(ip_seule, n2), 'verdict', 'nourrissiere')), 20) <> 'ok'
    or public.juger_signalement(g, ip_seule, jsonb_build_array(
      jsonb_build_object('numero', pg_temp.numero_de(ip_seule, n1), 'verdict', 'tricheur'),
      jsonb_build_object('numero', pg_temp.numero_de(ip_seule, n2), 'verdict', 'nourrissiere')), 20) <> 'decide' then
    raise exception 'ECHEC : un signalement ne se juge pas une fois, et une seule';
  end if;
  if not exists (select 1 from public.signalements_triche where id = ip_seule and etat = 'juge')
    or (select verdict from public.signalements_comptes where signalement = ip_seule and joueur = n2)
       <> 'nourrissiere'
    or (select count(*) from public.sanctions where saison = s and joueur = n1) <> 1 then
    raise exception 'ECHEC : le jugement n''est pas gardé, ou un tricheur déjà averti l''est deux fois';
  end if;

  -- Des amis qui jouent ensemble (ADR 0061) : n3 et n4, la même IP, se pillent autant l'un que
  -- l'autre. « Tricheur » n'est possible pour aucun des deux.
  perform public.noter_marque(n3, date '2027-04-01', m6, 30, s);
  perform public.noter_marque(n4, date '2027-04-01', m6, 30, s);
  select id into amis from public.signalements_triche
  where saison = s and sorte = 'meme_ip' and etat = 'a_regarder';
  for i in 1..4 loop
    insert into public.attaques (saison, attaquant, defenseur, place_attaquant, place_defenseur,
      nom_attaquant, nom_defenseur, troupes, depart, arrivee, combat)
    values (s, case when i % 2 = 0 then n3 else n4 end, case when i % 2 = 0 then n4 else n3 end,
      3, 4, 'a', 'b', '{}', avril + 50000 + i * 1000, avril + 50001 + i * 1000,
      avril + 50002 + i * 1000)
    returning id into attaque;
    perform public.regler_attaque(attaque, '[]', pille, null, semaine, 3, 30);
  end loop;
  if public.juger_signalement(g, amis, jsonb_build_array(
      jsonb_build_object('numero', pg_temp.numero_de(amis, n3), 'verdict', 'tricheur'),
      jsonb_build_object('numero', pg_temp.numero_de(amis, n4), 'verdict', 'nourrissiere')), 20) <> 'choix' then
    raise exception 'ECHEC : « Tricheur » passe pour des amis qui s''équilibrent';
  end if;
  -- n3 pille n4 deux fois de plus : 20 pris contre 10, l'écart est de 50 %.
  for i in 1..2 loop
    insert into public.attaques (saison, attaquant, defenseur, place_attaquant, place_defenseur,
      nom_attaquant, nom_defenseur, troupes, depart, arrivee, combat)
    values (s, n3, n4, 3, 4, 'a', 'b', '{}', avril + 60000 + i * 1000, avril + 60001 + i * 1000,
      avril + 60002 + i * 1000)
    returning id into attaque;
    perform public.regler_attaque(attaque, '[]', pille, null, semaine, 3, 30);
  end loop;
  if (select count(*) from public.signalements_triche
      where saison = s and sorte = 'meme_ip_pillages') <> 1 then
    raise exception 'ECHEC : des pillages rendus font une triche vue par le jeu';
  end if;
  if public.juger_signalement(g, amis, jsonb_build_array(
      jsonb_build_object('numero', pg_temp.numero_de(amis, n3), 'verdict', 'tricheur'),
      jsonb_build_object('numero', pg_temp.numero_de(amis, n4), 'verdict', 'pas_concerne')), 20) <> 'ok' then
    raise exception 'ECHEC : le gardien ne juge pas un tricheur au-delà de 20 %%';
  end if;
  -- Une autre instruction : la sous-requête verrait la base d'avant le jugement.
  if not exists (select 1 from public.sanctions where saison = s and joueur = n3
                 and sorte = 'avertissement' and par = 'gardien') then
    raise exception 'ECHEC : le gardien n''avertit pas un tricheur au-delà de 20 %%';
  end if;

  -- Un pillé qui a pillé plus tôt dans la saison, hors de la fenêtre (ADR 0061, section 2) : n6
  -- prend 5 à n5 le 2 avril, puis n5 pille n6 trois fois dix jours plus tard. Le jeu ne juge pas
  -- seul : le signalement reste à regarder, sans sanction ; « Tricheur » reste possible pour n5
  -- (15 pris, 5 subis : 67 % d'écart).
  perform public.noter_marque(n5, date '2027-04-01', m7, 30, s);
  perform public.noter_marque(n6, date '2027-04-01', m7, 30, s);
  for i in 0..3 loop
    insert into public.attaques (saison, attaquant, defenseur, place_attaquant, place_defenseur,
      nom_attaquant, nom_defenseur, troupes, depart, arrivee, combat)
    values (s, case when i = 0 then n6 else n5 end, case when i = 0 then n5 else n6 end,
      5, 6, 'a', 'b', '{}',
      avril + case when i = 0 then 0 else 10 * 86400000 end + 70000 + i * 1000,
      avril + case when i = 0 then 0 else 10 * 86400000 end + 70001 + i * 1000,
      avril + case when i = 0 then 0 else 10 * 86400000 end + 70002 + i * 1000)
    returning id into attaque;
    perform public.regler_attaque(attaque, '[]', pille, null, semaine, 3, 30);
  end loop;
  if not exists (select 1 from public.signalements_triche st
                 join public.signalements_comptes c on c.signalement = st.id
                 where st.saison = s and st.sorte = 'meme_ip_pillages'
                   and st.etat = 'a_regarder' and c.joueur = n5 and c.role = 'profite')
    or exists (select 1 from public.sanctions where saison = s and joueur = n5) then
    raise exception 'ECHEC : le jeu juge seul une paire où le pillé a pillé plus tôt dans la saison';
  end if;
  v := public.lire_triche_et_sanctions(g, s, date '2027-04-01', 20);
  if not exists (
    select 1
    from jsonb_array_elements(v -> 'signalements') r,
      jsonb_array_elements(r -> 'comptes') e
    where r ->> 'sorte' = 'meme_ip_pillages'
      and (e ->> 'numero')::bigint = pg_temp.numero_de((r ->> 'id')::bigint, n5)
      and (e ->> 'pris')::integer = 15 and (e ->> 'subi')::integer = 5
      and (e ->> 'tricheurPossible')::boolean
  ) then
    raise exception 'ECHEC : le gardien ne voit pas la paire à juger : %', v;
  end if;

  -- Trois comptes de la même IP, où un rôle change (ADR 0061, section 2) : X prend 5 à A le
  -- 2 avril ; dix jours plus tard, A pille X trois fois (le signalement reste à regarder : X lui
  -- a pris quelque chose cette saison) ; puis X pille Y trois fois, et rejoint le même
  -- signalement comme celui qui profite. Le jeu ne juge toujours pas seul : A a subi un pillage
  -- de X, et X a pris quelque chose à A. Ni A ni X ne sont avertis.
  perform public.noter_marque(xa, date '2027-04-01', m8, 30, s);
  perform public.noter_marque(xx, date '2027-04-01', m8, 30, s);
  perform public.noter_marque(xy, date '2027-04-01', m8, 30, s);
  for i in 0..6 loop
    insert into public.attaques (saison, attaquant, defenseur, place_attaquant, place_defenseur,
      nom_attaquant, nom_defenseur, troupes, depart, arrivee, combat)
    values (s,
      case when i = 0 then xx when i <= 3 then xa else xx end,
      case when i = 0 then xa when i <= 3 then xx else xy end,
      7, 8, 'a', 'b', '{}',
      avril + case when i = 0 then 0 when i <= 3 then 10 else 12 end * 86400000 + 80000 + i * 1000,
      avril + case when i = 0 then 0 when i <= 3 then 10 else 12 end * 86400000 + 80001 + i * 1000,
      avril + case when i = 0 then 0 when i <= 3 then 10 else 12 end * 86400000 + 80002 + i * 1000)
    returning id into attaque;
    perform public.regler_attaque(attaque, '[]', pille, null, semaine, 3, 30);
  end loop;
  if exists (select 1 from public.sanctions where saison = s and joueur in (xa, xx, xy))
    or not exists (select 1 from public.signalements_triche st
                   join public.signalements_comptes c on c.signalement = st.id
                   where st.saison = s and st.sorte = 'meme_ip_pillages'
                     and st.etat = 'a_regarder' and c.joueur = xa)
    or exists (select 1 from public.signalements_comptes c
               join public.signalements_triche st on st.id = c.signalement
               where st.saison = s and c.joueur in (xa, xx, xy) and c.verdict is not null) then
    raise exception 'ECHEC : le jeu juge seul trois comptes où un rôle a changé';
  end if;

  -- La purge, par lots bornés, et seulement les saisons commencées avant la date donnée.
  if public.purger_sanctions('1990-01-01', 100) <> 0 then
    raise exception 'ECHEC : la purge efface les sanctions d''une saison récente';
  end if;
  if public.purger_sanctions('2002-01-02', 1) <> 1 then
    raise exception 'ECHEC : la purge des sanctions n''est pas bornée';
  end if;
  perform public.purger_sanctions('2002-01-02', 10000);
  if exists (select 1 from public.sanctions where saison = s) then
    raise exception 'ECHEC : les sanctions d''une saison finie depuis longtemps restent';
  end if;
  begin
    perform public.purger_sanctions('2002-01-02', 0);
    raise exception 'ECHEC : une purge des sanctions sans borne passe';
  exception when raise_exception then
    if sqlerrm like 'ECHEC%' then raise; end if;
  end;

  -- Pour la section 9 : une sanction d'Alice, qui doit partir avec son compte.
  insert into public.sanctions (saison, joueur, sorte, role, par)
  values (s, alice, 'avertissement', 'tricheur', 'gardien');
end;
$$;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000201","role":"authenticated"}';
do $$
begin
  begin
    perform count(*) from public.sanctions;
    raise exception 'ECHEC : un joueur lit les sanctions';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.juger_signalement('00000000-0000-4000-8000-000000000201', 1, '[]', 20);
    raise exception 'ECHEC : un joueur juge un signalement sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.lire_triche_et_sanctions('00000000-0000-4000-8000-000000000201', 1, current_date, 20);
    raise exception 'ECHEC : un joueur lit les sanctions sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.sanction_a_voir('00000000-0000-4000-8000-000000000201', 1);
    raise exception 'ECHEC : un joueur lit sa sanction sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.voir_sanction('00000000-0000-4000-8000-000000000201', 1);
    raise exception 'ECHEC : un joueur range sa sanction sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.sanctionner_tricheur(1, '00000000-0000-4000-8000-000000000201', null, 'jeu');
    raise exception 'ECHEC : un joueur écrit une sanction';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.butin_entre(1, '00000000-0000-4000-8000-000000000201', '{}');
    raise exception 'ECHEC : un joueur lit le butin entre comptes';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.purger_sanctions(now(), 1);
    raise exception 'ECHEC : un joueur purge les sanctions';
  exception when insufficient_privilege then null;
  end;
end;
$$;

-- Les plans (règle B-12) : la sanction à voir d'un joueur, à chaque visite ; les sanctions de la
-- saison que lit le gardien ; le butin entre comptes (`butin_entre`), dans les deux sens, lu
-- par `regler_attaque` après un pillage : chacun passe par un index.
reset role;
set local enable_seqscan = off;
do $$
begin
  perform pg_temp.plan_par_index(format(
    'select sa.id from public.sanctions sa where sa.joueur = %L and sa.saison = 1 '
    'and sa.etat = %L and sa.vue_le is null order by sa.id limit 1',
    '00000000-0000-4000-8000-000000000201', 'en_cours'),
    'sanctions', 'sanctions_par_joueur');
  perform pg_temp.plan_par_index(
    'select sa.id from public.sanctions sa where sa.saison = 1 order by sa.id desc limit 50',
    'sanctions', 'sanctions_par_saison');
  perform pg_temp.plan_par_index(format(
    'select a.id from public.attaques a where a.attaquant = %L '
    'and a.defenseur = any (array[%L, %L]::uuid[]) and a.saison = 1 and a.etat = %L',
    '00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000202',
    '00000000-0000-4000-8000-000000000203', 'resolue'),
    'attaques', null);
  perform pg_temp.plan_par_index(format(
    'select a.id from public.attaques a where a.attaquant = any (array[%L, %L]::uuid[]) '
    'and a.defenseur = %L and a.saison = 1 and a.etat = %L',
    '00000000-0000-4000-8000-000000000202', '00000000-0000-4000-8000-000000000203',
    '00000000-0000-4000-8000-000000000201', 'resolue'),
    'attaques', null);
end;
$$;
set local enable_seqscan = on;

-- 8 decies. La discussion plus confortable (QV-14, QV-15 ; ADR 0082) : masquer un joueur cache
-- ses messages pour soi seul, dans son banc seulement, au plus `p_max` joueurs ; la liste ne dit
-- que la place et le nom ; on ne masque plus une place ; les masques d'une saison plus ancienne
-- partent au masque suivant ; on retire son propre message, et seulement pendant `p_secondes`.
reset role;
do $$
declare
  ana constant uuid := '00000000-0000-4000-8000-0000000d0001';
  ben constant uuid := '00000000-0000-4000-8000-0000000d0002';
  cle constant uuid := '00000000-0000-4000-8000-0000000d0003';
  dan constant uuid := '00000000-0000-4000-8000-0000000d0004';
  ancienne bigint;
  saison bigint;
  de_ben bigint;
  de_cle bigint;
  de_dan bigint;
  lus jsonb;
begin
  insert into auth.users (id) values (ana), (ben), (cle), (dan);
  insert into public.saisons (debut, graine) values ('2002-02-02', 3) returning id into ancienne;
  insert into public.saisons (debut, graine) values ('2002-03-01', 4) returning id into saison;
  -- Ana, Ben et Clé sous « tox » ; Dan sous « aby ».
  perform public.montrer_vitrine(ana, saison, 1, '{"slot":1,"name":"Ana","banner":"tox","tier":9}');
  perform public.montrer_vitrine(ben, saison, 2, '{"slot":2,"name":"Ben","banner":"tox","tier":9}');
  perform public.montrer_vitrine(cle, saison, 3, '{"slot":3,"name":"Clé","banner":"tox","tier":9}');
  perform public.montrer_vitrine(dan, saison, 4, '{"slot":4,"name":"Dan","banner":"aby","tier":9}');
  perform public.ecrire_message(saison, ana, 'Bonjour', 9, 5, 7);
  perform public.ecrire_message(saison, ben, 'Salut', 9, 5, 7);
  perform public.ecrire_message(saison, cle, 'Coucou', 9, 5, 7);
  perform public.ecrire_message(saison, dan, 'Hors banc', 9, 5, 7);
  select m.id into strict de_ben from public.messages_alliance m where m.auteur = ben;
  select m.id into strict de_cle from public.messages_alliance m where m.auteur = cle;
  select m.id into strict de_dan from public.messages_alliance m where m.auteur = dan;

  -- Masquer : pas soi-même, pas hors de son banc.
  if public.masquer_joueur(saison, ben, de_ben, 50) <> 'non' then
    raise exception 'ECHEC : on se masque soi-même';
  end if;
  if public.masquer_joueur(saison, ana, de_dan, 50) <> 'non' then
    raise exception 'ECHEC : on masque un joueur hors de son banc';
  end if;
  if public.masquer_joueur(saison, ana, de_ben, 50) <> 'ok'
    or public.masquer_joueur(saison, ana, de_ben, 50) <> 'ok' then
    raise exception 'ECHEC : Ana ne peut pas masquer Ben';
  end if;
  if (select count(*) from public.masques_discussion) <> 1 then
    raise exception 'ECHEC : masquer deux fois le même joueur double le masque';
  end if;
  lus := public.lire_messages(saison, ana, 9, 7);
  if jsonb_array_length(lus) <> 2 or lus::text like '%Salut%' then
    raise exception 'ECHEC : Ana lit encore Ben après l''avoir masqué : %', lus;
  end if;
  if jsonb_array_length(public.lire_messages(saison, cle, 9, 7)) <> 3 then
    raise exception 'ECHEC : le masque d''Ana cache Ben aux autres';
  end if;
  if public.lire_masques(saison, ana, 50) <> '[{"slot":2,"name":"Ben"}]'::jsonb then
    raise exception 'ECHEC : la liste des masqués est fausse : %', public.lire_masques(saison, ana, 50);
  end if;
  if public.lire_masques(saison, ana, 50)::text like '%00000000-0000-4000-8000%' then
    raise exception 'ECHEC : la liste des masqués dit à quel compte appartient un joueur';
  end if;
  -- Un nouveau message de Ben reste caché pour Ana.
  perform public.ecrire_message(saison, ben, 'Encore moi', 9, 5, 7);
  if public.lire_messages(saison, ana, 9, 7)::text like '%Encore moi%' then
    raise exception 'ECHEC : un nouveau message d''un joueur masqué se lit';
  end if;

  -- La limite : au plus `p_max` joueurs masqués.
  if public.masquer_joueur(saison, ana, de_cle, 1) <> 'plein' then
    raise exception 'ECHEC : la limite des joueurs masqués n''est pas tenue';
  end if;

  -- Ne plus masquer : par la place, seulement ses propres masques.
  if public.demasquer_joueur(saison, cle, 2) then
    raise exception 'ECHEC : on défait le masque d''un autre';
  end if;
  if not public.demasquer_joueur(saison, ana, 2)
    or jsonb_array_length(public.lire_messages(saison, ana, 9, 7)) <> 4
    or public.lire_masques(saison, ana, 50) <> '[]'::jsonb then
    raise exception 'ECHEC : Ana ne peut plus lire Ben après l''avoir démasqué';
  end if;

  -- La purge : un masque d'une saison plus ancienne part au masque suivant.
  insert into public.masques_discussion (saison, joueur, auteur, place, nom)
  values (ancienne, ana, dan, 4, 'Dan');
  perform public.masquer_joueur(saison, ana, de_cle, 50);
  if exists (select 1 from public.masques_discussion k where k.saison = ancienne) then
    raise exception 'ECHEC : les masques d''une saison plus ancienne ne sont pas purgés';
  end if;

  -- Retirer : son propre message seulement, et seulement peu après l'avoir écrit.
  if public.retirer_message(saison, ana, de_ben, 120) then
    raise exception 'ECHEC : on retire le message d''un autre';
  end if;
  if not exists (select 1 from public.messages_alliance m where m.id = de_ben) then
    raise exception 'ECHEC : le message d''un autre part quand on le retire';
  end if;
  perform public.signaler_message(saison, ana, de_ben, 5);
  -- L'appel et la vérification en deux instructions : dans une seule, les « exists » liraient
  -- la table d'avant l'appel.
  if not public.retirer_message(saison, ben, de_ben, 120) then
    raise exception 'ECHEC : Ben ne peut pas retirer son message';
  end if;
  if exists (select 1 from public.messages_alliance m where m.id = de_ben)
    or exists (select 1 from public.signalements_messages s where s.message = de_ben) then
    raise exception 'ECHEC : le message retiré, ou ses signalements, restent';
  end if;
  update public.messages_alliance set cree_le = now() - interval '121 seconds' where id = de_cle;
  if public.retirer_message(saison, cle, de_cle, 120) then
    raise exception 'ECHEC : un message se retire après le délai';
  end if;
  if not exists (select 1 from public.messages_alliance m where m.id = de_cle) then
    raise exception 'ECHEC : un message part quand on le retire après le délai';
  end if;

  -- Supprimer le compte de celui qui masque, ou du joueur masqué, efface le masque.
  delete from auth.users where id = cle;
  if exists (select 1 from public.masques_discussion k where k.auteur = cle) then
    raise exception 'ECHEC : le masque d''un compte supprimé reste';
  end if;
end;
$$;

-- Ni un joueur ni un visiteur ne lit les masques ou n'appelle ces fonctions sans le serveur.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000d0001","role":"authenticated"}';
do $$
begin
  begin
    perform count(*) from public.masques_discussion;
    raise exception 'ECHEC : un joueur lit la table des masques';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.masquer_joueur(1, '00000000-0000-4000-8000-0000000d0001', 1, 50);
    raise exception 'ECHEC : un joueur masque sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.demasquer_joueur(1, '00000000-0000-4000-8000-0000000d0001', 1);
    raise exception 'ECHEC : un joueur démasque sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.lire_masques(1, '00000000-0000-4000-8000-0000000d0001', 50);
    raise exception 'ECHEC : un joueur lit des masques sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.retirer_message(1, '00000000-0000-4000-8000-0000000d0001', 1, 120);
    raise exception 'ECHEC : un joueur retire un message sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
end;
$$;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
do $$
begin
  begin
    perform public.lire_masques(1, '00000000-0000-4000-8000-0000000d0001', 50);
    raise exception 'ECHEC : un visiteur lit des masques';
  exception when insufficient_privilege then null;
  end;
end;
$$;

-- Les plans (règle B-12) : le masque d'un lecteur, lu pour chaque message, et la liste de ses
-- masques passent par la clé ; la purge par saison et la suppression d'un compte masqué par
-- leur index.
reset role;
insert into public.masques_discussion (saison, joueur, auteur, place, nom)
select s.id, u.id, v.id, 0, 'P'
from (select id from public.saisons order by debut limit 1) s,
  (select id from auth.users order by id limit 40) u,
  (select id from auth.users order by id desc limit 40) v
where u.id <> v.id
on conflict do nothing;
analyze public.masques_discussion;
set local enable_seqscan = off;
do $$
declare
  s bigint;
  j uuid;
begin
  select k.saison, k.joueur into strict s, j from public.masques_discussion k limit 1;
  perform pg_temp.plan_par_index(format(
    'select 1 from public.masques_discussion k where k.saison = %s and k.joueur = %L '
    'and k.auteur = %L', s, j, j),
    'masques_discussion', 'masques_discussion_pkey|masques_par_joueur');
  perform pg_temp.plan_par_index(format(
    'select k.place, k.nom from public.masques_discussion k where k.saison = %s '
    'and k.joueur = %L order by k.cree_le limit 50', s, j),
    'masques_discussion', 'masques_discussion_pkey|masques_par_joueur');
  perform pg_temp.plan_par_index(format(
    'select k.joueur from public.masques_discussion k where k.saison = %s limit 100', s),
    'masques_discussion', 'masques_par_saison|masques_discussion_pkey');
  perform pg_temp.plan_par_index(format(
    'select k.joueur from public.masques_discussion k where k.auteur = %L', j),
    'masques_discussion', 'masques_par_auteur');
end;
$$;
set local enable_seqscan = on;

-- 8 undecies. La part des espèces par mutation (QV-18 ; ADR 0082) : chaque choix compte une fois,
-- la première mutation d'un joueur entre au total (sous le nom vide) ; un nom mal formé est
-- refusé ; chaque mutation notée purge, 100 lignes au plus, les compteurs des saisons plus
-- anciennes, sans toucher aux plus récentes ; les compteurs partent aussi avec leur saison ;
-- personne ne les lit ni ne les écrit sans le serveur.
reset role;
do $$
declare
  s_ancienne bigint;
  s_test bigint;
  s_recente bigint;
  parts jsonb;
begin
  insert into public.saisons (debut, graine) values ('2002-04-01', 5) returning id into s_ancienne;
  insert into public.saisons (debut, graine) values ('2002-05-01', 6) returning id into s_test;
  insert into public.saisons (debut, graine) values ('2002-06-01', 7) returning id into s_recente;
  if public.lire_parts_mutations(s_test) <> '{}'::jsonb then
    raise exception 'ECHEC : une saison sans choix ne rend pas un objet vide';
  end if;
  -- 150 compteurs d'une saison plus ancienne, 1 d'une saison plus récente.
  insert into public.parts_mutations (saison, mutation, joueurs)
  select s_ancienne, 'm' || translate(i::text, '0123456789', 'abcdefghij'), 1
  from generate_series(1, 150) i;
  insert into public.parts_mutations (saison, mutation, joueurs) values (s_recente, '', 9);

  -- Chaque appel et sa vérification sont deux instructions : dans une seule, la lecture des
  -- tables verrait l'état d'avant l'appel.
  perform public.noter_mutation(s_test, 'thickWall', true);
  if (select count(*) from public.parts_mutations p where p.saison = s_ancienne) <> 50 then
    raise exception 'ECHEC : la purge des saisons anciennes n''est pas bornée à 100 lignes';
  end if;
  perform public.noter_mutation(s_test, 'swiftCilia', false);
  perform public.noter_mutation(s_test, 'thickWall', true);
  if exists (select 1 from public.parts_mutations p where p.saison = s_ancienne) then
    raise exception 'ECHEC : les compteurs d''une saison ancienne restent';
  end if;
  parts := public.lire_parts_mutations(s_test);
  if parts <> '{"": 2, "thickWall": 2, "swiftCilia": 1}'::jsonb then
    raise exception 'ECHEC : parts des mutations fausses : %', parts;
  end if;
  if public.lire_parts_mutations(s_recente) <> '{"": 9}'::jsonb then
    raise exception 'ECHEC : la purge touche une saison plus récente';
  end if;
  begin
    perform public.noter_mutation(s_test, 'pas une mutation', false);
    raise exception 'ECHEC : un nom de mutation mal formé est noté';
  exception when raise_exception then
    if sqlerrm <> 'mutation' then
      raise;
    end if;
  end;
  delete from public.saisons z where z.id = s_test;
  if exists (select 1 from public.parts_mutations p where p.saison = s_test) then
    raise exception 'ECHEC : les parts ne partent pas avec leur saison';
  end if;
  if public.lire_parts_mutations(s_recente) <> '{"": 9}'::jsonb then
    raise exception 'ECHEC : les parts d''une autre saison sont touchées';
  end if;
end;
$$;

-- Ni un joueur ni un visiteur ne lit les parts ou n'appelle ces fonctions sans le serveur.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000e0001","role":"authenticated"}';
do $$
begin
  begin
    perform count(*) from public.parts_mutations;
    raise exception 'ECHEC : un joueur lit la table des parts des mutations';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.noter_mutation(1, 'thickWall', true);
    raise exception 'ECHEC : un joueur note une mutation sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.lire_parts_mutations(1);
    raise exception 'ECHEC : un joueur lit les parts sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
end;
$$;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
do $$
begin
  begin
    perform public.lire_parts_mutations(1);
    raise exception 'ECHEC : un visiteur lit les parts des mutations';
  exception when insufficient_privilege then null;
  end;
end;
$$;

-- Le plan (règle B-12) : les parts d'une saison se lisent par la clé.
reset role;
insert into public.parts_mutations (saison, mutation, joueurs)
select z.id, m.nom, 1
from public.saisons z,
  (values (''), ('thickWall'), ('swiftCilia'), ('fastMetabolism')) m (nom)
on conflict do nothing;
analyze public.parts_mutations;
set local enable_seqscan = off;
do $$
declare
  s bigint;
begin
  select p.saison into strict s from public.parts_mutations p limit 1;
  perform pg_temp.plan_par_index(format(
    'select p.mutation, p.joueurs from public.parts_mutations p where p.saison = %s', s),
    'parts_mutations', 'parts_mutations_pkey');
  -- La purge des saisons plus anciennes, recopiée de `noter_mutation`.
  perform pg_temp.plan_par_index(format(
    'select v.saison, v.mutation from public.parts_mutations v where v.saison in ('
    'select z.id from public.saisons z where z.debut < '
    '(select c.debut from public.saisons c where c.id = %s)) '
    'order by v.saison, v.mutation limit 100', s),
    'parts_mutations', 'parts_mutations_pkey');
end;
$$;
set local enable_seqscan = on;

-- 8 duodecies. Les notifications sur le téléphone (QV-20 ; ADR 0083) : rien n'est prévu sans
-- appareil abonné ; s'abonner compte chaque sorte allumée, changer ses sortes compte celles
-- éteintes ; au-delà du plafond, le plus ancien appareil part ; des entrées mal formées sont
-- refusées ; les instants du moteur sont remplacés à chaque visite, sans toucher à ceux d'une
-- attaque d'un humain ; une attaque rappelée ne prévient plus ; un lot pris est effacé, borné,
-- sans les notifications en retard (comptées) ni les sortes non choisies ; la visite qui suit un envoi
-- compte une fois ; les appareils perdus, les vieux totaux et les abonnements oubliés partent ;
-- la clé du serveur n'est gardée qu'une fois ; seule la clé de la tâche ouvre `pousser`, et ses
-- appels ont leur limite de débit.
reset role;
do $$
declare
  alice constant uuid := '00000000-0000-4000-8000-00000000000a';
  bob constant uuid := '00000000-0000-4000-8000-00000000000b';
  fcm constant text := 'https://fcm.googleapis.com/fcm/send/alice-1';
  pomme1 constant text := 'https://web.push.apple.com/alice-2';
  pomme2 constant text := 'https://web.push.apple.com/alice-3';
  cle constant text := repeat('B', 87);
  secret constant text := repeat('s', 22);
  le_jour constant date := '2027-01-04';
  heure constant bigint := 3600000;
  s bigint;
  rappelee uuid;
  gardee uuid;
  envois jsonb;
  lu jsonb;
  premiere text;
  appel_inconnu integer;
begin
  -- Sans appareil abonné, rien n'est prévu.
  perform public.prevoir_notifications(alice, '[{"kind":"build","at":5000}]', 1000, true, le_jour, heure);
  if exists (select 1 from public.notifications_prevues n where n.joueur = alice) then
    raise exception 'ECHEC : une notification est prévue sans appareil abonné';
  end if;

  -- S'abonner : les sortes sont rangées sans doublon, chacune compte un abonnement.
  perform public.ecrire_abonnement(alice, fcm, cle, secret, array['build', 'attack', 'build'],
    'fr', 1000, le_jour, 2);
  if (select a.sortes from public.abonnements_push a where a.adresse = fcm)
    is distinct from array['attack', 'build'] then
    raise exception 'ECHEC : les sortes de l''abonnement sont mal rangées';
  end if;
  -- Éteindre une sorte compte un désabonnement ; l'autre ne compte pas deux fois.
  perform public.ecrire_abonnement(alice, fcm, cle, secret, array['build'], 'en', 1100, le_jour, 2);
  if (select a.langue from public.abonnements_push a where a.adresse = fcm) <> 'en'
    or (select t.abonnements from public.stats_notifications t
        where t.jour = le_jour and t.sorte = 'build') <> 1
    or (select t.abonnements from public.stats_notifications t
        where t.jour = le_jour and t.sorte = 'attack') <> 1
    or (select t.desabonnements from public.stats_notifications t
        where t.jour = le_jour and t.sorte = 'attack') <> 1 then
    raise exception 'ECHEC : abonnements et désabonnements mal comptés';
  end if;
  -- Au-delà de 2 appareils, le plus ancien part.
  perform public.ecrire_abonnement(alice, pomme1, cle, secret, array['shield'], 'fr', 1200, le_jour, 2);
  perform public.ecrire_abonnement(alice, pomme2, cle, secret, array['shield'], 'fr', 1300, le_jour, 2);
  if exists (select 1 from public.abonnements_push a where a.adresse = fcm)
    or (select count(*) from public.abonnements_push a where a.joueur = alice) <> 2 then
    raise exception 'ECHEC : le plafond d''appareils n''efface pas le plus ancien';
  end if;
  -- Se désabonner : seulement son propre appareil.
  perform public.retirer_abonnement(bob, pomme1, le_jour);
  if not exists (select 1 from public.abonnements_push a where a.adresse = pomme1) then
    raise exception 'ECHEC : un joueur désabonne l''appareil d''un autre';
  end if;
  perform public.retirer_abonnement(alice, pomme1, le_jour);
  perform public.retirer_abonnement(alice, pomme2, le_jour);
  if exists (select 1 from public.abonnements_push a where a.joueur = alice)
    or (select t.desabonnements from public.stats_notifications t
        where t.jour = le_jour and t.sorte = 'shield') <> 2 then
    raise exception 'ECHEC : se désabonner n''efface pas l''appareil, ou ne le compte pas';
  end if;
  if public.lire_abonnement(alice, pomme1) is not null then
    raise exception 'ECHEC : un appareil désabonné a encore des sortes';
  end if;
  perform public.ecrire_abonnement(alice, fcm, cle, secret, array['attack', 'build'], 'fr', 1400,
    le_jour, 2);
  if public.lire_abonnement(alice, fcm) is distinct from array['attack', 'build']
    or public.lire_abonnement(bob, fcm) is not null then
    raise exception 'ECHEC : les sortes d''un appareil se lisent mal';
  end if;

  -- Des entrées mal formées sont refusées.
  begin
    perform public.ecrire_abonnement(alice, fcm, cle, secret, array['cafe'], 'fr', 1, le_jour, 2);
    raise exception 'ECHEC : une sorte inconnue est gardée';
  exception when check_violation then null;
  end;
  begin
    perform public.ecrire_abonnement(alice, fcm, cle, secret, array[]::text[], 'fr', 1, le_jour, 2);
    raise exception 'ECHEC : un abonnement sans sorte est gardé';
  exception when raise_exception then
    if sqlerrm <> 'abonnement' then
      raise;
    end if;
  end;
  begin
    perform public.ecrire_abonnement(alice, 'http://fcm.googleapis.com/x', cle, secret,
      array['build'], 'fr', 1, le_jour, 2);
    raise exception 'ECHEC : une adresse d''envoi sans https est gardée';
  exception when check_violation then null;
  end;
  begin
    perform public.ecrire_abonnement(alice, pomme1, 'trop-court', secret, array['build'], 'fr', 1,
      le_jour, 2);
    raise exception 'ECHEC : une clé d''appareil mal formée est gardée';
  exception when check_violation then null;
  end;
  foreach premiere in array array[
    '{"kind":"build"}',
    '[{"kind":"build","at":1.5}]',
    '[{"kind":"build","at":-5}]',
    '[{"kind":"cafe","at":5000}]',
    '[{"kind":"build","at":5000},{"kind":"build","at":6000}]',
    '[{"kind":"build","at":1},{"kind":"shield","at":2},{"kind":"attack","at":3},{"kind":"build","at":4}]',
    '[{"kind":"attack","at":1},{"kind":"attack","at":2},{"kind":"attack","at":3},{"kind":"attack","at":4}]',
    '[{"kind":"shield","at":5000},{"kind":"shield","at":6000}]',
    '["build"]'
  ] loop
    begin
      perform public.prevoir_notifications(alice, premiere::jsonb, 1000, false, le_jour, heure);
      raise exception 'ECHEC : des instants mal formés sont gardés : %', premiere;
    exception when raise_exception then
      if sqlerrm <> 'moments' then
        raise;
      end if;
    end;
  end loop;

  -- Le joueur absent est prévenu de chaque attaque : jusqu'à 3, plus le bouclier et le chantier.
  perform public.prevoir_notifications(alice, '[{"kind":"attack","at":2000},'
    '{"kind":"attack","at":3000},{"kind":"attack","at":4000},{"kind":"shield","at":5000},'
    '{"kind":"build","at":6000}]', 1000, false, le_jour, heure);
  if (select count(*) from public.notifications_prevues n
      where n.joueur = alice and n.sorte = 'attack' and n.a in (2000, 3000, 4000)) <> 3
    or (select count(*) from public.notifications_prevues n where n.joueur = alice) <> 5 then
    raise exception 'ECHEC : les attaques suivantes ne sont pas prévues';
  end if;

  -- Les instants du moteur : seuls ceux à venir, remplacés à chaque fois.
  perform public.prevoir_notifications(alice,
    '[{"kind":"build","at":5000},{"kind":"shield","at":900}]', 1000, false, le_jour, heure);
  if (select count(*) from public.notifications_prevues n where n.joueur = alice) <> 1
    or not exists (select 1 from public.notifications_prevues n
      where n.joueur = alice and n.sorte = 'build' and n.a = 5000) then
    raise exception 'ECHEC : les instants du moteur sont mal prévus';
  end if;

  -- L'attaque d'un humain prévient tout de suite ; rappelée, elle ne prévient plus.
  insert into public.saisons (debut, graine) values ('2002-07-01', 8) returning id into s;
  insert into public.attaques (saison, attaquant, defenseur, place_attaquant, place_defenseur,
    nom_attaquant, nom_defenseur, troupes, depart, arrivee, combat)
  values (s, bob, alice, 1, 2, 'b', 'a', '{}', 1500, 9000, 9000) returning id into gardee;
  insert into public.attaques (saison, attaquant, defenseur, place_attaquant, place_defenseur,
    nom_attaquant, nom_defenseur, troupes, depart, arrivee, combat)
  values (s, bob, alice, 1, 2, 'b', 'a', '{}', 1600, 9000, 9000) returning id into rappelee;
  update public.attaques a set etat = 'annulee' where a.id = rappelee;
  if exists (select 1 from public.notifications_prevues n where n.attaque = rappelee)
    or not exists (select 1 from public.notifications_prevues n
      where n.attaque = gardee and n.joueur = alice and n.sorte = 'attack' and n.a = 1500) then
    raise exception 'ECHEC : l''attaque d''un humain prévient mal';
  end if;
  -- Une attaque vers un joueur sans appareil abonné n'écrit rien.
  insert into public.attaques (saison, attaquant, defenseur, place_attaquant, place_defenseur,
    nom_attaquant, nom_defenseur, troupes, depart, arrivee, combat)
  values (s, alice, bob, 2, 1, 'a', 'b', '{}', 1700, 9000, 9000);
  if exists (select 1 from public.notifications_prevues n where n.joueur = bob) then
    raise exception 'ECHEC : une attaque prévient un joueur sans appareil abonné';
  end if;
  -- Une visite remplace les instants du moteur, pas celui de l'attaque.
  perform public.prevoir_notifications(alice, '[{"kind":"attack","at":6000}]', 1000, true, le_jour,
    heure);
  if exists (select 1 from public.notifications_prevues n
      where n.joueur = alice and n.sorte = 'build')
    or (select count(*) from public.notifications_prevues n where n.joueur = alice) <> 2 then
    raise exception 'ECHEC : une visite remplace mal les instants prévus';
  end if;

  -- Prendre un lot : seulement les dues, bornées, effacées une fois prises ; ni les retards ni
  -- les sortes que l'appareil n'a pas choisies.
  insert into public.notifications_prevues (joueur, sorte, a) values
    (alice, 'shield', 6500), (alice, 'build', 10), (alice, 'build', 99999);
  envois := public.prendre_notifications(7000, 3, 6000, le_jour);
  -- Les trois plus anciennes : le retard (10), l'attaque (1500), l'instant du moteur (6000).
  if (envois ->> 'prises')::integer <> 3
    or jsonb_array_length(envois -> 'envois') <> 2
    or exists (select 1 from jsonb_array_elements(envois -> 'envois') e (v)
      where e.v ->> 'kind' <> 'attack' or e.v ->> 'endpoint' <> fcm or e.v ->> 'lang' <> 'fr'
        or e.v ->> 'p256dh' <> cle or e.v ->> 'auth' <> secret) then
    raise exception 'ECHEC : le lot pris est faux : %', envois;
  end if;
  -- Le retard (10) est jeté, mais compté.
  if (select t.en_retard from public.stats_notifications t
      where t.jour = le_jour and t.sorte = 'build') <> 1 then
    raise exception 'ECHEC : une notification jetée en retard n''est pas comptée';
  end if;
  if (select count(*) from public.notifications_prevues n where n.joueur = alice) <> 2
    or exists (select 1 from public.notifications_prevues n where n.a in (10, 1500, 6000)) then
    raise exception 'ECHEC : le lot pris n''est pas effacé, ou n''est pas borné';
  end if;
  if (select a.envoye_le from public.abonnements_push a where a.adresse = fcm) <> 7000
    or (select a.envoye_sorte from public.abonnements_push a where a.adresse = fcm) <> 'attack' then
    raise exception 'ECHEC : l''envoi n''est pas noté sur l''appareil';
  end if;
  envois := public.prendre_notifications(7000, 10, 6000, le_jour);
  -- Le bouclier (6500) n'est pas choisi : effacé sans envoi. Le chantier (99999) attend.
  if envois <> '{"envois": [], "prises": 1}'::jsonb
    or exists (select 1 from public.notifications_prevues n where n.sorte = 'shield')
    or not exists (select 1 from public.notifications_prevues n where n.a = 99999) then
    raise exception 'ECHEC : une sorte non choisie est envoyée, ou une notification à venir est prise';
  end if;

  -- La visite qui suit un envoi compte une fois.
  perform public.prevoir_notifications(alice, '[]', 8000, true, le_jour, heure);
  perform public.prevoir_notifications(alice, '[]', 8100, true, le_jour, heure);
  if (select t.visites from public.stats_notifications t
      where t.jour = le_jour and t.sorte = 'attack') <> 1 then
    raise exception 'ECHEC : la visite après un envoi est mal comptée';
  end if;
  if (select a.vu_le from public.abonnements_push a where a.adresse = fcm) <> 8100 then
    raise exception 'ECHEC : la venue du joueur n''est pas notée sur son appareil';
  end if;

  -- Après un passage : les envois comptés, l'appareil perdu retiré, les purges.
  insert into public.stats_notifications (jour, sorte, envoyees) values ('2026-09-01', 'build', 3);
  insert into public.abonnements_push (adresse, joueur, cle_appareil, secret_appareil, sortes,
    langue, cree_le, vu_le)
  values ('https://fcm.googleapis.com/fcm/send/bob-oublie', bob, cle, secret, array['build'],
    'fr', 0, 0);
  perform public.noter_envois(le_jour, '{"attack": 2}', array[fcm], 90, 8000, 7000);
  if (select t.envoyees from public.stats_notifications t
      where t.jour = le_jour and t.sorte = 'attack') <> 2
    or (select t.perdues from public.stats_notifications t
      where t.jour = le_jour and t.sorte = 'attack') <> 1
    or (select t.perdues from public.stats_notifications t
      where t.jour = le_jour and t.sorte = 'build') <> 1
    or exists (select 1 from public.abonnements_push a where a.adresse = fcm) then
    raise exception 'ECHEC : les envois ou les appareils perdus sont mal notés';
  end if;
  if exists (select 1 from public.stats_notifications t where t.jour = '2026-09-01')
    or exists (select 1 from public.abonnements_push a where a.joueur = bob) then
    raise exception 'ECHEC : les vieux totaux ou les abonnements oubliés restent';
  end if;
  foreach premiere in array array['{"cafe": 1}', '{"attack": -1}', '{"attack": 1.5}', '[]'] loop
    begin
      perform public.noter_envois(le_jour, premiere::jsonb, array[]::text[], 90, 8000, 7000);
      raise exception 'ECHEC : des envois mal formés sont comptés : %', premiere;
    exception when raise_exception then
      if sqlerrm <> 'envois' then
        raise;
      end if;
    end;
  end loop;
  lu := public.lire_stats_notifications(le_jour);
  if not exists (select 1 from jsonb_array_elements(lu -> 'jours') d (v)
      where d.v ->> 'sorte' = 'attack' and (d.v ->> 'envoyees')::integer = 2
        and (d.v ->> 'visites')::integer = 1)
    or not exists (select 1 from jsonb_array_elements(lu -> 'jours') d (v)
      where d.v ->> 'sorte' = 'build' and (d.v ->> 'en_retard')::integer = 1)
    or lu -> 'abonnes' <> '{}'::jsonb then
    raise exception 'ECHEC : les statistiques des notifications sont fausses : %', lu;
  end if;

  -- La clé du serveur n'est gardée qu'une fois ; une clé mal formée est refusée.
  premiere := public.poser_cle_push('{"kty":"EC","crv":"P-256","d":"un"}');
  if public.poser_cle_push('{"kty":"EC","crv":"P-256","d":"deux"}') <> premiere
    or public.lire_cle_push() <> premiere then
    raise exception 'ECHEC : la clé du serveur est remplacée';
  end if;
  begin
    perform public.poser_cle_push('pas une clé');
    raise exception 'ECHEC : une clé mal formée est gardée';
  exception when raise_exception then
    if sqlerrm <> 'cle' then
      raise;
    end if;
  end;

  -- Seule la clé de la tâche ouvre `pousser`, et la tâche est là, chaque minute.
  premiere := (select v.decrypted_secret from vault.decrypted_secrets v
    where v.name = 'cle_pousser');
  delete from public.appels_pousser;
  if public.verifier_cle_pousser(null, 3, 60000, 1000) <> 'cle'
    or public.verifier_cle_pousser('', 3, 60000, 1000) <> 'cle'
    or public.verifier_cle_pousser('pas la bonne', 3, 60000, 1000) <> 'cle'
    or public.verifier_cle_pousser(premiere, 3, 60000, 1000) <> 'ok' then
    raise exception 'ECHEC : la clé de la tâche est mal vérifiée';
  end if;
  -- Les inconnus ont épuisé leur ligne : au-delà, 'trop', autant qu'ils insistent...
  for appel_inconnu in 1..10 loop
    if public.verifier_cle_pousser('f' || appel_inconnu, 3, 60000, 2000) <> 'trop' then
      raise exception 'ECHEC : un inconnu passe au-delà de la limite';
    end if;
  end loop;
  -- ... mais la tâche garde sa place : ses appels restent comptés à part (règle B-08).
  if public.verifier_cle_pousser(premiere, 3, 60000, 3000) <> 'ok'
    or public.verifier_cle_pousser(premiere, 3, 60000, 4000) <> 'ok'
    or public.verifier_cle_pousser(premiere, 3, 60000, 5000) <> 'trop' then
    raise exception 'ECHEC : des inconnus prennent la place de la tâche, ou sa limite est mal tenue';
  end if;
  -- La fenêtre suivante rouvre, pour chacun.
  if public.verifier_cle_pousser(premiere, 3, 60000, 61000) <> 'ok'
    or public.verifier_cle_pousser('pas la bonne', 3, 60000, 61000) <> 'cle'
    or (select count(*) from public.appels_pousser) <> 2 then
    raise exception 'ECHEC : la fenêtre des appels de pousser ne rouvre pas';
  end if;
  delete from public.appels_pousser;
  if (select char_length(v.decrypted_secret) from vault.decrypted_secrets v
      where v.name = 'cle_pousser') <> 64 then
    raise exception 'ECHEC : la clé de la tâche n''a pas 64 signes';
  end if;
  if not exists (select 1 from cron.job j
      where j.jobname = 'pousser-notifications' and j.schedule = '* * * * *'
        and j.command like '%/functions/v1/pousser%'
        and j.command like '%notifications_prevues%') then
    raise exception 'ECHEC : la tâche planifiée des notifications manque';
  end if;
  delete from public.saisons z where z.id = s;
  delete from public.notifications_prevues n where n.joueur = alice;
end;
$$;

-- 8 duodecies bis. La notification de la crise de saison (RD-02) : un appareil s'abonne aux
-- quatre sortes ; la crise est prévue avec les autres, une seule fois, jusqu'à 6 instants ;
-- elle part dans un lot, se note sur l'appareil, et ses envois se comptent.
do $$
declare
  alice constant uuid := '00000000-0000-4000-8000-00000000000a';
  fcm constant text := 'https://fcm.googleapis.com/fcm/send/alice-crise';
  cle constant text := repeat('B', 87);
  secret constant text := repeat('s', 22);
  le_jour constant date := '2027-01-05';
  heure constant bigint := 3600000;
  envois jsonb;
  premiere text;
begin
  perform public.ecrire_abonnement(alice, fcm, cle, secret,
    array['crisis', 'build', 'shield', 'attack'], 'fr', 1000, le_jour, 5);
  if public.lire_abonnement(alice, fcm) is distinct from array['attack', 'build', 'crisis', 'shield']
    or (select t.abonnements from public.stats_notifications t
        where t.jour = le_jour and t.sorte = 'crisis') <> 1 then
    raise exception 'ECHEC : l''abonnement à la crise n''est pas gardé ou pas compté';
  end if;
  begin
    perform public.ecrire_abonnement(alice, fcm, cle, secret,
      array['crisis', 'build', 'shield', 'attack', 'cafe'], 'fr', 1000, le_jour, 5);
    raise exception 'ECHEC : une cinquième sorte inconnue est gardée';
  exception when check_violation then null;
  end;

  -- Trois attaques, le bouclier, le chantier et la crise : 6 instants, tous prévus.
  perform public.prevoir_notifications(alice, '[{"kind":"attack","at":2000},'
    '{"kind":"attack","at":3000},{"kind":"attack","at":4000},{"kind":"shield","at":5000},'
    '{"kind":"build","at":6000},{"kind":"crisis","at":7000}]', 1000, false, le_jour, heure);
  if (select count(*) from public.notifications_prevues n where n.joueur = alice) <> 6
    or not exists (select 1 from public.notifications_prevues n
      where n.joueur = alice and n.sorte = 'crisis' and n.a = 7000) then
    raise exception 'ECHEC : la crise n''est pas prévue avec les autres instants';
  end if;
  foreach premiere in array array[
    '[{"kind":"crisis","at":5000},{"kind":"crisis","at":6000}]',
    '[{"kind":"attack","at":1},{"kind":"attack","at":2},{"kind":"attack","at":3},'
      '{"kind":"shield","at":4},{"kind":"build","at":5},{"kind":"crisis","at":6},'
      '{"kind":"cafe","at":7}]'
  ] loop
    begin
      perform public.prevoir_notifications(alice, premiere::jsonb, 1000, false, le_jour, heure);
      raise exception 'ECHEC : des instants de crise mal formés sont gardés : %', premiere;
    exception when raise_exception then
      if sqlerrm <> 'moments' then
        raise;
      end if;
    end;
  end loop;

  -- Seule la crise est due : elle part, et se note sur l'appareil.
  perform public.prevoir_notifications(alice, '[{"kind":"crisis","at":7000}]', 1000, false,
    le_jour, heure);
  envois := public.prendre_notifications(7000, 10, heure, le_jour);
  if (envois ->> 'prises')::integer <> 1
    or jsonb_array_length(envois -> 'envois') <> 1
    or envois -> 'envois' -> 0 ->> 'kind' <> 'crisis'
    or envois -> 'envois' -> 0 ->> 'endpoint' <> fcm
    or (select a.envoye_sorte from public.abonnements_push a where a.adresse = fcm) <> 'crisis' then
    raise exception 'ECHEC : la crise ne part pas dans le lot : %', envois;
  end if;
  perform public.noter_envois(le_jour, '{"crisis": 1}', array[]::text[], 90, 7000, heure * 24);
  if (select t.envoyees from public.stats_notifications t
      where t.jour = le_jour and t.sorte = 'crisis') <> 1 then
    raise exception 'ECHEC : l''envoi de la crise n''est pas compté';
  end if;
  -- La visite qui suit compte pour la crise.
  perform public.prevoir_notifications(alice, '[]', 7500, true, le_jour, heure);
  if (select t.visites from public.stats_notifications t
      where t.jour = le_jour and t.sorte = 'crisis') <> 1 then
    raise exception 'ECHEC : la visite après la crise n''est pas comptée';
  end if;

  perform public.retirer_abonnement(alice, fcm, le_jour);
  delete from public.notifications_prevues n where n.joueur = alice;
  delete from public.stats_notifications t where t.jour = le_jour;
end;
$$;

-- Ni un joueur ni un visiteur ne lit ces tables ou n'appelle ces fonctions sans le serveur.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}';
do $$
declare
  appel text;
begin
  begin
    perform count(*) from public.abonnements_push;
    raise exception 'ECHEC : un joueur lit les abonnements';
  exception when insufficient_privilege then null;
  end;
  begin
    perform count(*) from public.notifications_prevues;
    raise exception 'ECHEC : un joueur lit les notifications prévues';
  exception when insufficient_privilege then null;
  end;
  begin
    perform count(*) from public.stats_notifications;
    raise exception 'ECHEC : un joueur lit les totaux des notifications';
  exception when insufficient_privilege then null;
  end;
  begin
    perform count(*) from public.appels_pousser;
    raise exception 'ECHEC : un joueur lit les appels de pousser';
  exception when insufficient_privilege then null;
  end;
  foreach appel in array array[
    'select public.ecrire_abonnement(''00000000-0000-4000-8000-00000000000a'', ''https://fcm.googleapis.com/x'', '''', '''', array[''build''], ''fr'', 1, ''2027-01-04'', 2)',
    'select public.retirer_abonnement(''00000000-0000-4000-8000-00000000000a'', ''https://fcm.googleapis.com/x'', ''2027-01-04'')',
    'select public.lire_abonnement(''00000000-0000-4000-8000-00000000000a'', ''https://fcm.googleapis.com/x'')',
    'select public.prevoir_notifications(''00000000-0000-4000-8000-00000000000a'', ''[]'', 1, true, ''2027-01-04'', 1)',
    'select public.prendre_notifications(1, 1, 1, ''2027-01-04'')',
    'select public.noter_envois(''2027-01-04'', ''{}'', array[]::text[], 1, 1, 1)',
    'select public.compter_notifications(''2027-01-04'', array[''build''], ''envoyees'', 1)',
    'select public.lire_stats_notifications(''2027-01-04'')',
    'select public.lire_cle_push()',
    'select public.poser_cle_push(''{"kty":"EC"}'')',
    'select public.verifier_cle_pousser(''x'', 1, 1, 1)'
  ] loop
    begin
      execute appel;
      raise exception 'ECHEC : un joueur appelle sans le serveur : %', appel;
    exception when insufficient_privilege then null;
    end;
  end loop;
end;
$$;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
do $$
begin
  begin
    perform public.lire_cle_push();
    raise exception 'ECHEC : un visiteur lit la clé du serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.verifier_cle_pousser('x', 1, 1, 1);
    raise exception 'ECHEC : un visiteur essaie la clé de la tâche';
  exception when insufficient_privilege then null;
  end;
  begin
    perform count(*) from public.abonnements_push;
    raise exception 'ECHEC : un visiteur lit les abonnements';
  exception when insufficient_privilege then null;
  end;
end;
$$;

-- Les plans (règle B-12) : le lot dû par l'instant, les instants d'un joueur et ses appareils
-- par le joueur, les abonnements oubliés par leur dernière venue.
reset role;
insert into public.abonnements_push (adresse, joueur, cle_appareil, secret_appareil, sortes,
  langue, cree_le, vu_le)
select 'https://fcm.googleapis.com/fcm/send/plan-' || i, '00000000-0000-4000-8000-00000000000b',
  repeat('B', 87), repeat('s', 22), array['build'], 'fr', i, i
from generate_series(1, 200) i;
insert into public.notifications_prevues (joueur, sorte, a)
select '00000000-0000-4000-8000-00000000000b', 'build', i from generate_series(1, 2000) i;
analyze public.abonnements_push;
analyze public.notifications_prevues;
set local enable_seqscan = off;
do $$
begin
  perform pg_temp.plan_par_index(
    'select d.id from public.notifications_prevues d where d.a <= 100 order by d.a limit 100',
    'notifications_prevues', 'notifications_prevues_a');
  perform pg_temp.plan_par_index(
    'select 1 from public.notifications_prevues n where n.joueur = ''00000000-0000-4000-8000-00000000000b''',
    'notifications_prevues', 'notifications_prevues_joueur');
  perform pg_temp.plan_par_index(
    'select 1 from public.abonnements_push a where a.joueur = ''00000000-0000-4000-8000-00000000000b''',
    'abonnements_push', 'abonnements_push_joueur');
  perform pg_temp.plan_par_index(
    'select o.adresse from public.abonnements_push o where o.vu_le < 50 order by o.vu_le limit 100',
    'abonnements_push', 'abonnements_push_vu_le');
end;
$$;
set local enable_seqscan = on;
delete from public.notifications_prevues;
delete from public.abonnements_push;

-- 8 terdecies. La mesure de la terre ferme (C-17 ; ADR 0115) : chaque mesure ajoute un au nombre
-- et sa quantité au total ; un nom mal formé ou une quantité négative sont refusés sans rien
-- écrire ; un gardien seul lit les totaux, sans identifiant de joueur ; chaque mesure notée
-- purge, 100 lignes au plus, les lignes des saisons plus anciennes, sans toucher à la sienne ni
-- aux plus récentes ; les lignes partent aussi avec leur saison ; personne ne les lit ni ne les
-- écrit sans le serveur.
reset role;
do $$
declare
  alice constant uuid := '00000000-0000-4000-8000-00000000000a';
  bob constant uuid := '00000000-0000-4000-8000-00000000000b';
  s_ancienne bigint;
  s_test bigint;
  s_recente bigint;
  mesures jsonb;
  lignes integer;
begin
  insert into public.saisons (debut, graine) values ('2002-07-01', 8) returning id into s_ancienne;
  insert into public.saisons (debut, graine) values ('2002-08-01', 9) returning id into s_test;
  insert into public.saisons (debut, graine) values ('2002-09-01', 10) returning id into s_recente;
  insert into public.gardiens (joueur) values (alice) on conflict do nothing;
  delete from public.gardiens where joueur = bob;
  mesures := public.statistiques_terre(alice, s_test);
  if mesures <> '{}'::jsonb then
    raise exception 'ECHEC : une saison sans mesure ne rend pas un objet vide : %', mesures;
  end if;
  -- 150 lignes d'une saison plus ancienne, 1 d'une saison plus récente.
  insert into public.mesures_terre (saison, mesure, nombre, quantite)
  select s_ancienne, 'm' || translate(i::text, '0123456789', 'abcdefghij'), 1, 0
  from generate_series(1, 150) i;
  insert into public.mesures_terre (saison, mesure, nombre, quantite)
  values (s_recente, 'landRank', 9, 0);

  -- Chaque appel et sa vérification sont deux instructions : dans une seule, la lecture des
  -- tables verrait l'état d'avant l'appel.
  perform public.noter_terre(s_test, 'landRank:nucleus', 0);
  select count(*) into lignes from public.mesures_terre m where m.saison = s_ancienne;
  if lignes <> 50 then
    raise exception 'ECHEC : la purge des saisons anciennes n''est pas bornée à 100 lignes : %',
      lignes;
  end if;
  perform public.noter_terre(s_test, 'landRank', 0);
  select count(*) into lignes from public.mesures_terre m where m.saison = s_ancienne;
  if lignes <> 0 then
    raise exception 'ECHEC : les mesures d''une saison ancienne restent : %', lignes;
  end if;
  perform public.noter_terre(s_test, 'landRank:golgi', 0);
  perform public.noter_terre(s_test, 'landRank:nucleus', 0);
  perform public.noter_terre(s_test, 'gather:eruption', 120000000);
  perform public.noter_terre(s_test, 'gather:eruption', 60000000);
  perform public.noter_terre(s_test, 'gather:bloom:zone', 7);
  mesures := public.statistiques_terre(alice, s_test);
  if mesures <> '{"landRank": {"nombre": 1, "quantite": 0},
      "landRank:nucleus": {"nombre": 2, "quantite": 0},
      "landRank:golgi": {"nombre": 1, "quantite": 0},
      "gather:eruption": {"nombre": 2, "quantite": 180000000},
      "gather:bloom:zone": {"nombre": 1, "quantite": 7}}'::jsonb then
    raise exception 'ECHEC : mesures de la saison en cours fausses ou purgées : %', mesures;
  end if;
  if mesures::text like '%00000000-0000-4000-8000%' then
    raise exception 'ECHEC : les mesures de la terre ferme laissent sortir un identifiant';
  end if;
  mesures := public.statistiques_terre(alice, s_recente);
  if mesures <> '{"landRank": {"nombre": 9, "quantite": 0}}'::jsonb then
    raise exception 'ECHEC : la purge touche une saison plus récente : %', mesures;
  end if;
  mesures := public.statistiques_terre(bob, s_test);
  if mesures is not null then
    raise exception 'ECHEC : un compte qui n''est pas gardien lit les mesures de la terre ferme';
  end if;

  begin
    perform public.noter_terre(s_test, 'pas une mesure', 0);
    raise exception 'ECHEC : un nom de mesure mal formé est noté';
  exception when raise_exception then
    if sqlerrm <> 'mesure' then
      raise;
    end if;
  end;
  begin
    perform public.noter_terre(s_test, 'gather:eruption', -1);
    raise exception 'ECHEC : une quantité négative est notée';
  exception when raise_exception then
    if sqlerrm <> 'quantite' then
      raise;
    end if;
  end;
  mesures := public.statistiques_terre(alice, s_test);
  if mesures -> 'gather:eruption' <> '{"nombre": 2, "quantite": 180000000}'::jsonb then
    raise exception 'ECHEC : un refus écrit quand même : %', mesures;
  end if;

  delete from public.saisons z where z.id = s_test;
  select count(*) into lignes from public.mesures_terre m where m.saison = s_test;
  if lignes <> 0 then
    raise exception 'ECHEC : les mesures de la terre ferme ne partent pas avec leur saison';
  end if;
  select count(*) into lignes from public.mesures_terre m where m.saison = s_recente;
  if lignes <> 1 then
    raise exception 'ECHEC : les mesures d''une autre saison sont touchées';
  end if;
  delete from public.saisons z where z.id in (s_ancienne, s_recente);
end;
$$;

-- Ni un joueur ni un visiteur ne lit les mesures ou n'appelle ces fonctions sans le serveur.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}';
do $$
begin
  begin
    perform count(*) from public.mesures_terre;
    raise exception 'ECHEC : un joueur lit la table des mesures de la terre ferme';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.noter_terre(1, 'landRank', 0);
    raise exception 'ECHEC : un joueur note une mesure sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.statistiques_terre('00000000-0000-4000-8000-00000000000a', 1);
    raise exception 'ECHEC : un joueur lit les mesures sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
end;
$$;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
do $$
begin
  begin
    perform count(*) from public.mesures_terre;
    raise exception 'ECHEC : un visiteur lit la table des mesures de la terre ferme';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.noter_terre(1, 'landRank', 0);
    raise exception 'ECHEC : un visiteur note une mesure de la terre ferme';
  exception when insufficient_privilege then null;
  end;
end;
$$;

-- Le plan (règle B-12) : les mesures d'une saison se lisent par la clé.
reset role;
insert into public.mesures_terre (saison, mesure, nombre, quantite)
select z.id, m.nom, 1, 0
from public.saisons z,
  (values ('landRank'), ('landRank:nucleus'), ('gather:eruption'), ('gather:bloom:zone')) m (nom)
on conflict do nothing;
analyze public.mesures_terre;
set local enable_seqscan = off;
do $$
declare
  s bigint;
begin
  select m.saison into strict s from public.mesures_terre m limit 1;
  perform pg_temp.plan_par_index(format(
    'select m.mesure, m.nombre, m.quantite from public.mesures_terre m where m.saison = %s', s),
    'mesures_terre', 'mesures_terre_pkey');
  -- La purge des saisons plus anciennes, recopiée de `noter_terre`.
  perform pg_temp.plan_par_index(format(
    'select v.saison, v.mesure from public.mesures_terre v where v.saison in ('
    'select z.id from public.saisons z where z.debut < '
    '(select c.debut from public.saisons c where c.id = %s)) '
    'order by v.saison, v.mesure limit 100', s),
    'mesures_terre', 'mesures_terre_pkey');
end;
$$;
set local enable_seqscan = on;
delete from public.mesures_terre;

-- 8 terdecies bis. La mesure des héros (C-17 ; ADR 0135) : chaque mesure ajoute un au nombre
-- et sa quantité au total ; un nom mal formé ou une quantité négative sont refusés sans rien
-- écrire ; un gardien seul lit les totaux, sans identifiant de joueur ; chaque mesure notée
-- purge, 100 lignes au plus, les lignes des saisons plus anciennes, sans toucher à la sienne ni
-- aux plus récentes ; les lignes partent aussi avec leur saison ; personne ne les lit ni ne les
-- écrit sans le serveur.
reset role;
do $$
declare
  alice constant uuid := '00000000-0000-4000-8000-00000000000a';
  bob constant uuid := '00000000-0000-4000-8000-00000000000b';
  s_ancienne bigint;
  s_test bigint;
  s_recente bigint;
  mesures jsonb;
  lignes integer;
begin
  insert into public.saisons (debut, graine) values ('2002-10-01', 11) returning id into s_ancienne;
  insert into public.saisons (debut, graine) values ('2002-11-01', 12) returning id into s_test;
  insert into public.saisons (debut, graine) values ('2002-12-01', 13) returning id into s_recente;
  insert into public.gardiens (joueur) values (alice) on conflict do nothing;
  delete from public.gardiens where joueur = bob;
  mesures := public.statistiques_heros(alice, s_test);
  if mesures <> '{}'::jsonb then
    raise exception 'ECHEC : une saison sans mesure ne rend pas un objet vide : %', mesures;
  end if;
  -- 150 lignes d'une saison plus ancienne, 1 d'une saison plus récente.
  insert into public.mesures_heros (saison, mesure, nombre, quantite)
  select s_ancienne, 'm' || translate(i::text, '0123456789', 'abcdefghij'), 1, 0
  from generate_series(1, 150) i;
  insert into public.mesures_heros (saison, mesure, nombre, quantite)
  values (s_recente, 'hero:placed', 9, 0);

  -- Chaque appel et sa vérification sont deux instructions : dans une seule, la lecture des
  -- tables verrait l'état d'avant l'appel.
  perform public.noter_heros(s_test, 'hero:common', 0);
  select count(*) into lignes from public.mesures_heros m where m.saison = s_ancienne;
  if lignes <> 50 then
    raise exception 'ECHEC : la purge des saisons anciennes n''est pas bornée à 100 lignes : %',
      lignes;
  end if;
  perform public.noter_heros(s_test, 'hero:placed', 0);
  select count(*) into lignes from public.mesures_heros m where m.saison = s_ancienne;
  if lignes <> 0 then
    raise exception 'ECHEC : les mesures d''une saison ancienne restent : %', lignes;
  end if;
  perform public.noter_heros(s_test, 'hero:mythic', 0);
  perform public.noter_heros(s_test, 'hero:common', 0);
  perform public.noter_heros(s_test, 'amber:earned', 120000000);
  perform public.noter_heros(s_test, 'amber:earned', 60000000);
  perform public.noter_heros(s_test, 'chests:opened', 7);
  mesures := public.statistiques_heros(alice, s_test);
  if mesures <> '{"hero:placed": {"nombre": 1, "quantite": 0},
      "hero:common": {"nombre": 2, "quantite": 0},
      "hero:mythic": {"nombre": 1, "quantite": 0},
      "amber:earned": {"nombre": 2, "quantite": 180000000},
      "chests:opened": {"nombre": 1, "quantite": 7}}'::jsonb then
    raise exception 'ECHEC : mesures de la saison en cours fausses ou purgées : %', mesures;
  end if;
  if mesures::text like '%00000000-0000-4000-8000%' then
    raise exception 'ECHEC : les mesures des héros laissent sortir un identifiant';
  end if;
  mesures := public.statistiques_heros(alice, s_recente);
  if mesures <> '{"hero:placed": {"nombre": 9, "quantite": 0}}'::jsonb then
    raise exception 'ECHEC : la purge touche une saison plus récente : %', mesures;
  end if;
  mesures := public.statistiques_heros(bob, s_test);
  if mesures is not null then
    raise exception 'ECHEC : un compte qui n''est pas gardien lit les mesures des héros';
  end if;

  begin
    perform public.noter_heros(s_test, 'pas une mesure', 0);
    raise exception 'ECHEC : un nom de mesure mal formé est noté';
  exception when raise_exception then
    if sqlerrm <> 'mesure' then
      raise;
    end if;
  end;
  begin
    perform public.noter_heros(s_test, 'amber:earned', -1);
    raise exception 'ECHEC : une quantité négative est notée';
  exception when raise_exception then
    if sqlerrm <> 'quantite' then
      raise;
    end if;
  end;
  mesures := public.statistiques_heros(alice, s_test);
  if mesures -> 'amber:earned' <> '{"nombre": 2, "quantite": 180000000}'::jsonb then
    raise exception 'ECHEC : un refus écrit quand même : %', mesures;
  end if;

  delete from public.saisons z where z.id = s_test;
  select count(*) into lignes from public.mesures_heros m where m.saison = s_test;
  if lignes <> 0 then
    raise exception 'ECHEC : les mesures des héros ne partent pas avec leur saison';
  end if;
  select count(*) into lignes from public.mesures_heros m where m.saison = s_recente;
  if lignes <> 1 then
    raise exception 'ECHEC : les mesures d''une autre saison sont touchées';
  end if;
  delete from public.saisons z where z.id in (s_ancienne, s_recente);
end;
$$;

-- Ni un joueur ni un visiteur ne lit les mesures ou n'appelle ces fonctions sans le serveur.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}';
do $$
begin
  begin
    perform count(*) from public.mesures_heros;
    raise exception 'ECHEC : un joueur lit la table des mesures des héros';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.noter_heros(1, 'hero:placed', 0);
    raise exception 'ECHEC : un joueur note une mesure sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.statistiques_heros('00000000-0000-4000-8000-00000000000a', 1);
    raise exception 'ECHEC : un joueur lit les mesures sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
end;
$$;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
do $$
begin
  begin
    perform count(*) from public.mesures_heros;
    raise exception 'ECHEC : un visiteur lit la table des mesures des héros';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.noter_heros(1, 'hero:placed', 0);
    raise exception 'ECHEC : un visiteur note une mesure des héros';
  exception when insufficient_privilege then null;
  end;
end;
$$;

-- Le plan (règle B-12) : les mesures d'une saison se lisent par la clé.
reset role;
insert into public.mesures_heros (saison, mesure, nombre, quantite)
select z.id, m.nom, 1, 0
from public.saisons z,
  (values ('hero:placed'), ('hero:common'), ('amber:earned'), ('chests:opened')) m (nom)
on conflict do nothing;
analyze public.mesures_heros;
set local enable_seqscan = off;
do $$
declare
  s bigint;
begin
  select m.saison into strict s from public.mesures_heros m limit 1;
  perform pg_temp.plan_par_index(format(
    'select m.mesure, m.nombre, m.quantite from public.mesures_heros m where m.saison = %s', s),
    'mesures_heros', 'mesures_heros_pkey');
  -- La purge des saisons plus anciennes, recopiée de `noter_heros`.
  perform pg_temp.plan_par_index(format(
    'select v.saison, v.mesure from public.mesures_heros v where v.saison in ('
    'select z.id from public.saisons z where z.debut < '
    '(select c.debut from public.saisons c where c.id = %s)) '
    'order by v.saison, v.mesure limit 100', s),
    'mesures_heros', 'mesures_heros_pkey');
end;
$$;
set local enable_seqscan = on;
delete from public.mesures_heros;

-- 8 terdecies bis bis. La mesure des héros en un seul appel (B-12 ; migration
-- 20261221000001) : un lot ajoute chaque mesure comme `noter_heros` ; un lot mal formé (nom,
-- quantité, plus de 40 mesures) n'écrit rien ; une seule purge bornée à 100 lignes des saisons
-- plus anciennes ; personne ne l'appelle sans le serveur.
reset role;
do $$
declare
  alice constant uuid := '00000000-0000-4000-8000-00000000000a';
  s_ancienne bigint;
  s_test bigint;
  mesures jsonb;
  lignes integer;
begin
  insert into public.saisons (debut, graine) values ('2003-10-01', 21) returning id into s_ancienne;
  insert into public.saisons (debut, graine) values ('2003-11-01', 22) returning id into s_test;
  insert into public.gardiens (joueur) values (alice) on conflict do nothing;
  insert into public.mesures_heros (saison, mesure, nombre, quantite)
  select s_ancienne, 'm' || translate(i::text, '0123456789', 'abcdefghij'), 1, 0
  from generate_series(1, 150) i;

  perform public.noter_heros_lot(
    s_test, '{"chests:opened": 10, "rank:standard": 7, "rank:rare": 3, "boosts:chests": 14}'
  );
  select count(*) into lignes from public.mesures_heros m where m.saison = s_ancienne;
  if lignes <> 50 then
    raise exception 'ECHEC : la purge d''un lot n''est pas faite une fois, bornée à 100 lignes : %',
      lignes;
  end if;
  perform public.noter_heros_lot(s_test, '{"chests:opened": 1, "hero:common": 1}');
  mesures := public.statistiques_heros(alice, s_test);
  if mesures <> '{"chests:opened": {"nombre": 2, "quantite": 11},
      "rank:standard": {"nombre": 1, "quantite": 7},
      "rank:rare": {"nombre": 1, "quantite": 3},
      "boosts:chests": {"nombre": 1, "quantite": 14},
      "hero:common": {"nombre": 1, "quantite": 1}}'::jsonb then
    raise exception 'ECHEC : un lot de mesures des héros mal compté : %', mesures;
  end if;

  begin
    perform public.noter_heros_lot(s_test, '{"hero:rare": 1, "pas une mesure": 1}');
    raise exception 'ECHEC : un lot avec un nom mal formé est noté';
  exception when raise_exception then
    if sqlerrm <> 'mesure' then
      raise;
    end if;
  end;
  begin
    perform public.noter_heros_lot(s_test, '{"hero:rare": 1, "amber:earned": 1.5}');
    raise exception 'ECHEC : un lot avec une quantité non entière est noté';
  exception when raise_exception then
    if sqlerrm <> 'quantite' then
      raise;
    end if;
  end;
  begin
    perform public.noter_heros_lot(s_test, '{"hero:rare": 1, "amber:earned": -1}');
    raise exception 'ECHEC : un lot avec une quantité négative est noté';
  exception when raise_exception then
    if sqlerrm <> 'quantite' then
      raise;
    end if;
  end;
  begin
    perform public.noter_heros_lot(s_test, (
      select jsonb_object_agg('m:' || translate(i::text, '0123456789', 'abcdefghij'), 1)
      from generate_series(1, 41) i
    ));
    raise exception 'ECHEC : un lot de plus de 40 mesures est noté';
  exception when raise_exception then
    if sqlerrm <> 'mesures' then
      raise;
    end if;
  end;
  begin
    perform public.noter_heros_lot(s_test, '[1]');
    raise exception 'ECHEC : un lot qui n''est pas un objet est noté';
  exception when raise_exception then
    if sqlerrm <> 'mesures' then
      raise;
    end if;
  end;
  mesures := public.statistiques_heros(alice, s_test);
  if mesures ? 'hero:rare' then
    raise exception 'ECHEC : un lot refusé écrit quand même : %', mesures;
  end if;
  delete from public.saisons z where z.id in (s_ancienne, s_test);
end;
$$;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}';
do $$
begin
  begin
    perform public.noter_heros_lot(1, '{"hero:placed": 1}');
    raise exception 'ECHEC : un joueur note un lot de mesures sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
end;
$$;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
do $$
begin
  begin
    perform public.noter_heros_lot(1, '{"hero:placed": 1}');
    raise exception 'ECHEC : un visiteur note un lot de mesures des héros';
  exception when insufficient_privilege then null;
  end;
end;
$$;
reset role;

-- 8 terdecies ter. La mesure de la réserve de départ (C-17 ; ADR 0141) : chaque mesure ajoute
-- un au nombre et sa quantité au total ; un nom mal formé ou une quantité négative sont refusés
-- sans rien écrire ; un gardien seul lit les totaux, sans identifiant de joueur ; chaque mesure
-- notée purge, 100 lignes au plus, les lignes des saisons plus anciennes, sans toucher à la
-- sienne ni aux plus récentes ; les lignes partent aussi avec leur saison ; personne ne les lit
-- ni ne les écrit sans le serveur.
reset role;
do $$
declare
  alice constant uuid := '00000000-0000-4000-8000-00000000000a';
  bob constant uuid := '00000000-0000-4000-8000-00000000000b';
  s_ancienne bigint;
  s_test bigint;
  s_recente bigint;
  mesures jsonb;
  lignes integer;
begin
  insert into public.saisons (debut, graine) values ('2002-10-01', 11) returning id into s_ancienne;
  insert into public.saisons (debut, graine) values ('2002-11-01', 12) returning id into s_test;
  insert into public.saisons (debut, graine) values ('2002-12-01', 13) returning id into s_recente;
  insert into public.gardiens (joueur) values (alice) on conflict do nothing;
  delete from public.gardiens where joueur = bob;
  mesures := public.statistiques_reserve(alice, s_test);
  if mesures <> '{}'::jsonb then
    raise exception 'ECHEC : une saison sans mesure ne rend pas un objet vide : %', mesures;
  end if;
  -- 150 lignes d'une saison plus ancienne, 1 d'une saison plus récente.
  insert into public.mesures_reserve (saison, mesure, nombre, quantite)
  select s_ancienne, 'm' || translate(i::text, '0123456789', 'abcdefghij'), 1, 0
  from generate_series(1, 150) i;
  insert into public.mesures_reserve (saison, mesure, nombre, quantite)
  values (s_recente, 'early:returns', 9, 0);

  -- Chaque appel et sa vérification sont deux instructions : dans une seule, la lecture des
  -- tables verrait l'état d'avant l'appel.
  perform public.noter_reserve(s_test, 'early:returns', 0);
  select count(*) into lignes from public.mesures_reserve m where m.saison = s_ancienne;
  if lignes <> 50 then
    raise exception 'ECHEC : la purge des saisons anciennes n''est pas bornée à 100 lignes : %',
      lignes;
  end if;
  perform public.noter_reserve(s_test, 'early:returns', 0);
  select count(*) into lignes from public.mesures_reserve m where m.saison = s_ancienne;
  if lignes <> 0 then
    raise exception 'ECHEC : les mesures d''une saison ancienne restent : %', lignes;
  end if;
  perform public.noter_reserve(s_test, 'early:above', 1);
  perform public.noter_reserve(s_test, 'early:above', 2);
  perform public.noter_reserve(s_test, 'dayEleven:returns', 0);
  perform public.noter_reserve(s_test, 'dayEleven:above', 1);
  mesures := public.statistiques_reserve(alice, s_test);
  if mesures <> '{"early:returns": {"nombre": 2, "quantite": 0},
      "early:above": {"nombre": 2, "quantite": 3},
      "dayEleven:returns": {"nombre": 1, "quantite": 0},
      "dayEleven:above": {"nombre": 1, "quantite": 1}}'::jsonb then
    raise exception 'ECHEC : mesures de la saison en cours fausses ou purgées : %', mesures;
  end if;
  if mesures::text like '%00000000-0000-4000-8000%' then
    raise exception 'ECHEC : les mesures de la réserve laissent sortir un identifiant';
  end if;
  mesures := public.statistiques_reserve(alice, s_recente);
  if mesures <> '{"early:returns": {"nombre": 9, "quantite": 0}}'::jsonb then
    raise exception 'ECHEC : la purge touche une saison plus récente : %', mesures;
  end if;
  mesures := public.statistiques_reserve(bob, s_test);
  if mesures is not null then
    raise exception 'ECHEC : un compte qui n''est pas gardien lit les mesures de la réserve';
  end if;

  begin
    perform public.noter_reserve(s_test, 'pas une mesure', 0);
    raise exception 'ECHEC : un nom de mesure mal formé est noté';
  exception when raise_exception then
    if sqlerrm <> 'mesure' then
      raise;
    end if;
  end;
  begin
    perform public.noter_reserve(s_test, 'early:above', -1);
    raise exception 'ECHEC : une quantité négative est notée';
  exception when raise_exception then
    if sqlerrm <> 'quantite' then
      raise;
    end if;
  end;
  mesures := public.statistiques_reserve(alice, s_test);
  if mesures -> 'early:above' <> '{"nombre": 2, "quantite": 3}'::jsonb then
    raise exception 'ECHEC : un refus écrit quand même : %', mesures;
  end if;

  delete from public.saisons z where z.id = s_test;
  select count(*) into lignes from public.mesures_reserve m where m.saison = s_test;
  if lignes <> 0 then
    raise exception 'ECHEC : les mesures de la réserve ne partent pas avec leur saison';
  end if;
  select count(*) into lignes from public.mesures_reserve m where m.saison = s_recente;
  if lignes <> 1 then
    raise exception 'ECHEC : les mesures d''une autre saison sont touchées';
  end if;
  delete from public.saisons z where z.id in (s_ancienne, s_recente);
end;
$$;

-- Ni un joueur ni un visiteur ne lit les mesures ou n'appelle ces fonctions sans le serveur.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}';
do $$
begin
  begin
    perform count(*) from public.mesures_reserve;
    raise exception 'ECHEC : un joueur lit la table des mesures de la réserve';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.noter_reserve(1, 'early:returns', 0);
    raise exception 'ECHEC : un joueur note une mesure de la réserve sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.statistiques_reserve('00000000-0000-4000-8000-00000000000a', 1);
    raise exception 'ECHEC : un joueur lit les mesures de la réserve sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
end;
$$;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
do $$
begin
  begin
    perform count(*) from public.mesures_reserve;
    raise exception 'ECHEC : un visiteur lit la table des mesures de la réserve';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.noter_reserve(1, 'early:returns', 0);
    raise exception 'ECHEC : un visiteur note une mesure de la réserve';
  exception when insufficient_privilege then null;
  end;
end;
$$;

-- Le plan (règle B-12) : les mesures d'une saison se lisent par la clé.
reset role;
insert into public.mesures_reserve (saison, mesure, nombre, quantite)
select z.id, m.nom, 1, 0
from public.saisons z,
  (values ('early:returns'), ('early:above'), ('dayEleven:returns'), ('dayEleven:above')) m (nom)
on conflict do nothing;
analyze public.mesures_reserve;
set local enable_seqscan = off;
do $$
declare
  s bigint;
begin
  select m.saison into strict s from public.mesures_reserve m limit 1;
  perform pg_temp.plan_par_index(format(
    'select m.mesure, m.nombre, m.quantite from public.mesures_reserve m where m.saison = %s', s),
    'mesures_reserve', 'mesures_reserve_pkey');
  -- La purge des saisons plus anciennes, recopiée de `noter_reserve`.
  perform pg_temp.plan_par_index(format(
    'select v.saison, v.mesure from public.mesures_reserve v where v.saison in ('
    'select z.id from public.saisons z where z.debut < '
    '(select c.debut from public.saisons c where c.id = %s)) '
    'order by v.saison, v.mesure limit 100', s),
    'mesures_reserve', 'mesures_reserve_pkey');
end;
$$;
set local enable_seqscan = on;
delete from public.mesures_reserve;

-- 8 quaterdecies. Le déménagement vers la nouvelle adresse (ADR 0132) : un code est pris OU
-- repris, jamais les deux ; seul l'appareil attendu le prend ; une vraie partie n'est jamais
-- écrasée ; une partie partie le reste ; seul le serveur y touche.
reset role;
insert into auth.users (id, is_anonymous) values
  ('00000000-0000-4000-8000-0000000e2701', true),
  ('00000000-0000-4000-8000-0000000e2702', true),
  ('00000000-0000-4000-8000-0000000e2703', true),
  ('00000000-0000-4000-8000-0000000e2704', false),
  ('00000000-0000-4000-8000-0000000e2705', true);

do $$
declare
  ancien constant uuid := '00000000-0000-4000-8000-0000000e2701';
  neuf constant uuid := '00000000-0000-4000-8000-0000000e2702';
  joue constant uuid := '00000000-0000-4000-8000-0000000e2703';
  mail constant uuid := '00000000-0000-4000-8000-0000000e2704';
  vierge constant uuid := '00000000-0000-4000-8000-0000000e2705';
  t constant bigint := 1800000000000;
  un_jour constant bigint := 86400000;
  ici constant text := repeat('A', 43);
  ailleurs constant text := repeat('B', 43);
  a constant text := repeat('a', 64);
  b constant text := repeat('b', 64);
  c constant text := repeat('c', 64);
  d constant text := repeat('d', 64);
  e constant text := repeat('e', 64);
  saison bigint;
  rendu jsonb;
begin
  select id into strict saison from public.saisons order by debut desc limit 1;
  perform public.enregistrer(joue, saison, 0, '{"counters":{"harvests":3}}', null, null);
  perform public.enregistrer(vierge, saison, 0, '{"counters":{"harvests":0}}', null, null);
  delete from public.stats_demenagements;

  -- Pris par un visiteur neuf, sur l'appareil attendu : la session sort ; un autre appareil,
  -- avec le même code (un lien piégé), n'obtient rien et ne change rien.
  -- Un autre appareil avec le code (un lien piégé, ou l'ancienne adresse qui relaie sa question,
  -- son jeton refusé) : rien n'est pris ni donné, et le code en cours est annulé sous le verrou
  -- (règle F-06). Plus personne ne le prend ; l'ancienne adresse garde sa partie.
  perform public.donner_demenagement(ancien, repeat('7', 64), ici, 'SECRET-7', t, 300000);
  if public.prendre_demenagement(repeat('7', 64), ailleurs, neuf, t + 500)
    <> '{"etat":"annule"}'::jsonb then
    raise exception 'ECHEC : un code en cours, demandé sans le secret de son appareil, n''est pas annulé';
  end if;
  if (select etat <> 'annule' or secret <> '' or pris_par is not null
      from public.demenagements where empreinte = repeat('7', 64)) then
    raise exception 'ECHEC : un appareil étranger prend un code, ou le laisse en attente';
  end if;
  if public.prendre_demenagement(repeat('7', 64), ici, neuf, t + 600) <> '{"etat":"annule"}'::jsonb then
    raise exception 'ECHEC : un code annulé sans le secret est encore pris par son appareil';
  end if;
  if public.reprendre_demenagement(repeat('7', 64), ancien, t + 700) <> 'garde' then
    raise exception 'ECHEC : un code annulé sans le secret ne laisse pas sa partie à l''ancienne adresse';
  end if;
  perform public.donner_demenagement(ancien, a, ici, 'SECRET-A', t, 300000);
  if public.reprendre_demenagement(a, ancien, t + 1) <> 'attente' then
    raise exception 'ECHEC : un déménagement en cours n''est pas dit en attente';
  end if;
  rendu := public.prendre_demenagement(a, ici, neuf, t + 1000);
  if rendu <> '{"etat":"parti","secret":"SECRET-A"}'::jsonb then
    raise exception 'ECHEC : la nouvelle adresse ne reçoit pas la session : %', rendu;
  end if;
  -- La réponse s'est perdue ; la page est rechargée six minutes plus tard : la même réponse.
  if public.prendre_demenagement(a, ici, neuf, t + 360000) <> rendu then
    raise exception 'ECHEC : une réponse perdue ne peut plus être redemandée après le code';
  end if;
  if public.prendre_demenagement(a, ici, vierge, t + 2000) <> '{"etat":"deja"}'::jsonb then
    raise exception 'ECHEC : un code pris sert une deuxième fois';
  end if;
  if public.reprendre_demenagement(a, ancien, t + 3000) <> 'parti' then
    raise exception 'ECHEC : l''ancienne adresse reprend une session déjà partie';
  end if;
  if public.prendre_demenagement(a, ici, ancien, t + 3000) <> '{"etat":"meme"}'::jsonb then
    raise exception 'ECHEC : l''appareil qui a déjà la session la reçoit encore';
  end if;
  if public.prendre_demenagement(a, ici, neuf, t + un_jour) <> '{"etat":"deja"}'::jsonb then
    raise exception 'ECHEC : la session se redonne plus d''un jour après';
  end if;
  if (select jsonb_build_object('donne', 2, 'parti', 1)) <> public.lire_stats_demenagements('2000-01-01') then
    raise exception 'ECHEC : la mesure des déménagements est fausse : %',
      public.lire_stats_demenagements('2000-01-01');
  end if;

  -- Périmé : annulé pour de bon, le secret effacé, et l'ancienne adresse garde sa partie.
  perform public.donner_demenagement(ancien, b, ici, 'SECRET-B', t, 300000);
  if public.prendre_demenagement(b, ici, neuf, t + 300000) <> '{"etat":"expire"}'::jsonb then
    raise exception 'ECHEC : un code périmé est pris';
  end if;
  if (select secret from public.demenagements where empreinte = b) <> '' then
    raise exception 'ECHEC : le secret d''un code périmé est gardé';
  end if;
  if public.prendre_demenagement(b, ici, neuf, t) <> '{"etat":"annule"}'::jsonb then
    raise exception 'ECHEC : un code annulé est pris';
  end if;
  if public.reprendre_demenagement(b, ancien, t + 300001) <> 'garde' then
    raise exception 'ECHEC : l''ancienne adresse ne garde pas une partie jamais partie';
  end if;

  -- Repris après sa fin : annulé pour de bon, plus personne ne le prend, même si sa fin bougeait.
  perform public.donner_demenagement(ancien, c, ici, 'SECRET-C', t, 300000);
  update public.demenagements set expire = t where empreinte = c;
  if public.reprendre_demenagement(c, ancien, t + 1) <> 'garde' then
    raise exception 'ECHEC : un code périmé n''est pas repris';
  end if;
  update public.demenagements set expire = t + 300000 where empreinte = c;
  if public.prendre_demenagement(c, ici, neuf, t + 2) <> '{"etat":"annule"}'::jsonb then
    raise exception 'ECHEC : un code repris est encore pris';
  end if;
  if public.reprendre_demenagement(c, neuf, t + 2) <> 'inconnu' then
    raise exception 'ECHEC : un joueur reprend le code d''un autre';
  end if;

  -- Une vraie partie (une récolte, ou un courriel) n'est jamais écrasée : conflit, code annulé.
  perform public.donner_demenagement(ancien, d, ici, 'SECRET-D', t, 300000);
  if public.prendre_demenagement(d, ici, joue, t + 1) <> '{"etat":"conflit"}'::jsonb then
    raise exception 'ECHEC : une partie déjà jouée laisse sa place';
  end if;
  if public.reprendre_demenagement(d, ancien, t + 2) <> 'garde' then
    raise exception 'ECHEC : après un conflit, l''ancienne adresse ne garde pas sa partie';
  end if;
  perform public.donner_demenagement(ancien, e, ici, 'SECRET-E', t, 300000);
  if public.prendre_demenagement(e, ici, mail, t + 1) <> '{"etat":"conflit"}'::jsonb then
    raise exception 'ECHEC : un compte lié à un courriel laisse sa place';
  end if;
  if public.lire_stats_demenagements('2000-01-01')
    <> '{"donne":6,"parti":1,"perime":2,"conflit":2}'::jsonb then
    raise exception 'ECHEC : la mesure des échecs est fausse : %',
      public.lire_stats_demenagements('2000-01-01');
  end if;

  -- Sans le secret de l'appareil (l'ancienne adresse, son jeton expiré, renvoie son code par la
  -- nouvelle) : rien n'est pris ni donné, seule la fin du code est dite (règle F-06).
  if public.prendre_demenagement(a, ailleurs, vierge, t + 4000) <> '{"etat":"deja"}'::jsonb then
    raise exception 'ECHEC : sans le secret de l''appareil, un code pris n''est pas dit pris';
  end if;
  if public.prendre_demenagement(d, ailleurs, vierge, t + 4000) <> '{"etat":"annule"}'::jsonb then
    raise exception 'ECHEC : sans le secret de l''appareil, un code annulé n''est pas dit annulé';
  end if;
  perform public.donner_demenagement(neuf, repeat('6', 64), ici, 'SECRET-F', t, 300000);
  if public.prendre_demenagement(repeat('6', 64), ailleurs, vierge, t + 300000)
    <> '{"etat":"expire"}'::jsonb then
    raise exception 'ECHEC : sans le secret de l''appareil, un code périmé n''est pas dit périmé';
  end if;
  if (select etat <> 'annule' or secret <> '' or pris_par is not null
      from public.demenagements where empreinte = repeat('6', 64)) then
    raise exception 'ECHEC : un code périmé, demandé sans le secret, n''est pas annulé pour de bon';
  end if;
  if public.lire_stats_demenagements('2000-01-01')
    <> '{"donne":7,"parti":1,"perime":3,"conflit":2}'::jsonb then
    raise exception 'ECHEC : un code périmé demandé sans le secret n''est pas compté : %',
      public.lire_stats_demenagements('2000-01-01');
  end if;

  -- Une partie vierge (rien de récolté) laisse sa place ; le même compte n'a rien à faire.
  delete from public.demenagements;
  perform public.donner_demenagement(ancien, a, ici, 'SECRET-A', t, 300000);
  if public.prendre_demenagement(a, ici, vierge, t + 1) <> '{"etat":"parti","secret":"SECRET-A"}'::jsonb then
    raise exception 'ECHEC : une partie vierge ne laisse pas sa place';
  end if;
  perform public.donner_demenagement(ancien, b, ici, 'SECRET-B', t, 300000);
  if public.prendre_demenagement(b, ici, ancien, t + 1) <> '{"etat":"meme"}'::jsonb then
    raise exception 'ECHEC : le même compte des deux côtés n''est pas reconnu';
  end if;
  if public.prendre_demenagement(repeat('f', 64), ici, neuf, t) <> '{"etat":"inconnu"}'::jsonb then
    raise exception 'ECHEC : un code inconnu n''est pas dit inconnu';
  end if;

  -- Un nouveau code annule le précédent encore en attente.
  perform public.donner_demenagement(ancien, c, ici, 'SECRET-C', t, 300000);
  perform public.donner_demenagement(ancien, d, ici, 'SECRET-D', t + 1, 300000);
  if (select etat from public.demenagements where empreinte = c) <> 'annule' then
    raise exception 'ECHEC : deux déménagements du même joueur attendent en même temps';
  end if;

  -- Des entrées hors des bornes sont refusées sans rien écrire.
  begin
    perform public.donner_demenagement(ancien, 'pas-une-empreinte', ici, 'S', t, 300000);
    raise exception 'ECHEC : une empreinte mal formée est acceptée';
  exception when raise_exception then
    if sqlerrm <> 'empreinte' then raise; end if;
  end;
  begin
    perform public.donner_demenagement(ancien, e, 'court', 'S', t, 300000);
    raise exception 'ECHEC : une empreinte d''appareil mal formée est acceptée';
  exception when raise_exception then
    if sqlerrm <> 'appareil' then raise; end if;
  end;
  begin
    perform public.donner_demenagement(ancien, e, ici, 'S', t, 3600001);
    raise exception 'ECHEC : un code de plus d''une heure est accepté';
  exception when raise_exception then
    if sqlerrm <> 'duree' then raise; end if;
  end;

  -- Purge (règle B-13) : les lignes jamais prises de 30 jours partent, les lignes prises
  -- restent sans leur secret, les secrets de plus d'un jour sont vidés, la mesure d'un an part.
  delete from public.demenagements;
  insert into public.demenagements (empreinte, joueur, appareil, secret, cree, expire, etat, pris_par)
  values
    (a, ancien, ici, 'VIEUX', t - 31 * un_jour, t, 'parti', neuf),
    (b, ancien, ici, '', t - 31 * un_jour, t, 'annule', null),
    (c, ancien, ici, 'OUBLIE', t - 31 * un_jour, t - 31 * un_jour + 300000, 'attente', null),
    (d, ancien, ici, 'TIEDE', t - un_jour - 1, t - un_jour + 299999, 'parti', neuf),
    (e, ancien, ici, 'FRAIS', t - 1000, t + 299000, 'attente', null);
  insert into public.stats_demenagements (jour, issue, nombre) values ('2020-01-01', 'donne', 4);
  perform public.donner_demenagement(neuf, repeat('9', 64), ailleurs, 'NEUF', t, 300000);
  if (select secret from public.demenagements where empreinte = a) is distinct from '' then
    raise exception 'ECHEC : une partie partie n''est plus tracée, ou garde son secret';
  end if;
  if exists (select 1 from public.demenagements where empreinte in (b, c)) then
    raise exception 'ECHEC : un déménagement jamais pris de plus de 30 jours est gardé';
  end if;
  if public.reprendre_demenagement(c, ancien, t) <> 'inconnu' then
    raise exception 'ECHEC : un code jamais pris, effacé, n''est pas dit inconnu';
  end if;
  if public.reprendre_demenagement(a, ancien, t) <> 'parti' then
    raise exception 'ECHEC : une partie partie il y a 30 jours n''est plus dite partie';
  end if;
  if (select secret from public.demenagements where empreinte = d) <> '' then
    raise exception 'ECHEC : un secret de plus d''un jour est gardé';
  end if;
  if (select secret from public.demenagements where empreinte = e) <> 'FRAIS' then
    raise exception 'ECHEC : la purge touche un déménagement en cours';
  end if;
  if exists (select 1 from public.stats_demenagements where jour = '2020-01-01') then
    raise exception 'ECHEC : la mesure des déménagements de plus d''un an est gardée';
  end if;

  -- Le compte qui a pris un code s'en va : la ligne reste, sans lui ; l'ancien compte emporte
  -- les siennes (C-09).
  delete from auth.users where id = neuf;
  if (select pris_par from public.demenagements where empreinte = d) is not null then
    raise exception 'ECHEC : un compte supprimé reste nommé dans un déménagement';
  end if;
  delete from auth.users where id = ancien;
  if exists (select 1 from public.demenagements where joueur = ancien) then
    raise exception 'ECHEC : les déménagements d''un compte supprimé restent';
  end if;
  delete from public.demenagements;
  delete from public.stats_demenagements;
end;
$$;

insert into auth.users (id, is_anonymous)
select ('00000000-0000-4000-8000-0000000e27' || lpad(n::text, 2, '0'))::uuid, true
from generate_series(6, 16) n;

do $$
declare
  ancien constant uuid := '00000000-0000-4000-8000-0000000e2706';
  rejoue constant uuid := '00000000-0000-4000-8000-0000000e2712';
  trop_tard constant uuid := '00000000-0000-4000-8000-0000000e2713';
  sans_mesure constant uuid := '00000000-0000-4000-8000-0000000e2715';
  t constant bigint := 1800000000000;
  minuit constant bigint := 1800057600000;
  ici constant text := repeat('A', 43);
  a constant text := repeat('a', 64);
  b constant text := repeat('b', 64);
  c constant text := repeat('c', 64);
  d constant text := repeat('d', 64);
  e constant text := repeat('e', 64);
  v_saison bigint;
  cas record;
  rendu jsonb;
begin
  select z.id into strict v_saison from public.saisons z order by z.debut desc limit 1;
  perform public.enregistrer(l.joueur::uuid, v_saison, 0, '{"counters":{"harvests":0}}', null, null)
  from (values ('00000000-0000-4000-8000-0000000e2707'), ('00000000-0000-4000-8000-0000000e2708'))
    as l (joueur);
  insert into public.planches (joueur, saison, planche) values
    ('00000000-0000-4000-8000-0000000e2707', 1, '{}'),
    ('00000000-0000-4000-8000-0000000e2709', 1, '{}');
  insert into public.noms (joueur, nom, forme) values
    ('00000000-0000-4000-8000-0000000e2708', 'Essai garde un', 'essaigardeun'),
    ('00000000-0000-4000-8000-0000000e2710', 'Essai garde deux', 'essaigardedeux');
  insert into public.noms_precedents (joueur, nom, forme) values
    ('00000000-0000-4000-8000-0000000e2711', 'Essai garde trois', 'essaigardetrois');
  for cas in
    select l.* from (values
      (7, 'une planche et une partie sans récolte', 'conflit', 'garde'),
      (8, 'un nom et une partie sans récolte', 'conflit', 'garde'),
      (9, 'une planche et plus de partie', 'conflit', 'garde'),
      (10, 'un nom et plus de partie', 'conflit', 'garde'),
      (11, 'un nom quitté seulement', 'parti', 'parti')
    ) as l (n, compte, pris, repris)
    order by l.n
  loop
    perform public.donner_demenagement(ancien, lpad(cas.n::text, 64, '0'), ici, 'SECRET', t, 300000);
    rendu := public.prendre_demenagement(lpad(cas.n::text, 64, '0'), ici,
      ('00000000-0000-4000-8000-0000000e27' || lpad(cas.n::text, 2, '0'))::uuid, t + 1);
    if rendu ->> 'etat' <> cas.pris then
      raise exception 'ECHEC : un compte d''arrivée avec % : %, attendu %', cas.compte, rendu, cas.pris;
    end if;
    if public.reprendre_demenagement(lpad(cas.n::text, 64, '0'), ancien, t + 2) <> cas.repris then
      raise exception 'ECHEC : la partie n''est pas où la base la dit, face à %', cas.compte;
    end if;
  end loop;

  perform public.donner_demenagement(ancien, a, ici, 'SECRET-A', t, 300000);
  rendu := public.prendre_demenagement(a, ici, rejoue, t + 1);
  if rendu <> '{"etat":"parti","secret":"SECRET-A"}'::jsonb
    or public.prendre_demenagement(a, ici, rejoue, t + 2) <> rendu then
    raise exception 'ECHEC : un compte vide ne redemande plus la réponse perdue : %', rendu;
  end if;
  perform public.enregistrer(rejoue, v_saison, 0, '{"counters":{"harvests":1}}', null, null);
  if public.prendre_demenagement(a, ici, rejoue, t + 3) <> '{"etat":"conflit"}'::jsonb then
    raise exception 'ECHEC : une partie récoltée avant la réponse redemandée laisse sa place';
  end if;
  if (select etat <> 'annule' or secret <> '' or pris_par is not null
      from public.demenagements where empreinte = a) then
    raise exception 'ECHEC : le code redemandé trop tard n''est pas annulé pour de bon';
  end if;
  if public.reprendre_demenagement(a, ancien, t + 4) <> 'garde' then
    raise exception 'ECHEC : le code annulé à la demande suivante ne rend pas sa partie à l''ancienne adresse';
  end if;

  perform public.donner_demenagement(ancien, b, ici, 'SECRET-B', t, 300000);
  rendu := public.prendre_demenagement(b, ici, trop_tard, t + 1);
  if public.reprendre_demenagement(b, ancien, t + 2) <> 'parti' then
    raise exception 'ECHEC : l''ancienne adresse n''apprend pas que sa partie est partie';
  end if;
  insert into public.noms (joueur, nom, forme) values (trop_tard, 'Essai garde quatre', 'essaigardequatre');
  if public.prendre_demenagement(b, ici, trop_tard, t + 3) <> rendu then
    raise exception 'ECHEC : une partie que l''ancienne adresse a oubliée n''est plus donnée à personne';
  end if;
  if public.lire_stats_demenagements('2000-01-01')
    <> '{"donne":7,"parti":2,"conflit":5}'::jsonb then
    raise exception 'ECHEC : la mesure des comptes gardés est fausse : %',
      public.lire_stats_demenagements('2000-01-01');
  end if;

  for cas in
    select l.* from (values
      ('00000000-0000-4000-8000-0000000e2714'::uuid, c, minuit - 30000),
      ('00000000-0000-4000-8000-0000000e2716'::uuid, e, minuit + 60000)
    ) as l (arrivee, code, prise)
    order by l.prise
  loop
    perform public.donner_demenagement(ancien, cas.code, ici, 'SECRET-MINUIT', minuit - 60000, 300000);
    perform public.prendre_demenagement(cas.code, ici, cas.arrivee, cas.prise);
    perform public.enregistrer(cas.arrivee, v_saison, 0, '{"counters":{"harvests":1}}', null, null);
    perform public.prendre_demenagement(cas.code, ici, cas.arrivee, minuit + 60001);
  end loop;
  if (select jsonb_object_agg(l.jour || ' ' || l.issue, l.nombre) from public.stats_demenagements l)
    <> '{"2027-01-15 donne":9,"2027-01-15 parti":2,"2027-01-15 conflit":5,"2027-01-16 parti":0,"2027-01-16 conflit":2}'::jsonb then
    raise exception 'ECHEC : un départ annulé se retire d''un autre jour que celui de sa prise : %',
      (select jsonb_object_agg(l.jour || ' ' || l.issue, l.nombre) from public.stats_demenagements l);
  end if;

  perform public.donner_demenagement(ancien, d, ici, 'SECRET-D', t, 300000);
  perform public.prendre_demenagement(d, ici, sans_mesure, t + 1);
  update public.stats_demenagements set nombre = 0 where issue = 'parti';
  perform public.enregistrer(sans_mesure, v_saison, 0, '{"counters":{"harvests":1}}', null, null);
  if public.prendre_demenagement(d, ici, sans_mesure, t + 2) <> '{"etat":"conflit"}'::jsonb
    or exists (select 1 from public.stats_demenagements where issue = 'parti' and nombre <> 0) then
    raise exception 'ECHEC : un départ annulé fait passer la mesure sous zéro';
  end if;
  delete from public.demenagements;
  delete from public.stats_demenagements;
end;
$$;

savepoint avant_le_depart_su;
alter table public.demenagements drop column depart_su, drop column pris_le;
insert into public.demenagements (empreinte, joueur, appareil, secret, cree, expire, etat, pris_par)
values (repeat('c', 64), '00000000-0000-4000-8000-0000000e2706', repeat('A', 43), 'SECRET-C',
  1800000000000, 1800000300000, 'parti', '00000000-0000-4000-8000-0000000e2710');
insert into public.demenagements (empreinte, joueur, appareil, secret, cree, expire)
values (repeat('d', 64), '00000000-0000-4000-8000-0000000e2706', repeat('A', 43), 'SECRET-D',
  1800000000000, 1800000300000);
\ir ../migrations/20261231000000_garder_un_compte_nomme_ou_au_museum.sql
do $$
begin
  if public.prendre_demenagement(repeat('c', 64), repeat('A', 43),
      '00000000-0000-4000-8000-0000000e2710', 1800000000001)
    <> '{"etat":"parti","secret":"SECRET-C"}'::jsonb then
    raise exception 'ECHEC : un code pris avant la migration est annulé, sans savoir si sa partie est oubliée';
  end if;
  if public.prendre_demenagement(repeat('d', 64), repeat('A', 43),
      '00000000-0000-4000-8000-0000000e2711', 1800000000001)
    <> '{"etat":"parti","secret":"SECRET-D"}'::jsonb then
    raise exception 'ECHEC : un code en attente à la migration ne se prend plus';
  end if;
  insert into public.planches (joueur, saison, planche)
  values ('00000000-0000-4000-8000-0000000e2711', 1, '{}');
  if public.prendre_demenagement(repeat('d', 64), repeat('A', 43),
      '00000000-0000-4000-8000-0000000e2711', 1800000000002) <> '{"etat":"conflit"}'::jsonb then
    raise exception 'ECHEC : un code en attente à la migration échappe à la garde';
  end if;
end;
$$;
rollback to savepoint avant_le_depart_su;

delete from auth.users
where id between '00000000-0000-4000-8000-0000000e2706' and '00000000-0000-4000-8000-0000000e2716';

-- Ni un joueur ni un visiteur ne lit les tables ou n'appelle ces fonctions sans le serveur.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000e2702","role":"authenticated"}';
do $$
begin
  begin
    perform count(*) from public.demenagements;
    raise exception 'ECHEC : un joueur lit la table des déménagements';
  exception when insufficient_privilege then null;
  end;
  begin
    perform count(*) from public.stats_demenagements;
    raise exception 'ECHEC : un joueur lit la mesure des déménagements';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.prendre_demenagement(repeat('a', 64), repeat('A', 43),
      '00000000-0000-4000-8000-0000000e2702', 1);
    raise exception 'ECHEC : un joueur prend un déménagement sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.reprendre_demenagement(repeat('a', 64), '00000000-0000-4000-8000-0000000e2702', 1);
    raise exception 'ECHEC : un joueur reprend un déménagement sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.donner_demenagement('00000000-0000-4000-8000-0000000e2702', repeat('a', 64),
      repeat('A', 43), 'S', 1, 1);
    raise exception 'ECHEC : un joueur donne un déménagement sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.purger_demenagements(1);
    raise exception 'ECHEC : un joueur purge les déménagements';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.compter_demenagement(1, 'parti');
    raise exception 'ECHEC : un joueur fausse la mesure des déménagements';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.lire_stats_demenagements('2000-01-01');
    raise exception 'ECHEC : un joueur lit la mesure des déménagements sans passer par le serveur';
  exception when insufficient_privilege then null;
  end;
end;
$$;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
do $$
begin
  begin
    perform count(*) from public.demenagements;
    raise exception 'ECHEC : un visiteur lit la table des déménagements';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.prendre_demenagement(repeat('a', 64), repeat('A', 43),
      '00000000-0000-4000-8000-0000000e2702', 1);
    raise exception 'ECHEC : un visiteur prend un déménagement';
  exception when insufficient_privilege then null;
  end;
end;
$$;

-- Le plan (règle B-12) : un code se lit par sa clé ; chaque ménage de la purge lit au plus 100
-- lignes de son propre index, sans parcourir la table : sa peine ne grandit pas avec elle.
reset role;
insert into public.demenagements (empreinte, joueur, appareil, secret, cree, expire, etat)
select encode(sha256(convert_to(g::text, 'UTF8')), 'hex'), '00000000-0000-4000-8000-0000000e2703',
  repeat('A', 43), case when g % 2 = 0 then 'S' else '' end, g, g + 1,
  case when g % 3 = 0 then 'parti' else 'annule' end
from generate_series(1, 2000) g;
analyze public.demenagements;
set local enable_seqscan = off;
do $$
declare
  v_plan text;
  v_ligne text;
  v_menage record;
begin
  perform pg_temp.plan_par_index(format(
    'select d.etat from public.demenagements d where d.empreinte = %L', repeat('a', 64)),
    'demenagements', 'demenagements_pkey');
  -- Chaque ménage de la purge : par son index, arrêté à 100 lignes même quand plus de 600 sont
  -- à prendre, sans passer sur les lignes qui ne le concernent pas (les lignes vidées ou prises
  -- s'accumulent en tête d'un index qui les garderait, et chaque purge les relirait).
  for v_menage in
    select * from (values
      ('demenagements_jamais_pris', 'v.etat <> ''parti'''),
      ('demenagements_secrets', 'v.secret <> ''''')
    ) as m (index_attendu, condition)
  loop
    v_plan := '';
    for v_ligne in execute
      'explain (analyze, costs off, timing off, summary off) select v.empreinte '
      'from public.demenagements v where ' || v_menage.condition || ' and v.cree < 100000 '
      'order by v.cree limit 100'
    loop
      v_plan := v_plan || v_ligne || chr(10);
    end loop;
    if v_plan !~ ('Index Scan using ' || v_menage.index_attendu || '[^\n]*\(actual rows=100(\.0+)? ')
      or v_plan ~ 'Rows Removed by Filter' then
      raise exception 'ECHEC : la purge lit plus que sa borne par % (B-12). Plan : %',
        v_menage.index_attendu, v_plan;
    end if;
  end loop;
end;
$$;
set local enable_seqscan = on;
delete from public.demenagements;

insert into auth.users (id, is_anonymous, created_at) values
  ('00000000-0000-4000-8000-0000000e3701', true, now()),
  ('00000000-0000-4000-8000-0000000e3702', true, now()),
  ('00000000-0000-4000-8000-0000000e3703', true, now()),
  ('00000000-0000-4000-8000-0000000e3704', false, now());

do $$
declare
  navigateur constant uuid := '00000000-0000-4000-8000-0000000e3701';
  appli constant uuid := '00000000-0000-4000-8000-0000000e3702';
  joue constant uuid := '00000000-0000-4000-8000-0000000e3703';
  mail constant uuid := '00000000-0000-4000-8000-0000000e3704';
  t constant bigint := 1800000000000;
  un_jour constant bigint := 86400000;
  quart constant bigint := 900000;
  cle constant text := repeat('K', 87);
  autre_cle constant text := repeat('L', 87);
  sel constant text := repeat('S', 22);
  a constant text := repeat('a', 64);
  b constant text := repeat('b', 64);
  c constant text := repeat('c', 64);
  d constant text := repeat('d', 64);
  r1 constant text := repeat('1', 64);
  r2 constant text := repeat('2', 64);
  r3 constant text := repeat('3', 64);
  r4 constant text := repeat('4', 64);
  r5 constant text := repeat('5', 64);
  e constant text := repeat('e', 64);
  saison bigint;
  rendu jsonb;
begin
  select id into strict saison from public.saisons order by debut desc limit 1;
  perform public.enregistrer(joue, saison, 0, '{"counters":{"harvests":3}}', null, null);

  rendu := public.ouvrir_passage(appli, a, '47291836', cle, sel, t, quart);
  if rendu <> jsonb_build_object('etat', 'ouvert', 'code', '47291836', 'expire', t + quart) then
    raise exception 'ECHEC : le passage ne s''ouvre pas : %', rendu;
  end if;
  if public.ouvrir_passage(appli, a, '11111111', cle, sel, t + 1, quart) <> rendu then
    raise exception 'ECHEC : une réponse perdue à l''ouverture donne un autre code';
  end if;
  if public.ouvrir_passage(joue, b, '47291836', cle, sel, t, quart) <> '{"etat":"pris"}'::jsonb then
    raise exception 'ECHEC : deux applications montrent le même code en même temps';
  end if;
  if public.voir_passage('00000000', navigateur, t) <> '{"etat":"inconnu"}'::jsonb
    or public.voir_passage('47291836', appli, t) <> '{"etat":"meme"}'::jsonb
    or public.voir_passage('47291836', navigateur, t + quart) <> '{"etat":"perime"}'::jsonb
    or public.voir_passage('47291836', navigateur, t + 5)
      <> jsonb_build_object('etat', 'ouvert', 'cle', cle, 'sel', sel, 'cree', t) then
    raise exception 'ECHEC : un code tapé n''est pas reconnu pour ce qu''il est';
  end if;
  if public.attendre_passage(a, appli, false, false, t + 5)
    <> jsonb_build_object('etat', 'ouvert', 'code', '47291836', 'expire', t + quart) then
    raise exception 'ECHEC : l''application qui attend ne le sait pas';
  end if;
  if public.donner_passage('47291836', autre_cle, navigateur, r1, 'SECRET', t + 6, quart)
    ->> 'etat' <> 'perime' then
    raise exception 'ECHEC : la partie part, chiffrée pour une autre application';
  end if;
  rendu := public.donner_passage('47291836', cle, navigateur, r1, 'SECRET', t + 6, quart);
  if rendu <> jsonb_build_object('etat', 'donne', 'expire', t + 6 + quart)
    or public.donner_passage('47291836', cle, navigateur, r1, 'AUTRE', t + 7, quart) <> rendu
    or public.donner_passage('47291836', cle, navigateur, r1, 'AUTRE', t + 6 + quart, quart)
      ->> 'etat' <> 'perime'
    or public.donner_passage('47291836', cle, joue, r1, 'AUTRE', t + 7, quart)
      ->> 'etat' <> 'perime' then
    raise exception 'ECHEC : donner sa partie n''est pas rejouable, ou l''est par un autre';
  end if;
  if public.reprendre_passage(r1, false, t + 8) <> 'attente' then
    raise exception 'ECHEC : le navigateur ne sait pas que sa partie attend';
  end if;
  if public.attendre_passage(a, joue, false, false, t + 9) <> '{"etat":"inconnu"}'::jsonb then
    raise exception 'ECHEC : un autre compte prend la partie';
  end if;
  rendu := public.attendre_passage(a, appli, false, false, t + 9);
  if rendu <> '{"etat":"parti","secret":"SECRET","vide":true,"autre":false}'::jsonb then
    raise exception 'ECHEC : la partie n''arrive pas : %', rendu;
  end if;
  if public.attendre_passage(a, appli, false, false, t + 40 * un_jour) <> rendu then
    raise exception 'ECHEC : une réponse perdue, redemandée plus tard, perd la partie';
  end if;
  if public.attendre_passage(a, joue, false, false, t + 10)
    <> '{"etat":"parti","secret":"SECRET","vide":false,"autre":true}'::jsonb
    or public.attendre_passage(a, appli, false, true, t + 10) <> rendu then
    raise exception 'ECHEC : une partie déjà partie ne se redonne pas à qui en a la preuve';
  end if;
  if public.donner_passage('47291836', cle, navigateur, r1, 'AUTRE', t + 10, quart)
    <> '{"etat":"parti"}'::jsonb then
    raise exception 'ECHEC : un envoi rejoué ne dit pas que la partie est arrivée';
  end if;
  if public.reprendre_passage(r1, true, t + 10) <> 'parti' then
    raise exception 'ECHEC : une partie partie est aussi reprise par le navigateur';
  end if;

  perform public.ouvrir_passage(mail, repeat('9', 64), '99999999', cle, sel, t + 40 * un_jour, quart);
  if (select secret from public.passages where preuve = a) is distinct from 'SECRET' then
    raise exception 'ECHEC : la purge perd une partie que l''application n''a pas encore reçue';
  end if;
  perform public.finir_passage(a);
  if (select secret from public.passages where preuve = a) <> '' then
    raise exception 'ECHEC : le secret reste après l''arrivée';
  end if;
  if public.attendre_passage(a, appli, false, false, t + 11) <> '{"etat":"inconnu"}'::jsonb then
    raise exception 'ECHEC : une partie arrivée se redonne';
  end if;

  perform public.ouvrir_passage(joue, b, '22222222', cle, sel, t, quart);
  perform public.donner_passage('22222222', cle, navigateur, r2, 'SECRET-B', t + 1, quart);
  rendu := public.attendre_passage(b, joue, false, false, t + 2);
  if rendu ->> 'etat' <> 'choix' or rendu ->> 'de' <> navigateur::text or rendu ? 'secret'
    or jsonb_typeof(rendu -> 'debut_de') <> 'number' then
    raise exception 'ECHEC : l''application qui a joué ne choisit pas : %', rendu;
  end if;
  if public.reprendre_passage(r2, false, t + 3) <> 'attente' then
    raise exception 'ECHEC : la partie est partie avant le choix';
  end if;
  if public.attendre_passage(b, joue, true, false, t + 4)
    <> '{"etat":"parti","secret":"SECRET-B","vide":false,"autre":false}'::jsonb then
    raise exception 'ECHEC : le choix fait, la partie n''arrive pas, ou la partie jouée est dite vide';
  end if;
  if not exists (select 1 from public.etats_joueur where joueur = joue)
    or not exists (select 1 from auth.users where id = navigateur) then
    raise exception 'ECHEC : la base efface une partie d''elle-même';
  end if;

  delete from public.etats_joueur where joueur = joue;
  perform public.ouvrir_passage(joue, repeat('8', 64), '88888888', cle, sel, t, quart);
  perform public.donner_passage('88888888', cle, navigateur, repeat('7', 64), 'SECRET-8', t + 1, quart);
  if public.attendre_passage(repeat('8', 64), joue, false, false, t + 2) ->> 'etat' <> 'choix' then
    raise exception 'ECHEC : un compte d''avant la remise à zéro est dit vide, donc effacé sans demander';
  end if;

  insert into public.planches (joueur, saison, planche) values (appli, 1, '{}');
  perform public.ouvrir_passage(appli, repeat('5', 64), '77777777', cle, sel, t, quart);
  perform public.donner_passage('77777777', cle, navigateur, repeat('6', 64), 'SECRET-7', t + 1, quart);
  if public.attendre_passage(repeat('5', 64), appli, false, false, t + 2) ->> 'etat' <> 'choix' then
    raise exception 'ECHEC : un compte qui a des planches est dit vide, donc effacé sans demander';
  end if;
  delete from public.planches where joueur = appli;
  insert into public.noms (joueur, nom, forme) values (appli, 'Essai passage', 'essaipassage');
  rendu := public.attendre_passage(repeat('5', 64), appli, false, false, t + 2);
  if rendu ->> 'etat' <> 'choix' or rendu ->> 'nom_pour' is distinct from 'Essai passage'
    or rendu -> 'nom_de' <> 'null'::jsonb then
    raise exception 'ECHEC : un compte qui a un nom est dit vide, donc effacé sans demander';
  end if;
  delete from public.noms where joueur = appli;
  perform public.enregistrer(appli, saison, 0, '{"counters":{"harvests":0}}', null, null);
  insert into public.amities (petit, grand) values (appli, joue);
  if public.attendre_passage(repeat('5', 64), appli, false, false, t + 2) ->> 'etat' <> 'choix' then
    raise exception 'ECHEC : un compte qui a un ami est dit vide, donc effacé sans demander';
  end if;
  delete from public.amities where petit = appli and grand = joue;
  if public.attendre_passage(repeat('5', 64), appli, false, false, t + 2) ->> 'vide'
    is distinct from 'true' then
    raise exception 'ECHEC : un compte sans rien n''est pas dit vide';
  end if;

  perform public.ouvrir_passage(mail, c, '33333333', cle, sel, t, quart);
  perform public.donner_passage('33333333', cle, navigateur, r3, 'SECRET-C', t + 1, quart);
  if public.reprendre_passage(r3, false, t + 1 + quart) <> 'garde' then
    raise exception 'ECHEC : au bout du délai, la partie ne revient pas au navigateur';
  end if;
  if (select secret from public.passages where preuve = c) is distinct from '' then
    raise exception 'ECHEC : au bout du délai, le secret de la partie reste';
  end if;
  if public.attendre_passage(c, mail, true, false, t + 2) <> '{"etat":"perime"}'::jsonb then
    raise exception 'ECHEC : au bout du délai, la partie ne revient pas au navigateur seul';
  end if;

  perform public.ouvrir_passage(mail, d, '44444444', cle, sel, t, quart);
  if public.reprendre_passage(r4, true, t + 1) <> 'inconnu'
    or public.donner_passage('44444444', cle, navigateur, r4, 'TARD', t + 2, quart)
      ->> 'etat' <> 'perime' then
    raise exception 'ECHEC : gardée ici, la partie part quand l''envoi arrive en retard';
  end if;
  if public.voir_passage('44444444', navigateur, t + 3) ->> 'etat' <> 'ouvert' then
    raise exception 'ECHEC : un reçu inconnu annule le code d''une autre application';
  end if;
  if public.reprendre_passage(r4, true, t + 4) <> 'garde' then
    raise exception 'ECHEC : garder sa partie deux fois ne rend pas la même chose';
  end if;

  perform public.donner_passage('44444444', cle, navigateur, r5, 'SECRET-D', t + 5, quart);
  perform public.ouvrir_passage(mail, e, '45454545', cle, sel, t + 6, quart);
  if (select secret from public.passages where preuve = d) is distinct from '' then
    raise exception 'ECHEC : un nouveau code laisse la partie donnée au précédent';
  end if;
  if public.reprendre_passage(r5, false, t + 7) <> 'garde' then
    raise exception 'ECHEC : un nouveau code ne rend pas au navigateur la partie donnée au précédent';
  end if;

  delete from public.passages;
  perform public.ouvrir_passage(appli, a, '12121212', cle, sel, t, quart);
  if public.attendre_passage(a, appli, false, true, t + 1) <> '{"etat":"perime"}'::jsonb
    or public.attendre_passage(a, appli, true, false, t + 2) <> '{"etat":"perime"}'::jsonb
    or public.donner_passage('12121212', cle, navigateur, r1, 'TARD', t + 2, quart)
      ->> 'etat' <> 'perime' then
    raise exception 'ECHEC : un code fermé sert encore';
  end if;
  perform public.ouvrir_passage(appli, b, '23232323', cle, sel, t, quart);
  perform public.donner_passage('23232323', cle, navigateur, r2, 'DONNE', t + 1, quart);
  if public.attendre_passage(b, joue, false, true, t + 2) <> '{"etat":"perime"}'::jsonb then
    raise exception 'ECHEC : fermer un code donné ne le périme pas';
  end if;
  if (select secret from public.passages where preuve = b) is distinct from '' then
    raise exception 'ECHEC : fermer un code donné laisse le secret de la partie';
  end if;
  if public.attendre_passage(b, appli, true, false, t + 3) <> '{"etat":"perime"}'::jsonb
    or public.reprendre_passage(r2, false, t + 4) <> 'garde' then
    raise exception 'ECHEC : fermer un code donné ne rend pas la partie au navigateur';
  end if;
  if public.attendre_passage(c, appli, false, true, t + 2) <> '{"etat":"inconnu"}'::jsonb then
    raise exception 'ECHEC : fermer un code qui n''existe pas dit autre chose';
  end if;

  delete from public.passages;
  perform public.ouvrir_passage(appli, a, '55555555', cle, sel, t, quart);
  perform public.donner_passage('55555555', cle, navigateur, r1, 'UN', t + 1, quart);
  perform public.ouvrir_passage(mail, b, '66666666', cle, sel, t, quart);
  perform public.donner_passage('66666666', cle, navigateur, r2, 'DEUX', t + 2, quart);
  if public.attendre_passage(a, appli, false, false, t + 3) <> '{"etat":"perime"}'::jsonb then
    raise exception 'ECHEC : la même partie attend deux applications';
  end if;
  if public.attendre_passage(b, mail, false, false, t + 3) ->> 'etat' <> 'choix' then
    raise exception 'ECHEC : un compte lié à un courriel cède sa place sans question';
  end if;
  perform public.attendre_passage(b, mail, true, false, t + 3);
  delete from auth.users where id = navigateur;
  if (select p.de is null and p.etat = 'parti' from public.passages p where p.preuve = b)
    is not true then
    raise exception 'ECHEC : un compte supprimé reste nommé, ou sa trace de départ se perd';
  end if;
  if public.reprendre_passage(r2, false, t + 4) <> 'parti' then
    raise exception 'ECHEC : la partie effacée, le navigateur croit l''avoir encore';
  end if;

  delete from public.passages;
  insert into public.passages (preuve, code, cle, sel, pour, de, recu, secret, etat, cree, expire) values
    (a, '11111111', cle, sel, appli, null, null, '', 'annule', t - 31 * un_jour, t),
    (b, '22222222', cle, sel, appli, null, r1, '', 'parti', t - 367 * un_jour, t),
    (c, '33333333', cle, sel, appli, mail, r2, '', 'parti', t - 367 * un_jour, t),
    (d, '44444444', cle, sel, appli, mail, r3, 'OUBLIE', 'pret', t - 2 * un_jour, t - un_jour),
    (repeat('e', 64), '55555555', cle, sel, appli, mail, r4, 'ATTENDU', 'parti', t - 365 * un_jour, t),
    (repeat('f', 64), '66666666', cle, sel, null, mail, repeat('5', 64), 'SANS-APPLI', 'parti',
      t - 2 * un_jour, t),
    (repeat('0', 64), '77777777', cle, sel, appli, null, repeat('6', 64), 'SANS-PARTIE', 'parti',
      t - 2 * un_jour, t),
    (repeat('7', 64), '88888888', cle, sel, appli, mail, repeat('7', 64), 'VIEUX', 'parti',
      t - 367 * un_jour, t);
  perform public.purger_passages(t);
  if (select string_agg(left(p.preuve, 1) || p.secret, ',' order by p.preuve) from public.passages p)
    <> '0,7VIEUX,d,eATTENDU,fSANS-APPLI' then
    raise exception 'ECHEC : la purge des passages garde trop, ou perd une partie encore attendue';
  end if;
  if public.attendre_passage(repeat('f', 64), appli, false, false, t) ->> 'secret'
    is distinct from 'SANS-APPLI' then
    raise exception 'ECHEC : le compte qui a demandé est supprimé, et la partie arrivée se perd';
  end if;
  begin
    perform public.ouvrir_passage(appli, a, '1234', cle, sel, t, quart);
    raise exception 'ECHEC : un code mal formé est accepté';
  exception when check_violation then null;
  end;
  begin
    perform public.ouvrir_passage(appli, a, '77777777', cle, sel, t, 3600001);
    raise exception 'ECHEC : un passage de plus d''une heure est accepté';
  exception when invalid_parameter_value then null;
  end;
  delete from public.passages;
end;
$$;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000e3702","role":"authenticated"}';
do $$
declare
  v_ordre text;
begin
  foreach v_ordre in array array[
    'select count(*) from public.passages',
    'select public.purger_passages(1)',
    'select public.ouvrir_passage(null, null, null, null, null, 1, 1)',
    'select public.voir_passage(''11111111'', null, 1)',
    'select public.donner_passage(null, null, null, null, null, 1, 1)',
    'select public.attendre_passage(null, null, true, true, 1)',
    'select public.finir_passage(null)',
    'select public.reprendre_passage(null, true, 1)'
  ] loop
    begin
      execute v_ordre;
      raise exception 'ECHEC : un joueur se sert des passages sans le serveur : %', v_ordre;
    exception when insufficient_privilege then null;
    end;
  end loop;
end;
$$;

reset role;
insert into public.passages (preuve, code, cle, sel, pour, secret, etat, cree, expire)
select encode(sha256(convert_to(g::text, 'UTF8')), 'hex'), lpad(g::text, 8, '0'),
  repeat('K', 87), repeat('S', 22), '00000000-0000-4000-8000-0000000e3702',
  case when g % 2 = 0 then 'S' else '' end,
  case when g % 3 = 0 then 'parti' else 'annule' end, g, g + 1
from generate_series(1, 2000) g;
analyze public.passages;
set local enable_seqscan = off;
do $$
declare
  v_plan text;
  v_ligne text;
  v_menage record;
begin
  perform pg_temp.plan_par_index(
    'select p.etat from public.passages p where p.code = ''00000007'' order by p.cree desc limit 1',
    'passages', 'passages_code');
  for v_menage in
    select * from (values
      ('passages_jamais_partis', 'v.etat <> ''parti'''),
      ('passages_secrets', 'v.secret <> '''' and (v.etat <> ''parti'' or v.de is null)'),
      ('passages_partis', 'v.etat = ''parti'' and (v.secret = '''' or v.de is null)')
    ) as m (index_attendu, condition)
  loop
    v_plan := '';
    for v_ligne in execute
      'explain (analyze, costs off, timing off, summary off) select v.preuve '
      'from public.passages v where ' || v_menage.condition || ' and v.cree < 100000 '
      'order by v.cree limit 100'
    loop
      v_plan := v_plan || v_ligne || chr(10);
    end loop;
    if v_plan !~ '\(actual rows=100(\.0+)? ' or v_plan !~ 'Index Scan using passages_' then
      raise exception 'ECHEC : la purge des passages lit plus que sa borne par % (B-12). Plan : %',
        v_menage.index_attendu, v_plan;
    end if;
  end loop;
end;
$$;
set local enable_seqscan = on;
delete from public.passages;

insert into auth.users (id, is_anonymous) values
  ('00000000-0000-4000-8000-00000ab00001', true),
  ('00000000-0000-4000-8000-00000ab00002', true),
  ('00000000-0000-4000-8000-00000ab00003', true),
  ('00000000-0000-4000-8000-00000ab00011', false),
  ('00000000-0000-4000-8000-00000ab00012', false),
  ('00000000-0000-4000-8000-00000ab00013', false);

insert into public.planches (joueur, saison, planche) values
  ('00000000-0000-4000-8000-00000ab00011', 1000, '{"lineage":"stegosaur"}');

set local enable_seqscan = off;
do $$
begin
  perform pg_temp.plan_par_index(
    'select p.planche from public.planches p '
    'where p.joueur = ''00000000-0000-4000-8000-00000ab00011'' and p.saison = 1000',
    'planches', 'planches_pkey');
end;
$$;
set local enable_seqscan = on;

do $$
declare
  sans_titre constant uuid := '00000000-0000-4000-8000-00000ab00001';
  titre constant uuid := '00000000-0000-4000-8000-00000ab00002';
  pas_lu constant uuid := '00000000-0000-4000-8000-00000ab00003';
  compte_apex constant uuid := '00000000-0000-4000-8000-00000ab00011';
  compte_titre constant uuid := '00000000-0000-4000-8000-00000ab00012';
  compte_neuf constant uuid := '00000000-0000-4000-8000-00000ab00013';
  la_saison bigint;
  rendu boolean;
  lu jsonb;
begin
  select id into strict la_saison from public.saisons order by debut desc limit 1;
  perform public.enregistrer(sans_titre, la_saison, 0,
    '{"counters":{"harvests":3},"portrait":{"figure":"cell","water":"ochre","outline":"cilia"},"apexTitle":"none"}',
    null, null);
  perform public.enregistrer(titre, la_saison, 0,
    '{"counters":{"harvests":4},"apexTitle":"pterosaur"}', null, null);
  perform public.enregistrer(pas_lu, la_saison, 0, '{"counters":{"harvests":5}}', null, null);

  rendu := public.transferer(sans_titre, compte_apex);
  if rendu is distinct from true then
    raise exception 'ECHEC : la partie sans titre d''APEX n''est pas transférée : %', rendu;
  end if;
  lu := (select e.etat from public.etats_joueur e where e.joueur = compte_apex);
  if lu is distinct from '{"counters":{"harvests":3},"portrait":{"figure":"cell","water":"ochre","outline":"cilia"}}'::jsonb then
    raise exception 'ECHEC : le titre d''APEX n''est pas à relire après le transfert, ou autre chose a bougé : %', lu;
  end if;
  if (select e.version from public.etats_joueur e where e.joueur = compte_apex) is distinct from 2 then
    raise exception 'ECHEC : le transfert n''a pas relevé la version de la partie';
  end if;

  rendu := public.transferer(titre, compte_titre);
  if rendu is distinct from true then
    raise exception 'ECHEC : la partie au titre d''APEX n''est pas transférée : %', rendu;
  end if;
  lu := (select e.etat from public.etats_joueur e where e.joueur = compte_titre);
  if lu is distinct from '{"counters":{"harvests":4},"apexTitle":"pterosaur"}'::jsonb then
    raise exception 'ECHEC : le titre d''APEX n''a pas suivi la partie : %', lu;
  end if;

  rendu := public.transferer(pas_lu, compte_neuf);
  if rendu is distinct from true then
    raise exception 'ECHEC : la partie au titre pas encore lu n''est pas transférée : %', rendu;
  end if;
  lu := (select e.etat from public.etats_joueur e where e.joueur = compte_neuf);
  if lu is distinct from '{"counters":{"harvests":5}}'::jsonb then
    raise exception 'ECHEC : une partie sans titre lu a changé pendant le transfert : %', lu;
  end if;
end;
$$;

set local role service_role;
do $$
begin
  if (select p.planche ->> 'lineage' from public.planches p
      where p.joueur = '00000000-0000-4000-8000-00000ab00011' and p.saison = 1000)
    is distinct from 'stegosaur' then
    raise exception 'ECHEC : le serveur ne lit pas la planche du compte d''arrivée';
  end if;
end;
$$;

set local role authenticated;
do $$
begin
  begin
    perform public.transferer('00000000-0000-4000-8000-00000ab00001',
      '00000000-0000-4000-8000-00000ab00011');
    raise exception 'ECHEC : un joueur déplace une partie lui-même';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.planches;
    raise exception 'ECHEC : un joueur lit les planches';
  exception when insufficient_privilege then null;
  end;
end;
$$;
reset role;

delete from auth.users where id in (
  '00000000-0000-4000-8000-00000ab00001',
  '00000000-0000-4000-8000-00000ab00002',
  '00000000-0000-4000-8000-00000ab00003',
  '00000000-0000-4000-8000-00000ab00011',
  '00000000-0000-4000-8000-00000ab00012',
  '00000000-0000-4000-8000-00000ab00013'
);

insert into auth.users (id, is_anonymous) values
  ('00000000-0000-4000-8000-00000ab00004', true),
  ('00000000-0000-4000-8000-00000ab00005', true),
  ('00000000-0000-4000-8000-00000ab00014', false),
  ('00000000-0000-4000-8000-00000ab00015', false);

do $$
declare
  visiteur constant uuid := '00000000-0000-4000-8000-00000ab00004';
  visiteur_fourni constant uuid := '00000000-0000-4000-8000-00000ab00005';
  compte_vide constant uuid := '00000000-0000-4000-8000-00000ab00014';
  compte_fourni constant uuid := '00000000-0000-4000-8000-00000ab00015';
  la_saison bigint;
  jouee bigint;
  rendu boolean;
  lues jsonb;
begin
  select s.id, floor(extract(epoch from s.debut) * 1000)::bigint into strict la_saison, jouee
  from public.saisons s order by s.debut desc limit 1;

  perform public.enregistrer(visiteur, la_saison, 0, '{"counters":{"harvests":8}}', null, null);
  insert into public.fins_de_saison
    (saison, joueur, monde, place, pris_le, etat, resultat, cle, figee_le)
  values (la_saison, visiteur, 97, 1, now(), '{"counters":{"harvests":8}}', '{}', '12', now());
  insert into public.planches (joueur, saison, planche) values
    (visiteur, jouee, '{"n":"jouee","lineage":"stegosaur"}');
  rendu := public.transferer(visiteur, compte_vide);
  if rendu is distinct from true then
    raise exception 'ECHEC : la partie figée d''un visiteur n''est pas transférée : %', rendu;
  end if;
  lues := public.lire_planches(compte_vide);
  if lues is distinct from '[{"n":"jouee","lineage":"stegosaur"}]'::jsonb then
    raise exception 'ECHEC : la planche du visiteur devenu APEX n''a pas suivi sa partie : %', lues;
  end if;
  if exists (select 1 from public.planches p where p.joueur = visiteur) then
    raise exception 'ECHEC : une planche reste sous l''ancien compte';
  end if;

  perform public.enregistrer(visiteur_fourni, la_saison, 0, '{"counters":{"harvests":9}}', null, null);
  insert into public.planches (joueur, saison, planche) values
    (visiteur_fourni, 1000, '{"n":"visiteur","lineage":"stegosaur"}'),
    (compte_fourni, 1000, '{"n":"compte","lineage":""}'),
    (visiteur_fourni, 2000, '{"n":"visiteur","lineage":""}'),
    (compte_fourni, 2000, '{"n":"compte","lineage":"pterosaur"}'),
    (visiteur_fourni, 3000, '{"n":"visiteur","lineage":"stegosaur"}'),
    (compte_fourni, 3000, '{"n":"compte","lineage":"pterosaur"}'),
    (visiteur_fourni, 4000, '{"n":"visiteur"}'),
    (compte_fourni, 4000, '{"n":"compte"}'),
    (compte_fourni, 5000, '{"n":"compte","lineage":"ankylosaur"}'),
    (visiteur_fourni, jouee, '{"n":"visiteur","lineage":""}'),
    (compte_fourni, jouee, '{"n":"compte","lineage":""}');
  rendu := public.transferer(visiteur_fourni, compte_fourni);
  if rendu is distinct from true then
    raise exception 'ECHEC : la partie d''un visiteur aux planches en double n''est pas transférée : %', rendu;
  end if;
  lues := (select jsonb_object_agg(
      case when p.saison = jouee then 'jouee' else p.saison::text end, p.planche)
    from public.planches p where p.joueur = compte_fourni);
  if lues is distinct from '{
    "1000": {"n":"visiteur","lineage":"stegosaur"},
    "2000": {"n":"compte","lineage":"pterosaur"},
    "3000": {"n":"compte","lineage":"pterosaur"},
    "4000": {"n":"compte"},
    "5000": {"n":"compte","lineage":"ankylosaur"},
    "jouee": {"n":"visiteur","lineage":""}
  }'::jsonb then
    raise exception 'ECHEC : une planche d''APEX est perdue, ou la mauvaise est gardée : %', lues;
  end if;
  if exists (select 1 from public.planches p where p.joueur = visiteur_fourni) then
    raise exception 'ECHEC : des planches en double restent sous l''ancien compte';
  end if;
end;
$$;

delete from auth.users where id in (
  '00000000-0000-4000-8000-00000ab00004',
  '00000000-0000-4000-8000-00000ab00005',
  '00000000-0000-4000-8000-00000ab00014',
  '00000000-0000-4000-8000-00000ab00015'
);

create function pg_temp.un (n integer) returns uuid
language sql
as $$ select ('00000000-0000-4000-8000-0000a1000' || lpad(n::text, 3, '0'))::uuid $$;

create function pg_temp.par_lien (
  p_saison bigint, p_joueur uuid, p_code text, p_places integer[], p_amis integer default 30
) returns jsonb
language sql
as $$
  select public.accueillir_joueur(p_saison, p_joueur, 500, 10, p_amis, p_code, p_places,
    array[500, 501, 502, 503, 504, 505, 506, 507, 508, 509], 300, 4, 30, 1, 10, 10)
$$;

reset role;
insert into auth.users (id) select pg_temp.un(n) from generate_series(1, 60) n;

do $$
declare
  hote constant uuid := pg_temp.un(1);
  la_saison bigint;
  gens uuid[];
  rendu jsonb;
  encore jsonb;
begin
  insert into public.saisons (debut, graine) values ('2000-02-01', 8) returning id into la_saison;
  select array_agg(gen_random_uuid()) into gens from generate_series(1, 499);
  insert into auth.users (id) select unnest(gens);
  insert into public.places (joueur, saison, monde, place) values (hote, la_saison, 1, 0);
  insert into public.places (joueur, saison, monde, place)
  select gens[g], la_saison, 1, g from generate_series(1, 499) g where g <> 250;
  insert into public.codes_ami (joueur, code) values (hote, 'HATE23');

  if public.lire_hote_ami(la_saison, pg_temp.un(2), 'HATE23')
      is distinct from '{"monde":1,"place":0}'::jsonb
    or public.lire_hote_ami(la_saison, pg_temp.un(2), 'ZZZZZZ') is not null
    or public.lire_hote_ami(la_saison, hote, 'HATE23') is not null then
    raise exception 'ECHEC : lire_hote_ami ne trouve pas qui invite, ou trouve quelqu''un d''autre';
  end if;

  rendu := pg_temp.par_lien(la_saison, pg_temp.un(2), 'HATE23', array[3, 250, 4]);
  if rendu is distinct from '{"place":250,"naissance":"ocean","hote":0}'::jsonb then
    raise exception 'ECHEC : l''invité n''a pas la première place libre de la liste : %', rendu;
  end if;
  encore := pg_temp.par_lien(la_saison, pg_temp.un(2), 'HATE23', array[3, 250, 4]);
  if encore is distinct from rendu
    or (select count(*) from public.invitations i where i.inviteur = hote) <> 1
    or (select count(*) from public.amities a where hote in (a.petit, a.grand)) <> 1 then
    raise exception 'ECHEC : une arrivée rejouée ne rend pas la même chose, ou écrit deux fois : %',
      encore;
  end if;
  encore := public.prendre_place_ami(la_saison, pg_temp.un(2), 500, 10, 30, null, '{}', '{}');
  if encore is distinct from rendu then
    raise exception 'ECHEC : redemandée sans le lien, l''invitation déjà écrite se perd : %', encore;
  end if;
  if (select (p.saison, p.monde, p.place) from public.places p where p.joueur = pg_temp.un(2))
      is distinct from (la_saison, 1, 250)
    or (select (i.inviteur, i.saison, i.naissance) from public.invitations i
        where i.invite = pg_temp.un(2)) is distinct from (hote, la_saison, 'ocean'::text) then
    raise exception 'ECHEC : la place ou l''invitation de l''invité est fausse';
  end if;

  for n in 3..12 loop
    rendu := pg_temp.par_lien(la_saison, pg_temp.un(n), 'HATE23', array[3, 250, 4]);
    if rendu is distinct from
      jsonb_build_object('place', 497 + n, 'naissance', 'invite', 'hote', 0) then
      raise exception 'ECHEC : l''océan plein, l''invité n° % n''a pas sa place d''invité : %',
        n - 2, rendu;
    end if;
  end loop;

  rendu := pg_temp.par_lien(la_saison, pg_temp.un(13), 'HATE23', array[3, 250, 4]);
  if rendu is distinct from '{"place":0,"naissance":"plein","hote":null}'::jsonb then
    raise exception 'ECHEC : le onzième invité n''est pas renvoyé vers un autre océan : %', rendu;
  end if;
  encore := pg_temp.par_lien(la_saison, pg_temp.un(13), 'HATE23', array[3, 250, 4]);
  if encore is distinct from rendu then
    raise exception 'ECHEC : rejouée, l''arrivée du onzième invité change : %', encore;
  end if;
  rendu := public.prendre_place_ami(la_saison, pg_temp.un(14), 500, 10, 30, null, '{}', '{}');
  if rendu is distinct from '{"place":1,"naissance":null,"hote":null}'::jsonb
    or public.prendre_place(la_saison, pg_temp.un(14), 500) <> 1
    or exists (select 1 from public.invitations i where i.invite = pg_temp.un(14)) then
    raise exception 'ECHEC : le 501e joueur, sans lien, ne naît pas comme avant : %', rendu;
  end if;
  if (select array_agg(p.monde order by p.joueur) from public.places p
      where p.joueur in (pg_temp.un(13), pg_temp.un(14))) is distinct from array[2, 2]
    or (select max(p.place) from public.places p where p.saison = la_saison) <> 509 then
    raise exception 'ECHEC : le 501e joueur ou le onzième invité est resté dans l''océan plein';
  end if;
  if (select count(*) from public.amities a where hote in (a.petit, a.grand)) <> 12
    or (select i.naissance from public.invitations i where i.invite = pg_temp.un(13)) <> 'plein'
  then
    raise exception 'ECHEC : né dans un autre océan, l''invité n''est plus l''ami de son hôte';
  end if;

  begin
    perform public.prendre_place_ami(la_saison, pg_temp.un(15), 500, 10, 30, 'HATE23',
      array[3], array[510]);
    raise exception 'ECHEC : une place d''invité au-delà de la dixième est acceptée';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.prendre_place_ami(la_saison, pg_temp.un(15), 500, 10, 30, 'HATE23',
      array[500], array[501]);
    raise exception 'ECHEC : une place d''invité passe pour une place ordinaire';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.prendre_place_ami(la_saison, pg_temp.un(15), 500, 10, 30, 'HATE23',
      array[3, null], array[501]);
    raise exception 'ECHEC : une liste de places trouée est acceptée';
  exception when invalid_parameter_value then null;
  end;
  if exists (select 1 from public.places p where p.joueur = pg_temp.un(15)) then
    raise exception 'ECHEC : un appel refusé a donné une place';
  end if;
end;
$$;

do $$
declare
  hote constant uuid := pg_temp.un(1);
  maintenant constant bigint := (extract(epoch from now()) * 1000)::bigint;
  la_saison bigint;
  voisins uuid[];
  rendu jsonb;
begin
  select p.saison into strict la_saison from public.places p where p.joueur = hote;
  select array_agg(p.joueur order by p.place) into voisins from public.places p
  where p.saison = la_saison and p.monde = 1 and p.place in (1, 2, 3);
  insert into public.votes_chef (saison, monde, votant, candidat) values
    (la_saison, 1, hote, 502), (la_saison, 1, voisins[1], 250), (la_saison, 1, voisins[2], 3),
    (la_saison, 2, voisins[3], 502);
  delete from auth.users where id in (pg_temp.un(2), pg_temp.un(5));

  rendu := pg_temp.par_lien(la_saison, pg_temp.un(15), 'HATE23', array[3, 250, 4]);
  if rendu ->> 'place' is distinct from '250' then
    raise exception 'ECHEC : la place ordinaire d''un compte supprimé ne ressert pas : %', rendu;
  end if;
  rendu := pg_temp.par_lien(la_saison, pg_temp.un(16), 'HATE23', array[3, 250, 4]);
  if rendu ->> 'place' is distinct from '502' then
    raise exception 'ECHEC : la place d''invité d''un compte supprimé ne ressert pas : %', rendu;
  end if;
  if (select array_agg(v.candidat order by v.monde) from public.votes_chef v
      where v.saison = la_saison) is distinct from array[3, 502] then
    raise exception 'ECHEC : le nouveau venu hérite des voix de l''ancien, ou d''autres voix partent';
  end if;

  perform public.montrer_vitrine(hote, la_saison, 0, '{"name":"Hôte"}');
  perform public.montrer_vitrine(pg_temp.un(15), la_saison, 250, '{"name":"Ordinaire"}');
  perform public.montrer_vitrine(pg_temp.un(16), la_saison, 502, '{"name":"Invité"}');
  foreach rendu in array array['250'::jsonb, '502'::jsonb] loop
    perform public.noter_attaque(la_saison, hote, jsonb_build_object(
      'attackerSlot', 0, 'defenderSlot', rendu, 'startedAt', maintenant - 1000,
      'arrivesAt', maintenant + 1, 'resolveAt', maintenant + 2));
    if exists (select 1 from public.attaques a where a.attaquant = hote
        and a.place_defenseur = rendu::integer) then
      raise exception 'ECHEC : place % : une attaque partie contre l''ancien vise le nouveau', rendu;
    end if;
    perform public.noter_attaque(la_saison, hote, jsonb_build_object(
      'attackerSlot', 0, 'defenderSlot', rendu, 'startedAt', maintenant + 1,
      'arrivesAt', maintenant + 2, 'resolveAt', maintenant + 3));
    if not exists (select 1 from public.attaques a where a.attaquant = hote
        and a.place_defenseur = rendu::integer) then
      raise exception 'ECHEC : place % : une attaque partie contre le nouveau est ignorée', rendu;
    end if;
  end loop;

  insert into public.votes_chef (saison, monde, votant, candidat)
  values (la_saison, 2, pg_temp.un(14), 2);
  if public.prendre_place(la_saison, pg_temp.un(17), 500) <> 2 then
    raise exception 'ECHEC : la place 2 du monde 2 était attendue';
  end if;
  if exists (select 1 from public.votes_chef v where v.votant = pg_temp.un(14)) then
    raise exception 'ECHEC : arrivé sans lien, un joueur hérite des voix de l''ancien';
  end if;
end;
$$;

do $$
declare
  absent constant uuid := pg_temp.un(20);
  la_saison bigint;
  avant bigint;
  rendu jsonb;
  n integer;
begin
  select p.saison into strict la_saison from public.places p where p.joueur = pg_temp.un(1);
  insert into public.saisons (debut, graine) values ('2000-01-31', 9) returning id into avant;
  insert into public.codes_ami (joueur, code) values (absent, 'ABSENT'), (pg_temp.un(24), 'SE2F99');

  insert into public.arrivees (joueur, jour) values (pg_temp.un(21), current_date);
  insert into public.places (joueur, saison, monde, place) values (pg_temp.un(22), avant, 1, 0);
  insert into public.etats_joueur (joueur, saison, etat, version)
  values (pg_temp.un(23), avant, '{}', 1);
  foreach n in array array[21, 22, 23] loop
    rendu := pg_temp.par_lien(la_saison, pg_temp.un(n), 'HATE23', array[3]);
    if rendu ->> 'place' is null or rendu ->> 'naissance' is not null then
      raise exception 'ECHEC : le compte ancien n° % passe pour un nouveau venu : %', n, rendu;
    end if;
  end loop;
  rendu := pg_temp.par_lien(la_saison, pg_temp.un(24), 'SE2F99', array[3]);
  if rendu ->> 'place' is null or rendu ->> 'naissance' is not null then
    raise exception 'ECHEC : un joueur s''invite lui-même : %', rendu;
  end if;
  rendu := pg_temp.par_lien(la_saison, pg_temp.un(25), 'ZZZZZZ', array[3]);
  if rendu ->> 'place' is null or rendu ->> 'naissance' is not null then
    raise exception 'ECHEC : un code inconnu invite quelqu''un : %', rendu;
  end if;
  if exists (select 1 from public.invitations i
      where i.invite in (select pg_temp.un(g) from generate_series(21, 25) g)) then
    raise exception 'ECHEC : une invitation est écrite pour qui n''est pas invité';
  end if;

  if public.lire_hote_ami(la_saison, pg_temp.un(26), 'ABSENT')
      is distinct from '{"monde":null,"place":null}'::jsonb then
    raise exception 'ECHEC : qui n''a pas de place dans la saison est montré ailleurs';
  end if;
  for n in 26..27 loop
    rendu := pg_temp.par_lien(la_saison, pg_temp.un(n), 'ABSENT', array[3], 2);
    if rendu ->> 'naissance' is distinct from 'ailleurs' or rendu ->> 'hote' is not null then
      raise exception 'ECHEC : l''hôte absent de la saison, l''arrivée est fausse : %', rendu;
    end if;
  end loop;
  rendu := pg_temp.par_lien(la_saison, pg_temp.un(28), 'ABSENT', '{}', 2);
  if rendu ->> 'naissance' is distinct from 'ailleurs'
    or not exists (select 1 from public.invitations i where i.invite = pg_temp.un(28)) then
    raise exception 'ECHEC : une liste d''amis pleine empêche d''être invité : %', rendu;
  end if;
  if (select count(*) from public.amities a where absent in (a.petit, a.grand)) <> 2 then
    raise exception 'ECHEC : un ami de trop, ou de moins, quand la liste est pleine';
  end if;
  update public.amities a set finie_le = now() where pg_temp.un(26) in (a.petit, a.grand);
  perform pg_temp.par_lien(la_saison, pg_temp.un(29), 'ABSENT', array[3], 2);
  if not exists (select 1 from public.amities a
      where a.petit = least(absent, pg_temp.un(29)) and a.grand = greatest(absent, pg_temp.un(29))
        and a.finie_le is null) then
    raise exception 'ECHEC : une amitié finie prend encore une des places d''ami';
  end if;

  begin
    insert into public.amities (petit, grand)
    select a.petit, a.grand from public.amities a where pg_temp.un(27) in (a.petit, a.grand);
    raise exception 'ECHEC : deux amitiés en cours pour la même paire';
  exception when unique_violation then null;
  end;
  begin
    insert into public.amities (petit, grand) values (pg_temp.un(31), pg_temp.un(30));
    raise exception 'ECHEC : une amitié s''écrit dans le mauvais sens';
  exception when check_violation then null;
  end;
  begin
    insert into public.codes_ami (joueur, code) values (pg_temp.un(30), 'ABC123');
    raise exception 'ECHEC : un code porte un signe interdit';
  exception when check_violation then null;
  end;

  insert into public.amities (petit, grand, finie_le) values
    (pg_temp.un(40), pg_temp.un(41), '1970-01-10'), (pg_temp.un(40), pg_temp.un(42), '1970-01-20'),
    (pg_temp.un(40), pg_temp.un(43), '1970-06-01'), (pg_temp.un(40), pg_temp.un(44), null);
  n := public.effacer_saisons_finies('1970-06-01', 1);
  if n <> 1 or (select array_agg(a.grand order by a.grand) from public.amities a
      where a.petit = pg_temp.un(40))
      is distinct from array[pg_temp.un(42), pg_temp.un(43), pg_temp.un(44)] then
    raise exception 'ECHEC : les amitiés finies ne s''effacent pas par lots';
  end if;
  n := public.effacer_saisons_finies('1970-06-01', 100);
  if n <> 1 or exists (select 1 from public.amities a where a.finie_le < '1970-06-01') then
    raise exception 'ECHEC : une amitié finie reste après l''effacement de sa saison';
  end if;
  if (select array_agg(a.grand order by a.grand) from public.amities a
      where a.petit = pg_temp.un(40)) is distinct from array[pg_temp.un(43), pg_temp.un(44)] then
    raise exception 'ECHEC : une amitié en cours, ou finie depuis peu, est effacée';
  end if;

  delete from auth.users where id = absent;
  if exists (select 1 from public.codes_ami c where c.joueur = absent)
    or exists (select 1 from public.invitations i where i.inviteur = absent)
    or exists (select 1 from public.amities a where absent in (a.petit, a.grand)) then
    raise exception 'ECHEC : il reste des amis d''un compte supprimé';
  end if;
end;
$$;

do $$
declare
  moi constant uuid := pg_temp.un(50);
  voisine constant uuid := pg_temp.un(51);
  lointaine constant uuid := pg_temp.un(52);
  absente constant uuid := pg_temp.un(53);
  etrangere constant uuid := pg_temp.un(54);
  visage constant jsonb := '{"figure":"heros-limule","water":"night","outline":"cilia"}';
  ailleurs constant jsonb := '{"teinte":null,"place":null,"zone":null}';
  sans_lien constant jsonb := '{"compte_saison":null,"hote":false}';
  la_saison bigint;
  avec_voisine bigint;
  avec_lointaine bigint;
  avec_absente bigint;
  rendu jsonb;
  attendu jsonb;
  finie timestamptz;
  derniere bigint;
  acceptee boolean;
  les_sortes constant text[] := array['arrive', 'compte', 'fini'];
  parties integer[];
begin
  if exists (
    select 1 from pg_catalog.pg_proc p
    where p.oid = any (array[
        'public.finir_ami(uuid, bigint)'::regprocedure,
        'public.compter_amis(bigint, uuid, integer, integer, integer, integer, integer)'::regprocedure
      ]::oid[])
      and not has_any_column_privilege(p.proowner, 'auth.users', 'UPDATE')
  ) then
    raise exception 'ECHEC : le propriétaire de finir_ami ou de compter_amis n''a pas le droit UPDATE sur auth.users';
  end if;
  select p.saison into strict la_saison from public.places p where p.joueur = pg_temp.un(1);
  insert into public.etats_joueur (joueur, saison, etat, version) values
    (moi, la_saison, '{}', 1), (voisine, la_saison, '{}', 1), (lointaine, la_saison, '{}', 1);
  insert into public.places (joueur, saison, monde, place) values
    (moi, la_saison, 3, 10), (voisine, la_saison, 3, 11), (lointaine, la_saison, 4, 11);
  perform public.montrer_vitrine(moi, la_saison, 10,
    jsonb_build_object('name', 'Moi', 'zone', 0, 'portrait', visage, 'seenAt', 5));
  perform public.montrer_vitrine(voisine, la_saison, 11,
    jsonb_build_object('name', 'Voisine', 'zone', 2, 'hue', 210, 'portrait', visage, 'seenAt', 5));
  perform public.montrer_vitrine(lointaine, la_saison, 11,
    jsonb_build_object('name', 'Lointaine', 'zone', 1, 'portrait', visage, 'seenAt', 5));
  insert into public.amities (petit, grand) values (moi, voisine) returning numero into avec_voisine;
  insert into public.amities (petit, grand) values (moi, lointaine)
  returning numero into avec_lointaine;
  insert into public.amities (petit, grand) values (moi, absente) returning numero into avec_absente;
  insert into public.amities (petit, grand) values (voisine, lointaine);

  rendu := public.lire_amis(la_saison, moi, 30, 50);
  attendu := jsonb_build_object('code', null, 'comptes', 0, 'payes', 0, 'coffres', 0,
    'nouvelles', '[]'::jsonb, 'amis',
    jsonb_build_array(
      jsonb_build_object('numero', avec_voisine, 'compte', null, 'nom', 'Voisine',
        'compte_saison', null, 'hote', false, 'portrait', visage,
        'teinte', 210, 'place', 11, 'zone', 2),
      jsonb_build_object('numero', avec_lointaine, 'compte', null, 'nom', 'Lointaine', 'portrait', visage)
        || sans_lien || ailleurs,
      jsonb_build_object('numero', avec_absente, 'compte', null, 'nom', null, 'portrait', null)
        || sans_lien || ailleurs));
  if rendu is distinct from attendu then
    raise exception 'ECHEC : la page des amis montre autre chose que prévu : %', rendu;
  end if;

  if public.finir_ami(etrangere, avec_voisine) or public.finir_ami(lointaine, avec_voisine)
    or public.finir_ami(moi, 0) or public.finir_ami(moi, null) then
    raise exception 'ECHEC : l''amitié des autres, ou une amitié inconnue, se finit';
  end if;
  if public.lire_amis(la_saison, moi, 30, 50) is distinct from attendu
    or exists (select 1 from public.nouvelles_ami n where n.sorte = 'fini') then
    raise exception 'ECHEC : finir l''amitié des autres change quelque chose';
  end if;

  if not public.finir_ami(moi, avec_voisine) then
    raise exception 'ECHEC : un joueur ne peut pas finir son amitié';
  end if;
  update public.amities a set finie_le = '2000-02-02' where a.numero = avec_voisine
  returning a.finie_le into finie;
  acceptee := public.finir_ami(moi, avec_voisine) or public.finir_ami(voisine, avec_voisine);
  if acceptee or (select a.finie_le from public.amities a where a.numero = avec_voisine) <> finie
    or (select count(*) from public.nouvelles_ami n where n.sorte = 'fini') <> 1 then
    raise exception 'ECHEC : rejouée, la fin d''une amitié change encore quelque chose';
  end if;
  rendu := public.lire_amis(la_saison, moi, 30, 50);
  if jsonb_array_length(rendu -> 'amis') <> 2 or rendu -> 'nouvelles' <> '[]'::jsonb then
    raise exception 'ECHEC : l''ancienne amie reste, ou qui finit reçoit la nouvelle : %', rendu;
  end if;
  rendu := public.lire_amis(la_saison, voisine, 30, 50);
  if jsonb_array_length(rendu -> 'amis') <> 1
    or rendu -> 'nouvelles' is distinct from jsonb_build_array(jsonb_build_object(
      'numero', (select n.id from public.nouvelles_ami n where n.joueur = voisine),
      'sorte', 'fini', 'vue', false, 'nom', 'Moi', 'portrait', visage,
      'teinte', null, 'place', 10, 'zone', 0))
  then
    raise exception 'ECHEC : l''autre n''apprend pas la fin de l''amitié : %', rendu;
  end if;

  insert into public.amities (petit, grand) values (moi, voisine);
  acceptee := public.finir_ami(moi, avec_voisine);
  if acceptee or jsonb_array_length(public.lire_amis(la_saison, moi, 30, 50) -> 'amis') <> 3 then
    raise exception 'ECHEC : l''ancien numéro finit l''amitié reprise';
  end if;

  insert into public.invitations (invite, inviteur, saison, naissance)
  values (pg_temp.un(55), voisine, la_saison, 'ailleurs'),
    (pg_temp.un(56), moi, la_saison, 'ailleurs');
  select max(n.id) into derniere from public.nouvelles_ami n where n.joueur = voisine;
  rendu := public.lire_amis(la_saison, voisine, 1, 1);
  if jsonb_array_length(rendu -> 'amis') <> 1 or rendu -> 'nouvelles' is distinct from
    jsonb_build_array(jsonb_build_object('numero', derniere,
      'sorte', 'arrive', 'vue', false, 'nom', null, 'portrait', null) || ailleurs) then
    raise exception 'ECHEC : l''arrivée d''un invité n''est pas la dernière nouvelle : %', rendu;
  end if;
  insert into public.nouvelles_ami (joueur, sorte, autre) values (voisine, 'arrive', lointaine);
  perform public.voir_nouvelles_ami(voisine, derniere, array['arrive']);
  if jsonb_path_query_array(public.lire_amis(la_saison, voisine, 30, 50), '$.nouvelles[*].vue')
      <> '[false, true, false]'::jsonb then
    raise exception 'ECHEC : une nouvelle d''une sorte que le serveur ne montre pas s''éteint';
  end if;
  perform public.voir_nouvelles_ami(voisine, derniere, les_sortes);
  if jsonb_path_query_array(public.lire_amis(la_saison, voisine, 30, 50), '$.nouvelles[*].vue')
      <> '[false, true, true]'::jsonb then
    raise exception 'ECHEC : une nouvelle arrivée après la lecture s''éteint sans avoir été montrée';
  end if;
  select max(n.id) into derniere from public.nouvelles_ami n;
  perform public.voir_nouvelles_ami(voisine, derniere, les_sortes);
  update public.nouvelles_ami n set vue_le = '2000-02-02' where n.joueur = voisine;
  perform public.voir_nouvelles_ami(voisine, derniere, les_sortes);
  if exists (select 1 from public.nouvelles_ami n
      where n.joueur = voisine and n.vue_le is distinct from '2000-02-02')
    or public.lire_amis(la_saison, voisine, 30, 50) #> '{nouvelles,1,vue}' <> 'true'::jsonb
    or public.lire_amis(la_saison, moi, 30, 50) #> '{nouvelles,0,vue}' <> 'false'::jsonb then
    raise exception 'ECHEC : les nouvelles vues ne s''éteignent pas, ou celles d''un autre s''éteignent';
  end if;

  if public.lire_amis(la_saison, etrangere, 30, 50) is not null
    or public.donner_code_ami(etrangere, array['SANS22']) is not null then
    raise exception 'ECHEC : un compte sans partie a une page ou un code';
  end if;
  if exists (select 1 from public.codes_ami c where c.joueur = etrangere) then
    raise exception 'ECHEC : le code refusé à un compte sans partie est gardé';
  end if;
  if public.donner_code_ami(moi, array['HATE23', 'NEUF22', 'TARD22']) is distinct from 'NEUF22'
    or public.donner_code_ami(moi, array['TARD22']) is distinct from 'NEUF22' then
    raise exception 'ECHEC : le code n''est pas le premier libre, ou change quand on le redemande';
  end if;
  if public.lire_amis(la_saison, moi, 30, 50) ->> 'code' is distinct from 'NEUF22' then
    raise exception 'ECHEC : la page ne montre pas le code donné';
  end if;
  if public.donner_code_ami(voisine, array['HATE23', 'NEUF22']) is not null then
    raise exception 'ECHEC : le code d''un autre est donné';
  end if;
  begin
    perform public.donner_code_ami(voisine, '{}');
    raise exception 'ECHEC : une liste de codes vide est acceptée';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.donner_code_ami(voisine, array['ABC123']);
    raise exception 'ECHEC : un code au signe interdit est donné';
  exception when check_violation then null;
  end;

  if public.regarder_code_ami(la_saison, 'NEUF22')
      is distinct from jsonb_build_object('nom', 'Moi', 'portrait', visage) || ailleurs
    or public.regarder_code_ami(la_saison, 'ZZZZZZ') is not null then
    raise exception 'ECHEC : le lien montre autre chose que le nom et le portrait de qui invite';
  end if;

  delete from auth.users where id = voisine;
  if exists (select 1 from public.nouvelles_ami n where voisine in (n.joueur, n.autre))
    or jsonb_array_length(public.lire_amis(la_saison, moi, 30, 50) -> 'amis') <> 2 then
    raise exception 'ECHEC : un compte supprimé reste chez ses amis';
  end if;

  insert into public.nouvelles_ami (joueur, sorte, autre, cree_le) values
    (moi, 'arrive', lointaine, '1970-01-10'), (moi, 'arrive', lointaine, '1970-01-20'),
    (moi, 'arrive', lointaine, '1970-06-01');
  parties[1] := public.purger_nouvelles_ami('1970-06-01', 1);
  parties[2] := public.purger_nouvelles_ami('1970-06-01', 100);
  parties[3] := public.purger_nouvelles_ami('1970-06-01', 100);
  if parties <> array[1, 1, 0]
    or not exists (select 1 from public.nouvelles_ami n where n.cree_le = '1970-06-01') then
    raise exception 'ECHEC : les vieilles nouvelles ne partent pas par lots, ou d''autres partent';
  end if;
  begin
    perform public.purger_nouvelles_ami('1970-06-01', 0);
    raise exception 'ECHEC : une purge sans borne est acceptée';
  exception when invalid_parameter_value then null;
  end;

  insert into public.nouvelles_ami (joueur, sorte, autre)
  select pg_temp.un(40), 'arrive', pg_temp.un(41) from generate_series(1, 2000);
  insert into public.amities (petit, grand, finie_le)
  select pg_temp.un(40), pg_temp.un(41), now() from generate_series(1, 2000);
  insert into public.amities (petit, grand)
  select p.id, g.id from auth.users p join auth.users g on p.id < g.id
  where p.id in (select pg_temp.un(n) from generate_series(1, 49) n)
    and g.id in (select pg_temp.un(n) from generate_series(1, 49) n)
  on conflict do nothing;
end;
$$;

create function pg_temp.co (n integer) returns uuid
language sql
as $$ select ('00000000-0000-4000-8000-0000c0ffe' || lpad(n::text, 3, '0'))::uuid $$;

create function pg_temp.compter (p_saison bigint, p_joueur uuid) returns jsonb
language sql
as $$ select public.compter_amis(p_saison, p_joueur, 4, 30, 1, 10, 10) $$;

create function pg_temp.compteurs (p_joueur uuid) returns integer[]
language sql
as $$
  select array[c.comptes, c.payes, c.coffres_gagnes, c.coffres_pris]
  from public.codes_ami c where c.joueur = p_joueur
$$;

create function pg_temp.inviter (
  p_saison bigint, p_inviteur uuid, p_de integer, p_a integer, p_palier integer
) returns void
language sql
as $$
  insert into public.invitations (invite, inviteur, saison, naissance, cree_le)
  select pg_temp.co(n), p_inviteur, p_saison, 'ailleurs', '2000-04-01'::timestamptz + n * interval '1 minute'
  from generate_series(p_de, p_a) n;
  insert into public.etats_joueur (joueur, saison, etat, version)
  select pg_temp.co(n), p_saison, jsonb_build_object('tier', p_palier), 1
  from generate_series(p_de, p_a) n where p_palier is not null;
$$;

insert into auth.users (id) select pg_temp.co(n) from generate_series(1, 420) n;
insert into public.saisons (debut, graine) values ('2000-04-01', 10);
insert into public.codes_ami (joueur, code) values
  (pg_temp.co(1), 'CAFE22'), (pg_temp.co(3), 'CAFE33'), (pg_temp.co(5), 'CAFE55');
insert into public.etats_joueur (joueur, saison, etat, version)
select pg_temp.co(n), s.id, '{"tier":6}', 1
from public.saisons s, unnest(array[1, 2, 3, 5]) n where s.debut = '2000-04-01';

do $$
declare
  hote constant uuid := pg_temp.co(1);
  la_saison bigint;
  rendu jsonb;
begin
  select s.id into strict la_saison from public.saisons s where s.debut = '2000-04-01';
  insert into public.marques_adresse (joueur, jour, marque) values
    (hote, '2000-04-02', repeat('c', 64)), (hote, '2000-04-03', repeat('c', 64)),
    (pg_temp.co(10), '2000-04-04', repeat('c', 64)), (pg_temp.co(10), '2000-04-05', repeat('c', 64)),
    (pg_temp.co(11), '2000-04-04', repeat('d', 64)), (pg_temp.co(12), '2000-04-04', repeat('d', 64));
  perform pg_temp.inviter(la_saison, hote, 10, 18, 4);
  perform pg_temp.inviter(la_saison, hote, 19, 19, 3);
  perform pg_temp.inviter(la_saison, hote, 20, 20, null);

  rendu := pg_temp.compter(la_saison, pg_temp.co(2));
  if rendu is not null then
    raise exception 'ECHEC : un joueur sans code compte des amis : %', rendu;
  end if;
  rendu := pg_temp.compter(la_saison, hote);
  if rendu is distinct from
      '{"amis":9,"meme_adresse":1,"dixieme":false,"trentieme":false,"palier":6}'::jsonb
    or pg_temp.compteurs(hote) is distinct from array[9, 9, 9, 0] then
    raise exception 'ECHEC : seuls les invités au palier 4 comptent, un coffre chacun : %, %',
      rendu, pg_temp.compteurs(hote);
  end if;
  if (select array_agg(i.invite order by i.invite) from public.invitations i
      where i.inviteur = hote and i.compte_le is null)
      is distinct from array[pg_temp.co(19), pg_temp.co(20)] then
    raise exception 'ECHEC : un invité au palier 3, ou sans partie, est compté';
  end if;
  rendu := pg_temp.compter(la_saison, hote);
  if rendu is not null or pg_temp.compteurs(hote) is distinct from array[9, 9, 9, 0] then
    raise exception 'ECHEC : un invité compte deux fois : %', rendu;
  end if;
  if (select array_agg(n.autre order by n.autre) from public.nouvelles_ami n
      where n.joueur = hote and n.sorte = 'compte' and n.vue_le is null)
      is distinct from (select array_agg(pg_temp.co(n) order by n) from generate_series(10, 18) n)
    or exists (select 1 from public.nouvelles_ami n where n.sorte = 'compte' and n.joueur <> hote) then
    raise exception 'ECHEC : qui invite n''apprend pas, une seule fois chacun, qui a compté';
  end if;

  update public.etats_joueur e set etat = '{"tier":4}' where e.joueur = pg_temp.co(19);
  rendu := pg_temp.compter(la_saison, hote);
  if rendu -> 'dixieme' is distinct from 'true'::jsonb
    or pg_temp.compteurs(hote) is distinct from array[10, 10, 20, 0] then
    raise exception 'ECHEC : le dixième ami ne donne pas dix coffres de plus : %, %',
      rendu, pg_temp.compteurs(hote);
  end if;
  perform pg_temp.inviter(la_saison, hote, 21, 21, 4);
  rendu := pg_temp.compter(la_saison, hote);
  if rendu -> 'dixieme' is distinct from 'false'::jsonb
    or pg_temp.compteurs(hote) is distinct from array[11, 11, 21, 0] then
    raise exception 'ECHEC : le bonus du dixième est donné deux fois : %, %',
      rendu, pg_temp.compteurs(hote);
  end if;

  delete from auth.users where id in (pg_temp.co(10), pg_temp.co(20));
  rendu := pg_temp.compter(la_saison, hote);
  if rendu is not null or pg_temp.compteurs(hote) is distinct from array[11, 11, 21, 0] then
    raise exception 'ECHEC : un invité compté puis supprimé reprend un coffre : %',
      pg_temp.compteurs(hote);
  end if;
  perform pg_temp.inviter(la_saison, hote, 22, 22, 4);
  perform pg_temp.compter(la_saison, hote);
  if pg_temp.compteurs(hote) is distinct from array[12, 12, 22, 0] then
    raise exception 'ECHEC : un invité compté puis supprimé rend sa place sur les trente : %',
      pg_temp.compteurs(hote);
  end if;

  perform pg_temp.inviter(la_saison, hote, 23, 40, 9);
  rendu := pg_temp.compter(la_saison, hote);
  if rendu -> 'trentieme' is distinct from 'true'::jsonb
    or pg_temp.compteurs(hote) is distinct from array[30, 30, 40, 0] then
    raise exception 'ECHEC : trente amis ne donnent pas trente coffres et dix de plus : %, %',
      rendu, pg_temp.compteurs(hote);
  end if;
  perform pg_temp.inviter(la_saison, hote, 41, 41, 4);
  rendu := pg_temp.compter(la_saison, hote);
  if rendu -> 'trentieme' is distinct from 'false'::jsonb
    or pg_temp.compteurs(hote) is distinct from array[31, 30, 40, 0] then
    raise exception 'ECHEC : le trente et unième ami est payé, ou n''est pas compté : %, %',
      rendu, pg_temp.compteurs(hote);
  end if;
  perform pg_temp.inviter(la_saison, hote, 42, 42, 4);
  perform pg_temp.compter(la_saison + 1, hote);
  if pg_temp.compteurs(hote) is distinct from array[32, 1, 41, 0] then
    raise exception 'ECHEC : une nouvelle saison ne repart pas de zéro payé : %',
      pg_temp.compteurs(hote);
  end if;
  if public.lire_amis(la_saison + 1, hote, 30, 50) -> 'payes' is distinct from '1'::jsonb
    or public.lire_amis(la_saison + 2, hote, 30, 50) -> 'payes' is distinct from '0'::jsonb
    or public.lire_amis(la_saison + 2, hote, 30, 50) -> 'comptes' is distinct from '32'::jsonb then
    raise exception 'ECHEC : la page ne repart pas de zéro place remplie à la saison nouvelle';
  end if;
  perform pg_temp.inviter(la_saison, hote, 43, 43, 4);
  perform pg_temp.compter(la_saison, hote);
  if pg_temp.compteurs(hote) is distinct from array[33, 2, 42, 0] then
    raise exception 'ECHEC : une demande de la saison d''avant rend les places payées : %',
      pg_temp.compteurs(hote);
  end if;

  perform pg_temp.inviter(la_saison, pg_temp.co(3), 50, 81, 4);
  rendu := pg_temp.compter(la_saison, pg_temp.co(3));
  if rendu is distinct from
      '{"amis":32,"meme_adresse":0,"dixieme":true,"trentieme":true,"palier":6}'::jsonb
    or pg_temp.compteurs(pg_temp.co(3)) is distinct from array[32, 30, 40, 0] then
    raise exception 'ECHEC : trente-deux amis comptés d''un coup : %, %',
      rendu, pg_temp.compteurs(pg_temp.co(3));
  end if;

  begin
    perform public.compter_amis(la_saison, hote, 4, 30, 1, 10, null);
    raise exception 'ECHEC : un compte sans borne est accepté';
  exception when invalid_parameter_value then null;
  end;
end;
$$;

do $$
declare
  hote constant uuid := pg_temp.co(1);
  un_ordre constant uuid := gen_random_uuid();
  un_autre constant uuid := gen_random_uuid();
  la_saison bigint;
  lus integer;
  pris boolean;
begin
  if not has_any_column_privilege(
      (select p.proowner from pg_catalog.pg_proc p where p.oid =
        'public.enregistrer_coffres_ami(uuid, bigint, integer, jsonb, uuid, jsonb, integer)'
          ::regprocedure),
      'auth.users', 'UPDATE') then
    raise exception 'ECHEC : le propriétaire de enregistrer_coffres_ami n''a pas le droit UPDATE sur auth.users';
  end if;
  select s.id into strict la_saison from public.saisons s where s.debut = '2000-04-01';
  if public.coffres_ami(hote) <> 42 or public.coffres_ami(pg_temp.co(2)) <> 0 then
    raise exception 'ECHEC : les coffres à prendre sont mal lus';
  end if;

  pris := public.enregistrer_coffres_ami(hote, la_saison, 1, '{"tier":6,"prise":1}', un_ordre,
    '{"ok":true}', 2);
  if not pris or pg_temp.compteurs(hote) is distinct from array[33, 2, 42, 2]
    or (select (e.version, e.etat ->> 'prise') from public.etats_joueur e where e.joueur = hote)
      is distinct from (2, '1'::text)
    or not exists (select 1 from public.ordres o where o.joueur = hote and o.id = un_ordre) then
    raise exception 'ECHEC : une prise n''écrit pas la partie, l''ordre et les coffres ensemble : %',
      pg_temp.compteurs(hote);
  end if;

  pris := public.enregistrer_coffres_ami(hote, la_saison, 2, '{"tier":6,"prise":2}', un_ordre,
    '{"ok":true}', 2);
  if pris then
    raise exception 'ECHEC : un ordre rejoué prend deux fois';
  end if;
  pris := public.enregistrer_coffres_ami(hote, la_saison, 1, '{"tier":6,"prise":2}', un_autre,
    '{"ok":true}', 2);
  if pris then
    raise exception 'ECHEC : une prise lue avant une autre écriture passe quand même';
  end if;
  pris := public.enregistrer_coffres_ami(hote, la_saison, 2, '{"tier":6,"prise":2}', un_autre,
    '{"ok":true}', 41);
  if pris then
    raise exception 'ECHEC : une prise dépasse les coffres gagnés';
  end if;
  pris := public.enregistrer_coffres_ami(pg_temp.co(2), la_saison, 1, '{"tier":6,"prise":2}',
    un_autre, '{"ok":true}', 1);
  if pris then
    raise exception 'ECHEC : un joueur sans code prend un coffre';
  end if;
  if pg_temp.compteurs(hote) is distinct from array[33, 2, 42, 2]
    or exists (select 1 from public.etats_joueur e where e.etat ->> 'prise' = '2')
    or exists (select 1 from public.ordres o where o.id = un_autre) then
    raise exception 'ECHEC : une prise refusée écrit quelque chose';
  end if;

  lus := public.coffres_ami(hote);
  perform pg_temp.inviter(la_saison, hote, 44, 44, 4);
  perform pg_temp.compter(la_saison, hote);
  pris := public.enregistrer_coffres_ami(hote, la_saison, 2, '{"tier":6,"prise":3}', un_autre,
    '{"ok":true}', lus);
  if not pris or lus <> 40 or public.coffres_ami(hote) <> 1
    or pg_temp.compteurs(hote) is distinct from array[34, 3, 43, 42] then
    raise exception 'ECHEC : un ami compté entre la lecture et l''écriture d''une prise se perd : %',
      pg_temp.compteurs(hote);
  end if;
  delete from auth.users where id = pg_temp.co(44);
  if public.coffres_ami(hote) <> 1 then
    raise exception 'ECHEC : un invité supprimé emporte un coffre pas encore pris';
  end if;

  begin
    perform public.enregistrer_coffres_ami(hote, la_saison, 3, '{}', gen_random_uuid(), '{}', 0);
    raise exception 'ECHEC : une prise de zéro coffre est acceptée';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.enregistrer_coffres_ami(hote, la_saison, 3, '{}', null, null, 1);
    raise exception 'ECHEC : une prise sans ordre est acceptée';
  exception when invalid_parameter_value then null;
  end;
  begin
    update public.codes_ami c set coffres_pris = c.coffres_gagnes + 1 where c.joueur = hote;
    raise exception 'ECHEC : plus de coffres pris que gagnés';
  exception when check_violation then null;
  end;
end;
$$;

do $$
declare
  hote constant uuid := pg_temp.co(5);
  la_saison bigint;
  rendu jsonb;
  encore jsonb;
begin
  select s.id into strict la_saison from public.saisons s where s.debut = '2000-04-01';
  insert into public.amities (petit, grand)
  values (hote, pg_temp.co(101)), (hote, pg_temp.co(100));
  perform pg_temp.inviter(la_saison, hote, 100, 399, 2);
  update public.etats_joueur e set etat = '{"tier":4}'
  where e.joueur in (pg_temp.co(100), pg_temp.co(150));

  rendu := pg_temp.par_lien(la_saison, pg_temp.co(400), 'CAFE55', '{}');
  if rendu -> 'compte' -> 'amis' is distinct from '2'::jsonb
    or pg_temp.compteurs(hote) is distinct from array[2, 2, 2, 0]
    or (select count(*) from public.invitations i where i.inviteur = hote) <> 301 then
    raise exception 'ECHEC : la 301e invitation n''est pas précédée du compte des arrivés : %, %',
      rendu, pg_temp.compteurs(hote);
  end if;
  rendu := pg_temp.par_lien(la_saison, pg_temp.co(401), 'CAFE55', '{}');
  if rendu ? 'compte'
    or (select count(*) from public.invitations i
        where i.inviteur = hote and i.compte_le is null) <> 300 then
    raise exception 'ECHEC : la 300e invitation en attente en efface une : %', rendu;
  end if;

  rendu := pg_temp.par_lien(la_saison, pg_temp.co(402), 'CAFE55', '{}');
  if rendu ->> 'naissance' is distinct from 'ailleurs'
    or (select count(*) from public.invitations i
        where i.inviteur = hote and i.compte_le is null) <> 300
    or exists (select 1 from public.invitations i where i.invite = pg_temp.co(101))
    or not exists (select 1 from public.invitations i where i.invite = pg_temp.co(402))
    or not exists (select 1 from public.invitations i where i.invite = pg_temp.co(102)) then
    raise exception 'ECHEC : la 301e invitation n''efface pas la plus ancienne en attente : %', rendu;
  end if;
  if not exists (select 1 from public.etats_joueur e where e.joueur = pg_temp.co(101))
    or not exists (select 1 from public.amities a
      where a.petit = hote and a.grand = pg_temp.co(101) and a.finie_le is null) then
    raise exception 'ECHEC : l''invité effacé de la liste perd sa partie ou son ami';
  end if;
  encore := pg_temp.par_lien(la_saison, pg_temp.co(402), 'CAFE55', '{}');
  if encore -> 'place' is distinct from rendu -> 'place'
    or encore -> 'naissance' is distinct from rendu -> 'naissance'
    or (select count(*) from public.invitations i
        where i.inviteur = hote and i.compte_le is null) <> 300 then
    raise exception 'ECHEC : rejouée, la 301e invitation en efface une autre : %', encore;
  end if;

  update public.etats_joueur e set etat = '{"tier":4}' where e.joueur = pg_temp.co(101);
  rendu := pg_temp.compter(la_saison, hote);
  if rendu is not null then
    raise exception 'ECHEC : une invitation effacée compte encore : %', rendu;
  end if;
  update public.invitations i set cree_le = '2100-01-01'
  where i.inviteur = hote and i.compte_le is null;
  perform pg_temp.par_lien(la_saison, pg_temp.co(403), 'CAFE55', '{}');
  if not exists (select 1 from public.invitations i where i.invite = pg_temp.co(403)) then
    raise exception 'ECHEC : l''invitation tout juste écrite est celle qui s''efface';
  end if;

  rendu := public.lire_amis(la_saison, hote, 30, 50);
  if rendu -> 'comptes' is distinct from '2'::jsonb
    or rendu -> 'payes' is distinct from '2'::jsonb
    or rendu -> 'coffres' is distinct from '2'::jsonb
    or jsonb_path_query_array(rendu, '$.amis[*].compte')
      is distinct from '[null, true, false, false, false, false]'::jsonb then
    raise exception 'ECHEC : la page ne dit pas qui compte, combien, et ce qui reste à prendre : %',
      rendu -> 'amis';
  end if;
  encore := jsonb_path_query_array(rendu, '$.amis[*].compte_saison');
  update public.invitations i set compte_le = '2000-03-31' where i.invite = pg_temp.co(100);
  rendu := public.lire_amis(la_saison, hote, 30, 50);
  if encore is distinct from '[null, true, null, null, null, null]'::jsonb
    or jsonb_path_query_array(rendu, '$.amis[*].compte_saison')
      is distinct from '[null, false, null, null, null, null]'::jsonb
    or rendu #> '{amis,1,compte}' is distinct from 'true'::jsonb then
    raise exception 'ECHEC : la page ne dit pas qui a compté cette saison, et qui celle d''avant : %, %',
      encore, rendu -> 'amis';
  end if;

  update public.etats_joueur e set etat = '{"tier":4}' where e.joueur = pg_temp.co(200);
  rendu := pg_temp.par_lien(la_saison, pg_temp.co(404), 'CAFE55', '{}');
  if rendu -> 'compte' is distinct from 'null'::jsonb
    or (select i.compte_le is null from public.invitations i where i.invite = pg_temp.co(200))
      is distinct from true
    or exists (select 1 from public.invitations i where i.invite = pg_temp.co(403))
    or pg_temp.compteurs(hote) is distinct from array[2, 2, 2, 0] then
    raise exception 'ECHEC : la 301e invitation relit tous les invités en attente : %, %',
      rendu, pg_temp.compteurs(hote);
  end if;
  rendu := pg_temp.compter(la_saison, hote);
  if rendu -> 'amis' is distinct from '1'::jsonb
    or pg_temp.compteurs(hote) is distinct from array[3, 3, 3, 0] then
    raise exception 'ECHEC : un arrivé que la 301e invitation n''a pas compté se perd : %, %',
      rendu, pg_temp.compteurs(hote);
  end if;
end;
$$;

insert into public.marques_adresse (joueur, jour, marque)
select pg_temp.co(n), date '2000-05-01' + j, repeat('c', 64)
from unnest(5 || array(select generate_series(100, 399))) n, generate_series(0, 9) j;
analyze public.codes_ami, public.invitations, public.amities, public.nouvelles_ami,
  public.etats_joueur, public.marques_adresse;
set local enable_seqscan = off;
do $$
declare
  compte text;
  menaces text;
  adresse text;
begin
  perform pg_temp.plan_par_index(
    'select c.joueur from public.codes_ami c where c.code = ''HATE23''', 'codes_ami', null);
  perform pg_temp.plan_par_index(format(
    'select count(*) from public.amities a where a.finie_le is null '
    'and (a.petit = %L or a.grand = %L)', pg_temp.un(1), pg_temp.un(1)), 'amities', null);
  perform pg_temp.plan_par_index(format(
    'select a.numero, case when a.petit = %1$L then a.grand else a.petit end as autre '
    'from public.amities a '
    'where a.finie_le is null and (a.petit = %1$L or a.grand = %1$L) '
    'order by a.numero limit 30', pg_temp.un(50)), 'amities', 'amities_par_grand');
  perform pg_temp.plan_par_index(
    'select a.numero from public.amities a where a.finie_le < ''2000-01-01'' '
    'order by a.finie_le, a.numero limit 100', 'amities', 'amities_finies');
  perform pg_temp.plan_par_index(format(
    'select w.id from public.nouvelles_ami w where w.joueur = %L order by w.id desc limit 50',
    pg_temp.un(50)), 'nouvelles_ami', 'nouvelles_ami_par_joueur');
  perform pg_temp.plan_par_index(
    'select w.id from public.nouvelles_ami w where w.cree_le < ''2000-01-01'' '
    'order by w.cree_le, w.id limit 100', 'nouvelles_ami', 'nouvelles_ami_par_date');
  perform pg_temp.plan_par_index(format(
    'select 1 from auth.users u where u.id in ('
    'select unnest(array[a.petit, a.grand]) from public.amities a '
    'where a.numero = %1$s and a.finie_le is null and (a.petit = %2$L or a.grand = %2$L)) '
    'order by u.id for key share of u',
    (select max(a.numero) from public.amities a where a.finie_le is null), pg_temp.un(1)),
    'users', 'users_pkey');
  perform pg_temp.plan_par_index(format(
    'update public.nouvelles_ami n set vue_le = now() where n.joueur = %L and n.vue_le is null '
    'and n.id <= %s and n.sorte = any (array[''arrive'', ''compte'', ''fini''])',
    pg_temp.un(50), (select max(n.id) from public.nouvelles_ami n)),
    'nouvelles_ami', 'nouvelles_ami_par_joueur');
  perform pg_temp.plan_par_index(format(
    'select i.invite from public.invitations i where i.inviteur = %L and i.compte_le is null '
    'and i.invite <> %L order by i.cree_le, i.invite limit 1',
    pg_temp.co(5), pg_temp.co(403)), 'invitations', 'invitations_en_attente');

  compte := format(
    'select i.invite from public.invitations i where i.inviteur = %L '
    'and i.compte_le is null and (select (e.etat ->> ''tier'')::integer '
    'from public.etats_joueur e where e.joueur = i.invite) >= 4',
    pg_temp.co(5));
  if pg_temp.plan_de(compte) ~ 'Join|Nested Loop' then
    raise exception 'ECHEC : compter les amis joint toutes les parties (B-12) : %',
      pg_temp.plan_de(compte);
  end if;
  perform pg_temp.plan_par_index(compte, 'invitations', 'invitations_en_attente');
  perform pg_temp.plan_par_index(compte, 'etats_joueur', 'etats_joueur_pkey');
  perform pg_temp.plan_par_index(format(
    'select u.id from auth.users u where u.id = any (array[%L, %L]::uuid[]) '
    'order by u.id for key share of u skip locked', pg_temp.co(100), pg_temp.co(150)),
    'users', 'users_pkey');
  perform pg_temp.plan_par_index(format(
    'update public.invitations i set compte_le = now() where i.invite = any (array[%L, %L]::uuid[]) '
    'and i.inviteur = %L and i.compte_le is null returning i.invite',
    pg_temp.co(100), pg_temp.co(150), pg_temp.co(5)), 'invitations', null);

  menaces := format(
    'select 1 from (select i.invite from public.invitations i where i.inviteur = %L '
    'and i.compte_le is null and i.invite <> %L order by i.cree_le, i.invite limit 1) m '
    'where (select (e.etat ->> ''tier'')::integer from public.etats_joueur e '
    'where e.joueur = m.invite) >= 4',
    pg_temp.co(5), pg_temp.co(404));
  perform pg_temp.plan_par_index(menaces, 'invitations', 'invitations_en_attente');
  perform pg_temp.plan_par_index(menaces, 'etats_joueur', 'etats_joueur_pkey');

  adresse := format(
    'select count(*) filter (where exists (select 1 from public.marques_adresse m '
    'where m.joueur = c.invite and m.marque = any (array(select n.marque '
    'from public.marques_adresse n where n.joueur = %1$L)))) '
    'from public.invitations c where c.inviteur = %1$L and c.compte_le is null',
    pg_temp.co(5));
  if pg_temp.plan_de(adresse) ~ 'Join|Nested Loop|marques_adresse_par_marque' then
    raise exception 'ECHEC : la mesure de même adresse lit toute une adresse partagée (B-12) : %',
      pg_temp.plan_de(adresse);
  end if;
  perform pg_temp.plan_par_index(adresse, 'marques_adresse', 'marques_adresse_pkey');
end;
$$;
set local enable_seqscan = on;

set local role service_role;
do $$
begin
  if public.lire_hote_ami(1, '00000000-0000-4000-8000-0000a1000060', 'HATE23') is null then
    raise exception 'ECHEC : le serveur ne lit pas qui invite';
  end if;
  if public.regarder_code_ami(1, 'NEUF22') is null
    or public.lire_amis(1, '00000000-0000-4000-8000-0000a1000050', 30, 50) is null
    or public.donner_code_ami('00000000-0000-4000-8000-0000a1000050', array['TARD22']) is null
    or public.finir_ami('00000000-0000-4000-8000-0000a1000050', 0)
    or public.purger_nouvelles_ami('1970-01-01', 1) <> 0 then
    raise exception 'ECHEC : le serveur ne tient pas la page des amis';
  end if;
  perform public.voir_nouvelles_ami('00000000-0000-4000-8000-0000a1000050', 0,
    array['arrive', 'compte', 'fini']);
  if public.coffres_ami('00000000-0000-4000-8000-0000c0ffe001') <> 1
    or public.compter_amis(1, '00000000-0000-4000-8000-0000c0ffe001', 4, 30, 1, 10, 10) is not null
    or public.enregistrer_coffres_ami('00000000-0000-4000-8000-0000c0ffe001', 1, 0, '{}',
      gen_random_uuid(), '{}', 1)
    or public.accueillir_joueur((select s.id from public.saisons s where s.debut = '2000-04-01'),
      '00000000-0000-4000-8000-0000c0ffe410', 500, 10, 30, null, '{}', '{}',
      300, 4, 30, 1, 10, 10) is null then
    raise exception 'ECHEC : le serveur ne tient pas les coffres d''ami';
  end if;
end;
$$;
reset role;

do $$
declare
  un_role text;
  demande text;
begin
  foreach un_role in array array['authenticated', 'anon'] loop
    foreach demande in array array[
      'select 1 from public.codes_ami',
      'select 1 from public.invitations',
      'select 1 from public.amities',
      'insert into public.codes_ami (joueur, code) values (gen_random_uuid(), ''ABCDEF'')',
      'delete from public.amities',
      'select public.lire_hote_ami(1, gen_random_uuid(), ''HATE23'')',
      'select public.prendre_place_ami(1, gen_random_uuid(), 500, 10, 30, ''HATE23'', ''{}'', ''{}'')',
      'select 1 from public.nouvelles_ami',
      'delete from public.nouvelles_ami',
      'select public.donner_code_ami(gen_random_uuid(), ''{ABCDEF}'')',
      'select public.fiche_ami(1, 1, gen_random_uuid())',
      'select public.lire_amis(1, gen_random_uuid(), 30, 50)',
      'select public.regarder_code_ami(1, ''HATE23'')',
      'select public.finir_ami(gen_random_uuid(), 1)',
      'select public.voir_nouvelles_ami(gen_random_uuid(), 1, ''{arrive}'')',
      'select public.purger_nouvelles_ami(now(), 1)',
      'select public.compter_amis(1, gen_random_uuid(), 4, 30, 1, 10, 10)',
      'select public.coffres_ami(gen_random_uuid())',
      'select public.enregistrer_coffres_ami(gen_random_uuid(), 1, 1, ''{}'', gen_random_uuid(), ''{}'', 1)',
      'select public.accueillir_joueur(1, gen_random_uuid(), 500, 10, 30, ''HATE23'', ''{}'', ''{}'', 300, 4, 30, 1, 10, 10)',
      'select public.reprendre_partie(gen_random_uuid(), gen_random_uuid(), 30, 30, 1, 10)',
      'select public.porter_la_partie(gen_random_uuid(), gen_random_uuid(), 30, 30, 1, 10)',
      'update public.codes_ami set coffres_gagnes = 99'
    ] loop
      begin
        execute format('set local role %I', un_role);
        execute demande;
        raise exception 'ECHEC : % peut faire : %', un_role, demande;
      exception when insufficient_privilege then null;
      end;
      reset role;
    end loop;
  end loop;
end;
$$;

create function pg_temp.tc (n integer) returns uuid
language sql
as $$ select ('00000000-0000-4000-8000-0000c0de0' || lpad(n::text, 3, '0'))::uuid $$;

create function pg_temp.court (p_joueur uuid) returns text
language sql
as $$ select right(p_joueur::text, 2) $$;

create function pg_temp.amis_de (p_joueur uuid) returns text
language sql
as $$
  select string_agg(t.ami, ',' order by t.ami)
  from (
    select pg_temp.court(case when a.petit = p_joueur then a.grand else a.petit end) as ami
    from public.amities a
    where a.finie_le is null and (a.petit = p_joueur or a.grand = p_joueur)
  ) t
$$;

create function pg_temp.nouvelles_de (p_joueur uuid) returns text
language sql
as $$
  select string_agg(
    pg_temp.court(n.joueur) || ' ' || n.sorte || ' ' || pg_temp.court(n.autre), ',' order by n.id
  )
  from public.nouvelles_ami n
  where n.joueur = p_joueur or n.autre = p_joueur
$$;

create function pg_temp.restes_d_ami (p_joueur uuid) returns bigint
language sql
as $$
  select (select count(*) from public.codes_ami c where c.joueur = p_joueur)
    + (select count(*) from public.invitations i where p_joueur in (i.invite, i.inviteur))
    + (select count(*) from public.amities a where p_joueur in (a.petit, a.grand))
    + (select count(*) from public.nouvelles_ami n where p_joueur in (n.joueur, n.autre))
$$;

create function pg_temp.vient_de (p_joueur uuid) returns text
language sql
as $$ select pg_temp.court(i.inviteur) from public.invitations i where i.invite = p_joueur $$;

create function pg_temp.reprendre (p_de uuid, p_vers uuid, p_amis integer) returns boolean
language sql
as $$ select public.reprendre_partie(p_de, p_vers, p_amis, 30, 1, 10) $$;

insert into auth.users (id, is_anonymous)
select pg_temp.tc(n), n = 8 or n between 10 and 19 or n between 60 and 69 from generate_series(1, 99) n;
insert into public.etats_joueur (joueur, saison, etat, version)
select pg_temp.tc(n), s.id, '{"tier":4,"counters":{"harvests":3}}', 1
from public.saisons s, generate_series(8, 19) n
where s.debut = '2000-04-01' and n <> 9;
insert into public.etats_joueur (joueur, saison, etat, version)
select pg_temp.tc(n), s.id, '{"tier":4}', 1
from public.saisons s, generate_series(60, 69) n
where s.debut = '2000-04-01';

do $$
declare
  v_visiteur constant uuid := pg_temp.tc(10);
  v_compte constant uuid := pg_temp.tc(30);
  v_hote constant uuid := pg_temp.tc(20);
  v_invite constant uuid := pg_temp.tc(40);
  v_fini constant uuid := pg_temp.tc(5);
  la_saison bigint;
  rendu boolean;
  lu jsonb;
begin
  select s.id into strict la_saison from public.saisons s where s.debut = '2000-04-01';
  insert into public.codes_ami
    (joueur, code, comptes, payes, saison_payes, coffres_gagnes, coffres_pris)
  values (v_visiteur, 'TRAN22', 3, 3, la_saison, 3, 1), (v_hote, 'HTRA22', 0, 0, null, 0, 0);
  insert into public.invitations (invite, inviteur, saison, naissance) values
    (v_visiteur, v_hote, la_saison, 'ocean'), (v_invite, v_visiteur, la_saison, 'ocean');
  insert into public.amities (petit, grand, finie_le) values
    (v_visiteur, v_hote, null), (v_visiteur, v_invite, null), (v_fini, v_visiteur, now());

  rendu := pg_temp.reprendre(v_visiteur, v_compte, 30);
  if rendu is distinct from true or pg_temp.restes_d_ami(v_visiteur) <> 0 then
    raise exception 'ECHEC : la part d''amis reste sous l''ancien compte : %, %',
      rendu, pg_temp.restes_d_ami(v_visiteur);
  end if;
  if (select c.code from public.codes_ami c where c.joueur = v_compte) is distinct from 'TRAN22'
    or pg_temp.compteurs(v_compte) is distinct from array[3, 3, 3, 1] then
    raise exception 'ECHEC : le code et ses coffres ne suivent pas vers un compte sans code : %',
      pg_temp.compteurs(v_compte);
  end if;
  if pg_temp.vient_de(v_compte) is distinct from '20'
    or pg_temp.vient_de(v_invite) is distinct from '30' then
    raise exception 'ECHEC : les invitations ne suivent pas vers un compte neuf : %, %',
      pg_temp.vient_de(v_compte), pg_temp.vient_de(v_invite);
  end if;
  lu := (select jsonb_agg(
      jsonb_build_array(pg_temp.court(a.petit), pg_temp.court(a.grand), a.finie_le is null)
      order by a.petit, a.grand)
    from public.amities a where v_compte in (a.petit, a.grand));
  if lu is distinct from '[["05","30",false],["20","30",true],["30","40",true]]'::jsonb then
    raise exception 'ECHEC : les amitiés ne suivent pas, rangées dans l''ordre, les finies comprises : %', lu;
  end if;
  if pg_temp.nouvelles_de(v_compte) is distinct from '20 arrive 30,30 arrive 40' then
    raise exception 'ECHEC : les nouvelles d''ami ne suivent pas le compte : %',
      pg_temp.nouvelles_de(v_compte);
  end if;

  lu := public.lire_amis(la_saison, v_compte, 30, 50);
  if jsonb_path_query_array(lu, '$.amis[*].hote') is distinct from '[true, false]'::jsonb
    or jsonb_path_query_array(lu, '$.amis[*].compte') is distinct from '[null, false]'::jsonb then
    raise exception 'ECHEC : la page de l''invité ne dit pas lequel de ses amis l''a invité : %', lu;
  end if;

  lu := pg_temp.compter(la_saison, v_hote);
  if lu -> 'amis' is distinct from '1'::jsonb then
    raise exception 'ECHEC : l''invité passé à un compte neuf ne compte plus pour qui l''a invité : %', lu;
  end if;
  insert into public.etats_joueur (joueur, saison, etat, version)
  values (v_invite, la_saison, '{"tier":4}', 1);
  perform pg_temp.compter(la_saison, v_compte);
  if pg_temp.compteurs(v_compte) is distinct from array[4, 4, 4, 1] then
    raise exception 'ECHEC : l''invité du visiteur ne compte pas pour son compte : %',
      pg_temp.compteurs(v_compte);
  end if;
end;
$$;

do $$
declare
  v_visiteur constant uuid := pg_temp.tc(11);
  v_compte constant uuid := pg_temp.tc(31);
  v_hote constant uuid := pg_temp.tc(21);
  v_partie constant jsonb := '{"tier":4,"counters":{"harvests":3},"heroes":{"chests":11}}';
  la_saison bigint;
  rendu boolean;
  lu jsonb;
begin
  select s.id into strict la_saison from public.saisons s where s.debut = '2000-04-01';
  update public.etats_joueur e set etat = v_partie where e.joueur = v_visiteur;
  insert into public.etats_joueur (joueur, saison, etat, version)
  values (v_compte, la_saison, '{"counters":{"harvests":0}}', 1);
  insert into public.places (joueur, saison, monde, place) values (v_visiteur, la_saison, 90, 505);
  insert into public.codes_ami (joueur, code, comptes, payes, saison_payes, coffres_gagnes,
    coffres_pris, bonus_gagne_le)
  values (v_visiteur, 'BNUS22', 4, 4, la_saison, 4, 1, null),
    (v_compte, 'VECX22', 12, 12, la_saison, 22, 20, now());
  insert into public.invitations (invite, inviteur, saison, naissance)
  values (v_visiteur, v_hote, la_saison, 'invite');
  insert into public.amities (petit, grand) values (v_visiteur, v_hote);

  rendu := pg_temp.reprendre(v_visiteur, v_compte, 30);
  if rendu is distinct from true or pg_temp.restes_d_ami(v_visiteur) <> 0 then
    raise exception 'ECHEC : la part d''amis reste sous l''ancien compte, vers un compte ancien : %, %',
      rendu, pg_temp.restes_d_ami(v_visiteur);
  end if;
  if (select c.code from public.codes_ami c where c.joueur = v_compte) is distinct from 'VECX22'
    or public.regarder_code_ami(la_saison, 'BNUS22') is not null then
    raise exception 'ECHEC : le compte perd son code, ou celui du visiteur marche encore';
  end if;
  if pg_temp.compteurs(v_compte) is distinct from array[16, 16, 26, 21] then
    raise exception 'ECHEC : les compteurs de deux codes ne s''additionnent pas : %',
      pg_temp.compteurs(v_compte);
  end if;
  if pg_temp.vient_de(v_compte) is not null or pg_temp.amis_de(v_compte) is distinct from '21' then
    raise exception 'ECHEC : passée à un compte ancien, l''invitation reste, ou l''ami se perd : %, %',
      pg_temp.vient_de(v_compte), pg_temp.amis_de(v_compte);
  end if;
  insert into public.etats_joueur (joueur, saison, etat, version) values (v_hote, la_saison, '{}', 1);
  lu := public.lire_amis(la_saison, v_hote, 30, 50) -> 'amis';
  if jsonb_array_length(lu) <> 1 or lu #> '{0,compte}' is distinct from 'null'::jsonb
    or lu #> '{0,hote}' is distinct from 'false'::jsonb then
    raise exception 'ECHEC : l''invité sans invitation passe chez son hôte pour celui qui l''a invité : %', lu;
  end if;
  if (select e.etat from public.etats_joueur e where e.joueur = v_compte) is distinct from v_partie
    or (select p.place from public.places p where p.joueur = v_compte) is distinct from 505 then
    raise exception 'ECHEC : passée à un compte ancien, la partie perd son coffre ou sa place d''invité';
  end if;

  insert into public.invitations (invite, inviteur, saison, naissance)
  values (pg_temp.tc(41), v_compte, la_saison, 'ocean');
  insert into public.etats_joueur (joueur, saison, etat, version)
  values (pg_temp.tc(41), la_saison, '{"tier":4}', 1);
  lu := pg_temp.compter(la_saison, v_compte);
  if lu -> 'dixieme' is distinct from 'false'::jsonb
    or pg_temp.compteurs(v_compte) is distinct from array[17, 17, 27, 21] then
    raise exception 'ECHEC : le bonus déjà gagné d''un côté est donné encore : %, %',
      lu, pg_temp.compteurs(v_compte);
  end if;
end;
$$;

do $$
declare
  la_saison bigint;
  rendu boolean;
  lu jsonb;
begin
  select s.id into strict la_saison from public.saisons s where s.debut = '2000-04-01';
  insert into public.codes_ami (joueur, code, comptes, payes, saison_payes, coffres_gagnes,
    coffres_pris, bonus_gagne_le)
  values (pg_temp.tc(12), 'CEXA22', 5, 5, la_saison, 5, 0, null),
    (pg_temp.tc(32), 'CEXB22', 30, 30, la_saison - 1, 40, 40, now()),
    (pg_temp.tc(13), 'CEXC22', 9, 9, la_saison - 1, 9, 0, null),
    (pg_temp.tc(33), 'CEXD22', 2, 2, la_saison, 2, 0, null);

  rendu := pg_temp.reprendre(pg_temp.tc(12), pg_temp.tc(32), 30);
  if rendu is distinct from true
    or pg_temp.compteurs(pg_temp.tc(32)) is distinct from array[35, 5, 45, 40]
    or (select c.saison_payes from public.codes_ami c where c.joueur = pg_temp.tc(32))
      is distinct from la_saison then
    raise exception 'ECHEC : les amis payés du compte la saison d''avant comptent dans les trente : %',
      pg_temp.compteurs(pg_temp.tc(32));
  end if;
  rendu := pg_temp.reprendre(pg_temp.tc(13), pg_temp.tc(33), 30);
  if rendu is distinct from true
    or pg_temp.compteurs(pg_temp.tc(33)) is distinct from array[11, 2, 11, 0]
    or (select c.saison_payes from public.codes_ami c where c.joueur = pg_temp.tc(33))
      is distinct from la_saison then
    raise exception 'ECHEC : les amis payés du visiteur la saison d''avant comptent dans les trente : %',
      pg_temp.compteurs(pg_temp.tc(33));
  end if;

  lu := pg_temp.compter(la_saison, pg_temp.tc(33));
  if lu -> 'dixieme' is distinct from 'true'::jsonb or lu -> 'amis' is distinct from '0'::jsonb
    or pg_temp.compteurs(pg_temp.tc(33)) is distinct from array[11, 2, 21, 0] then
    raise exception 'ECHEC : dix amis atteints en réunissant deux comptes ne donnent pas le bonus : %, %',
      lu, pg_temp.compteurs(pg_temp.tc(33));
  end if;
  lu := pg_temp.compter(la_saison, pg_temp.tc(33));
  if lu is not null or pg_temp.compteurs(pg_temp.tc(33)) is distinct from array[11, 2, 21, 0] then
    raise exception 'ECHEC : le bonus de deux comptes réunis est donné deux fois : %', lu;
  end if;
end;
$$;

do $$
declare
  v_visiteur constant uuid := pg_temp.tc(14);
  v_compte constant uuid := pg_temp.tc(34);
  v_hote constant uuid := pg_temp.tc(24);
  v_commun constant uuid := pg_temp.tc(44);
  la_saison bigint;
  rendu boolean;
begin
  select s.id into strict la_saison from public.saisons s where s.debut = '2000-04-01';
  insert into public.invitations (invite, inviteur, saison, naissance) values
    (v_compte, v_visiteur, la_saison, 'ocean'), (v_visiteur, v_hote, la_saison, 'ocean');
  insert into public.amities (petit, grand, finie_le) values
    (v_visiteur, v_compte, now()), (v_visiteur, v_compte, null), (v_visiteur, v_hote, null),
    (v_visiteur, v_commun, null), (v_compte, v_commun, null);
  insert into public.nouvelles_ami (joueur, sorte, autre) values (v_compte, 'fini', v_visiteur);

  rendu := pg_temp.reprendre(v_visiteur, v_compte, 30);
  if rendu is distinct from true or pg_temp.restes_d_ami(v_visiteur) <> 0 then
    raise exception 'ECHEC : deux comptes amis ne se réunissent pas : %, %',
      rendu, pg_temp.restes_d_ami(v_visiteur);
  end if;
  if pg_temp.vient_de(v_compte) is not null then
    raise exception 'ECHEC : le compte invité par le visiteur garde une invitation : %',
      pg_temp.vient_de(v_compte);
  end if;
  if pg_temp.amis_de(v_compte) is distinct from '24,44' then
    raise exception 'ECHEC : un ami commun a deux liens, ou un ami se perd : %',
      pg_temp.amis_de(v_compte);
  end if;
  if pg_temp.nouvelles_de(v_compte) is distinct from '24 arrive 34' then
    raise exception 'ECHEC : une nouvelle entre les deux comptes reste : %',
      pg_temp.nouvelles_de(v_compte);
  end if;
end;
$$;

do $$
declare
  la_saison bigint;
  rendu boolean;
  v_paire record;
begin
  select s.id into strict la_saison from public.saisons s where s.debut = '2000-04-01';
  insert into public.invitations (invite, inviteur, saison, naissance) values
    (pg_temp.tc(35), pg_temp.tc(25), la_saison, 'ocean'),
    (pg_temp.tc(15), pg_temp.tc(45), la_saison, 'ocean'),
    (pg_temp.tc(16), pg_temp.tc(36), la_saison, 'ocean'),
    (pg_temp.tc(46), pg_temp.tc(16), la_saison, 'ocean'),
    (pg_temp.tc(17), pg_temp.tc(27), la_saison, 'ocean'),
    (pg_temp.tc(18), pg_temp.tc(28), la_saison, 'ocean');
  insert into public.amities (petit, grand) values (pg_temp.tc(16), pg_temp.tc(36));
  insert into public.codes_ami (joueur, code) values (pg_temp.tc(36), 'FAMA22');
  insert into public.arrivees (joueur, jour) values (pg_temp.tc(37), '2000-04-02');
  insert into public.places (joueur, saison, monde, place)
  values (pg_temp.tc(38), la_saison, 90, 38);

  for v_paire in
    select * from (values
      (15, '25', 'deux invitations reçues : celle du compte ne reste pas seule'),
      (16, null, 'le visiteur invité par le compte lui-même : l''invitation reste'),
      (17, null, 'un compte déjà arrivé un jour reçoit une invitation'),
      (18, null, 'un compte qui a déjà une place reçoit une invitation')
    ) t (visiteur, attendu, echec)
  loop
    rendu := pg_temp.reprendre(
      pg_temp.tc(v_paire.visiteur), pg_temp.tc(v_paire.visiteur + 20), 30
    );
    if rendu is distinct from true
      or pg_temp.vient_de(pg_temp.tc(v_paire.visiteur + 20)) is distinct from v_paire.attendu
      or pg_temp.restes_d_ami(pg_temp.tc(v_paire.visiteur)) <> 0 then
      raise exception 'ECHEC : % : %, %', v_paire.echec,
        pg_temp.vient_de(pg_temp.tc(v_paire.visiteur + 20)),
        pg_temp.restes_d_ami(pg_temp.tc(v_paire.visiteur));
    end if;
  end loop;
  if exists (select 1 from public.invitations i where i.inviteur = pg_temp.tc(45))
    or pg_temp.amis_de(pg_temp.tc(36)) is not null
    or pg_temp.vient_de(pg_temp.tc(46)) is distinct from '36' then
    raise exception 'ECHEC : l''invitation du visiteur reste chez qui l''a invité, le compte est son propre ami, ou l''invité du visiteur se perd';
  end if;
end;
$$;

do $$
declare
  v_visiteur constant uuid := pg_temp.tc(19);
  v_compte constant uuid := pg_temp.tc(39);
  la_saison bigint;
  rendu boolean;
  bornes text;
begin
  select s.id into strict la_saison from public.saisons s where s.debut = '2000-04-01';
  insert into public.amities (petit, grand) values
    (v_visiteur, pg_temp.tc(51)), (v_visiteur, pg_temp.tc(52)), (v_visiteur, pg_temp.tc(53));
  insert into public.amities (petit, grand) values
    (v_compte, pg_temp.tc(51)), (v_compte, pg_temp.tc(54));
  foreach bornes in array array[
    'null, 30, 1, 10', '3, null, 1, 10', '3, 30, null, 10', '3, 30, 1, null'
  ] loop
    begin
      execute format('select public.reprendre_partie(%L, %L, %s)', v_visiteur, v_compte, bornes);
      raise exception 'ECHEC : une reprise sans une de ses bornes est acceptée : %', bornes;
    exception when invalid_parameter_value then null;
    end;
  end loop;
  rendu := pg_temp.reprendre(v_visiteur, v_compte, 3);
  if rendu is distinct from true or pg_temp.amis_de(v_compte) is distinct from '51,52,54' then
    raise exception 'ECHEC : trop d''amis après une reprise, ou le compte perd les siens : %, %',
      rendu, pg_temp.amis_de(v_compte);
  end if;
  if pg_temp.nouvelles_de(v_compte) is distinct from '53 fini 39'
    or not exists (select 1 from public.amities a
      where a.petit = v_compte and a.grand = pg_temp.tc(53) and a.finie_le is not null) then
    raise exception 'ECHEC : l''ami en trop n''est pas prévenu, ou sa ligne ne reste pas : %',
      pg_temp.nouvelles_de(v_compte);
  end if;

  insert into public.etats_joueur (joueur, saison, etat, version)
  values (pg_temp.tc(9), la_saison, '{"counters":{"harvests":2}}', 1);
  insert into public.codes_ami (joueur, code) values (pg_temp.tc(8), 'RFUS22');
  insert into public.amities (petit, grand) values (pg_temp.tc(8), pg_temp.tc(55));
  if pg_temp.reprendre(pg_temp.tc(8), pg_temp.tc(9), 30)
    or pg_temp.reprendre(pg_temp.tc(8), gen_random_uuid(), 30)
    or pg_temp.reprendre(v_compte, pg_temp.tc(1), 30) then
    raise exception 'ECHEC : une reprise passe vers un compte qui a joué, vers un compte disparu, ou depuis un compte par courriel';
  end if;
  if pg_temp.restes_d_ami(pg_temp.tc(8)) <> 2 or pg_temp.restes_d_ami(pg_temp.tc(9)) <> 0
    or pg_temp.amis_de(v_compte) is distinct from '51,52,54' then
    raise exception 'ECHEC : une reprise refusée déplace des amis';
  end if;
end;
$$;

do $$
declare
  la_saison bigint;
  rendu boolean;
  v_reunion record;
begin
  select s.id into strict la_saison from public.saisons s where s.debut = '2000-04-01';
  insert into public.codes_ami (joueur, code, comptes, payes, saison_payes, coffres_gagnes,
    coffres_pris, bonus_gagne_le)
  values (pg_temp.tc(70), 'BRNA22', 30, 30, la_saison, 40, 0, now()),
    (pg_temp.tc(60), 'BRNB22', 30, 30, la_saison, 40, 0, now()),
    (pg_temp.tc(61), 'BRNC22', 30, 30, la_saison, 40, 0, now()),
    (pg_temp.tc(72), 'BRND22', 12, 12, la_saison - 1, 22, 22, now()),
    (pg_temp.tc(62), 'BRNE22', 10, 10, la_saison, 20, 0, now()),
    (pg_temp.tc(74), 'BRNF22', 30, 30, la_saison, 40, 40, now()),
    (pg_temp.tc(64), 'BRNG22', 30, 30, la_saison, 40, 40, now());

  for v_reunion in
    select * from (values
      (60, 70, array[60, 30, 40, 0]),
      (61, 70, array[90, 30, 40, 0]),
      (62, 72, array[22, 10, 32, 22]),
      (64, 74, array[60, 30, 80, 80])
    ) t (visiteur, compte, attendu)
  loop
    rendu := pg_temp.reprendre(pg_temp.tc(v_reunion.visiteur), pg_temp.tc(v_reunion.compte), 30);
    if rendu is distinct from true
      or pg_temp.compteurs(pg_temp.tc(v_reunion.compte)) is distinct from v_reunion.attendu then
      raise exception 'ECHEC : deux comptes réunis dépassent trente amis payés ou gardent deux bonus : % vers %, %, %',
        v_reunion.visiteur, v_reunion.compte, rendu,
        pg_temp.compteurs(pg_temp.tc(v_reunion.compte));
    end if;
  end loop;
end;
$$;

do $$
declare
  v_visiteur constant uuid := pg_temp.tc(66);
  v_compte constant uuid := pg_temp.tc(76);
  v_encore constant uuid := pg_temp.tc(47);
  v_hote constant uuid := pg_temp.tc(48);
  v_perdu constant uuid := pg_temp.tc(49);
  la_saison bigint;
  rendu boolean;
begin
  select s.id into strict la_saison from public.saisons s where s.debut = '2000-04-01';
  insert into public.invitations (invite, inviteur, saison, naissance)
  values (v_visiteur, v_hote, la_saison, 'ocean');
  insert into public.invitations (invite, inviteur, saison, naissance)
  values (v_compte, v_hote, la_saison, 'ocean');
  insert into public.amities (petit, grand, finie_le) values
    (v_encore, v_visiteur, now()), (v_encore, v_compte, null),
    (v_hote, v_visiteur, null), (v_hote, v_compte, null), (v_perdu, v_visiteur, now());
  insert into public.nouvelles_ami (joueur, sorte, autre) values
    (v_encore, 'fini', v_visiteur), (v_visiteur, 'fini', v_encore), (v_perdu, 'fini', v_visiteur);

  rendu := pg_temp.reprendre(v_visiteur, v_compte, 30);
  if rendu is distinct from true
    or pg_temp.amis_de(v_compte) is distinct from '47,48'
    or pg_temp.nouvelles_de(v_compte) is distinct from '48 arrive 76,49 fini 76' then
    raise exception 'ECHEC : une fin s''affiche avec un ami commun, une arrivée s''affiche deux fois, ou une vraie fin se perd : %, %, %',
      rendu, pg_temp.amis_de(v_compte), pg_temp.nouvelles_de(v_compte);
  end if;
end;
$$;

do $$
declare
  v_visiteur constant uuid := pg_temp.tc(63);
  v_compte constant uuid := pg_temp.tc(93);
  v_commun constant uuid := pg_temp.tc(43);
  v_autre constant uuid := pg_temp.tc(91);
  v_retrouve constant uuid := pg_temp.tc(92);
  rendu boolean;
begin
  insert into public.amities (petit, grand, finie_le) values
    (v_commun, v_visiteur, null), (v_commun, v_compte, null),
    (v_visiteur, v_autre, null), (v_autre, v_compte, null),
    (v_visiteur, v_retrouve, null), (v_retrouve, v_compte, now());
  insert into public.nouvelles_ami (joueur, sorte, autre, vue_le) values
    (v_commun, 'ami', v_compte, now()), (v_visiteur, 'ami', v_autre, now()),
    (v_commun, 'ami', v_visiteur, null), (v_compte, 'ami', v_autre, null),
    (v_compte, 'fini', v_retrouve, null), (v_retrouve, 'fini', v_compte, null);

  rendu := pg_temp.reprendre(v_visiteur, v_compte, 30);
  if rendu is distinct from true
    or pg_temp.amis_de(v_compte) is distinct from '43,91,92' then
    raise exception 'ECHEC : les amis de deux comptes par accord ne se réunissent plus : %, %',
      rendu, pg_temp.amis_de(v_compte);
  end if;
  if exists (
    select 1 from public.nouvelles_ami n
    where n.sorte = 'fini' and v_compte in (n.joueur, n.autre) and v_retrouve in (n.joueur, n.autre)
  ) then
    raise exception 'ECHEC : une fin d''amitié du compte reste avec un ami que le visiteur lui rend : %',
      pg_temp.nouvelles_de(v_compte);
  end if;
  if pg_temp.nouvelles_de(v_compte) is distinct from '43 ami 93,93 ami 91'
    or exists (
      select 1 from public.nouvelles_ami n
      where v_compte in (n.joueur, n.autre) and n.vue_le is null
    ) then
    raise exception 'ECHEC : un ami commun par accord se lit deux fois, ou se rallume : %',
      pg_temp.nouvelles_de(v_compte);
  end if;
end;
$$;

insert into auth.users (id, is_anonymous)
select pg_temp.tc(n), n < 110
from unnest(array[
  101, 102, 103, 104, 105, 106, 111, 112, 113, 114, 115, 116, 121, 122, 123, 124, 125, 126, 127
]) n;

do $$
declare
  la_saison bigint;
  v_cas record;
  lu jsonb;
begin
  select s.id into strict la_saison from public.saisons s where s.debut = '2000-04-01';
  insert into public.codes_ami (joueur, code) values
    (pg_temp.tc(121), 'DEJA22'), (pg_temp.tc(122), 'DEJB22'), (pg_temp.tc(123), 'DEJC22'),
    (pg_temp.tc(124), 'DEJD22'), (pg_temp.tc(125), 'DEJE22'), (pg_temp.tc(126), 'DEJG22'),
    (pg_temp.tc(127), 'DEJH22');
  insert into public.etats_joueur (joueur, saison, etat, version)
  select pg_temp.tc(t.n), la_saison, t.etat, 1
  from (values
    (101, '{"tier":4}'::jsonb), (102, '{"tier":4}'), (103, '{"tier":4}'), (104, '{"tier":4}'),
    (105, '{"tier":4}'), (106, '{"tier":4}'),
    (111, '{"tier":1}'), (112, '{"tier":4}'), (113, '{"tier":1}'), (114, '{"tier":1}'),
    (115, '{"tier":1}'), (116, '{"tier":1}'), (124, '{"tier":4}'), (126, '{"tier":4}')
  ) t (n, etat);
  insert into public.invitations (invite, inviteur, saison, naissance)
  select pg_temp.tc(t.invite), pg_temp.tc(t.hote), la_saison, 'ocean'
  from (values (101, 121), (102, 122), (103, 123), (105, 126), (106, 127)) t (invite, hote);
  insert into public.invitations (invite, inviteur, saison, naissance)
  select pg_temp.tc(t.invite), pg_temp.tc(t.hote), la_saison, 'ocean'
  from (values (111, 121), (112, 122), (113, 124), (104, 114), (114, 125), (116, 106))
    t (invite, hote);
  insert into public.codes_ami (joueur, code) values (pg_temp.tc(114), 'DEJF22');
  insert into public.amities (petit, grand) values
    (pg_temp.tc(113), pg_temp.tc(124)), (pg_temp.tc(105), pg_temp.tc(126));
  perform pg_temp.compter(la_saison, pg_temp.tc(n)) from unnest(array[121, 122, 123, 114, 126, 127]) n;

  for v_cas in
    select * from (values
      (101, 121, 121, array[1, 1, 1, 0], '21 arrive 11,21 compte 11',
        'un invité déjà compté compte deux fois après la réunion de ses deux comptes'),
      (102, 122, 122, array[2, 2, 2, 0], '22 arrive 12,22 compte 12',
        'deux comptes déjà comptés, réunis, laissent deux nouvelles de la même personne'),
      (103, 123, 124, array[0, 0, 0, 0], '23 arrive 13,24 arrive 13,23 compte 13',
        'un visiteur déjà compté par un hôte compte encore pour l''hôte du compte rejoint'),
      (104, null, 125, array[0, 0, 0, 0], '25 arrive 14',
        'un visiteur compté par le compte rejoint compte encore pour qui a invité ce compte'),
      (105, 126, 126, array[1, 1, 1, 0], '26 arrive 15,26 compte 15',
        'un visiteur déjà compté perd sa place chez son hôte en rejoignant un compte déjà ouvert sans invitation'),
      (106, 127, 127, array[1, 1, 1, 0], '27 arrive 16,27 compte 16',
        'un visiteur déjà compté perd sa place chez son hôte en rejoignant un compte qu''il a invité')
    ) t (visiteur, reste, hote, attendu, nouvelles, echec)
  loop
    if not pg_temp.reprendre(pg_temp.tc(v_cas.visiteur), pg_temp.tc(v_cas.visiteur + 10), 30) then
      raise exception 'ECHEC : la partie % ne passe pas au compte', v_cas.visiteur;
    end if;
    lu := pg_temp.compter(la_saison, pg_temp.tc(v_cas.hote));
    if lu is not null
      or pg_temp.compteurs(pg_temp.tc(v_cas.hote)) is distinct from v_cas.attendu
      or pg_temp.nouvelles_de(pg_temp.tc(v_cas.visiteur + 10)) is distinct from v_cas.nouvelles
      or pg_temp.vient_de(pg_temp.tc(v_cas.visiteur + 10))
        is distinct from pg_temp.court(pg_temp.tc(v_cas.reste)) then
      raise exception 'ECHEC : % : %, %, %, %', v_cas.echec, lu,
        pg_temp.compteurs(pg_temp.tc(v_cas.hote)),
        pg_temp.nouvelles_de(pg_temp.tc(v_cas.visiteur + 10)),
        pg_temp.vient_de(pg_temp.tc(v_cas.visiteur + 10));
    end if;
  end loop;
  if pg_temp.compteurs(pg_temp.tc(123)) is distinct from array[1, 1, 1, 0] then
    raise exception 'ECHEC : l''hôte qui avait compté le visiteur perd son coffre : %',
      pg_temp.compteurs(pg_temp.tc(123));
  end if;
  lu := public.lire_amis(la_saison, pg_temp.tc(124), 30, 50) -> 'amis';
  if jsonb_array_length(lu) <> 1 or lu #> '{0,compte}' is distinct from 'null'::jsonb then
    raise exception 'ECHEC : un ami compté ailleurs prend une place chez l''autre hôte : %', lu;
  end if;
  lu := public.lire_amis(la_saison, pg_temp.tc(126), 30, 50) -> 'amis';
  if jsonb_array_length(lu) <> 1 or lu #> '{0,compte}' is distinct from 'true'::jsonb then
    raise exception 'ECHEC : un ami déjà compté perd son portrait en rejoignant un compte ouvert : %',
      lu;
  end if;
end;
$$;

do $$
declare
  v_inviteur constant uuid := pg_temp.tc(65);
  v_son_compte constant uuid := pg_temp.tc(75);
  v_invite constant uuid := pg_temp.tc(67);
  v_autre_compte constant uuid := pg_temp.tc(77);
  v_hote constant uuid := pg_temp.tc(86);
  la_saison bigint;
  rendu boolean;
  lu jsonb;
begin
  select s.id into strict la_saison from public.saisons s where s.debut = '2000-04-01';
  insert into public.codes_ami (joueur, code) values (v_inviteur, 'MARK22'), (v_hote, 'MARH22');
  insert into public.invitations (invite, inviteur, saison, naissance) values
    (pg_temp.tc(85), v_inviteur, la_saison, 'ocean'), (v_invite, v_hote, la_saison, 'ocean');
  insert into public.etats_joueur (joueur, saison, etat, version)
  values (pg_temp.tc(85), la_saison, '{"tier":4}', 1);
  insert into public.marques_adresse (joueur, jour, marque) values
    (v_inviteur, '2000-04-02', repeat('a', 64)), (v_inviteur, '2000-04-03', repeat('b', 64)),
    (v_son_compte, '2000-04-03', repeat('b', 64)), (pg_temp.tc(85), '2000-04-05', repeat('a', 64)),
    (v_invite, '2000-04-02', repeat('c', 64)), (v_hote, '2000-04-05', repeat('c', 64));

  rendu := pg_temp.reprendre(v_inviteur, v_son_compte, 30);
  if rendu is distinct from true
    or exists (select 1 from public.marques_adresse m where m.joueur = v_inviteur)
    or (select string_agg(m.jour::text || ' ' || left(m.marque, 1), ',' order by m.jour)
      from public.marques_adresse m where m.joueur = v_son_compte)
      is distinct from '2000-04-02 a,2000-04-03 b' then
    raise exception 'ECHEC : les marques d''adresse ne suivent pas le compte, avec leur jour : %', rendu;
  end if;
  lu := pg_temp.compter(la_saison, v_son_compte);
  if lu -> 'amis' is distinct from '1'::jsonb or lu -> 'meme_adresse' is distinct from '1'::jsonb then
    raise exception 'ECHEC : la même adresse se perd en passant au compte : %', lu;
  end if;

  rendu := pg_temp.reprendre(v_invite, v_autre_compte, 30);
  lu := pg_temp.compter(la_saison, v_hote);
  if rendu is distinct from true
    or lu -> 'amis' is distinct from '1'::jsonb or lu -> 'meme_adresse' is distinct from '1'::jsonb then
    raise exception 'ECHEC : la même adresse se perd quand l''invité passe au compte : %, %', rendu, lu;
  end if;
end;
$$;

do $$
declare
  la_saison bigint;
  rendu boolean;
begin
  select s.id into strict la_saison from public.saisons s where s.debut = '2000-04-01';
  perform public.sanctionner_tricheur(la_saison, pg_temp.tc(n), null, 'gardien')
  from unnest(array[68, 69, 79]) n;

  rendu := pg_temp.reprendre(pg_temp.tc(68), pg_temp.tc(78), 30);
  if rendu is distinct from true
    or public.sanction_a_voir(pg_temp.tc(78), la_saison) ->> 'sorte' is distinct from 'avertissement' then
    raise exception 'ECHEC : l''avertissement reste sous l''ancien compte : %', rendu;
  end if;
  perform public.sanctionner_tricheur(la_saison, pg_temp.tc(78), null, 'gardien');
  if (select count(*) from public.sanctions s where s.joueur = pg_temp.tc(78)) <> 1 then
    raise exception 'ECHEC : un joueur averti avant de passer au compte est averti encore';
  end if;

  rendu := pg_temp.reprendre(pg_temp.tc(69), pg_temp.tc(79), 30);
  if rendu is distinct from true
    or (select count(*) from public.sanctions s where s.joueur = pg_temp.tc(79)) <> 1
    or (select count(*) from public.sanctions s where s.joueur = pg_temp.tc(69)) <> 1 then
    raise exception 'ECHEC : deux comptes déjà avertis ne se réunissent pas : %', rendu;
  end if;
end;
$$;

set local enable_seqscan = off;
do $$
declare
  v_verrou text := format(
    'select 1 from auth.users u where u.id = any (array[%1$L, %2$L]::uuid[] || array('
    'select case when a.petit = %1$L then a.grand else a.petit end from public.amities a '
    'where a.petit = %1$L or a.grand = %1$L)) order by u.id for key share of u',
    pg_temp.tc(39), pg_temp.tc(1));
begin
  perform pg_temp.plan_par_index(v_verrou, 'users', 'users_pkey');
  perform pg_temp.plan_par_index(v_verrou, 'amities', null);
  perform pg_temp.plan_par_index(format(
    'delete from public.nouvelles_ami n where (n.joueur = %1$L and n.autre = %2$L) '
    'or (n.joueur = %2$L and n.autre = %1$L)', pg_temp.tc(39), pg_temp.tc(1)),
    'nouvelles_ami', null);
end;
$$;
set local enable_seqscan = on;

set local role service_role;
do $$
begin
  if public.reprendre_partie(gen_random_uuid(), gen_random_uuid(), 30, 30, 1, 10)
    is distinct from false then
    raise exception 'ECHEC : le serveur ne peut pas reprendre une partie';
  end if;
  begin
    perform public.porter_la_partie(gen_random_uuid(), gen_random_uuid(), null, null, null, null);
    raise exception 'ECHEC : le serveur peut porter une partie sans ses bornes';
  exception when insufficient_privilege then null;
  end;
end;
$$;
reset role;

insert into public.saisons (debut, graine) values
  ('2003-05-01 00:00+00', 31), ('2003-06-01 00:00+00', 32);

create function pg_temp.tr (n integer) returns uuid
language sql
as $$ select ('00000000-0000-4000-8000-0000ca5e0' || lpad(n::text, 3, '0'))::uuid $$;

create function pg_temp.saison_t () returns bigint
language sql
as $$ select s.id from public.saisons s where s.debut = '2003-06-01 00:00+00' $$;

create function pg_temp.jour_t (n numeric) returns timestamptz
language sql
as $$ select timestamptz '2003-06-01 00:00+00' + make_interval(secs => n * 86400) $$;

create function pg_temp.ms_t (n numeric) returns bigint
language sql
as $$ select round(extract(epoch from pg_temp.jour_t(n)) * 1000)::bigint $$;

create function pg_temp.egal (p_quoi text, p_lu text, p_attendu text) returns void
language plpgsql
as $$
begin
  if p_lu is distinct from p_attendu then
    raise exception 'ECHEC : % : lu « % », attendu « % »', p_quoi, p_lu, p_attendu;
  end if;
end;
$$;

create function pg_temp.lancer (
  p_de integer,
  p_vers integer,
  p_jour numeric,
  p_heures numeric default 1,
  p_saison bigint default null
) returns uuid
language sql
as $$
  insert into public.attaques (saison, monde, attaquant, defenseur, place_attaquant,
    place_defenseur, nom_attaquant, nom_defenseur, troupes, depart, arrivee, combat)
  values (coalesce(p_saison, pg_temp.saison_t()), 91, pg_temp.tr(p_de), pg_temp.tr(p_vers), p_de,
    p_vers, 'a', 'b', '{}', pg_temp.ms_t(p_jour), pg_temp.ms_t(p_jour + p_heures / 24),
    pg_temp.ms_t(p_jour + p_heures / 24))
  returning id
$$;

create function pg_temp.piller (
  p_de integer,
  p_vers integer,
  p_jour numeric,
  p_heures numeric default 1,
  p_gagne boolean default true,
  p_saison bigint default null
) returns uuid
language plpgsql
as $$
declare
  v_attaque uuid := pg_temp.lancer(p_de, p_vers, p_jour, p_heures, p_saison);
begin
  if not public.regler_attaque(v_attaque, '[]',
    jsonb_build_object('fought', true, 'attackerWon', p_gagne,
      'loot', case when p_gagne then 5 else 0 end),
    null, 7 * 86400000, 3, 30) then
    raise exception 'ECHEC : un pillage ne se règle pas';
  end if;
  update public.attaques set regle_le = pg_temp.jour_t(p_jour + p_heures / 24)
  where id = v_attaque;
  update public.signalements_triche set decide_le = pg_temp.jour_t(p_jour + p_heures / 24)
  where saison = pg_temp.saison_t() and decide_le = now();
  return v_attaque;
end;
$$;

create function pg_temp.lier (a integer, b integer, p_du numeric, p_au numeric default null)
returns bigint
language sql
as $$
  insert into public.amities (petit, grand, cree_le, finie_le)
  values (pg_temp.tr(least(a, b)), pg_temp.tr(greatest(a, b)), pg_temp.jour_t(p_du),
    pg_temp.jour_t(p_au))
  returning numero
$$;

create function pg_temp.delier (p_numero bigint, p_jour numeric) returns void
language sql
as $$ update public.amities set finie_le = pg_temp.jour_t(p_jour) where numero = p_numero $$;

create function pg_temp.fermer (n integer, p_numero bigint, p_jour numeric) returns void
language plpgsql
as $$
begin
  if not public.voir_avertissement_ami(pg_temp.tr(n), p_numero, pg_temp.saison_t()) then
    raise exception 'ECHEC : la fenêtre de l''ami pillé % ne se ferme pas', n;
  end if;
  update public.amities a
  set petit_vu_le = case when a.petit_vu_le = now() then pg_temp.jour_t(p_jour) else a.petit_vu_le end,
    grand_vu_le = case when a.grand_vu_le = now() then pg_temp.jour_t(p_jour) else a.grand_vu_le end
  where a.numero = p_numero;
end;
$$;

create function pg_temp.verdicts (p_de integer, p_vers integer, p_sorte text default 'amis_pillages')
returns text
language sql
as $$
  select coalesce(string_agg(
    concat_ws(' ', s.etat, c.verdict, d.verdict, d.pillages), ',' order by s.id), 'rien')
  from public.signalements_triche s
  join public.signalements_comptes c on c.signalement = s.id
  join public.signalements_comptes d on d.signalement = s.id
  where s.saison = pg_temp.saison_t()
    and s.sorte = p_sorte
    and c.joueur = pg_temp.tr(p_de) and c.role = 'profite'
    and d.joueur = pg_temp.tr(p_vers) and d.role = 'pille'
$$;

create function pg_temp.peines (n integer) returns text
language sql
as $$
  select coalesce(string_agg(concat_ws(' ', s.sorte, s.role, s.par), ',' order by s.id), 'aucune')
  from public.sanctions s
  where s.joueur = pg_temp.tr(n) and s.saison = pg_temp.saison_t()
$$;

create function pg_temp.prevenu (n integer, p_jour numeric) returns text
language sql
as $$
  select coalesce(
    (v.lu -> 'pilleur')::text || ' ' || (
      select coalesce(jsonb_agg(e -> 'place'), '[]'::jsonb)
      from jsonb_array_elements(v.lu -> 'pille') e
    )::text, 'personne')
  from (
    select public.avertissements_ami(pg_temp.tr(n), pg_temp.saison_t(), pg_temp.ms_t(p_jour),
      7 * 86400000, 3, 30) as lu
  ) v
$$;

create function pg_temp.meme_adresse (n integer, p_marque text) returns void
language sql
as $$
  insert into public.marques_adresse (joueur, jour, marque)
  values (pg_temp.tr(n), date '2003-06-01', repeat(p_marque, 64))
$$;

create function pg_temp.signalement_de (n integer) returns bigint
language sql
as $$
  select c.signalement
  from public.signalements_comptes c
  join public.signalements_triche t on t.id = c.signalement
  where c.joueur = pg_temp.tr(n) and t.saison = pg_temp.saison_t() and t.sorte = 'amis_pillages'
$$;

create function pg_temp.juger_amis (p_de integer, p_vers integer, p_verdict text, p_jour numeric)
returns void
language plpgsql
as $$
declare
  ident bigint := pg_temp.signalement_de(p_de);
begin
  if public.juger_signalement(pg_temp.tr(99), ident, jsonb_build_array(
      jsonb_build_object('numero', pg_temp.numero_de(ident, pg_temp.tr(p_de)), 'verdict', 'tricheur'),
      jsonb_build_object('numero', pg_temp.numero_de(ident, pg_temp.tr(p_vers)), 'verdict', p_verdict)
    ), 20) is distinct from 'ok' then
    raise exception 'ECHEC : le gardien ne juge pas deux amis : %, %', p_de, p_vers;
  end if;
  update public.signalements_triche set decide_le = pg_temp.jour_t(p_jour) where id = ident;
end;
$$;

create function pg_temp.ecarter (p_signalement bigint, p_jour numeric) returns void
language plpgsql
as $$
begin
  if public.ecarter_signalement(pg_temp.tr(99), p_signalement) is distinct from true then
    raise exception 'ECHEC : le gardien n''écarte pas le signalement %', p_signalement;
  end if;
  update public.signalements_triche set decide_le = pg_temp.jour_t(p_jour) where id = p_signalement;
end;
$$;

create function pg_temp.cellule (n integer) returns text
language sql
as $$
  select concat_ws(' ', e.etat ->> 'tier', e.version, p.place)
  from public.etats_joueur e
  join public.places p on p.joueur = e.joueur and p.saison = e.saison
  where e.joueur = pg_temp.tr(n) and e.saison = pg_temp.saison_t()
$$;

create function pg_temp.heures_de (n integer) returns text
language sql
as $$
  select string_agg(concat_ws(' ', pg_temp.court(t.autre),
    'soi', extract(day from t.a_soi at time zone 'utc'),
    'ami', extract(day from t.a_l_ami at time zone 'utc')), ',' order by t.autre)
  from (
    select
      case when f.petit = pg_temp.tr(n) then f.grand else f.petit end as autre,
      case when f.petit = pg_temp.tr(n) then f.petit_vu_le else f.grand_vu_le end as a_soi,
      case when f.petit = pg_temp.tr(n) then f.grand_vu_le else f.petit_vu_le end as a_l_ami
    from public.amities f
    where pg_temp.tr(n) in (f.petit, f.grand)
  ) t
$$;

insert into auth.users (id, is_anonymous) select pg_temp.tr(n), n in (81, 95) from generate_series(1, 99) n;
insert into public.places (joueur, saison, monde, place)
select pg_temp.tr(n), pg_temp.saison_t(), 91, n from generate_series(1, 80) n;
insert into public.vitrines (saison, monde, place, joueur, carte)
values (pg_temp.saison_t(), 91, 1, pg_temp.tr(1), '{"name":"Vorticella","tier":6}');
insert into public.etats_joueur (joueur, saison, etat, version)
select pg_temp.tr(n), pg_temp.saison_t(), '{"tier":6}', 4 from unnest(array[1, 2, 37, 38]) n;
insert into public.gardiens (joueur) values (pg_temp.tr(99));

do $$
declare
  a constant text := 'avertissement tricheur jeu';
  p constant text := 'avertissement_pille nourrissiere jeu';
  lien bigint;
  v_attaque uuid;
  lu jsonb;
begin
  lien := pg_temp.lier(1, 2, 1);
  perform pg_temp.piller(1, 2, 2);
  perform pg_temp.egal('un pillage : qui pille n''est pas prévenu', pg_temp.prevenu(1, 2.1), 'personne');
  perform pg_temp.egal('un pillage : l''ami pillé non plus', pg_temp.prevenu(2, 2.1), 'personne');
  perform pg_temp.piller(1, 2, 2.5);
  perform pg_temp.egal('deux pillages : pas de signalement', pg_temp.verdicts(1, 2), 'rien');
  perform pg_temp.egal('deux pillages, trois jours plus tard : qui pille est prévenu',
    pg_temp.prevenu(1, 5.9), '[2] []');
  perform pg_temp.egal('deux pillages : l''ami pillé est prévenu', pg_temp.prevenu(2, 5.9), '[] [1]');
  perform pg_temp.egal('un pillage sorti de la fenêtre : plus personne n''est prévenu',
    pg_temp.prevenu(1, 9.1), 'personne');
  lu := public.avertissements_ami(pg_temp.tr(2), pg_temp.saison_t(), pg_temp.ms_t(5.9),
    7 * 86400000, 3, 30) -> 'pille';
  if lu is distinct from jsonb_build_array(
    jsonb_build_object('numero', lien, 'nom', 'Vorticella', 'place', 1)) then
    raise exception 'ECHEC : l''ami pillé lit autre chose que le numéro, le nom et la place : %', lu;
  end if;

  v_attaque := pg_temp.piller(1, 2, 6);
  perform pg_temp.egal('trois pillages, fenêtre jamais fermée : l''ami pillé n''est pas jugé',
    pg_temp.verdicts(1, 2), 'juge tricheur pas_concerne 3');
  perform pg_temp.egal('trois pillages : qui pille est averti', pg_temp.peines(1), a);
  perform pg_temp.egal('trois pillages : l''ami pillé, pas prévenu, n''a rien', pg_temp.peines(2), 'aucune');
  if public.regler_attaque(v_attaque, '[]', '{"fought":true,"attackerWon":true,"loot":5}', null,
    7 * 86400000, 3, 30) then
    raise exception 'ECHEC : le même combat se règle deux fois';
  end if;
  perform pg_temp.egal('rejouer le combat ne change rien', pg_temp.verdicts(1, 2),
    'juge tricheur pas_concerne 3');
  perform pg_temp.egal('qui pille n''est prévenu qu''avant son signalement', pg_temp.prevenu(1, 6.2), 'personne');
  perform pg_temp.egal('l''ami pillé pas encore prévenu l''est toujours', pg_temp.prevenu(2, 6.2), '[] [1]');

  if public.voir_avertissement_ami(pg_temp.tr(3), lien, pg_temp.saison_t())
    or public.voir_avertissement_ami(pg_temp.tr(2), lien + 100000, pg_temp.saison_t()) then
    raise exception 'ECHEC : la fenêtre d''un autre, ou inconnue, se ferme';
  end if;
  perform pg_temp.fermer(2, lien, 6.5);
  perform pg_temp.egal('fenêtre fermée : elle ne revient pas', pg_temp.prevenu(2, 6.6), 'personne');
  if public.voir_avertissement_ami(pg_temp.tr(2), lien, pg_temp.saison_t()) then
    raise exception 'ECHEC : fermer la fenêtre deux fois change quelque chose';
  end if;
  if not exists (select 1 from public.amities f
    where f.numero = lien and f.petit_vu_le is null and f.grand_vu_le = pg_temp.jour_t(6.5)) then
    raise exception 'ECHEC : l''heure de la fenêtre n''est pas celle de l''ami pillé, ou elle a bougé';
  end if;

  perform pg_temp.piller(1, 2, 6.9);
  perform pg_temp.egal('prévenu, puis un quatrième pillage : l''ami pillé est jugé',
    pg_temp.verdicts(1, 2), 'juge tricheur nourrissiere 4');
  perform pg_temp.egal('l''ami pillé est averti', pg_temp.peines(2), p);
  perform pg_temp.egal('qui pille n''a pas de deuxième sanction', pg_temp.peines(1), a);
  perform pg_temp.egal('aucune cellule effacée : qui pille, jugé par le jeu', pg_temp.cellule(1), '6 4 1');
  perform pg_temp.egal('aucune cellule effacée : l''ami pillé, jugé par le jeu', pg_temp.cellule(2), '6 4 2');
  perform pg_temp.piller(1, 2, 7.5);
  perform pg_temp.egal('un pillage de plus : rien de plus pour qui pille', pg_temp.peines(1), a);
  perform pg_temp.egal('un pillage de plus : rien de plus pour l''ami pillé', pg_temp.peines(2), p);
  lu := public.sanction_a_voir(pg_temp.tr(2), pg_temp.saison_t());
  perform pg_temp.egal('l''ami pillé voit sa sanction à lui', lu ->> 'sorte', 'avertissement_pille');

  lien := pg_temp.lier(4, 2, 1);
  perform pg_temp.piller(4, 2, 8);
  perform pg_temp.piller(4, 2, 8.2);
  perform pg_temp.fermer(2, lien, 8.3);
  perform pg_temp.piller(4, 2, 8.4);
  perform pg_temp.egal('pillé par un autre ami : jugé encore', pg_temp.verdicts(4, 2),
    'juge tricheur nourrissiere 3');
  perform pg_temp.egal('déjà averti comme pillé, jugé encore : rien de plus', pg_temp.peines(2), p);

  perform pg_temp.lier(2, 3, 1);
  perform pg_temp.piller(2, 3, 9);
  perform pg_temp.piller(2, 3, 9.1);
  perform pg_temp.piller(2, 3, 9.2);
  perform pg_temp.egal('averti comme pillé, puis pilleur : il reçoit l''avertissement du pilleur',
    pg_temp.peines(2), p || ',' || a);
end;
$$;

do $$
declare
  lien bigint;
begin
  lien := pg_temp.lier(5, 6, 1);
  perform pg_temp.piller(5, 6, 2);
  perform pg_temp.piller(5, 6, 3);
  perform pg_temp.fermer(6, lien, 3.5);
  perform pg_temp.piller(5, 6, 4);
  perform pg_temp.egal('prévenu avant le troisième : les deux amis sont jugés',
    pg_temp.verdicts(5, 6), 'juge tricheur nourrissiere 3');
  perform pg_temp.egal('qui pille est averti', pg_temp.peines(5), 'avertissement tricheur jeu');
  perform pg_temp.egal('l''ami pillé est averti', pg_temp.peines(6),
    'avertissement_pille nourrissiere jeu');

  perform pg_temp.lier(7, 8, 1);
  perform pg_temp.piller(7, 8, 2);
  perform pg_temp.piller(7, 8, 3);
  perform pg_temp.piller(8, 7, 3.2);
  perform pg_temp.egal('une revanche gagnée : la fenêtre ne s''ouvre plus', pg_temp.prevenu(8, 3.5), 'personne');
  perform pg_temp.egal('une revanche gagnée : qui pille n''est plus prévenu', pg_temp.prevenu(7, 3.5), 'personne');
  perform pg_temp.piller(7, 8, 4);
  perform pg_temp.egal('un retour dans la semaine : pas de signalement', pg_temp.verdicts(7, 8), 'rien');

  lien := pg_temp.lier(9, 10, 1);
  perform pg_temp.piller(9, 10, 2);
  perform pg_temp.piller(9, 10, 3);
  perform pg_temp.fermer(10, lien, 3.1);
  perform pg_temp.piller(10, 9, 3.2, 1, false);
  perform pg_temp.lancer(10, 9, 3.6, 20);
  perform pg_temp.piller(9, 10, 4);
  perform pg_temp.egal('prévenu, revanche perdue et une autre en route : jugé',
    pg_temp.verdicts(9, 10), 'juge tricheur nourrissiere 3');

  perform pg_temp.piller(11, 12, 1);
  perform pg_temp.piller(11, 12, 1.5);
  perform pg_temp.lancer(11, 12, 2.9, 6);
  perform pg_temp.lier(11, 12, 3);
  perform public.regler_attaque(t.id, '[]', '{"fought":true,"attackerWon":true,"loot":5}', null,
    7 * 86400000, 3, 30)
  from public.attaques t
  where t.attaquant = pg_temp.tr(11) and t.etat = 'en_route';
  perform pg_temp.egal('amitié acceptée pendant le trajet : rien', pg_temp.verdicts(11, 12), 'rien');
  perform pg_temp.piller(11, 12, 3.5);
  perform pg_temp.egal('trois pillages d''avant l''amitié, puis un pendant : rien',
    pg_temp.verdicts(11, 12), 'rien');
  perform pg_temp.egal('un seul pillage compté : personne n''est prévenu', pg_temp.prevenu(12, 3.6), 'personne');
  perform pg_temp.piller(11, 12, 3.7);
  perform pg_temp.egal('deux comptés : l''ami pillé est prévenu', pg_temp.prevenu(12, 3.8), '[] [11]');

  perform pg_temp.lier(13, 14, 1, 5);
  perform pg_temp.piller(13, 14, 6);
  perform pg_temp.piller(13, 14, 7);
  perform pg_temp.egal('amitié finie : qui pille reste prévenu sept jours', pg_temp.prevenu(13, 7.5), '[14] []');
  perform pg_temp.egal('amitié finie : l''ami pillé n''a plus de fenêtre', pg_temp.prevenu(14, 7.5), 'personne');
  perform pg_temp.egal('sept jours après la fin : plus personne n''est prévenu', pg_temp.prevenu(13, 12.01), 'personne');
  perform pg_temp.piller(13, 14, 8);
  perform pg_temp.egal('amitié finie puis trois pillages dans la semaine : qui pille est jugé, lui seul',
    pg_temp.verdicts(13, 14), 'juge tricheur pas_concerne 3');

  perform pg_temp.lier(15, 16, 1, 2);
  perform pg_temp.piller(15, 16, 17);
  perform pg_temp.piller(15, 16, 17.5);
  perform pg_temp.piller(15, 16, 18);
  perform pg_temp.egal('quinze jours après la fin : rien', pg_temp.verdicts(15, 16), 'rien');

  lien := pg_temp.lier(18, 17, 1);
  perform pg_temp.fermer(17, lien, 3);
  perform pg_temp.piller(18, 17, 15);
  perform pg_temp.piller(18, 17, 16);
  perform pg_temp.piller(18, 17, 18);
  perform pg_temp.egal('fenêtre fermée au jour 3, trois pillages du jour 15 au jour 18 : jugé',
    pg_temp.verdicts(18, 17), 'juge tricheur nourrissiere 3');

  lien := pg_temp.lier(19, 20, 1);
  perform pg_temp.piller(19, 20, 2);
  perform pg_temp.piller(19, 20, 3);
  perform pg_temp.fermer(20, lien, 4.04);
  perform pg_temp.piller(19, 20, 4, 2);
  perform pg_temp.egal('attaque partie avant qu''il ferme la fenêtre : pas jugé',
    pg_temp.verdicts(19, 20), 'juge tricheur pas_concerne 3');
end;
$$;

do $$
declare
  lien bigint;
  neuf bigint;
begin
  lien := pg_temp.lier(21, 22, 1);
  perform pg_temp.piller(21, 22, 2);
  perform pg_temp.piller(21, 22, 3);
  perform pg_temp.fermer(22, lien, 3.5);
  perform pg_temp.delier(lien, 4.04);
  perform pg_temp.piller(21, 22, 4, 2);
  perform pg_temp.egal('amitié finie pendant le trajet : lui pas jugé, l''autre jugé',
    pg_temp.verdicts(21, 22), 'juge tricheur pas_concerne 3');
  perform pg_temp.egal('amitié finie pendant le trajet : aucune sanction pour lui', pg_temp.peines(22), 'aucune');

  lien := pg_temp.lier(23, 24, 1);
  perform pg_temp.piller(23, 24, 2);
  perform pg_temp.piller(23, 24, 3);
  perform pg_temp.fermer(24, lien, 3.5);
  perform pg_temp.delier(lien, 4.2);
  perform pg_temp.piller(23, 24, 4, 2);
  perform pg_temp.egal('amitié finie après l''heure du combat, avant son règlement : jugé',
    pg_temp.verdicts(23, 24), 'juge tricheur nourrissiere 3');

  lien := pg_temp.lier(25, 26, 1);
  perform pg_temp.piller(25, 26, 2);
  perform pg_temp.piller(25, 26, 3);
  perform pg_temp.fermer(26, lien, 3.5);
  perform pg_temp.delier(lien, 4);
  neuf := pg_temp.lier(25, 26, 5);
  perform pg_temp.piller(25, 26, 6);
  perform pg_temp.egal('amitié reprise, ancienne fenêtre fermée : pas jugé',
    pg_temp.verdicts(25, 26), 'juge tricheur pas_concerne 3');
  perform pg_temp.egal('amitié reprise : une fenêtre neuve, une seule fois', pg_temp.prevenu(26, 6.2), '[] [25]');
  perform pg_temp.fermer(26, neuf, 6.5);
  perform pg_temp.piller(25, 26, 7);
  perform pg_temp.egal('la fenêtre neuve fermée : jugé', pg_temp.verdicts(25, 26),
    'juge tricheur nourrissiere 4');

  lien := pg_temp.lier(27, 28, 1);
  perform pg_temp.piller(27, 28, 2);
  perform pg_temp.piller(27, 28, 3);
  perform pg_temp.fermer(28, lien, 3.5);
  perform pg_temp.delier(lien, 4);
  perform pg_temp.lier(27, 28, 5);
  perform pg_temp.piller(27, 28, 4.9, 6);
  perform pg_temp.egal('attaque partie entre deux amitiés, combat pendant la seconde : pas jugé',
    pg_temp.verdicts(27, 28), 'juge tricheur pas_concerne 3');

  lien := pg_temp.lier(29, 30, -9);
  update public.amities set grand_vu_le = pg_temp.jour_t(-1) where numero = lien;
  perform pg_temp.piller(29, 30, 2);
  perform pg_temp.piller(29, 30, 3);
  perform pg_temp.egal('fenêtre fermée la saison d''avant : elle s''ouvre encore', pg_temp.prevenu(30, 3.5), '[] [29]');
  perform pg_temp.piller(29, 30, 4);
  perform pg_temp.egal('fenêtre fermée la saison d''avant : pas jugé', pg_temp.verdicts(29, 30),
    'juge tricheur pas_concerne 3');
  perform pg_temp.fermer(30, lien, 4.5);
  perform pg_temp.piller(29, 30, 5);
  perform pg_temp.egal('refermée cette saison : jugé', pg_temp.verdicts(29, 30),
    'juge tricheur nourrissiere 4');

  lien := pg_temp.lier(31, 32, 1);
  perform pg_temp.piller(31, 32, 2);
  perform pg_temp.piller(31, 32, 3);
  perform pg_temp.egal('avant la fin de l''amitié : la fenêtre est là', pg_temp.prevenu(32, 3.5), '[] [31]');
  perform pg_temp.delier(lien, 4);
  perform pg_temp.egal('fenêtre pas fermée, puis amitié finie : elle ne s''ouvre plus', pg_temp.prevenu(32, 4.1), 'personne');
  if public.voir_avertissement_ami(pg_temp.tr(32), lien, pg_temp.saison_t()) then
    raise exception 'ECHEC : la fenêtre d''une amitié finie se ferme encore';
  end if;
end;
$$;

do $$
declare
  avant bigint;
begin
  select s.id into strict avant from public.saisons s where s.debut = '2003-05-01 00:00+00';
  perform pg_temp.lier(33, 34, -9);
  perform pg_temp.meme_adresse(35, '3');
  perform pg_temp.meme_adresse(36, '3');
  perform pg_temp.piller(33, 34, -2, 1, true, avant);
  perform pg_temp.piller(33, 34, -1, 1, true, avant);
  perform pg_temp.piller(35, 36, -2, 1, true, avant);
  perform pg_temp.piller(35, 36, -1, 1, true, avant);
  perform pg_temp.egal('deux pillages la saison d''avant : qui pille n''est pas prévenu', pg_temp.prevenu(33, 0.1), 'personne');
  perform pg_temp.egal('deux pillages la saison d''avant : l''ami pillé non plus', pg_temp.prevenu(34, 0.1), 'personne');
  perform pg_temp.piller(33, 34, 1);
  perform pg_temp.piller(35, 36, 1);
  perform pg_temp.egal('deux pillages la saison d''avant puis un : rien entre amis',
    pg_temp.verdicts(33, 34), 'rien');
  perform pg_temp.egal('deux pillages la saison d''avant puis un : rien à la même adresse',
    pg_temp.verdicts(35, 36, 'meme_ip_pillages'), 'rien');
  perform pg_temp.piller(36, 35, 0.5, 1, true, avant);
  perform pg_temp.piller(35, 36, 1.1);
  perform pg_temp.piller(35, 36, 1.2);
  perform pg_temp.egal('un retour la saison d''avant ne vaut pas : la même adresse est jugée',
    pg_temp.verdicts(35, 36, 'meme_ip_pillages'), 'juge tricheur nourrissiere 3');
end;
$$;

do $$
declare
  g constant uuid := pg_temp.tr(99);
  s constant bigint := pg_temp.saison_t();
  v_paire record;
  lien bigint;
  avant jsonb;
  apres jsonb;
begin
  for v_paire in
    select * from (values (37, 38, true), (39, 40, false), (41, 42, true), (59, 60, true))
      t (de, vers, ferme)
  loop
    lien := pg_temp.lier(v_paire.de, v_paire.vers, 0.5);
    perform pg_temp.piller(v_paire.vers, v_paire.de, 1);
    perform pg_temp.piller(v_paire.de, v_paire.vers, 9);
    perform pg_temp.piller(v_paire.de, v_paire.vers, 10);
    if v_paire.ferme then
      perform pg_temp.fermer(v_paire.vers, lien, 10.5);
    end if;
    perform pg_temp.piller(v_paire.de, v_paire.vers, 11);
    perform pg_temp.egal('un butin pris plus tôt dans la saison : à regarder, jamais jugé seul',
      pg_temp.verdicts(v_paire.de, v_paire.vers), 'a_regarder 3');
    perform pg_temp.egal('à regarder : aucune sanction pour qui pille', pg_temp.peines(v_paire.de), 'aucune');
    perform pg_temp.egal('à regarder : aucune sanction pour l''ami pillé', pg_temp.peines(v_paire.vers), 'aucune');
  end loop;

  avant := public.lire_triche_et_sanctions(g, s, date '2003-06-12', 20);
  apres := public.lire_triche_et_amis(g, s, date '2003-06-12', 20);
  if avant is null
    or avant::text ~ 'amis_pillages|avertissement_pille|nourrissiere|"ami"|amisPilles' then
    raise exception 'ECHEC : le serveur d''avant lit ce qu''il refuserait : %', avant;
  end if;
  if (select count(*) from jsonb_array_elements(apres -> 'signalements') r
      where r ->> 'sorte' = 'amis_pillages') <> 4
    or exists (select 1 from jsonb_array_elements(apres -> 'signalements') r,
      jsonb_array_elements(r -> 'comptes') e
      where r ->> 'sorte' = 'amis_pillages' and not (e ->> 'ami')::boolean) then
    raise exception 'ECHEC : le gardien ne lit pas les pillages entre amis : %', apres;
  end if;
  if not exists (select 1 from jsonb_array_elements(apres -> 'sanctions') e
      where e ->> 'sorte' = 'avertissement_pille' and e ->> 'role' = 'nourrissiere') then
    raise exception 'ECHEC : le gardien ne lit pas la sanction de l''ami pillé : %', apres;
  end if;
  if (apres -> 'mesures' ->> 'amisPilles')::bigint is distinct from (
      select count(*) from public.signalements_comptes c
      join public.signalements_triche t on t.id = c.signalement
      where t.saison = s and t.sorte = 'amis_pillages' and c.verdict = 'nourrissiere')
    or (apres -> 'mesures' ->> 'avertissements')::bigint is distinct from (
      select count(*) from public.sanctions x where x.saison = s)
    or (avant -> 'mesures' ->> 'avertissements')::bigint is distinct from (
      select count(*) from public.sanctions x where x.saison = s and x.sorte = 'avertissement') then
    raise exception 'ECHEC : les mesures de la saison sont fausses : %, %', avant, apres;
  end if;
  if public.lire_triche_et_amis(pg_temp.tr(1), s, date '2003-06-12', 20) is not null then
    raise exception 'ECHEC : un joueur lit la vue du gardien';
  end if;

  for v_paire in
    select * from (values
      (37, 38, 'nourrissiere', 'avertissement_pille nourrissiere gardien', 'jugé par le gardien, prévenu : averti'),
      (39, 40, 'nourrissiere', 'aucune', 'jugé par le gardien, jamais prévenu : aucune sanction'),
      (59, 60, 'pas_concerne', 'aucune', 'pas concerné, dit le gardien : aucune sanction')
    ) t (de, vers, verdict, attendu, quoi)
  loop
    perform pg_temp.juger_amis(v_paire.de, v_paire.vers, v_paire.verdict, 11.5);
    perform pg_temp.egal('le verdict du gardien est gardé', pg_temp.verdicts(v_paire.de, v_paire.vers),
      'juge tricheur ' || v_paire.verdict || ' 3');
    perform pg_temp.egal(v_paire.quoi, pg_temp.peines(v_paire.vers), v_paire.attendu);
    perform pg_temp.egal('le gardien avertit qui pille', pg_temp.peines(v_paire.de),
      'avertissement tricheur gardien');
    perform pg_temp.piller(v_paire.de, v_paire.vers, 12);
    perform pg_temp.egal('un pillage de plus : le jeu ne change pas le verdict du gardien',
      pg_temp.verdicts(v_paire.de, v_paire.vers), 'juge tricheur ' || v_paire.verdict || ' 4');
    perform pg_temp.egal('un pillage de plus : aucune sanction de plus', pg_temp.peines(v_paire.vers), v_paire.attendu);
  end loop;
  perform pg_temp.egal('aucune cellule effacée : qui pille, jugé par le gardien', pg_temp.cellule(37), '6 4 37');
  perform pg_temp.egal('aucune cellule effacée : l''ami pillé, jugé par le gardien', pg_temp.cellule(38), '6 4 38');

  if public.ecarter_signalement(g, pg_temp.signalement_de(41)) is distinct from true then
    raise exception 'ECHEC : le gardien n''écarte pas des pillages entre amis';
  end if;
  update public.amities f set grand_vu_le = null where f.petit = pg_temp.tr(41);
  perform pg_temp.piller(41, 42, 12);
  perform pg_temp.egal('« Pas de triche » : les pillages suivants ne rouvrent rien',
    pg_temp.verdicts(41, 42), 'ecarte 3');
  perform pg_temp.egal('« Pas de triche » : qui pille n''est plus prévenu', pg_temp.prevenu(41, 12.1), 'personne');
  perform pg_temp.egal('« Pas de triche » : l''ami pillé non plus', pg_temp.prevenu(42, 12.1), 'personne');
end;
$$;

do $$
declare
  p constant text := 'avertissement_pille nourrissiere gardien';
  s constant bigint := pg_temp.saison_t();
  lien bigint;
  ident bigint;
  jour integer;
begin
  lien := pg_temp.lier(61, 62, 0.5);
  foreach jour in array array[1, 2, 3] loop
    perform pg_temp.piller(61, 62, jour);
  end loop;
  perform pg_temp.fermer(62, lien, 4);
  perform pg_temp.piller(62, 61, 5);
  foreach jour in array array[13, 14, 15] loop
    perform pg_temp.piller(61, 62, jour);
  end loop;
  perform pg_temp.egal('jugé par le jeu, puis un retour, puis trois pillages : le gardien regarde',
    pg_temp.verdicts(61, 62), 'a_regarder 3');
  perform pg_temp.egal('rouvert : aucune sanction pour l''ami pillé', pg_temp.peines(62), 'aucune');
  perform pg_temp.juger_amis(61, 62, 'nourrissiere', 15.5);
  perform pg_temp.egal('rouvert, puis « Nourrissière » : l''ami pillé est averti', pg_temp.peines(62), p);
  perform pg_temp.egal('rouvert : qui pille n''a pas de deuxième sanction', pg_temp.peines(61),
    'avertissement tricheur jeu');

  lien := pg_temp.lier(65, 66, 0.5);
  foreach jour in array array[1, 2, 3] loop
    perform pg_temp.piller(65, 66, jour);
  end loop;
  perform pg_temp.piller(66, 65, 5);
  foreach jour in array array[13, 14, 15] loop
    perform pg_temp.piller(65, 66, jour);
  end loop;
  perform pg_temp.egal('jugé par le jeu, un retour, trois pillages, jamais prévenu : rien ne se rouvre',
    pg_temp.verdicts(65, 66), 'juge tricheur pas_concerne 3');
  perform pg_temp.fermer(66, lien, 15.5);
  perform pg_temp.piller(65, 66, 16);
  perform pg_temp.egal('prévenu ensuite, puis un pillage : le gardien regarde',
    pg_temp.verdicts(65, 66), 'a_regarder 4');
  perform pg_temp.juger_amis(65, 66, 'pas_concerne', 16.5);
  perform pg_temp.piller(65, 66, 17);
  perform pg_temp.egal('« Pas concerné », dit le gardien : un pillage de plus ne rouvre rien',
    pg_temp.verdicts(65, 66), 'juge tricheur pas_concerne 5');
  perform pg_temp.egal('« Pas concerné », dit le gardien : aucune sanction', pg_temp.peines(66), 'aucune');

  lien := pg_temp.lier(63, 64, 0.5);
  perform pg_temp.piller(64, 63, 1);
  perform pg_temp.piller(63, 64, 9);
  perform pg_temp.piller(63, 64, 10);
  perform pg_temp.fermer(64, lien, 10.5);
  perform pg_temp.piller(63, 64, 11);
  perform pg_temp.delier(lien, 11.5);
  perform pg_temp.piller(63, 64, 12);
  perform pg_temp.egal('jugeable au troisième pillage, amitié finie, puis un quatrième : à regarder',
    pg_temp.verdicts(63, 64), 'a_regarder 4');
  perform pg_temp.juger_amis(63, 64, 'nourrissiere', 12.5);
  perform pg_temp.egal('jugeable au troisième pillage, amitié finie, puis un quatrième : le gardien l''avertit',
    pg_temp.peines(64), p);

  perform pg_temp.meme_adresse(n, m)
  from (values (67, '8'), (68, '8'), (69, '9'), (70, '9'), (73, 'a'), (74, 'a')) t (n, m);

  perform pg_temp.lier(67, 68, 0.5);
  perform pg_temp.piller(68, 67, 1);
  foreach jour in array array[9, 10, 11] loop
    perform pg_temp.piller(67, 68, jour);
  end loop;
  perform pg_temp.egal('amis de la même adresse, un retour plus tôt : à regarder',
    pg_temp.verdicts(67, 68, 'meme_ip_pillages'), 'a_regarder 3');
  perform pg_temp.egal('même adresse, déjà signalés : qui pille n''est plus prévenu', pg_temp.prevenu(67, 11.1), 'personne');
  perform pg_temp.egal('même adresse, déjà signalés : l''ami pillé non plus', pg_temp.prevenu(68, 11.1), 'personne');
  select t.id into strict ident
  from public.signalements_triche t
  join public.signalements_comptes c on c.signalement = t.id
  where t.saison = s and t.sorte = 'meme_ip_pillages' and c.joueur = pg_temp.tr(67);
  perform pg_temp.ecarter(ident, 11.5);
  perform pg_temp.piller(67, 68, 12);
  perform pg_temp.piller(67, 68, 13);
  perform pg_temp.egal('même adresse, écartés, puis deux pillages : qui pille n''est pas prévenu', pg_temp.prevenu(67, 13.1), 'personne');
  perform pg_temp.egal('même adresse, écartés, puis deux pillages : l''ami pillé non plus', pg_temp.prevenu(68, 13.1), 'personne');
  perform pg_temp.piller(67, 68, 14);
  perform pg_temp.egal('même adresse, écartés, puis trois pillages : rien entre amis', pg_temp.verdicts(67, 68), 'rien');
  perform pg_temp.egal('même adresse, écartés, puis trois pillages : le signalement écarté ne bouge pas',
    pg_temp.verdicts(67, 68, 'meme_ip_pillages'), 'ecarte 3');
  delete from public.marques_adresse m where m.joueur in (pg_temp.tr(67), pg_temp.tr(68));
  perform pg_temp.piller(67, 68, 14.5);
  perform pg_temp.egal('écartés à la même adresse, puis pillages neufs, puis sans elle : signalés entre amis',
    pg_temp.verdicts(67, 68), 'a_regarder 4');

  perform pg_temp.lier(69, 70, 1);
  foreach jour in array array[2, 3, 4, 5, 6] loop
    perform pg_temp.piller(69, 70, jour);
  end loop;
  perform pg_temp.egal('amis de la même adresse : jugés', pg_temp.verdicts(69, 70, 'meme_ip_pillages'),
    'juge tricheur nourrissiere 5');
  perform pg_temp.egal('même adresse, jugés, puis deux pillages : qui pille n''est pas prévenu', pg_temp.prevenu(69, 6.1), 'personne');
  perform pg_temp.egal('même adresse, jugés, puis deux pillages : l''ami pillé non plus', pg_temp.prevenu(70, 6.1), 'personne');
  delete from public.marques_adresse m where m.joueur in (pg_temp.tr(69), pg_temp.tr(70));
  perform pg_temp.piller(69, 70, 6.5);
  perform pg_temp.egal('jugés à la même adresse, puis sans elle : leurs pillages ne recomptent pas entre amis',
    pg_temp.verdicts(69, 70), 'rien');

  insert into public.signalements_triche (saison, sorte) values (s, 'meme_ip_pillages')
  returning id into ident;
  insert into public.signalements_comptes (signalement, joueur, role) values
    (ident, pg_temp.tr(71), 'profite'), (ident, pg_temp.tr(72), 'profite'), (ident, pg_temp.tr(98), 'pille');
  perform pg_temp.lier(71, 72, 1);
  perform pg_temp.piller(71, 72, 2);
  perform pg_temp.piller(71, 72, 3);
  perform pg_temp.egal('voisins d''un signalement sans adresse commune : qui pille est prévenu', pg_temp.prevenu(71, 3.1), '[72] []');
  perform pg_temp.egal('voisins d''un signalement sans adresse commune : l''ami pillé aussi', pg_temp.prevenu(72, 3.1), '[] [71]');
  perform pg_temp.piller(71, 72, 4);
  perform pg_temp.egal('voisins d''un signalement sans adresse commune : signalés entre amis',
    pg_temp.verdicts(71, 72), 'juge tricheur pas_concerne 3');

  perform pg_temp.lier(75, 76, 0.5);
  perform pg_temp.piller(76, 75, 1);
  foreach jour in array array[9, 10, 11] loop
    perform pg_temp.piller(75, 76, jour);
  end loop;
  perform pg_temp.ecarter(pg_temp.signalement_de(75), 11.5);
  perform pg_temp.meme_adresse(75, 'b');
  perform pg_temp.meme_adresse(76, 'b');
  perform pg_temp.piller(75, 76, 12);
  perform pg_temp.egal('écartés entre amis : ces pillages ne recomptent pas à la même adresse, un pillage neuf',
    pg_temp.verdicts(75, 76, 'meme_ip_pillages'), 'rien');
  perform pg_temp.piller(75, 76, 13);
  perform pg_temp.egal('écartés entre amis : ces pillages ne recomptent pas à la même adresse, deux pillages neufs',
    pg_temp.verdicts(75, 76, 'meme_ip_pillages'), 'rien');
  perform pg_temp.piller(75, 76, 14);
  perform pg_temp.egal('écartés entre amis, puis trois pillages neufs à la même adresse : à regarder',
    pg_temp.verdicts(75, 76, 'meme_ip_pillages'), 'a_regarder 3');

  perform pg_temp.lier(77, 78, 0.5);
  perform pg_temp.piller(78, 77, 1);
  foreach jour in array array[9, 10, 11] loop
    perform pg_temp.piller(77, 78, jour);
  end loop;
  perform pg_temp.meme_adresse(77, 'c');
  perform pg_temp.meme_adresse(78, 'c');
  perform pg_temp.piller(77, 78, 11.5);
  perform pg_temp.egal('à regarder entre amis, puis la même adresse : un seul signalement',
    pg_temp.verdicts(77, 78, 'meme_ip_pillages'), 'rien');
  perform pg_temp.egal('à regarder entre amis, puis la même adresse : le pillage neuf y entre',
    pg_temp.verdicts(77, 78), 'a_regarder 4');

  perform pg_temp.lier(73, 74, 0.5);
  perform pg_temp.piller(74, 73, 1);
  foreach jour in array array[9, 10, 11] loop
    perform pg_temp.piller(73, 74, jour);
  end loop;
  delete from public.marques_adresse m where m.joueur in (pg_temp.tr(73), pg_temp.tr(74));
  perform pg_temp.piller(73, 74, 11.5);
  perform pg_temp.egal('à regarder à la même adresse, puis sans elle : un seul signalement',
    pg_temp.verdicts(73, 74), 'rien');
  perform pg_temp.egal('à regarder à la même adresse, puis sans elle : il reste à regarder',
    pg_temp.verdicts(73, 74, 'meme_ip_pillages'), 'a_regarder 3');

  perform pg_temp.lier(79, 80, 0.5);
  perform pg_temp.piller(82, 79, 1);
  perform pg_temp.meme_adresse(79, 'd');
  perform pg_temp.meme_adresse(82, 'd');
  foreach jour in array array[9, 10, 11] loop
    perform pg_temp.piller(79, 82, jour);
  end loop;
  perform pg_temp.meme_adresse(82, 'e');
  perform pg_temp.meme_adresse(80, 'e');
  perform pg_temp.piller(82, 80, 11.2);
  perform pg_temp.piller(82, 80, 11.4);
  perform pg_temp.piller(82, 80, 11.6);
  perform pg_temp.egal('trois comptes, un signalement ouvert : l''un profite',
    pg_temp.verdicts(79, 80, 'meme_ip_pillages'), 'a_regarder 3');
  perform pg_temp.egal('trois comptes, un signalement ouvert : le troisième profite aussi',
    pg_temp.verdicts(82, 80, 'meme_ip_pillages'), 'a_regarder 3');
  perform pg_temp.piller(79, 80, 12);
  perform pg_temp.piller(79, 80, 13);
  perform pg_temp.egal('voisins d''un signalement, l''un profite et l''autre est pillé, sans adresse commune : qui pille est prévenu',
    pg_temp.prevenu(79, 13.1), '[80] []');
  perform pg_temp.egal('voisins d''un signalement, l''un profite et l''autre est pillé, sans adresse commune : l''ami pillé aussi',
    pg_temp.prevenu(80, 13.1), '[] [79]');
  perform pg_temp.piller(79, 80, 14);
  perform pg_temp.egal('voisins d''un signalement, l''un profite et l''autre est pillé, sans adresse commune : signalés entre amis',
    pg_temp.verdicts(79, 80), 'juge tricheur pas_concerne 3');

  delete from public.marques_adresse m where m.joueur in (pg_temp.tr(79), pg_temp.tr(82));
  perform pg_temp.lier(79, 82, 0.5);
  perform pg_temp.piller(79, 82, 14.5);
  perform pg_temp.egal('trois comptes, marques effacées, un pillage de plus : ceux de la même adresse ne recomptent pas entre amis',
    pg_temp.verdicts(79, 82), 'rien');

  perform pg_temp.meme_adresse(n, 'f') from unnest(array[84, 86, 89, 90]) n;
  perform pg_temp.lier(84, 86, 0.5);
  perform pg_temp.piller(90, 84, 1);
  perform pg_temp.piller(86, 89, 1);
  foreach jour in array array[9, 10, 11] loop
    perform pg_temp.piller(84, 90, jour);
    perform pg_temp.piller(89, 86, jour);
  end loop;
  perform pg_temp.piller(84, 89, 11.2);
  perform pg_temp.piller(84, 89, 11.4);
  perform pg_temp.piller(84, 89, 11.6);
  select t.id into strict ident
  from public.signalements_triche t
  join public.signalements_comptes c on c.signalement = t.id
  where t.saison = s and t.sorte = 'meme_ip_pillages' and c.joueur = pg_temp.tr(86);
  perform pg_temp.ecarter(ident, 12);
  perform pg_temp.piller(90, 86, 12.2);
  perform pg_temp.piller(90, 86, 12.4);
  perform pg_temp.piller(90, 86, 12.6);
  perform pg_temp.egal('une paire dans un signalement ouvert, et dans un autre plus récent, écarté',
    pg_temp.verdicts(84, 86, 'meme_ip_pillages'), 'a_regarder 3,ecarte 3');
  perform pg_temp.piller(84, 86, 13);
  perform pg_temp.piller(84, 86, 13.2);
  perform pg_temp.piller(84, 86, 13.4);
  delete from public.marques_adresse m where m.joueur in (pg_temp.tr(84), pg_temp.tr(86));
  perform pg_temp.piller(84, 86, 13.6);
  perform pg_temp.egal('un signalement ouvert passe devant un écarté plus récent : ses pillages ne recomptent pas entre amis',
    pg_temp.verdicts(84, 86), 'rien');
end;
$$;

do $$
declare
  g constant uuid := pg_temp.tr(99);
  s constant bigint := pg_temp.saison_t();
  lien bigint;
  lu jsonb;
begin
  perform pg_temp.meme_adresse(n, m)
  from (values (43, '4'), (44, '4'), (45, '5'), (46, '5'), (49, '6'), (50, '6')) t (n, m);

  perform pg_temp.lier(43, 44, 1);
  perform pg_temp.piller(43, 44, 2);
  perform pg_temp.piller(43, 44, 3);
  perform pg_temp.piller(43, 44, 4);
  perform pg_temp.egal('amis de la même adresse, fenêtre jamais fermée : jugés comme aujourd''hui',
    pg_temp.verdicts(43, 44, 'meme_ip_pillages'), 'juge tricheur nourrissiere 3');
  perform pg_temp.egal('amis de la même adresse : un seul signalement', pg_temp.verdicts(43, 44), 'rien');
  perform pg_temp.egal('amis de la même adresse : la nourrissière garde sa règle', pg_temp.peines(44), 'aucune');

  lien := pg_temp.lier(45, 46, 1);
  perform pg_temp.piller(45, 46, 2);
  perform pg_temp.piller(45, 46, 3);
  perform pg_temp.fermer(46, lien, 3.5);
  perform pg_temp.delier(lien, 4.04);
  perform pg_temp.piller(45, 46, 4, 2);
  perform pg_temp.egal('même adresse, amitié finie pendant le trajet : jugé quand même',
    pg_temp.verdicts(45, 46, 'meme_ip_pillages'), 'juge tricheur nourrissiere 3');

  perform pg_temp.lier(47, 48, 1);
  perform pg_temp.piller(47, 48, 2);
  perform pg_temp.piller(47, 48, 2.5);
  perform pg_temp.piller(47, 48, 3);
  perform pg_temp.egal('deux amis jugés avant que leur adresse commune se voie',
    pg_temp.verdicts(47, 48), 'juge tricheur pas_concerne 3');
  perform pg_temp.meme_adresse(47, '7');
  perform pg_temp.meme_adresse(48, '7');
  perform pg_temp.piller(47, 48, 3.5);
  perform pg_temp.piller(47, 48, 4);
  perform pg_temp.egal('adresse commune vue après un premier jugement : les pillages jugés ne recomptent pas',
    pg_temp.verdicts(47, 48, 'meme_ip_pillages'), 'rien');
  perform pg_temp.piller(47, 48, 4.5);
  perform pg_temp.egal('trois pillages neufs à la même adresse : signalés',
    pg_temp.verdicts(47, 48, 'meme_ip_pillages'), 'juge tricheur nourrissiere 3');

  perform pg_temp.lier(49, 50, 1);
  perform pg_temp.piller(49, 50, 2);
  perform pg_temp.piller(49, 50, 2.5);
  perform pg_temp.piller(49, 50, 3);
  delete from public.marques_adresse m where m.joueur = pg_temp.tr(49);
  perform pg_temp.piller(49, 50, 3.5);
  perform pg_temp.piller(49, 50, 4);
  perform pg_temp.egal('jugés à la même adresse : leurs pillages ne recomptent pas entre amis',
    pg_temp.verdicts(49, 50), 'rien');

  perform pg_temp.lier(51, 52, -20, -10);
  perform pg_temp.lier(53, 54, 1, 2);
  perform public.signaler(s, 'meme_ip', jsonb_build_array(
    jsonb_build_object('joueur', pg_temp.tr(b)), jsonb_build_object('joueur', pg_temp.tr(b + 1))))
  from unnest(array[51, 53, 55]) b;
  lu := public.lire_triche_et_amis(g, s, date '2003-06-12', 20);
  perform pg_temp.egal('la même adresse dit au gardien qui est ami, cette saison seulement', (
    select string_agg(concat_ws(' ', e ->> 'place', e ->> 'ami'), ',' order by (e ->> 'place')::integer)
    from jsonb_array_elements(lu -> 'signalements') r, jsonb_array_elements(r -> 'comptes') e
    where r ->> 'sorte' = 'meme_ip'
  ), '51 false,52 false,53 true,54 true,55 false,56 false');
  if lu::text like '%' || pg_temp.tr(53) || '%' then
    raise exception 'ECHEC : un identifiant de compte sort vers le gardien (B-18)';
  end if;

  perform pg_temp.lier(57, 58, 1);
  perform pg_temp.piller(57, 58, 2);
  perform pg_temp.piller(57, 58, 3);
  perform pg_temp.egal('un ami du même océan : sa place', pg_temp.prevenu(57, 3.5), '[58] []');
  update public.places set monde = 92 where joueur = pg_temp.tr(58);
  perform pg_temp.egal('un ami d''un autre océan : jamais sa place', pg_temp.prevenu(57, 3.5), 'personne');
  perform pg_temp.egal('un joueur sans place : rien', pg_temp.prevenu(98, 3), 'personne');
end;
$$;

do $$
declare
  v_visiteur constant uuid := pg_temp.tr(81);
  v_compte constant uuid := pg_temp.tr(85);
  s constant bigint := pg_temp.saison_t();
  rendu boolean;
begin
  insert into public.etats_joueur (joueur, saison, etat, version)
  values (v_visiteur, s, '{"tier":4,"counters":{"harvests":3}}', 1);
  insert into public.amities (petit, grand, cree_le, petit_vu_le, grand_vu_le) values
    (pg_temp.tr(80), v_visiteur, pg_temp.jour_t(1), pg_temp.jour_t(2), pg_temp.jour_t(3)),
    (v_visiteur, pg_temp.tr(83), pg_temp.jour_t(1), pg_temp.jour_t(3), pg_temp.jour_t(2)),
    (v_visiteur, pg_temp.tr(87), pg_temp.jour_t(1), pg_temp.jour_t(3), pg_temp.jour_t(2)),
    (v_visiteur, pg_temp.tr(88), pg_temp.jour_t(1), pg_temp.jour_t(3), pg_temp.jour_t(2)),
    (v_compte, pg_temp.tr(88), pg_temp.jour_t(1), null, pg_temp.jour_t(4));
  insert into public.sanctions (saison, joueur, sorte, role, par) values
    (s, v_visiteur, 'avertissement', 'tricheur', 'jeu'),
    (s, v_visiteur, 'avertissement_pille', 'nourrissiere', 'jeu'),
    (s, v_compte, 'avertissement', 'tricheur', 'gardien');

  rendu := pg_temp.reprendre(v_visiteur, v_compte, 30);
  perform pg_temp.egal('la partie passe au compte', rendu::text, 'true');
  perform pg_temp.egal('chacun garde son heure de fenêtre, rangé avant ou après son ami',
    pg_temp.heures_de(85), '80 soi 4 ami 3,83 soi 4 ami 3,87 soi 4 ami 3,88 soi ami 5');
  perform pg_temp.egal('les deux sortes de sanction suivent la partie, une de chaque',
    pg_temp.peines(85), 'avertissement_pille nourrissiere jeu,avertissement tricheur gardien');

  insert into public.etats_joueur (joueur, saison, etat, version)
  values (pg_temp.tr(95), s, '{"tier":4,"counters":{"harvests":3}}', 1);
  insert into public.amities (petit, grand, cree_le, petit_vu_le, grand_vu_le)
  values (pg_temp.tr(93), pg_temp.tr(95), pg_temp.jour_t(1), pg_temp.jour_t(2), pg_temp.jour_t(3));
  rendu := pg_temp.reprendre(pg_temp.tr(95), pg_temp.tr(91), 30);
  perform pg_temp.egal('la partie passe à un compte rangé avant l''ami', rendu::text, 'true');
  perform pg_temp.egal('chacun garde son heure de fenêtre, le visiteur passé de grand à petit',
    pg_temp.heures_de(91), '93 soi 4 ami 3');
end;
$$;

do $$
declare
  bornes text;
begin
  foreach bornes in array array[
    'null, 3, 30', '0, 3, 30', '2592000001, 3, 30', '1, null, 30', '1, 1, 30', '1, 51, 30',
    '1, 3, null', '1, 3, 0', '1, 3, 1001'
  ] loop
    begin
      execute format('select public.avertissements_ami(%L, 1, 1, %s)', pg_temp.tr(1), bornes);
      raise exception 'ECHEC : des bornes fausses sont acceptées : %', bornes;
    exception when invalid_parameter_value then null;
    end;
  end loop;
end;
$$;

do $$
declare
  v_internes constant text := 'pillages_sans_retour|avertir_ami_pille|signaler_amis|vue_triche'
    '|signalement_d_amis|meme_adresse_signalee|ami_pille_prevenu';
  un_role text;
  demande text;
begin
  foreach un_role in array array['authenticated', 'anon', 'service_role'] loop
    foreach demande in array array[
      'select public.pillages_sans_retour(1, ''amis_pillages'', gen_random_uuid(), gen_random_uuid(), 1, 1)',
      'select public.avertir_ami_pille(1, gen_random_uuid(), 1, ''jeu'')',
      'select public.signalement_d_amis(1, gen_random_uuid(), gen_random_uuid())',
      'select public.meme_adresse_signalee(1, gen_random_uuid(), gen_random_uuid())',
      'select public.ami_pille_prevenu(1, gen_random_uuid(), gen_random_uuid())',
      'select public.signaler_amis(1, gen_random_uuid(), gen_random_uuid(), 3, gen_random_uuid())',
      'select public.vue_triche(gen_random_uuid(), 1, current_date, 20, true)',
      'select public.regler_attaque(gen_random_uuid(), ''[]'', null, null, 1, 3, 30)',
      'select public.juger_signalement(gen_random_uuid(), 1, ''[]'', 20)',
      'select public.avertissements_ami(gen_random_uuid(), 1, 1, 1, 3, 30)',
      'select public.voir_avertissement_ami(gen_random_uuid(), 1, 1)',
      'select public.lire_triche_et_amis(gen_random_uuid(), 1, current_date, 20)',
      'select public.lire_triche_et_sanctions(gen_random_uuid(), 1, current_date, 20)'
    ] loop
      begin
        execute format('set local role %I', un_role);
        execute demande;
        if un_role <> 'service_role' or demande ~ v_internes then
          raise exception 'ECHEC : % peut faire : %', un_role, demande;
        end if;
      exception when insufficient_privilege then
        if un_role = 'service_role' and demande !~ v_internes then
          raise exception 'ECHEC : le serveur ne peut pas faire : %', demande;
        end if;
      end;
      reset role;
    end loop;
  end loop;
end;
$$;

set local enable_seqscan = off;
do $$
declare
  un constant uuid := pg_temp.tr(1);
  deux constant uuid := pg_temp.tr(2);
begin
  perform pg_temp.plan_par_index(format(
    'select count(*) from public.attaques a where a.attaquant = %L and a.defenseur = %L '
    'and a.saison = 1 and a.combat > 5 and a.etat = ''resolue''', un, deux), 'attaques', null);
  perform pg_temp.plan_par_index(format(
    'select 1 from public.amities f where f.petit = %L and f.grand = %L', un, deux), 'amities', null);
  perform pg_temp.plan_par_index(format(
    'select a.numero from public.amities a where a.finie_le is null and (a.petit = %1$L or a.grand = %1$L) '
    'order by a.numero limit 30', un), 'amities', null);
  perform pg_temp.plan_par_index(format(
    'select 1 from public.signalements_comptes c '
    'join public.signalements_comptes d on d.signalement = c.signalement '
    'join public.signalements_triche s on s.id = c.signalement '
    'where c.joueur = %L and d.joueur = %L and s.sorte = ''amis_pillages''', un, deux),
    'signalements_comptes', null);
  perform pg_temp.plan_par_index(format(
    'select 1 from public.signalements_comptes c where c.attaque = %L', un),
    'signalements_comptes', 'signalements_comptes_par_attaque');
end;
$$;
set local enable_seqscan = on;

reset role;
create function pg_temp.vi (n integer) returns uuid
language sql
as $$ select ('ffffffff-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;

create function pg_temp.restes () returns text
language sql
as $$
  select string_agg(right(u.id::text, 2), ' ' order by u.id)
  from auth.users u
  where u.id > 'ffffffff-0000-4000-8000-000000000000'
$$;

create function pg_temp.purger_les_essais (p_avant timestamptz) returns integer
language plpgsql
as $$
begin
  update public.passage_visiteurs set dernier = 'fffffffe-ffff-ffff-ffff-ffffffffffff' where seul;
  return public.purger_visiteurs(p_avant, 10000);
end;
$$;

create table public.essai_lien (joueur uuid references auth.users (id) on delete cascade);

do $$
declare
  avant constant timestamptz := now() - interval '30 days';
  il_y_a_30_jours constant bigint := (extract(epoch from avant) * 1000)::bigint;
  garde text;
  la_saison bigint;
  essais integer[];
  lignes text;
begin
  if not has_table_privilege(
      (select p.proowner from pg_catalog.pg_proc p
        where p.oid = 'public.purger_visiteurs(timestamptz, integer)'::regprocedure),
      'auth.users', 'DELETE') then
    raise exception 'ECHEC : le propriétaire de purger_visiteurs n''a pas le droit DELETE sur auth.users';
  end if;
  if (select depuis from public.passage_visiteurs) < now() - interval '1 day' then
    raise exception 'ECHEC : la purge vise des comptes créés avant la trace des parties';
  end if;

  select s.id into strict la_saison from public.saisons s order by s.debut desc limit 1;
  update public.passage_visiteurs set depuis = now() - interval '60 days' where seul;
  insert into auth.users (id, is_anonymous, created_at)
  select pg_temp.vi(n), n not in (4, 19), avant - interval '10 days' from generate_series(1, 12) n
  union all select pg_temp.vi(n), true, avant - interval '10 days' from generate_series(15, 18) n
  union all select pg_temp.vi(19), false, avant - interval '10 days';
  update auth.users set created_at = avant where id = pg_temp.vi(2);
  update auth.users set created_at = now() - interval '61 days' where id = pg_temp.vi(3);
  update auth.users set email = 'cinq@exemple.fr' where id = pg_temp.vi(5);
  update auth.users set email_change = 'six@exemple.fr' where id = pg_temp.vi(6);
  update auth.users set phone = '33600000016' where id = pg_temp.vi(16);
  update auth.users set phone_change = '33600000017' where id = pg_temp.vi(17);
  insert into auth.identities (provider_id, user_id, identity_data, provider)
  values ('dix-huit', pg_temp.vi(18), '{"sub":"dix-huit"}', 'google');
  insert into auth.users (id, is_anonymous, created_at) values (pg_temp.vi(14), true, null);

  perform public.enregistrer(pg_temp.vi(7), la_saison, 0, '{"counters":{"harvests":1}}', null, null);
  insert into public.planches (joueur, saison, planche) values (pg_temp.vi(8), 1000, '{}');
  perform public.enregistrer(pg_temp.vi(9), la_saison, 0, '{"counters":{"harvests":1}}', null, null);
  if public.transferer(pg_temp.vi(9), pg_temp.vi(19)) is distinct from true then
    raise exception 'ECHEC : la liaison de l''essai n''a pas eu lieu';
  end if;
  insert into public.invitations (invite, inviteur, saison, naissance)
  values (pg_temp.vi(10), pg_temp.vi(19), la_saison, 'ailleurs');
  perform public.prendre_jeton(pg_temp.vi(11), 'ordre', 3, 60000, il_y_a_30_jours - 1);
  perform public.prendre_jeton(pg_temp.vi(11), 'etat', 3, 60000, il_y_a_30_jours + 1);
  perform public.donner_avis(pg_temp.vi(12), '2027-01-12', 12, 9, 4::smallint, 'Bien', 'fr', 5);
  insert into public.essai_lien (joueur) values (pg_temp.vi(15));

  essais[1] := pg_temp.purger_les_essais(avant);
  garde := '02 03 04 05 06 07 08 09 10 11 12 14 15 16 17 18 19';
  if essais[1] <> 1 or pg_temp.restes() <> garde then
    raise exception 'ECHEC : la purge des visiteurs devait effacer le compte vide seul : % effacés, restent %',
      essais[1], pg_temp.restes();
  end if;
  essais[1] := pg_temp.purger_les_essais(now());
  if essais[1] <> 0 or pg_temp.restes() <> garde then
    raise exception 'ECHEC : un visiteur part avant trente jours';
  end if;

  insert into auth.users (id, is_anonymous, created_at)
  values (pg_temp.vi(13), true, avant - interval '10 days');
  perform public.prendre_jeton(pg_temp.vi(13), 'etat', 3, 60000, il_y_a_30_jours - 1);
  essais[1] := pg_temp.purger_les_essais(avant);
  if essais[1] <> 1 or pg_temp.restes() <> garde then
    raise exception 'ECHEC : un appel de plus de trente jours retient un visiteur : % effacés, restent %',
      essais[1], pg_temp.restes();
  end if;

  delete from public.comptes_ayant_joue where joueur = pg_temp.vi(9);
  essais[1] := pg_temp.purger_les_essais(avant);
  delete from public.planches where joueur = pg_temp.vi(8);
  essais[2] := pg_temp.purger_les_essais(avant);
  delete from public.debits where joueur = pg_temp.vi(11);
  essais[3] := pg_temp.purger_les_essais(avant);
  delete from public.essai_lien;
  essais[4] := pg_temp.purger_les_essais(avant);
  update auth.users set email_change = '' where id = pg_temp.vi(6);
  essais[5] := pg_temp.purger_les_essais(avant);
  update public.passage_visiteurs set depuis = now() - interval '62 days' where seul;
  essais[6] := pg_temp.purger_les_essais(avant);
  update auth.users set phone = null where id = pg_temp.vi(16);
  essais[7] := pg_temp.purger_les_essais(avant);
  update auth.users set phone_change = '' where id = pg_temp.vi(17);
  essais[8] := pg_temp.purger_les_essais(avant);
  delete from auth.identities where user_id = pg_temp.vi(18);
  essais[9] := pg_temp.purger_les_essais(avant);
  if essais <> array[1, 1, 1, 1, 1, 1, 1, 1, 1] or pg_temp.restes() <> '02 04 05 07 10 12 14 19' then
    raise exception 'ECHEC : chaque compte devait tenir par un seul lien : %, restent %',
      essais, pg_temp.restes();
  end if;

  insert into auth.users (id, is_anonymous, created_at)
  select pg_temp.vi(n), true, avant - interval '1 day' from generate_series(21, 23) n;
  update public.passage_visiteurs set dernier = 'fffffffe-ffff-ffff-ffff-ffffffffffff' where seul;
  essais := '{}';
  essais[1] := public.purger_visiteurs(avant, 4);
  if (select dernier from public.passage_visiteurs) <> pg_temp.vi(7) then
    raise exception 'ECHEC : le passage ne reprend pas où il s''est arrêté';
  end if;
  essais[2] := public.purger_visiteurs(avant, 4);
  essais[3] := public.purger_visiteurs(avant, 4);
  if essais <> array[0, 0, 3]
    or (select dernier from public.passage_visiteurs) <> '00000000-0000-0000-0000-000000000000' then
    raise exception 'ECHEC : la purge des visiteurs ne va pas par lots : %', essais;
  end if;
  begin
    perform public.purger_visiteurs(avant, 0);
    raise exception 'ECHEC : une purge des visiteurs sans borne est acceptée';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.purger_visiteurs(null, 10);
    raise exception 'ECHEC : une purge des visiteurs sans date est acceptée';
  exception when invalid_parameter_value then null;
  end;

  select string_agg(r.relname || '.' || a.attname, ', ' order by r.relname, a.attname) into lignes
  from pg_catalog.pg_attribute a
  join pg_catalog.pg_class r on r.oid = a.attrelid
  where r.relnamespace = 'public'::regnamespace and r.relkind in ('r', 'p')
    and a.attnum > 0 and not a.attisdropped and a.atttypid in ('uuid'::regtype, 'uuid[]'::regtype)
    and not exists (
      select 1 from pg_catalog.pg_constraint c
      where c.contype = 'f' and c.conrelid = r.oid and a.attnum = any (c.conkey)
    );
  if lignes <> 'attaques.id, ordres.id, passage_rythmes.dernier, passage_visiteurs.dernier' then
    raise exception 'ECHEC : la purge des visiteurs ne voit pas ces colonnes, sans clé vers auth.users : %',
      lignes;
  end if;
  select string_agg(r.relname || '.' || a.attname, ', ' order by r.relname, a.attname) into lignes
  from pg_catalog.pg_constraint c
  join pg_catalog.pg_class r on r.oid = c.conrelid
  join pg_catalog.pg_attribute a on a.attrelid = r.oid and a.attnum = any (c.conkey)
  where c.contype = 'f' and c.confrelid = 'auth.users'::regclass
    and r.relnamespace = 'public'::regnamespace and r.relname <> 'essai_lien'
    and not exists (
      select 1 from pg_catalog.pg_index i
      where i.indrelid = r.oid and i.indkey[0] = a.attnum and i.indpred is null
    );
  if lignes is not null then
    raise exception 'ECHEC : effacer un compte parcourt ces tables en entier, faute d''index : %', lignes;
  end if;
end;
$$;

drop table public.essai_lien;

do $$
declare
  minuit constant bigint := extract(epoch from timestamptz '2001-02-04 00:00+00')::bigint * 1000;
  passes integer := 0;
begin
  for i in 1..5 loop
    passes := passes + public.prendre_jeton(pg_temp.vi(19), 'essai', 2, 60000, minuit - 1)::integer;
  end loop;
  if passes <> 2
    or (select string_agg(r.jour || ' ' || r.nombre, ', ') from public.usage_refus r
      where r.code = 'tooMany:essai') is distinct from '2001-02-03 1' then
    raise exception 'ECHEC : les refus pour trop de demandes sont mal comptés, par jour et par chemin';
  end if;
  for i in 1..4 loop
    perform public.prendre_jeton(pg_temp.vi(12), 'essai', 2, 60000, minuit - 1);
    perform public.prendre_jeton(pg_temp.vi(19), 'essai', 2, 60000, minuit + 60000);
  end loop;
  if (select string_agg(r.jour || ' ' || r.nombre, ', ' order by r.jour) from public.usage_refus r
      where r.code = 'tooMany:essai') is distinct from '2001-02-03 2, 2001-02-04 1' then
    raise exception 'ECHEC : un joueur arrêté ne compte pas une fois par fenêtre';
  end if;
  begin
    perform public.prendre_jeton('fffffff0-0000-4000-8000-000000000000', 'essai', 2, 60000, minuit);
    raise exception 'ECHEC : un compte inconnu prend un jeton';
  exception when foreign_key_violation then null;
  end;
end;
$$;

do $$
declare
  un_role text;
  demande text;
begin
  foreach un_role in array array['authenticated', 'anon'] loop
    foreach demande in array array[
      'select 1 from public.comptes_ayant_joue',
      'delete from public.comptes_ayant_joue',
      'select 1 from public.passage_visiteurs',
      'update public.passage_visiteurs set depuis = ''2000-01-01'' where seul',
      'select public.purger_visiteurs(now(), 1)',
      'select public.prendre_jeton(gen_random_uuid(), ''etat'', 1, 1, 1)'
    ] loop
      begin
        execute format('set local role %I', un_role);
        execute demande;
        raise exception 'ECHEC : % peut faire : %', un_role, demande;
      exception when insufficient_privilege then null;
      end;
      reset role;
    end loop;
  end loop;
end;
$$;

set local role service_role;
do $$
begin
  if public.purger_visiteurs(now() - interval '30 days', 1) is distinct from 0 then
    raise exception 'ECHEC : le serveur ne tient pas la purge des visiteurs';
  end if;
end;
$$;
reset role;

create function pg_temp.da (n integer) returns uuid
language sql
as $$ select ('00000000-0000-4000-8000-0000dea00' || lpad(n::text, 3, '0'))::uuid $$;

do $$
declare
  ouvertes text;
begin
  select string_agg(r.relname, ', ' order by r.relname) into ouvertes
  from pg_catalog.pg_class r
  where r.relnamespace = 'public'::regnamespace and r.relkind in ('r', 'p') and not r.relrowsecurity;
  if ouvertes is not null then
    raise exception 'ECHEC : ces tables n''ont pas la protection ligne à ligne : %', ouvertes;
  end if;
end;
$$;

create function pg_temp.la_saison_des_demandes () returns bigint
language sql
as $$ select s.id from public.saisons s where s.debut = '2000-05-01' $$;

create function pg_temp.demander (p_de integer, p_place integer, p_amis integer default 30)
returns text
language sql
as $$
  select (r ->> 'reponse') || ' ' || (r ->> 'neuve')
  from public.demander_ami(
    pg_temp.la_saison_des_demandes(), pg_temp.da(p_de), p_place, 4, p_amis, 10, 7
  ) r
$$;

create function pg_temp.repondre (
  p_qui integer, p_place integer, p_accepte boolean, p_amis integer default 30
) returns text
language sql
as $$
  select (r ->> 'reponse') || ' ' || (r ->> 'neuve')
  from public.repondre_ami(
    pg_temp.la_saison_des_demandes(), pg_temp.da(p_qui), p_place, p_accepte, p_amis, 7
  ) r
$$;

create function pg_temp.lues (p_qui integer) returns text
language sql
as $$
  select (select coalesce(string_agg(r ->> 'place', ',' order by n), '')
      from jsonb_array_elements(d -> 'recues') with ordinality t (r, n))
    || ' | ' || (select coalesce(string_agg(r, ',' order by n), '')
      from jsonb_array_elements_text(d -> 'envoyees') with ordinality t (r, n))
    || ' | ' || public.demandes_ami_recues(
      pg_temp.la_saison_des_demandes(), pg_temp.da(p_qui), 7, 50)
  from public.lire_demandes_ami(
    pg_temp.la_saison_des_demandes(), pg_temp.da(p_qui), 7, 50) d
$$;

create function pg_temp.lignes_de (p_qui integer) returns text
language sql
as $$
  select coalesce(string_agg(
    pg_temp.court(d.de) || '>' || pg_temp.court(d.vers)
      || case when d.close_le is null then '' else ' close' end,
    ',' order by d.de, d.vers), '')
  from public.demandes_ami d
  where pg_temp.da(p_qui) in (d.de, d.vers)
$$;

create function pg_temp.lier (p_un integer, p_deux integer) returns void
language sql
as $$
  insert into public.amities (petit, grand)
  values (pg_temp.da(least(p_un, p_deux)), pg_temp.da(greatest(p_un, p_deux)))
$$;

insert into auth.users (id, is_anonymous)
select pg_temp.da(n), n in (80, 82) from generate_series(1, 99) n;
insert into public.saisons (debut, graine) values ('2000-05-01', 11), ('2000-06-01', 12);
insert into public.places (joueur, saison, monde, place)
select pg_temp.da(n), pg_temp.la_saison_des_demandes(), case when n = 71 then 2 else 1 end, n
from generate_series(1, 99) n where n not in (81, 83);
insert into public.etats_joueur (joueur, saison, etat, version)
select pg_temp.da(n), pg_temp.la_saison_des_demandes(),
  jsonb_build_object('tier', case when n = 70 then 3 else 4 end), 1
from generate_series(1, 99) n where n not in (72, 81, 83);
insert into public.vitrines (joueur, saison, monde, place, carte)
values (pg_temp.da(1), pg_temp.la_saison_des_demandes(), 1, 1,
  '{"name":"Aurelia","hue":12,"zone":2,"portrait":{"figure":"cell"},"tier":4,"seenAt":9}');

do $$
declare
  la_saison constant bigint := pg_temp.la_saison_des_demandes();
  lu jsonb;
  ouverte jsonb;
begin
  perform pg_temp.egal('une demande', pg_temp.demander(1, 2), 'envoyee true');
  perform pg_temp.egal('la même demande rejouée', pg_temp.demander(1, 2), 'envoyee false');
  perform pg_temp.egal('demander ne fait pas d''amis', pg_temp.amis_de(pg_temp.da(1)), null);
  perform pg_temp.egal('ce que lit qui a demandé', pg_temp.lues(1), ' | 2 | 0');
  perform pg_temp.egal('ce que lit qui reçoit', pg_temp.lues(2), '1 |  | 1');
  perform pg_temp.egal('aucune nouvelle avant l''accord', pg_temp.nouvelles_de(pg_temp.da(2)), null);
  lu := public.lire_demandes_ami(la_saison, pg_temp.da(2), 7, 50) -> 'recues';
  if lu is distinct from '[{"nom":"Aurelia","portrait":{"figure":"cell"},"teinte":12,"place":1,"zone":2}]'::jsonb then
    raise exception 'ECHEC : une demande reçue montre plus que la fiche de qui demande : %', lu;
  end if;

  perform pg_temp.egal('accepter', pg_temp.repondre(2, 1, true), 'ami true');
  perform pg_temp.egal('amis dans les deux sens',
    pg_temp.amis_de(pg_temp.da(1)) || ' ' || pg_temp.amis_de(pg_temp.da(2)), '02 01');
  perform pg_temp.egal('la demande acceptée s''efface', pg_temp.lignes_de(1), '');
  perform pg_temp.egal('qui a demandé le lit', pg_temp.nouvelles_de(pg_temp.da(1)), '01 ami 02');
  perform pg_temp.egal('accepter deux fois', pg_temp.repondre(2, 1, true), 'ami false');
  perform pg_temp.egal('refuser après avoir accepté', pg_temp.repondre(2, 1, false), 'ami false');
  perform pg_temp.egal('demander à son ami', pg_temp.demander(1, 2), 'ami false');
  perform pg_temp.egal('l''ami redemande', pg_temp.demander(2, 1), 'ami false');
  perform pg_temp.egal('une seule nouvelle', pg_temp.nouvelles_de(pg_temp.da(1)), '01 ami 02');

  if exists (select 1 from public.codes_ami c where c.joueur in (pg_temp.da(1), pg_temp.da(2)))
    or exists (select 1 from public.invitations i
      where i.invite in (pg_temp.da(1), pg_temp.da(2)) or i.inviteur in (pg_temp.da(1), pg_temp.da(2)))
    or pg_temp.compter(la_saison, pg_temp.da(1)) is not null
    or pg_temp.compter(la_saison, pg_temp.da(2)) is not null
    or coalesce(public.coffres_ami(pg_temp.da(1)), 0) + coalesce(public.coffres_ami(pg_temp.da(2)), 0) <> 0 then
    raise exception 'ECHEC : des amis par accord touchent un code, une invitation ou un coffre';
  end if;
  lu := public.lire_amis(la_saison, pg_temp.da(1), 30, 50);
  if lu -> 'comptes' is distinct from '0'::jsonb or lu -> 'coffres' is distinct from '0'::jsonb
    or jsonb_path_query_array(lu, '$.amis[*].compte') is distinct from '[null]'::jsonb
    or jsonb_path_query_array(lu, '$.amis[*].compte_saison') is distinct from '[null]'::jsonb
    or jsonb_path_query_array(lu, '$.amis[*].hote') is distinct from '[false]'::jsonb
    or lu -> 'nouvelles' -> 0 ->> 'sorte' is distinct from 'ami' then
    raise exception 'ECHEC : la page prend un ami par accord pour un invité : %', lu;
  end if;

  perform public.finir_ami(pg_temp.da(1), (select a.numero from public.amities a
    where a.petit = pg_temp.da(1) and a.grand = pg_temp.da(2)));
  perform pg_temp.egal('redemander après une fin d''amitié', pg_temp.demander(1, 2), 'envoyee true');
  perform pg_temp.egal('la fin se lit encore', pg_temp.nouvelles_de(pg_temp.da(2)),
    '01 ami 02,02 fini 01');
  perform pg_temp.egal('redevenir amis', pg_temp.repondre(2, 1, true), 'ami true');
  perform pg_temp.egal('redevenus amis, plus aucune fin ne se lit',
    pg_temp.nouvelles_de(pg_temp.da(2)), '01 ami 02');

  perform pg_temp.demander(3, 4);
  ouverte := public.lire_demandes_ami(la_saison, pg_temp.da(3), 7, 50);
  perform pg_temp.egal('refuser', pg_temp.repondre(4, 3, false), 'refusee true');
  perform pg_temp.egal('refuser deux fois', pg_temp.repondre(4, 3, false), 'refusee false');
  perform pg_temp.egal('refusée, elle quitte qui refuse', pg_temp.lues(4), ' |  | 0');
  if public.lire_demandes_ami(la_saison, pg_temp.da(3), 7, 50) is distinct from ouverte then
    raise exception 'ECHEC : qui a demandé peut lire le refus';
  end if;
  perform pg_temp.egal('redemander après un refus', pg_temp.demander(3, 4), 'envoyee false');
  perform pg_temp.egal('elle reste close', pg_temp.lignes_de(3), '03>04 close');
  perform pg_temp.egal('aucune nouvelle du refus', pg_temp.nouvelles_de(pg_temp.da(3)), null);
  perform pg_temp.egal('qui a refusé demande à son tour', pg_temp.demander(4, 3), 'ami true');
  perform pg_temp.egal('la première demande le lit', pg_temp.nouvelles_de(pg_temp.da(3)), '03 ami 04');
  perform pg_temp.egal('plus aucune demande', pg_temp.lignes_de(3), '');

  perform pg_temp.demander(5, 6);
  perform pg_temp.egal('deux demandes croisées', pg_temp.demander(6, 5), 'ami true');
  perform pg_temp.egal('une seule amitié', pg_temp.amis_de(pg_temp.da(5)), '06');
  perform pg_temp.egal('la réponse sans demande', pg_temp.repondre(7, 8, true), 'aucune false');
  perform pg_temp.demander(7, 8);
  perform pg_temp.egal('répondre à sa propre demande', pg_temp.repondre(7, 8, true), 'aucune false');
  perform pg_temp.repondre(8, 7, false);
  perform pg_temp.egal('accepter dans un onglet, refusé dans l''autre',
    pg_temp.repondre(8, 7, true), 'ami true');
end;
$$;

do $$
declare
  la_saison constant bigint := pg_temp.la_saison_des_demandes();
begin
  for n in 11..20 loop
    perform pg_temp.egal('dix demandes', pg_temp.demander(10, n), 'envoyee true');
  end loop;
  perform pg_temp.repondre(15, 10, false);
  perform pg_temp.egal('la onzième, dont une refusée', pg_temp.demander(10, 21), 'limite false');
  perform pg_temp.egal('la onzième n''écrit rien', pg_temp.lignes_de(21), '');
  perform pg_temp.egal('à la limite, une demande déjà envoyée', pg_temp.demander(10, 11), 'envoyee false');
  perform pg_temp.demander(23, 10);
  perform pg_temp.egal('à la limite, une demande croisée', pg_temp.demander(10, 23), 'ami true');
  perform pg_temp.egal('à la limite, encore la limite', pg_temp.demander(10, 21), 'limite false');
  perform pg_temp.repondre(11, 10, true);
  perform pg_temp.egal('une acceptée libère sa place', pg_temp.demander(10, 21), 'envoyee true');
  perform pg_temp.egal('une seule', pg_temp.demander(10, 22), 'limite false');

  update public.demandes_ami d set cree_le = now() - interval '7 days' + interval '1 second'
  where d.de = pg_temp.da(10);
  perform pg_temp.egal('avant sept jours', pg_temp.demander(10, 22), 'limite false');
  perform pg_temp.egal('avant sept jours, chez l''autre', pg_temp.lues(12), '10 |  | 1');
  update public.demandes_ami d set cree_le = now() - interval '7 days'
  where d.de = pg_temp.da(10);
  perform pg_temp.egal('à sept jours, elle quitte l''autre', pg_temp.lues(12), ' |  | 0');
  perform pg_temp.egal('à sept jours, elle quitte qui l''a envoyée', pg_temp.lues(10), ' |  | 0');
  perform pg_temp.egal('à sept jours, on ne l''accepte plus',
    pg_temp.repondre(12, 10, true), 'aucune false');
  perform pg_temp.egal('à sept jours, elle ne croise plus', pg_temp.demander(13, 10), 'envoyee true');
  perform pg_temp.egal('à sept jours, on redemande après un refus',
    pg_temp.demander(10, 15), 'envoyee true');
  perform pg_temp.egal('elle est de nouveau ouverte', pg_temp.lues(15), '10 |  | 1');
  perform pg_temp.egal('et la dizaine repart', pg_temp.lues(10), '13 | 15 | 1');

  update public.demandes_ami d set saison = (select s.id from public.saisons s where s.debut = '2000-06-01')
  where d.de = pg_temp.da(10) and d.vers = pg_temp.da(15);
  perform pg_temp.egal('une demande d''une autre saison', pg_temp.lues(15), ' |  | 0');
  perform pg_temp.egal('elle ne s''accepte pas', pg_temp.repondre(15, 10, true), 'aucune false');

  insert into public.demandes_ami (de, vers, saison)
  select pg_temp.da(60), pg_temp.da(n), s.id
  from public.saisons s, generate_series(61, 70) n where s.debut = '2000-06-01';
  perform pg_temp.egal('celles d''une autre saison ne se lisent plus', pg_temp.lues(60), ' |  | 0');
  perform pg_temp.egal('dix demandes de la saison d''avant comptent encore',
    pg_temp.demander(60, 61), 'limite false');
  update public.demandes_ami d set cree_le = now() - interval '7 days'
  where d.de = pg_temp.da(60);
  perform pg_temp.egal('à sept jours, celles d''avant ne comptent plus',
    pg_temp.demander(60, 61), 'envoyee true');
end;
$$;

do $$
begin
  for n in 1..10 loop
    perform pg_temp.egal('demander, accepter, finir', pg_temp.demander(58, 59) || ', '
      || pg_temp.repondre(59, 58, true), 'envoyee true, ami true');
    perform public.finir_ami(pg_temp.da(58), (select a.numero from public.amities a
      where a.petit = pg_temp.da(58) and a.grand = pg_temp.da(59) and a.finie_le is null));
  end loop;
  perform pg_temp.egal('dix amitiés neuves finies, la onzième demande',
    pg_temp.demander(58, 59) || ', ' || pg_temp.demander(59, 58), 'limite false, limite false');
  perform pg_temp.egal('elle n''écrit rien', pg_temp.lignes_de(58), '');
  update public.amities a set cree_le = now() - interval '7 days' + interval '1 second'
  where a.petit = pg_temp.da(58);
  perform pg_temp.egal('avant sept jours, elles comptent', pg_temp.demander(58, 59), 'limite false');
  update public.amities a set cree_le = now() - interval '7 days' where a.petit = pg_temp.da(58);
  perform pg_temp.egal('à sept jours, elles ne comptent plus',
    pg_temp.demander(58, 59), 'envoyee true');
end;
$$;

do $$
declare
  la_saison constant bigint := pg_temp.la_saison_des_demandes();
begin
  perform pg_temp.lier(30, 31);
  perform pg_temp.lier(30, 32);
  perform pg_temp.egal('à trente, demander', pg_temp.demander(30, 33, 2), 'plein false');
  perform pg_temp.egal('demander à qui en a trente', pg_temp.demander(34, 30, 2), 'envoyee true');
  perform pg_temp.egal('à trente, accepter', pg_temp.repondre(30, 34, true, 2), 'plein false');
  perform pg_temp.egal('à trente, croiser', pg_temp.demander(30, 34, 2), 'plein false');
  perform pg_temp.egal('la demande reste', pg_temp.lues(30), '34 |  | 1');
  perform pg_temp.egal('à trente, refuser', pg_temp.repondre(30, 34, false, 2), 'refusee true');

  perform pg_temp.demander(35, 36, 2);
  perform pg_temp.lier(35, 37);
  perform pg_temp.lier(35, 38);
  perform pg_temp.egal('qui a demandé est à trente', pg_temp.repondre(36, 35, true, 2), 'autre_plein false');
  perform pg_temp.egal('en croisant aussi', pg_temp.demander(36, 35, 2), 'autre_plein false');
  perform pg_temp.egal('rien ne s''écrit', pg_temp.lignes_de(36), '35>36');
  perform pg_temp.egal('ni amitié', pg_temp.amis_de(pg_temp.da(36)), null);
  perform public.finir_ami(pg_temp.da(35), (select a.numero from public.amities a
    where a.petit = pg_temp.da(35) and a.grand = pg_temp.da(38)));
  perform pg_temp.egal('une place se libère', pg_temp.repondre(36, 35, true, 2), 'ami true');

  perform pg_temp.egal('une place vide', pg_temp.demander(40, 400), 'personne false');
  perform pg_temp.egal('une place impossible', pg_temp.demander(40, -1), 'personne false');
  perform pg_temp.egal('sa propre place', pg_temp.demander(40, 40), 'personne false');
  perform pg_temp.egal('un joueur sans partie', pg_temp.demander(40, 72), 'personne false');
  perform pg_temp.egal('un autre océan', pg_temp.demander(40, 71), 'personne false');
  perform pg_temp.egal('depuis un autre océan', pg_temp.demander(71, 40), 'personne false');
  perform pg_temp.egal('sans place soi-même', pg_temp.demander(81, 40), 'personne false');
  perform pg_temp.egal('répondre à une place vide', pg_temp.repondre(40, 400, true), 'aucune false');
  perform pg_temp.egal('une espèce trop jeune', pg_temp.demander(40, 70), 'jeune false');
  perform pg_temp.egal('rien d''écrit', pg_temp.lignes_de(40), '');
  if public.lire_demandes_ami(la_saison, pg_temp.da(81), 7, 50)
    is distinct from '{"recues":[],"envoyees":[]}'::jsonb then
    raise exception 'ECHEC : un joueur sans place lit des demandes';
  end if;

  for n in 41..44 loop
    perform pg_temp.demander(n, 40);
    update public.demandes_ami d set cree_le = now() - make_interval(hours => n)
    where d.de = pg_temp.da(n);
  end loop;
  perform pg_temp.egal('la plus récente d''abord', pg_temp.lues(40), '41,42,43,44 |  | 4');
  if jsonb_array_length(public.lire_demandes_ami(la_saison, pg_temp.da(40), 7, 3) -> 'recues') <> 3
    or public.demandes_ami_recues(la_saison, pg_temp.da(40), 7, 3) <> 3 then
    raise exception 'ECHEC : les demandes reçues ne sont pas bornées';
  end if;
end;
$$;

do $$
declare
  rendu boolean;
begin
  perform pg_temp.demander(80, 45);
  perform pg_temp.demander(46, 80);
  perform pg_temp.demander(82, 45);
  perform pg_temp.demander(47, 82);
  perform pg_temp.repondre(82, 47, true);
  rendu := public.transferer(pg_temp.da(80), pg_temp.da(81));
  if rendu is distinct from true then
    raise exception 'ECHEC : la partie ne passe plus au compte : %', rendu;
  end if;
  perform pg_temp.egal('les demandes ne suivent pas la partie',
    pg_temp.lignes_de(80) || pg_temp.lignes_de(81) || pg_temp.lignes_de(46), '');
  perform pg_temp.egal('le compte peut redemander', pg_temp.demander(81, 45), 'envoyee true');
  rendu := pg_temp.reprendre(pg_temp.da(82), pg_temp.da(83), 30);
  perform pg_temp.egal('ni à la reprise',
    pg_temp.lignes_de(82) || pg_temp.lignes_de(83), '');
  perform pg_temp.egal('l''ami par accord suit', rendu::text || ' '
    || pg_temp.amis_de(pg_temp.da(83)) || ' ' || pg_temp.nouvelles_de(pg_temp.da(83)),
    'true 47 47 ami 83');
  rendu := public.transferer(pg_temp.da(81), pg_temp.da(84));
  perform pg_temp.egal('un transfert refusé garde les demandes', rendu::text || ' '
    || pg_temp.lignes_de(81), 'false 81>45');

  perform pg_temp.demander(48, 49);
  perform pg_temp.demander(50, 48);
  delete from auth.users u where u.id = pg_temp.da(48);
  perform pg_temp.egal('un compte supprimé emporte ses demandes',
    pg_temp.lignes_de(48) || pg_temp.lignes_de(49) || pg_temp.lignes_de(50), '');
end;
$$;

insert into public.codes_ami (joueur, code)
values (pg_temp.da(1), 'PRPR22'), (pg_temp.da(2), 'MEME22'), (pg_temp.da(71), 'AUTR22'),
  (pg_temp.da(72), 'ZAXS22')
on conflict (joueur) do update set code = excluded.code;

create function pg_temp.situe (p_qui integer, p_code text) returns text
language sql
as $$
  select coalesce(public.situer_hote_ami(
    pg_temp.la_saison_des_demandes(), pg_temp.da(p_qui), p_code)::text, 'rien')
$$;

do $$
begin
  perform pg_temp.egal('le lien, même océan : la place seule', pg_temp.situe(1, 'MEME22'),
    '{"place": 2}');
  perform pg_temp.egal('le lien, un autre océan, sans dire lequel',
    pg_temp.situe(1, 'AUTR22') || pg_temp.situe(71, 'MEME22'),
    '{"autre_ocean": true}{"autre_ocean": true}');
  perform pg_temp.egal('le lien : son propre code', pg_temp.situe(1, 'PRPR22'), 'rien');
  perform pg_temp.egal('le lien : un code que personne n''a', pg_temp.situe(1, 'ZZZZZZ'), 'rien');
  perform pg_temp.egal('le lien : qui invite a une place sans partie', pg_temp.situe(1, 'ZAXS22'),
    'rien');
  perform pg_temp.egal('le lien : qui regarde n''a pas de place',
    coalesce(public.situer_hote_ami(pg_temp.la_saison_des_demandes(), gen_random_uuid(),
      'MEME22')::text, 'rien'), 'rien');
  perform pg_temp.egal('le lien : une autre saison que celle des places',
    coalesce(public.situer_hote_ami((select s.id from public.saisons s where s.debut = '2000-06-01'),
      pg_temp.da(1), 'MEME22')::text, 'rien'), 'rien');

  update public.places set saison = (select s.id from public.saisons s where s.debut = '2000-06-01')
  where joueur = pg_temp.da(2);
  update public.etats_joueur set saison = (select s.id from public.saisons s
    where s.debut = '2000-06-01') where joueur = pg_temp.da(2);
  perform pg_temp.egal('le lien : qui invite joue une autre saison', pg_temp.situe(1, 'MEME22'),
    'rien');
  perform pg_temp.egal('le lien : qui regarde joue une autre saison', pg_temp.situe(2, 'PRPR22'),
    'rien');
  update public.places set saison = pg_temp.la_saison_des_demandes() where joueur = pg_temp.da(2);
  perform pg_temp.egal('le lien : la partie de qui invite est d''une autre saison que sa place',
    pg_temp.situe(1, 'MEME22'), 'rien');
  update public.etats_joueur set saison = pg_temp.la_saison_des_demandes()
  where joueur = pg_temp.da(2);
  perform pg_temp.egal('le lien, de nouveau dans le même océan', pg_temp.situe(1, 'MEME22'),
    '{"place": 2}');
end;
$$;

do $$
declare
  la_saison constant bigint := pg_temp.la_saison_des_demandes();
  avant constant timestamptz := '2000-05-10';
  essais integer[];
  faux text;
begin
  delete from public.demandes_ami;
  insert into public.demandes_ami (de, vers, saison, cree_le, close_le)
  select pg_temp.da(51), pg_temp.da(n), la_saison, avant - make_interval(secs => n - 53),
    case when n = 55 then avant end
  from generate_series(52, 57) n;
  essais[1] := public.purger_demandes_ami(avant, 3);
  essais[2] := public.purger_demandes_ami(avant, 3);
  if essais <> array[3, 1] or pg_temp.lignes_de(51) <> '51>52,51>53' then
    raise exception 'ECHEC : la purge des demandes ne va pas par lots, jusqu''à la borne : %, restent %',
      essais, pg_temp.lignes_de(51);
  end if;

  foreach faux in array array[
    'demander_ami(null, %1$L, 1, 4, 30, 10, 7)', 'demander_ami(1, null, 1, 4, 30, 10, 7)',
    'demander_ami(1, %1$L, null, 4, 30, 10, 7)', 'demander_ami(1, %1$L, 1, 0, 30, 10, 7)',
    'demander_ami(1, %1$L, 1, 4, -1, 10, 7)', 'demander_ami(1, %1$L, 1, 4, 30, 0, 7)',
    'demander_ami(1, %1$L, 1, 4, 30, 10, 91)', 'demander_ami(1, %1$L, 1, 4, 30, 10, null)',
    'repondre_ami(null, %1$L, 1, true, 30, 7)', 'repondre_ami(1, null, 1, true, 30, 7)',
    'repondre_ami(1, %1$L, null, true, 30, 7)', 'repondre_ami(1, %1$L, 1, null, 30, 7)',
    'repondre_ami(1, %1$L, 1, true, null, 7)', 'repondre_ami(1, %1$L, 1, true, 30, 0)',
    'purger_demandes_ami(null, 1)', 'purger_demandes_ami(now(), 0)', 'purger_demandes_ami(now(), 10001)'
  ] loop
    begin
      execute format('select public.' || faux, pg_temp.da(1));
      raise exception 'ECHEC : accepté hors bornes : %', faux;
    exception when invalid_parameter_value then null;
    end;
  end loop;
end;
$$;

insert into public.demandes_ami (de, vers, saison, cree_le)
select pg_temp.da(a), pg_temp.da(b), pg_temp.la_saison_des_demandes(), now() - make_interval(mins => a)
from unnest(array(select generate_series(1, 47)) || array(select generate_series(49, 79))) a,
  unnest(array(select generate_series(1, 47)) || array(select generate_series(49, 79))) b
where a <> b
on conflict do nothing;
analyze public.demandes_ami, public.places, public.etats_joueur, public.codes_ami;
set local enable_seqscan = off;
do $$
declare
  recues text;
  hote text;
begin
  recues := format(
    'select d.de from public.demandes_ami d '
    'join public.places m on m.joueur = d.vers and m.saison = d.saison '
    'join public.places l on l.joueur = d.de and l.saison = d.saison and l.monde = m.monde '
    'where d.vers = %L and d.saison = %s and d.close_le is null '
    'and d.cree_le > now() - make_interval(days => 7) order by d.cree_le desc, d.de limit 50',
    pg_temp.da(2), pg_temp.la_saison_des_demandes());
  perform pg_temp.plan_par_index(recues, 'demandes_ami', 'demandes_ami_recues');
  perform pg_temp.plan_par_index(format(
    'select count(*) from public.demandes_ami d where d.de = %L '
    'and d.cree_le > now() - make_interval(days => 7)', pg_temp.da(2)),
    'demandes_ami', 'demandes_ami_pkey');
  perform pg_temp.plan_par_index(
    'select w.de, w.vers, w.saison from public.demandes_ami w where w.cree_le < ''2000-01-01'' '
    'order by w.cree_le limit 100', 'demandes_ami', 'demandes_ami_par_date');
  hote := format(
    'select case when h.monde = m.monde then h.place end from public.codes_ami c '
    'join public.places h on h.joueur = c.joueur and h.saison = %1$s '
    'join public.etats_joueur e on e.joueur = h.joueur and e.saison = h.saison '
    'join public.places m on m.joueur = %2$L and m.saison = %1$s '
    'where c.code = ''MEME22'' and c.joueur <> %2$L',
    pg_temp.la_saison_des_demandes(), pg_temp.da(1));
  perform pg_temp.plan_par_index(hote, 'codes_ami', 'codes_ami_code_key');
  perform pg_temp.plan_par_index(hote, 'places', 'places_pkey');
  perform pg_temp.plan_par_index(hote, 'etats_joueur', 'etats_joueur_pkey');
end;
$$;
set local enable_seqscan = on;

set local role service_role;
do $$
begin
  if public.demander_ami(1, '00000000-0000-4000-8000-0000dea00001', 400, 4, 30, 10, 7) is null
    or public.repondre_ami(1, '00000000-0000-4000-8000-0000dea00001', 400, true, 30, 7) is null
    or public.lire_demandes_ami(1, '00000000-0000-4000-8000-0000dea00001', 7, 50) is null
    or public.situer_hote_ami(1, '00000000-0000-4000-8000-0000dea00001', 'ZZZZZZ') is not null
    or public.demandes_ami_recues(1, '00000000-0000-4000-8000-0000dea00001', 7, 50) <> 0
    or public.purger_demandes_ami('1970-01-01', 1) <> 0 then
    raise exception 'ECHEC : le serveur ne tient pas les demandes d''ami';
  end if;
end;
$$;
reset role;

do $$
declare
  un_role text;
  demande text;
begin
  foreach demande in array array[
    'select 1 from public.demandes_ami',
    'insert into public.demandes_ami (de, vers, saison) values (gen_random_uuid(), gen_random_uuid(), 1)',
    'update public.demandes_ami set close_le = null',
    'delete from public.demandes_ami',
    'select public.demander_ami(1, gen_random_uuid(), 1, 4, 30, 10, 7)',
    'select public.repondre_ami(1, gen_random_uuid(), 1, true, 30, 7)',
    'select public.lire_demandes_ami(1, gen_random_uuid(), 7, 50)',
    'select public.demandes_ami_recues(1, gen_random_uuid(), 7, 50)',
    'select public.purger_demandes_ami(now(), 1)',
    'select public.situer_hote_ami(1, gen_random_uuid(), ''HATE23'')',
    'select public.ami_vise(gen_random_uuid(), ''HATE23'', 1, 1)',
    'select public.verrouiller_amis(gen_random_uuid(), ''HATE23'', 1, 1)',
    'select public.nombre_d_amis(gen_random_uuid())',
    'select public.sont_amis(gen_random_uuid(), gen_random_uuid())',
    'select public.demande_vivante(gen_random_uuid(), gen_random_uuid(), 1, 7)',
    'select public.accepter_demande(gen_random_uuid(), gen_random_uuid(), 30)',
    'select 1 from public.demandes_recues(1, gen_random_uuid(), 7, 50)',
    'select public.porter_sans_demandes(gen_random_uuid(), gen_random_uuid(), 30, 30, 1, 10)'
  ] loop
    foreach un_role in array array['authenticated', 'anon', 'service_role'] loop
      continue when un_role = 'service_role' and demande !~
        '\.(ami_vise|verrouiller_amis|nombre_d_amis|sont_amis|demande_vivante|accepter_demande|demandes_recues|porter_sans_demandes)\(';
      begin
        execute format('set local role %I', un_role);
        execute demande;
        raise exception 'ECHEC : % peut faire : %', un_role, demande;
      exception when insufficient_privilege then null;
      end;
      reset role;
    end loop;
  end loop;
end;
$$;

create function pg_temp.no (n integer) returns uuid language sql immutable as $$
  select ('00000000-0000-4000-8000-0000ab1' || lpad(n::text, 5, '0'))::uuid;
$$;
create function pg_temp.saison_des_noms () returns bigint language sql stable as $$
  select s.id from public.saisons s where s.debut = '2000-09-01';
$$;
create function pg_temp.choisit (n integer, p_nom text, p_forme text default null)
returns text language sql as $$
  select (r ->> 'reponse') || case when (r ->> 'neuf')::boolean then ' neuf' else '' end
    || case when (r ->> 'premier')::boolean then ' premier' else '' end
    || ' ' || coalesce(r ->> 'nom', 'rien')
  from public.choisir_nom(
    pg_temp.saison_des_noms(), pg_temp.no(n), p_nom, coalesce(p_forme, lower(p_nom)), 7, 7, 2
  ) r;
$$;
create function pg_temp.vieillir (n integer, p_jours integer) returns void language sql as $$
  update public.noms set choisi_le = choisi_le - make_interval(days => p_jours)
  where joueur = pg_temp.no(n);
  update public.noms_precedents set quitte_le = quitte_le - make_interval(days => p_jours)
  where joueur = pg_temp.no(n);
$$;
create function pg_temp.montre (n integer, p_espece text) returns void language sql as $$
  select public.montrer_vitrine(pg_temp.no(n), pg_temp.saison_des_noms(), n,
    jsonb_build_object('name', p_espece, 'hue', 7));
$$;
create function pg_temp.vu (n integer) returns text language sql stable as $$
  select (v.carte ->> 'name') || coalesce(' / ' || (v.carte ->> 'species'), '')
  from public.vitrines v where v.joueur = pg_temp.no(n);
$$;
create function pg_temp.precedents (n integer) returns text language sql stable as $$
  select coalesce(string_agg(d.nom, ',' order by d.quitte_le desc, d.forme), '')
  from public.noms_precedents d where d.joueur = pg_temp.no(n);
$$;

do $$
declare
  la_saison bigint;
begin
  insert into public.saisons (debut, graine) values ('2000-09-01', 9) returning id into la_saison;
  insert into auth.users (id, is_anonymous) select pg_temp.no(n), n >= 20
  from generate_series(1, 60) n;
  insert into public.places (joueur, saison, monde, place)
  select pg_temp.no(n), la_saison, 1, n from generate_series(1, 60) n;
  perform pg_temp.montre(n, 'Lycozoon abyssalis') from generate_series(1, 5) n;

  perform pg_temp.egal('un premier nom', pg_temp.choisit(1, 'Mirtal'), 'fait neuf premier Mirtal');
  perform pg_temp.egal('la vitrine le porte aussitôt, avec l''espèce', pg_temp.vu(1),
    'Mirtal / Lycozoon abyssalis');
  perform pg_temp.montre(1, 'Lycocaris nocturna');
  perform pg_temp.egal('une visite, même d''un serveur d''avant, garde le nom et suit l''espèce',
    pg_temp.vu(1), 'Mirtal / Lycocaris nocturna');
  if (select v.carte ->> 'hue' from public.vitrines v where v.joueur = pg_temp.no(1)) <> '7' then
    raise exception 'ECHEC : nommer une vitrine perd le reste de la carte';
  end if;
  perform pg_temp.egal('sans nom choisi, la vitrine ne change pas', pg_temp.vu(2),
    'Lycozoon abyssalis');

  perform pg_temp.egal('le même nom redemandé', pg_temp.choisit(1, 'Mirtal'), 'fait Mirtal');
  perform pg_temp.egal('un changement trop tôt', pg_temp.choisit(1, 'Corail'), 'trop_tot Mirtal');
  perform pg_temp.egal('changer une majuscule est un changement', pg_temp.choisit(1, 'MIRTAL'),
    'trop_tot Mirtal');
  perform pg_temp.egal('un nom porté est pris, à la forme près',
    pg_temp.choisit(2, 'M1rtal', 'mirtal'), 'pris rien');

  perform pg_temp.vieillir(1, 8);
  perform pg_temp.egal('huit jours après, il change', pg_temp.choisit(1, 'Corail'),
    'fait neuf Corail');
  perform pg_temp.egal('et la vitrine aussi', pg_temp.vu(1), 'Corail / Lycocaris nocturna');
  perform pg_temp.egal('l''ancien nom lui est gardé', pg_temp.choisit(2, 'Mirtal'), 'pris rien');
  perform pg_temp.vieillir(1, 6);
  perform pg_temp.egal('six jours après, toujours', pg_temp.choisit(2, 'Mirtal'), 'pris rien');
  perform pg_temp.vieillir(1, 2);
  perform pg_temp.egal('huit jours après, il est libre', pg_temp.choisit(2, 'Mirtal'),
    'fait neuf premier Mirtal');
  perform pg_temp.egal('le joueur ne le reprend plus', pg_temp.choisit(1, 'Mirtal'), 'pris Corail');

  perform pg_temp.egal('un autre nom', pg_temp.choisit(1, 'Velum'), 'fait neuf Velum');
  perform pg_temp.egal('deux noms précédents', pg_temp.precedents(1), 'Corail,Mirtal');
  perform pg_temp.vieillir(1, 8);
  perform pg_temp.egal('un de plus', pg_temp.choisit(1, 'Nacre'), 'fait neuf Nacre');
  perform pg_temp.egal('le plus vieux des trois est oublié', pg_temp.precedents(1), 'Velum,Corail');
  perform pg_temp.vieillir(1, 8);
  perform pg_temp.egal('il reprend un des siens', pg_temp.choisit(1, 'Velum'), 'fait neuf Velum');
  perform pg_temp.egal('le nom porté n''est plus un précédent', pg_temp.precedents(1),
    'Nacre,Corail');
  perform pg_temp.vieillir(1, 8);
  perform pg_temp.egal('la même forme, écrite autrement', pg_temp.choisit(1, 'VELUM'),
    'fait neuf VELUM');
  perform pg_temp.egal('n''est pas un nom de plus', pg_temp.precedents(1), 'Nacre,Corail');

  insert into public.sanctions (saison, joueur, sorte, role, par)
  values (la_saison, pg_temp.no(3), 'avertissement', 'tricheur', 'jeu');
  perform pg_temp.egal('sanctionné, il ne choisit pas', pg_temp.choisit(3, 'Ambre'), 'sanction rien');
  update public.sanctions set etat = 'annulee' where joueur = pg_temp.no(3);
  perform pg_temp.egal('sanction annulée, il choisit', pg_temp.choisit(3, 'Ambre'),
    'fait neuf premier Ambre');
  perform pg_temp.vieillir(3, 8);
  update public.sanctions set etat = 'en_cours', saison = (
    select s.id from public.saisons s where s.debut = '2000-06-01'
  ) where joueur = pg_temp.no(3);
  perform pg_temp.egal('une sanction d''une autre saison ne compte plus',
    pg_temp.choisit(3, 'Ambre Gris', 'ambregris'), 'fait neuf Ambre Gris');

  if public.choisir_nom(la_saison, pg_temp.no(3), 'Ambre', 'ambre', 1, 30, 2) ->> 'reponse'
    <> 'trop_tot' then
    raise exception 'ECHEC : le délai entre deux noms n''est pas celui du serveur';
  end if;
  perform pg_temp.vieillir(3, 2);
  if public.choisir_nom(la_saison, pg_temp.no(3), 'Ambre', 'ambre', 1, 30, 2) ->> 'reponse' <> 'fait'
  then
    raise exception 'ECHEC : son propre nom d''avant lui est refusé';
  end if;
  begin
    insert into public.noms (joueur, nom, forme) values (pg_temp.no(6), 'Ambré', 'ambre');
    raise exception 'ECHEC : deux joueurs portent la même forme';
  exception when unique_violation then null;
  end;

  if public.choisir_nom(la_saison, gen_random_uuid(), 'Fantôme', 'fantome', 7, 7, 2) is not null then
    raise exception 'ECHEC : un compte qui n''existe pas choisit un nom';
  end if;

  update public.vitrines set joueur = pg_temp.no(4) where joueur = pg_temp.no(2);
  perform pg_temp.egal('une vitrine reprise par un joueur sans nom ne garde pas le nom d''avant',
    (select v.carte ->> 'name' from public.vitrines v where v.place = 2 and v.saison = la_saison),
    'Lycozoon abyssalis');
end;
$$;

do $$
declare
  la_saison constant bigint := pg_temp.saison_des_noms();
begin
  insert into public.etats_joueur (joueur, saison, etat, version)
  select pg_temp.no(n), la_saison, '{"counters": {"harvests": 3}}', 1
  from unnest(array[21, 22, 23, 13]) n;
  perform pg_temp.montre(n, 'Photomonas originis') from generate_series(21, 23) n;
  perform pg_temp.choisit(21, 'Visiteur Un', 'visiteurun');
  perform pg_temp.vieillir(21, 8);
  perform pg_temp.choisit(21, 'Visiteur Deux', 'visiteurdeux');
  perform pg_temp.choisit(22, 'Reste');
  perform pg_temp.choisit(12, 'Compte');
  perform pg_temp.choisit(23, 'Seul');

  if not public.reprendre_partie(pg_temp.no(21), pg_temp.no(11), 30, 30, 1, 10) then
    raise exception 'ECHEC : la partie du visiteur 21 ne passe pas';
  end if;
  perform pg_temp.egal('le nom suit le visiteur dans son compte', public.lire_nom(pg_temp.no(11)) ->> 'nom',
    'Visiteur Deux');
  perform pg_temp.egal('avec son nom précédent', pg_temp.precedents(11), 'Visiteur Un');
  perform pg_temp.egal('et sa date', pg_temp.choisit(11, 'Encore'), 'trop_tot Visiteur Deux');
  perform pg_temp.egal('la vitrine suit le visiteur avec son nom', pg_temp.vu(11),
    'Visiteur Deux / Photomonas originis');
  if public.lire_nom(pg_temp.no(21)) is not null or pg_temp.precedents(21) <> '' then
    raise exception 'ECHEC : le visiteur parti garde un nom';
  end if;

  if not public.reprendre_partie(pg_temp.no(22), pg_temp.no(12), 30, 30, 1, 10) then
    raise exception 'ECHEC : la partie du visiteur 22 ne passe pas';
  end if;
  perform pg_temp.egal('un compte qui a déjà un nom le garde', public.lire_nom(pg_temp.no(12)) ->> 'nom',
    'Compte');
  perform pg_temp.egal('celui du visiteur est libre aussitôt', pg_temp.choisit(5, 'Reste'),
    'fait neuf premier Reste');
  perform pg_temp.egal('la vitrine passe au compte, avec le nom du compte', pg_temp.vu(12),
    'Compte / Photomonas originis');

  if public.reprendre_partie(pg_temp.no(23), pg_temp.no(13), 30, 30, 1, 10) then
    raise exception 'ECHEC : une partie jouée a été remplacée';
  end if;
  perform pg_temp.egal('une partie qui ne passe pas garde son nom', public.lire_nom(pg_temp.no(23)) ->> 'nom',
    'Seul');
end;
$$;

do $$
declare
  passes integer[];
begin
  delete from public.noms;
  delete from public.noms_precedents;
  insert into public.noms (joueur, nom, forme, choisi_le)
  select pg_temp.no(n), 'Nom ' || n, 'nom' || n, now() - interval '61 days'
  from unnest(array[14, 31, 32, 33, 34]) n;
  update public.noms set choisi_le = now() - interval '3 days' where joueur = pg_temp.no(34);
  insert into public.presences (joueur, jour, jour_saison, palier, derniere) values
    (pg_temp.no(31), current_date - 70, 1, 4, now() - interval '70 days'),
    (pg_temp.no(32), current_date - 70, 1, 4, now() - interval '70 days'),
    (pg_temp.no(32), current_date - 59, 1, 4, now() - interval '59 days');
  passes[1] := public.purger_noms(60, 30, 200);
  perform pg_temp.egal('seuls les visiteurs partis depuis soixante jours perdent leur nom',
    (select string_agg(n.nom, ',' order by n.nom) from public.noms n), 'Nom 14,Nom 32,Nom 34');
  perform pg_temp.egal('le prochain examen vient soixante jours après la dernière visite',
    (select string_agg((n.revoir_le::date - current_date)::text, ',' order by n.nom)
      from public.noms n), '60,1,57');
  update public.noms set revoir_le = now() where joueur = pg_temp.no(32);
  update public.presences set derniere = now() - interval '61 days'
  where joueur = pg_temp.no(32) and jour = current_date - 59;
  passes[2] := public.purger_noms(60, 30, 200);
  perform pg_temp.egal('un nom libre se reprend', pg_temp.choisit(1, 'Nom 32', 'nom32'),
    'fait neuf premier Nom 32');

  insert into public.noms_precedents (joueur, nom, forme, quitte_le)
  select pg_temp.no(40), 'Vieux ' || n, 'vieux' || n, now() - make_interval(days => 28 + n)
  from generate_series(1, 5) n;
  passes[3] := public.purger_noms(60, 30, 2);
  passes[4] := public.purger_noms(60, 30, 2);
  perform pg_temp.egal('les noms précédents partent après trente jours', pg_temp.precedents(40),
    'Vieux 1,Vieux 2');
  if passes <> array[2, 1, 2, 1] then
    raise exception 'ECHEC : la purge des noms ne va pas par lots : %', passes;
  end if;

  update public.noms set revoir_le = now() - interval '1 day';
  insert into public.noms (joueur, nom, forme, choisi_le, revoir_le)
  select pg_temp.no(n), 'Lot ' || n, 'lot' || n, now() - interval '61 days', now() - interval '2 days'
  from generate_series(41, 45) n;
  if public.purger_noms(60, 30, 2) <> 2 or public.purger_noms(60, 30, 200) <> 3 then
    raise exception 'ECHEC : la purge des noms de visiteurs ne tient pas sa borne';
  end if;
end;
$$;

do $$
declare
  la_saison constant bigint := pg_temp.saison_des_noms();
  apex constant jsonb := '{"name": "Dinozoon lucifera", "points": 9}';
  classement jsonb;
  fame jsonb;
  resultat jsonb;
begin
  delete from public.noms;
  delete from public.noms_precedents;
  perform pg_temp.choisit(1, 'Mirtal');
  perform pg_temp.choisit(2, 'Corail');
  perform pg_temp.choisit(4, 'Simulacre');
  insert into public.fins_de_saison (saison, joueur, monde, place, pris_le, etat, resultat, cle, tournoi)
  select la_saison, pg_temp.no(n), 1, n, now(), '{}',
    jsonb_build_object('name', 'Espèce ' || n, 'slot', n), n::text, '{"name": "x"}'
  from generate_series(1, 4) n;
  classement := jsonb_build_object('simulated', true, 'standings', (
    select jsonb_agg(apex || jsonb_build_object('slot', n, 'rank', n, 'human', n <> 4) order by n)
    from generate_series(1, 4) n
  ));
  fame := jsonb_build_object(
    'winner', jsonb_build_object('banner', 'lum', 'points', 9, 'members', jsonb_build_array(
      apex || '{"rank": 2}', apex || '{"rank": 3}', apex || '{"rank": 4}'
    )),
    'champion', apex || '{"rank": 1}'
  );
  insert into public.clotures_monde (saison, monde, comptee_le, tournoi)
  values (la_saison, 1, now(), classement);
  insert into public.palmares (saison, monde, entree, mesure) values (la_saison, 1, fame, '{}');
  resultat := '{"name": "Dinozoon lucifera", "slot": 1}';
  insert into public.podiums (saison, pret_le, podium) values (la_saison, now(), jsonb_build_object(
    'joueurs', jsonb_build_array(jsonb_build_object('monde', 1, 'resultat', resultat)),
    'lignes', jsonb_build_array(
      '{"sorte": "banner", "entree": {"banner": "lum", "world": 1}}'::jsonb,
      jsonb_build_object('sorte', 'first:cell', 'entree',
        jsonb_build_object('world', 1, 'result', resultat || '{"slot": 2}')),
      jsonb_build_object('sorte', 'first:loot', 'entree',
        jsonb_build_object('world', 1, 'result', resultat || '{"slot": 3}'))
    ),
    'lignees', '[]'::jsonb
  ));

  perform pg_temp.egal('le lien vers chaque APEX du Hall of Fame, et eux seuls',
    (select string_agg(a.rang || '>' || right(a.joueur::text, 1), ',' order by a.rang)
      from public.palmares_apex a where a.saison = la_saison), '1>1,2>2,3>3');
end;
$$;

create function pg_temp.fin (n integer) returns text language sql stable as $$
  select concat_ws(' | ',
    (select (l #>> '{champion,name}') || coalesce('/' || (l #>> '{champion,species}'), '') || ','
        || (l #>> '{winner,members,0,name}') || ',' || (l #>> '{winner,members,1,name}')
      from jsonb_array_elements(public.lire_palmares(100, 5)) l
      where l ->> 'seasonStart' = (extract(epoch from timestamptz '2000-09-01') * 1000)::bigint::text),
    (select (t #>> '{palmares,champion,name}') || ',' || string_agg(r ->> 'name', ',')
      from public.lire_tournoi(pg_temp.saison_des_noms(), pg_temp.no(n), 500) t,
        jsonb_array_elements(t #> '{classement,standings}') r group by t),
    (select (p #>> '{podium,joueurs,0,resultat,name}') || ','
        || (p #>> '{podium,lignes,1,entree,result,name}') || ','
        || (p #>> '{podium,lignes,2,entree,result,name}') || ',' || (p #>> '{joueur,resultat,name}')
      from public.lire_podium(pg_temp.saison_des_noms(), pg_temp.no(n)) p));
$$;

do $$
declare
  appels bigint;
begin
  begin
    create sequence public.appels_avec_nom;
    alter function public.avec_nom (jsonb, text) rename to avec_nom_vrai;
    execute 'create function public.avec_nom (p_carte jsonb, p_nom text) returns jsonb '
      'language plpgsql set search_path = '''' as $f$ begin '
      'perform pg_catalog.nextval(''public.appels_avec_nom''); '
      'return public.avec_nom_vrai(p_carte, p_nom); end; $f$';
    perform public.lire_palmares(1, 1);
    select case when s.is_called then s.last_value else 0 end into appels
    from public.appels_avec_nom s;
    raise exception using errcode = 'U0001';
  exception when sqlstate 'U0001' then null;
  end;
  perform pg_temp.egal('le Hall of Fame ne nomme que les APEX montrés, une fois chacun',
    appels::text, '2');
end;
$$;

do $$
declare
  la_saison constant bigint := pg_temp.saison_des_noms();
  d constant text := 'Dinozoon lucifera';
begin
  perform pg_temp.egal('le tournoi ne nomme pas plus de places que la taille demandée',
    (select (t #>> '{classement,standings,0,name}') || ',' || (t #>> '{classement,standings,1,name}')
      from public.lire_tournoi(la_saison, pg_temp.no(2), 1) t), 'Mirtal,' || d);
  perform pg_temp.egal('la fin de saison et le Hall of Fame portent les noms choisis',
    pg_temp.fin(2),
    'Mirtal/Dinozoon lucifera,Corail,Dinozoon lucifera'
      || ' | Mirtal,Mirtal,Corail,Dinozoon lucifera,Dinozoon lucifera'
      || ' | Mirtal,Corail,Dinozoon lucifera,Corail');
  if (select p.podium #> '{lignes,0,entree}' from public.podiums p where p.saison = la_saison)
    <> (public.lire_podium(la_saison, pg_temp.no(2)) #> '{podium,lignes,0,entree}') then
    raise exception 'ECHEC : la ligne d''une alliance change au podium';
  end if;
  if exists (select 1 from public.palmares p where p.saison = la_saison and p.entree::text ~ 'Mirtal')
    or exists (select 1 from public.podiums p where p.saison = la_saison and p.podium::text ~ 'Mirtal')
    or exists (select 1 from public.clotures_monde c where c.saison = la_saison and c.tournoi::text ~ 'Mirtal')
  then
    raise exception 'ECHEC : un nom choisi est recopié là où il survivrait au compte (C-09)';
  end if;

  insert into public.noms_precedents (joueur, nom, forme) values (pg_temp.no(1), 'Velum', 'velum');
  perform pg_temp.egal('le nom précédent d''un compte lui est gardé', pg_temp.choisit(6, 'Velum'),
    'pris rien');
  delete from auth.users where id = pg_temp.no(1);
  perform pg_temp.egal('compte supprimé : son nom précédent part', pg_temp.precedents(1), '');
  perform pg_temp.egal('et il est libre aussitôt', pg_temp.choisit(6, 'Velum'),
    'fait neuf premier Velum');
  perform pg_temp.egal('compte supprimé : l''espèce revient partout', pg_temp.fin(2),
    'Dinozoon lucifera,Corail,Dinozoon lucifera'
      || ' | Dinozoon lucifera,Dinozoon lucifera,Corail,Dinozoon lucifera,Dinozoon lucifera'
      || ' | Dinozoon lucifera,Corail,Dinozoon lucifera,Corail');
  perform pg_temp.egal('et son nom est libre', pg_temp.choisit(5, 'Mirtal'),
    'fait neuf premier Mirtal');
  perform pg_temp.egal('sans passer sur le Hall of Fame à qui le reprend',
    split_part(pg_temp.fin(2), ',', 1), d);

  insert into public.palmares_apex (saison, monde, rang, joueur) values (la_saison, 1, 1, pg_temp.no(24));
  insert into public.etats_joueur (joueur, saison, etat, version) values (pg_temp.no(24), la_saison, '{}', 1);
  perform pg_temp.choisit(24, 'Nacre');
  if not public.reprendre_partie(pg_temp.no(24), pg_temp.no(15), 30, 30, 1, 10) then
    raise exception 'ECHEC : la partie du visiteur 24 ne passe pas';
  end if;
  perform pg_temp.egal('la place au Hall of Fame suit le compte',
    split_part(pg_temp.fin(2), ',', 1), 'Nacre/Dinozoon lucifera');
  if not exists (select 1 from public.palmares_apex a where a.joueur = pg_temp.no(15)) then
    raise exception 'ECHEC : la place au Hall of Fame reste au visiteur';
  end if;
end;
$$;

do $$
declare
  faux text;
begin
  foreach faux in array array[
    'choisir_nom(null, %1$L, ''A'', ''a'', 7, 7, 2)', 'choisir_nom(1, null, ''A'', ''a'', 7, 7, 2)',
    'choisir_nom(1, %1$L, null, ''a'', 7, 7, 2)', 'choisir_nom(1, %1$L, ''A'', null, 7, 7, 2)',
    'choisir_nom(1, %1$L, ''A'', ''a'', 0, 7, 2)', 'choisir_nom(1, %1$L, ''A'', ''a'', 7, null, 2)',
    'choisir_nom(1, %1$L, ''A'', ''a'', 7, 7, 0)', 'purger_noms(0, 30, 200)', 'purger_noms(60, null, 200)',
    'purger_noms(60, 30, 0)', 'purger_noms(60, 30, 1001)'
  ] loop
    begin
      execute format('select public.' || faux, pg_temp.no(4));
      raise exception 'ECHEC : accepté hors bornes : %', faux;
    exception when invalid_parameter_value then null;
    end;
  end loop;
end;
$$;

insert into auth.users (id, is_anonymous) select pg_temp.no(n), true from generate_series(101, 700) n;
insert into public.noms (joueur, nom, forme) select pg_temp.no(n), 'P' || n, 'p' || n
from generate_series(101, 700) n;
insert into public.noms_precedents (joueur, nom, forme) select pg_temp.no(n), 'Q' || n, 'q' || n
from generate_series(101, 700) n;
insert into public.fins_de_saison (saison, joueur, monde, place, pris_le)
select pg_temp.saison_des_noms(), pg_temp.no(n), 2, n, now() from generate_series(101, 700) n;
analyze public.noms, public.noms_precedents, public.palmares_apex, public.fins_de_saison,
  public.presences, public.sanctions;
set local enable_seqscan = off;
do $$
declare
  s constant bigint := pg_temp.saison_des_noms();
  j constant uuid := pg_temp.no(150);
  la_fin text;
  du_monde text;
  du_palmares text;
begin
  perform pg_temp.plan_par_index(format('select n.nom from public.noms n where n.joueur = %L', j),
    'noms', 'noms_pkey');
  perform pg_temp.plan_par_index(
    'select 1 from public.noms n where n.forme = ''p150''', 'noms', 'noms_par_forme');
  perform pg_temp.plan_par_index(
    'select 1 from public.noms_precedents d where d.forme = ''q150'' and d.quitte_le > now() - interval ''7 days''',
    'noms_precedents', 'noms_precedents_par_forme');
  perform pg_temp.plan_par_index(format(
    'select g.forme from public.noms_precedents g where g.joueur = %L', j),
    'noms_precedents', 'noms_precedents_pkey');
  perform pg_temp.plan_par_index(
    'select n.joueur from public.noms n where n.revoir_le <= now() order by n.revoir_le, n.joueur limit 200',
    'noms', 'noms_a_revoir');
  perform pg_temp.plan_par_index(
    'select d.joueur from public.noms_precedents d where d.quitte_le < now() - interval ''30 days'' '
    'order by d.quitte_le, d.joueur, d.forme limit 200',
    'noms_precedents', 'noms_precedents_par_date');
  perform pg_temp.plan_par_index(format(
    'select p.derniere from public.presences p where p.joueur = %L order by p.jour desc limit 1', j),
    'presences', 'presences_pkey');
  perform pg_temp.plan_par_index(format(
    'select 1 from public.sanctions x where x.joueur = %L and x.saison = %s and x.etat = ''en_cours''', j, s),
    'sanctions', null);
  perform pg_temp.plan_par_index(format(
    'select a.rang from public.palmares_apex a where a.saison = %s and a.monde = 1', s),
    'palmares_apex', 'palmares_apex_pkey');
  perform pg_temp.plan_par_index(format(
    'select a.rang from public.palmares_apex a where a.joueur = %L', j),
    'palmares_apex', 'palmares_apex_par_joueur');
  la_fin := format('select f.joueur from public.fins_de_saison f where f.saison = %s and f.monde = 1', s);
  perform pg_temp.plan_par_index(la_fin || ' and f.place = 2', 'fins_de_saison', 'fins_par_monde');
  perform pg_temp.plan_par_index(la_fin, 'fins_de_saison', null);
  du_monde := format(
    'select jsonb_object_agg(l.place::text, l.nom) from (select x.place, '
    '(select n.nom from public.noms n where n.joueur = x.joueur) as nom '
    'from public.fins_de_saison x where x.saison = %s and x.monde = 1 '
    'order by x.place limit 500) l where l.nom is not null', s);
  perform pg_temp.plan_par_index(du_monde, 'fins_de_saison', 'fins_par_monde');
  perform pg_temp.plan_par_index(du_monde, 'noms', 'noms_pkey');
  du_palmares := format(
    'select jsonb_object_agg(l.rang::text, l.nom) from (select a.rang, '
    '(select n.nom from public.noms n where n.joueur = a.joueur) as nom '
    'from public.palmares_apex a where a.saison = %s and a.monde = 1 '
    'order by a.rang limit 10000) l where l.nom is not null', s);
  perform pg_temp.plan_par_index(du_palmares, 'palmares_apex', 'palmares_apex_pkey');
  perform pg_temp.plan_par_index(du_palmares, 'noms', 'noms_pkey');
end;
$$;
set local enable_seqscan = on;

set local role service_role;
do $$
begin
  if public.choisir_nom(1, '00000000-0000-4000-8000-0000ab100010', 'Service', 'service', 7, 7, 2)
      ->> 'reponse' <> 'fait'
    or public.lire_nom('00000000-0000-4000-8000-0000ab100010') ->> 'nom' <> 'Service'
    or public.purger_noms(60, 30, 1) is null
    or public.lire_palmares(1, 1) is null
    or public.lire_podium(1, '00000000-0000-4000-8000-0000ab100004') is null
    or public.lire_tournoi(1, '00000000-0000-4000-8000-0000ab100004', 1) is not null then
    raise exception 'ECHEC : le serveur ne tient pas les noms';
  end if;
end;
$$;
reset role;

do $$
declare
  un_role text;
  demande text;
begin
  foreach demande in array array[
    'select 1 from public.noms', 'select 1 from public.noms_precedents',
    'select 1 from public.palmares_apex',
    'insert into public.noms (joueur, nom, forme) values (gen_random_uuid(), ''A'', ''a'')',
    'update public.noms set nom = ''A''', 'delete from public.noms',
    'delete from public.noms_precedents', 'delete from public.palmares_apex',
    'select public.lire_nom(gen_random_uuid())',
    'select public.choisir_nom(1, gen_random_uuid(), ''A'', ''a'', 7, 7, 2)',
    'select public.purger_noms(60, 30, 1)',
    'select public.avec_nom(''{}'', ''A'')', 'select public.nommer_vitrine()',
    'select public.lier_palmares()',
    'select public.porter_le_nom(gen_random_uuid(), gen_random_uuid())',
    'select public.porter_sans_demandes(gen_random_uuid(), gen_random_uuid(), 1, 1, 1, 1)',
    'select public.palmares_nomme(1, 1, ''{}'')', 'select public.nom_a_la_fin(1, 1, 1)',
    'select public.podium_nomme(1, ''{}'')', 'select public.lire_palmares(1, 1)',
    'select public.lire_podium(1, gen_random_uuid())', 'select public.lire_tournoi(1, gen_random_uuid(), 1)'
  ] loop
    foreach un_role in array array['anon', 'authenticated', 'service_role'] loop
      continue when un_role = 'service_role' and demande !~
        '\.(avec_nom|nommer_vitrine|porter_le_nom|porter_sans_demandes|lier_palmares|palmares_nomme|nom_a_la_fin|podium_nomme)\(';
      begin
        execute format('set local role %I', un_role);
        execute demande;
        raise exception 'ECHEC : % peut faire : %', un_role, demande;
      exception when insufficient_privilege then null;
      end;
      reset role;
    end loop;
  end loop;
end;
$$;

create function pg_temp.signale (n integer, p_place integer, p_nom text) returns text
language sql as $$
  select (r ->> 'reponse') || case when (r ->> 'neuf')::boolean then ' neuf' else '' end
    || coalesce(' ' || (r ->> 'espece'), '')
  from public.signaler_nom(
    pg_temp.saison_des_noms(), pg_temp.no(n), p_place, p_nom, 3, 24, 30
  ) r;
$$;
create function pg_temp.dossier (n integer, p_nom text) returns bigint language sql stable as $$
  select s.id from public.signalements_nom s where s.porteur = pg_temp.no(n) and s.nom = p_nom;
$$;
create function pg_temp.file (n integer) returns text language sql stable as $$
  select coalesce(string_agg(concat_ws(' ', l ->> 'name', '(' || (l ->> 'species') || ')',
    coalesce(l ->> 'now', '-'), l ->> 'former', l ->> 'reports', l ->> 'own'), ' ; '), 'rien')
  from jsonb_array_elements(public.lire_noms_signales(pg_temp.no(n), 50, 2)) l;
$$;
create function pg_temp.copies (n integer) returns text language sql stable as $$
  select string_agg(distinct c.ou || '=' || c.nom, ' ' order by c.ou || '=' || c.nom)
  from (
    select 1 as ou, a.nom_attaquant as nom from public.attaques a where a.attaquant = pg_temp.no(n)
    union all select 2, a.nom_defenseur from public.attaques a where a.defenseur = pg_temp.no(n)
    union all select 3, r.nom_aidant from public.renforts r where r.aidant = pg_temp.no(n)
    union all select 4, e.nom_espion from public.espionnages e where e.espion = pg_temp.no(n)
    union all select 5, e.nom_cible from public.espionnages e where e.cible = pg_temp.no(n)
    union all select 6, m.nom from public.messages_alliance m where m.auteur = pg_temp.no(n)
    union all select 7, k.nom from public.masques_discussion k where k.auteur = pg_temp.no(n)
  ) c;
$$;
create function pg_temp.ecrit_les_copies (n integer, autre integer, p_nom text, p_depart bigint)
returns void language sql as $$
  insert into public.attaques (saison, monde, attaquant, defenseur, place_attaquant,
    place_defenseur, nom_attaquant, nom_defenseur, troupes, depart, arrivee, combat)
  values
    (pg_temp.saison_des_noms(), 1, pg_temp.no(n), pg_temp.no(autre), n, autre, p_nom, 'Voisin',
      '{}', p_depart, 2, 3),
    (pg_temp.saison_des_noms(), 1, pg_temp.no(autre), pg_temp.no(n), autre, n, 'Voisin', p_nom,
      '{}', p_depart, 2, 3);
  insert into public.attaques (saison, monde, attaquant, defenseur, place_attaquant,
    place_defenseur, nom_attaquant, nom_defenseur, troupes, depart, arrivee, combat)
  values (pg_temp.saison_des_noms(), 1, pg_temp.no(59), pg_temp.no(60), 59, 60, 'Tiers', 'Tiers',
    '{}', p_depart, 2, 3);
  insert into public.renforts (attaque, aidant, nom_aidant, troupes, arrivee)
  select a.id, pg_temp.no(n), p_nom, '{}', 2 from public.attaques a
  where a.attaquant = pg_temp.no(59) and a.depart = p_depart;
  insert into public.espionnages (saison, monde, espion, cible, place_espion, place_cible,
    nom_espion, nom_cible, reussi, moment)
  values
    (pg_temp.saison_des_noms(), 1, pg_temp.no(n), pg_temp.no(autre), n, autre, p_nom, 'Voisin', true, 1),
    (pg_temp.saison_des_noms(), 1, pg_temp.no(autre), pg_temp.no(n), autre, n, 'Voisin', p_nom, true, 1);
  insert into public.messages_alliance (saison, monde, banniere, auteur, place, nom, texte)
  values (pg_temp.saison_des_noms(), 1, 'lum', pg_temp.no(n), n, p_nom, 'Bonjour');
  insert into public.masques_discussion (saison, joueur, auteur, place, nom)
  values (pg_temp.saison_des_noms(), pg_temp.no(autre), pg_temp.no(n), n, p_nom);
$$;

do $$
declare
  la_saison constant bigint := pg_temp.saison_des_noms();
  e constant text := 'Lycozoon abyssalis';
  lus text;
begin
  delete from public.noms;
  delete from public.noms_precedents;
  delete from public.vitrines v where v.saison = la_saison;
  insert into public.gardiens (joueur) values (pg_temp.no(16)), (pg_temp.no(17));
  perform pg_temp.montre(n, e) from unnest(array[2, 3, 4, 5, 6, 7, 16, 17, 31, 32, 33, 34]) n;

  perform pg_temp.egal('sans nom choisi, rien à signaler', pg_temp.signale(2, 3, e), 'parti');
  perform pg_temp.choisit(3, 'Corail');
  perform pg_temp.vieillir(3, 8);
  perform pg_temp.choisit(3, 'Velum');
  perform pg_temp.vieillir(3, 8);
  perform pg_temp.choisit(3, 'Mirtal');
  perform pg_temp.egal('le nom vu n''est pas celui porté', pg_temp.signale(2, 3, 'Velum'), 'parti');
  perform pg_temp.egal('une place vide', pg_temp.signale(2, 499, 'Mirtal'), 'parti');
  perform pg_temp.egal('soi-même', pg_temp.signale(3, 3, 'Mirtal'), 'parti');
  perform pg_temp.egal('un premier signalement rend l''espèce', pg_temp.signale(2, 3, 'Mirtal'),
    'fait neuf ' || e);
  perform pg_temp.egal('rejoué, il ne compte pas deux fois', pg_temp.signale(2, 3, 'Mirtal'), 'fait ' || e);
  perform pg_temp.egal('qui n''a rien signalé ne cache rien',
    public.noms_caches(pg_temp.no(4), 50)::text, '[]');
  perform pg_temp.egal('qui a signalé cache le nom, l''espèce à la place',
    public.noms_caches(pg_temp.no(2), 50)::text,
    jsonb_build_array(jsonb_build_object('name', 'Mirtal', 'species', e))::text);

  perform pg_temp.signale(n, 3, 'Mirtal') from unnest(array[4, 5, 6, 7, 31, 32, 33, 34, 16]) n;
  perform pg_temp.egal('dix signalements ne cachent rien aux autres', pg_temp.vu(3), 'Mirtal / ' || e);
  perform pg_temp.egal('le gardien voit le nom, l''espèce, les noms d''avant et combien',
    pg_temp.file(16), 'Mirtal (' || e || ') Mirtal ["Velum", "Corail"] 10 false');
  if (public.lire_noms_signales(pg_temp.no(16), 50, 2) #>> '{0,since}')::bigint
    <> floor(extract(epoch from now()) * 1000)::bigint then
    raise exception 'ECHEC : le gardien ne voit pas depuis quand';
  end if;
  if public.lire_noms_signales(pg_temp.no(2), 50, 2) is not null
    or public.garder_nom(pg_temp.no(2), pg_temp.dossier(3, 'Mirtal')) is not null
    or public.retirer_nom(pg_temp.no(2), pg_temp.dossier(3, 'Mirtal'), 30) is not null then
    raise exception 'ECHEC : un joueur ordinaire lit ou décide les noms signalés';
  end if;
  if public.lire_noms_signales(pg_temp.no(16), 50, 2)::text ~ '00000000-0000-4000' then
    raise exception 'ECHEC : le gardien reçoit un numéro de compte (B-18)';
  end if;

  perform pg_temp.egal('garder', public.garder_nom(pg_temp.no(16), pg_temp.dossier(3, 'Mirtal')), 'fait');
  perform pg_temp.egal('garder vide la file', pg_temp.file(16), 'rien');
  perform pg_temp.egal('rejoué', public.garder_nom(pg_temp.no(16), pg_temp.dossier(3, 'Mirtal')),
    'deja_garde');
  perform pg_temp.egal('le second gardien arrive trop tard',
    public.retirer_nom(pg_temp.no(17), pg_temp.dossier(3, 'Mirtal'), 30), 'deja_garde');
  perform pg_temp.egal('le nom gardé reste', pg_temp.vu(3), 'Mirtal / ' || e);
  perform pg_temp.egal('un signalement de plus se prend', pg_temp.signale(17, 3, 'Mirtal'), 'fait neuf ' || e);
  perform pg_temp.egal('sans rouvrir la décision', pg_temp.file(16), 'rien');
  perform pg_temp.egal('un dossier inconnu', public.retirer_nom(pg_temp.no(16), 0, 30), 'parti');

  perform pg_temp.choisit(n, 'Nom ' || n, 'nom' || n) from unnest(array[4, 5, 6, 16]) n;
  perform pg_temp.egal('le deuxième du jour', pg_temp.signale(2, 4, 'Nom 4'), 'fait neuf ' || e);
  perform pg_temp.egal('le troisième', pg_temp.signale(2, 5, 'Nom 5'), 'fait neuf ' || e);
  perform pg_temp.egal('le quatrième est de trop', pg_temp.signale(2, 6, 'Nom 6'), 'trop');
  perform pg_temp.egal('un déjà signalé passe encore', pg_temp.signale(2, 5, 'Nom 5'), 'fait ' || e);
  update public.signalements_nom_joueurs set cree_le = now() - interval '25 hours'
  where joueur = pg_temp.no(2);
  perform pg_temp.egal('le lendemain, il peut', pg_temp.signale(2, 6, 'Nom 6'), 'fait neuf ' || e);

  perform pg_temp.signale(3, 16, 'Nom 16');
  perform pg_temp.egal('un gardien voit son propre nom signalé',
    split_part(pg_temp.file(16), ' ; ', 4), 'Nom 16 (' || e || ') Nom 16 [] 1 true');
  perform pg_temp.egal('sans le garder', public.garder_nom(pg_temp.no(16), pg_temp.dossier(16, 'Nom 16')),
    'sien');
  perform pg_temp.egal('ni le retirer', public.retirer_nom(pg_temp.no(16), pg_temp.dossier(16, 'Nom 16'), 30),
    'sien');
  perform pg_temp.egal('un autre gardien décide',
    public.retirer_nom(pg_temp.no(17), pg_temp.dossier(16, 'Nom 16'), 30), 'fait');
  perform pg_temp.egal('et l''espèce revient', pg_temp.vu(16), e);

  select string_agg(distinct l ->> 'name', ',') into lus
  from jsonb_array_elements(public.noms_caches(pg_temp.no(2), 1)) l;
  perform pg_temp.egal('la liste cachée est bornée, le plus récent d''abord', lus, 'Nom 6');
end;
$$;

do $$
declare
  e constant text := 'Lycozoon abyssalis';
  avant text;
begin
  delete from public.signalements_nom;
  perform pg_temp.ecrit_les_copies(3, 7, 'Mirtal', 1000);
  perform pg_temp.egal('les sept copies portent le nom', pg_temp.copies(3),
    '1=Mirtal 2=Mirtal 3=Mirtal 4=Mirtal 5=Mirtal 6=Mirtal 7=Mirtal');
  insert into public.messages_alliance (saison, monde, banniere, auteur, place, nom, texte)
  select pg_temp.saison_des_noms(), 1, 'lum', pg_temp.no(7), 7, 'Voisin', t
  from unnest(array[
    E'«\u00a0Mirtal\u00a0: Bonjour\u00a0» Salut', '"Mirtal: hello" hi', 'Mirtal est là',
    E'«\u00a0Mirtalo\u00a0: rien\u00a0»'
  ]) t;
  perform pg_temp.signale(2, 3, 'Mirtal');
  avant := pg_temp.vu(7) || pg_temp.copies(59) || pg_temp.copies(60);
  perform pg_temp.egal('retirer', public.retirer_nom(pg_temp.no(16), pg_temp.dossier(3, 'Mirtal'), 30), 'fait');
  perform pg_temp.egal('la vitrine reprend l''espèce', pg_temp.vu(3), e);
  perform pg_temp.egal('les sept copies aussi', pg_temp.copies(3),
    format('1=%1$s 2=%1$s 3=%1$s 4=%1$s 5=%1$s 6=%1$s 7=%1$s', e));
  perform pg_temp.egal('celles des autres ne bougent pas', pg_temp.copies(7),
    '1=Voisin 2=Voisin 4=Voisin 5=Voisin 6=Voisin');
  perform pg_temp.egal('ni leurs vitrines', pg_temp.vu(7) || pg_temp.copies(59) || pg_temp.copies(60), avant);
  perform pg_temp.egal('une réponse qui le cite dit l''espèce, une phrase libre reste',
    (select string_agg(translate(m.texte, U&'\00a0', ' '), ' | ' order by m.id)
      from public.messages_alliance m where m.auteur = pg_temp.no(7)),
    format('« %1$s : Bonjour » Salut | "%1$s: hello" hi | Mirtal est là | « Mirtalo : rien »', e));
  perform pg_temp.egal('rejoué, rien ne bouge',
    public.retirer_nom(pg_temp.no(16), pg_temp.dossier(3, 'Mirtal'), 30), 'deja_retire');
  perform pg_temp.egal('le porteur apprend le retrait', public.lire_nom(pg_temp.no(3))::text,
    '{"nom": null, "retire": true, "choisi_le": null}');
  if public.lire_nom(pg_temp.no(7)) is not null then
    raise exception 'ECHEC : un retrait se lit chez un autre';
  end if;
  perform pg_temp.egal('il ne le reprend pas', pg_temp.choisit(3, 'Mirtal'), 'retire rien');
  perform pg_temp.egal('personne ne le prend, même écrit autrement', pg_temp.choisit(7, 'M1rtal', 'mirtal'),
    'retire rien');
  if exists (select 1 from public.noms n where n.forme = 'mirtal') then
    raise exception 'ECHEC : un nom retiré est de nouveau porté';
  end if;

  perform pg_temp.ecrit_les_copies(3, 31, 'Mirtal', 2000);
  perform pg_temp.egal('une copie qui part avec le nom lu avant le retrait dit l''espèce', pg_temp.copies(3),
    format('1=%1$s 2=%1$s 3=%1$s 4=%1$s 5=%1$s 6=%1$s 7=%1$s', e));
  delete from public.attaques where depart = 2000;
  delete from public.espionnages where cible = pg_temp.no(31) or espion = pg_temp.no(31);
  delete from public.masques_discussion where joueur = pg_temp.no(31);

  perform pg_temp.egal('il en choisit un autre aussitôt, sans compter comme un premier nom',
    pg_temp.choisit(3, 'Nacre'), 'fait neuf Nacre');
  perform pg_temp.egal('et le retrait ne se dit plus', public.lire_nom(pg_temp.no(3)) ->> 'retire', null);
end;
$$;

do $$
declare
  e constant text := 'Lycozoon abyssalis';
begin
  delete from public.renforts where aidant = pg_temp.no(3);
  delete from public.attaques where pg_temp.no(3) in (attaquant, defenseur);
  delete from public.espionnages where pg_temp.no(3) in (espion, cible);
  delete from public.messages_alliance where auteur = pg_temp.no(3);
  delete from public.masques_discussion where auteur = pg_temp.no(3);
  perform pg_temp.signale(4, 3, 'Nacre');
  perform pg_temp.ecrit_les_copies(3, 32, 'Nacre', 3000);
  perform pg_temp.vieillir(3, 8);
  perform pg_temp.egal('un nom signalé se quitte', pg_temp.choisit(3, 'Lagune'), 'fait neuf Lagune');
  perform pg_temp.ecrit_les_copies(3, 33, 'Lagune', 3500);
  perform pg_temp.egal('le gardien voit qu''il a changé', pg_temp.file(16),
    'Nacre (' || e || ') Lagune ["Velum"] 1 false');
  perform pg_temp.egal('retirer l''ancien', public.retirer_nom(pg_temp.no(16), pg_temp.dossier(3, 'Nacre'), 30),
    'fait');
  perform pg_temp.egal('laisse le nouveau', pg_temp.vu(3), 'Lagune / ' || e);
  perform pg_temp.egal('ôte l''ancien de ses noms d''avant', pg_temp.precedents(3), 'Velum');
  perform pg_temp.egal('et des copies, sauf celles au nouveau nom', pg_temp.copies(3),
    (select string_agg(format('%s=Lagune %s=%s', n, n, e), ' ' order by n) from generate_series(1, 7) n));
  perform pg_temp.egal('le nouveau n''est pas dit retiré', public.lire_nom(pg_temp.no(3)) ->> 'retire', null);
  perform pg_temp.vieillir(3, 8);
  perform pg_temp.egal('l''ancien ne se reprend pas', pg_temp.choisit(3, 'Nacre'), 'retire Lagune');

  perform pg_temp.vieillir(5, 8);
  perform pg_temp.signale(4, 5, 'Nom 5');
  perform pg_temp.choisit(5, 'NOM 5', 'nom5');
  perform pg_temp.signale(6, 5, 'NOM 5');
  update public.signalements_nom set revoir_le = now() + interval '1 day'
  where porteur = pg_temp.no(5);
  perform pg_temp.signale(32, 5, 'NOM 5');
  perform pg_temp.egal('un signalement de plus repousse l''oubli',
    (select string_agg(s.nom || ' ' || (s.revoir_le::date - current_date), ',' order by s.id)
      from public.signalements_nom s where s.porteur = pg_temp.no(5)), 'Nom 5 1,NOM 5 30');
  perform pg_temp.egal('deux façons d''écrire un nom, deux dossiers',
    (select count(*)::text from public.signalements_nom s where s.porteur = pg_temp.no(5)), '2');
  perform public.retirer_nom(pg_temp.no(16), pg_temp.dossier(5, 'Nom 5'), 30);
  perform pg_temp.egal('retirer l''un retire l''autre', pg_temp.vu(5), e);
  perform pg_temp.egal('et ferme les deux', pg_temp.file(16), 'rien');

  perform pg_temp.choisit(37, 'Nom 37', 'nom37');
  perform pg_temp.montre(37, e);
  perform pg_temp.vieillir(37, 8);
  perform pg_temp.signale(4, 37, 'Nom 37');
  perform pg_temp.choisit(37, 'NOM 37', 'nom37');
  perform public.retirer_nom(pg_temp.no(16), pg_temp.dossier(37, 'Nom 37'), 30);
  perform pg_temp.ecrit_les_copies(37, 34, 'NOM 37', 4000);
  perform pg_temp.egal('une autre écriture du nom retiré, jamais signalée, ne se recopie pas',
    pg_temp.copies(37), format('1=%1$s 2=%1$s 3=%1$s 4=%1$s 5=%1$s 6=%1$s 7=%1$s', e));
  if pg_get_functiondef('public.nom_a_ecrire(uuid, text)'::regprocedure)
    ~ 'pg_try_advisory[^;]*exists' then
    raise exception 'ECHEC : le nom à écrire se relit après le verrou';
  end if;

  perform pg_temp.signale(7, 6, 'Nom 6');
  delete from public.noms where joueur = pg_temp.no(6);
  perform pg_temp.egal('un nom quitté reste caché', public.noms_caches(pg_temp.no(7), 9) #>> '{0,name}', 'Nom 6');
  perform pg_temp.egal('un nom qui attend une décision ne se prend pas',
    pg_temp.choisit(31, 'NOM 6', 'nom6'), 'pris rien');
  perform public.garder_nom(pg_temp.no(16), pg_temp.dossier(6, 'Nom 6'));
  perform pg_temp.egal('gardé, il se prend', pg_temp.choisit(31, 'NOM 6', 'nom6'),
    'fait neuf premier NOM 6');
  perform pg_temp.choisit(6, 'Nom 60', 'nom60');
  perform pg_temp.signale(32, 6, 'Nom 60');
  delete from public.noms where joueur = pg_temp.no(6);
  perform public.retirer_nom(pg_temp.no(16), pg_temp.dossier(6, 'Nom 60'), 30);
  perform pg_temp.egal('retiré, il ne se prend plus', pg_temp.choisit(32, 'NOM 60', 'nom60'),
    'retire rien');
  perform pg_temp.egal('un autre l''a pris : il n''a rien fait, son nom se voit',
    public.noms_caches(pg_temp.no(7), 9)::text, '[]');
end;
$$;

do $$
declare
  la_saison constant bigint := pg_temp.saison_des_noms();
  e constant text := 'Lycozoon abyssalis';
begin
  delete from public.signalements_nom;
  insert into public.etats_joueur (joueur, saison, etat, version)
  values (pg_temp.no(35), la_saison, '{"counters": {"harvests": 3}}', 1);
  perform pg_temp.montre(35, e);
  perform pg_temp.choisit(35, 'Passager');
  perform pg_temp.choisit(36, 'Autre');
  perform pg_temp.montre(36, e);
  perform pg_temp.signale(n, 35, 'Passager') from unnest(array[2, 18]) n;
  perform pg_temp.signale(35, 36, 'Autre');
  perform pg_temp.signale(35, 3, 'Lagune');
  perform pg_temp.signale(18, 36, 'Autre');
  perform pg_temp.ecrit_les_copies(35, 34, 'Passager', 5000);
  if not public.reprendre_partie(pg_temp.no(35), pg_temp.no(18), 30, 30, 1, 10) then
    raise exception 'ECHEC : la partie du visiteur 35 ne passe pas';
  end if;
  perform pg_temp.egal('le signalement suit le nom dans le compte',
    (select string_agg(s.nom || ' ' || right(s.porteur::text, 2) || ' ' || (
        select string_agg(right(j.joueur::text, 2), '+') from public.signalements_nom_joueurs j
        where j.signalement = s.id
      ), ',' order by s.nom) from public.signalements_nom s), 'Autre 36 18,Lagune 03 18,Passager 18 02');

  delete from auth.users where id = pg_temp.no(36);
  perform pg_temp.egal('compte supprimé : les signalements reçus partent',
    (select count(*)::text from public.signalements_nom s where s.nom = 'Autre'), '0');
  perform pg_temp.choisit(34, 'Orphelin');
  perform pg_temp.signale(2, 34, 'Orphelin');
  delete from public.noms where joueur = pg_temp.no(34);
  perform pg_temp.vieillir(31, 8);
  perform pg_temp.egal('un nom quitté, encore signalé, ne se prend pas',
    pg_temp.choisit(31, 'Orphelin'), 'pris NOM 6');
  delete from auth.users where id = pg_temp.no(2);
  perform pg_temp.egal('compte supprimé : les signalements faits partent',
    (select string_agg(right(j.joueur::text, 2), ',') from public.signalements_nom_joueurs j), '18');
  perform pg_temp.egal('un nom que plus personne ne signale quitte la file', pg_temp.file(16),
    'Lagune (' || e || ') Lagune ["Velum"] 1 false');
  perform pg_temp.egal('un nom que plus personne ne signale se prend',
    pg_temp.choisit(31, 'Orphelin'), 'fait neuf Orphelin');

  perform public.retirer_nom(pg_temp.no(16), pg_temp.dossier(18, 'Passager'), 30);
  perform pg_temp.egal('les copies d''avant la reprise perdent aussi le nom retiré', pg_temp.copies(35),
    format('1=%1$s 2=%1$s 3=%1$s 4=%1$s 5=%1$s 6=%1$s 7=%1$s', e));
  update public.vitrines set carte = carte || '{"banner": "lum"}'
  where joueur = pg_temp.no(33) and saison = la_saison;
  perform public.masquer_joueur(la_saison, pg_temp.no(33), m.id, 50)
  from public.messages_alliance m where m.auteur = pg_temp.no(35);
  perform pg_temp.egal('et le masque posé après aussi',
    (select k.nom from public.masques_discussion k
      where k.joueur = pg_temp.no(33) and k.auteur = pg_temp.no(35)), e);
end;
$$;

do $$
begin
  delete from public.signalements_nom;
  perform pg_temp.choisit(38, 'Jean Dupont', 'jeandupont');
  perform pg_temp.montre(38, 'Lycozoon abyssalis');
  perform pg_temp.signale(4, 38, 'Jean Dupont');
  perform public.retirer_nom(pg_temp.no(16), pg_temp.dossier(38, 'Jean Dupont'), 30);
  delete from auth.users where id = pg_temp.no(38);
  if exists (
    select 1 from public.noms_retires r where row_to_json(r)::text ~* 'jean.?dupont'
  ) then
    raise exception 'ECHEC : un nom retiré ne laisse aucun texte, même après la suppression du compte';
  end if;
  perform pg_temp.egal('sans son texte, il reste interdit',
    pg_temp.choisit(39, 'J3an Dupont', 'jeandupont'), 'retire rien');
end;
$$;

do $$
declare
  passes integer[];
begin
  delete from public.signalements_nom;
  insert into public.signalements_nom (porteur, nom, forme, etat, revoir_le)
  select pg_temp.no(3), 'Vieux ' || n, 'vieux' || n, 'retire', now() - make_interval(days => n)
  from generate_series(1, 3) n;
  insert into public.signalements_nom (porteur, nom, forme, revoir_le) values
    (pg_temp.no(3), 'Lagune', 'lagune', now() - interval '9 days'),
    (pg_temp.no(3), 'LAGUNE', 'lagune', now() - interval '8 days'),
    (pg_temp.no(3), 'Neuf', 'neuf', now() + interval '1 day');
  passes[1] := public.purger_signalements_nom(30, 2);
  passes[2] := public.purger_signalements_nom(30, 2);
  passes[3] := public.purger_signalements_nom(30, 2);
  if passes <> array[0, 2, 1] then
    raise exception 'ECHEC : la purge des noms signalés ne va pas par lots : %', passes;
  end if;
  perform pg_temp.egal('un nom porté se garde, un nom quitté s''oublie au bout du délai',
    (select string_agg(s.nom || ' ' || (s.revoir_le::date - current_date), ',' order by s.nom)
      from public.signalements_nom s where s.nom <> 'LAGUNE'), 'Lagune 30,Neuf 1');
  perform pg_temp.egal('un nom écrit autrement est encore porté',
    (select s.etat || ' ' || (s.revoir_le::date - current_date)
      from public.signalements_nom s where s.nom = 'LAGUNE'), 'a_regarder 30');
  if not exists (
    select 1 from public.noms_retires r where r.empreinte = public.empreinte_du_nom('mirtal')
  ) then
    raise exception 'ECHEC : la purge rend un nom retiré';
  end if;
end;
$$;

do $$
declare
  faux text;
begin
  foreach faux in array array[
    'signaler_nom(null, %1$L, 1, ''A'', 3, 24, 30)', 'signaler_nom(1, null, 1, ''A'', 3, 24, 30)',
    'signaler_nom(1, %1$L, null, ''A'', 3, 24, 30)', 'signaler_nom(1, %1$L, 1, null, 3, 24, 30)',
    'signaler_nom(1, %1$L, 1, ''A'', 0, 24, 30)', 'signaler_nom(1, %1$L, 1, ''A'', 3, null, 30)',
    'signaler_nom(1, %1$L, 1, ''A'', 3, 24, 401)', 'retirer_nom(%1$L, 1, null)',
    'purger_signalements_nom(0, 1)', 'purger_signalements_nom(30, 1001)'
  ] loop
    begin
      execute format('select public.' || faux, pg_temp.no(4));
      raise exception 'ECHEC : accepté hors bornes : %', faux;
    exception when invalid_parameter_value then null;
    end;
  end loop;
end;
$$;

insert into public.signalements_nom (porteur, nom, forme, revoir_le, etat)
select pg_temp.no(n), 'P' || n, 'p' || n, now() + make_interval(days => n),
  case when n % 2 = 0 then 'a_regarder' else 'garde' end
from generate_series(101, 700) n;
insert into public.signalements_nom_joueurs (signalement, joueur, cree_le)
select s.id, pg_temp.no(100 + m), now() - make_interval(hours => m)
from public.signalements_nom s, generate_series(1, 10) m where s.porteur <> pg_temp.no(100 + m);
insert into public.noms_retires (empreinte)
select public.empreinte_du_nom('r' || n) from generate_series(1, 600) n;
analyze public.signalements_nom, public.signalements_nom_joueurs, public.noms_retires;
set local enable_seqscan = off;
do $$
declare
  j constant uuid := pg_temp.no(105);
  v_copie text[];
begin
  foreach v_copie slice 1 in array array[
    ['attaques a where a.attaquant = %1$L',
      'attaques', 'attaques_attaquant_depart_place_key|attaques_par_paire'],
    ['attaques a where a.defenseur = %1$L',
      'attaques', 'attaques_par_defenseur'],
    ['renforts r where r.aidant = %1$L',
      'renforts', 'renforts_par_aidant'],
    ['espionnages e where e.espion = %1$L',
      'espionnages', 'espionnages_par_espion'],
    ['espionnages e where e.cible = %1$L',
      'espionnages', 'espionnages_par_cible'],
    ['messages_alliance m where m.auteur = %1$L',
      'messages_alliance', 'messages_par_auteur'],
    ['places l join public.attaques a on a.saison = l.saison and a.monde = l.monde where l.joueur = %1$L',
      'attaques', 'attaques_par_monde'],
    ['places l join public.espionnages e on e.saison = l.saison and e.monde = l.monde where l.joueur = %1$L',
      'espionnages', 'espionnages_par_monde'],
    ['places l join public.messages_alliance m on m.saison = l.saison and m.monde = l.monde where l.joueur = %1$L',
      'messages_alliance', 'messages_par_monde'],
    ['places l join public.masques_discussion k on k.saison = l.saison where l.joueur = %1$L',
      'masques_discussion', 'masques_par_saison']
  ] loop
    perform pg_temp.plan_par_index(
      format('select 1 from public.' || v_copie[1], j), v_copie[2], v_copie[3]);
  end loop;
  perform pg_temp.plan_par_index(format(
    'select 1 from public.signalements_nom_joueurs j where j.joueur = %L and j.cree_le > now() - interval ''24 hours''', j),
    'signalements_nom_joueurs', 'signalements_nom_par_joueur');
  perform pg_temp.plan_par_index(
    'select s.id from public.signalements_nom s where s.etat = ''a_regarder'' order by s.ouvert_le, s.id limit 50',
    'signalements_nom', 'signalements_nom_a_regarder');
  perform pg_temp.plan_par_index(format(
    'select s.id from public.signalements_nom s where s.id in (
      select d.id from public.signalements_nom d where d.porteur in (%1$L, %1$L)
      union select j.signalement from public.signalements_nom_joueurs j where j.joueur = %1$L
    ) order by s.id for update', j), 'signalements_nom', 'signalements_nom_porteur_nom_key');
  perform pg_temp.plan_par_index(format(
    'select 1 from public.signalements_nom s where s.forme = ''p120'' and s.porteur <> %L and s.etat = ''a_regarder''
      and exists (select 1 from public.signalements_nom_joueurs j where j.signalement = s.id)', j),
    'signalements_nom', 'signalements_nom_attendus');
  perform pg_temp.plan_par_index(
    'select s.id from public.signalements_nom s where s.revoir_le <= now() order by s.revoir_le, s.id limit 200',
    'signalements_nom', 'signalements_nom_a_revoir');
  perform pg_temp.plan_par_index(format(
    'select 1 from public.signalements_nom s where s.porteur = %L and s.etat = ''retire''', j),
    'signalements_nom', 'signalements_nom_porteur_nom_key');
  perform pg_temp.plan_par_index(
    'select 1 from public.noms_retires r where r.empreinte = public.empreinte_du_nom(''r5'')', 'noms_retires', 'noms_retires_pkey');
end;
$$;
set local enable_seqscan = on;

set local role service_role;
do $$
begin
  if public.signaler_nom(1, '00000000-0000-4000-8000-0000ab100010', 499, 'A', 3, 24, 30) is null
    or public.noms_caches('00000000-0000-4000-8000-0000ab100010', 5) is null
    or public.lire_noms_signales('00000000-0000-4000-8000-0000ab100016', 5, 2) is null
    or public.garder_nom('00000000-0000-4000-8000-0000ab100016', 0) <> 'parti'
    or public.retirer_nom('00000000-0000-4000-8000-0000ab100016', 0, 30) <> 'parti'
    or public.purger_signalements_nom(30, 1) is null then
    raise exception 'ECHEC : le serveur ne tient pas les noms signalés';
  end if;
end;
$$;
reset role;

do $$
declare
  un_role text;
  demande text;
begin
  foreach demande in array array[
    'select 1 from public.signalements_nom', 'select 1 from public.signalements_nom_joueurs',
    'select 1 from public.noms_retires', 'delete from public.signalements_nom',
    'delete from public.signalements_nom_joueurs', 'delete from public.noms_retires',
    'update public.signalements_nom set etat = ''garde''',
    'insert into public.signalements_nom_joueurs (signalement, joueur) values (1, gen_random_uuid())',
    'insert into public.noms_retires (empreinte) values (repeat(''a'', 64))',
    'select public.signaler_nom(1, gen_random_uuid(), 1, ''A'', 3, 24, 30)',
    'select public.noms_caches(gen_random_uuid(), 1)',
    'select public.lire_noms_signales(gen_random_uuid(), 1, 1)',
    'select public.garder_nom(gen_random_uuid(), 1)',
    'select public.retirer_nom(gen_random_uuid(), 1, 30)',
    'select public.purger_signalements_nom(30, 1)',
    'select public.empreinte_du_nom(''a'')',
    'select public.verrouiller_noms(array[gen_random_uuid()])',
    'select public.espece_de(gen_random_uuid())', 'select public.ouvrir_signalement_nom(1)',
    'select public.nettoyer_nom(gen_random_uuid(), array[''A''])',
    'select public.nom_a_ecrire(gen_random_uuid(), ''A'')', 'select public.ecrire_noms_du_moment()'
  ] loop
    foreach un_role in array array['anon', 'authenticated', 'service_role'] loop
      continue when un_role = 'service_role' and demande !~
        '\.(empreinte_du_nom|verrouiller_noms|espece_de|ouvrir_signalement_nom|nettoyer_nom|nom_a_ecrire|ecrire_noms_du_moment)\(';
      begin
        execute format('set local role %I', un_role);
        execute demande;
        raise exception 'ECHEC : % peut faire : %', un_role, demande;
      exception when insufficient_privilege then null;
      end;
      reset role;
    end loop;
  end loop;
end;
$$;

create function pg_temp.ry (n integer) returns uuid
language sql
as $$ select ('ffffffff-ffff-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;

create function pg_temp.jour_fini () returns date
language sql
as $$ select ((now() - interval '10 minutes') at time zone 'UTC')::date - 1 $$;

create function pg_temp.compter_depuis (p_jour date, p_apres integer, p_limite integer)
returns integer
language plpgsql
as $$
begin
  update public.passage_rythmes
  set premier_jour = p_jour, jour = p_jour, dernier = pg_temp.ry(p_apres) where seul;
  return public.compter_rythmes(p_limite, 30);
end;
$$;

create function pg_temp.rythmes_lus () returns text
language sql
as $$
  select string_agg(concat_ws(' ', right(r.joueur::text, 2), r.jour - pg_temp.jour_fini(),
    r.pause_max, r.tranches, r.ecarts, r.ecarts_egaux), ', ' order by r.joueur, r.jour)
  from public.rythmes_joueur r
$$;

do $$
declare
  depart public.passage_rythmes%rowtype;
  comptes integer;
begin
  select * into strict depart from public.passage_rythmes;
  if depart.premier_jour < ((now() - interval '1 hour') at time zone 'UTC')::date + 3
    or depart.jour <> depart.premier_jour then
    raise exception 'ECHEC : la mesure lit des actions d''avant sa mise en ligne : %', depart;
  end if;
  insert into public.gardiens (joueur)
  select '00000000-0000-4000-8000-00000000000a' on conflict do nothing;
  comptes := public.compter_rythmes(10000, 30);
  if comptes <> 0 or exists (select 1 from public.rythmes_joueur)
    or (select jour from public.passage_rythmes) <> depart.premier_jour then
    raise exception 'ECHEC : la mesure compte un jour qui n''est pas fini';
  end if;
  if public.statistiques_rythmes('00000000-0000-4000-8000-00000000000a', 7, array[7200], array[50],
      array[6], 10) is distinct from jsonb_build_object('attendu', depart.premier_jour + 1) then
    raise exception 'ECHEC : avant le premier jour compté, le gardien ne sait pas quand revenir';
  end if;
end;
$$;

do $$
declare
  j constant date := pg_temp.jour_fini();
  minuit constant timestamptz := j::timestamp at time zone 'UTC';
  attendu constant text := '01 0 86400 10 19 19, 02 0 34200 4 2 1, '
    '04 0 86400 1 0 0, 05 0 86400 3 4 3';
  la_saison bigint;
  essais integer[] := '{}';
begin
  select s.id into strict la_saison from public.saisons s order by s.debut desc limit 1;
  insert into auth.users (id, is_anonymous) select pg_temp.ry(n), n = 6 from generate_series(1, 8) n;
  insert into public.etats_joueur (joueur, saison, etat, version)
  select pg_temp.ry(n), la_saison, '{}', 1 from generate_series(1, 5) n;
  insert into public.ordres (joueur, id, resultat, recu_le)
  select pg_temp.ry(1), gen_random_uuid(), '{}',
    minuit + interval '6 hours' + make_interval(secs => i * 300 + i % 2 * 5)
  from generate_series(0, 19) i;
  insert into public.ordres (joueur, id, resultat, recu_le)
  select pg_temp.ry(l.n), gen_random_uuid(), '{}', minuit + l.quand::interval
  from (values
    (2, '-14 hours'), (2, '-2 hours'), (2, '07:30:00'), (2, '07:30:05'), (2, '07:31:05'),
    (2, '09:31:05'), (2, '12:31:05'), (2, '20:00:00'),
    (3, '-1 second'), (3, '24 hours'),
    (4, '0 seconds'), (4, '24 hours'),
    (5, '-25 hours'), (5, '00:30:00'), (5, '00:35:00'), (5, '00:40:00'), (5, '00:45:14'),
    (5, '00:50:32')
  ) as l (n, quand);

  essais := essais || pg_temp.compter_depuis(j, 0, 2);
  if (select p.dernier from public.passage_rythmes p) <> pg_temp.ry(2) then
    raise exception 'ECHEC : le compte des rythmes ne reprend pas où il s''est arrêté';
  end if;
  essais := essais || public.compter_rythmes(2, 30);
  essais := essais || public.compter_rythmes(2, 30);
  if essais <> array[2, 1, 1] or not exists (
    select 1 from public.passage_rythmes p
    where p.jour = j + 1 and p.dernier = '00000000-0000-0000-0000-000000000000'
  ) then
    raise exception 'ECHEC : le compte des rythmes ne va pas par lots, jusqu''au jour suivant : %', essais;
  end if;
  if pg_temp.rythmes_lus() is distinct from attendu then
    raise exception 'ECHEC : rythmes mal comptés : %, au lieu de %', pg_temp.rythmes_lus(), attendu;
  end if;
  essais := array[public.compter_rythmes(10000, 30)];
  essais := essais || pg_temp.compter_depuis(j, 0, 10000);
  if essais <> array[0, 4] or pg_temp.rythmes_lus() is distinct from attendu then
    raise exception 'ECHEC : compter deux fois le même jour change les rythmes : %', pg_temp.rythmes_lus();
  end if;
end;
$$;

create function pg_temp.ordres_lus () returns bigint
language sql
as $$
  select coalesce(sum(pg_stat_get_xact_tuples_returned(t.oid)), 0)::bigint
  from (
    select 'public.ordres'::regclass::oid as oid
    union all
    select i.indexrelid from pg_catalog.pg_index i where i.indrelid = 'public.ordres'::regclass
  ) t
$$;

do $$
declare
  j constant date := pg_temp.jour_fini();
  minuit constant timestamptz := j::timestamp at time zone 'UTC';
  avant bigint;
  lus bigint;
  mesure text;
begin
  insert into public.ordres (joueur, id, resultat, recu_le)
  select pg_temp.ry(3), gen_random_uuid(), '{}', minuit + make_interval(secs => i * 1.5)
  from generate_series(0, 57599) i;
  analyze public.ordres;
  avant := pg_temp.ordres_lus();
  perform pg_temp.compter_depuis(j, 2, 1);
  lus := pg_temp.ordres_lus() - avant;
  select concat_ws(' ', r.pause_max, r.tranches, r.ecarts, r.ecarts_egaux) into mesure
  from public.rythmes_joueur r where r.joueur = pg_temp.ry(3) and r.jour = j;
  if mesure is distinct from '1 144 0 0' then
    raise exception 'ECHEC : un compte très chargé échappe à la mesure : %', mesure;
  end if;
  if lus not between 1440 and 3000 then
    raise exception 'ECHEC : le rythme d''un compte très chargé se lit sans borne : % ordres lus', lus;
  end if;
end;
$$;

do $$
declare
  j constant date := pg_temp.jour_fini();
begin
  delete from public.rythmes_joueur;
  insert into public.rythmes_joueur values
    (pg_temp.ry(1), j - 28, 0, 1, 0, 0), (pg_temp.ry(1), j - 29, 0, 1, 0, 0),
    (pg_temp.ry(1), j - 30, 0, 1, 0, 0), (pg_temp.ry(2), j - 31, 0, 1, 0, 0);
  update public.passage_rythmes set jour = j + 1 where seul;
  perform public.compter_rythmes(1, 30);
  if pg_temp.rythmes_lus() <> '01 -30 0 1 0 0, 01 -29 0 1 0 0, 01 -28 0 1 0 0' then
    raise exception 'ECHEC : l''effacement ne commence pas par le plus ancien, une ligne à la fois : %',
      pg_temp.rythmes_lus();
  end if;
  perform public.compter_rythmes(10, 30);
  if pg_temp.rythmes_lus() <> '01 -28 0 1 0 0' then
    raise exception 'ECHEC : un rythme reste plus de trente jours : %', pg_temp.rythmes_lus();
  end if;
end;
$$;

do $$
declare
  j constant date := pg_temp.jour_fini();
  la_saison bigint;
begin
  select s.id into strict la_saison from public.saisons s order by s.debut desc limit 1;
  perform public.enregistrer(pg_temp.ry(6), la_saison, 0, '{"counters":{"harvests":1}}', null, null);
  delete from public.rythmes_joueur;
  insert into public.rythmes_joueur values
    (pg_temp.ry(6), j, 60, 3, 2, 1), (pg_temp.ry(6), j - 1, 50, 2, 1, 1),
    (pg_temp.ry(7), j - 1, 9, 9, 9, 9), (pg_temp.ry(7), j - 2, 6, 5, 4, 3);
  if public.transferer(pg_temp.ry(6), pg_temp.ry(7)) is distinct from true then
    raise exception 'ECHEC : la liaison de l''essai des rythmes n''a pas eu lieu';
  end if;
  if pg_temp.rythmes_lus() is distinct from '07 -2 6 5 4 3, 07 -1 50 2 1 1, 07 0 60 3 2 1' then
    raise exception 'ECHEC : le rythme ne suit pas la partie portée : %', pg_temp.rythmes_lus();
  end if;
  delete from auth.users where id = pg_temp.ry(7);
  if pg_temp.rythmes_lus() is not null then
    raise exception 'ECHEC : le rythme reste après la suppression du compte : %', pg_temp.rythmes_lus();
  end if;
end;
$$;

do $$
declare
  j constant date := pg_temp.jour_fini();
  gardien constant uuid := pg_temp.ry(8);
  pauses constant integer[] := array[7200, 14400, 21600, 28800];
  lu jsonb;
begin
  insert into auth.users (id) values (pg_temp.ry(9));
  insert into public.arrivees (joueur, jour) values
    (pg_temp.ry(1), j), (pg_temp.ry(5), j - 1), (pg_temp.ry(9), j);
  insert into public.rythmes_joueur values
    (pg_temp.ry(1), j - 1, 3600, 60, 10, 8), (pg_temp.ry(1), j, 30000, 84, 10, 9),
    (pg_temp.ry(2), j, 100, 6, 3, 3),
    (pg_temp.ry(3), j - 1, 7199, 144, 10, 2), (pg_temp.ry(3), j, 10, 144, 9, 9),
    (pg_temp.ry(4), j - 2, 10, 144, 50, 50),
    (pg_temp.ry(5), j - 1, 86400, 6, 12, 12), (pg_temp.ry(5), j, 400, 6, 2, 1),
    (pg_temp.ry(9), j, 86400, 6, 2, 1);
  update public.passage_rythmes set premier_jour = j - 1, jour = j + 1 where seul;
  if public.statistiques_rythmes(gardien, 7, pauses, array[25, 50, 75], array[6, 12, 18], 10)
    is not null then
    raise exception 'ECHEC : un compte ordinaire lit le rythme des joueurs';
  end if;
  insert into public.gardiens (joueur) values (gardien);
  lu := public.statistiques_rythmes(gardien, 7, pauses, array[25, 50, 75], array[6, 12, 18], 10);
  if lu is distinct from jsonb_build_object('premier', j - 1, 'dernier', j, 'comptes', 5,
    'absents', 1, 'nouveaux', 2, 'pauses', '[1, 0, 0, 0, 1]'::jsonb, 'peu', 2,
    'egaux', '[1, 0, 0, 2]'::jsonb, 'heures', '[3, 0, 1, 1]'::jsonb) then
    raise exception 'ECHEC : rythme des joueurs mal compté : %', lu;
  end if;
  lu := public.statistiques_rythmes(gardien, 1, pauses, array[50], array[6], 10);
  if lu is distinct from jsonb_build_object('premier', j, 'dernier', j, 'comptes', 5,
    'absents', 0, 'nouveaux', 1, 'pauses', '[3, 0, 0, 0, 1]'::jsonb, 'peu', 4,
    'egaux', '[0, 1]'::jsonb, 'heures', '[3, 2]'::jsonb) then
    raise exception 'ECHEC : la période affichée n''est pas bornée : %', lu;
  end if;
  delete from public.rythmes_joueur;
  lu := public.statistiques_rythmes(gardien, 7, pauses, array[50], array[6], 10);
  if lu is distinct from jsonb_build_object('premier', j - 1, 'dernier', j, 'comptes', 0,
    'absents', 0, 'nouveaux', 0, 'pauses', '[0, 0, 0, 0, 0]'::jsonb, 'peu', 0, 'egaux', '[0, 0]'::jsonb,
    'heures', '[0, 0]'::jsonb) then
    raise exception 'ECHEC : sans joueur, le rythme n''est pas à zéro : %', lu;
  end if;
end;
$$;

do $$
declare
  demande text;
begin
  foreach demande in array array[
    'select public.compter_rythmes(0, 30)', 'select public.compter_rythmes(10001, 30)',
    'select public.compter_rythmes(null, 30)', 'select public.compter_rythmes(1, 0)',
    'select public.compter_rythmes(1, 31)', 'select public.compter_rythmes(1, null)',
    'select public.statistiques_rythmes(pg_temp.ry(8), 0, array[1], array[1], array[1], 1)',
    'select public.statistiques_rythmes(pg_temp.ry(8), 31, array[1], array[1], array[1], 1)',
    'select public.statistiques_rythmes(pg_temp.ry(8), 1, null, array[1], array[1], 1)',
    'select public.statistiques_rythmes(pg_temp.ry(8), 1, array[1], ''{}'', array[1], 1)',
    'select public.statistiques_rythmes(pg_temp.ry(8), 1, array[1], array[1], null, 1)',
    'select public.statistiques_rythmes(pg_temp.ry(8), 1, array[1], array[1], array[1], 0)'
  ] loop
    begin
      execute demande;
      raise exception 'ECHEC : la base accepte %', demande;
    exception when invalid_parameter_value then null;
    end;
  end loop;
end;
$$;

set local enable_seqscan = off;
do $$
declare
  j constant date := pg_temp.jour_fini();
begin
  perform pg_temp.plan_par_index(format(
    'select o.recu_le from public.ordres o where o.joueur = %L and o.recu_le >= %L '
    'and o.recu_le < %L order by o.recu_le', pg_temp.ry(1), j, j + 1), 'ordres', 'ordres_par_heure');
  perform pg_temp.plan_par_index(format(
    'select v.joueur, v.jour from public.rythmes_joueur v where v.jour <= %L '
    'order by v.jour limit 250', j - 29), 'rythmes_joueur', 'rythmes_par_jour');
end;
$$;
set local enable_seqscan = on;

do $$
declare
  un_role text;
  demande text;
begin
  foreach un_role in array array['authenticated', 'anon'] loop
    foreach demande in array array[
      'select 1 from public.rythmes_joueur', 'delete from public.rythmes_joueur',
      'select 1 from public.passage_rythmes',
      'update public.passage_rythmes set jour = ''2000-01-01'' where seul',
      'select public.compter_rythmes(1, 30)', 'select public.porter_les_rythmes()',
      'select public.statistiques_rythmes(gen_random_uuid(), 1, array[1], array[1], array[1], 1)'
    ] loop
      begin
        execute format('set local role %I', un_role);
        execute demande;
        raise exception 'ECHEC : % peut faire : %', un_role, demande;
      exception when insufficient_privilege then null;
      end;
      reset role;
    end loop;
  end loop;
end;
$$;

set local role service_role;
do $$
begin
  if public.compter_rythmes(1, 30) is distinct from 0
    or public.statistiques_rythmes(gen_random_uuid(), 1, array[1], array[1], array[1], 1) is not null then
    raise exception 'ECHEC : le serveur ne tient pas la mesure des rythmes';
  end if;
end;
$$;
reset role;

reset role;
do $$
declare
  alice constant uuid := '00000000-0000-4000-8000-00000000000a';
  restes text;
begin
  -- Une partie figée d'alice, pour vérifier qu'elle part avec le compte (C-09).
  insert into public.fins_de_saison (saison, joueur, monde, place, pris_le)
  select s.id, alice, 1, 0, now() from public.saisons s order by s.debut desc limit 1;
  -- Un appareil abonné et une notification prévue (QV-20) partent aussi avec le compte.
  insert into public.abonnements_push (adresse, joueur, cle_appareil, secret_appareil, sortes,
    langue, cree_le, vu_le)
  values ('https://fcm.googleapis.com/fcm/send/alice-fin', alice, repeat('B', 87),
    repeat('s', 22), array['build'], 'fr', 1, 1);
  insert into public.notifications_prevues (joueur, sorte, a) values (alice, 'build', 1);
  -- Un déménagement en cours (ADR 0132) part aussi avec le compte.
  insert into public.demenagements (empreinte, joueur, appareil, secret, cree, expire)
  values (repeat('9', 64), alice, repeat('A', 43), 'S', 1, 2);
  insert into public.rythmes_joueur values (alice, current_date, 0, 1, 0, 0);
  delete from auth.users where id = alice;
  if exists (select 1 from public.etats_joueur e where e.joueur = alice)
    or exists (select 1 from public.presences p where p.joueur = alice)
    or exists (select 1 from public.arrivees a where a.joueur = alice)
    or exists (select 1 from public.planches p where p.joueur = alice)
    or exists (select 1 from public.sauvegardes s where s.joueur = alice)
    or exists (select 1 from public.gardiens g where g.joueur = alice)
    or exists (select 1 from public.vitrines v where v.joueur = alice)
    or exists (select 1 from public.attaques a where a.attaquant = alice or a.defenseur = alice)
    or exists (select 1 from public.espionnages e where e.espion = alice or e.cible = alice)
    or exists (select 1 from public.votes_chef v where v.votant = alice)
    or exists (select 1 from public.messages_alliance m where m.auteur = alice)
    or exists (select 1 from public.masques_discussion k where k.joueur = alice or k.auteur = alice)
    or exists (select 1 from public.debits d where d.joueur = alice)
    or exists (select 1 from public.places p where p.joueur = alice)
    or exists (select 1 from public.fins_de_saison f where f.joueur = alice)
    or exists (select 1 from public.marques_adresse m where m.joueur = alice)
    or exists (select 1 from public.signalements_comptes c where c.joueur = alice)
    or exists (select 1 from public.sanctions sa where sa.joueur = alice)
    or exists (select 1 from public.abonnements_push a where a.joueur = alice)
    or exists (select 1 from public.notifications_prevues n where n.joueur = alice)
    or exists (select 1 from public.rythmes_joueur r where r.joueur = alice)
    or exists (select 1 from public.demenagements d where d.joueur = alice) then
    raise exception 'ECHEC : il reste des données du joueur après la suppression de son compte';
  end if;
  select string_agg(
    concat_ws(' ', a.jour, a.jour_saison, a.palier, a.note, '[' || a.texte || ']', a.langue,
      to_char(a.cree_le at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS')),
    ', ' order by a.id
  ) into restes
  from public.avis a where a.joueur is null;
  if restes is distinct from
    '2027-01-10 10 9 4 [] fr 2027-01-10 00:00:00, 2027-01-10 10 9 [] fr 2027-01-10 00:00:00' then
    raise exception 'ECHEC : les avis du joueur parti ne sont pas gardés sans lui ni ses mots : %', restes;
  end if;
end;
$$;

create function pg_temp.av (n integer) returns uuid
language sql
as $$ select ('eeeeeeee-eeee-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;

create function pg_temp.avis_du (p_jour date) returns text
language sql
as $$
  select string_agg(
    concat_ws(' ', coalesce(right(a.joueur::text, 1), '-'), a.note, '[' || a.texte || ']',
      to_char(a.cree_le at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS')),
    ', ' order by a.id
  )
  from public.avis a where a.jour = p_jour;
$$;

do $$
declare
  exacte constant timestamptz := '2027-01-14 17:42:13+00';
  la_saison bigint;
begin
  select s.id into strict la_saison from public.saisons s order by s.debut desc limit 1;
  insert into auth.users (id, is_anonymous) values
    (pg_temp.av(1), true), (pg_temp.av(2), false), (pg_temp.av(3), false),
    (pg_temp.av(4), true), (pg_temp.av(5), false);
  perform public.enregistrer(u.un, la_saison, 0, '{"counters":{"harvests":1}}', null, null)
  from unnest(array[pg_temp.av(1), pg_temp.av(4), pg_temp.av(5)]) u (un);
  insert into public.avis (joueur, jour, jour_saison, palier, note, texte, langue, cree_le) values
    (pg_temp.av(1), '2027-01-14', 14, 3, 2, 'Visiteur', 'en', exacte),
    (pg_temp.av(2), '2027-01-14', 14, 3, 4, 'Compte', 'fr', exacte),
    (pg_temp.av(3), '2027-01-14', 14, 3, 5, 'Voisin', 'fr', exacte),
    (pg_temp.av(4), '2027-01-14', 14, 3, 1, 'Resté', 'fr', exacte);

  if public.reprendre_partie(pg_temp.av(1), pg_temp.av(2), 30, 30, 1, 10) is distinct from true
    or public.reprendre_partie(pg_temp.av(4), pg_temp.av(5), 30, 30, 1, 10) is distinct from false then
    raise exception 'ECHEC : les liaisons de l''essai des avis ne se passent pas comme prévu';
  end if;
  if not exists (
    select 1 from pg_locks l
    where l.locktype = 'advisory' and l.pid = pg_backend_pid() and l.objsubid = 2
      and l.classid::text::bigint = 27001
      and l.objid::text::bigint = (hashtext(pg_temp.av(1)::text)::bigint & 4294967295)
  ) then
    raise exception 'ECHEC : les avis suivent la partie sans le verrou de donner_avis';
  end if;
  if pg_temp.avis_du('2027-01-14') is distinct from
    '2 2 [Visiteur] 2027-01-14 17:42:13, 2 4 [Compte] 2027-01-14 17:42:13, '
    '3 5 [Voisin] 2027-01-14 17:42:13, 4 1 [Resté] 2027-01-14 17:42:13' then
    raise exception 'ECHEC : les avis ne suivent pas la partie portée : %', pg_temp.avis_du('2027-01-14');
  end if;

  perform public.porter_avis(pg_temp.av(4), pg_temp.av(5));
  delete from auth.users where id = pg_temp.av(2);
  if pg_temp.avis_du('2027-01-14') is distinct from
    '- 2 [] 2027-01-14 00:00:00, - 4 [] 2027-01-14 00:00:00, '
    '3 5 [Voisin] 2027-01-14 17:42:13, 5 1 [Resté] 2027-01-14 17:42:13' then
    raise exception 'ECHEC : un compte supprimé laisse des mots, ou un autre perd les siens : %',
      pg_temp.avis_du('2027-01-14');
  end if;
end;
$$;

savepoint avant_les_anciens_avis;
drop trigger avis_sans_compte on public.avis;
drop trigger etats_joueur_porter_avis on public.etats_joueur;
drop function public.rendre_avis_anonyme (), public.porter_les_avis (), public.porter_avis (uuid, uuid);
insert into public.avis (joueur, jour, jour_saison, palier, note, texte, langue, cree_le) values
  (null, '2027-01-13', 13, 3, 3, 'Ancien', 'fr', '2027-01-13 08:09:10+00'),
  (pg_temp.av(3), '2027-01-13', 13, 3, 5, 'Vivant', 'fr', '2027-01-13 08:09:10+00');
\ir ../migrations/20261230000000_rendre_anonymes_les_avis_sans_compte.sql
do $$
begin
  if pg_temp.avis_du('2027-01-13') is distinct from
    '- 3 [] 2027-01-13 00:00:00, 3 5 [Vivant] 2027-01-13 08:09:10' then
    raise exception 'ECHEC : les anciens avis sans compte gardent leurs mots : %',
      pg_temp.avis_du('2027-01-13');
  end if;
end;
$$;
rollback to savepoint avant_les_anciens_avis;

do $$
declare
  un_role text;
  demande text;
begin
  foreach un_role in array array['authenticated', 'anon'] loop
    foreach demande in array array[
      'select public.rendre_avis_anonyme()', 'select public.porter_les_avis()',
      'select public.porter_avis(gen_random_uuid(), gen_random_uuid())'
    ] loop
      begin
        execute format('set local role %I', un_role);
        execute demande;
        raise exception 'ECHEC : % peut faire : %', un_role, demande;
      exception when insufficient_privilege then null;
      end;
      reset role;
    end loop;
  end loop;
  if not has_function_privilege('service_role', 'public.porter_avis(uuid, uuid)', 'execute') then
    raise exception 'ECHEC : le serveur ne peut pas faire suivre les avis';
  end if;
end;
$$;

insert into auth.users (id)
select ('abababab-abab-4000-8000-' || lpad(n::text, 12, '0'))::uuid from generate_series(1, 5) as n;
insert into public.saisons (debut, graine) values ('2031-01-01 00:00:00+00', 31);

create function pg_temp.an (n integer) returns uuid
language sql
as $$ select ('abababab-abab-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;

create function pg_temp.saison_an () returns bigint
language sql
as $$ select s.id from public.saisons s where s.debut = '2031-01-01 00:00:00+00' $$;

create function pg_temp.annonce (n integer, variadic p_heros text[]) returns void
language sql
as $$ select public.annoncer_heros(pg_temp.an(n), pg_temp.saison_an(), p_heros, 10, 100) $$;

create function pg_temp.annonces_lues (p_monde integer, p_limite integer default 50) returns text
language sql
as $$
  select string_agg((a.dite ->> 'name') || ' ' || (a.dite ->> 'hero'), ', ' order by a.rang)
  from jsonb_array_elements(
    public.lire_annonces_heros(pg_temp.saison_an(), p_monde, 10, p_limite)
  ) with ordinality as a (dite, rang)
$$;

create function pg_temp.vieillir_les_annonces (n integer, p_minutes numeric) returns void
language sql
as $$
  update public.annonces_heros a set le = now() - p_minutes * interval '1 minute'
  where a.joueur = pg_temp.an(n)
$$;

insert into public.places (joueur, saison, monde, place) values
  (pg_temp.an(1), pg_temp.saison_an(), 1, 11), (pg_temp.an(2), pg_temp.saison_an(), 1, 12),
  (pg_temp.an(3), pg_temp.saison_an(), 2, 11);
insert into public.vitrines (saison, monde, place, joueur, carte) values
  (pg_temp.saison_an(), 1, 11, pg_temp.an(1), '{"slot":11,"name":"Glyco","tier":9}'),
  (pg_temp.saison_an(), 1, 12, pg_temp.an(2), '{"slot":12,"name":"Nitro","tier":9}'),
  (pg_temp.saison_an(), 2, 11, pg_temp.an(3), '{"slot":11,"name":"Rhodo","tier":9}');

do $$
declare
  v_cles text[];
begin
  perform pg_temp.annonce(1, 'heros-mosasaure', 'heros-megalodon', 'heros-megalodon');
  perform pg_temp.annonce(1, 'heros-mosasaure');
  perform pg_temp.annonce(3, 'heros-megalodon');
  if pg_temp.annonces_lues(1) is distinct from 'Glyco heros-megalodon, Glyco heros-mosasaure' then
    raise exception 'ECHEC : les annonces du monde 1 sont fausses : %', pg_temp.annonces_lues(1);
  end if;
  if pg_temp.annonces_lues(2) is distinct from 'Rhodo heros-megalodon' then
    raise exception 'ECHEC : un monde voit les annonces d''un autre : %', pg_temp.annonces_lues(2);
  end if;
  select array_agg(distinct k.cle order by k.cle) into v_cles
  from jsonb_array_elements(public.lire_annonces_heros(pg_temp.saison_an(), 1, 10, 50)) as a (dite)
  cross join jsonb_object_keys(a.dite) as k (cle);
  if v_cles is distinct from array['at', 'hero', 'name'] then
    raise exception 'ECHEC : une annonce dit autre chose que le nom, le héros et l''heure : %', v_cles;
  end if;
  if public.lire_annonces_heros(pg_temp.saison_an() + 1000, 1, 10, 50) <> '[]'::jsonb then
    raise exception 'ECHEC : une autre saison voit ces annonces';
  end if;

  perform public.annoncer_heros(pg_temp.an(4), pg_temp.saison_an(), array['heros-megalodon'], 10, 100);
  perform public.annoncer_heros(pg_temp.an(1), pg_temp.saison_an() + 1000, array['heros-limule'], 10, 100);
  if (select count(*) from public.annonces_heros) <> 3 then
    raise exception 'ECHEC : un joueur sans place dans la saison fait une annonce';
  end if;

  begin
    perform pg_temp.annonce(2, 'Un mot libre');
    raise exception 'ECHEC : une annonce accepte autre chose qu''un héros';
  exception when check_violation then null;
  end;
end;
$$;

do $$
begin
  perform pg_temp.vieillir_les_annonces(1, 10);
  if pg_temp.annonces_lues(1) is not null then
    raise exception 'ECHEC : une annonce de dix minutes se lit encore : %', pg_temp.annonces_lues(1);
  end if;
  perform pg_temp.vieillir_les_annonces(1, 9.9);
  if pg_temp.annonces_lues(1) is distinct from 'Glyco heros-megalodon, Glyco heros-mosasaure' then
    raise exception 'ECHEC : une annonce de moins de dix minutes ne se lit plus';
  end if;
  perform pg_temp.annonce(2, 'heros-megalodon');
  if pg_temp.annonces_lues(1, 1) is distinct from 'Nitro heros-megalodon' then
    raise exception 'ECHEC : la lecture bornée ne garde pas la plus récente : %',
      pg_temp.annonces_lues(1, 1);
  end if;
  if pg_temp.annonces_lues(1) is distinct from
    'Glyco heros-megalodon, Glyco heros-mosasaure, Nitro heros-megalodon' then
    raise exception 'ECHEC : les annonces ne sont pas dans l''ordre : %', pg_temp.annonces_lues(1);
  end if;
  if (select count(*) from public.annonces_heros) <> 4 then
    raise exception 'ECHEC : la purge efface une annonce encore à montrer';
  end if;

  perform pg_temp.vieillir_les_annonces(1, 11);
  perform public.annoncer_heros(
    pg_temp.an(2), pg_temp.saison_an(), array['heros-mosasaure'], 10, 1
  );
  if (select count(*) from public.annonces_heros where joueur = pg_temp.an(1)) <> 1 then
    raise exception 'ECHEC : la purge ne suit pas sa borne';
  end if;
  perform pg_temp.annonce(2, 'heros-mosasaure');
  if exists (select 1 from public.annonces_heros where joueur = pg_temp.an(1)) then
    raise exception 'ECHEC : la purge laisse de vieilles annonces';
  end if;
end;
$$;

do $$
begin
  update public.vitrines set carte = carte || '{"name":"Renom"}' where joueur = pg_temp.an(2);
  if pg_temp.annonces_lues(1) is distinct from 'Renom heros-megalodon, Renom heros-mosasaure' then
    raise exception 'ECHEC : une annonce garde l''ancien nom : %', pg_temp.annonces_lues(1);
  end if;

  update public.places set joueur = pg_temp.an(4) where joueur = pg_temp.an(2);
  if pg_temp.annonces_lues(1) is not null then
    raise exception 'ECHEC : une annonce prend le nom d''une vitrine qui n''est plus la sienne';
  end if;
  update public.vitrines set joueur = pg_temp.an(4) where joueur = pg_temp.an(2);
  if pg_temp.annonces_lues(1) is distinct from 'Renom heros-megalodon, Renom heros-mosasaure' then
    raise exception 'ECHEC : l''annonce ne suit pas la partie portée : %', pg_temp.annonces_lues(1);
  end if;

  perform pg_temp.egal('choisir son nom', public.choisir_nom(
    pg_temp.saison_an(), pg_temp.an(4), 'Nautile 27', 'nautile27', 7, 7, 2
  ) ->> 'reponse', 'fait');
  perform pg_temp.egal('une annonce dit le nom choisi', pg_temp.annonces_lues(1),
    'Nautile 27 heros-megalodon, Nautile 27 heros-mosasaure');
  if public.lire_annonces_heros(pg_temp.saison_an(), 1, 10, 50)::text like '%Renom%' then
    raise exception 'ECHEC : une annonce dit l''espèce derrière un nom choisi';
  end if;

  perform public.signaler_nom(pg_temp.saison_an(), pg_temp.an(1), 12, 'Nautile 27', 3, 24, 30);
  insert into public.gardiens (joueur) values (pg_temp.an(5));
  perform pg_temp.egal('retirer le nom annoncé', public.retirer_nom(pg_temp.an(5), (
    select s.id from public.signalements_nom s where s.porteur = pg_temp.an(4)
  ), 30), 'fait');
  perform pg_temp.egal('un nom retiré après coup rend l''espèce', pg_temp.annonces_lues(1),
    'Renom heros-megalodon, Renom heros-mosasaure');
  perform pg_temp.egal('un nom refusé', public.choisir_nom(
    pg_temp.saison_an(), pg_temp.an(4), 'Nautile 27', 'nautile27', 7, 7, 2
  ) ->> 'reponse', 'retire');
  perform pg_temp.egal('un nom refusé ne s''annonce pas', pg_temp.annonces_lues(1),
    'Renom heros-megalodon, Renom heros-mosasaure');

  delete from auth.users where id = pg_temp.an(4);
  if pg_temp.annonces_lues(1) is not null
    or exists (select 1 from public.annonces_heros where joueur = pg_temp.an(4)) then
    raise exception 'ECHEC : un compte supprimé reste dans les annonces';
  end if;
end;
$$;

do $$
declare
  un_role text;
  demande text;
begin
  foreach un_role in array array['authenticated', 'anon'] loop
    foreach demande in array array[
      'select * from public.annonces_heros',
      'insert into public.annonces_heros (joueur, saison, heros) '
        'values (gen_random_uuid(), 1, ''heros-megalodon'')',
      'delete from public.annonces_heros',
      'select public.annoncer_heros(gen_random_uuid(), 1, array[''heros-megalodon''], 10, 100)',
      'select public.lire_annonces_heros(1, 1, 10, 50)'
    ] loop
      begin
        execute format('set local role %I', un_role);
        execute demande;
        raise exception 'ECHEC : % peut faire : %', un_role, demande;
      exception when insufficient_privilege then null;
      end;
      reset role;
    end loop;
  end loop;
  if not (select c.relrowsecurity from pg_class c where c.oid = 'public.annonces_heros'::regclass) then
    raise exception 'ECHEC : la table des annonces n''a pas ses règles d''accès';
  end if;
  if not has_function_privilege(
      'service_role', 'public.annoncer_heros(uuid, bigint, text[], integer, integer)', 'execute')
    or not has_function_privilege(
      'service_role', 'public.lire_annonces_heros(bigint, integer, integer, integer)', 'execute') then
    raise exception 'ECHEC : le serveur ne peut ni écrire ni lire les annonces';
  end if;
end;
$$;

rollback;
