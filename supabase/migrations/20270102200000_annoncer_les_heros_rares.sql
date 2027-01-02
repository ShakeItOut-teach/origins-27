create table public.annonces_heros (
  joueur uuid not null references public.places (joueur) on update cascade on delete cascade,
  saison bigint not null references public.saisons (id) on delete cascade,
  heros text not null check (heros ~ '^heros-[a-z]{1,40}$'),
  le timestamptz not null default now(),
  primary key (joueur, saison, heros)
);

create index annonces_heros_le on public.annonces_heros (le);

alter table public.annonces_heros enable row level security;
revoke all on public.annonces_heros from public, anon, authenticated;

create function public.annoncer_heros (
  p_joueur uuid,
  p_saison bigint,
  p_heros text[],
  p_garder_minutes integer,
  p_purger integer
) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.annonces_heros (joueur, saison, heros)
  select p.joueur, p.saison, h.heros
  from public.places p
  cross join (select distinct u.heros from unnest(p_heros) as u (heros)) h
  where p.joueur = p_joueur and p.saison = p_saison
  on conflict (joueur, saison, heros) do nothing;

  delete from public.annonces_heros a
  using (
    select v.joueur, v.saison, v.heros
    from public.annonces_heros v
    where v.le <= now() - make_interval(mins => greatest(p_garder_minutes, 0))
    order by v.le
    limit greatest(p_purger, 0)
    for update skip locked
  ) vieux
  where a.joueur = vieux.joueur and a.saison = vieux.saison and a.heros = vieux.heros;
end;
$$;

create function public.lire_annonces_heros (
  p_saison bigint,
  p_monde integer,
  p_minutes integer,
  p_limite integer
) returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'name', d.nom,
        'hero', d.heros,
        'at', floor(extract(epoch from d.le) * 1000)::bigint
      )
      order by d.le, d.heros, d.nom
    ),
    '[]'::jsonb
  )
  from (
    select v.carte ->> 'name' as nom, a.heros, a.le
    from public.annonces_heros a
    join public.places p on p.joueur = a.joueur and p.saison = a.saison
    join public.vitrines v
      on v.saison = p.saison and v.monde = p.monde and v.place = p.place and v.joueur = p.joueur
    where a.saison = p_saison
      and p.monde = p_monde
      and a.le > now() - make_interval(mins => greatest(p_minutes, 0))
      and v.carte ->> 'name' is not null
    order by a.le desc, a.heros, v.place
    limit greatest(p_limite, 0)
  ) d
$$;

revoke all on function
  public.annoncer_heros (uuid, bigint, text[], integer, integer),
  public.lire_annonces_heros (bigint, integer, integer, integer)
from public, anon, authenticated;
grant execute on function
  public.annoncer_heros (uuid, bigint, text[], integer, integer),
  public.lire_annonces_heros (bigint, integer, integer, integer)
to service_role;
