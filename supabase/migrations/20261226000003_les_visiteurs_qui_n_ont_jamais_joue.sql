create index votes_par_votant on public.votes_chef (votant);
create index masques_par_joueur on public.masques_discussion (joueur);

create table public.comptes_ayant_joue (
  joueur uuid primary key references auth.users (id) on delete cascade
);

create table public.passage_visiteurs (
  seul boolean primary key default true check (seul),
  depuis timestamptz not null,
  dernier uuid not null default '00000000-0000-0000-0000-000000000000'
);

alter table public.comptes_ayant_joue enable row level security;
alter table public.passage_visiteurs enable row level security;
revoke all on table public.comptes_ayant_joue, public.passage_visiteurs
  from public, anon, authenticated;

create function public.noter_compte_ayant_joue () returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.comptes_ayant_joue (joueur) values (new.joueur) on conflict do nothing;
  return null;
end;
$$;

create trigger etats_joueur_ayant_joue
after insert or update of joueur on public.etats_joueur
for each row execute function public.noter_compte_ayant_joue ();

insert into public.passage_visiteurs (depuis) values (clock_timestamp());

create function public.purger_visiteurs (p_cree_avant timestamptz, p_limite integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_depuis timestamptz;
  v_dernier uuid;
  v_lot uuid[];
  v_vides uuid[];
  v_rien_ailleurs text;
  v_effaces integer;
begin
  if p_cree_avant is null or p_limite is null or p_limite not between 1 and 10000 then
    raise exception 'purger_visiteurs : paramètres hors bornes' using errcode = '22023';
  end if;

  select p.depuis, p.dernier into v_depuis, v_dernier
  from public.passage_visiteurs p
  where p.seul
  for update skip locked;
  if not found then
    return 0;
  end if;

  v_lot := array(
    select u.id from auth.users u where u.id > v_dernier order by u.id limit p_limite
  );
  update public.passage_visiteurs p
  set dernier = case
    when cardinality(v_lot) < p_limite then '00000000-0000-0000-0000-000000000000'::uuid
    else v_lot[p_limite]
  end
  where p.seul;

  v_vides := array(
    select u.id
    from auth.users u
    where u.id = any (v_lot)
      and u.is_anonymous
      and u.created_at >= v_depuis
      and u.created_at < least(p_cree_avant, now() - interval '30 days')
      and coalesce(u.email, '') = ''
      and coalesce(u.email_change, '') = ''
      and coalesce(u.phone, '') = ''
      and coalesce(u.phone_change, '') = ''
      and not exists (select 1 from auth.identities i where i.user_id = u.id)
    order by u.id
    for update of u skip locked
  );
  if cardinality(v_vides) = 0 then
    return 0;
  end if;

  delete from public.debits d
  where d.joueur = any (v_vides)
    and d.debut < (
      extract(epoch from least(p_cree_avant, now() - interval '30 days')) * 1000
    )::bigint;

  select string_agg(
    format(' and not exists (select 1 from %I.%I t where t.%I = u.id)',
      n.nspname, r.relname, a.attname),
    '' order by n.nspname, r.relname, a.attname
  ) into v_rien_ailleurs
  from pg_catalog.pg_constraint c
  join pg_catalog.pg_class r on r.oid = c.conrelid
  join pg_catalog.pg_namespace n on n.oid = r.relnamespace
  join pg_catalog.pg_attribute a on a.attrelid = c.conrelid and a.attnum = any (c.conkey)
  where c.contype = 'f' and c.confrelid = 'auth.users'::regclass and n.nspname <> 'auth';

  execute 'delete from auth.users u where u.id = any ($1)' || v_rien_ailleurs using v_vides;
  get diagnostics v_effaces = row_count;
  return v_effaces;
end;
$$;

create or replace function public.prendre_jeton (
  p_joueur uuid,
  p_chemin text,
  p_max integer,
  p_fenetre_ms bigint,
  p_maintenant bigint
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nombre integer;
begin
  insert into public.debits as d (joueur, chemin, debut, nombre)
  values (p_joueur, p_chemin, p_maintenant, 1)
  on conflict (joueur, chemin) do update set
    debut = case
      when d.debut + p_fenetre_ms <= excluded.debut then excluded.debut
      else d.debut
    end,
    nombre = case
      when d.debut + p_fenetre_ms <= excluded.debut then 1
      else d.nombre + 1
    end
  where d.nombre <= p_max or d.debut + p_fenetre_ms <= excluded.debut
  returning d.nombre into v_nombre;
  if v_nombre <= p_max then
    return true;
  end if;
  if v_nombre is not null then
    perform public.noter_refus(
      (to_timestamp(p_maintenant / 1000.0) at time zone 'UTC')::date, 'tooMany:' || p_chemin
    );
  end if;
  return false;
end;
$$;

revoke all on function
  public.noter_compte_ayant_joue (),
  public.purger_visiteurs (timestamptz, integer),
  public.prendre_jeton (uuid, text, integer, bigint, bigint)
from public, anon, authenticated;
grant execute on function
  public.purger_visiteurs (timestamptz, integer),
  public.prendre_jeton (uuid, text, integer, bigint, bigint)
to service_role;
