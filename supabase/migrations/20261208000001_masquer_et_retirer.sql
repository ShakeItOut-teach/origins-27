-- La discussion du banc, plus confortable (plan de la qualité de vie, QV-14 et QV-15 ; ADR 0082).
--
-- Ce qui change :
--   - « Masquer » : un joueur cache pour lui seul les messages d'un autre joueur de son banc
--     (`masquer_joueur`), en touchant l'un de ses messages ; la liste se lit (`lire_masques`) et
--     se défait place par place (`demasquer_joueur`). Au plus `p_max` joueurs masqués par joueur
--     et par saison (le chiffre vient de `data`, règle B-03) ;
--   - `lire_messages` ne rend plus les messages des joueurs que le lecteur a masqués. Mêmes
--     paramètres, même réponse : le serveur déjà en ligne la lit comme avant (règle B-11) ;
--   - « Retirer » : l'auteur efface son propre message pendant `p_secondes` secondes après
--     l'avoir écrit (`retirer_message`). Ses signalements partent avec lui.
--
-- Ce que les autres voient (règle B-18) : la liste des joueurs masqués ne dit que leur place et
-- leur nom, jamais leur compte. Personne ne sait qu'il est masqué.
--
-- Purge (règle B-13) : les masques suivent le compte de celui qui masque et celui du joueur
-- masqué (suppression en cascade) ; ceux des saisons commencées avant celle du nouveau masque
-- partent par lots de 100 à chaque nouveau masque, comme les vieux messages à chaque nouveau
-- message : la table ne garde, au bout du compte, que la saison en cours.
--
-- Accès refusé par défaut : seul le serveur (clé de service) y touche.

create table public.masques_discussion (
  saison bigint not null references public.saisons (id) on delete cascade,
  joueur uuid not null references auth.users (id) on delete cascade,
  auteur uuid not null references auth.users (id) on delete cascade,
  place integer not null check (place >= 0),
  nom text not null check (char_length(nom) <= 60),
  cree_le timestamptz not null default now(),
  primary key (saison, joueur, auteur)
);

-- La suppression d'un compte masqué, et la purge par saison, passent par un index.
create index masques_par_auteur on public.masques_discussion (auteur);
create index masques_par_saison on public.masques_discussion (saison);

alter table public.masques_discussion enable row level security;
revoke all on table public.masques_discussion from public, anon, authenticated;

-- Masquer l'auteur d'un message de son banc. « ok » (déjà masqué compris), « plein » au-delà de
-- `p_max` joueurs masqués, « non » si le message n'est pas d'un autre joueur de son banc.
create function public.masquer_joueur (
  p_saison bigint,
  p_joueur uuid,
  p_message bigint,
  p_max integer
) returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_monde integer := public.monde_de(p_saison, p_joueur);
  v_moi jsonb := public.vitrine_de(p_saison, p_joueur);
  v_auteur uuid;
  v_place integer;
  v_nom text;
begin
  if p_max is null or p_max not between 1 and 200 then
    raise exception 'masquer_joueur : paramètres hors bornes';
  end if;
  if v_moi is null or v_moi ->> 'banner' is null then
    return 'non';
  end if;
  select m.auteur, m.place, m.nom into v_auteur, v_place, v_nom
  from public.messages_alliance m
  where m.id = p_message and m.saison = p_saison and m.monde = v_monde
    and m.banniere = v_moi ->> 'banner' and m.auteur <> p_joueur;
  if not found then
    return 'non';
  end if;
  -- Le même verrou par joueur que pour écrire : deux masques en même temps ne passent pas la
  -- limite ensemble.
  perform pg_advisory_xact_lock(27002, hashtext(p_joueur::text));
  if exists (
    select 1 from public.masques_discussion k
    where k.saison = p_saison and k.joueur = p_joueur and k.auteur = v_auteur
  ) then
    return 'ok';
  end if;
  if (
    select count(*) from public.masques_discussion k
    where k.saison = p_saison and k.joueur = p_joueur
  ) >= p_max then
    return 'plein';
  end if;
  delete from public.masques_discussion k
  where (k.saison, k.joueur, k.auteur) in (
    select v.saison, v.joueur, v.auteur
    from public.masques_discussion v
    where v.saison in (
      select z.id from public.saisons z
      where z.debut < (select c.debut from public.saisons c where c.id = p_saison)
    )
    order by v.saison, v.joueur, v.auteur
    limit 100
    -- Deux joueurs qui masquent en même temps ne s'attendent pas (règle B-28).
    for update skip locked
  );
  insert into public.masques_discussion (saison, joueur, auteur, place, nom)
  values (p_saison, p_joueur, v_auteur, v_place, left(v_nom, 60));
  return 'ok';
end;
$$;

-- Ne plus masquer le joueur d'une place. Vrai si un masque est parti.
create function public.demasquer_joueur (p_saison bigint, p_joueur uuid, p_place integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.masques_discussion k
  where k.saison = p_saison and k.joueur = p_joueur and k.place = p_place;
  return found;
end;
$$;

-- Les joueurs masqués : leur place et leur nom, dans l'ordre où ils l'ont été.
create function public.lire_masques (p_saison bigint, p_joueur uuid, p_max integer)
returns jsonb
language sql
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('slot', f.place, 'name', f.nom) order by f.cree_le), '[]'::jsonb)
  from (
    select k.place, k.nom, k.cree_le
    from public.masques_discussion k
    where k.saison = p_saison and k.joueur = p_joueur
    order by k.cree_le
    limit greatest(1, least(p_max, 200))
  ) f;
$$;

-- Retirer son propre message, peu après l'avoir écrit. Vrai s'il est parti.
create function public.retirer_message (
  p_saison bigint,
  p_joueur uuid,
  p_message bigint,
  p_secondes integer
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_secondes is null or p_secondes not between 1 and 600 then
    raise exception 'retirer_message : paramètres hors bornes';
  end if;
  delete from public.messages_alliance m
  where m.id = p_message and m.saison = p_saison and m.auteur = p_joueur
    and m.cree_le > now() - make_interval(secs => p_secondes);
  return found;
end;
$$;

-- La discussion d'un banc, sans les joueurs que le lecteur a masqués. Le reste est celui de la
-- migration d'un monde de 500 places.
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
        and not exists (
          select 1 from public.masques_discussion k
          where k.saison = p_saison and k.joueur = p_joueur and k.auteur = m.auteur
        )
      order by m.id desc
      limit 60
    ) f
  );
end;
$$;

-- Les droits : les fonctions nouvelles sont fermées aux joueurs (règle B-10), ouvertes au seul
-- serveur.
revoke all on function
  public.masquer_joueur (bigint, uuid, bigint, integer),
  public.demasquer_joueur (bigint, uuid, integer),
  public.lire_masques (bigint, uuid, integer),
  public.retirer_message (bigint, uuid, bigint, integer)
from public, anon, authenticated;

grant execute on function
  public.masquer_joueur (bigint, uuid, bigint, integer),
  public.demasquer_joueur (bigint, uuid, integer),
  public.lire_masques (bigint, uuid, integer),
  public.retirer_message (bigint, uuid, bigint, integer)
to service_role;
