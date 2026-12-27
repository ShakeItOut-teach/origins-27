create table public.noms_retires (
  empreinte text primary key check (empreinte ~ '^[0-9a-f]{64}$'),
  retire_le timestamptz not null default now()
);

create function public.empreinte_du_nom (p_forme text) returns text
language sql
immutable
set search_path = ''
as $$
  select encode(sha256(convert_to(p_forme, 'UTF8')), 'hex');
$$;

create table public.signalements_nom (
  id bigint generated always as identity primary key,
  porteur uuid not null references auth.users (id) on delete cascade,
  nom text not null check (char_length(nom) between 1 and 40),
  forme text not null check (forme ~ '^[a-z0-9]{1,80}$'),
  etat text not null default 'a_regarder' check (etat in ('a_regarder', 'garde', 'retire')),
  ouvert_le timestamptz not null default now(),
  decide_le timestamptz,
  revoir_le timestamptz not null,
  unique (porteur, nom)
);
create index signalements_nom_a_regarder on public.signalements_nom (ouvert_le, id)
  where etat = 'a_regarder';
create index signalements_nom_a_revoir on public.signalements_nom (revoir_le, id);
create index signalements_nom_attendus on public.signalements_nom (forme)
  where etat = 'a_regarder';

create table public.signalements_nom_joueurs (
  signalement bigint not null references public.signalements_nom (id) on delete cascade,
  joueur uuid not null references auth.users (id) on delete cascade,
  cree_le timestamptz not null default now(),
  primary key (signalement, joueur)
);
create index signalements_nom_par_joueur
  on public.signalements_nom_joueurs (joueur, cree_le desc);

alter table public.noms_retires enable row level security;
alter table public.signalements_nom enable row level security;
alter table public.signalements_nom_joueurs enable row level security;
revoke all on table
  public.noms_retires, public.signalements_nom, public.signalements_nom_joueurs
from public, anon, authenticated;

create function public.verrouiller_noms (p_joueurs uuid[]) returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_la uuid[];
  v_un uuid;
begin
  v_la := array(
    select u.id from auth.users u where u.id = any (p_joueurs) order by u.id for key share
  );
  foreach v_un in array v_la loop
    perform pg_advisory_xact_lock(27004, hashtext(v_un::text));
  end loop;
  return cardinality(v_la);
end;
$$;

create function public.espece_de (p_joueur uuid) returns text
language sql
stable
security definer
set search_path = ''
as $$
  select left(coalesce(v.carte ->> 'species', v.carte ->> 'name'), 60)
  from public.vitrines v
  where v.joueur = p_joueur
  order by v.saison desc, v.mis_a_jour desc, v.place
  limit 1;
$$;

create or replace function public.lire_nom (p_joueur uuid) returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select jsonb_build_object(
        'nom', n.nom,
        'choisi_le', floor(extract(epoch from n.choisi_le) * 1000)::bigint
      )
      from public.noms n
      where n.joueur = p_joueur
    ),
    (
      select jsonb_build_object('nom', null, 'choisi_le', null, 'retire', true)
      where exists (
        select 1 from public.signalements_nom s
        where s.porteur = p_joueur and s.etat = 'retire'
      )
    )
  );
$$;

create or replace function public.choisir_nom (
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

  if public.verrouiller_noms(array[p_joueur]) < 1 then
    return null;
  end if;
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
  ) or exists (
    select 1 from public.signalements_nom s
    where s.forme = p_forme and s.porteur <> p_joueur and s.etat = 'a_regarder'
      and exists (
        select 1 from public.signalements_nom_joueurs j where j.signalement = s.id
      )
  ) then
    v_reponse := 'pris';
  else
    begin
      insert into public.noms (joueur, nom, forme) values (p_joueur, p_nom, p_forme)
      on conflict (joueur) do update
        set nom = excluded.nom, forme = excluded.forme, choisi_le = excluded.choisi_le;
      if exists (
        select 1 from public.noms_retires r where r.empreinte = public.empreinte_du_nom(p_forme)
      ) then
        raise exception 'nom retiré' using errcode = 'restrict_violation';
      end if;
      v_reponse := 'fait';
      v_neuf := true;
    exception
      when unique_violation then
        v_reponse := 'pris';
      when restrict_violation then
        v_reponse := 'retire';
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
    'premier', v_neuf and v_premier and not exists (
      select 1 from public.signalements_nom s where s.porteur = p_joueur and s.etat = 'retire'
    ),
    'nom', null,
    'choisi_le', null
  ) || coalesce(public.lire_nom(p_joueur), '{}'::jsonb);
end;
$$;

create function public.signaler_nom (
  p_saison bigint,
  p_joueur uuid,
  p_place integer,
  p_nom text,
  p_max integer,
  p_heures integer,
  p_jours integer
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_porteur uuid;
  v_forme text;
  v_signalement bigint;
  v_neuf boolean := false;
  v_reponse text := 'fait';
begin
  if p_saison is null or p_joueur is null or p_place is null or p_nom is null
    or p_max is null or p_max not between 1 and 100
    or p_heures is null or p_heures not between 1 and 720
    or p_jours is null or p_jours not between 1 and 400 then
    raise exception 'signaler_nom : paramètres hors bornes' using errcode = '22023';
  end if;

  select l.joueur into v_porteur
  from public.places m
  join public.places l on l.saison = m.saison and l.monde = m.monde and l.place = p_place
  where m.joueur = p_joueur and m.saison = p_saison and l.joueur <> p_joueur;
  if not found or public.verrouiller_noms(array[p_joueur, v_porteur]) < 2 then
    return jsonb_build_object('reponse', 'parti', 'neuf', false);
  end if;

  select n.forme into v_forme
  from public.noms n
  where n.joueur = v_porteur and n.nom = p_nom;
  if not found then
    return jsonb_build_object('reponse', 'parti', 'neuf', false);
  end if;

  if not exists (
    select 1
    from public.signalements_nom s
    join public.signalements_nom_joueurs j on j.signalement = s.id
    where s.porteur = v_porteur and s.nom = p_nom and j.joueur = p_joueur
  ) then
    if (
      select count(*) from (
        select 1 from public.signalements_nom_joueurs j
        where j.joueur = p_joueur and j.cree_le > now() - make_interval(hours => p_heures)
        limit p_max
      ) deja
    ) >= p_max then
      v_reponse := 'trop';
    else
      insert into public.signalements_nom (porteur, nom, forme, revoir_le)
      values (v_porteur, p_nom, v_forme, now() + make_interval(days => p_jours))
      on conflict (porteur, nom) do update
        set forme = excluded.forme, revoir_le = excluded.revoir_le
      returning id into v_signalement;
      insert into public.signalements_nom_joueurs (signalement, joueur)
      values (v_signalement, p_joueur);
      v_neuf := true;
    end if;
  end if;

  return jsonb_build_object(
    'reponse', v_reponse,
    'neuf', v_neuf,
    'espece', case when v_reponse = 'fait' then public.espece_de(v_porteur) end
  );
end;
$$;

create function public.noms_caches (p_joueur uuid, p_limite integer) returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    jsonb_agg(jsonb_build_object('name', c.nom, 'species', c.espece) order by c.cree_le desc),
    '[]'::jsonb
  )
  from (
    select s.nom, public.espece_de(s.porteur) as espece, j.cree_le
    from public.signalements_nom_joueurs j
    join public.signalements_nom s on s.id = j.signalement
    where j.joueur = p_joueur
      and not exists (
        select 1 from public.noms n where n.forme = s.forme and n.joueur <> s.porteur
      )
    order by j.cree_le desc
    limit greatest(1, least(p_limite, 500))
  ) c
  where c.espece is not null;
$$;

create function public.lire_noms_signales (
  p_joueur uuid,
  p_limite integer,
  p_precedents integer
) returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when exists (select 1 from public.gardiens g where g.joueur = p_joueur) then coalesce(
      (
        select jsonb_agg(l.ligne order by l.ouvert_le, l.id)
        from (
          select s.id, s.ouvert_le, jsonb_build_object(
            'id', s.id,
            'name', s.nom,
            'species', public.espece_de(s.porteur),
            'now', (select n.nom from public.noms n where n.joueur = s.porteur),
            'former', coalesce(
              (
                select jsonb_agg(a.nom order by a.quitte_le desc, a.forme)
                from (
                  select d.nom, d.quitte_le, d.forme
                  from public.noms_precedents d
                  where d.joueur = s.porteur and d.forme <> s.forme
                  order by d.quitte_le desc, d.forme
                  limit greatest(1, least(p_precedents, 10))
                ) a
              ),
              '[]'::jsonb
            ),
            'reports', (
              select count(*) from public.signalements_nom_joueurs j where j.signalement = s.id
            ),
            'since', floor(extract(epoch from s.ouvert_le) * 1000)::bigint,
            'own', s.porteur = p_joueur
          ) as ligne
          from public.signalements_nom s
          where s.etat = 'a_regarder'
            and exists (
              select 1 from public.signalements_nom_joueurs j where j.signalement = s.id
            )
          order by s.ouvert_le, s.id
          limit greatest(1, least(p_limite, 200))
        ) l
      ),
      '[]'::jsonb
    )
  end;
$$;

create function public.ouvrir_signalement_nom (p_signalement bigint)
returns public.signalements_nom
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_signalement public.signalements_nom%rowtype;
  v_porteur uuid;
begin
  select s.porteur into v_porteur from public.signalements_nom s where s.id = p_signalement;
  if not found or public.verrouiller_noms(array[v_porteur]) < 1 then
    return null;
  end if;
  perform 1 from public.signalements_nom s where s.porteur = v_porteur order by s.id for update;
  select s.* into v_signalement from public.signalements_nom s where s.id = p_signalement;
  if v_signalement.porteur <> v_porteur then
    raise exception 'le nom vient de changer de compte' using errcode = '40001';
  end if;
  return v_signalement;
end;
$$;

create function public.garder_nom (p_joueur uuid, p_signalement bigint) returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_signalement public.signalements_nom%rowtype;
begin
  if not exists (select 1 from public.gardiens g where g.joueur = p_joueur) then
    return null;
  end if;
  v_signalement := public.ouvrir_signalement_nom(p_signalement);
  if v_signalement.id is null then
    return 'parti';
  end if;
  if v_signalement.porteur = p_joueur then
    return 'sien';
  end if;
  if v_signalement.etat <> 'a_regarder' then
    return 'deja_' || v_signalement.etat;
  end if;
  update public.signalements_nom s
  set etat = 'garde', decide_le = now()
  where s.id = p_signalement;
  return 'fait';
end;
$$;

create function public.nettoyer_nom (p_porteur uuid, p_noms text[]) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_espece constant text := coalesce(public.espece_de(p_porteur), '');
  v_nom constant text := (select n.nom from public.noms n where n.joueur = p_porteur);
  v_retire text;
begin
  update public.attaques a
  set nom_attaquant = v_espece
  where a.attaquant = p_porteur
    and a.nom_attaquant <> v_espece
    and a.nom_attaquant is distinct from v_nom;
  update public.attaques a
  set nom_defenseur = v_espece
  where a.defenseur = p_porteur
    and a.nom_defenseur <> v_espece
    and a.nom_defenseur is distinct from v_nom;
  update public.renforts r
  set nom_aidant = v_espece
  where r.aidant = p_porteur
    and r.nom_aidant <> v_espece
    and r.nom_aidant is distinct from v_nom;
  update public.espionnages e
  set nom_espion = v_espece
  where e.espion = p_porteur
    and e.nom_espion <> v_espece
    and e.nom_espion is distinct from v_nom;
  update public.espionnages e
  set nom_cible = v_espece
  where e.cible = p_porteur
    and e.nom_cible <> v_espece
    and e.nom_cible is distinct from v_nom;
  update public.messages_alliance m
  set nom = v_espece
  where m.auteur = p_porteur
    and m.nom <> v_espece
    and m.nom is distinct from v_nom;
  update public.masques_discussion k
  set nom = v_espece
  where k.auteur = p_porteur
    and k.nom <> v_espece
    and k.nom is distinct from v_nom;

  update public.attaques a
  set nom_attaquant = coalesce(public.espece_de(a.attaquant), v_espece)
  from public.places l
  where l.joueur = p_porteur
    and a.saison = l.saison
    and a.monde = l.monde
    and a.nom_attaquant = any (p_noms);
  update public.attaques a
  set nom_defenseur = coalesce(public.espece_de(a.defenseur), v_espece)
  from public.places l
  where l.joueur = p_porteur
    and a.saison = l.saison
    and a.monde = l.monde
    and a.nom_defenseur = any (p_noms);
  update public.renforts r
  set nom_aidant = coalesce(public.espece_de(r.aidant), v_espece)
  from public.places l
  join public.attaques a on a.saison = l.saison and a.monde = l.monde
  where l.joueur = p_porteur
    and r.attaque = a.id
    and r.nom_aidant = any (p_noms);
  update public.espionnages e
  set nom_espion = coalesce(public.espece_de(e.espion), v_espece)
  from public.places l
  where l.joueur = p_porteur
    and e.saison = l.saison
    and e.monde = l.monde
    and e.nom_espion = any (p_noms);
  update public.espionnages e
  set nom_cible = coalesce(public.espece_de(e.cible), v_espece)
  from public.places l
  where l.joueur = p_porteur
    and e.saison = l.saison
    and e.monde = l.monde
    and e.nom_cible = any (p_noms);
  update public.messages_alliance m
  set nom = coalesce(public.espece_de(m.auteur), v_espece)
  from public.places l
  where l.joueur = p_porteur
    and m.saison = l.saison
    and m.monde = l.monde
    and m.nom = any (p_noms);
  update public.masques_discussion k
  set nom = coalesce(public.espece_de(k.auteur), v_espece)
  from public.places l
  where l.joueur = p_porteur
    and k.saison = l.saison
    and k.nom = any (p_noms);

  foreach v_retire in array p_noms loop
    update public.messages_alliance m
    set texte = left(
      regexp_replace(
        m.texte,
        '(«[\s\u00a0\u202f]?|")'
          || regexp_replace(v_retire, '([^[:alnum:]])', '\\\1', 'g')
          || '(?=[\s\u00a0\u202f]?:)',
        '\1' || replace(v_espece, '\', '\\'),
        'g'
      ),
      1000
    )
    from public.places l
    where l.joueur = p_porteur
      and m.saison = l.saison
      and m.monde = l.monde
      and strpos(m.texte, v_retire) > 0;
  end loop;
end;
$$;

create function public.retirer_nom (p_joueur uuid, p_signalement bigint, p_jours integer)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_signalement public.signalements_nom%rowtype;
  v_porteur uuid;
  v_noms text[];
begin
  if p_jours is null or p_jours not between 1 and 400 then
    raise exception 'retirer_nom : paramètres hors bornes' using errcode = '22023';
  end if;
  if not exists (select 1 from public.gardiens g where g.joueur = p_joueur) then
    return null;
  end if;
  v_signalement := public.ouvrir_signalement_nom(p_signalement);
  if v_signalement.id is null then
    return 'parti';
  end if;
  v_porteur := v_signalement.porteur;
  if v_porteur = p_joueur then
    return 'sien';
  end if;
  if v_signalement.etat <> 'a_regarder' then
    return 'deja_' || v_signalement.etat;
  end if;

  perform pg_advisory_xact_lock(27005, hashtext(v_porteur::text));
  perform set_config('lock_timeout', '800ms', true);
  update public.signalements_nom s
  set etat = 'retire', decide_le = now(), revoir_le = now() + make_interval(days => p_jours)
  where s.porteur = v_porteur and s.forme = v_signalement.forme;
  insert into public.noms_retires (empreinte)
  values (public.empreinte_du_nom(v_signalement.forme))
  on conflict (empreinte) do nothing;
  v_noms := array(
    select s.nom from public.signalements_nom s
    where s.porteur = v_porteur and s.forme = v_signalement.forme
    union
    select n.nom from public.noms n
    where n.joueur = v_porteur and n.forme = v_signalement.forme
    union
    select d.nom from public.noms_precedents d
    where d.joueur = v_porteur and d.forme = v_signalement.forme
  );
  delete from public.noms n where n.joueur = v_porteur and n.forme = v_signalement.forme;
  delete from public.noms_precedents d
  where d.joueur = v_porteur and d.forme = v_signalement.forme;
  perform public.nettoyer_nom(v_porteur, v_noms);
  update public.vitrines v set carte = v.carte where v.joueur = v_porteur;
  return 'fait';
end;
$$;

create function public.nom_a_ecrire (p_joueur uuid, p_nom text) returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not pg_try_advisory_xact_lock_shared(27005, hashtext(p_joueur::text)) then
    return coalesce(public.espece_de(p_joueur), p_nom);
  end if;
  if exists (
    select 1 from public.signalements_nom s where s.porteur = p_joueur and s.etat = 'retire'
  ) and p_nom is distinct from (select n.nom from public.noms n where n.joueur = p_joueur) then
    return coalesce(public.espece_de(p_joueur), p_nom);
  end if;
  return p_nom;
end;
$$;

create function public.ecrire_noms_du_moment () returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  case tg_table_name
    when 'attaques' then
      new.nom_attaquant := public.nom_a_ecrire(new.attaquant, new.nom_attaquant);
      new.nom_defenseur := public.nom_a_ecrire(new.defenseur, new.nom_defenseur);
    when 'renforts' then
      new.nom_aidant := public.nom_a_ecrire(new.aidant, new.nom_aidant);
    when 'espionnages' then
      new.nom_espion := public.nom_a_ecrire(new.espion, new.nom_espion);
      new.nom_cible := public.nom_a_ecrire(new.cible, new.nom_cible);
    else
      new.nom := public.nom_a_ecrire(new.auteur, new.nom);
  end case;
  return new;
end;
$$;

create trigger attaques_nommer before insert on public.attaques
for each row execute function public.ecrire_noms_du_moment ();
create trigger renforts_nommer before insert on public.renforts
for each row execute function public.ecrire_noms_du_moment ();
create trigger espionnages_nommer before insert on public.espionnages
for each row execute function public.ecrire_noms_du_moment ();
create trigger messages_nommer before insert on public.messages_alliance
for each row execute function public.ecrire_noms_du_moment ();
create trigger masques_nommer before insert on public.masques_discussion
for each row execute function public.ecrire_noms_du_moment ();

create or replace function public.porter_le_nom (p_de uuid, p_vers uuid) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform 1 from public.signalements_nom s
  where s.id in (
    select d.id from public.signalements_nom d where d.porteur in (p_de, p_vers)
    union
    select j.signalement from public.signalements_nom_joueurs j where j.joueur = p_de
  )
  order by s.id
  for update;
  delete from public.signalements_nom_joueurs j
  using public.signalements_nom s
  where s.id = j.signalement
    and s.porteur in (p_de, p_vers)
    and j.joueur in (p_de, p_vers);
  delete from public.signalements_nom_joueurs j
  where j.joueur = p_de
    and exists (
      select 1 from public.signalements_nom_joueurs g
      where g.signalement = j.signalement and g.joueur = p_vers
    );
  update public.signalements_nom_joueurs j set joueur = p_vers where j.joueur = p_de;
  delete from public.signalements_nom s
  where s.porteur = p_vers
    and exists (
      select 1 from public.signalements_nom g where g.porteur = p_de and g.nom = s.nom
    );
  update public.signalements_nom s set porteur = p_vers where s.porteur = p_de;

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

create function public.purger_signalements_nom (p_jours integer, p_limite integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_effaces integer;
begin
  if p_jours is null or p_jours not between 1 and 400
    or p_limite is null or p_limite not between 1 and 1000 then
    raise exception 'purger_signalements_nom : paramètres hors bornes' using errcode = '22023';
  end if;

  with lot as (
    select s.id, exists (
      select 1 from public.noms n where n.joueur = s.porteur and n.forme = s.forme
    ) as porte
    from public.signalements_nom s
    where s.revoir_le <= now()
    order by s.revoir_le, s.id
    limit p_limite
    for update skip locked
  ),
  gardes as (
    update public.signalements_nom s
    set revoir_le = now() + make_interval(days => p_jours)
    from lot l
    where s.id = l.id and l.porte
  ),
  effaces as (
    delete from public.signalements_nom s
    using lot l
    where s.id = l.id and not l.porte
    returning s.id
  )
  select count(*) into v_effaces from effaces;
  return v_effaces;
end;
$$;

revoke all on function
  public.empreinte_du_nom (text),
  public.verrouiller_noms (uuid[]),
  public.espece_de (uuid),
  public.ouvrir_signalement_nom (bigint),
  public.nettoyer_nom (uuid, text[]),
  public.nom_a_ecrire (uuid, text),
  public.ecrire_noms_du_moment ()
from public, anon, authenticated, service_role;

revoke all on function
  public.signaler_nom (bigint, uuid, integer, text, integer, integer, integer),
  public.noms_caches (uuid, integer),
  public.lire_noms_signales (uuid, integer, integer),
  public.garder_nom (uuid, bigint),
  public.retirer_nom (uuid, bigint, integer),
  public.purger_signalements_nom (integer, integer)
from public, anon, authenticated;

grant execute on function
  public.signaler_nom (bigint, uuid, integer, text, integer, integer, integer),
  public.noms_caches (uuid, integer),
  public.lire_noms_signales (uuid, integer, integer),
  public.garder_nom (uuid, bigint),
  public.retirer_nom (uuid, bigint, integer),
  public.purger_signalements_nom (integer, integer)
to service_role;
