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
  public.fiche_ami (bigint, integer, uuid),
  public.compter_amis (bigint, uuid, integer, integer, integer, integer, integer),
  public.lire_amis (bigint, uuid, integer, integer)
from public, anon, authenticated;
grant execute on function
  public.compter_amis (bigint, uuid, integer, integer, integer, integer, integer),
  public.lire_amis (bigint, uuid, integer, integer)
to service_role;
