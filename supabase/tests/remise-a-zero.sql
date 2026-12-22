-- Test de la remise à zéro de la saison 1 (ADR 0153) : le bloc de
-- `supabase/operations/remise-a-zero-saison-1.sql` efface les parties, garde les comptes, ouvre
-- une saison neuve, et refuse de tourner une deuxième fois.
-- Lancé par la CI sur une base vide où les migrations viennent d'être rejouées (après
-- `acces.sql`, qui ne garde rien), avec `psql -v ON_ERROR_STOP=1`. Toute ligne « ECHEC » arrête
-- le script et fait échouer la CI. Rien n'est gardé (rollback).
begin;

-- 1. Une base comme en ligne : trois comptes, des parties, des combats, une alliance, les
-- souvenirs de la saison 1, et ce qui doit rester (connexions et mesures).
insert into auth.users (id) values
  ('00000000-0000-4000-8000-0000000000a1'),
  ('00000000-0000-4000-8000-0000000000b2'),
  ('00000000-0000-4000-8000-0000000000c3');

do $$
declare
  a constant uuid := '00000000-0000-4000-8000-0000000000a1';
  b constant uuid := '00000000-0000-4000-8000-0000000000b2';
  c constant uuid := '00000000-0000-4000-8000-0000000000c3';
  s bigint;
  v_attaque uuid;
  v_message bigint;
  v_signalement bigint;
begin
  if (select count(*) from public.saisons) <> 1 then
    raise exception 'ECHEC : la base d''essai devrait n''avoir que la saison 1';
  end if;
  select id into strict s from public.saisons;

  -- Ce qui part : les parties.
  insert into public.etats_joueur (joueur, saison, etat, version) values
    (a, s, '{}', 1), (b, s, '{}', 1);
  insert into public.ordres (joueur, id, resultat) values (a, gen_random_uuid(), '{}');
  insert into public.sauvegardes (joueur, jour, etat, version) values (a, current_date, '{}', 1);
  insert into public.places (joueur, saison, monde, place) values (a, s, 1, 0), (b, s, 1, 1);
  insert into public.vitrines (saison, place, joueur, carte) values (s, 0, a, '{}');
  insert into public.prises (saison, gisement, quantite) values (s, 'd:1:2:3', 5);
  insert into public.attaques (
    saison, attaquant, defenseur, place_attaquant, place_defenseur, nom_attaquant, nom_defenseur,
    troupes, depart, arrivee, combat
  ) values (s, a, b, 0, 1, 'A', 'B', '{}', 1, 2, 3)
  returning id into v_attaque;
  insert into public.renforts (attaque, aidant, nom_aidant, troupes, arrivee)
    values (v_attaque, c, 'C', '{}', 2);
  insert into public.espionnages (
    saison, espion, cible, place_espion, place_cible, nom_espion, nom_cible, reussi, moment
  ) values (s, a, b, 0, 1, 'A', 'B', true, 1);
  insert into public.notifications_prevues (joueur, sorte, a, attaque) values
    (b, 'attack', 1, v_attaque), (a, 'build', 1, null);
  insert into public.votes_chef (saison, votant, candidat) values (s, a, 1);
  insert into public.guerres (saison, banniere, ennemie) values (s, 'AAA', 'BBB');
  insert into public.messages_alliance (saison, banniere, auteur, place, nom, texte)
    values (s, 'AAA', a, 0, 'A', 'Bonjour')
  returning id into v_message;
  insert into public.signalements_messages (message, joueur) values (v_message, b);
  insert into public.masques_discussion (saison, joueur, auteur, place, nom)
    values (s, b, a, 0, 'A');
  insert into public.fins_de_saison (saison, joueur, monde, place, pris_le)
    values (s, a, 1, 0, now());
  insert into public.clotures_monde (saison, monde) values (s, 1);
  insert into public.podium_lignes (saison, sorte, cle, monde, entree)
    values (s, 'rang', '1', 1, '{}');
  insert into public.podium_lignees (saison, lignee, nombre) values (s, 'bacterie', 1);

  -- Ce qui part aussi : les souvenirs de la saison 1.
  insert into public.podiums (saison) values (s);
  insert into public.palmares (saison, monde, entree, mesure) values (s, 1, '{}', '{}');
  insert into public.planches (joueur, saison, planche) values (a, 1700000000000, '{}');
  insert into public.signalements_triche (saison, sorte) values (s, 'meme_ip')
  returning id into v_signalement;
  insert into public.signalements_comptes (signalement, joueur) values (v_signalement, a);
  insert into public.sanctions (saison, joueur, sorte, role, signalement, par)
    values (s, a, 'avertissement', 'tricheur', v_signalement, 'jeu');

  -- Ce qui reste : les connexions, les avis et les mesures sans partie.
  insert into public.gardiens (joueur) values (c);
  insert into public.arrivees (joueur, jour) values (a, current_date), (b, current_date);
  insert into public.presences (joueur, jour, jour_saison, palier) values (a, current_date, 1, 0);
  insert into public.avis (joueur, jour, jour_saison, palier, note) values (a, current_date, 1, 0, 5);
  insert into public.debits (joueur, chemin, debut, nombre) values (a, 'etat', 0, 1);
  insert into public.marques_adresse (joueur, jour, marque) values (a, current_date, repeat('f', 64));
  insert into public.abonnements_push (
    adresse, joueur, cle_appareil, secret_appareil, sortes, langue, cree_le, vu_le
  ) values ('https://push.example/1', b, repeat('a', 87), repeat('b', 22), array['attack'], 'fr', 0, 0);
  insert into public.demenagements (empreinte, joueur, appareil, secret, cree, expire)
    values (repeat('e', 64), a, repeat('c', 43), '', 0, 1);
  insert into public.parts_mutations (saison, mutation, joueurs) values (s, 'flagelle', 1);
  insert into public.mesures_terre (saison, mesure) values (s, 'terre');
  insert into public.mesures_heros (saison, mesure) values (s, 'heros');
  insert into public.mesures_reserve (saison, mesure) values (s, 'reserve');
  insert into public.usage_ordres (jour, type) values (current_date, 'harvest');
end;
$$;

-- Ce que la base contient avant : chaque table de partie a au moins une ligne. Les vérifications
-- suivantes comparent à ce relevé.
create function pg_temp.lignes (p_table text) returns bigint
language plpgsql
as $$
declare
  v_n bigint;
begin
  execute format('select count(*) from public.%I', p_table) into v_n;
  return v_n;
end;
$$;

create temporary table releve_avant on commit drop as
select t.nom, pg_temp.lignes(t.nom) as lignes
from unnest(array[
  'etats_joueur', 'ordres', 'sauvegardes', 'places', 'vitrines', 'prises', 'attaques',
  'renforts', 'espionnages', 'notifications_prevues', 'votes_chef', 'guerres',
  'messages_alliance', 'signalements_messages', 'masques_discussion', 'fins_de_saison',
  'clotures_monde', 'podium_lignes', 'podium_lignees', 'podiums', 'palmares', 'planches',
  'signalements_triche', 'signalements_comptes', 'sanctions',
  'gardiens', 'arrivees', 'presences', 'avis', 'debits', 'marques_adresse', 'abonnements_push',
  'demenagements', 'parts_mutations', 'mesures_terre', 'mesures_heros', 'mesures_reserve',
  'usage_ordres', 'saisons'
]) as t(nom);

do $$
begin
  if exists (select 1 from releve_avant where lignes = 0) then
    raise exception 'ECHEC : le test n''a pas rempli toutes les tables : %',
      (select string_agg(nom, ', ') from releve_avant where lignes = 0);
  end if;
end;
$$;

-- Rien n'a bougé depuis le relevé : la base est telle qu'avant le bloc.
create function pg_temp.rien_n_a_bouge (p_quand text) returns void
language plpgsql
as $$
declare
  v_ecarts text;
begin
  select string_agg(r.nom, ', ') into v_ecarts
  from releve_avant r
  where r.lignes <> pg_temp.lignes(r.nom);
  if v_ecarts is not null then
    raise exception 'ECHEC : %, des tables ont changé : %', p_quand, v_ecarts;
  end if;
  if (select count(*) from auth.users) <> 3 then
    raise exception 'ECHEC : %, le nombre de comptes a changé', p_quand;
  end if;
end;
$$;

-- 2. Contre-épreuve : une table que le bloc ne connaît pas l'arrête avant tout effacement.
savepoint table_inconnue;
create table public.table_que_le_bloc_ne_connait_pas (id integer);
\set ON_ERROR_STOP 0
\ir ../operations/remise-a-zero-saison-1.sql
\set ON_ERROR_STOP 1
rollback to savepoint table_inconnue;
select set_config('test.erreur', :'LAST_ERROR_MESSAGE', true);
do $$
begin
  if current_setting('test.erreur') not like 'Tables inconnues%table_que_le_bloc_ne_connait_pas%' then
    raise exception 'ECHEC : une table inconnue n''arrête pas le bloc (erreur : %)',
      current_setting('test.erreur');
  end if;
  perform pg_temp.rien_n_a_bouge('après une table inconnue');
end;
$$;

-- 3. Contre-épreuve : une vérification de la fin qui échoue annule tout. Ici, un compte qui
-- disparaît au moment où la saison neuve s'ouvre.
savepoint compte_perdu;
create function public.essai_perdre_un_compte () returns trigger
language plpgsql
as $$
begin
  delete from auth.users where id = '00000000-0000-4000-8000-0000000000c3';
  return null;
end;
$$;
create trigger perdre_un_compte after insert on public.saisons
for each statement execute function public.essai_perdre_un_compte();
\set ON_ERROR_STOP 0
\ir ../operations/remise-a-zero-saison-1.sql
\set ON_ERROR_STOP 1
rollback to savepoint compte_perdu;
select set_config('test.erreur', :'LAST_ERROR_MESSAGE', true);
do $$
begin
  if current_setting('test.erreur') not like 'Vérification :%compte%' then
    raise exception 'ECHEC : un compte disparu n''annule pas le bloc (erreur : %)',
      current_setting('test.erreur');
  end if;
  perform pg_temp.rien_n_a_bouge('après un compte disparu');
end;
$$;

-- 4. La remise à zéro elle-même. Une erreur ici arrête le test (ON_ERROR_STOP).
\ir ../operations/remise-a-zero-saison-1.sql

do $$
declare
  v_t text;
  v_n bigint;
  v_neuve record;
begin
  -- Les parties sont effacées, et les souvenirs de la saison 1 avec elles.
  foreach v_t in array array[
    'etats_joueur', 'ordres', 'sauvegardes', 'places', 'vitrines', 'prises', 'attaques',
    'renforts', 'espionnages', 'notifications_prevues', 'votes_chef', 'guerres',
    'messages_alliance', 'signalements_messages', 'masques_discussion', 'fins_de_saison',
    'clotures_monde', 'podium_lignes', 'podium_lignees', 'podiums', 'palmares', 'planches',
    'signalements_triche', 'signalements_comptes', 'sanctions'
  ] loop
    execute format('select count(*) from public.%I', v_t) into v_n;
    if v_n <> 0 then
      raise exception 'ECHEC : % garde % lignes après la remise à zéro', v_t, v_n;
    end if;
  end loop;

  -- Les comptes sont gardés, avec leurs connexions et les mesures.
  if (select count(*) from auth.users) <> 3 then
    raise exception 'ECHEC : des comptes ont disparu';
  end if;
  foreach v_t in array array[
    'gardiens', 'arrivees', 'presences', 'avis', 'debits', 'marques_adresse', 'abonnements_push',
    'demenagements', 'parts_mutations', 'mesures_terre', 'mesures_heros', 'mesures_reserve',
    'usage_ordres'
  ] loop
    execute format('select count(*) from public.%I', v_t) into v_n;
    if v_n <> (select r.lignes from releve_avant r where r.nom = v_t) then
      raise exception 'ECHEC : % a changé (% lignes)', v_t, v_n;
    end if;
  end loop;
  if (select count(*) from public.avis where joueur is null) <> 0 then
    raise exception 'ECHEC : un avis a perdu son auteur';
  end if;

  -- La saison 1 reste ; la saison neuve est celle que le serveur lit (`latestSeason`).
  if (select count(*) from public.saisons) <> 2
    or not exists (select 1 from public.saisons where id = 1) then
    raise exception 'ECHEC : il devrait y avoir la saison 1 et la saison neuve';
  end if;
  select s.id, s.debut, s.graine, s.prochaine_place, s.monde_ouvert into v_neuve
  from public.saisons s
  where s.debut <= now()
  order by s.debut desc
  limit 1;
  if v_neuve.id <= 1 or v_neuve.debut <> now() or v_neuve.prochaine_place <> 0
    or v_neuve.monde_ouvert <> 1
    or v_neuve.graine <> (select graine from public.saisons where id = 1) then
    raise exception 'ECHEC : la saison neuve n''est pas celle attendue : %', to_jsonb(v_neuve);
  end if;

  -- Un joueur qui revient prend la première place du monde 1 de la saison neuve.
  if public.prendre_place(v_neuve.id, '00000000-0000-4000-8000-0000000000a1', 500) is distinct from 0 then
    raise exception 'ECHEC : la première place de la saison neuve n''est pas la place 0';
  end if;
end;
$$;

-- 5. Une deuxième exécution est refusée, et ne touche pas à la saison neuve.
savepoint deuxieme_fois;
\set ON_ERROR_STOP 0
\ir ../operations/remise-a-zero-saison-1.sql
\set ON_ERROR_STOP 1
rollback to savepoint deuxieme_fois;
select set_config('test.erreur', :'LAST_ERROR_MESSAGE', true);
do $$
begin
  if current_setting('test.erreur') not like 'La dernière saison n''est pas la 1%' then
    raise exception 'ECHEC : la deuxième exécution n''est pas refusée (erreur : %)',
      current_setting('test.erreur');
  end if;
  if (select count(*) from public.saisons) <> 2 or (select count(*) from public.places) <> 1 then
    raise exception 'ECHEC : la deuxième exécution a changé la base';
  end if;
end;
$$;

rollback;
