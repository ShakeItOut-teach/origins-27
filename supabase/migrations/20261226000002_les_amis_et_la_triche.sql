alter table public.signalements_triche
  drop constraint signalements_triche_sorte_check,
  add constraint signalements_triche_sorte_check
    check (sorte in ('meme_ip', 'meme_ip_pillages', 'amis_pillages')),
  add column juge_par text check (juge_par in ('jeu', 'gardien'));

alter table public.signalements_comptes
  add column attaque uuid references public.attaques (id) on delete set null;
create index signalements_comptes_par_attaque on public.signalements_comptes (attaque)
where attaque is not null;

alter table public.sanctions
  drop constraint sanctions_sorte_check,
  add constraint sanctions_sorte_check check (sorte in ('avertissement', 'avertissement_pille')),
  drop constraint sanctions_role_check,
  add constraint sanctions_role_check check (role in ('tricheur', 'nourrissiere'));
create unique index sanctions_un_avertissement_pille on public.sanctions (saison, joueur)
where sorte = 'avertissement_pille';

alter table public.amities
  add column petit_vu_le timestamptz,
  add column grand_vu_le timestamptz;

alter table public.attaques
  add column meme_adresse boolean not null default false;

create function public.pillages_sans_retour (
  p_saison bigint,
  p_sorte text,
  p_attaquant uuid,
  p_defenseur uuid,
  p_combat bigint,
  p_fenetre_ms bigint
) returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when exists (
      select 1
      from public.attaques r
      where r.attaquant = p_defenseur
        and r.defenseur = p_attaquant
        and r.saison = p_saison
        and r.combat > p_combat - p_fenetre_ms
        and r.etat = 'resolue'
        and coalesce((r.resultat ->> 'attackerWon')::boolean, false)
    ) then 0
    else (
      select count(*)::integer
      from public.attaques a
      where a.attaquant = p_attaquant
        and a.defenseur = p_defenseur
        and a.saison = p_saison
        and a.combat > p_combat - p_fenetre_ms
        and a.etat = 'resolue'
        and coalesce((a.resultat ->> 'attackerWon')::boolean, false)
        and coalesce((a.resultat ->> 'loot')::numeric, 0) > 0
        and (
          p_sorte <> 'amis_pillages'
          or exists (
            select 1
            from public.amities f
            where f.petit = least(p_attaquant, p_defenseur)
              and f.grand = greatest(p_attaquant, p_defenseur)
              and to_timestamp(a.depart / 1000.0) >= f.cree_le
              and (
                f.finie_le is null
                or to_timestamp(a.depart / 1000.0)
                  < f.finie_le + make_interval(secs => p_fenetre_ms / 1000.0)
              )
          )
        )
        and not (p_sorte = 'amis_pillages' and a.meme_adresse)
        and not exists (
          select 1
          from public.signalements_comptes c
          join public.signalements_comptes d on d.signalement = c.signalement
          join public.signalements_triche s on s.id = c.signalement
          where p_sorte = 'meme_ip_pillages'
            and c.joueur = p_attaquant
            and c.role = 'profite'
            and d.joueur = p_defenseur
            and d.role = 'pille'
            and s.saison = p_saison
            and s.sorte = 'amis_pillages'
            and a.regle_le <= coalesce(s.decide_le, now())
        )
    )
  end;
$$;

create function public.signalement_d_amis (p_saison bigint, p_pilleur uuid, p_pille uuid)
returns table (id bigint, etat text, verdict text)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, s.etat, d.verdict
  from public.signalements_comptes c
  join public.signalements_comptes d on d.signalement = c.signalement
  join public.signalements_triche s on s.id = c.signalement
  where c.joueur = p_pilleur
    and c.role = 'profite'
    and d.joueur = p_pille
    and d.role = 'pille'
    and s.saison = p_saison
    and s.sorte = 'amis_pillages'
  order by s.id desc
  limit 1;
$$;

create function public.meme_adresse_signalee (p_saison bigint, p_un uuid, p_autre uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.signalements_comptes c
    join public.signalements_comptes d on d.signalement = c.signalement
    join public.signalements_triche s on s.id = c.signalement
    where c.joueur = p_un
      and d.joueur = p_autre
      and s.saison = p_saison
      and s.sorte = 'meme_ip_pillages'
  ) and exists (
    select 1
    from public.marques_adresse ma
    join public.marques_adresse mb on mb.marque = ma.marque
    where ma.joueur = p_un and mb.joueur = p_autre
  );
$$;

create function public.ami_pille_prevenu (p_saison bigint, p_joueur uuid, p_attaque uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.attaques a
    join public.amities f
      on f.petit = least(a.attaquant, a.defenseur)
      and f.grand = greatest(a.attaquant, a.defenseur)
    join public.saisons z on z.id = p_saison
    cross join lateral (
      select case when f.petit = p_joueur then f.petit_vu_le else f.grand_vu_le end as le
    ) vu
    where a.id = p_attaque
      and a.defenseur = p_joueur
      and f.cree_le <= to_timestamp(a.combat / 1000.0)
      and (f.finie_le is null or f.finie_le > to_timestamp(a.combat / 1000.0))
      and vu.le >= z.debut
      and vu.le < to_timestamp(a.depart / 1000.0)
  );
$$;

create function public.avertir_ami_pille (
  p_saison bigint,
  p_joueur uuid,
  p_signalement bigint,
  p_par text
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.signalements_comptes c
    where c.signalement = p_signalement
      and c.joueur = p_joueur
      and public.ami_pille_prevenu(p_saison, p_joueur, c.attaque)
  ) then
    return false;
  end if;
  insert into public.sanctions (saison, joueur, sorte, role, signalement, par)
  values (p_saison, p_joueur, 'avertissement_pille', 'nourrissiere', p_signalement, p_par)
  on conflict (saison, joueur) where sorte = 'avertissement_pille' do nothing;
  return true;
end;
$$;

create function public.signaler_amis (
  p_saison bigint,
  p_attaquant uuid,
  p_defenseur uuid,
  p_pillages integer,
  p_attaque uuid
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id bigint;
  v_etat text;
  v_verdict text;
  v_juge_par text;
  v_averti boolean;
begin
  select a.id into v_id
  from public.signalement_d_amis(p_saison, p_attaquant, p_defenseur) a;
  if v_id is not null then
    select s.juge_par into v_juge_par
    from public.signalements_triche s
    where s.id = v_id
    for update;
    select a.id, a.etat, a.verdict into v_id, v_etat, v_verdict
    from public.signalement_d_amis(p_saison, p_attaquant, p_defenseur) a;
  end if;
  if v_etat = 'ecarte' then
    return;
  end if;
  if v_id is null then
    insert into public.signalements_triche (saison, sorte)
    values (p_saison, 'amis_pillages')
    returning id, etat into v_id, v_etat;
  end if;

  insert into public.signalements_comptes (signalement, joueur, role, pillages, attaque)
  values
    (v_id, p_attaquant, 'profite', p_pillages, null),
    (v_id, p_defenseur, 'pille', p_pillages, p_attaque)
  on conflict (signalement, joueur) do update
  set
    pillages = greatest(excluded.pillages, public.signalements_comptes.pillages),
    attaque = case
      when public.ami_pille_prevenu(
        p_saison,
        public.signalements_comptes.joueur,
        public.signalements_comptes.attaque
      ) then public.signalements_comptes.attaque
      else excluded.attaque
    end;

  if v_verdict = 'nourrissiere' then
    return;
  end if;
  if (
    select b.subi > 0
    from public.butin_entre(p_saison, p_attaquant, array[p_defenseur]) as b
  ) then
    if v_etat = 'juge'
      and v_juge_par = 'jeu'
      and public.ami_pille_prevenu(p_saison, p_defenseur, p_attaque) then
      update public.signalements_comptes c
      set verdict = null
      where c.signalement = v_id;
      update public.signalements_triche
      set etat = 'a_regarder', decide_le = null, juge_par = null
      where id = v_id;
    end if;
    return;
  end if;
  v_averti := public.avertir_ami_pille(p_saison, p_defenseur, v_id, 'jeu');
  if v_etat = 'juge' and not v_averti then
    return;
  end if;

  update public.signalements_comptes c
  set verdict = case
    when c.joueur = p_attaquant then 'tricheur'
    when v_averti then 'nourrissiere'
    else 'pas_concerne'
  end
  where c.signalement = v_id;
  update public.signalements_triche
  set etat = 'juge', decide_le = now(), juge_par = 'jeu'
  where id = v_id;
  if v_etat = 'a_regarder' then
    perform public.sanctionner_tricheur(p_saison, p_attaquant, v_id, 'jeu');
  end if;
end;
$$;

create or replace function public.regler_attaque (
  p_attaque uuid,
  p_ecritures jsonb,
  p_resultat jsonb,
  p_detail jsonb,
  p_fenetre_ms bigint default null,
  p_pillages integer default null,
  p_marque_jours integer default null
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ecriture jsonb;
  v_saison bigint;
  v_attaquant uuid;
  v_defenseur uuid;
  v_combat bigint;
  v_compte integer;
  v_jour date;
begin
  perform 1
  from auth.users u
  where u.id in (
    select unnest(array[a.attaquant, a.defenseur])
    from public.attaques a
    where a.id = p_attaque and a.etat = 'en_route'
  )
  order by u.id
  for key share of u;
  perform 1 from public.attaques a where a.id = p_attaque and a.etat = 'en_route' for update;
  if not found then
    return false;
  end if;

  begin
    for v_ecriture in select * from jsonb_array_elements(coalesce(p_ecritures, '[]'::jsonb)) loop
      update public.etats_joueur
      set etat = v_ecriture -> 'etat', version = version + 1, mis_a_jour = now()
      where joueur = (v_ecriture ->> 'joueur')::uuid
        and version = (v_ecriture ->> 'version')::integer;
      if not found then
        raise exception 'version périmée' using errcode = '40001';
      end if;
    end loop;
  exception when serialization_failure then
    return false;
  end;

  update public.attaques
  set
    etat = case
      when p_resultat is null or p_resultat = 'null'::jsonb then 'annulee'
      when coalesce((p_resultat ->> 'fought')::boolean, false) then 'resolue'
      else 'rebond'
    end,
    resultat = nullif(p_resultat, 'null'::jsonb),
    detail = nullif(p_detail, 'null'::jsonb),
    regle_le = now()
  where id = p_attaque
  returning saison, attaquant, defenseur, combat
  into v_saison, v_attaquant, v_defenseur, v_combat;

  if p_fenetre_ms is not null
    and p_pillages is not null
    and p_marque_jours is not null
    and coalesce((p_resultat ->> 'fought')::boolean, false)
    and coalesce((p_resultat ->> 'attackerWon')::boolean, false)
    and coalesce((p_resultat ->> 'loot')::numeric, 0) > 0 then
    v_jour := (to_timestamp(v_combat / 1000.0) at time zone 'utc')::date;
    v_compte := public.pillages_sans_retour(
      v_saison, 'meme_ip_pillages', v_attaquant, v_defenseur, v_combat, p_fenetre_ms
    );
    if v_compte >= p_pillages
      and exists (
        select 1
        from public.marques_adresse ma
        where ma.joueur = v_attaquant
          and ma.jour > v_jour - p_marque_jours
          and exists (
            select 1 from public.marques_adresse mb
            where mb.joueur = v_defenseur
              and mb.marque = ma.marque
              and mb.jour > v_jour - p_marque_jours
          )
      ) then
      perform public.signaler(
        v_saison,
        'meme_ip_pillages',
        jsonb_build_array(
          jsonb_build_object('joueur', v_attaquant, 'role', 'profite', 'pillages', v_compte),
          jsonb_build_object('joueur', v_defenseur, 'role', 'pille', 'pillages', v_compte)
        )
      );
      update public.attaques a
      set meme_adresse = true
      where a.attaquant = v_attaquant
        and a.defenseur = v_defenseur
        and a.saison = v_saison
        and a.combat > v_combat - p_fenetre_ms
        and a.etat = 'resolue'
        and not a.meme_adresse
        and (
          select s.etat
          from public.signalements_comptes c
          join public.signalements_comptes d on d.signalement = c.signalement
          join public.signalements_triche s on s.id = c.signalement
          where c.joueur = v_attaquant
            and d.joueur = v_defenseur
            and s.saison = v_saison
            and s.sorte = 'meme_ip_pillages'
          order by s.etat = 'a_regarder' desc, s.id desc
          limit 1
        ) <> 'ecarte';
    else
      v_compte := public.pillages_sans_retour(
        v_saison, 'amis_pillages', v_attaquant, v_defenseur, v_combat, p_fenetre_ms
      );
      if v_compte >= p_pillages then
        perform public.signaler_amis(v_saison, v_attaquant, v_defenseur, v_compte, p_attaque);
      end if;
    end if;
  end if;
  return true;
end;
$$;

create or replace function public.juger_signalement (
  p_joueur uuid,
  p_signalement bigint,
  p_choix jsonb,
  p_ecart integer
) returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saison bigint;
  v_sorte text;
  v_comptes integer;
begin
  if not exists (select 1 from public.gardiens g where g.joueur = p_joueur) then
    return null;
  end if;
  perform 1
  from auth.users u
  where u.id in (
    select c.joueur from public.signalements_comptes c where c.signalement = p_signalement
  )
  order by u.id
  for key share of u;
  select s.saison, s.sorte into v_saison, v_sorte
  from public.signalements_triche s
  where s.id = p_signalement and s.etat = 'a_regarder'
  for update;
  if not found then
    return 'decide';
  end if;

  if p_ecart is null or p_ecart not between 0 and 100
    or p_choix is null or jsonb_typeof(p_choix) <> 'array' then
    return 'choix';
  end if;
  select count(*) into v_comptes
  from public.signalements_comptes c
  where c.signalement = p_signalement;
  if jsonb_array_length(p_choix) <> v_comptes
    or (select count(distinct e ->> 'numero') from jsonb_array_elements(p_choix) as e) <> v_comptes
    or exists (
      select 1 from jsonb_array_elements(p_choix) as e
      where coalesce(e ->> 'verdict', '') not in ('tricheur', 'nourrissiere', 'pas_concerne')
        or not exists (
          select 1 from public.signalements_comptes c
          where c.signalement = p_signalement and c.numero::text = e ->> 'numero'
        )
    )
    or not exists (
      select 1 from jsonb_array_elements(p_choix) as e
      where e ->> 'verdict' in ('tricheur', 'nourrissiere')
    ) then
    return 'choix';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_choix) as e
    join public.signalements_comptes c
      on c.signalement = p_signalement and c.numero::text = e ->> 'numero'
    cross join lateral public.butin_entre(
      v_saison,
      c.joueur,
      array(
        select o.joueur from public.signalements_comptes o
        where o.signalement = p_signalement and o.joueur <> c.joueur
      )
    ) as b
    where e ->> 'verdict' = 'tricheur'
      and not public.tricheur_possible(b.pris, b.subi, p_ecart)
  ) then
    return 'choix';
  end if;

  update public.signalements_comptes c
  set verdict = e ->> 'verdict'
  from jsonb_array_elements(p_choix) as e
  where c.signalement = p_signalement and c.numero::text = e ->> 'numero';
  update public.signalements_triche
  set etat = 'juge', decide_le = now(), juge_par = 'gardien'
  where id = p_signalement;
  perform public.sanctionner_tricheur(v_saison, c.joueur, p_signalement, 'gardien')
  from public.signalements_comptes c
  where c.signalement = p_signalement and c.verdict = 'tricheur'
  order by c.joueur;
  if v_sorte = 'amis_pillages' then
    perform public.avertir_ami_pille(v_saison, c.joueur, p_signalement, 'gardien')
    from public.signalements_comptes c
    where c.signalement = p_signalement and c.verdict = 'nourrissiere'
    order by c.joueur;
  end if;
  return 'ok';
end;
$$;

create function public.avertissements_ami (
  p_joueur uuid,
  p_saison bigint,
  p_maintenant bigint,
  p_fenetre_ms bigint,
  p_pillages integer,
  p_amis integer
) returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_monde integer;
  v_debut timestamptz;
  v_pilleur jsonb;
  v_pille jsonb;
begin
  if p_joueur is null or p_saison is null or p_maintenant is null
    or p_fenetre_ms is null or p_fenetre_ms not between 1 and 2592000000
    or p_pillages is null or p_pillages not between 2 and 50
    or p_amis is null or p_amis not between 1 and 1000 then
    raise exception 'avertissements_ami : paramètres hors bornes' using errcode = '22023';
  end if;
  select p.monde, z.debut into v_monde, v_debut
  from public.places p
  join public.saisons z on z.id = p.saison
  where p.joueur = p_joueur and p.saison = p_saison;
  if not found then
    return null;
  end if;

  select jsonb_agg(v.place order by v.place) into v_pilleur
  from (
    select distinct p.place, l.autre
    from (
      (
        select case when a.petit = p_joueur then a.grand else a.petit end as autre
        from public.amities a
        where a.finie_le is null and (a.petit = p_joueur or a.grand = p_joueur)
        order by a.numero
        limit p_amis
      )
      union
      (
        select case when a.petit = p_joueur then a.grand else a.petit end
        from public.amities a
        where a.finie_le + make_interval(secs => p_fenetre_ms / 1000.0)
            > to_timestamp(p_maintenant / 1000.0)
          and (a.petit = p_joueur or a.grand = p_joueur)
        order by a.finie_le desc, a.numero
        limit p_amis
      )
    ) l
    join public.places p
      on p.joueur = l.autre and p.saison = p_saison and p.monde = v_monde
  ) v
  where public.pillages_sans_retour(
      p_saison, 'amis_pillages', p_joueur, v.autre, p_maintenant, p_fenetre_ms
    ) >= p_pillages - 1
    and not exists (select 1 from public.signalement_d_amis(p_saison, p_joueur, v.autre))
    and not public.meme_adresse_signalee(p_saison, p_joueur, v.autre);

  select jsonb_agg(
    jsonb_build_object(
      'numero', v.numero,
      'nom', public.fiche_ami(p_saison, v_monde, v.autre) -> 'nom',
      'place', v.place
    )
    order by v.numero
  ) into v_pille
  from (
    select l.numero, l.autre, p.place
    from (
      select
        a.numero,
        case when a.petit = p_joueur then a.grand else a.petit end as autre,
        case when a.petit = p_joueur then a.petit_vu_le else a.grand_vu_le end as vu_le
      from public.amities a
      where a.finie_le is null and (a.petit = p_joueur or a.grand = p_joueur)
      order by a.numero
      limit p_amis
    ) l
    join public.places p
      on p.joueur = l.autre and p.saison = p_saison and p.monde = v_monde
    where l.vu_le is null or l.vu_le < v_debut
  ) v
  where public.pillages_sans_retour(
      p_saison, 'amis_pillages', v.autre, p_joueur, p_maintenant, p_fenetre_ms
    ) >= p_pillages - 1
    and not exists (
      select 1
      from public.signalement_d_amis(p_saison, v.autre, p_joueur) s
      where s.etat = 'ecarte' or s.verdict = 'nourrissiere'
    )
    and not public.meme_adresse_signalee(p_saison, p_joueur, v.autre);

  if v_pilleur is null and v_pille is null then
    return null;
  end if;
  return jsonb_build_object(
    'pilleur', coalesce(v_pilleur, '[]'::jsonb),
    'pille', coalesce(v_pille, '[]'::jsonb)
  );
end;
$$;

create function public.voir_avertissement_ami (p_joueur uuid, p_numero bigint, p_saison bigint)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.amities a
  set
    petit_vu_le = case when a.petit = p_joueur then now() else a.petit_vu_le end,
    grand_vu_le = case when a.grand = p_joueur then now() else a.grand_vu_le end
  where a.numero = p_numero
    and a.finie_le is null
    and (a.petit = p_joueur or a.grand = p_joueur)
    and coalesce(
      case when a.petit = p_joueur then a.petit_vu_le else a.grand_vu_le end,
      '-infinity'::timestamptz
    ) < (select z.debut from public.saisons z where z.id = p_saison);
  return found;
end;
$$;

create function public.vue_triche (
  p_joueur uuid,
  p_saison bigint,
  p_aujourdhui date,
  p_ecart integer,
  p_amis boolean
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.gardiens g where g.joueur = p_joueur) then
    return null;
  end if;

  return jsonb_build_object(
    'signalements', coalesce((
      select jsonb_agg(ouvert.ligne order by ouvert.id)
      from (
        select
          s.id,
          jsonb_build_object(
            'id', s.id,
            'sorte', s.sorte,
            'creeLe', floor(extract(epoch from s.cree_le) * 1000)::bigint,
            'comptes', (
              select coalesce(jsonb_agg(compte.ligne order by compte.rang), '[]'::jsonb)
              from (
                select
                  row_number() over (order by c.role nulls last, p.monde, p.place, c.joueur) as rang,
                  jsonb_build_object(
                    'numero', c.numero,
                    'nom', carte.vitrine ->> 'name',
                    'palier', (carte.vitrine ->> 'tier')::integer,
                    'zone', (carte.vitrine ->> 'zone')::integer,
                    'place', p.place,
                    'monde', p.monde,
                    'visiteur', coalesce(u.is_anonymous, false),
                    'role', c.role,
                    'pillages', c.pillages,
                    'pris', b.pris,
                    'subi', b.subi,
                    'tricheurPossible',
                    public.tricheur_possible(b.pris, b.subi, p_ecart)
                  ) || case
                    when p_amis then jsonb_build_object(
                      'ami',
                      exists (
                        select 1
                        from public.amities f
                        join public.signalements_comptes o
                          on o.joueur = case when f.petit = c.joueur then f.grand else f.petit end
                        where (f.petit = c.joueur or f.grand = c.joueur)
                          and o.signalement = s.id
                          and (
                            f.finie_le is null
                            or f.finie_le >= (
                              select z.debut from public.saisons z where z.id = s.saison
                            )
                          )
                      )
                    )
                    else '{}'::jsonb
                  end as ligne
                from (
                  select c0.* from public.signalements_comptes c0
                  where c0.signalement = s.id
                  order by c0.joueur
                  limit 21
                ) as c
                left join public.places p on p.joueur = c.joueur and p.saison = s.saison
                left join auth.users u on u.id = c.joueur
                cross join lateral (
                  select public.vitrine_de(s.saison, c.joueur) as vitrine
                ) as carte
                cross join lateral public.butin_entre(
                  s.saison,
                  c.joueur,
                  array(
                    select o.joueur from public.signalements_comptes o
                    where o.signalement = s.id and o.joueur <> c.joueur
                    order by o.joueur
                    limit 21
                  )
                ) as b
              ) as compte
            )
          ) as ligne
        from public.signalements_triche s
        where s.saison = p_saison
          and s.etat = 'a_regarder'
          and (p_amis or s.sorte <> 'amis_pillages')
        order by s.id
        limit 50
      ) as ouvert
    ), '[]'::jsonb),
    'sanctions', coalesce((
      select jsonb_agg(recente.ligne order by recente.id desc)
      from (
        select
          sa.id,
          jsonb_build_object(
            'id', sa.id,
            'nom', public.vitrine_de(sa.saison, sa.joueur) ->> 'name',
            'sorte', sa.sorte,
            'role', sa.role,
            'etat', sa.etat,
            'par', sa.par,
            'creeLe', floor(extract(epoch from sa.cree_le) * 1000)::bigint,
            'vue', sa.vue_le is not null
          ) as ligne
        from public.sanctions sa
        where sa.saison = p_saison
          and (p_amis or sa.sorte <> 'avertissement_pille')
        order by sa.id desc
        limit 50
      ) as recente
    ), '[]'::jsonb),
    'mesures', jsonb_build_object(
      'ecartes', (
        select count(*) from public.signalements_triche st
        where st.saison = p_saison and st.etat = 'ecarte'
      ),
      'juges', (
        select count(*) from public.signalements_triche st
        where st.saison = p_saison and st.etat = 'juge'
      ),
      'avertissements', (
        select count(*) from public.sanctions sa
        where sa.saison = p_saison
          and (sa.sorte = 'avertissement' or p_amis and sa.sorte = 'avertissement_pille')
      ),
      'parLeJeu', (
        select count(*) from public.sanctions sa
        where sa.saison = p_saison
          and sa.par = 'jeu'
          and (p_amis or sa.sorte <> 'avertissement_pille')
      ),
      'vues', (
        select count(*) from public.sanctions sa
        where sa.saison = p_saison
          and sa.vue_le is not null
          and (p_amis or sa.sorte <> 'avertissement_pille')
      )
    ) || case
      when p_amis then jsonb_build_object(
        'amisPilles',
        (
          select count(*)
          from public.signalements_comptes c
          join public.signalements_triche st on st.id = c.signalement
          where st.saison = p_saison
            and st.sorte = 'amis_pillages'
            and st.etat = 'juge'
            and c.verdict = 'nourrissiere'
        )
      )
      else '{}'::jsonb
    end,
    'marquesDuJour', (
      select count(*) from public.marques_adresse m
      where m.joueur = p_joueur and m.jour = p_aujourdhui
    )
  );
end;
$$;

create function public.lire_triche_et_amis (
  p_joueur uuid,
  p_saison bigint,
  p_aujourdhui date,
  p_ecart integer
) returns jsonb
language sql
security definer
set search_path = ''
as $$
  select public.vue_triche(p_joueur, p_saison, p_aujourdhui, p_ecart, true);
$$;

create or replace function public.lire_triche_et_sanctions (
  p_joueur uuid,
  p_saison bigint,
  p_aujourdhui date,
  p_ecart integer
) returns jsonb
language sql
security definer
set search_path = ''
as $$
  select public.vue_triche(p_joueur, p_saison, p_aujourdhui, p_ecart, false);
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

revoke all on function
  public.pillages_sans_retour (bigint, text, uuid, uuid, bigint, bigint),
  public.signalement_d_amis (bigint, uuid, uuid),
  public.meme_adresse_signalee (bigint, uuid, uuid),
  public.ami_pille_prevenu (bigint, uuid, uuid),
  public.avertir_ami_pille (bigint, uuid, bigint, text),
  public.signaler_amis (bigint, uuid, uuid, integer, uuid),
  public.regler_attaque (uuid, jsonb, jsonb, jsonb, bigint, integer, integer),
  public.juger_signalement (uuid, bigint, jsonb, integer),
  public.avertissements_ami (uuid, bigint, bigint, bigint, integer, integer),
  public.voir_avertissement_ami (uuid, bigint, bigint),
  public.vue_triche (uuid, bigint, date, integer, boolean),
  public.lire_triche_et_amis (uuid, bigint, date, integer),
  public.lire_triche_et_sanctions (uuid, bigint, date, integer)
from public, anon, authenticated;
grant execute on function
  public.regler_attaque (uuid, jsonb, jsonb, jsonb, bigint, integer, integer),
  public.juger_signalement (uuid, bigint, jsonb, integer),
  public.avertissements_ami (uuid, bigint, bigint, bigint, integer, integer),
  public.voir_avertissement_ami (uuid, bigint, bigint),
  public.lire_triche_et_amis (uuid, bigint, date, integer),
  public.lire_triche_et_sanctions (uuid, bigint, date, integer)
to service_role;
revoke all on function
  public.pillages_sans_retour (bigint, text, uuid, uuid, bigint, bigint),
  public.signalement_d_amis (bigint, uuid, uuid),
  public.meme_adresse_signalee (bigint, uuid, uuid),
  public.ami_pille_prevenu (bigint, uuid, uuid),
  public.avertir_ami_pille (bigint, uuid, bigint, text),
  public.signaler_amis (bigint, uuid, uuid, integer, uuid),
  public.vue_triche (uuid, bigint, date, integer, boolean),
  public.porter_la_partie (uuid, uuid, integer, integer, integer, integer)
from public, anon, authenticated, service_role;
