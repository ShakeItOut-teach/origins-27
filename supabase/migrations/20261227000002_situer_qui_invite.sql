create function public.situer_hote_ami (p_saison bigint, p_joueur uuid, p_code text) returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when h.monde = m.monde then jsonb_build_object('place', h.place)
    else jsonb_build_object('autre_ocean', true)
  end
  from public.codes_ami c
  join public.places h on h.joueur = c.joueur and h.saison = p_saison
  join public.etats_joueur e on e.joueur = h.joueur and e.saison = h.saison
  join public.places m on m.joueur = p_joueur and m.saison = p_saison
  where c.code = p_code and c.joueur <> p_joueur;
$$;

revoke all on function public.situer_hote_ami (bigint, uuid, text)
from public, anon, authenticated;
grant execute on function public.situer_hote_ami (bigint, uuid, text) to service_role;
