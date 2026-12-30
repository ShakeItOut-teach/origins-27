create table public.sort_des_tables (
  nom text primary key check (nom ~ '^[a-z0-9_]{1,63}$'),
  sort text not null check (sort in ('archivee', 'effacee', 'souvenir', 'gardee'))
);

alter table public.sort_des_tables enable row level security;
revoke all on table public.sort_des_tables from public, anon, authenticated, service_role;

insert into public.sort_des_tables (nom, sort) values
  ('etats_joueur', 'archivee'),
  ('places', 'archivee'),
  ('vitrines', 'archivee'),
  ('attaques', 'effacee'),
  ('espionnages', 'effacee'),
  ('guerres', 'effacee'),
  ('masques_discussion', 'effacee'),
  ('messages_alliance', 'effacee'),
  ('notifications_prevues', 'effacee'),
  ('prises', 'effacee'),
  ('renforts', 'effacee'),
  ('sauvegardes', 'effacee'),
  ('signalements_messages', 'effacee'),
  ('votes_chef', 'effacee'),
  ('amities', 'souvenir'),
  ('noms', 'souvenir'),
  ('palmares', 'souvenir'),
  ('palmares_apex', 'souvenir'),
  ('planches', 'souvenir'),
  ('podiums', 'souvenir'),
  ('abonnements_push', 'gardee'),
  ('appels_pousser', 'gardee'),
  ('arrivees', 'gardee'),
  ('avis', 'gardee'),
  ('clotures_monde', 'gardee'),
  ('codes_ami', 'gardee'),
  ('comptes_ayant_joue', 'gardee'),
  ('debits', 'gardee'),
  ('demandes_ami', 'gardee'),
  ('demenagements', 'gardee'),
  ('fins_de_saison', 'gardee'),
  ('gardiens', 'gardee'),
  ('invitations', 'gardee'),
  ('marques_adresse', 'gardee'),
  ('mesures_heros', 'gardee'),
  ('mesures_reserve', 'gardee'),
  ('mesures_terre', 'gardee'),
  ('noms_precedents', 'gardee'),
  ('noms_retires', 'gardee'),
  ('nouvelles_ami', 'gardee'),
  ('ordres', 'gardee'),
  ('parts_mutations', 'gardee'),
  ('passage_rythmes', 'gardee'),
  ('passage_visiteurs', 'gardee'),
  ('passages', 'gardee'),
  ('podium_lignees', 'gardee'),
  ('podium_lignes', 'gardee'),
  ('presences', 'gardee'),
  ('rythmes_joueur', 'gardee'),
  ('saisons', 'gardee'),
  ('sanctions', 'gardee'),
  ('signalements_comptes', 'gardee'),
  ('signalements_nom', 'gardee'),
  ('signalements_nom_joueurs', 'gardee'),
  ('signalements_triche', 'gardee'),
  ('sort_des_tables', 'gardee'),
  ('stats_demenagements', 'gardee'),
  ('stats_notifications', 'gardee'),
  ('usage_gestes', 'gardee'),
  ('usage_ordres', 'gardee'),
  ('usage_refus', 'gardee');

create function public.tables_mal_classees () returns text
language sql
stable
set search_path = ''
as $$
  with presentes as (
    select c.relname::text as nom, c.oid
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p', 'f', 'm')
  )
  select string_agg(e.nom || ' (' || e.cause || ')', ', ' order by e.nom)
  from (
    select p.nom, 'pas classée' as cause
    from presentes p
    where not exists (select 1 from public.sort_des_tables s where s.nom = p.nom)
    union all
    select s.nom, 'absente'
    from public.sort_des_tables s
    where not exists (select 1 from presentes p where p.nom = s.nom)
    union all
    select s.nom, 'sans colonne joueur'
    from public.sort_des_tables s
    join presentes p on p.nom = s.nom
    where s.sort = 'archivee' and not exists (
      select 1
      from pg_catalog.pg_attribute a
      where a.attrelid = p.oid and a.attname = 'joueur' and not a.attisdropped
    )
    union all
    select g.nom, 'gardée, elle partirait avec ' || v.nom
    from pg_catalog.pg_constraint c
    join presentes de on de.oid = c.conrelid
    join presentes vers on vers.oid = c.confrelid
    join public.sort_des_tables g on g.nom = de.nom and g.sort in ('souvenir', 'gardee')
    join public.sort_des_tables v on v.nom = vers.nom and v.sort in ('archivee', 'effacee')
    where c.contype = 'f' and c.confdeltype = 'c'
  ) e
$$;

revoke all on function public.tables_mal_classees ()
from public, anon, authenticated, service_role;
