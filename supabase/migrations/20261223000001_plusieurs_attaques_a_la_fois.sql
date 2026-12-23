alter table public.attaques drop constraint attaques_attaquant_depart_key;
alter table public.attaques
  add constraint attaques_attaquant_depart_place_key unique (attaquant, depart, place_defenseur);

create or replace function public.noter_attaque (p_saison bigint, p_attaquant uuid, p_attaque jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_monde integer := public.monde_de(p_saison, p_attaquant);
  v_defenseur uuid;
  v_annulee boolean := coalesce((p_attaque ->> 'cancelled')::boolean, false);
begin
  select v.joueur into v_defenseur
  from public.vitrines v
  where v.saison = p_saison
    and v.monde = v_monde
    and v.place = (p_attaque ->> 'defenderSlot')::integer;
  if v_defenseur is null or v_defenseur = p_attaquant then
    return;
  end if;

  insert into public.attaques (
    saison, monde, attaquant, defenseur, place_attaquant, place_defenseur, nom_attaquant,
    nom_defenseur, banniere_attaquant, banniere_defenseur, troupes, depart, arrivee, combat,
    etat, regle_le
  ) values (
    p_saison, v_monde, p_attaquant, v_defenseur,
    (p_attaque ->> 'attackerSlot')::integer,
    (p_attaque ->> 'defenderSlot')::integer,
    left(coalesce(p_attaque ->> 'attackerName', ''), 60),
    left(coalesce(p_attaque ->> 'defenderName', ''), 60),
    left(p_attaque ->> 'attackerBanner', 8),
    left(p_attaque ->> 'defenderBanner', 8),
    coalesce(p_attaque -> 'party', '{}'::jsonb),
    (p_attaque ->> 'startedAt')::bigint,
    (p_attaque ->> 'arrivesAt')::bigint,
    (p_attaque ->> 'resolveAt')::bigint,
    case when v_annulee then 'annulee' else 'en_route' end,
    case when v_annulee then now() end
  )
  on conflict (attaquant, depart, place_defenseur) do update
    set etat = 'annulee', regle_le = now()
    where public.attaques.etat = 'en_route' and excluded.etat = 'annulee';
end;
$$;

create function public.noter_attaques (p_saison bigint, p_attaquant uuid, p_attaques jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_attaque jsonb;
begin
  if p_attaques is null or jsonb_typeof(p_attaques) <> 'array' then
    raise exception 'attaques';
  end if;
  if jsonb_array_length(p_attaques) > 10 then
    raise exception 'attaques';
  end if;
  for v_attaque in
    select e.value
    from jsonb_array_elements(p_attaques) e
    order by (e.value ->> 'startedAt')::bigint, (e.value ->> 'defenderSlot')::integer
  loop
    perform public.noter_attaque(p_saison, p_attaquant, v_attaque);
  end loop;
end;
$$;

revoke all on function public.noter_attaques (bigint, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.noter_attaques (bigint, uuid, jsonb) to service_role;
