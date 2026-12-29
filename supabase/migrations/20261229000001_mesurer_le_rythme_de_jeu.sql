create table public.rythmes_joueur (
  joueur uuid not null references auth.users (id) on delete cascade,
  jour date not null,
  pause_max integer not null check (pause_max between 0 and 86400),
  tranches integer not null check (tranches between 1 and 144),
  ecarts integer not null check (ecarts >= 0),
  ecarts_egaux integer not null check (ecarts_egaux between 0 and ecarts),
  primary key (joueur, jour)
);

create index rythmes_par_jour on public.rythmes_joueur (jour);

create table public.passage_rythmes (
  seul boolean primary key default true check (seul),
  premier_jour date not null,
  jour date not null,
  dernier uuid not null default '00000000-0000-0000-0000-000000000000'
);

alter table public.rythmes_joueur enable row level security;
alter table public.passage_rythmes enable row level security;
revoke all on table public.rythmes_joueur, public.passage_rythmes
  from public, anon, authenticated;

insert into public.passage_rythmes (premier_jour, jour)
select d.jour, d.jour
from (select (now() at time zone 'UTC')::date + 3 as jour) d;

create function public.compter_rythmes (p_limite integer, p_garder_jours integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_ecart_min constant double precision := 60;
  c_ecart_max constant double precision := 7200;
  c_ressemblance constant double precision := 0.05;
  c_tranche constant double precision := 600;
  c_pause_max constant double precision := 86400;
  v_en_cours constant date := ((now() - interval '10 minutes') at time zone 'UTC')::date;
  v_jour date;
  v_dernier uuid;
  v_debut timestamptz;
  v_lot uuid[];
  v_comptes integer;
begin
  if p_limite is null or p_limite not between 1 and 10000
    or p_garder_jours is null or p_garder_jours not between 1 and 30 then
    raise exception 'compter_rythmes : paramètres hors bornes' using errcode = '22023';
  end if;

  select p.jour, p.dernier into v_jour, v_dernier
  from public.passage_rythmes p
  where p.seul
  for update skip locked;
  if not found then
    return 0;
  end if;

  delete from public.rythmes_joueur r
  where (r.joueur, r.jour) in (
    select v.joueur, v.jour
    from public.rythmes_joueur v
    where v.jour <= v_en_cours - p_garder_jours
    order by v.jour
    limit p_limite
  );

  if v_jour >= v_en_cours then
    return 0;
  end if;

  v_debut := v_jour::timestamp at time zone 'UTC';
  v_lot := array(
    select e.joueur
    from public.etats_joueur e
    join auth.users u on u.id = e.joueur
    where e.joueur > v_dernier
    order by e.joueur
    limit p_limite
    for key share of u skip locked
  );

  insert into public.rythmes_joueur
    (joueur, jour, pause_max, tranches, ecarts, ecarts_egaux)
  select l.joueur, v_jour, c.pause_max, c.tranches, c.ecarts, c.ecarts_egaux
  from unnest(v_lot) as l (joueur)
  cross join lateral (
    with recursive minutes (premier, dernier, suite) as (
      select null::timestamptz,
        coalesce((
          select o.recu_le
          from public.ordres o
          where o.joueur = l.joueur
            and o.recu_le >= v_debut - interval '24 hours'
            and o.recu_le < v_debut
          order by o.recu_le desc
          limit 1
        ), v_debut - interval '24 hours'),
        v_debut
      union all
      select d.recu_le, f.recu_le, b.fin
      from minutes m
      cross join lateral (
        select o.recu_le
        from public.ordres o
        where o.joueur = l.joueur
          and o.recu_le >= m.suite
          and o.recu_le < v_debut + interval '24 hours'
        order by o.recu_le
        limit 1
      ) d
      cross join lateral (
        select date_bin(interval '1 minute', d.recu_le, v_debut) + interval '1 minute'
      ) as b (fin)
      cross join lateral (
        select o.recu_le
        from public.ordres o
        where o.joueur = l.joueur
          and o.recu_le >= d.recu_le
          and o.recu_le < b.fin
        order by o.recu_le desc
        limit 1
      ) f
    ),
    du_jour as (
      select m.premier,
        extract(epoch from m.premier - lag(m.dernier) over (order by m.suite))::double precision
          as ecart
      from minutes m
    ),
    proches as (
      select count(*) over (
        order by ln(j.ecart) range between current row and c_ressemblance following
      ) as nombre
      from du_jour j
      where j.ecart >= c_ecart_min and j.ecart <= c_ecart_max
    )
    select floor(least(max(j.ecart), c_pause_max))::integer as pause_max,
      count(distinct floor(
        extract(epoch from j.premier - v_debut)::double precision / c_tranche
      ))::integer as tranches,
      (select count(*) from proches)::integer as ecarts,
      (select coalesce(max(p.nombre), 0) from proches p)::integer as ecarts_egaux
    from du_jour j
  ) c
  where c.tranches > 0
  on conflict (joueur, jour) do update
    set pause_max = excluded.pause_max,
      tranches = excluded.tranches,
      ecarts = excluded.ecarts,
      ecarts_egaux = excluded.ecarts_egaux;
  get diagnostics v_comptes = row_count;

  if cardinality(v_lot) < p_limite then
    update public.passage_rythmes p
    set jour = v_jour + 1, dernier = '00000000-0000-0000-0000-000000000000'
    where p.seul;
  else
    update public.passage_rythmes p
    set dernier = v_lot[p_limite]
    where p.seul;
  end if;
  return v_comptes;
end;
$$;

create function public.porter_les_rythmes () returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.rythmes_joueur
    (joueur, jour, pause_max, tranches, ecarts, ecarts_egaux)
  select new.joueur, r.jour, r.pause_max, r.tranches, r.ecarts, r.ecarts_egaux
  from public.rythmes_joueur r
  where r.joueur = old.joueur
  on conflict (joueur, jour) do update
    set pause_max = excluded.pause_max,
      tranches = excluded.tranches,
      ecarts = excluded.ecarts,
      ecarts_egaux = excluded.ecarts_egaux;
  delete from public.rythmes_joueur r where r.joueur = old.joueur;
  return null;
end;
$$;

create trigger etats_joueur_porter_rythmes
after update of joueur on public.etats_joueur
for each row
when (old.joueur is distinct from new.joueur)
execute function public.porter_les_rythmes ();

create function public.statistiques_rythmes (
  p_joueur uuid,
  p_jours integer,
  p_pauses integer[],
  p_parts integer[],
  p_heures integer[],
  p_minimum integer
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_premier date;
  v_dernier date;
  v_debut date;
  v_retour jsonb;
begin
  if not exists (select 1 from public.gardiens g where g.joueur = p_joueur) then
    return null;
  end if;
  if p_jours is null or p_jours not between 1 and 30
    or p_minimum is null or p_minimum not between 1 and 1000
    or p_pauses is null or cardinality(p_pauses) not between 1 and 8
    or p_parts is null or cardinality(p_parts) not between 1 and 8
    or p_heures is null or cardinality(p_heures) not between 1 and 8 then
    raise exception 'statistiques_rythmes : paramètres hors bornes' using errcode = '22023';
  end if;

  select p.premier_jour, p.jour - 1 into strict v_premier, v_dernier
  from public.passage_rythmes p
  where p.seul;
  if v_dernier < v_premier then
    return jsonb_build_object('attendu', v_premier + 1);
  end if;
  v_debut := greatest(v_premier, v_dernier - p_jours + 1);

  with comptes as (
    select count(*) as venus,
      max(r.pause_max) as pause,
      sum(r.ecarts) filter (where r.ecarts >= p_minimum) as ecarts,
      sum(r.ecarts_egaux) filter (where r.ecarts >= p_minimum) as egaux,
      avg(r.tranches) as tranches,
      exists (
        select 1 from public.arrivees a where a.joueur = r.joueur and a.jour >= v_debut
      ) and not exists (
        select 1 from public.rythmes_joueur x
        where x.joueur = r.joueur
          and (x.jour < v_debut or (x.jour = v_debut and x.pause_max < 86400))
      ) as nouveau
    from public.rythmes_joueur r
    where r.jour between v_debut and v_dernier
    group by r.joueur
  ),
  rangs as (
    select c.nouveau,
      case
        when not c.nouveau and c.venus = v_dernier - v_debut + 1
          then width_bucket(c.pause, p_pauses)
      end as pause,
      case
        when c.ecarts >= p_minimum then width_bucket((100 * c.egaux / c.ecarts)::integer, p_parts)
      end as part,
      width_bucket(floor(c.tranches / 6)::integer, p_heures) as heure
    from comptes c
  )
  select jsonb_build_object(
    'premier', v_debut,
    'dernier', v_dernier,
    'comptes', (select count(*) from rangs),
    'absents', (select count(*) from rangs r where r.pause is null and not r.nouveau),
    'nouveaux', (select count(*) from rangs r where r.nouveau),
    'pauses', (
      select jsonb_agg((select count(*) from rangs r where r.pause = i.rang) order by i.rang)
      from generate_series(0, cardinality(p_pauses)) as i (rang)
    ),
    'peu', (select count(*) from rangs r where r.part is null),
    'egaux', (
      select jsonb_agg((select count(*) from rangs r where r.part = i.rang) order by i.rang)
      from generate_series(0, cardinality(p_parts)) as i (rang)
    ),
    'heures', (
      select jsonb_agg((select count(*) from rangs r where r.heure = i.rang) order by i.rang)
      from generate_series(0, cardinality(p_heures)) as i (rang)
    )
  ) into v_retour;
  return v_retour;
end;
$$;

revoke all on function
  public.compter_rythmes (integer, integer),
  public.porter_les_rythmes (),
  public.statistiques_rythmes (uuid, integer, integer[], integer[], integer[], integer)
from public, anon, authenticated;
grant execute on function
  public.compter_rythmes (integer, integer),
  public.statistiques_rythmes (uuid, integer, integer[], integer[], integer[], integer)
to service_role;
