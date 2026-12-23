create function public.rendre_gisement (
  p_saison bigint,
  p_gisement text,
  p_quantite bigint,
  p_joueur uuid
) returns void
language sql
security definer
set search_path = ''
as $$
  update public.prises
  set quantite = greatest(quantite - greatest(p_quantite, 0), 0), mis_a_jour = now()
  where saison = p_saison
    and monde = public.monde_de(p_saison, p_joueur)
    and gisement = p_gisement;
$$;

revoke all on function public.rendre_gisement (bigint, text, bigint, uuid)
from public, anon, authenticated;

grant execute on function public.rendre_gisement (bigint, text, bigint, uuid) to service_role;
