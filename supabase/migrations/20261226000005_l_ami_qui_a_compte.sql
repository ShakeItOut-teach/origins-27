alter table public.nouvelles_ami
  drop constraint nouvelles_ami_sorte_check,
  add constraint nouvelles_ami_sorte_check check (sorte in ('arrive', 'compte', 'fini'));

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
  v_arrives uuid[];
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

  if not exists (select 1 from public.codes_ami c where c.joueur = p_joueur) then
    return null;
  end if;
  perform 1 from auth.users u where u.id = p_joueur for key share of u;
  select c.* into v_code from public.codes_ami c where c.joueur = p_joueur for update;
  if not found then
    return null;
  end if;

  v_arrives := array(
    select u.id
    from auth.users u
    where u.id = any (
      array(
        select i.invite
        from public.invitations i
        where i.inviteur = p_joueur
          and i.compte_le is null
          and (
            select (e.etat ->> 'tier')::integer from public.etats_joueur e where e.joueur = i.invite
          ) >= p_palier
      )
    )
    order by u.id
    for key share of u skip locked
  );
  with comptees as (
    update public.invitations i
    set compte_le = now()
    where i.invite = any (v_arrives)
      and i.inviteur = p_joueur
      and i.compte_le is null
    returning i.invite
  ),
  annoncees as (
    insert into public.nouvelles_ami (joueur, sorte, autre)
    select p_joueur, 'compte', c.invite from comptees c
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

create or replace function public.accueillir_joueur (
  p_saison bigint,
  p_joueur uuid,
  p_taille integer,
  p_invites integer,
  p_amis integer,
  p_code text,
  p_places integer[],
  p_numeros integer[],
  p_en_attente integer,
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
  v_arrivee jsonb;
  v_inviteur uuid;
  v_compte jsonb;
  v_trop integer;
begin
  if p_en_attente is null or p_en_attente not between 1 and 10000 then
    raise exception 'accueillir_joueur : paramètres hors bornes' using errcode = '22023';
  end if;
  v_arrivee := public.prendre_place_ami(
    p_saison, p_joueur, p_taille, p_invites, p_amis, p_code, p_places, p_numeros
  );
  if v_arrivee ->> 'naissance' is null then
    return v_arrivee;
  end if;

  select i.inviteur into v_inviteur from public.invitations i where i.invite = p_joueur;
  perform 1 from auth.users u where u.id = v_inviteur for key share of u;
  perform 1 from public.codes_ami c where c.joueur = v_inviteur for update;
  select count(*) - p_en_attente into v_trop
  from public.invitations i
  where i.inviteur = v_inviteur and i.compte_le is null;
  if v_trop <= 0 then
    return v_arrivee;
  end if;

  if exists (
    select 1
    from (
      select i.invite
      from public.invitations i
      where i.inviteur = v_inviteur and i.compte_le is null and i.invite <> p_joueur
      order by i.cree_le, i.invite
      limit v_trop
    ) m
    where (
      select (e.etat ->> 'tier')::integer from public.etats_joueur e where e.joueur = m.invite
    ) >= p_palier
  ) then
    v_compte := public.compter_amis(
      p_saison, v_inviteur, p_palier, p_payes, p_coffres, p_dixieme, p_bonus
    );
    select count(*) - p_en_attente into v_trop
    from public.invitations i
    where i.inviteur = v_inviteur and i.compte_le is null;
  end if;
  delete from public.invitations d
  where d.invite in (
      select i.invite
      from public.invitations i
      where i.inviteur = v_inviteur and i.compte_le is null and i.invite <> p_joueur
      order by i.cree_le, i.invite
      limit greatest(v_trop, 0)
    )
    and coalesce(
      (select (e.etat ->> 'tier')::integer from public.etats_joueur e where e.joueur = d.invite), 0
    ) < p_palier;
  return v_arrivee || jsonb_build_object('compte', v_compte);
end;
$$;

create or replace function public.porter_la_partie (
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
  v_comptee boolean;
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
    ) || array(select i.inviteur from public.invitations i where i.invite = p_de)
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
      select 1 from public.sanctions d
      where d.joueur = p_vers and d.saison = s.saison and d.sorte = s.sorte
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
  perform 1 from public.invitations i where i.invite = p_de for update;
  v_comptee := exists (
    select 1 from public.invitations i where i.invite = p_de and i.compte_le is not null
  );
  if v_comptee then
    delete from public.invitations i where i.invite = p_vers and i.compte_le is null;
    v_neuf := true;
  end if;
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
  where n.sorte in ('arrive', 'compte')
    and n.autre = p_de
    and exists (
      select 1
      from public.nouvelles_ami d
      where d.joueur = n.joueur and d.sorte = n.sorte and d.autre = p_vers
    );
  v_recues := array(
    select a.numero from public.amities a
    where a.finie_le is null and (a.petit = p_de or a.grand = p_de)
  );
  update public.amities a
  set petit = least(p_vers, case when a.petit = p_de then a.grand else a.petit end),
    grand = greatest(p_vers, case when a.petit = p_de then a.grand else a.petit end),
    petit_vu_le = case
      when (a.petit = p_de) = (p_vers < case when a.petit = p_de then a.grand else a.petit end)
        then a.petit_vu_le
      else a.grand_vu_le
    end,
    grand_vu_le = case
      when (a.petit = p_de) = (p_vers < case when a.petit = p_de then a.grand else a.petit end)
        then a.grand_vu_le
      else a.petit_vu_le
    end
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

create or replace function public.fiche_ami (
  p_saison bigint,
  p_monde integer,
  p_autre uuid
) returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'nom', v.carte -> 'name',
    'portrait', v.carte -> 'portrait',
    'teinte', v.carte -> 'hue',
    'place', case when p.monde = p_monde then p.place end,
    'zone', case when p.monde = p_monde then v.carte -> 'zone' end
  )
  from (select p_autre as joueur) u
  left join public.places p on p.joueur = u.joueur and p.saison = p_saison
  left join public.vitrines v
    on v.saison = p.saison and v.monde = p.monde and v.place = p.place and v.joueur = p.joueur;
$$;

create or replace function public.lire_amis (
  p_saison bigint,
  p_joueur uuid,
  p_amis integer,
  p_nouvelles integer
) returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'code', c.code,
    'comptes', coalesce(c.comptes, 0),
    'payes', case when c.saison_payes >= p_saison then c.payes else 0 end,
    'coffres', coalesce(c.coffres_gagnes - c.coffres_pris, 0),
    'amis', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'numero', f.numero,
            'compte', case when i.invite is not null then i.compte_le is not null end,
            'compte_saison', i.compte_le >= s.debut,
            'hote', exists (
              select 1 from public.invitations h
              where h.invite = p_joueur and h.inviteur = f.autre
            )
          ) || public.fiche_ami(p_saison, m.monde, f.autre)
          order by f.numero
        ), '[]'::jsonb
      )
      from (
        select a.numero, case when a.petit = p_joueur then a.grand else a.petit end as autre
        from public.amities a
        where a.finie_le is null and (a.petit = p_joueur or a.grand = p_joueur)
        order by a.numero
        limit greatest(p_amis, 0)
      ) f
      left join public.invitations i on i.invite = f.autre and i.inviteur = p_joueur
      left join public.saisons s on s.id = p_saison
    ),
    'nouvelles', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object('numero', n.id, 'sorte', n.sorte, 'vue', n.vue_le is not null)
            || public.fiche_ami(p_saison, m.monde, n.autre)
          order by n.id desc
        ), '[]'::jsonb
      )
      from (
        select w.id, w.sorte, w.autre, w.vue_le
        from public.nouvelles_ami w
        where w.joueur = p_joueur
        order by w.id desc
        limit greatest(p_nouvelles, 0)
      ) n
    )
  )
  from public.etats_joueur e
  left join public.codes_ami c on c.joueur = e.joueur
  left join public.places m on m.joueur = e.joueur and m.saison = p_saison
  where e.joueur = p_joueur;
$$;

revoke all on function
  public.fiche_ami (bigint, integer, uuid),
  public.compter_amis (bigint, uuid, integer, integer, integer, integer, integer),
  public.lire_amis (bigint, uuid, integer, integer),
  public.accueillir_joueur (bigint, uuid, integer, integer, integer, text, integer[], integer[],
    integer, integer, integer, integer, integer, integer)
from public, anon, authenticated;
grant execute on function
  public.compter_amis (bigint, uuid, integer, integer, integer, integer, integer),
  public.lire_amis (bigint, uuid, integer, integer),
  public.accueillir_joueur (bigint, uuid, integer, integer, integer, text, integer[], integer[],
    integer, integer, integer, integer, integer, integer)
to service_role;
revoke all on function
  public.porter_la_partie (uuid, uuid, integer, integer, integer, integer)
from public, anon, authenticated, service_role;
