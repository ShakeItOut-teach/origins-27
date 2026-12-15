-- La place à l'arrivée sur la terre ferme (BP-04) compte les humains du monde arrivés avant soi :
-- deux humains n'ont jamais la même place, et au même instant la plus petite place dans l'océan
-- passe d'abord. Le moteur fait le compte (règle B-03) ; la base garde seulement, pour chaque
-- joueur, l'instant où sa sortie des eaux prend pied, et le rend avec la foule du monde.
--
-- Ce que fait cette migration :
-- - `sorties_apex` : une ligne par compte au plus (sa sortie des eaux de la saison), réécrite à la
--   saison suivante. Elle suit la ligne du joueur dans `places` : effacée avec elle (et donc avec
--   le compte, règle C-09), transférée avec elle (`transferer` change le joueur de `places`). La
--   table ne grossit pas avec le temps : pas plus de lignes que de comptes (règle B-13).
-- - La sortie s'écrit d'un seul coup avec la partie qui la lance (règle B-06) : un déclencheur sur
--   `etats_joueur`, dans la même transaction que `enregistrer`. Une écriture refusée (version
--   périmée, ordre rejoué) n'écrit rien. La vitrine, écrite après la réponse, peut se perdre
--   (règle B-07) : la place n'en dépend pas.
-- - Le déclencheur ne fait jamais échouer l'écriture de la partie : un instant mal formé, ou une
--   partie sans place dans un monde, n'écrit simplement rien.
-- - `lire_foule_du_monde` rend aussi `landings` : les sorties du monde, en route comprises (un
--   humain arrivé avant soi est parti au moins une sortie plus tôt). Le serveur ne les montre au
--   joueur qu'une fois arrivées (règle B-18).
-- - Les sorties déjà lancées dans la saison en cours sont recopiées.
--
-- Compatibilité (règles B-11, C-16) : `enregistrer` ne change pas ; `lire_foule_du_monde` garde
-- ses paramètres, et le serveur déjà en ligne ignore le champ nouveau. Les droits ne changent pas :
-- remplacer une fonction garde les siens (fermée aux joueurs, ouverte au seul serveur).

-- 1. La sortie des eaux de chaque joueur : sa saison, son monde, sa place, l'instant d'arrivée.
create table public.sorties_apex (
  joueur uuid primary key references public.places (joueur) on delete cascade on update cascade,
  saison bigint not null references public.saisons (id) on delete cascade,
  monde integer not null check (monde >= 1),
  place integer not null check (place >= 0),
  arrivee bigint not null check (arrivee >= 0)
);

-- La foule d'un monde lit ses sorties dans l'ordre d'arrivée (règle B-12).
create index sorties_apex_monde on public.sorties_apex (saison, monde, arrivee, place);

alter table public.sorties_apex enable row level security;
revoke all on table public.sorties_apex from public, anon, authenticated;

-- 2. Le déclencheur : une sortie lancée (un instant d'arrivée nouveau dans la partie) est écrite
-- avec la place du joueur. Une arrivée (la place fixée, le même instant) ne réécrit rien.
create function public.noter_sortie_apex ()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_arrivee text := new.etat -> 'apex' ->> 'endsAt';
begin
  if v_arrivee is null or v_arrivee !~ '^[0-9]{1,15}$' then
    return null;
  end if;
  insert into public.sorties_apex (joueur, saison, monde, place, arrivee)
  select p.joueur, p.saison, p.monde, p.place, v_arrivee::bigint
  from public.places p
  where p.joueur = new.joueur
  on conflict (joueur) do update set
    saison = excluded.saison,
    monde = excluded.monde,
    place = excluded.place,
    arrivee = excluded.arrivee;
  return null;
end;
$$;

create trigger etats_joueur_sortie_apex
after update of etat on public.etats_joueur
for each row
when (
  (new.etat -> 'apex' ->> 'endsAt') is not null
  and (new.etat -> 'apex' ->> 'endsAt') is distinct from (old.etat -> 'apex' ->> 'endsAt')
)
execute function public.noter_sortie_apex();

revoke all on function public.noter_sortie_apex () from public, anon, authenticated;

-- 3. Les sorties déjà lancées dans la saison en cours.
insert into public.sorties_apex (joueur, saison, monde, place, arrivee)
select p.joueur, p.saison, p.monde, p.place, (e.etat -> 'apex' ->> 'endsAt')::bigint
from public.etats_joueur e
join public.places p on p.joueur = e.joueur and p.saison = e.saison
where (e.etat -> 'apex' ->> 'endsAt') ~ '^[0-9]{1,15}$'
on conflict (joueur) do nothing;

-- 4. La foule d'un monde rend aussi ses sorties des eaux, bornées à la taille du monde. Le reste
-- est celui de la migration 20261130000005.
create or replace function public.lire_foule_du_monde (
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
    ),
    'landings', (
      select coalesce(jsonb_agg(jsonb_build_object('slot', a.place, 'at', a.arrivee)
        order by a.arrivee, a.place), '[]'::jsonb)
      from (
        select s.place, s.arrivee
        from public.sorties_apex s
        where s.saison = p_saison and s.monde = p_monde
        order by s.arrivee, s.place
        limit greatest(p_taille, 0)
      ) a
    )
  );
$$;
