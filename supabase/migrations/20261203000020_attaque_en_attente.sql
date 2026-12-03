-- « Attaqué » (tâche R-141, petits déplacements) : un joueur visé par une attaque d'un autre
-- joueur qui attend encore son combat ne se déplace pas (ADR 0030 : « Oui impossible si
-- attaqué »). Le serveur le lit avant chaque ordre de déplacement et le dit au moteur
-- (règle B-01). Une attaque attend son combat tant qu'elle est « en_route » dans la file.
-- La lecture s'appuie sur un index partiel : seules les attaques en route y sont (règle B-12).
-- Accès refusé par défaut : seul le serveur (clé de service) l'appelle.

create index attaques_en_route_par_defenseur
  on public.attaques (defenseur)
  where etat = 'en_route';

create function public.attaque_en_attente (p_joueur uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.attaques a
    where a.defenseur = p_joueur and a.etat = 'en_route'
  );
$$;

revoke all on function public.attaque_en_attente (uuid) from public, anon, authenticated;

grant execute on function public.attaque_en_attente (uuid) to service_role;
