create function public.porter_la_partie (
  p_de uuid,
  p_vers uuid,
  p_amis integer,
  p_payes integer,
  p_coffres integer,
  p_bonus integer
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cible jsonb;
  v_debut bigint;
  v_neuf boolean;
  v_un uuid;
  v_code public.codes_ami%rowtype;
  v_recues bigint[];
begin
  if p_de = p_vers then
    return false;
  end if;
  perform 1 from auth.users u
  where u.id = any (
    array[p_de, p_vers] || array(
      select case when a.petit = p_de then a.grand else a.petit end
      from public.amities a
      where a.petit = p_de or a.grand = p_de
    )
  )
  order by u.id
  for key share of u;
  if not exists (select 1 from auth.users where id = p_de and is_anonymous) then
    return false;
  end if;
  if not exists (select 1 from auth.users where id = p_vers) then
    return false;
  end if;
  perform 1 from public.etats_joueur
  where joueur in (p_de, p_vers)
  order by joueur
  for update;
  if not exists (select 1 from public.etats_joueur where joueur = p_de) then
    return false;
  end if;
  v_neuf := not exists (select 1 from public.etats_joueur e where e.joueur = p_vers)
    and not exists (select 1 from public.places p where p.joueur = p_vers)
    and not exists (select 1 from public.arrivees a where a.joueur = p_vers)
    and not exists (select 1 from public.invitations i where i.invite = p_vers);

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

  insert into public.marques_adresse (joueur, jour, marque)
  select p_vers, m.jour, m.marque
  from public.marques_adresse m
  where m.joueur = p_de
  on conflict do nothing;
  delete from public.marques_adresse m where m.joueur = p_de;
  update public.sanctions s
  set joueur = p_vers
  where s.joueur = p_de
    and not exists (
      select 1 from public.sanctions d where d.joueur = p_vers and d.saison = s.saison
    );

  for v_un in select u.joueur from unnest(array[p_de, p_vers]) u (joueur) order by 1 loop
    perform pg_advisory_xact_lock(27003, hashtext(v_un::text));
  end loop;

  perform 1 from public.codes_ami c
  where c.joueur in (p_de, p_vers)
  order by c.joueur
  for update;
  delete from public.codes_ami c where c.joueur = p_de returning c.* into v_code;
  if found then
    insert into public.codes_ami as garde (
      joueur, code, comptes, payes, saison_payes, coffres_gagnes, coffres_pris, bonus_gagne_le
    )
    values (
      p_vers, v_code.code, v_code.comptes, v_code.payes, v_code.saison_payes,
      v_code.coffres_gagnes, v_code.coffres_pris, v_code.bonus_gagne_le
    )
    on conflict (joueur) do update
      set comptes = garde.comptes + excluded.comptes,
        payes = case
          when garde.saison_payes is not distinct from excluded.saison_payes then
            least(garde.payes + excluded.payes, p_payes)
          when coalesce(excluded.saison_payes, 0) > coalesce(garde.saison_payes, 0) then
            excluded.payes
          else garde.payes
        end,
        saison_payes = greatest(garde.saison_payes, excluded.saison_payes),
        coffres_gagnes = greatest(
          garde.coffres_pris + excluded.coffres_pris,
          garde.coffres_gagnes + excluded.coffres_gagnes
            - case
              when garde.saison_payes is not distinct from excluded.saison_payes then
                coalesce(greatest(garde.payes + excluded.payes - p_payes, 0) * p_coffres, 0)
              else 0
            end
            - case
              when garde.bonus_gagne_le is not null and excluded.bonus_gagne_le is not null then
                coalesce(p_bonus, 0)
              else 0
            end
        ),
        coffres_pris = garde.coffres_pris + excluded.coffres_pris,
        bonus_gagne_le = least(garde.bonus_gagne_le, excluded.bonus_gagne_le);
  end if;

  delete from public.invitations i where i.invite = p_vers and i.inviteur = p_de;
  update public.invitations i set inviteur = p_vers where i.inviteur = p_de;
  if v_neuf and not exists (select 1 from public.invitations i where i.invite = p_vers) then
    update public.invitations i set invite = p_vers
    where i.invite = p_de and i.inviteur <> p_vers;
  end if;
  delete from public.invitations i where i.invite = p_de;

  delete from public.amities a
  where a.petit = least(p_de, p_vers) and a.grand = greatest(p_de, p_vers);
  delete from public.amities a
  where a.finie_le is null
    and (a.petit = p_de or a.grand = p_de)
    and exists (
      select 1
      from public.amities b
      where b.finie_le is null
        and b.petit = least(p_vers, case when a.petit = p_de then a.grand else a.petit end)
        and b.grand = greatest(p_vers, case when a.petit = p_de then a.grand else a.petit end)
    );
  delete from public.nouvelles_ami n
  where n.sorte = 'fini'
    and (n.joueur = p_de or n.autre = p_de)
    and exists (
      select 1
      from public.amities b
      where b.finie_le is null
        and b.petit = least(p_vers, case when n.joueur = p_de then n.autre else n.joueur end)
        and b.grand = greatest(p_vers, case when n.joueur = p_de then n.autre else n.joueur end)
    );
  delete from public.nouvelles_ami n
  where n.sorte = 'arrive'
    and n.autre = p_de
    and exists (
      select 1
      from public.nouvelles_ami d
      where d.joueur = n.joueur and d.sorte = 'arrive' and d.autre = p_vers
    );
  v_recues := array(
    select a.numero from public.amities a
    where a.finie_le is null and (a.petit = p_de or a.grand = p_de)
  );
  update public.amities a
  set petit = least(p_vers, case when a.petit = p_de then a.grand else a.petit end),
    grand = greatest(p_vers, case when a.petit = p_de then a.grand else a.petit end)
  where a.petit = p_de or a.grand = p_de;

  delete from public.nouvelles_ami n
  where (n.joueur = p_de and n.autre = p_vers) or (n.joueur = p_vers and n.autre = p_de);
  update public.nouvelles_ami n set joueur = p_vers where n.joueur = p_de;
  update public.nouvelles_ami n set autre = p_vers where n.autre = p_de;

  if p_amis is not null then
    perform public.finir_ami(p_vers, t.numero)
    from (
      select a.numero
      from public.amities a
      where a.finie_le is null and (a.petit = p_vers or a.grand = p_vers)
      order by a.numero = any (v_recues), a.numero
      offset p_amis
    ) t;
  end if;
  return true;
end;
$$;

create or replace function public.transferer (p_de uuid, p_vers uuid) returns boolean
language sql
security definer
set search_path = ''
as $$
  select public.porter_la_partie(p_de, p_vers, null, null, null, null);
$$;

create function public.reprendre_partie (
  p_de uuid,
  p_vers uuid,
  p_amis integer,
  p_payes integer,
  p_coffres integer,
  p_bonus integer
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_amis is null or p_amis not between 0 and 1000
    or p_payes is null or p_payes not between 1 and 1000
    or p_coffres is null or p_coffres not between 1 and 100
    or p_bonus is null or p_bonus not between 1 and 100 then
    raise exception 'reprendre_partie : paramètres hors bornes' using errcode = '22023';
  end if;
  return public.porter_la_partie(p_de, p_vers, p_amis, p_payes, p_coffres, p_bonus);
end;
$$;

create or replace function public.compter_amis (
  p_saison bigint,
  p_joueur uuid,
  p_palier integer,
  p_payes integer,
  p_coffres integer,
  p_dixieme integer,
  p_bonus integer
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code public.codes_ami%rowtype;
  v_amis integer;
  v_meme_adresse integer;
  v_avant integer;
  v_payes integer;
  v_dixieme boolean;
begin
  if p_saison is null or p_joueur is null
    or p_palier is null or p_palier not between 1 and 100
    or p_payes is null or p_payes not between 1 and 1000
    or p_coffres is null or p_coffres not between 1 and 100
    or p_dixieme is null or p_dixieme not between 1 and 1000
    or p_bonus is null or p_bonus not between 1 and 100 then
    raise exception 'compter_amis : paramètres hors bornes' using errcode = '22023';
  end if;

  select c.* into v_code from public.codes_ami c where c.joueur = p_joueur for update;
  if not found then
    return null;
  end if;

  with comptees as (
    update public.invitations i
    set compte_le = now()
    where i.inviteur = p_joueur
      and i.compte_le is null
      and (
        select (e.etat ->> 'tier')::integer from public.etats_joueur e where e.joueur = i.invite
      ) >= p_palier
    returning i.invite
  )
  select count(*), count(*) filter (
    where exists (
      select 1
      from public.marques_adresse m
      where m.joueur = c.invite
        and m.marque = any (
          array(select n.marque from public.marques_adresse n where n.joueur = p_joueur)
        )
    )
  ) into v_amis, v_meme_adresse
  from comptees c;
  v_dixieme := v_code.bonus_gagne_le is null and v_code.comptes + v_amis >= p_dixieme;
  if v_amis = 0 and not v_dixieme then
    return null;
  end if;

  v_avant := case when p_saison > coalesce(v_code.saison_payes, 0) then 0 else v_code.payes end;
  v_payes := greatest(v_avant, least(v_avant + v_amis, p_payes));

  update public.codes_ami c
  set comptes = c.comptes + v_amis,
    payes = v_payes,
    saison_payes = greatest(c.saison_payes, p_saison),
    coffres_gagnes = c.coffres_gagnes + (v_payes - v_avant) * p_coffres
      + case when v_dixieme then p_bonus else 0 end,
    bonus_gagne_le = case when v_dixieme then now() else c.bonus_gagne_le end
  where c.joueur = p_joueur;

  return jsonb_build_object(
    'amis', v_amis,
    'meme_adresse', v_meme_adresse,
    'dixieme', v_dixieme,
    'trentieme', v_avant < p_payes and v_payes >= p_payes,
    'palier', (
      select (e.etat ->> 'tier')::integer from public.etats_joueur e where e.joueur = p_joueur
    )
  );
end;
$$;

revoke all on function
  public.transferer (uuid, uuid),
  public.reprendre_partie (uuid, uuid, integer, integer, integer, integer),
  public.compter_amis (bigint, uuid, integer, integer, integer, integer, integer)
from public, anon, authenticated;
grant execute on function
  public.transferer (uuid, uuid),
  public.reprendre_partie (uuid, uuid, integer, integer, integer, integer),
  public.compter_amis (bigint, uuid, integer, integer, integer, integer, integer)
to service_role;
revoke all on function
  public.porter_la_partie (uuid, uuid, integer, integer, integer, integer)
from public, anon, authenticated, service_role;
