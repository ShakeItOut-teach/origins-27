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
  insert into public.vitrines as v (saison, monde, place, joueur, carte, mis_a_jour)
  values (p_saison, public.monde_de(p_saison, p_joueur), p_place, p_joueur, p_carte, now())
  on conflict (saison, monde, place) do update
    set joueur = excluded.joueur,
      carte = case
        when v.joueur <> excluded.joueur then excluded.carte
        when (v.carte ->> 'week')::integer < (excluded.carte ->> 'week')::integer then
          excluded.carte || jsonb_build_object(
            'ended',
            coalesce(v.carte -> 'ended', '{}'::jsonb)
              || jsonb_build_object(v.carte ->> 'week', v.carte -> 'contest')
          )
        when v.carte ? 'ended' then
          excluded.carte || jsonb_build_object('ended', v.carte -> 'ended')
        else excluded.carte
      end,
      mis_a_jour = excluded.mis_a_jour;
$$;

revoke all on function public.montrer_vitrine (uuid, bigint, integer, jsonb)
from public, anon, authenticated;

grant execute on function public.montrer_vitrine (uuid, bigint, integer, jsonb) to service_role;
