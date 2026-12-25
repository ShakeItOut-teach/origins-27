create table public.codes_ami (
  joueur uuid primary key references auth.users (id) on delete cascade,
  code text not null unique check (code ~ '^[A-HJKMNP-Z2-9]{6}$')
);

create table public.invitations (
  invite uuid primary key references auth.users (id) on delete cascade,
  inviteur uuid not null references auth.users (id) on delete cascade,
  saison bigint not null references public.saisons (id) on delete cascade,
  naissance text not null check (naissance in ('ocean', 'invite', 'plein', 'ailleurs')),
  cree_le timestamptz not null default now(),
  check (invite <> inviteur)
);

create index invitations_par_inviteur on public.invitations (inviteur);

create table public.amities (
  numero bigint generated always as identity primary key,
  petit uuid not null references auth.users (id) on delete cascade,
  grand uuid not null references auth.users (id) on delete cascade,
  cree_le timestamptz not null default now(),
  finie_le timestamptz,
  check (petit < grand)
);

create unique index amities_en_cours on public.amities (petit, grand) where finie_le is null;
create index amities_par_petit on public.amities (petit);
create index amities_par_grand on public.amities (grand);
create index amities_finies on public.amities (finie_le) where finie_le is not null;

alter table public.codes_ami enable row level security;
alter table public.invitations enable row level security;
alter table public.amities enable row level security;
revoke all on table public.codes_ami, public.invitations, public.amities
  from public, anon, authenticated;

create function public.lire_hote_ami (p_saison bigint, p_joueur uuid, p_code text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('monde', p.monde, 'place', p.place)
  from public.codes_ami c
  left join public.places p on p.joueur = c.joueur and p.saison = p_saison
  where c.code = p_code and c.joueur <> p_joueur;
$$;

create function public.prendre_place_ami (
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
    select c.joueur into v_inviteur
    from public.codes_ami c
    where c.code = p_code and c.joueur <> p_joueur;
  end if;
  if v_inviteur is null then
    v_place := public.prendre_place(p_saison, p_joueur, p_taille);
    return jsonb_build_object('place', v_place, 'naissance', null, 'hote', null);
  end if;

  select p.monde, p.place into v_monde_hote, v_place_hote
  from public.places p
  where p.joueur = v_inviteur and p.saison = p_saison;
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

  for v_un in select u.joueur from unnest(array[p_joueur, v_inviteur]) u (joueur) order by 1 loop
    perform pg_advisory_xact_lock(27003, hashtext(v_un::text));
  end loop;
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

create function public.effacer_voix_de_la_place () returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.votes_chef v
  where v.saison = new.saison and v.monde = new.monde and v.candidat = new.place;
  return null;
end;
$$;

create trigger places_sans_voix
after insert or update of saison, monde, place on public.places
for each row execute function public.effacer_voix_de_la_place();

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
    and v.place = (p_attaque ->> 'defenderSlot')::integer
    and not exists (
      select 1 from public.places p
      where p.joueur = v.joueur
        and p.saison = p_saison
        and floor(extract(epoch from p.pris_le) * 1000) > (p_attaque ->> 'startedAt')::bigint
    );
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

create or replace function public.effacer_saisons_finies (p_debut_avant timestamptz, p_limite integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_parties integer;
  v_mondes integer;
  v_lignes integer;
  v_lignees integer;
  v_amities integer;
begin
  if p_debut_avant is null or p_limite is null or p_limite not between 1 and 10000 then
    raise exception 'effacer_saisons_finies : paramètres hors bornes';
  end if;

  with vieilles as (
    select f.saison, f.joueur
    from public.fins_de_saison f
    where f.saison in (select s.id from public.saisons s where s.debut < p_debut_avant)
    order by f.saison, f.joueur
    limit p_limite
    for update skip locked
  )
  delete from public.fins_de_saison f
  using vieilles v
  where f.saison = v.saison and f.joueur = v.joueur;
  get diagnostics v_parties = row_count;

  with vides as (
    select c.saison, c.monde
    from public.clotures_monde c
    where c.saison in (select s.id from public.saisons s where s.debut < p_debut_avant)
      and not exists (select 1 from public.fins_de_saison f where f.saison = c.saison)
    order by c.saison, c.monde
    limit p_limite
  )
  delete from public.clotures_monde c
  using vides v
  where c.saison = v.saison and c.monde = v.monde;
  get diagnostics v_mondes = row_count;

  with vieilles as (
    select l.saison, l.sorte, l.cle
    from public.podium_lignes l
    where l.saison in (select s.id from public.saisons s where s.debut < p_debut_avant)
    order by l.saison, l.sorte, l.cle
    limit p_limite
    for update skip locked
  )
  delete from public.podium_lignes l
  using vieilles v
  where l.saison = v.saison and l.sorte = v.sorte and l.cle = v.cle;
  get diagnostics v_lignes = row_count;

  with vieilles as (
    select g.saison, g.lignee
    from public.podium_lignees g
    where g.saison in (select s.id from public.saisons s where s.debut < p_debut_avant)
    order by g.saison, g.lignee
    limit p_limite
    for update skip locked
  )
  delete from public.podium_lignees g
  using vieilles v
  where g.saison = v.saison and g.lignee = v.lignee;
  get diagnostics v_lignees = row_count;

  with vieilles as (
    select a.numero
    from public.amities a
    where a.finie_le < p_debut_avant
    order by a.finie_le, a.numero
    limit p_limite
    for update skip locked
  )
  delete from public.amities a
  using vieilles v
  where a.numero = v.numero;
  get diagnostics v_amities = row_count;

  return v_parties + v_mondes + v_lignes + v_lignees + v_amities;
end;
$$;

revoke all on function
  public.lire_hote_ami (bigint, uuid, text),
  public.prendre_place_ami (
    bigint, uuid, integer, integer, integer, text, integer[], integer[]
  ),
  public.effacer_voix_de_la_place (),
  public.effacer_saisons_finies (timestamptz, integer)
from public, anon, authenticated;
grant execute on function
  public.lire_hote_ami (bigint, uuid, text),
  public.prendre_place_ami (
    bigint, uuid, integer, integer, integer, text, integer[], integer[]
  ),
  public.effacer_saisons_finies (timestamptz, integer)
to service_role;
