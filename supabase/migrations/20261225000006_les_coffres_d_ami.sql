alter table public.codes_ami
  add column comptes integer not null default 0 check (comptes >= 0),
  add column payes integer not null default 0 check (payes >= 0),
  add column saison_payes bigint,
  add column coffres_gagnes integer not null default 0,
  add column coffres_pris integer not null default 0,
  add column bonus_gagne_le timestamptz,
  add constraint codes_ami_coffres_pris check (coffres_pris between 0 and coffres_gagnes);

alter table public.invitations add column compte_le timestamptz;

create index invitations_en_attente on public.invitations (inviteur, cree_le, invite)
where compte_le is null;

create function public.compter_amis (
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
  if v_amis = 0 then
    return null;
  end if;

  v_avant := case when p_saison > coalesce(v_code.saison_payes, 0) then 0 else v_code.payes end;
  v_payes := greatest(v_avant, least(v_avant + v_amis, p_payes));
  v_dixieme := v_code.bonus_gagne_le is null and v_code.comptes + v_amis >= p_dixieme;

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

create function public.accueillir_joueur (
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
  );
  return v_arrivee || jsonb_build_object('compte', v_compte);
end;
$$;

create function public.coffres_ami (p_joueur uuid) returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select c.coffres_gagnes - c.coffres_pris from public.codes_ami c where c.joueur = p_joueur), 0
  );
$$;

create function public.enregistrer_coffres_ami (
  p_joueur uuid,
  p_saison bigint,
  p_version_attendue integer,
  p_etat jsonb,
  p_ordre uuid,
  p_resultat jsonb,
  p_coffres integer
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_coffres is null or p_coffres < 1 or p_ordre is null then
    raise exception 'enregistrer_coffres_ami : paramètres hors bornes' using errcode = '22023';
  end if;
  perform 1 from auth.users u where u.id = p_joueur for key share of u;
  perform 1 from public.etats_joueur e
  where e.joueur = p_joueur and e.version = p_version_attendue
  for update;
  if not found then
    return false;
  end if;
  perform 1 from public.codes_ami c
  where c.joueur = p_joueur and c.coffres_gagnes - c.coffres_pris >= p_coffres
  for update;
  if not found then
    return false;
  end if;
  if not public.enregistrer(
    p_joueur, p_saison, p_version_attendue, p_etat, p_ordre, p_resultat
  ) then
    return false;
  end if;
  update public.codes_ami c
  set coffres_pris = c.coffres_pris + p_coffres
  where c.joueur = p_joueur;
  return true;
end;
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
    'coffres', coalesce(c.coffres_gagnes - c.coffres_pris, 0),
    'amis', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'numero', f.numero,
            'compte', (
              select i.compte_le is not null
              from public.invitations i
              where i.invite = f.autre and i.inviteur = p_joueur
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
  public.compter_amis (bigint, uuid, integer, integer, integer, integer, integer),
  public.accueillir_joueur (
    bigint, uuid, integer, integer, integer, text, integer[], integer[],
    integer, integer, integer, integer, integer, integer
  ),
  public.coffres_ami (uuid),
  public.enregistrer_coffres_ami (uuid, bigint, integer, jsonb, uuid, jsonb, integer),
  public.lire_amis (bigint, uuid, integer, integer)
from public, anon, authenticated;
grant execute on function
  public.compter_amis (bigint, uuid, integer, integer, integer, integer, integer),
  public.accueillir_joueur (
    bigint, uuid, integer, integer, integer, text, integer[], integer[],
    integer, integer, integer, integer, integer, integer
  ),
  public.coffres_ami (uuid),
  public.enregistrer_coffres_ami (uuid, bigint, integer, jsonb, uuid, jsonb, integer),
  public.lire_amis (bigint, uuid, integer, integer)
to service_role;
