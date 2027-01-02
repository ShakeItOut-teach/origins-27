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
      select coalesce(
        jsonb_agg(c.carte || coalesce(c.arrivee, '{}'::jsonb) order by c.place), '[]'::jsonb
      )
      from (
        select v.carte, v.place, (
          select jsonb_build_object('since', floor(extract(epoch from p.pris_le) * 1000)::bigint)
          from public.places p
          where p.saison = v.saison and p.monde = v.monde and p.place = v.place
        ) as arrivee
        from public.vitrines v
        where v.saison = p_saison and v.monde = p_monde
        order by v.place
        limit greatest(p_taille, 0)
      ) c
    ),
    'gardes', (
      select coalesce(
        jsonb_object_agg(g.place::text, jsonb_build_object(
          'shieldUntil', r."shieldUntil",
          'nightStart', r."nightStart",
          'nightOffUntil', r."nightOffUntil"
        )),
        '{}'::jsonb
      )
      from (
        select v.place, v.joueur
        from public.vitrines v
        where v.saison = p_saison and v.monde = p_monde
        order by v.place
        limit greatest(p_taille, 0)
      ) g
      join public.etats_joueur e on e.joueur = g.joueur
      cross join lateral jsonb_to_record(e.etat)
        as r ("shieldUntil" jsonb, "nightStart" jsonb, "nightOffUntil" jsonb)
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

revoke all on function public.lire_foule_du_monde (bigint, integer, integer, integer)
from public, anon, authenticated;

grant execute on function public.lire_foule_du_monde (bigint, integer, integer, integer) to service_role;
