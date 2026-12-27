create table public.demandes_ami (
  de uuid not null references auth.users (id) on delete cascade,
  vers uuid not null references auth.users (id) on delete cascade,
  saison bigint not null references public.saisons (id) on delete cascade,
  cree_le timestamptz not null default now(),
  close_le timestamptz,
  primary key (de, vers, saison),
  check (de <> vers)
);

create index demandes_ami_recues on public.demandes_ami (vers, saison, cree_le desc);
create index demandes_ami_par_date on public.demandes_ami (cree_le);

alter table public.demandes_ami enable row level security;
revoke all on table public.demandes_ami from public, anon, authenticated;

alter table public.nouvelles_ami
  drop constraint nouvelles_ami_sorte_check,
  add constraint nouvelles_ami_sorte_check check (sorte in ('arrive', 'compte', 'fini', 'ami'));

create function public.ami_vise (
  p_joueur uuid,
  p_code text,
  p_saison bigint,
  p_place integer
) returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select c.joueur
  from public.codes_ami c
  where c.code = p_code and c.joueur <> p_joueur
  union all
  select l.joueur
  from public.places m
  join public.places l on l.saison = m.saison and l.monde = m.monde and l.place = p_place
  join public.etats_joueur e on e.joueur = l.joueur and e.saison = l.saison
  where m.joueur = p_joueur and m.saison = p_saison and l.joueur <> p_joueur;
$$;

create function public.verrouiller_amis (
  p_joueur uuid,
  p_code text,
  p_saison bigint,
  p_place integer
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_autre uuid;
  v_tenu uuid;
  v_un uuid;
begin
  v_autre := public.ami_vise(p_joueur, p_code, p_saison, p_place);
  while v_autre is not null loop
    v_tenu := v_autre;
    begin
      perform 1 from auth.users u
      where u.id in (p_joueur, v_tenu)
      order by u.id
      for key share of u;
      for v_un in select u.joueur from unnest(array[p_joueur, v_tenu]) u (joueur) order by 1 loop
        perform pg_advisory_xact_lock(27003, hashtext(v_un::text));
      end loop;
      v_autre := public.ami_vise(p_joueur, p_code, p_saison, p_place);
      if v_autre = v_tenu then
        return v_autre;
      end if;
      raise exception 'verrouiller_amis : le joueur visé a changé' using errcode = 'OA001';
    exception when sqlstate 'OA001' then null;
    end;
  end loop;
  return null;
end;
$$;

create function public.nombre_d_amis (p_joueur uuid) returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer
  from public.amities a
  where a.finie_le is null and (a.petit = p_joueur or a.grand = p_joueur);
$$;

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
  v_monde integer;
  v_place integer;
  v_place_hote integer;
  v_monde_hote integer;
  v_naissance text;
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

  v_inviteur := public.verrouiller_amis(p_joueur, p_code, null, null);
  if v_inviteur is null then
    return jsonb_build_object('place', v_place, 'naissance', null, 'hote', null);
  end if;

  insert into public.invitations (invite, inviteur, saison, naissance)
  values (p_joueur, v_inviteur, p_saison, v_naissance);
  if greatest(public.nombre_d_amis(p_joueur), public.nombre_d_amis(v_inviteur)) < p_amis then
    insert into public.amities (petit, grand)
    values (least(p_joueur, v_inviteur), greatest(p_joueur, v_inviteur));
  end if;
  return jsonb_build_object('place', v_place, 'naissance', v_naissance, 'hote', v_place_hote);
end;
$$;

create function public.sont_amis (p_un uuid, p_deux uuid) returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.amities a
    where a.petit = least(p_un, p_deux) and a.grand = greatest(p_un, p_deux)
      and a.finie_le is null
  );
$$;

create function public.demande_vivante (p_de uuid, p_vers uuid, p_saison bigint, p_jours integer)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.demandes_ami d
    where d.de = p_de and d.vers = p_vers and d.saison = p_saison
      and d.cree_le > now() - make_interval(days => p_jours)
  );
$$;

create function public.accepter_demande (p_de uuid, p_vers uuid, p_amis integer) returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.nombre_d_amis(p_vers) >= p_amis then
    return 'plein';
  end if;
  if public.nombre_d_amis(p_de) >= p_amis then
    return 'autre_plein';
  end if;
  delete from public.nouvelles_ami n
  where n.sorte in ('fini', 'ami')
    and ((n.joueur = p_de and n.autre = p_vers) or (n.joueur = p_vers and n.autre = p_de));
  insert into public.amities (petit, grand)
  values (least(p_de, p_vers), greatest(p_de, p_vers));
  insert into public.nouvelles_ami (joueur, sorte, autre) values (p_de, 'ami', p_vers);
  delete from public.demandes_ami d
  where (d.de = p_de and d.vers = p_vers) or (d.de = p_vers and d.vers = p_de);
  return 'ami';
end;
$$;

create function public.demander_ami (
  p_saison bigint,
  p_joueur uuid,
  p_place integer,
  p_palier integer,
  p_amis integer,
  p_demandes integer,
  p_jours integer
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_autre uuid;
  v_reponse text;
begin
  if p_saison is null or p_joueur is null or p_place is null
    or p_palier is null or p_palier not between 1 and 100
    or p_amis is null or p_amis not between 0 and 1000
    or p_demandes is null or p_demandes not between 1 and 1000
    or p_jours is null or p_jours not between 1 and 90 then
    raise exception 'demander_ami : paramètres hors bornes' using errcode = '22023';
  end if;

  perform 1 from public.saisons s where s.id = p_saison for key share;
  v_autre := public.verrouiller_amis(p_joueur, null, p_saison, p_place);
  if v_autre is null then
    v_reponse := 'personne';
  elsif public.sont_amis(p_joueur, v_autre) then
    v_reponse := 'ami';
  elsif public.demande_vivante(p_joueur, v_autre, p_saison, p_jours) then
    v_reponse := 'envoyee';
  elsif public.demande_vivante(v_autre, p_joueur, p_saison, p_jours) then
    v_reponse := public.accepter_demande(v_autre, p_joueur, p_amis);
    return jsonb_build_object('reponse', v_reponse, 'neuve', v_reponse = 'ami');
  elsif public.nombre_d_amis(p_joueur) >= p_amis then
    v_reponse := 'plein';
  elsif not exists (
    select 1 from public.etats_joueur e
    where e.joueur = v_autre and (e.etat ->> 'tier')::integer >= p_palier
  ) then
    v_reponse := 'jeune';
  elsif (
    select count(*) from public.demandes_ami d
    where d.de = p_joueur and d.cree_le > now() - make_interval(days => p_jours)
  ) + (
    select count(*) from public.amities a
    where a.finie_le is not null and a.cree_le > now() - make_interval(days => p_jours)
      and (a.petit = p_joueur or a.grand = p_joueur)
  ) >= p_demandes then
    v_reponse := 'limite';
  else
    insert into public.demandes_ami (de, vers, saison)
    values (p_joueur, v_autre, p_saison)
    on conflict (de, vers, saison) do update set cree_le = now(), close_le = null;
    return jsonb_build_object('reponse', 'envoyee', 'neuve', true);
  end if;
  return jsonb_build_object('reponse', v_reponse, 'neuve', false);
end;
$$;

create function public.repondre_ami (
  p_saison bigint,
  p_joueur uuid,
  p_place integer,
  p_accepte boolean,
  p_amis integer,
  p_jours integer
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_autre uuid;
  v_reponse text;
begin
  if p_saison is null or p_joueur is null or p_place is null or p_accepte is null
    or p_amis is null or p_amis not between 0 and 1000
    or p_jours is null or p_jours not between 1 and 90 then
    raise exception 'repondre_ami : paramètres hors bornes' using errcode = '22023';
  end if;

  v_autre := public.verrouiller_amis(p_joueur, null, p_saison, p_place);
  if v_autre is null then
    return jsonb_build_object('reponse', 'aucune', 'neuve', false);
  end if;
  if public.sont_amis(p_joueur, v_autre) then
    return jsonb_build_object('reponse', 'ami', 'neuve', false);
  end if;
  if not public.demande_vivante(v_autre, p_joueur, p_saison, p_jours) then
    return jsonb_build_object('reponse', 'aucune', 'neuve', false);
  end if;
  if p_accepte then
    v_reponse := public.accepter_demande(v_autre, p_joueur, p_amis);
    return jsonb_build_object('reponse', v_reponse, 'neuve', v_reponse = 'ami');
  end if;
  update public.demandes_ami d
  set close_le = now()
  where d.de = v_autre and d.vers = p_joueur and d.saison = p_saison and d.close_le is null;
  return jsonb_build_object('reponse', 'refusee', 'neuve', found);
end;
$$;

create function public.demandes_recues (
  p_saison bigint,
  p_joueur uuid,
  p_jours integer,
  p_limite integer
) returns table (de uuid, monde integer, cree_le timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select d.de, m.monde, d.cree_le
  from public.demandes_ami d
  join public.places m on m.joueur = d.vers and m.saison = d.saison
  join public.places l on l.joueur = d.de and l.saison = d.saison and l.monde = m.monde
  where d.vers = p_joueur and d.saison = p_saison and d.close_le is null
    and d.cree_le > now() - make_interval(days => p_jours)
  order by d.cree_le desc, d.de
  limit greatest(p_limite, 0);
$$;

create function public.demandes_ami_recues (
  p_saison bigint,
  p_joueur uuid,
  p_jours integer,
  p_limite integer
) returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer from public.demandes_recues(p_saison, p_joueur, p_jours, p_limite);
$$;

create function public.lire_demandes_ami (
  p_saison bigint,
  p_joueur uuid,
  p_jours integer,
  p_limite integer
) returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'recues', (
      select coalesce(
        jsonb_agg(public.fiche_ami(p_saison, r.monde, r.de) order by r.cree_le desc, r.de),
        '[]'::jsonb
      )
      from public.demandes_recues(p_saison, p_joueur, p_jours, p_limite) r
    ),
    'envoyees', (
      select coalesce(jsonb_agg(l.place order by l.place), '[]'::jsonb)
      from public.demandes_ami d
      join public.places m on m.joueur = d.de and m.saison = d.saison
      join public.places l on l.joueur = d.vers and l.saison = d.saison and l.monde = m.monde
      where d.de = p_joueur and d.saison = p_saison
        and d.cree_le > now() - make_interval(days => p_jours)
    )
  );
$$;

create function public.purger_demandes_ami (p_avant timestamptz, p_limite integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_effacees integer;
begin
  if p_avant is null or p_limite is null or p_limite not between 1 and 10000 then
    raise exception 'purger_demandes_ami : paramètres hors bornes' using errcode = '22023';
  end if;
  with vieilles as (
    select w.de, w.vers, w.saison
    from public.demandes_ami w
    where w.cree_le < p_avant
    order by w.cree_le
    limit p_limite
    for update skip locked
  )
  delete from public.demandes_ami d
  using vieilles v
  where d.de = v.de and d.vers = v.vers and d.saison = v.saison;
  get diagnostics v_effacees = row_count;
  return v_effacees;
end;
$$;

create function public.porter_sans_demandes (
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
  perform 1 from auth.users u
  where u.id = any (
    array[p_de, p_vers] || array(
      select case when a.petit = p_de then a.grand else a.petit end
      from public.amities a
      where a.petit = p_de or a.grand = p_de
    ) || array(select i.inviteur from public.invitations i where i.invite = p_de)
      || array(select d.vers from public.demandes_ami d where d.de in (p_de, p_vers))
      || array(select d.de from public.demandes_ami d where d.vers in (p_de, p_vers))
  )
  order by u.id
  for key share of u;
  if not public.porter_la_partie(p_de, p_vers, p_amis, p_payes, p_coffres, p_bonus) then
    return false;
  end if;
  delete from public.demandes_ami d where d.de in (p_de, p_vers) or d.vers in (p_de, p_vers);
  delete from public.nouvelles_ami n
  where n.sorte = 'ami' and (n.joueur = p_vers or n.autre = p_vers)
    and exists (
      select 1 from public.nouvelles_ami d
      where d.joueur = n.joueur and d.sorte = n.sorte and d.autre = n.autre and d.id < n.id
    );
  delete from public.nouvelles_ami n
  where n.sorte = 'fini' and (n.joueur = p_vers or n.autre = p_vers)
    and public.sont_amis(n.joueur, n.autre);
  return true;
end;
$$;

create or replace function public.voir_nouvelles_ami (
  p_joueur uuid,
  p_derniere bigint,
  p_sortes text[]
) returns void
language sql
security definer
set search_path = ''
as $$
  with neuves as (
    select w.id
    from public.nouvelles_ami w
    where w.joueur = p_joueur
      and w.vue_le is null
      and w.id <= p_derniere
      and w.sorte = any (p_sortes)
    for update skip locked
  )
  update public.nouvelles_ami n
  set vue_le = now()
  from neuves v
  where n.id = v.id;
$$;

create or replace function public.transferer (p_de uuid, p_vers uuid) returns boolean
language sql
security definer
set search_path = ''
as $$
  select public.porter_sans_demandes(p_de, p_vers, null, null, null, null);
$$;

create or replace function public.reprendre_partie (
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
  return public.porter_sans_demandes(p_de, p_vers, p_amis, p_payes, p_coffres, p_bonus);
end;
$$;

revoke all on function
  public.ami_vise (uuid, text, bigint, integer),
  public.verrouiller_amis (uuid, text, bigint, integer),
  public.nombre_d_amis (uuid),
  public.sont_amis (uuid, uuid),
  public.demande_vivante (uuid, uuid, bigint, integer),
  public.accepter_demande (uuid, uuid, integer),
  public.demandes_recues (bigint, uuid, integer, integer),
  public.porter_sans_demandes (uuid, uuid, integer, integer, integer, integer)
from public, anon, authenticated, service_role;
revoke all on function
  public.prendre_place_ami (
    bigint, uuid, integer, integer, integer, text, integer[], integer[]
  ),
  public.demander_ami (bigint, uuid, integer, integer, integer, integer, integer),
  public.repondre_ami (bigint, uuid, integer, boolean, integer, integer),
  public.demandes_ami_recues (bigint, uuid, integer, integer),
  public.lire_demandes_ami (bigint, uuid, integer, integer),
  public.purger_demandes_ami (timestamptz, integer),
  public.voir_nouvelles_ami (uuid, bigint, text[]),
  public.transferer (uuid, uuid),
  public.reprendre_partie (uuid, uuid, integer, integer, integer, integer)
from public, anon, authenticated;
grant execute on function
  public.prendre_place_ami (
    bigint, uuid, integer, integer, integer, text, integer[], integer[]
  ),
  public.demander_ami (bigint, uuid, integer, integer, integer, integer, integer),
  public.repondre_ami (bigint, uuid, integer, boolean, integer, integer),
  public.demandes_ami_recues (bigint, uuid, integer, integer),
  public.lire_demandes_ami (bigint, uuid, integer, integer),
  public.purger_demandes_ami (timestamptz, integer),
  public.voir_nouvelles_ami (uuid, bigint, text[]),
  public.transferer (uuid, uuid),
  public.reprendre_partie (uuid, uuid, integer, integer, integer, integer)
to service_role;
