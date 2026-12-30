alter table public.saisons
  add column remplacee_le timestamptz,
  add column interrompue boolean not null default false,
  add constraint saisons_interrompue_est_remplacee
    check (not interrompue or remplacee_le is not null);

create function public.refuser_saison_remplacee () returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.saisons s where s.id = new.saison and s.remplacee_le is not null
  ) then
    return null;
  end if;
  return new;
end;
$$;

create trigger etats_joueur_saison_en_cours
before insert on public.etats_joueur
for each row execute function public.refuser_saison_remplacee ();

create table public.rangs_saison (
  joueur uuid not null references auth.users (id) on delete cascade,
  saison bigint not null references public.saisons (id),
  monde integer not null check (monde >= 1),
  rang_monde integer not null check (rang_monde >= 1),
  rang_saison integer not null check (rang_saison >= 1),
  primary key (joueur, saison)
);

alter table public.rangs_saison enable row level security;
revoke all on table public.rangs_saison from public, anon, authenticated, service_role;
grant select on table public.rangs_saison to service_role;
insert into public.sort_des_tables (nom, sort) values ('rangs_saison', 'souvenir');

create schema archives;
revoke all on schema archives from public, anon, authenticated, service_role;

create table archives.lignes (
  id bigint generated always as identity primary key,
  saison bigint not null references public.saisons (id),
  nom_table text not null,
  joueur uuid not null references auth.users (id) on delete cascade,
  ligne jsonb not null,
  archive_le timestamptz not null default now()
);
create index lignes_par_joueur on archives.lignes (joueur);
create index lignes_par_date on archives.lignes (archive_le);

alter table archives.lignes enable row level security;
revoke all on table archives.lignes from public, anon, authenticated, service_role;

create function public.purger_archives (p_avant timestamptz, p_limite integer) returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_effacees integer;
begin
  if p_avant is null or p_limite is null or p_limite not between 1 and 10000 then
    raise exception 'purger_archives : paramètres hors bornes' using errcode = '22023';
  end if;
  with vieilles as (
    select l.id
    from archives.lignes l
    where l.archive_le < least(p_avant, now() - interval '30 days')
    order by l.archive_le
    limit p_limite
    for update skip locked
  )
  delete from archives.lignes l using vieilles v where l.id = v.id;
  get diagnostics v_effacees = row_count;
  return v_effacees;
end;
$$;

create function public.porter_les_saisons_passees () returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update archives.lignes l set joueur = new.joueur where l.joueur = old.joueur;
  insert into public.rangs_saison as garde (joueur, saison, monde, rang_monde, rang_saison)
  select new.joueur, r.saison, r.monde, r.rang_monde, r.rang_saison
  from public.rangs_saison r
  where r.joueur = old.joueur
  on conflict (joueur, saison) do update
    set monde = excluded.monde,
      rang_monde = excluded.rang_monde,
      rang_saison = excluded.rang_saison
    where excluded.rang_saison < garde.rang_saison;
  delete from public.rangs_saison r where r.joueur = old.joueur;
  return null;
end;
$$;

create trigger etats_joueur_porter_saisons
after update of joueur on public.etats_joueur
for each row
when (old.joueur is distinct from new.joueur)
execute function public.porter_les_saisons_passees ();

revoke all on function
  public.refuser_saison_remplacee (),
  public.purger_archives (timestamptz, integer),
  public.porter_les_saisons_passees ()
from public, anon, authenticated, service_role;

grant execute on function public.purger_archives (timestamptz, integer) to service_role;
