create or replace function public.prendre_place_ami (
  p_saison bigint,
  p_joueur uuid,
  p_taille integer,
  p_invites integer,
  p_amis integer,
  p_code text,
  p_places integer[],
  p_numeros integer[]
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inviteur uuid;
  v_tenu uuid;
  v_monde integer;
  v_place integer;
  v_place_hote integer;
  v_monde_hote integer;
  v_naissance text;
  v_un uuid;
begin
  if p_joueur is null or p_taille is null or p_taille not between 1 and 10000
    or p_invites is null or p_invites not between 0 and 100
    or p_amis is null or p_amis not between 0 and 1000
    or p_places is null or p_numeros is null
    or cardinality(p_places) > p_taille or cardinality(p_numeros) > p_invites
    or exists (
      select 1 from unnest(p_places) u (place)
      where u.place is null or u.place not between 0 and p_taille - 1
    )
    or exists (
      select 1 from unnest(p_numeros) u (place)
      where u.place is null or u.place not between p_taille and p_taille + p_invites - 1
    ) then
    raise exception 'prendre_place_ami : paramètres hors bornes' using errcode = '22023';
  end if;

  perform 1 from public.saisons s where s.id = p_saison for update;
  if not found then
    raise exception 'saison inconnue : %', p_saison;
  end if;

  select p.monde, p.place into v_monde, v_place
  from public.places p
  where p.joueur = p_joueur and p.saison = p_saison;
  if found then
    select i.inviteur, i.naissance into v_inviteur, v_naissance
    from public.invitations i
    where i.invite = p_joueur and i.saison = p_saison;
    select p.place into v_place_hote
    from public.places p
    where p.joueur = v_inviteur and p.saison = p_saison and p.monde = v_monde;
    return jsonb_build_object('place', v_place, 'naissance', v_naissance, 'hote', v_place_hote);
  end if;

  if not exists (select 1 from public.etats_joueur e where e.joueur = p_joueur)
    and not exists (select 1 from public.places p where p.joueur = p_joueur)
    and not exists (select 1 from public.arrivees a where a.joueur = p_joueur)
    and not exists (select 1 from public.invitations i where i.invite = p_joueur) then
    select c.joueur, p.monde, p.place into v_inviteur, v_monde_hote, v_place_hote
    from public.codes_ami c
    left join public.places p on p.joueur = c.joueur and p.saison = p_saison
    where c.code = p_code and c.joueur <> p_joueur;
  end if;
  if v_inviteur is null then
    v_place := public.prendre_place(p_saison, p_joueur, p_taille);
    return jsonb_build_object('place', v_place, 'naissance', null, 'hote', null);
  end if;

  if v_monde_hote is null or cardinality(p_places) = 0 then
    v_naissance := 'ailleurs';
  else
    select u.place, case when u.sorte = 1 then 'ocean' else 'invite' end
    into v_place, v_naissance
    from (
      select o.place, o.rang, 1 as sorte from unnest(p_places) with ordinality o (place, rang)
      union all
      select g.place, g.rang, 2 as sorte from unnest(p_numeros) with ordinality g (place, rang)
    ) u
    where not exists (
      select 1 from public.places p
      where p.saison = p_saison and p.monde = v_monde_hote and p.place = u.place
    )
    order by u.sorte, u.rang
    limit 1;
    if not found then
      v_naissance := 'plein';
    end if;
  end if;

  if v_naissance in ('ocean', 'invite') then
    insert into public.places (joueur, saison, monde, place)
    values (p_joueur, p_saison, v_monde_hote, v_place);
  else
    v_place := public.prendre_place(p_saison, p_joueur, p_taille);
    v_place_hote := null;
  end if;

  while v_inviteur is not null loop
    v_tenu := v_inviteur;
    begin
      for v_un in select u.joueur from unnest(array[p_joueur, v_tenu]) u (joueur) order by 1 loop
        perform pg_advisory_xact_lock(27003, hashtext(v_un::text));
      end loop;
      select c.joueur into v_inviteur
      from public.codes_ami c
      where c.code = p_code and c.joueur <> p_joueur;
      exit when v_inviteur = v_tenu;
      raise exception 'prendre_place_ami : le code a changé de joueur' using errcode = 'OA001';
    exception when sqlstate 'OA001' then null;
    end;
  end loop;
  if v_inviteur is null then
    return jsonb_build_object('place', v_place, 'naissance', null, 'hote', null);
  end if;

  insert into public.invitations (invite, inviteur, saison, naissance)
  values (p_joueur, v_inviteur, p_saison, v_naissance);
  if not exists (
    select 1 from unnest(array[p_joueur, v_inviteur]) u (joueur)
    where (
      select count(*) from public.amities a
      where a.finie_le is null and (a.petit = u.joueur or a.grand = u.joueur)
    ) >= p_amis
  ) then
    insert into public.amities (petit, grand)
    values (least(p_joueur, v_inviteur), greatest(p_joueur, v_inviteur));
  end if;
  return jsonb_build_object('place', v_place, 'naissance', v_naissance, 'hote', v_place_hote);
end;
$$;

revoke all on function public.prendre_place_ami (
  bigint, uuid, integer, integer, integer, text, integer[], integer[]
) from public, anon, authenticated;
grant execute on function public.prendre_place_ami (
  bigint, uuid, integer, integer, integer, text, integer[], integer[]
) to service_role;
