create table public.nouvelles_ami (
  id bigint generated always as identity primary key,
  joueur uuid not null references auth.users (id) on delete cascade,
  sorte text not null check (sorte in ('arrive', 'fini')),
  autre uuid not null references auth.users (id) on delete cascade,
  cree_le timestamptz not null default now(),
  vue_le timestamptz,
  check (joueur <> autre)
);

create index nouvelles_ami_par_joueur on public.nouvelles_ami (joueur, id);
create index nouvelles_ami_par_autre on public.nouvelles_ami (autre);
create index nouvelles_ami_par_date on public.nouvelles_ami (cree_le, id);

alter table public.nouvelles_ami enable row level security;
revoke all on table public.nouvelles_ami from public, anon, authenticated;

create function public.annoncer_invite () returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.nouvelles_ami (joueur, sorte, autre)
  values (new.inviteur, 'arrive', new.invite);
  return null;
end;
$$;

create trigger invitations_annoncees
after insert on public.invitations
for each row execute function public.annoncer_invite();

create function public.donner_code_ami (p_joueur uuid, p_codes text[]) returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_essai text;
  v_code text;
begin
  if p_joueur is null or p_codes is null or cardinality(p_codes) not between 1 and 20 then
    raise exception 'donner_code_ami : paramètres hors bornes' using errcode = '22023';
  end if;
  foreach v_essai in array p_codes loop
    insert into public.codes_ami (joueur, code)
    select e.joueur, v_essai from public.etats_joueur e where e.joueur = p_joueur
    on conflict do nothing;
    select c.code into v_code from public.codes_ami c where c.joueur = p_joueur;
    exit when v_code is not null;
  end loop;
  return v_code;
end;
$$;

create function public.fiche_ami (p_saison bigint, p_monde integer, p_autre uuid) returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'nom', v.carte -> 'name',
    'portrait', v.carte -> 'portrait',
    'place', case when p.monde = p_monde then p.place end,
    'zone', case when p.monde = p_monde then v.carte -> 'zone' end
  )
  from (select p_autre as joueur) u
  left join public.places p on p.joueur = u.joueur and p.saison = p_saison
  left join public.vitrines v
    on v.saison = p.saison and v.monde = p.monde and v.place = p.place and v.joueur = p.joueur;
$$;

create function public.lire_amis (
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
    'palier', e.etat -> 'tier',
    'code', (select c.code from public.codes_ami c where c.joueur = e.joueur),
    'amis', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object('numero', f.numero) || public.fiche_ami(p_saison, m.monde, f.autre)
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
  left join public.places m on m.joueur = e.joueur and m.saison = p_saison
  where e.joueur = p_joueur;
$$;

create function public.regarder_code_ami (p_saison bigint, p_code text) returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select public.fiche_ami(p_saison, null, c.joueur)
  from public.codes_ami c
  where c.code = p_code;
$$;

create function public.finir_ami (p_joueur uuid, p_numero bigint, p_palier integer) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_autre uuid;
begin
  if not exists (select 1 from public.etats_joueur e
      where e.joueur = p_joueur and coalesce((e.etat ->> 'tier')::integer, 0) >= p_palier) then
    return false;
  end if;
  perform 1 from auth.users u
  where u.id in (
    select unnest(array[a.petit, a.grand]) from public.amities a
    where a.numero = p_numero
      and a.finie_le is null
      and (a.petit = p_joueur or a.grand = p_joueur)
  )
  order by u.id
  for key share of u;
  update public.amities a
  set finie_le = now()
  where a.numero = p_numero
    and a.finie_le is null
    and (a.petit = p_joueur or a.grand = p_joueur)
  returning case when a.petit = p_joueur then a.grand else a.petit end into v_autre;
  if v_autre is null then
    return false;
  end if;
  insert into public.nouvelles_ami (joueur, sorte, autre) values (v_autre, 'fini', p_joueur);
  return true;
end;
$$;

create function public.voir_nouvelles_ami (p_joueur uuid, p_derniere bigint, p_palier integer)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.nouvelles_ami n
  set vue_le = now()
  where n.joueur = p_joueur
    and n.vue_le is null
    and n.id <= p_derniere
    and exists (select 1 from public.etats_joueur e
      where e.joueur = p_joueur and coalesce((e.etat ->> 'tier')::integer, 0) >= p_palier);
$$;

create function public.purger_nouvelles_ami (p_avant timestamptz, p_limite integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_effacees integer;
begin
  if p_avant is null or p_limite is null or p_limite not between 1 and 10000 then
    raise exception 'purger_nouvelles_ami : paramètres hors bornes' using errcode = '22023';
  end if;
  with vieilles as (
    select w.id
    from public.nouvelles_ami w
    where w.cree_le < p_avant
    order by w.cree_le, w.id
    limit p_limite
    for update skip locked
  )
  delete from public.nouvelles_ami n
  using vieilles v
  where n.id = v.id;
  get diagnostics v_effacees = row_count;
  return v_effacees;
end;
$$;

revoke all on function
  public.annoncer_invite (),
  public.donner_code_ami (uuid, text[]),
  public.fiche_ami (bigint, integer, uuid),
  public.lire_amis (bigint, uuid, integer, integer),
  public.regarder_code_ami (bigint, text),
  public.finir_ami (uuid, bigint, integer),
  public.voir_nouvelles_ami (uuid, bigint, integer),
  public.purger_nouvelles_ami (timestamptz, integer)
from public, anon, authenticated;
grant execute on function
  public.donner_code_ami (uuid, text[]),
  public.lire_amis (bigint, uuid, integer, integer),
  public.regarder_code_ami (bigint, text),
  public.finir_ami (uuid, bigint, integer),
  public.voir_nouvelles_ami (uuid, bigint, integer),
  public.purger_nouvelles_ami (timestamptz, integer)
to service_role;
