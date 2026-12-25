create or replace function public.transferer (p_de uuid, p_vers uuid) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cible jsonb;
  v_debut bigint;
begin
  if p_de = p_vers then
    return false;
  end if;
  if not exists (select 1 from auth.users where id = p_de and is_anonymous) then
    return false;
  end if;
  perform 1 from public.etats_joueur
  where joueur in (p_de, p_vers)
  order by joueur
  for update;
  if not exists (select 1 from public.etats_joueur where joueur = p_de) then
    return false;
  end if;

  select etat into v_cible from public.etats_joueur where joueur = p_vers for update;
  if found then
    if coalesce((v_cible -> 'counters' ->> 'harvests')::bigint, 0) > 0 then
      return false;
    end if;
    delete from public.ordres where joueur = p_vers;
    delete from public.etats_joueur where joueur = p_vers;
  end if;

  update public.etats_joueur
  set joueur = p_vers,
    version = version + 1,
    mis_a_jour = now(),
    etat = case when etat ->> 'apexTitle' = 'none' then etat - 'apexTitle' else etat end
  where joueur = p_de;
  update public.ordres set joueur = p_vers where joueur = p_de;
  delete from public.places where joueur = p_vers;
  update public.places set joueur = p_vers where joueur = p_de;
  delete from public.fins_de_saison where joueur = p_vers;
  update public.fins_de_saison set joueur = p_vers where joueur = p_de;

  select floor(extract(epoch from s.debut) * 1000)::bigint into v_debut
  from public.etats_joueur e
  join public.saisons s on s.id = e.saison
  where e.joueur = p_vers;
  insert into public.planches as gardee (joueur, saison, planche, mis_a_jour)
  select p_vers, d.saison, d.planche, d.mis_a_jour
  from public.planches d
  where d.joueur = p_de
  on conflict (joueur, saison) do update
    set planche = excluded.planche, mis_a_jour = excluded.mis_a_jour
    where case
      when coalesce(gardee.planche ->> 'lineage', '') = '' then
        coalesce(excluded.planche ->> 'lineage', '') <> '' or gardee.saison = v_debut
      else
        coalesce(excluded.planche ->> 'lineage', '') <> '' and gardee.saison = v_debut
    end;
  delete from public.planches where joueur = p_de;
  return true;
end;
$$;

revoke all on function public.transferer (uuid, uuid) from public, anon, authenticated;

grant execute on function public.transferer (uuid, uuid) to service_role;
