-- La saison se ferme (R-139, étape A, tâche A2 ; spécification 2026-11-30-fin-de-saison-design,
-- partie 4.3) : chaque partie est figée à la fin de la saison, même celle d'un joueur qui dort,
-- et son résultat est gardé pour le classement de la saison et le podium.
--
-- Le moteur (TypeScript) avance chaque partie et calcule son résultat et sa clé de classement ;
-- la base ne fait que garder, prendre par lots et trier (règle B-03). Aucun chiffre d'équilibrage
-- ici : la taille d'un monde, la taille d'un lot, le nombre d'essais, la durée de réservation et
-- la date d'effacement arrivent en paramètres, depuis `packages/data`.
--
-- Ce que fait cette migration :
-- - `fins_de_saison` : une ligne par joueur et par saison, la file des parties à figer puis leur
--   résultat. Elle grandit avec le nombre de joueurs : effacée 30 jours après la fin de la saison
--   (accord écrit du propriétaire, ADR 0027, question 16 : « oui »), par
--   `effacer_saisons_finies` (règle B-13). Effacée avec le compte du joueur, elle suit aussi
--   `transferer` (règle C-09).
-- - `clotures_monde` : une ligne par monde et par saison, qui dit que la file de ce monde est
--   remplie. Aucun compteur n'y est tenu à chaque lot. Effacée quand plus aucune partie figée
--   de sa saison ne reste.
-- - `prendre_lot_a_figer` travaille dans le monde du joueur qui demande : la première fois, elle
--   remplit la file de ce monde (au plus la taille d'un monde) ; puis elle prend un lot sans
--   attendre les lignes qu'un autre traite (`skip locked`, règle B-28), par joueur croissant
--   (règle B-29), et le réserve un moment. Une ligne prise trop de fois sans être figée est mise
--   de côté : elle n'est plus reprise et ne bloque pas les autres. Une saison assez vieille pour
--   être effacée n'est plus figée : la file ne se remplit pas à nouveau après l'effacement.
-- - `ecrire_lot_fige` écrit tout un lot en un appel : la partie (avec son numéro de version,
--   règle B-06), puis sa ligne de `fins_de_saison`, sa vitrine et sa planche : la partie avant
--   sa ligne, comme `transferer` (règle B-29). Une partie dont la
--   version a bougé entre-temps n'est pas écrite : elle sera reprise.
--
-- Compatibilité (règles B-11, C-16) : rien de ce que le serveur en ligne appelle ne change, sauf
-- `transferer`, recréée avec les mêmes paramètres et la même réponse.

-- 1. La file des parties à figer, puis leur résultat.
create table public.fins_de_saison (
  saison bigint not null references public.saisons (id) on delete cascade,
  joueur uuid not null references auth.users (id) on delete cascade,
  monde integer not null check (monde >= 1),
  place integer not null check (place >= 0),
  pris_le timestamptz not null,
  -- Combien de fois la ligne a été prise sans être figée, et jusqu'à quand elle est réservée.
  essais integer not null default 0 check (essais >= 0),
  reservee_jusqu_a timestamptz,
  -- La partie figée à la fin (état sérialisé par le moteur) et son résultat ; nuls tant qu'elle
  -- n'est pas figée.
  etat jsonb,
  resultat jsonb,
  -- La clé de classement de la saison, fabriquée par le moteur : la plus grande passe devant.
  cle text check (char_length(cle) <= 80 and cle !~ '[^0-9]'),
  figee_le timestamptz,
  primary key (saison, joueur),
  check ((etat is null) = (resultat is null) and (etat is null) = (cle is null))
);

-- Les lignes encore à figer d'un monde, dans l'ordre des joueurs : ce que prend un lot.
create index fins_a_figer on public.fins_de_saison (saison, monde, joueur) where etat is null;
-- Le classement de la saison, lu par sa clé (étape A, tâche A4).
create index fins_par_cle on public.fins_de_saison (saison, cle desc) where cle is not null;
-- L'effacement avec le compte et le transfert passent par le joueur.
create index fins_par_joueur on public.fins_de_saison (joueur);

alter table public.fins_de_saison enable row level security;
revoke all on table public.fins_de_saison from public, anon, authenticated;

-- 2. Les mondes dont la file est remplie.
create table public.clotures_monde (
  saison bigint not null references public.saisons (id) on delete cascade,
  monde integer not null check (monde >= 1),
  preparee_le timestamptz not null default now(),
  primary key (saison, monde)
);

alter table public.clotures_monde enable row level security;
revoke all on table public.clotures_monde from public, anon, authenticated;

-- 3. Prendre un lot de parties à figer, dans le monde du joueur qui demande. Renvoie
-- `{ "monde": …, "lot": [{ "joueur", "place", "prisLe", "etat", "version" }, …] }` (le lot par
-- joueur croissant), ou nul si le joueur n'a pas de place dans cette saison.
create function public.prendre_lot_a_figer (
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

  -- Une saison assez vieille pour être effacée n'est plus figée (B-13) : sinon, après
  -- l'effacement, la requête suivante remplirait la file à nouveau. `p_effacer_avant` est la
  -- date que le serveur donne aussi à `effacer_saisons_finies`.
  if exists (select 1 from public.saisons s where s.id = p_saison and s.debut < p_effacer_avant) then
    return null;
  end if;

  select p.monde into v_monde from public.places p where p.joueur = p_joueur and p.saison = p_saison;
  if not found then
    return null;
  end if;

  -- La première fois, la file du monde est remplie : une ligne par partie de ce monde, au plus
  -- la taille d'un monde. Une place sans partie (sa création a échoué) n'a rien à figer.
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

-- 4. Écrire un lot figé, en un appel. Chaque ligne : `{ "joueur", "version", "etat", "resultat",
-- "cle", "carte", "planche" }` (`carte` et `planche` peuvent être nulles). `p_debut` est le début
-- de la saison en millisecondes, la clé des planches. Renvoie le nombre de parties figées.
create function public.ecrire_lot_fige (p_saison bigint, p_debut bigint, p_lignes jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ligne jsonb;
  v_joueur uuid;
  v_monde integer;
  v_place integer;
  v_figees integer := 0;
begin
  if jsonb_typeof(p_lignes) is distinct from 'array' or jsonb_array_length(p_lignes) > 100 then
    raise exception 'ecrire_lot_fige : au plus 100 lignes';
  end if;

  -- Par joueur croissant, comme le lot a été pris : les verrous dans un ordre fixe (B-29).
  for v_ligne in
    select l.value from jsonb_array_elements(p_lignes) l order by (l.value ->> 'joueur')::uuid
  loop
    v_joueur := (v_ligne ->> 'joueur')::uuid;
    if jsonb_typeof(v_ligne -> 'etat') is distinct from 'object'
      or jsonb_typeof(v_ligne -> 'resultat') is distinct from 'object'
      or jsonb_typeof(v_ligne -> 'version') is distinct from 'number' then
      raise exception 'ecrire_lot_fige : ligne illisible';
    end if;

    -- La partie d'abord, puis sa ligne de `fins_de_saison` : le même ordre que `transferer`
    -- (B-29). La partie n'est écrite que si sa version n'a pas bougé depuis que le lot l'a lue
    -- (B-06).
    perform 1 from public.etats_joueur e
    where e.joueur = v_joueur and e.saison = p_saison
      and e.version = (v_ligne ->> 'version')::integer
    for update;
    if not found then
      continue;
    end if;

    -- La ligne doit être encore à figer ; sinon un autre l'a déjà fait.
    select f.monde, f.place into v_monde, v_place
    from public.fins_de_saison f
    where f.saison = p_saison and f.joueur = v_joueur and f.etat is null
    for update;
    if not found then
      continue;
    end if;

    update public.etats_joueur
    set etat = v_ligne -> 'etat', version = version + 1, mis_a_jour = now()
    where joueur = v_joueur;

    update public.fins_de_saison
    set etat = v_ligne -> 'etat',
      resultat = v_ligne -> 'resultat',
      cle = v_ligne ->> 'cle',
      figee_le = now(),
      reservee_jusqu_a = null
    where saison = p_saison and joueur = v_joueur;

    if jsonb_typeof(v_ligne -> 'carte') = 'object' then
      insert into public.vitrines (saison, monde, place, joueur, carte, mis_a_jour)
      values (p_saison, v_monde, v_place, v_joueur, v_ligne -> 'carte', now())
      on conflict (saison, monde, place) do update
        set joueur = excluded.joueur, carte = excluded.carte, mis_a_jour = excluded.mis_a_jour;
    end if;

    if jsonb_typeof(v_ligne -> 'planche') = 'object' then
      insert into public.planches (joueur, saison, planche)
      values (v_joueur, p_debut, v_ligne -> 'planche')
      on conflict (joueur, saison) do update set planche = excluded.planche, mis_a_jour = now();
    end if;

    v_figees := v_figees + 1;
  end loop;
  return v_figees;
end;
$$;

-- 5. L'effacement, 30 jours après la fin de la saison (ADR 0027, question 16 : « oui »). Le
-- serveur donne la date : toute saison commencée avant `p_debut_avant` est assez vieille. Par
-- lots de `p_limite` lignes au plus. Renvoie le nombre de lignes effacées.
create function public.effacer_saisons_finies (p_debut_avant timestamptz, p_limite integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_parties integer;
  v_mondes integer;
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

  -- Les mondes d'une saison dont toutes les parties figées sont effacées n'ont plus de file. La
  -- recherche passe par la clé de `fins_de_saison`, qui commence par la saison (B-12).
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

  return v_parties + v_mondes;
end;
$$;

-- 6. Le transfert d'une partie anonyme vers un compte : sa partie figée la suit aussi.
create or replace function public.transferer (p_de uuid, p_vers uuid) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cible jsonb;
begin
  if p_de = p_vers then
    return false;
  end if;
  if not exists (select 1 from auth.users where id = p_de and is_anonymous) then
    return false;
  end if;
  if not exists (select 1 from public.etats_joueur where joueur = p_de) then
    return false;
  end if;

  select etat into v_cible from public.etats_joueur where joueur = p_vers for update;
  if found then
    if coalesce((v_cible -> 'counters' ->> 'harvests')::bigint, 0) > 0 then
      return false;
    end if;
    delete from public.ordres where joueur = p_vers;
    delete from public.etats_joueur where joueur = p_vers;
  end if;

  update public.etats_joueur
  set joueur = p_vers, version = version + 1, mis_a_jour = now()
  where joueur = p_de;
  update public.ordres set joueur = p_vers where joueur = p_de;
  -- La partie de `p_vers` (s'il en avait une) n'existe plus : sa place et ses parties figées
  -- non plus.
  delete from public.places where joueur = p_vers;
  update public.places set joueur = p_vers where joueur = p_de;
  delete from public.fins_de_saison where joueur = p_vers;
  update public.fins_de_saison set joueur = p_vers where joueur = p_de;
  return true;
end;
$$;

-- 7. Les droits : les fonctions nouvelles sont fermées aux joueurs (règle B-10).
revoke all on function
  public.prendre_lot_a_figer (bigint, uuid, integer, integer, integer, integer, timestamptz),
  public.ecrire_lot_fige (bigint, bigint, jsonb),
  public.effacer_saisons_finies (timestamptz, integer)
from public, anon, authenticated;

grant execute on function
  public.prendre_lot_a_figer (bigint, uuid, integer, integer, integer, integer, timestamptz),
  public.ecrire_lot_fige (bigint, bigint, jsonb),
  public.effacer_saisons_finies (timestamptz, integer)
to service_role;
