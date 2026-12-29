create function public.purger_ordres (p_limite integer, p_garder_jours integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_avant timestamp;
  v_effaces integer;
begin
  if p_limite is null or p_limite not between 1 and 50000
    or p_garder_jours is null or p_garder_jours not between 7 and 30 then
    raise exception 'purger_ordres : paramètres hors bornes' using errcode = '22023';
  end if;

  select least(
    (now() at time zone 'UTC') - make_interval(days => p_garder_jours),
    (p.jour - 1)::timestamp
  ) into strict v_avant
  from public.passage_rythmes p
  where p.seul;

  delete from public.ordres o
  where o.ctid = any (array(
    select v.ctid
    from public.ordres v
    where (v.recu_le at time zone 'UTC') < v_avant
    order by v.recu_le at time zone 'UTC'
    limit p_limite
    for update skip locked
  ));
  get diagnostics v_effaces = row_count;
  return v_effaces;
end;
$$;

revoke all on function public.purger_ordres (integer, integer) from public, anon, authenticated;
grant execute on function public.purger_ordres (integer, integer) to service_role;
