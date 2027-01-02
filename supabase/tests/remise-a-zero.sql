-- Test de la remise à zéro de la saison 1 (ADR 0153) : le bloc de
-- `supabase/operations/remise-a-zero-saison-1.sql` efface les parties, retire les trois tables et
-- la fonction du premier brouillon quand elles sont là, garde les comptes, ouvre une saison
-- neuve, et refuse de tourner une deuxième fois.
-- Lancé par l'essai à blanc du flux « Remise à zéro de la saison »
-- (`.github/workflows/remise-a-zero.yml`), sur une base jetable où les migrations viennent d'être
-- rejouées, avec `psql -v ON_ERROR_STOP=1` ; pas par la CI de chaque demande de fusion. Toute
-- ligne « ECHEC » arrête le script, fait échouer l'essai, et le flux s'arrête avant la base en
-- ligne. Rien n'est gardé (rollback).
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
  insert into public.annonces_heros (joueur, saison, heros) values (a, s, 'heros-megalodon');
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
  insert into public.palmares_apex (saison, monde, rang, joueur) values (s, 1, 1, a);
  insert into public.planches (joueur, saison, planche) values (a, 1700000000000, '{}');
  insert into public.signalements_triche (saison, sorte) values (s, 'meme_ip')
  returning id into v_signalement;
  insert into public.signalements_comptes (signalement, joueur) values (v_signalement, a);
  insert into public.sanctions (saison, joueur, sorte, role, signalement, par)
    values (s, a, 'avertissement', 'tricheur', v_signalement, 'jeu');

  -- Ce qui reste : les connexions, les avis et les mesures sans partie.
  insert into public.gardiens (joueur) values (c);
  insert into public.rythmes_joueur values (a, current_date, 0, 1, 0, 0);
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
  insert into public.usage_refus (jour, code) values (current_date, 'closed');
  insert into public.usage_gestes (jour, palier, geste) values (current_date, 0, 'tap');
  insert into public.stats_notifications (jour, sorte) values (current_date, 'attack');
  insert into public.stats_demenagements (jour, issue) values (current_date, 'donne');
  insert into public.passages (preuve, code, cle, sel, cree, expire)
  values (repeat('a', 64), '47291836', repeat('K', 87), repeat('S', 22), 1, 2);
  insert into public.appels_pousser (qui, debut, nombre) values ('tache', 0, 1);
  insert into public.codes_ami (joueur, code) values (a, 'ABC234');
  insert into public.invitations (invite, inviteur, saison, naissance) values (b, a, s, 'ocean');
  insert into public.amities (petit, grand) values (a, b);
  insert into public.demandes_ami (de, vers, saison) values (a, b, s);
  insert into public.noms (joueur, nom, forme) values (a, 'Mirtal', 'mirtal');
  insert into public.noms_precedents (joueur, nom, forme) values (a, 'Corail', 'corail');
  insert into public.signalements_nom (porteur, nom, forme, revoir_le)
    values (a, 'Mirtal', 'mirtal', now())
  returning id into v_signalement;
  insert into public.signalements_nom_joueurs (signalement, joueur) values (v_signalement, b);
  insert into public.noms_retires (empreinte) values (public.empreinte_du_nom('velum'));
end;
$$;

-- Ce que la base contient avant : chaque table de `public`, ce que le bloc doit en faire
-- (`efface` ou `garde`), et son nombre de lignes. C'est la seule liste de tables du test : les
-- vérifications suivantes la lisent.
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
select t.nom, t.sort, pg_temp.lignes(t.nom) as lignes
from (values
  ('etats_joueur', 'efface'), ('ordres', 'efface'), ('sauvegardes', 'efface'),
  ('places', 'efface'), ('vitrines', 'efface'), ('prises', 'efface'), ('attaques', 'efface'),
  ('renforts', 'efface'), ('espionnages', 'efface'), ('notifications_prevues', 'efface'),
  ('votes_chef', 'efface'), ('guerres', 'efface'), ('messages_alliance', 'efface'),
  ('signalements_messages', 'efface'), ('masques_discussion', 'efface'),
  ('fins_de_saison', 'efface'), ('clotures_monde', 'efface'), ('podium_lignes', 'efface'),
  ('podium_lignees', 'efface'), ('podiums', 'efface'), ('palmares', 'efface'),
  ('planches', 'efface'), ('signalements_triche', 'efface'), ('signalements_comptes', 'efface'),
  ('sanctions', 'efface'), ('palmares_apex', 'efface'), ('annonces_heros', 'efface'),
  ('saisons', 'garde'), ('gardiens', 'garde'), ('arrivees', 'garde'), ('presences', 'garde'),
  ('avis', 'garde'), ('debits', 'garde'), ('marques_adresse', 'garde'),
  ('abonnements_push', 'garde'), ('demenagements', 'garde'), ('parts_mutations', 'garde'),
  ('mesures_terre', 'garde'), ('mesures_heros', 'garde'), ('mesures_reserve', 'garde'),
  ('usage_ordres', 'garde'), ('usage_refus', 'garde'), ('usage_gestes', 'garde'),
  ('stats_notifications', 'garde'), ('stats_demenagements', 'garde'),
  ('appels_pousser', 'garde'), ('codes_ami', 'garde'), ('invitations', 'garde'),
  ('amities', 'garde'), ('nouvelles_ami', 'garde'), ('demandes_ami', 'garde'),
  ('comptes_ayant_joue', 'garde'), ('passage_visiteurs', 'garde'),
  ('noms', 'garde'), ('noms_precedents', 'garde'), ('signalements_nom', 'garde'),
  ('signalements_nom_joueurs', 'garde'), ('noms_retires', 'garde'),
  ('passages', 'garde'), ('rythmes_joueur', 'garde'), ('passage_rythmes', 'garde')
) as t(nom, sort);

do $$
declare
  v_manquantes text;
begin
  if exists (select 1 from releve_avant where lignes = 0) then
    raise exception 'ECHEC : le test n''a pas rempli toutes les tables : %',
      (select string_agg(nom, ', ') from releve_avant where lignes = 0);
  end if;
  -- Le test connaît chaque table de `public`, comme le bloc (mêmes sortes de relations).
  select string_agg(c.relname, ', ' order by c.relname) into v_manquantes
  from pg_catalog.pg_class c
  join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r', 'p', 'f', 'm')
    and c.relname not in (select r.nom from releve_avant r);
  if v_manquantes is not null then
    raise exception 'ECHEC : des tables de public manquent au test : %', v_manquantes;
  end if;
end;
$$;

-- 1b. Sans les tables du premier brouillon (le cas de l'essai à blanc, où seules les migrations
-- sont rejouées), le bloc va au bout. Annulé ensuite par le rollback to savepoint. Une erreur
-- ici arrête le test (ON_ERROR_STOP).
savepoint sans_brouillon;
\ir ../operations/remise-a-zero-saison-1.sql
do $$
begin
  if (select count(*) from public.saisons) <> 2 then
    raise exception 'ECHEC : sans les tables du brouillon, le bloc n''ouvre pas la saison neuve';
  end if;
end;
$$;
rollback to savepoint sans_brouillon;

-- 1c. Les trois tables du premier brouillon, encore en ligne (ADR 0007, ADR 0153), et sa fonction
-- `delete_me()`, sur le modèle de `supabase/001_init.sql` et `002_droits.sql` de la branche
-- `archive/brouillon-v1` : un profil, une sauvegarde, un classement vide. Le bloc les retire.
-- Elles restent jusqu'à la vraie remise à zéro (4) : les contre-épreuves tournent avec elles.
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  pseudo text not null check (char_length(pseudo) between 2 and 24),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.saves (
  user_id uuid primary key references auth.users on delete cascade,
  data text not null check (octet_length(data) < 3000000),
  game_day real,
  real_at bigint,
  client_version text,
  updated_at timestamptz not null default now()
);
create table public.leaderboard (
  user_id uuid primary key references auth.users on delete cascade,
  season int not null default 1,
  pseudo text not null,
  species text,
  power int not null default 0 check (power >= 0),
  stage int not null default 1,
  ally text,
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
alter table public.saves enable row level security;
alter table public.leaderboard enable row level security;
create policy "profils lisibles" on public.profiles for select using (true);
create policy "sauvegarde privée lecture" on public.saves for select
  using (auth.uid() = user_id);
create policy "classement lisible" on public.leaderboard for select using (true);
grant select on public.profiles, public.leaderboard to anon, authenticated;
grant select, insert, update, delete on public.saves to authenticated;
insert into public.profiles (id, pseudo) values ('00000000-0000-4000-8000-0000000000a1', 'Ancien');
insert into public.saves (user_id, data) values ('00000000-0000-4000-8000-0000000000a1', 'O27Z:');
create or replace function public.delete_me() returns void
language sql security definer set search_path = public, auth as $$
  delete from auth.users where id = auth.uid();
$$;
revoke all on function public.delete_me() from public, anon;
grant execute on function public.delete_me() to authenticated;

-- Les contre-épreuves 2, 2b et 3 vérifient chacune que le bloc lève son erreur. Qu'il n'ait alors
-- rien changé ne se vérifie pas ici (le rollback to savepoint remet tout en place) : cela vient
-- de ce que le bloc est un seul `do`, lancé en une seule transaction
-- (`--single-transaction`, `supabase/operations/remise-a-zero.sh`).

-- 2. Contre-épreuve : une table ou une vue matérialisée que le bloc ne connaît pas l'arrête ;
-- les trois tables du brouillon, elles, ne sont pas citées.
savepoint table_inconnue;
create table public.table_que_le_bloc_ne_connait_pas (id integer);
create materialized view public.vue_que_le_bloc_ne_connait_pas as select 1 as id;
\set ON_ERROR_STOP 0
\ir ../operations/remise-a-zero-saison-1.sql
\set ON_ERROR_STOP 1
rollback to savepoint table_inconnue;
select set_config('test.erreur', :'LAST_ERROR_MESSAGE', true);
do $$
begin
  if current_setting('test.erreur')
    not like 'Tables inconnues%table_que_le_bloc_ne_connait_pas%vue_que_le_bloc_ne_connait_pas%' then
    raise exception 'ECHEC : une table ou une vue inconnue n''arrête pas le bloc (erreur : %)',
      current_setting('test.erreur');
  end if;
  if current_setting('test.erreur') ~ '(profiles|saves|leaderboard)' then
    raise exception 'ECHEC : le bloc ne connaît pas les tables du brouillon (erreur : %)',
      current_setting('test.erreur');
  end if;
end;
$$;

-- 2b. Contre-épreuve : un objet inattendu qui dépend d'une table du brouillon (ici une vue)
-- arrête le bloc au lieu d'être retiré avec elle (`drop table` sans `cascade`).
savepoint brouillon_lu;
create view public.vue_qui_lit_le_brouillon with (security_invoker = true) as
  select pseudo from public.profiles;
\set ON_ERROR_STOP 0
\ir ../operations/remise-a-zero-saison-1.sql
\set ON_ERROR_STOP 1
rollback to savepoint brouillon_lu;
select set_config('test.erreur', :'LAST_ERROR_SQLSTATE', true);
do $$
begin
  -- 2BP01 : « d'autres objets en dépendent ».
  if current_setting('test.erreur') <> '2BP01' then
    raise exception 'ECHEC : une vue qui lit le brouillon n''arrête pas le bloc (code : %)',
      current_setting('test.erreur');
  end if;
end;
$$;

-- 3. Contre-épreuves : chaque vérification de la fin qui échoue arrête le bloc. Le déclencheur,
-- lancé quand la saison neuve s'ouvre, casse ce que la vérification doit voir ; il est retiré
-- par le rollback to savepoint, avant la vraie remise à zéro.
-- 3a. Un compte disparaît.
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
    raise exception 'ECHEC : un compte disparu n''arrête pas le bloc (erreur : %)',
      current_setting('test.erreur');
  end if;
end;
$$;

-- 3b. Une table de partie a encore une ligne.
savepoint partie_restee;
create function public.essai_garder_une_prise () returns trigger
language plpgsql
as $$
begin
  insert into public.prises (saison, gisement, quantite) values (1, 'd:1:2:3', 5);
  return null;
end;
$$;
create trigger garder_une_prise after insert on public.saisons
for each statement execute function public.essai_garder_une_prise();
\set ON_ERROR_STOP 0
\ir ../operations/remise-a-zero-saison-1.sql
\set ON_ERROR_STOP 1
rollback to savepoint partie_restee;
select set_config('test.erreur', :'LAST_ERROR_MESSAGE', true);
do $$
begin
  if current_setting('test.erreur') not like 'Vérification : prises a encore%' then
    raise exception 'ECHEC : une table de partie encore pleine n''arrête pas le bloc (erreur : %)',
      current_setting('test.erreur');
  end if;
end;
$$;

-- 3c. La saison neuve n'est pas celle attendue.
savepoint saison_faussee;
create function public.essai_fausser_la_saison () returns trigger
language plpgsql
as $$
begin
  update public.saisons set prochaine_place = 1 where id > 1;
  return null;
end;
$$;
create trigger fausser_la_saison after insert on public.saisons
for each statement execute function public.essai_fausser_la_saison();
\set ON_ERROR_STOP 0
\ir ../operations/remise-a-zero-saison-1.sql
\set ON_ERROR_STOP 1
rollback to savepoint saison_faussee;
select set_config('test.erreur', :'LAST_ERROR_MESSAGE', true);
do $$
begin
  if current_setting('test.erreur') not like 'Vérification : la saison neuve%' then
    raise exception 'ECHEC : une saison neuve faussée n''arrête pas le bloc (erreur : %)',
      current_setting('test.erreur');
  end if;
end;
$$;

-- 4. La remise à zéro elle-même. Une erreur ici arrête le test (ON_ERROR_STOP).
\ir ../operations/remise-a-zero-saison-1.sql

do $$
declare
  v_ecarts text;
  v_neuve record;
begin
  -- Les parties sont effacées, et les souvenirs de la saison 1 avec elles.
  select string_agg(r.nom, ', ') into v_ecarts
  from releve_avant r
  where r.sort = 'efface' and pg_temp.lignes(r.nom) <> 0;
  if v_ecarts is not null then
    raise exception 'ECHEC : des tables gardent des lignes après la remise à zéro : %', v_ecarts;
  end if;

  -- Les trois tables du brouillon sont retirées, et sa fonction.
  if to_regclass('public.profiles') is not null or to_regclass('public.saves') is not null
    or to_regclass('public.leaderboard') is not null then
    raise exception 'ECHEC : des tables du brouillon restent après la remise à zéro';
  end if;
  if to_regprocedure('public.delete_me()') is not null then
    raise exception 'ECHEC : la fonction delete_me du brouillon reste après la remise à zéro';
  end if;

  -- Les comptes sont gardés, avec leurs connexions et les mesures. `saisons` est vérifiée plus
  -- bas : la saison neuve s'y ajoute.
  if (select count(*) from auth.users) <> 3 then
    raise exception 'ECHEC : des comptes ont disparu';
  end if;
  select string_agg(r.nom, ', ') into v_ecarts
  from releve_avant r
  where r.sort = 'garde' and r.nom <> 'saisons' and pg_temp.lignes(r.nom) <> r.lignes;
  if v_ecarts is not null then
    raise exception 'ECHEC : des tables gardées ont changé : %', v_ecarts;
  end if;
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

-- 5. Une deuxième exécution est refusée.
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
end;
$$;

rollback;
