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
  with dues as (
    select a.id, a.attaquant, a.defenseur, a.combat
    from public.attaques a
    where a.saison = p_saison
      and a.monde = (select public.monde_de(p_saison, p_joueur))
      and a.etat = 'en_route'
      and a.combat <= p_maintenant
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', d.id, 'attacker', d.attaquant, 'defender', d.defenseur, 'resolveAt', d.combat
  ) order by d.prioritaire desc, d.combat, d.id), '[]'::jsonb)
  from (
    select r.id, r.attaquant, r.defenseur, r.combat, exists (
      select 1
      from dues m
      where (m.attaquant = p_joueur or m.defenseur = p_joueur)
        and m.defenseur = r.defenseur
        and r.combat <= m.combat
    ) as prioritaire
    from dues r
    order by prioritaire desc, r.combat, r.id
    limit greatest(p_limite, 0)
  ) d;
$$;

revoke all on function public.attaques_dues (bigint, bigint, uuid, integer)
from public, anon, authenticated;

grant execute on function public.attaques_dues (bigint, bigint, uuid, integer) to service_role;
