-- Un monde a 500 places (règle B-14 ; décision du propriétaire D2 : le joueur n° 501 d'une saison
-- va dans un autre monde ; ADR 0022). La taille d'un monde vient de `packages/data`
-- (`BALANCE.world.organisms` : un humain prend la place d'un organisme) et arrive en paramètre ;
-- aucun chiffre d'équilibrage n'est écrit ici (règle B-03).
--
-- Ce que fait cette migration :
-- - `places` : la place de chaque joueur dans la saison, et son monde. Une ligne par compte,
--   réécrite à la saison suivante : la table ne grossit pas avec le temps (règle B-13). Deux
--   joueurs ne tiennent jamais la même place d'un monde (contrainte unique).
-- - `prendre_place` ne donne jamais une place au-delà de la taille du monde : plein, il ouvre le
--   monde suivant de la même saison. Une place déjà tenue est sautée. Le verrou est la ligne de
--   la saison.
-- - Une colonne `monde` partout où des joueurs se lisent ou se touchent ; toutes les fonctions
--   entre joueurs restent dans le monde du joueur. `lire_foule_du_monde` lit la foule d'un monde,
--   bornée.
-- - Tout ce qui existe déjà est le monde 1 : les places des parties de la saison en cours y sont
--   recopiées ; les vitrines, prises, attaques, espionnages, votes, guerres et messages gardent
--   leurs valeurs.
--
-- Compatibilité avec le serveur déjà en ligne (règles B-11, C-16) : rien de ce qu'il appelle ne
-- disparaît. Les fonctions qui changent de paramètres gardent ceux d'avant ; les nouveaux ont une
-- valeur par défaut qui veut dire « le monde 1 », le seul qui existe avant cette migration.
-- `lire_foule (bigint)` et `voix_des_bannieres (bigint)` restent telles quelles (elles lisent
-- tous les mondes de la saison) jusqu'à leur retrait par une migration suivante (tâche R-138).

-- 1. Le monde ouvert de chaque saison : celui où vont les nouveaux joueurs.
alter table public.saisons add column monde_ouvert integer not null default 1
  check (monde_ouvert >= 1);

-- 2. La place de chaque joueur : sa saison, son monde, sa place dans ce monde.
create table public.places (
  joueur uuid primary key references auth.users (id) on delete cascade,
  saison bigint not null references public.saisons (id) on delete cascade,
  monde integer not null check (monde >= 1),
  place integer not null check (place >= 0),
  pris_le timestamptz not null default now(),
  unique (saison, monde, place)
);

alter table public.places enable row level security;
revoke all on table public.places from public, anon, authenticated;

-- Les parties de la saison en cours : leur place est celle de leur état, au monde 1. La saison
-- d'une partie est la colonne `etats_joueur.saison`, écrite à sa création avec la saison où sa
-- place a été prise. Une partie d'une saison précédente n'est pas recopiée (son numéro de place
-- est celui d'une autre saison) : elle reste au monde 1 par défaut, comme avant. Une place en
-- double (qui ne devrait pas exister) n'est pas recopiée non plus.
insert into public.places (joueur, saison, monde, place)
select e.joueur, s.id, 1, (e.etat ->> 'slot')::integer
from public.etats_joueur e
cross join lateral (
  select l.id from public.saisons l where l.debut <= now() order by l.debut desc limit 1
) s
where e.saison = s.id
  and jsonb_typeof(e.etat -> 'slot') = 'number'
  and char_length(e.etat ->> 'slot') between 1 and 9
  and e.etat ->> 'slot' !~ '[^0-9]'
order by e.joueur
on conflict do nothing;

-- 3. Une colonne `monde` là où des joueurs se lisent ou se touchent. Tout ce qui existe déjà est
-- au monde 1 (la valeur par défaut, écrite sans réécrire les lignes).
alter table public.vitrines
  add column monde integer not null default 1 check (monde >= 1),
  drop constraint vitrines_pkey,
  add primary key (saison, monde, place);

alter table public.prises
  add column monde integer not null default 1 check (monde >= 1),
  drop constraint prises_pkey,
  add primary key (saison, monde, gisement);

alter table public.guerres
  add column monde integer not null default 1 check (monde >= 1),
  drop constraint guerres_pkey,
  add primary key (saison, monde, banniere, ennemie);

alter table public.attaques add column monde integer not null default 1 check (monde >= 1);
alter table public.espionnages add column monde integer not null default 1 check (monde >= 1);
alter table public.votes_chef add column monde integer not null default 1 check (monde >= 1);
alter table public.messages_alliance add column monde integer not null default 1
  check (monde >= 1);

create index attaques_par_monde on public.attaques (saison, monde, depart desc);
create index espionnages_par_monde on public.espionnages (saison, monde, moment desc);
create index votes_par_monde on public.votes_chef (saison, monde);
create index messages_par_monde on public.messages_alliance (saison, monde, banniere, cree_le desc);
-- Remplacés par les index du monde, qui commencent par la saison et servent les mêmes requêtes.
drop index public.messages_par_banc;
drop index public.attaques_par_saison;
drop index public.espionnages_par_saison;

-- 4. Le monde d'un joueur dans une saison. Sans place connue (une partie d'avant les mondes,
-- ou un appel sans joueur) : le monde 1.
create function public.monde_de (p_saison bigint, p_joueur uuid) returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.monde from public.places p where p.joueur = p_joueur and p.saison = p_saison),
    1
  );
$$;

-- 5. Prendre une place. Un joueur qui a déjà la sienne dans cette saison la retrouve. Sinon, la
-- place suivante du monde ouvert ; s'il est plein (`p_taille` places déjà données), le monde
-- suivant s'ouvre et le joueur y prend la place 0. Une place déjà tenue (une partie recopiée,
-- par exemple) est sautée : la boucle avance d'une place à chaque tour, au plus deux mondes
-- entiers (`2 * p_taille` tours), et ouvre le monde suivant quand le monde ouvert est plein.
-- Le verrou : la ligne de la saison (`for update`), gardée jusqu'à la fin de la transaction.
-- Deux appels en même temps passent l'un après l'autre ; le second relit le compteur et les
-- places écrits par le premier. La contrainte unique de `places` refuse en plus, dans tous les
-- cas, deux joueurs à la même place d'un monde.
-- Sans `p_taille` ni `p_joueur` : l'appel du serveur d'avant les mondes, au monde ouvert, sans
-- plafond ni trace. Il est refusé dès qu'un deuxième monde est ouvert : il ne saurait pas dans
-- quel monde ranger le joueur. À retirer quand ce serveur n'est plus en ligne (tâche R-138).
drop function public.prendre_place (bigint);

create function public.prendre_place (
  p_saison bigint,
  p_joueur uuid default null,
  p_taille integer default null
) returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ouvert integer;
  v_monde integer;
  v_place integer;
  v_trouvee boolean := false;
begin
  if p_taille is not null and p_taille < 1 then
    raise exception 'taille de monde impossible : %', p_taille using errcode = '22023';
  end if;
  if p_taille is null and p_joueur is not null then
    raise exception 'une place pour un joueur demande la taille du monde' using errcode = '22023';
  end if;
  if p_joueur is not null then
    select p.place into v_place from public.places p
    where p.joueur = p_joueur and p.saison = p_saison;
    if found then
      return v_place;
    end if;
  end if;

  select s.monde_ouvert into v_ouvert from public.saisons s where s.id = p_saison for update;
  if not found then
    raise exception 'saison inconnue : %', p_saison;
  end if;

  -- L'appel d'avant les mondes : la place suivante, comme avant, tant qu'il n'y a qu'un monde.
  if p_taille is null then
    if v_ouvert > 1 then
      raise exception 'deux mondes ouverts : une place se prend avec la taille du monde'
        using errcode = '55000';
    end if;
    update public.saisons
    set prochaine_place = prochaine_place + 1
    where id = p_saison
    returning prochaine_place - 1 into v_place;
    return v_place;
  end if;

  -- Relu sous le verrou : un appel du même joueur a pu passer pendant l'attente.
  if p_joueur is not null then
    select p.place into v_place from public.places p
    where p.joueur = p_joueur and p.saison = p_saison;
    if found then
      return v_place;
    end if;
  end if;

  for v_essai in 1 .. 2 * p_taille loop
    update public.saisons
    set
      monde_ouvert = case
        when prochaine_place >= p_taille then monde_ouvert + 1
        else monde_ouvert
      end,
      prochaine_place = case
        when prochaine_place >= p_taille then 1
        else prochaine_place + 1
      end
    where id = p_saison
    returning monde_ouvert, prochaine_place - 1 into v_monde, v_place;
    v_trouvee := not exists (
      select 1 from public.places p
      where p.saison = p_saison and p.monde = v_monde and p.place = v_place
    );
    exit when v_trouvee;
  end loop;
  if not v_trouvee then
    raise exception 'aucune place libre dans deux mondes de la saison %', p_saison
      using errcode = '55000';
  end if;

  if p_joueur is not null then
    insert into public.places (joueur, saison, monde, place)
    values (p_joueur, p_saison, v_monde, v_place)
    on conflict (joueur) do update set
      saison = excluded.saison,
      monde = excluded.monde,
      place = excluded.place,
      pris_le = now();
  end if;
  return v_place;
end;
$$;

-- 6. La vitrine : écrite dans le monde du joueur. La plus récente sert de vitrine au joueur.
create or replace function public.montrer_vitrine (
  p_joueur uuid,
  p_saison bigint,
  p_place integer,
  p_carte jsonb
) returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.vitrines (saison, monde, place, joueur, carte, mis_a_jour)
  values (p_saison, public.monde_de(p_saison, p_joueur), p_place, p_joueur, p_carte, now())
  on conflict (saison, monde, place) do update
    set joueur = excluded.joueur, carte = excluded.carte, mis_a_jour = excluded.mis_a_jour;
$$;

create or replace function public.vitrine_de (p_saison bigint, p_joueur uuid) returns jsonb
language sql
security definer
set search_path = ''
as $$
  select v.carte || jsonb_build_object('place', v.place)
  from public.vitrines v
  where v.saison = p_saison
    and v.joueur = p_joueur
    and v.monde = (select public.monde_de(p_saison, p_joueur))
  order by v.mis_a_jour desc, v.place
  limit 1;
$$;

-- Toutes les vitrines d'une saison, tous mondes mêlés et sans borne : le serveur ne s'en sert
-- pas (il lit la foule). Retirée.
drop function public.lire_vitrines (bigint);

-- 7. Les voix et le chef d'une bannière : dans un monde. `voix_des_bannieres (bigint)` reste
-- telle quelle pour l'ancienne `lire_foule (bigint)` ; le serveur ne l'appelle pas.
drop function public.chef_de (bigint, text);

create function public.voix_du_monde (p_saison bigint, p_monde integer)
returns table (banniere text, place integer, voix bigint)
language sql
security definer
set search_path = ''
as $$
  select vc.carte ->> 'banner', v.candidat, count(*)
  from public.votes_chef v
  join public.vitrines vv
    on vv.saison = v.saison and vv.monde = v.monde and vv.joueur = v.votant
  join public.vitrines vc
    on vc.saison = v.saison and vc.monde = v.monde and vc.place = v.candidat
  where v.saison = p_saison
    and v.monde = p_monde
    and vc.carte ->> 'banner' is not null
    and vv.carte ->> 'banner' = vc.carte ->> 'banner'
  group by 1, 2;
$$;

create function public.chef_de (p_saison bigint, p_monde integer, p_banniere text)
returns integer
language sql
security definer
set search_path = ''
as $$
  select c.place
  from public.voix_du_monde(p_saison, p_monde) c
  where c.banniere = p_banniere
  order by c.voix desc, c.place
  limit 1;
$$;

-- 8. La foule d'un monde : ses vitrines (au plus `p_taille`), ses prises des trois derniers
-- jours (au plus `p_prises`, les plus récentes), sa politique. Sans borne donnée : rien.
-- Un nom nouveau : `lire_foule (bigint)`, que le serveur en ligne appelle, ne change pas.
create function public.lire_foule_du_monde (
  p_saison bigint,
  p_monde integer,
  p_taille integer,
  p_prises integer
) returns jsonb
language sql
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'cards', (
      select coalesce(jsonb_agg(c.carte order by c.place), '[]'::jsonb)
      from (
        select v.carte, v.place
        from public.vitrines v
        where v.saison = p_saison and v.monde = p_monde
        order by v.place
        limit greatest(p_taille, 0)
      ) c
    ),
    'taken', (
      select coalesce(jsonb_object_agg(t.gisement, t.quantite), '{}'::jsonb)
      from (
        select p.gisement, p.quantite
        from public.prises p
        where p.saison = p_saison
          and p.monde = p_monde
          and p.mis_a_jour > now() - interval '3 days'
        order by p.mis_a_jour desc, p.gisement
        limit greatest(p_prises, 0)
      ) t
    ),
    'politics', jsonb_build_object(
      'leaders', (
        select coalesce(jsonb_object_agg(c.banniere, c.place), '{}'::jsonb)
        from (
          select distinct on (x.banniere) x.banniere, x.place
          from public.voix_du_monde(p_saison, p_monde) x
          order by x.banniere, x.voix desc, x.place
        ) c
      ),
      'wars', (
        select coalesce(jsonb_agg(jsonb_build_array(g.banniere, g.ennemie)
          order by g.declaree_le), '[]'::jsonb)
        from public.guerres g
        where g.saison = p_saison and g.monde = p_monde
      ),
      'votes', (
        select coalesce(jsonb_object_agg(b.banniere, b.voix), '{}'::jsonb)
        from (
          select x.banniere, jsonb_object_agg(x.place::text, x.voix) as voix
          from public.voix_du_monde(p_saison, p_monde) x
          group by x.banniere
        ) b
      )
    )
  );
$$;

-- 9. Les gisements : chaque monde a les siens. `p_joueur` est celui qui a pris.
drop function public.prendre_gisement (bigint, text, bigint);

create function public.prendre_gisement (
  p_saison bigint,
  p_gisement text,
  p_quantite bigint,
  p_joueur uuid default null
) returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.prises (saison, monde, gisement, quantite, mis_a_jour)
  values (
    p_saison, public.monde_de(p_saison, p_joueur), p_gisement, greatest(p_quantite, 0), now()
  )
  on conflict (saison, monde, gisement) do update
    set quantite = public.prises.quantite + excluded.quantite, mis_a_jour = excluded.mis_a_jour;
$$;

-- 10. Les combats entre humains : une place se cherche dans le monde de celui qui demande.
drop function public.place_de (bigint, integer);

create function public.place_de (p_saison bigint, p_place integer, p_joueur uuid default null)
returns uuid
language sql
security definer
set search_path = ''
as $$
  select v.joueur
  from public.vitrines v
  where v.saison = p_saison
    and v.monde = (select public.monde_de(p_saison, p_joueur))
    and v.place = p_place;
$$;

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
    and v.place = (p_attaque ->> 'defenderSlot')::integer;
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
  on conflict (attaquant, depart) do update
    set etat = 'annulee', regle_le = now()
    where public.attaques.etat = 'en_route' and excluded.etat = 'annulee';
end;
$$;

-- Des renforts : seulement d'un joueur du même monde que l'attaque.
create or replace function public.noter_renfort (p_aidant uuid, p_renfort jsonb) returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.renforts (attaque, aidant, nom_aidant, troupes, arrivee)
  select a.id, p_aidant, left(coalesce(p_renfort ->> 'helperName', ''), 60),
    coalesce(p_renfort -> 'party', '{}'::jsonb), (p_renfort ->> 'arrivesAt')::bigint
  from public.attaques a
  where a.id = (p_renfort ->> 'attack')::uuid
    and a.etat = 'en_route'
    and a.place_defenseur = (p_renfort ->> 'slot')::integer
    and a.attaquant <> p_aidant
    and a.defenseur <> p_aidant
    and a.monde = public.monde_de(a.saison, p_aidant)
  on conflict (attaque, aidant) do nothing;
$$;

drop function public.trouver_attaque (uuid);

create function public.trouver_attaque (p_attaque uuid, p_joueur uuid default null)
returns jsonb
language sql
security definer
set search_path = ''
as $$
  select jsonb_build_object('slot', a.place_defenseur, 'resolveAt', a.combat)
  from public.attaques a
  where a.id = p_attaque
    and a.etat = 'en_route'
    and a.monde = public.monde_de(a.saison, p_joueur);
$$;

-- Les attaques arrivées à l'heure du combat, dans le monde du joueur ; les siennes d'abord.
create or replace function public.attaques_dues (
  p_saison bigint,
  p_maintenant bigint,
  p_joueur uuid,
  p_limite integer
) returns jsonb
language sql
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', d.id, 'attacker', d.attaquant, 'defender', d.defenseur, 'resolveAt', d.combat
  ) order by d.moi desc, d.combat), '[]'::jsonb)
  from (
    select a.id, a.attaquant, a.defenseur, a.combat,
      (a.attaquant = p_joueur or a.defenseur = p_joueur) as moi
    from public.attaques a
    where a.saison = p_saison
      and a.monde = (select public.monde_de(p_saison, p_joueur))
      and a.etat = 'en_route'
      and a.combat <= p_maintenant
    order by (a.attaquant = p_joueur or a.defenseur = p_joueur) desc, a.combat
    limit greatest(p_limite, 0)
  ) d;
$$;

-- Un espionnage : seulement d'un joueur de son propre monde.
create or replace function public.noter_espionnage (p_saison bigint, p_espionnage jsonb)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.espionnages (
    saison, monde, espion, cible, place_espion, place_cible, nom_espion, nom_cible,
    banniere_espion, banniere_cible, reussi, moment
  )
  select
    p_saison,
    m.espion,
    (p_espionnage ->> 'spy')::uuid,
    (p_espionnage ->> 'target')::uuid,
    (p_espionnage ->> 'spySlot')::integer,
    (p_espionnage ->> 'targetSlot')::integer,
    left(coalesce(p_espionnage ->> 'spyName', ''), 60),
    left(coalesce(p_espionnage ->> 'targetName', ''), 60),
    left(p_espionnage ->> 'spyBanner', 8),
    left(p_espionnage ->> 'targetBanner', 8),
    (p_espionnage ->> 'success')::boolean,
    (p_espionnage ->> 'at')::bigint
  from (
    select
      public.monde_de(p_saison, (p_espionnage ->> 'spy')::uuid) as espion,
      public.monde_de(p_saison, (p_espionnage ->> 'target')::uuid) as cible
  ) m
  where m.espion = m.cible;
$$;

-- Les fils d'un joueur : son monde seulement.
create or replace function public.lire_fils (p_joueur uuid, p_saison bigint, p_maintenant bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_monde integer := public.monde_de(p_saison, p_joueur);
  v_banniere text := public.vitrine_de(p_saison, p_joueur) ->> 'banner';
  v_depuis bigint := p_maintenant - 3 * 86400000;
begin
  return jsonb_build_object(
    'attacks', (
      select coalesce(jsonb_agg(f.ligne order by f.depart desc), '[]'::jsonb)
      from (
        select a.depart, jsonb_build_object(
          'id', a.id,
          'attackerSlot', a.place_attaquant,
          'attackerName', a.nom_attaquant,
          'attackerBanner', a.banniere_attaquant,
          'defenderSlot', a.place_defenseur,
          'defenderName', a.nom_defenseur,
          'defenderBanner', a.banniere_defenseur,
          'startedAt', a.depart,
          'arrivesAt', a.arrivee,
          'resolveAt', a.combat,
          'status', a.etat,
          'summary', a.resultat,
          'battle', a.detail,
          'mine', a.attaquant = p_joueur,
          'aimed', a.defenseur = p_joueur,
          'helping', exists (
            select 1 from public.renforts r where r.attaque = a.id and r.aidant = p_joueur
          ),
          'helpers', (
            select coalesce(jsonb_agg(r.nom_aidant order by r.arrivee), '[]'::jsonb)
            from public.renforts r
            where r.attaque = a.id
          )
        ) as ligne
        from public.attaques a
        where a.saison = p_saison
          and a.monde = v_monde
          and a.depart > v_depuis
          and (
            a.attaquant = p_joueur
            or a.defenseur = p_joueur
            or (v_banniere is not null
              and (a.banniere_attaquant = v_banniere or a.banniere_defenseur = v_banniere))
          )
        order by a.depart desc
        limit 40
      ) f
    ),
    'spies', (
      select coalesce(jsonb_agg(f.ligne order by f.moment desc), '[]'::jsonb)
      from (
        select e.moment, jsonb_build_object(
          'spySlot', e.place_espion,
          'spyName', e.nom_espion,
          'spyBanner', e.banniere_espion,
          'targetSlot', e.place_cible,
          'targetName', e.nom_cible,
          'targetBanner', e.banniere_cible,
          'success', e.reussi,
          'at', e.moment,
          'mine', e.espion = p_joueur,
          'aimed', e.cible = p_joueur
        ) as ligne
        from public.espionnages e
        where e.saison = p_saison
          and e.monde = v_monde
          and e.moment > v_depuis
          and (
            e.espion = p_joueur
            or e.cible = p_joueur
            or (v_banniere is not null
              and (e.banniere_espion = v_banniere or e.banniere_cible = v_banniere))
          )
        order by e.moment desc
        limit 40
      ) f
    )
  );
end;
$$;

-- 11. La politique des bannières : on vote, et le chef déclare la guerre, dans son monde.
create or replace function public.voter_chef (p_saison bigint, p_joueur uuid, p_place integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_monde integer := public.monde_de(p_saison, p_joueur);
  v_moi jsonb := public.vitrine_de(p_saison, p_joueur);
  v_candidat jsonb;
begin
  if v_moi is null or v_moi ->> 'banner' is null then
    return false;
  end if;
  select v.carte into v_candidat
  from public.vitrines v
  where v.saison = p_saison and v.monde = v_monde and v.place = p_place;
  if v_candidat is null or v_candidat ->> 'banner' is distinct from v_moi ->> 'banner' then
    return false;
  end if;
  insert into public.votes_chef (saison, monde, votant, candidat, moment)
  values (p_saison, v_monde, p_joueur, p_place, now())
  on conflict (saison, votant) do update
    set monde = excluded.monde, candidat = excluded.candidat, moment = now();
  return true;
end;
$$;

create or replace function public.declarer_guerre (
  p_saison bigint,
  p_joueur uuid,
  p_ennemie text,
  p_guerre boolean
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_monde integer := public.monde_de(p_saison, p_joueur);
  v_moi jsonb := public.vitrine_de(p_saison, p_joueur);
  v_banniere text := v_moi ->> 'banner';
begin
  if v_banniere is null or v_banniere = p_ennemie
    or public.chef_de(p_saison, v_monde, v_banniere) is distinct from (v_moi ->> 'place')::integer
  then
    return false;
  end if;
  if p_guerre then
    insert into public.guerres (saison, monde, banniere, ennemie)
    values (p_saison, v_monde, v_banniere, left(p_ennemie, 8))
    on conflict do nothing;
  else
    delete from public.guerres
    where saison = p_saison and monde = v_monde and banniere = v_banniere and ennemie = p_ennemie;
  end if;
  return true;
end;
$$;

-- 12. La discussion d'alliance : le banc d'un monde. Le verrou par joueur avant de compter
-- (migration des limites de débit) est gardé.
create or replace function public.ecrire_message (
  p_saison bigint,
  p_joueur uuid,
  p_texte text,
  p_palier integer,
  p_par_minute integer,
  p_jours integer
) returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_moi jsonb := public.vitrine_de(p_saison, p_joueur);
begin
  if v_moi is null or v_moi ->> 'banner' is null
    or coalesce((v_moi ->> 'tier')::integer, 0) < p_palier then
    return 'banc';
  end if;
  perform pg_advisory_xact_lock(27002, hashtext(p_joueur::text));
  if (
    select count(*) from public.messages_alliance m
    where m.auteur = p_joueur and m.cree_le > now() - interval '1 minute'
  ) >= p_par_minute then
    return 'trop';
  end if;
  delete from public.messages_alliance m where m.cree_le < now() - make_interval(days => p_jours);
  insert into public.messages_alliance (saison, monde, banniere, auteur, place, nom, texte)
  values (
    p_saison,
    public.monde_de(p_saison, p_joueur),
    v_moi ->> 'banner',
    p_joueur,
    (v_moi ->> 'place')::integer,
    left(coalesce(v_moi ->> 'name', ''), 60),
    left(p_texte, 1000)
  );
  return 'ok';
end;
$$;

create or replace function public.lire_messages (
  p_saison bigint,
  p_joueur uuid,
  p_palier integer,
  p_jours integer
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_monde integer := public.monde_de(p_saison, p_joueur);
  v_moi jsonb := public.vitrine_de(p_saison, p_joueur);
begin
  if v_moi is null or v_moi ->> 'banner' is null
    or coalesce((v_moi ->> 'tier')::integer, 0) < p_palier then
    return null;
  end if;
  return (
    select coalesce(jsonb_agg(f.ligne order by f.id), '[]'::jsonb)
    from (
      select m.id, jsonb_build_object(
        'id', m.id,
        'slot', m.place,
        'name', m.nom,
        'text', m.texte,
        'at', (extract(epoch from m.cree_le) * 1000)::bigint,
        'mine', m.auteur = p_joueur,
        'reported', exists (
          select 1 from public.signalements_messages s
          where s.message = m.id and s.joueur = p_joueur
        )
      ) as ligne
      from public.messages_alliance m
      where m.saison = p_saison
        and m.monde = v_monde
        and m.banniere = v_moi ->> 'banner'
        and not m.masque
        and m.cree_le > now() - make_interval(days => p_jours)
      order by m.id desc
      limit 60
    ) f
  );
end;
$$;

create or replace function public.signaler_message (
  p_saison bigint,
  p_joueur uuid,
  p_message bigint,
  p_masquer_apres integer
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_monde integer := public.monde_de(p_saison, p_joueur);
  v_moi jsonb := public.vitrine_de(p_saison, p_joueur);
  v_compte integer;
begin
  if v_moi is null or not exists (
    select 1 from public.messages_alliance m
    where m.id = p_message and m.saison = p_saison and m.monde = v_monde
      and m.banniere = v_moi ->> 'banner' and m.auteur <> p_joueur
  ) then
    return false;
  end if;
  insert into public.signalements_messages (message, joueur)
  values (p_message, p_joueur)
  on conflict do nothing;
  if not found then
    return true;
  end if;
  update public.messages_alliance
  set signalements = signalements + 1, masque = signalements + 1 >= p_masquer_apres
  where id = p_message
  returning signalements into v_compte;
  return true;
end;
$$;

-- 13. Ce que voit le gardien : des totaux de toute la saison, tous mondes ensemble, et le
-- nombre de mondes ouverts.
create or replace function public.statistiques_alliances (p_joueur uuid, p_saison bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.gardiens where joueur = p_joueur) then
    return null;
  end if;
  return jsonb_build_object(
    'messages7j', (
      select count(*) from public.messages_alliance m
      where m.saison = p_saison and m.cree_le > now() - interval '7 days'
    ),
    'signales', (
      select count(*) from public.messages_alliance m
      where m.saison = p_saison and m.signalements > 0
    ),
    'masques', (
      select count(*) from public.messages_alliance m
      where m.saison = p_saison and m.masque
    ),
    'votants', (select count(*) from public.votes_chef v where v.saison = p_saison),
    'chefs', (
      select count(*)
      from (
        select distinct w.monde, c.banniere
        from (select distinct v.monde from public.votes_chef v where v.saison = p_saison) w
        cross join lateral public.voix_du_monde(p_saison, w.monde) c
      ) x
    ),
    'guerres', (select count(*) from public.guerres g where g.saison = p_saison)
  );
end;
$$;

create or replace function public.statistiques_ocean (p_joueur uuid, p_saison bigint, p_aujourdhui date)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_retour jsonb;
begin
  if not exists (select 1 from public.gardiens where joueur = p_joueur) then
    return null;
  end if;

  select jsonb_build_object(
    'mondes', (select s.monde_ouvert from public.saisons s where s.id = p_saison),
    'humains', (select count(*) from public.vitrines v where v.saison = p_saison),
    'actifs24h', (
      select count(*) from public.vitrines v
      where v.saison = p_saison and v.mis_a_jour > now() - interval '1 day'
    ),
    'puissanceMoyenne', (
      select coalesce(round(avg((v.carte -> 'scores' ->> 'power')::bigint)), 0)
      from public.vitrines v
      where v.saison = p_saison
    ),
    'puissanceMax', (
      select coalesce(max((v.carte -> 'scores' ->> 'power')::bigint), 0)
      from public.vitrines v
      where v.saison = p_saison
    ),
    'familles', (
      select coalesce(jsonb_agg(to_jsonb(f) order by f.joueurs desc), '[]'::jsonb)
      from (
        select coalesce(v.carte ->> 'family', '?') as nom, count(*) as joueurs
        from public.vitrines v
        where v.saison = p_saison
        group by 1
      ) f
    ),
    'prises', (
      select coalesce(sum(p.quantite), 0) from public.prises p where p.saison = p_saison
    ),
    'bancs', (
      select coalesce(jsonb_agg(to_jsonb(b) order by b.joueurs desc), '[]'::jsonb)
      from (
        select
          v.carte ->> 'banner' as nom,
          count(*) as joueurs,
          coalesce(sum((v.carte ->> 'given')::bigint), 0) as verse
        from public.vitrines v
        where v.saison = p_saison and v.carte ->> 'banner' is not null
        group by 1
      ) b
    ),
    'refus', (
      select coalesce(jsonb_agg(to_jsonb(r) order by r.nombre desc), '[]'::jsonb)
      from (
        select code, sum(nombre) as nombre
        from public.usage_refus
        where jour > p_aujourdhui - 7
        group by code
      ) r
    )
  ) into v_retour;

  return v_retour;
end;
$$;

-- 14. Le transfert d'une partie anonyme vers un compte : sa place la suit, et donc son monde.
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
  -- La partie de `p_vers` (s'il en avait une) n'existe plus : sa place non plus.
  delete from public.places where joueur = p_vers;
  update public.places set joueur = p_vers where joueur = p_de;
  return true;
end;
$$;

-- 15. Les droits : les fonctions nouvelles ou recréées sont fermées aux joueurs (règle B-10).
revoke all on function
  public.monde_de (bigint, uuid),
  public.prendre_place (bigint, uuid, integer),
  public.voix_du_monde (bigint, integer),
  public.chef_de (bigint, integer, text),
  public.lire_foule_du_monde (bigint, integer, integer, integer),
  public.prendre_gisement (bigint, text, bigint, uuid),
  public.place_de (bigint, integer, uuid),
  public.trouver_attaque (uuid, uuid)
from public, anon, authenticated;

grant execute on function
  public.monde_de (bigint, uuid),
  public.prendre_place (bigint, uuid, integer),
  public.voix_du_monde (bigint, integer),
  public.chef_de (bigint, integer, text),
  public.lire_foule_du_monde (bigint, integer, integer, integer),
  public.prendre_gisement (bigint, text, bigint, uuid),
  public.place_de (bigint, integer, uuid),
  public.trouver_attaque (uuid, uuid)
to service_role;
