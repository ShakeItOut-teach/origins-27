-- Le classement de la saison et le podium (R-139, étape A, tâche A4 ; spécification
-- 2026-11-30-fin-de-saison-design, partie 4.3, points 3 à 7).
--
-- Le moteur (TypeScript) compte chaque monde : le rang de chacun dans son monde, et les lignes de
-- ce monde qui peuvent monter sur le podium (bannières, premier de chaque catégorie, APEX de
-- chaque lignée, ADR 0056), chacune avec sa clé. La base ne fait que garder, trier par ces clés
-- et numéroter (règle B-03). Aucun chiffre d'équilibrage ici : la taille d'un monde, le nombre
-- d'essais, les places du podium et la taille des lots arrivent en paramètres, depuis
-- `packages/data`.
--
-- Ce que fait cette migration :
-- - `fins_de_saison` reçoit le rang dans son monde et le rang dans la saison ;
--   `clotures_monde` dit quand un monde a été compté.
-- - `podium_lignes` : les lignes de travail des mondes comptés (au plus une vingtaine par monde),
--   lues par index, la plus grande clé d'abord. `podium_lignees` : le compte des lignées sorties
--   des eaux dans la saison, une ligne par lignée. Les deux sont effacées 30 jours après la fin,
--   par lots, avec les parties figées (`effacer_saisons_finies`, règle B-13).
-- - `podiums` : une ligne par saison. Elle garde le premier monde pas encore compté, puis le
--   podium, copié une fois quand tous les mondes sont comptés, puis où en est la numérotation
--   des rangs de la saison. Elle n'a aucun identifiant de joueur (règle C-09) et reste.
-- - `monde_a_compter` dit ce qu'une requête peut faire pour la clôture : compter un monde (et
--   rend ses parties figées), faire avancer le podium, numéroter des rangs, ou rien.
-- - `ecrire_monde_compte` écrit le décompte d'un monde en un appel, puis fait avancer le podium.
--   Les verrous, toujours dans cet ordre (règle B-29) : la ligne de la saison de `podiums`, la
--   ligne du monde dans `clotures_monde`, ses parties figées par joueur croissant, les compteurs
--   de lignées par identifiant croissant.
-- - `numeroter_rangs` numérote un lot de rangs de la saison, dans l'ordre de la clé, une fois le
--   podium prêt ; un seul lot à la fois, les autres requêtes ne l'attendent pas (`skip locked`).
-- - `prendre_lot_a_figer` : quand le monde du joueur est déjà compté, le lot est pris dans le
--   premier monde pas encore compté.
--
-- Compatibilité (règles B-11, C-16) : `prendre_lot_a_figer` et `effacer_saisons_finies` sont
-- recréées avec les mêmes paramètres et la même réponse ; le reste est nouveau.

-- 1. Le rang de chacun, et les mondes comptés.
alter table public.fins_de_saison
  add column rang_monde integer check (rang_monde >= 1),
  add column rang_saison integer check (rang_saison >= 1);

-- Les parties figées d'un monde, que son décompte lit (au plus la taille d'un monde).
create index fins_figees_par_monde on public.fins_de_saison (saison, monde, joueur)
  where cle is not null;

alter table public.clotures_monde add column comptee_le timestamptz;

-- 2. Les lignes de travail des mondes comptés. La clé contient le monde : deux mondes n'ont
-- jamais la même.
create table public.podium_lignes (
  saison bigint not null references public.saisons (id) on delete cascade,
  sorte text not null check (char_length(sorte) <= 40 and sorte ~ '^[a-z]+(:[a-zA-Z]+)?$'),
  cle text not null check (char_length(cle) <= 80 and cle ~ '^[0-9]+$'),
  monde integer not null check (monde >= 1),
  entree jsonb not null,
  primary key (saison, sorte, cle)
);

alter table public.podium_lignes enable row level security;
revoke all on table public.podium_lignes from public, anon, authenticated;

create table public.podium_lignees (
  saison bigint not null references public.saisons (id) on delete cascade,
  lignee text not null check (lignee ~ '^[a-zA-Z]{1,40}$'),
  nombre integer not null check (nombre >= 0),
  primary key (saison, lignee)
);

alter table public.podium_lignees enable row level security;
revoke all on table public.podium_lignees from public, anon, authenticated;

-- 3. Le podium de chaque saison. Comme les planches, il survit à l'effacement des tables de
-- saison : aucune cascade depuis `saisons` (spécification, partie 11).
create table public.podiums (
  saison bigint primary key,
  prochain_monde integer not null default 1 check (prochain_monde >= 1),
  pret_le timestamptz,
  podium jsonb,
  rangs_numerotes integer not null default 0 check (rangs_numerotes >= 0),
  derniere_cle text check (char_length(derniere_cle) <= 80 and derniere_cle ~ '^[0-9]+$'),
  rangs_finis_le timestamptz,
  check ((pret_le is null) = (podium is null)),
  check (rangs_finis_le is null or pret_le is not null)
);

alter table public.podiums enable row level security;
revoke all on table public.podiums from public, anon, authenticated;

-- 4. Un monde est prêt à compter quand sa file est remplie, qu'il n'est pas encore compté, et
-- qu'aucune de ses parties n'attend d'être figée : celles mises de côté (trop d'essais) ne
-- l'arrêtent pas, celles réservées par un lot en cours si.
create function public.monde_pret (p_saison bigint, p_monde integer, p_essais integer)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
      select 1 from public.clotures_monde c
      where c.saison = p_saison and c.monde = p_monde and c.comptee_le is null
    )
    and not exists (
      select 1 from public.fins_de_saison f
      where f.saison = p_saison and f.monde = p_monde and f.etat is null
        and (f.essais < p_essais or f.reservee_jusqu_a > now())
    );
$$;

-- Un monde qui n'a rien à figer : aucune de ses places n'a de partie (partie 4.3, point 6).
create function public.monde_sans_partie (p_saison bigint, p_monde integer)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1 from public.places p
    join public.etats_joueur e on e.joueur = p.joueur and e.saison = p.saison
    where p.saison = p_saison and p.monde = p_monde
  );
$$;

-- Un monde déjà compté, ou qui n'a rien à compter : le podium peut passer au suivant.
create function public.monde_passe (p_saison bigint, p_monde integer)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
      select 1 from public.clotures_monde c
      where c.saison = p_saison and c.monde = p_monde and c.comptee_le is not null
    )
    or (
      not exists (
        select 1 from public.clotures_monde c where c.saison = p_saison and c.monde = p_monde
      )
      and public.monde_sans_partie(p_saison, p_monde)
    );
$$;

-- 5. Ce qu'une requête peut faire pour la clôture. Renvoie `{ "etat": "compter", "monde", "lignes":
-- [{ "joueur", "cle", "resultat" }] }`, `{ "etat": "avancer" }`, `{ "etat": "numeroter" }`,
-- `{ "etat": "fini" }`, ou nul s'il n'y a qu'à attendre (des parties restent à figer).
create function public.monde_a_compter (
  p_saison bigint,
  p_joueur uuid,
  p_taille_monde integer,
  p_essais integer
) returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_pret timestamptz;
  v_finis timestamptz;
  v_prochain integer;
  v_ouvert integer;
  v_monde integer;
  v_lignes jsonb;
begin
  if p_taille_monde is null or p_taille_monde not between 1 and 10000
    or p_essais is null or p_essais not between 1 and 100 then
    raise exception 'monde_a_compter : paramètres hors bornes';
  end if;

  select p.pret_le, p.rangs_finis_le, p.prochain_monde into v_pret, v_finis, v_prochain
  from public.podiums p where p.saison = p_saison;
  if v_finis is not null then
    return jsonb_build_object('etat', 'fini');
  end if;
  if v_pret is not null then
    return jsonb_build_object('etat', 'numeroter');
  end if;

  select p.monde into v_monde from public.places p
  where p.joueur = p_joueur and p.saison = p_saison;
  if not found then
    return null;
  end if;
  -- Son monde déjà compté : la requête aide le premier monde pas encore compté.
  if exists (
    select 1 from public.clotures_monde c
    where c.saison = p_saison and c.monde = v_monde and c.comptee_le is not null
  ) then
    v_monde := coalesce(v_prochain, 1);
  end if;

  select s.monde_ouvert into v_ouvert from public.saisons s where s.id = p_saison;
  if v_monde > v_ouvert or public.monde_passe(p_saison, v_monde) then
    return jsonb_build_object('etat', 'avancer');
  end if;
  if not public.monde_pret(p_saison, v_monde, p_essais) then
    return null;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
      'joueur', f.joueur, 'cle', f.cle, 'resultat', f.resultat
    ) order by f.joueur), '[]'::jsonb)
  into v_lignes
  from (
    select x.joueur, x.cle, x.resultat from public.fins_de_saison x
    where x.saison = p_saison and x.monde = v_monde and x.cle is not null
    order by x.joueur
    limit p_taille_monde
  ) f;
  return jsonb_build_object('etat', 'compter', 'monde', v_monde, 'lignes', v_lignes);
end;
$$;

-- 6. Faire avancer le podium : il passe au plus `p_pas` mondes comptés ou vides. Quand il dépasse
-- le dernier monde ouvert, le podium est copié une fois : les `p_joueurs` premiers de la saison,
-- les premières lignes de chaque sorte (`p_sortes` : `[{ "sorte", "nombre" }]`, dans l'ordre où
-- le podium les montre) et le compte des lignées. Renvoie vrai si le podium est prêt.
create function public.avancer_podium (
  p_saison bigint,
  p_pas integer,
  p_sortes jsonb,
  p_joueurs integer
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pret timestamptz;
  v_monde integer;
  v_ouvert integer;
  v_pas integer := 0;
begin
  if p_pas is null or p_pas not between 1 and 100
    or p_joueurs is null or p_joueurs not between 1 and 10
    or jsonb_typeof(p_sortes) is distinct from 'array' or jsonb_array_length(p_sortes) > 50
    or exists (
      select 1 from jsonb_array_elements(p_sortes) s
      where jsonb_typeof(s.value -> 'nombre') is distinct from 'number'
        or (s.value ->> 'nombre')::integer not between 1 and 10
    ) then
    raise exception 'avancer_podium : paramètres hors bornes';
  end if;

  -- Un podium prêt se voit sans verrou (B-14) : personne n'attend la ligne de la saison.
  if exists (select 1 from public.podiums p where p.saison = p_saison and p.pret_le is not null) then
    return true;
  end if;
  -- Occupée, une autre requête fait avancer le podium : celle-ci n'attend pas (B-14).
  insert into public.podiums (saison) values (p_saison) on conflict do nothing;
  select p.pret_le, p.prochain_monde into v_pret, v_monde
  from public.podiums p where p.saison = p_saison for update skip locked;
  if not found then
    return false;
  end if;
  if v_pret is not null then
    return true;
  end if;

  select s.monde_ouvert into v_ouvert from public.saisons s where s.id = p_saison;
  while v_monde <= v_ouvert and v_pas < p_pas and public.monde_passe(p_saison, v_monde) loop
    v_monde := v_monde + 1;
    v_pas := v_pas + 1;
  end loop;

  if v_monde <= v_ouvert then
    update public.podiums set prochain_monde = v_monde where saison = p_saison;
    return false;
  end if;

  update public.podiums
  set prochain_monde = v_monde,
    pret_le = now(),
    podium = jsonb_build_object(
      'joueurs', (
        select coalesce(jsonb_agg(jsonb_build_object(
            'monde', t.monde, 'resultat', t.resultat
          ) order by t.cle desc), '[]'::jsonb)
        from (
          select f.monde, f.resultat, f.cle from public.fins_de_saison f
          where f.saison = p_saison and f.cle is not null
          order by f.cle desc
          limit p_joueurs
        ) t
      ),
      'lignes', (
        select coalesce(jsonb_agg(jsonb_build_object(
            'sorte', s.value ->> 'sorte', 'entree', l.entree
          ) order by s.n, l.cle desc), '[]'::jsonb)
        from jsonb_array_elements(p_sortes) with ordinality as s(value, n)
        cross join lateral (
          select pl.cle, pl.entree from public.podium_lignes pl
          where pl.saison = p_saison and pl.sorte = s.value ->> 'sorte'
          order by pl.cle desc
          limit (s.value ->> 'nombre')::integer
        ) l
      ),
      'lignees', (
        select coalesce(jsonb_agg(jsonb_build_object(
            'lignee', g.lignee, 'nombre', g.nombre
          ) order by g.lignee), '[]'::jsonb)
        from (
          select g.lignee, g.nombre from public.podium_lignees g
          where g.saison = p_saison and g.nombre > 0
          order by g.lignee
          limit 50
        ) g
      )
    )
  where saison = p_saison;
  return true;
end;
$$;

-- 7. Écrire le décompte d'un monde, en un appel, puis faire avancer le podium. `p_rangs` :
-- `[{ "joueur", "rang" }]` ; `p_lignes` : `[{ "sorte", "cle", "entree" }]` ; `p_lignees` :
-- `[{ "lignee", "nombre" }]`. Un monde déjà compté, ou qui n'est plus prêt, n'est pas réécrit.
-- Renvoie vrai si le podium est prêt.
create function public.ecrire_monde_compte (
  p_saison bigint,
  p_monde integer,
  p_rangs jsonb,
  p_lignes jsonb,
  p_lignees jsonb,
  p_essais integer,
  p_pas integer,
  p_sortes jsonb,
  p_joueurs integer
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_lignee record;
begin
  if jsonb_typeof(p_rangs) is distinct from 'array' or jsonb_array_length(p_rangs) > 10000
    or jsonb_typeof(p_lignes) is distinct from 'array' or jsonb_array_length(p_lignes) > 50
    or jsonb_typeof(p_lignees) is distinct from 'array' or jsonb_array_length(p_lignees) > 50
    or p_essais is null or p_essais not between 1 and 100 then
    raise exception 'ecrire_monde_compte : paramètres hors bornes';
  end if;

  -- Sans verrou d'abord (B-14) : un podium prêt, ou un monde déjà compté, ne fait attendre
  -- personne sur la ligne de la saison.
  if exists (select 1 from public.podiums p where p.saison = p_saison and p.pret_le is not null) then
    return true;
  end if;
  if exists (
    select 1 from public.clotures_monde c
    where c.saison = p_saison and c.monde = p_monde and c.comptee_le is not null
  ) then
    return public.avancer_podium(p_saison, p_pas, p_sortes, p_joueurs);
  end if;

  -- Les verrous dans l'ordre (B-29) : la saison, puis le monde. La ligne de la saison occupée,
  -- une autre requête écrit un monde : celle-ci rend la main, la suivante reprendra (B-14).
  insert into public.podiums (saison) values (p_saison) on conflict do nothing;
  perform 1 from public.podiums p where p.saison = p_saison for update skip locked;
  if not found then
    return false;
  end if;
  perform 1 from public.clotures_monde c
  where c.saison = p_saison and c.monde = p_monde for update;

  if public.monde_pret(p_saison, p_monde, p_essais) then
    -- Ses parties figées, par joueur croissant (B-29), avant de les écrire.
    perform 1 from public.fins_de_saison f
    where f.saison = p_saison and f.monde = p_monde and f.cle is not null
    order by f.joueur
    for update;

    update public.fins_de_saison f
    set rang_monde = r.rang
    from jsonb_to_recordset(p_rangs) as r(joueur uuid, rang integer)
    where f.saison = p_saison and f.monde = p_monde and f.joueur = r.joueur
      and f.cle is not null;

    insert into public.podium_lignes (saison, sorte, cle, monde, entree)
    select p_saison, l.sorte, l.cle, p_monde, l.entree
    from jsonb_to_recordset(p_lignes) as l(sorte text, cle text, entree jsonb)
    on conflict do nothing;

    for v_lignee in
      select g.lignee, g.nombre
      from jsonb_to_recordset(p_lignees) as g(lignee text, nombre integer)
      order by g.lignee
    loop
      insert into public.podium_lignees (saison, lignee, nombre)
      values (p_saison, v_lignee.lignee, v_lignee.nombre)
      on conflict (saison, lignee) do update
        set nombre = public.podium_lignees.nombre + excluded.nombre;
    end loop;

    update public.clotures_monde set comptee_le = now()
    where saison = p_saison and monde = p_monde;
  end if;

  return public.avancer_podium(p_saison, p_pas, p_sortes, p_joueurs);
end;
$$;

-- 8. Numéroter un lot de rangs de la saison, dans l'ordre de la clé, une fois le podium prêt.
-- Chaque lot reprend où le précédent s'est arrêté. Renvoie le nombre de rangs numérotés.
create function public.numeroter_rangs (p_saison bigint, p_lot integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_numerotes integer;
  v_derniere text;
  v_joueurs uuid[];
  v_cles text[];
  v_nombre integer;
begin
  if p_lot is null or p_lot not between 1 and 1000 then
    raise exception 'numeroter_rangs : paramètres hors bornes';
  end if;

  -- Un seul lot à la fois : les autres requêtes ne l'attendent pas.
  select p.rangs_numerotes, p.derniere_cle into v_numerotes, v_derniere
  from public.podiums p
  where p.saison = p_saison and p.pret_le is not null and p.rangs_finis_le is null
  for update skip locked;
  if not found then
    return 0;
  end if;

  -- Le lot suivant, dans l'ordre de la clé, la plus grande d'abord.
  select coalesce(array_agg(t.joueur order by t.cle desc), '{}'),
    coalesce(array_agg(t.cle order by t.cle desc), '{}')
  into v_joueurs, v_cles
  from (
    select f.joueur, f.cle from public.fins_de_saison f
    where f.saison = p_saison and f.cle is not null
      and (v_derniere is null or f.cle < v_derniere)
    order by f.cle desc
    limit p_lot
  ) t;
  v_nombre := coalesce(array_length(v_joueurs, 1), 0);

  -- Ses lignes, verrouillées par joueur croissant (B-29), puis numérotées dans l'ordre de la clé.
  perform 1 from public.fins_de_saison f
  where f.saison = p_saison and f.joueur = any (v_joueurs)
  order by f.joueur
  for update;
  update public.fins_de_saison f
  set rang_saison = v_numerotes + u.n
  from unnest(v_joueurs) with ordinality as u(joueur, n)
  where f.saison = p_saison and f.joueur = u.joueur;

  update public.podiums
  set rangs_numerotes = v_numerotes + v_nombre,
    derniere_cle = coalesce(v_cles[v_nombre], v_derniere),
    rangs_finis_le = case when v_nombre < p_lot then now() end
  where saison = p_saison;
  return v_nombre;
end;
$$;

-- 9. Ce que le joueur lit : le podium (nul tant qu'il se compte), et sa propre ligne (son monde,
-- ses rangs, son résultat ; nulle s'il n'a pas de partie figée).
create function public.lire_podium (p_saison bigint, p_joueur uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'podium', (select p.podium from public.podiums p where p.saison = p_saison),
    'joueur', (
      select jsonb_build_object(
        'monde', f.monde,
        'rangMonde', f.rang_monde,
        'rangSaison', f.rang_saison,
        'resultat', f.resultat
      )
      from public.fins_de_saison f
      where f.saison = p_saison and f.joueur = p_joueur and f.cle is not null
    )
  );
$$;

-- 10. La mesure de la clôture, pour un gardien seulement (spécification, partie 13).
create function public.statistiques_cloture (p_joueur uuid, p_saison bigint, p_essais integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.gardiens where joueur = p_joueur) then
    return null;
  end if;
  return jsonb_build_object(
    'aFiger', (
      select count(*) from public.fins_de_saison f
      where f.saison = p_saison and f.etat is null and f.essais < p_essais
    ),
    'figees', (
      select count(*) from public.fins_de_saison f where f.saison = p_saison and f.etat is not null
    ),
    'deCote', (
      select count(*) from public.fins_de_saison f
      where f.saison = p_saison and f.etat is null and f.essais >= p_essais
    ),
    'mondes', (select count(*) from public.clotures_monde c where c.saison = p_saison),
    'mondesComptes', (
      select count(*) from public.clotures_monde c
      where c.saison = p_saison and c.comptee_le is not null
    ),
    'podiumPret', exists (
      select 1 from public.podiums p where p.saison = p_saison and p.pret_le is not null
    ),
    'rangs', coalesce((select p.rangs_numerotes from public.podiums p where p.saison = p_saison), 0)
  );
end;
$$;

-- 11. Prendre un lot à figer : quand le monde du joueur est déjà compté, le lot est pris dans le
-- premier monde pas encore compté, pour qu'un monde où personne ne revient avance quand même
-- (partie 4.3, point 3). Le reste est celui de la tâche A2.
create or replace function public.prendre_lot_a_figer (
  p_saison bigint,
  p_joueur uuid,
  p_taille_monde integer,
  p_lot integer,
  p_essais integer,
  p_reserve_secondes integer,
  p_effacer_avant timestamptz
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_monde integer;
  v_lot jsonb;
begin
  if p_taille_monde is null or p_taille_monde not between 1 and 10000
    or p_lot is null or p_lot not between 1 and 100
    or p_essais is null or p_essais not between 1 and 100
    or p_reserve_secondes is null or p_reserve_secondes not between 0 and 3600
    or p_effacer_avant is null then
    raise exception 'prendre_lot_a_figer : paramètres hors bornes';
  end if;

  if exists (select 1 from public.saisons s where s.id = p_saison and s.debut < p_effacer_avant) then
    return null;
  end if;

  select p.monde into v_monde from public.places p where p.joueur = p_joueur and p.saison = p_saison;
  if not found then
    return null;
  end if;

  if exists (
    select 1 from public.clotures_monde c
    where c.saison = p_saison and c.monde = v_monde and c.comptee_le is not null
  ) then
    select p.prochain_monde into v_monde from public.podiums p where p.saison = p_saison;
    if not found or v_monde > (select s.monde_ouvert from public.saisons s where s.id = p_saison)
    then
      return null;
    end if;
  end if;

  insert into public.clotures_monde (saison, monde) values (p_saison, v_monde)
  on conflict do nothing;
  if found then
    insert into public.fins_de_saison (saison, joueur, monde, place, pris_le)
    select p.saison, p.joueur, p.monde, p.place, p.pris_le
    from public.places p
    join public.etats_joueur e on e.joueur = p.joueur and e.saison = p.saison
    where p.saison = p_saison and p.monde = v_monde
    order by p.place
    limit p_taille_monde
    on conflict do nothing;
  end if;

  with pris as (
    select f.saison, f.joueur
    from public.fins_de_saison f
    where f.saison = p_saison
      and f.monde = v_monde
      and f.etat is null
      and f.essais < p_essais
      and (f.reservee_jusqu_a is null or f.reservee_jusqu_a <= now())
    order by f.joueur
    limit p_lot
    for update skip locked
  ),
  reserves as (
    update public.fins_de_saison f
    set essais = f.essais + 1,
      reservee_jusqu_a = now() + make_interval(secs => p_reserve_secondes)
    from pris
    where f.saison = pris.saison and f.joueur = pris.joueur
    returning f.joueur, f.place, f.pris_le
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'joueur', r.joueur,
      'place', r.place,
      'prisLe', (extract(epoch from r.pris_le) * 1000)::bigint,
      'etat', e.etat,
      'version', e.version
    ) order by r.joueur), '[]'::jsonb)
  into v_lot
  from reserves r
  join public.etats_joueur e on e.joueur = r.joueur;

  return jsonb_build_object('monde', v_monde, 'lot', v_lot);
end;
$$;

-- 12. L'effacement, 30 jours après la fin : les lignes de travail du podium et le compte des
-- lignées partent aussi, par lots. Le podium lui-même reste. Le reste est celui de la tâche A2.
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

  return v_parties + v_mondes + v_lignes + v_lignees;
end;
$$;

-- 13. Les droits : les fonctions nouvelles sont fermées aux joueurs (règle B-10).
revoke all on function
  public.monde_pret (bigint, integer, integer),
  public.monde_sans_partie (bigint, integer),
  public.monde_passe (bigint, integer),
  public.monde_a_compter (bigint, uuid, integer, integer),
  public.avancer_podium (bigint, integer, jsonb, integer),
  public.ecrire_monde_compte (bigint, integer, jsonb, jsonb, jsonb, integer, integer, jsonb, integer),
  public.numeroter_rangs (bigint, integer),
  public.lire_podium (bigint, uuid),
  public.statistiques_cloture (uuid, bigint, integer)
from public, anon, authenticated;

grant execute on function
  public.monde_a_compter (bigint, uuid, integer, integer),
  public.avancer_podium (bigint, integer, jsonb, integer),
  public.ecrire_monde_compte (bigint, integer, jsonb, jsonb, jsonb, integer, integer, jsonb, integer),
  public.numeroter_rangs (bigint, integer),
  public.lire_podium (bigint, uuid),
  public.statistiques_cloture (uuid, bigint, integer)
to service_role;
