-- Le tournoi des APEX (ADR 0111 ; spécification 2026-12-15-tournoi-des-apex, parties 4.2 et 11).
--
-- Le moteur (TypeScript) fait l'entrée de chaque APEX quand sa partie est figée, puis joue le
-- tournoi d'un monde quand il le compte : classement, alliances, Hall of Fame et mesure. La base
-- ne fait que garder et rendre (règle B-03). Aucun chiffre d'équilibrage ici : la taille d'un
-- monde arrive en paramètre, depuis `packages/data`.
--
-- Ce que fait cette migration :
-- - `fins_de_saison.tournoi` : l'entrée de l'APEX (`tournamentEntry`), nulle pour une partie qui
--   n'a pas pris pied sur la terre ferme. Écrite par `ecrire_lot_fige` dans le même appel que la
--   partie figée (règle B-06). Elle part avec sa ligne : 30 jours après la fin de la saison
--   (`effacer_saisons_finies`, 28A, règle B-13), avec le compte du joueur, et elle suit
--   `transferer` (règle C-09). Aucune de ces fonctions ne change.
-- - `clotures_monde.tournoi` : le classement du tournoi de ce monde (APEX, alliances, places des
--   humains), écrit par `ecrire_monde_compte` dans le même appel que le compte du monde. Sans
--   identifiant de joueur. Il part avec la ligne du monde, quand plus aucune partie figée de sa
--   saison ne reste (30 jours après la fin).
-- - `palmares` : le Hall of Fame. Une ligne par saison et par monde, écrite une fois, au compte du
--   monde : la bannière gagnante et ses APEX humains, le meilleur APEX, et la mesure (règle C-17).
--   Aucun identifiant de joueur, ni place, ni instant (règle C-09). Elle reste pour toujours
--   (décision du propriétaire, ADR 0111, 26B) : sa règle de garde (règle B-13) est qu'elle ne
--   grandit que d'une ligne par monde et par saison, jamais plus (clé primaire), et qu'aucune
--   cascade ne l'efface avec la saison, comme `podiums`.
-- - `monde_a_compter` rend aussi la place et l'entrée de chaque partie figée du monde, et les
--   places de tous ses humains (au plus la taille d'un monde, règles B-12, B-14).
-- - `ecrire_monde_compte` reçoit le tournoi du monde (`p_tournoi`, facultatif).
-- - `lire_tournoi` : ce que lit le chemin `tournoi`, pour un joueur : son monde, sa place, le
--   classement et le Hall of Fame de son monde (nuls tant que le monde n'est pas compté), et les
--   entrées des APEX de son monde (vides s'il n'est pas lui-même au tournoi), dont le serveur
--   refait ses rencontres. Le serveur ne rend jamais ces entrées au joueur (règle B-18).
--
-- Compatibilité (règles B-11, C-16) : `ecrire_lot_fige` et `monde_a_compter` sont recréées avec
-- les mêmes paramètres ; la première accepte un champ de plus dans chaque ligne, la seconde rend
-- des champs de plus. `ecrire_monde_compte` a un paramètre de plus, nul par défaut : le serveur
-- déjà en ligne l'appelle comme avant, et le monde est compté sans tournoi. Une seule version par
-- nom (règle B-10) : l'ancienne est retirée avant que la nouvelle soit créée.

-- 1. L'entrée de chaque APEX, gardée avec sa partie figée. Bornée : une entrée tient en
-- quelques centaines d'octets.
alter table public.fins_de_saison add column tournoi jsonb;
alter table public.fins_de_saison add constraint fins_tournoi_borne check (
  tournoi is null
  or (jsonb_typeof(tournoi) = 'object' and cle is not null and pg_column_size(tournoi) <= 16384)
);

-- Les places d'un monde, que le compte du monde et la lecture du tournoi lisent, au plus la
-- taille d'un monde.
create index fins_par_monde on public.fins_de_saison (saison, monde, place);

-- 2. Le classement du tournoi de chaque monde, écrit avec son compte. Borné : un monde plein et
-- ses organismes simulés.
alter table public.clotures_monde add column tournoi jsonb;
alter table public.clotures_monde add constraint clotures_tournoi_borne check (
  tournoi is null
  or (
    jsonb_typeof(tournoi) = 'object'
    and comptee_le is not null
    and pg_column_size(tournoi) <= 1048576
  )
);

-- 3. Le Hall of Fame : une ligne par saison et par monde, pour toujours. Comme le podium, il
-- survit à l'effacement des tables de saison : aucune cascade depuis `saisons`.
create table public.palmares (
  saison bigint not null,
  monde integer not null check (monde >= 1),
  -- Ce qui entre au Hall of Fame (`tournamentFame`).
  entree jsonb not null check (jsonb_typeof(entree) = 'object' and pg_column_size(entree) <= 262144),
  -- La mesure du tournoi du monde (`tournamentMeasure`).
  mesure jsonb not null check (jsonb_typeof(mesure) = 'object' and pg_column_size(mesure) <= 16384),
  ecrit_le timestamptz not null default now(),
  primary key (saison, monde)
);

alter table public.palmares enable row level security;
revoke all on table public.palmares from public, anon, authenticated;

-- 4. Écrire un lot figé, en un appel : désormais avec l'entrée de l'APEX. Chaque ligne :
-- `{ "joueur", "version", "etat", "resultat", "cle", "carte", "planche", "tournoi" }` (`carte`,
-- `planche` et `tournoi` peuvent être nulles ou absentes). Le reste est celui de la tâche A2.
create or replace function public.ecrire_lot_fige (p_saison bigint, p_debut bigint, p_lignes jsonb)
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
      tournoi = case when jsonb_typeof(v_ligne -> 'tournoi') = 'object' then v_ligne -> 'tournoi' end,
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

-- 5. Ce qu'une requête peut faire pour la clôture : désormais, pour compter un monde, chaque
-- ligne porte aussi la place et l'entrée de l'APEX, et `humains` les places de tous les humains
-- du monde, figés ou mis de côté (le seuil des organismes simulés, ADR 0111, décision 9).
-- Renvoie `{ "etat": "compter", "monde", "lignes": [{ "joueur", "cle", "resultat", "place",
-- "tournoi" }], "humains": [place] }`, `{ "etat": "avancer" }`, `{ "etat": "numeroter" }`,
-- `{ "etat": "fini" }`, ou nul s'il n'y a qu'à attendre. Le reste est celui de la tâche A4.
create or replace function public.monde_a_compter (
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
  v_humains jsonb;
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
      'joueur', f.joueur, 'cle', f.cle, 'resultat', f.resultat,
      'place', f.place, 'tournoi', f.tournoi
    ) order by f.joueur), '[]'::jsonb)
  into v_lignes
  from (
    select x.joueur, x.cle, x.resultat, x.place, x.tournoi from public.fins_de_saison x
    where x.saison = p_saison and x.monde = v_monde and x.cle is not null
    order by x.joueur
    limit p_taille_monde
  ) f;

  select coalesce(jsonb_agg(h.place order by h.place), '[]'::jsonb)
  into v_humains
  from (
    select x.place from public.fins_de_saison x
    where x.saison = p_saison and x.monde = v_monde
    order by x.place
    limit p_taille_monde
  ) h;

  return jsonb_build_object(
    'etat', 'compter', 'monde', v_monde, 'lignes', v_lignes, 'humains', v_humains
  );
end;
$$;

-- 6. Écrire le décompte d'un monde, en un appel, puis faire avancer le podium : désormais avec
-- le tournoi du monde. `p_tournoi` : `{ "classement", "palmares", "mesure" }`, trois objets, ou
-- nul (le serveur d'avant) : le monde est alors compté sans tournoi. Le classement est écrit sur
-- la ligne du monde, dans la même instruction que son compte ; le Hall of Fame une seule fois.
-- Les verrous, toujours dans cet ordre (règle B-29) : la ligne de la saison de `podiums`, la ligne
-- du monde dans `clotures_monde`, ses parties figées par joueur croissant, les compteurs de
-- lignées par identifiant croissant, puis la ligne du monde dans `palmares`. Le reste est celui
-- de la tâche A4.
drop function public.ecrire_monde_compte (
  bigint, integer, jsonb, jsonb, jsonb, integer, integer, jsonb, integer
);

create function public.ecrire_monde_compte (
  p_saison bigint,
  p_monde integer,
  p_rangs jsonb,
  p_lignes jsonb,
  p_lignees jsonb,
  p_essais integer,
  p_pas integer,
  p_sortes jsonb,
  p_joueurs integer,
  p_tournoi jsonb default null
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
  if p_tournoi is not null and (
    jsonb_typeof(p_tournoi -> 'classement') is distinct from 'object'
    or jsonb_typeof(p_tournoi -> 'palmares') is distinct from 'object'
    or jsonb_typeof(p_tournoi -> 'mesure') is distinct from 'object'
  ) then
    raise exception 'ecrire_monde_compte : tournoi illisible';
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

    update public.clotures_monde
    set comptee_le = now(), tournoi = p_tournoi -> 'classement'
    where saison = p_saison and monde = p_monde;

    if p_tournoi is not null then
      insert into public.palmares (saison, monde, entree, mesure)
      values (p_saison, p_monde, p_tournoi -> 'palmares', p_tournoi -> 'mesure')
      on conflict do nothing;
    end if;
  end if;

  return public.avancer_podium(p_saison, p_pas, p_sortes, p_joueurs);
end;
$$;

-- 7. Ce que lit le chemin `tournoi`, pour un joueur : nul s'il n'a pas de partie dans la file de
-- la saison. Sinon `{ "monde", "place", "classement", "palmares", "entrees" }` : le classement
-- et le Hall of Fame de son monde (nuls tant que le monde n'est pas compté), et les entrées des
-- APEX de son monde par place croissante, au plus la taille d'un monde (vides s'il n'est pas
-- lui-même au tournoi, ou si son monde n'est pas compté). Chaque lecture passe par une clé ou un
-- index (règle B-12) et ne lit que le monde du joueur (règle B-14).
create function public.lire_tournoi (p_saison bigint, p_joueur uuid, p_taille_monde integer)
returns jsonb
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

  return jsonb_build_object(
    'monde', v_monde,
    'place', v_place,
    'classement', v_classement,
    'palmares', (
      select p.entree from public.palmares p where p.saison = p_saison and p.monde = v_monde
    ),
    'entrees', v_entrees
  );
end;
$$;

-- 8. Les droits : les fonctions nouvelles ou recréées sont fermées aux joueurs (règle B-10).
revoke all on function
  public.ecrire_monde_compte (
    bigint, integer, jsonb, jsonb, jsonb, integer, integer, jsonb, integer, jsonb
  ),
  public.lire_tournoi (bigint, uuid, integer)
from public, anon, authenticated;

grant execute on function
  public.ecrire_monde_compte (
    bigint, integer, jsonb, jsonb, jsonb, integer, integer, jsonb, integer, jsonb
  ),
  public.lire_tournoi (bigint, uuid, integer)
to service_role;
