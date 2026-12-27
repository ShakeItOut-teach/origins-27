create table public.noms (
  joueur uuid primary key references auth.users (id) on delete cascade,
  nom text not null check (char_length(nom) between 1 and 40),
  forme text not null check (forme ~ '^[a-z0-9]{1,80}$'),
  choisi_le timestamptz not null default now(),
  revoir_le timestamptz not null default now()
);
create unique index noms_par_forme on public.noms (forme);
create index noms_a_revoir on public.noms (revoir_le, joueur);

create table public.noms_precedents (
  joueur uuid not null references auth.users (id) on delete cascade,
  forme text not null check (forme ~ '^[a-z0-9]{1,80}$'),
  nom text not null check (char_length(nom) between 1 and 40),
  quitte_le timestamptz not null default now(),
  primary key (joueur, forme)
);
create index noms_precedents_par_forme on public.noms_precedents (forme, quitte_le);
create index noms_precedents_par_date on public.noms_precedents (quitte_le, joueur, forme);

create table public.palmares_apex (
  saison bigint not null,
  monde integer not null,
  rang integer not null check (rang >= 1),
  joueur uuid not null references auth.users (id) on delete cascade,
  primary key (saison, monde, rang),
  foreign key (saison, monde) references public.palmares (saison, monde) on delete cascade
);
create index palmares_apex_par_joueur on public.palmares_apex (joueur);

alter table public.noms enable row level security;
alter table public.noms_precedents enable row level security;
alter table public.palmares_apex enable row level security;
revoke all on table public.noms, public.noms_precedents, public.palmares_apex
  from public, anon, authenticated;

create function public.avec_nom (p_carte jsonb, p_nom text) returns jsonb
language sql
immutable
set search_path = ''
as $$
  select case
    when p_carte ->> 'name' is null then p_carte
    when p_nom is null then
      (p_carte - 'species')
        || jsonb_build_object('name', coalesce(p_carte ->> 'species', p_carte ->> 'name'))
    else p_carte || jsonb_build_object(
      'name', p_nom, 'species', coalesce(p_carte ->> 'species', p_carte ->> 'name')
    )
  end;
$$;

create function public.nommer_vitrine () returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.carte := public.avec_nom(
    new.carte, (select n.nom from public.noms n where n.joueur = new.joueur)
  );
  return new;
end;
$$;

create trigger vitrines_nommer
before insert or update of joueur, carte on public.vitrines
for each row execute function public.nommer_vitrine ();

create function public.lire_nom (p_joueur uuid) returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'nom', n.nom,
    'choisi_le', floor(extract(epoch from n.choisi_le) * 1000)::bigint
  )
  from public.noms n
  where n.joueur = p_joueur;
$$;

create function public.choisir_nom (
  p_saison bigint,
  p_joueur uuid,
  p_nom text,
  p_forme text,
  p_jours_changement integer,
  p_jours_garde integer,
  p_precedents integer
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_porte public.noms%rowtype;
  v_premier boolean;
  v_neuf boolean := false;
  v_reponse text;
begin
  if p_saison is null or p_joueur is null or p_nom is null or p_forme is null
    or p_jours_changement is null or p_jours_changement not between 1 and 400
    or p_jours_garde is null or p_jours_garde not between 1 and 400
    or p_precedents is null or p_precedents not between 1 and 10 then
    raise exception 'choisir_nom : paramètres hors bornes' using errcode = '22023';
  end if;

  perform 1 from auth.users u where u.id = p_joueur for key share;
  if not found then
    return null;
  end if;
  perform pg_advisory_xact_lock(27004, hashtext(p_joueur::text));
  select n.* into v_porte from public.noms n where n.joueur = p_joueur for update;
  v_premier := not found;

  if v_porte.nom = p_nom then
    v_reponse := 'fait';
  elsif exists (
    select 1 from public.sanctions s
    where s.joueur = p_joueur and s.saison = p_saison and s.etat = 'en_cours'
  ) then
    v_reponse := 'sanction';
  elsif v_porte.choisi_le > now() - make_interval(days => p_jours_changement) then
    v_reponse := 'trop_tot';
  elsif exists (
    select 1 from public.noms n where n.forme = p_forme and n.joueur <> p_joueur
  ) or exists (
    select 1 from public.noms_precedents d
    where d.forme = p_forme
      and d.joueur <> p_joueur
      and d.quitte_le > now() - make_interval(days => p_jours_garde)
  ) then
    v_reponse := 'pris';
  else
    begin
      insert into public.noms (joueur, nom, forme) values (p_joueur, p_nom, p_forme)
      on conflict (joueur) do update
        set nom = excluded.nom, forme = excluded.forme, choisi_le = excluded.choisi_le;
      v_reponse := 'fait';
      v_neuf := true;
    exception when unique_violation then
      v_reponse := 'pris';
    end;
  end if;

  if v_neuf then
    delete from public.noms_precedents d where d.joueur = p_joueur and d.forme = p_forme;
    if v_porte.forme <> p_forme then
      insert into public.noms_precedents (joueur, forme, nom)
      values (p_joueur, v_porte.forme, v_porte.nom);
      delete from public.noms_precedents d
      where d.joueur = p_joueur
        and d.forme not in (
          select g.forme
          from public.noms_precedents g
          where g.joueur = p_joueur
          order by g.quitte_le desc, g.forme
          limit p_precedents
        );
    end if;
    update public.vitrines v set carte = v.carte where v.joueur = p_joueur;
  end if;

  return jsonb_build_object(
    'reponse', v_reponse,
    'neuf', v_neuf,
    'premier', v_neuf and v_premier,
    'nom', null,
    'choisi_le', null
  ) || coalesce(public.lire_nom(p_joueur), '{}'::jsonb);
end;
$$;

create function public.purger_noms (
  p_jours_visiteur integer,
  p_jours_precedents integer,
  p_limite integer
) returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_liberes integer;
  v_oublies integer;
begin
  if p_jours_visiteur is null or p_jours_visiteur not between 1 and 400
    or p_jours_precedents is null or p_jours_precedents not between 1 and 400
    or p_limite is null or p_limite not between 1 and 1000 then
    raise exception 'purger_noms : paramètres hors bornes' using errcode = '22023';
  end if;

  with lot as (
    select n.joueur, n.choisi_le
    from public.noms n
    where n.revoir_le <= now()
    order by n.revoir_le, n.joueur
    limit p_limite
    for update skip locked
  ),
  suite as (
    select l.joueur,
      case
        when u.is_anonymous then make_interval(days => p_jours_visiteur) + greatest(
          l.choisi_le,
          (
            select p.derniere from public.presences p
            where p.joueur = l.joueur
            order by p.jour desc
            limit 1
          )
        )
        else make_interval(days => p_jours_visiteur) + now()
      end as revoir_le
    from lot l
    join auth.users u on u.id = l.joueur
  ),
  gardes as (
    update public.noms n
    set revoir_le = s.revoir_le
    from suite s
    where n.joueur = s.joueur and s.revoir_le > now()
  ),
  liberes as (
    delete from public.noms n
    using suite s
    where n.joueur = s.joueur and s.revoir_le <= now()
    returning n.joueur
  )
  select count(*) into v_liberes from liberes;

  with vieux as (
    select d.joueur, d.forme
    from public.noms_precedents d
    where d.quitte_le < now() - make_interval(days => p_jours_precedents)
    order by d.quitte_le, d.joueur, d.forme
    limit p_limite
    for update skip locked
  )
  delete from public.noms_precedents d
  using vieux v
  where d.joueur = v.joueur and d.forme = v.forme;
  get diagnostics v_oublies = row_count;

  return v_liberes + v_oublies;
end;
$$;

create function public.porter_le_nom (p_de uuid, p_vers uuid) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.noms n where n.joueur = p_vers) then
    delete from public.noms n where n.joueur = p_de;
    delete from public.noms_precedents d where d.joueur = p_de;
  else
    update public.noms n set joueur = p_vers where n.joueur = p_de;
    delete from public.noms_precedents d
    where d.joueur = p_vers
      and exists (
        select 1 from public.noms_precedents g where g.joueur = p_de and g.forme = d.forme
      );
    update public.noms_precedents d set joueur = p_vers where d.joueur = p_de;
  end if;
  update public.palmares_apex a set joueur = p_vers where a.joueur = p_de;
  update public.vitrines v set joueur = p_vers where v.joueur in (p_de, p_vers);
end;
$$;

create or replace function public.porter_sans_demandes (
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
  v_un uuid;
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
  for v_un in select u.joueur from unnest(array[p_de, p_vers]) u (joueur) order by 1 loop
    perform pg_advisory_xact_lock(27004, hashtext(v_un::text));
  end loop;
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
  perform public.porter_le_nom(p_de, p_vers);
  return true;
end;
$$;

create or replace function public.purger_visiteurs (p_cree_avant timestamptz, p_limite integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_depuis timestamptz;
  v_dernier uuid;
  v_lot uuid[];
  v_vides uuid[];
  v_rien_ailleurs text;
  v_effaces integer;
begin
  if p_cree_avant is null or p_limite is null or p_limite not between 1 and 10000 then
    raise exception 'purger_visiteurs : paramètres hors bornes' using errcode = '22023';
  end if;

  select p.depuis, p.dernier into v_depuis, v_dernier
  from public.passage_visiteurs p
  where p.seul
  for update skip locked;
  if not found then
    return 0;
  end if;

  v_lot := array(
    select u.id from auth.users u where u.id > v_dernier order by u.id limit p_limite
  );
  update public.passage_visiteurs p
  set dernier = case
    when cardinality(v_lot) < p_limite then '00000000-0000-0000-0000-000000000000'::uuid
    else v_lot[p_limite]
  end
  where p.seul;

  v_vides := array(
    select u.id
    from auth.users u
    where u.id = any (v_lot)
      and u.is_anonymous
      and u.created_at >= v_depuis
      and u.created_at < least(p_cree_avant, now() - interval '30 days')
      and coalesce(u.email, '') = ''
      and coalesce(u.email_change, '') = ''
      and coalesce(u.phone, '') = ''
      and coalesce(u.phone_change, '') = ''
      and not exists (select 1 from auth.identities i where i.user_id = u.id)
      and not exists (select 1 from public.comptes_ayant_joue j where j.joueur = u.id)
    order by u.id
    for update of u skip locked
  );
  if cardinality(v_vides) = 0 then
    return 0;
  end if;

  delete from public.debits d
  where d.joueur = any (v_vides)
    and d.debut < (
      extract(epoch from least(p_cree_avant, now() - interval '30 days')) * 1000
    )::bigint;

  select string_agg(
    format(' and not exists (select 1 from %I.%I t where t.%I = u.id)',
      n.nspname, r.relname, a.attname),
    '' order by n.nspname, r.relname, a.attname
  ) into v_rien_ailleurs
  from pg_catalog.pg_constraint c
  join pg_catalog.pg_class r on r.oid = c.conrelid
  join pg_catalog.pg_namespace n on n.oid = r.relnamespace
  join pg_catalog.pg_attribute a on a.attrelid = c.conrelid and a.attnum = any (c.conkey)
  where c.contype = 'f' and c.confrelid = 'auth.users'::regclass and n.nspname <> 'auth';

  execute 'delete from auth.users u where u.id = any ($1)' || v_rien_ailleurs using v_vides;
  get diagnostics v_effaces = row_count;
  return v_effaces;
end;
$$;

create function public.lier_palmares () returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.palmares_apex (saison, monde, rang, joueur)
  select new.saison, new.monde, (r.value ->> 'rank')::integer, u.id
  from public.clotures_monde c
  cross join lateral jsonb_array_elements(c.tournoi -> 'standings') r
  join public.fins_de_saison f
    on f.saison = new.saison
    and f.monde = new.monde
    and f.place = (r.value ->> 'slot')::integer
  join auth.users u on u.id = f.joueur
  where c.saison = new.saison
    and c.monde = new.monde
    and r.value -> 'human' = 'true'::jsonb
    and (
      r.value -> 'rank' = new.entree #> '{champion,rank}'
      or r.value -> 'rank' in (
        select m.value -> 'rank'
        from jsonb_path_query(new.entree, '$.winner.members[*]') m (value)
      )
    )
  order by u.id
  for key share of u skip locked
  on conflict do nothing;
  return null;
end;
$$;

create trigger palmares_lier
after insert on public.palmares
for each row execute function public.lier_palmares ();

create function public.palmares_nomme (p_saison bigint, p_monde integer, p_entree jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_noms jsonb;
begin
  select jsonb_object_agg(l.rang::text, l.nom) into v_noms
  from (
    select a.rang, (select n.nom from public.noms n where n.joueur = a.joueur) as nom
    from public.palmares_apex a
    where a.saison = p_saison and a.monde = p_monde
    order by a.rang
    limit 10000
  ) l
  where l.nom is not null;
  if v_noms is null then
    return p_entree;
  end if;
  return p_entree
    || jsonb_build_object('champion', public.avec_nom(
      p_entree -> 'champion', v_noms ->> (p_entree #>> '{champion,rank}')
    ))
    || case when jsonb_typeof(p_entree #> '{winner,members}') = 'array' then
      jsonb_build_object('winner', (p_entree -> 'winner') || jsonb_build_object('members', (
        select coalesce(
          jsonb_agg(public.avec_nom(m.value, v_noms ->> (m.value ->> 'rank')) order by m.n),
          '[]'::jsonb
        )
        from jsonb_array_elements(p_entree #> '{winner,members}') with ordinality m (value, n)
      )))
      else '{}'::jsonb
    end;
end;
$$;

create or replace function public.lire_palmares (p_limite integer, p_membres integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_lignes jsonb;
begin
  if p_limite is null or p_limite not between 1 and 100
    or p_membres is null or p_membres not between 1 and 50 then
    raise exception 'lire_palmares : paramètres hors bornes';
  end if;

  select coalesce(jsonb_agg(public.palmares_nomme(p.saison, p.monde, jsonb_build_object(
      'seasonStart', (extract(epoch from s.debut) * 1000)::bigint,
      'world', p.monde,
      'winner', case when jsonb_typeof(p.entree -> 'winner') = 'object' then jsonb_build_object(
          'banner', p.entree #> '{winner,banner}',
          'points', p.entree #> '{winner,points}',
          'apexes', jsonb_array_length(p.entree #> '{winner,members}'),
          'members', (
            select coalesce(jsonb_agg(m.value order by m.n), '[]'::jsonb)
            from jsonb_array_elements(p.entree #> '{winner,members}') with ordinality as m(value, n)
            where m.n <= p_membres
          )
        ) end,
      'champion', p.entree -> 'champion'
    )) order by p.saison desc, p.monde), '[]'::jsonb)
  into v_lignes
  from (
    select x.saison, x.monde, x.entree from public.palmares x
    order by x.saison desc, x.monde
    limit p_limite
  ) p
  join public.saisons s on s.id = p.saison;

  return v_lignes;
end;
$$;

create function public.nom_a_la_fin (p_saison bigint, p_monde integer, p_place integer)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select n.nom
  from public.fins_de_saison f
  join public.noms n on n.joueur = f.joueur
  where f.saison = p_saison and f.monde = p_monde and f.place = p_place
  limit 1;
$$;

create function public.podium_nomme (p_saison bigint, p_podium jsonb) returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select p_podium || jsonb_build_object(
    'joueurs', (
      select coalesce(jsonb_agg(
        j.value || jsonb_build_object('resultat', public.avec_nom(
          j.value -> 'resultat',
          public.nom_a_la_fin(
            p_saison, (j.value ->> 'monde')::integer, (j.value #>> '{resultat,slot}')::integer
          )
        ))
        order by j.n
      ), '[]'::jsonb)
      from jsonb_array_elements(p_podium -> 'joueurs') with ordinality j (value, n)
    ),
    'lignes', (
      select coalesce(jsonb_agg(
        case when jsonb_typeof(l.value #> '{entree,result}') = 'object' then
          jsonb_set(l.value, '{entree,result}', public.avec_nom(
            l.value #> '{entree,result}',
            public.nom_a_la_fin(
              p_saison,
              (l.value #>> '{entree,world}')::integer,
              (l.value #>> '{entree,result,slot}')::integer
            )
          ))
          else l.value
        end
        order by l.n
      ), '[]'::jsonb)
      from jsonb_array_elements(p_podium -> 'lignes') with ordinality l (value, n)
    )
  );
$$;

create or replace function public.lire_podium (p_saison bigint, p_joueur uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'podium', (
      select public.podium_nomme(p_saison, p.podium)
      from public.podiums p
      where p.saison = p_saison
    ),
    'joueur', (
      select jsonb_build_object(
        'monde', f.monde,
        'rangMonde', f.rang_monde,
        'rangSaison', f.rang_saison,
        'resultat', public.avec_nom(
          f.resultat, (select n.nom from public.noms n where n.joueur = p_joueur)
        )
      )
      from public.fins_de_saison f
      where f.saison = p_saison and f.joueur = p_joueur and f.cle is not null
    )
  );
$$;

create or replace function public.lire_tournoi (
  p_saison bigint,
  p_joueur uuid,
  p_taille_monde integer
) returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_monde integer;
  v_place integer;
  v_entree jsonb;
  v_classement jsonb;
  v_noms jsonb;
  v_entrees jsonb := '[]'::jsonb;
begin
  if p_taille_monde is null or p_taille_monde not between 1 and 10000 then
    raise exception 'lire_tournoi : paramètres hors bornes';
  end if;

  select f.monde, f.place, f.tournoi into v_monde, v_place, v_entree
  from public.fins_de_saison f
  where f.saison = p_saison and f.joueur = p_joueur;
  if not found then
    return null;
  end if;

  select c.tournoi into v_classement
  from public.clotures_monde c
  where c.saison = p_saison and c.monde = v_monde;

  if v_classement is not null and v_entree is not null then
    select coalesce(jsonb_agg(e.tournoi order by e.place), '[]'::jsonb)
    into v_entrees
    from (
      select x.place, x.tournoi from public.fins_de_saison x
      where x.saison = p_saison and x.monde = v_monde and x.tournoi is not null
      order by x.place
      limit p_taille_monde
    ) e;
  end if;

  if jsonb_typeof(v_classement -> 'standings') = 'array' then
    select jsonb_object_agg(l.place::text, l.nom) into v_noms
    from (
      select x.place, (select n.nom from public.noms n where n.joueur = x.joueur) as nom
      from public.fins_de_saison x
      where x.saison = p_saison and x.monde = v_monde
      order by x.place
      limit p_taille_monde
    ) l
    where l.nom is not null;
    if v_noms is not null then
      v_classement := jsonb_set(v_classement, '{standings}', (
        select coalesce(jsonb_agg(
          case when r.value -> 'human' = 'true'::jsonb
            then public.avec_nom(r.value, v_noms ->> (r.value ->> 'slot'))
            else r.value
          end
          order by r.n
        ), '[]'::jsonb)
        from jsonb_array_elements(v_classement -> 'standings') with ordinality r (value, n)
      ));
    end if;
  end if;

  return jsonb_build_object(
    'monde', v_monde,
    'place', v_place,
    'classement', v_classement,
    'palmares', (
      select public.palmares_nomme(p.saison, p.monde, p.entree)
      from public.palmares p
      where p.saison = p_saison and p.monde = v_monde
    ),
    'entrees', v_entrees
  );
end;
$$;

revoke all on function
  public.avec_nom (jsonb, text),
  public.nommer_vitrine (),
  public.porter_le_nom (uuid, uuid),
  public.lier_palmares (),
  public.palmares_nomme (bigint, integer, jsonb),
  public.nom_a_la_fin (bigint, integer, integer),
  public.podium_nomme (bigint, jsonb),
  public.porter_sans_demandes (uuid, uuid, integer, integer, integer, integer)
from public, anon, authenticated, service_role;
revoke all on function
  public.lire_nom (uuid),
  public.choisir_nom (bigint, uuid, text, text, integer, integer, integer),
  public.purger_noms (integer, integer, integer),
  public.lire_palmares (integer, integer),
  public.lire_podium (bigint, uuid),
  public.lire_tournoi (bigint, uuid, integer)
from public, anon, authenticated;
grant execute on function
  public.lire_nom (uuid),
  public.choisir_nom (bigint, uuid, text, text, integer, integer, integer),
  public.purger_noms (integer, integer, integer),
  public.lire_palmares (integer, integer),
  public.lire_podium (bigint, uuid),
  public.lire_tournoi (bigint, uuid, integer)
to service_role;
