create function public.attaque_entre_amis (p_attaque uuid) returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.attaques q
    join public.saisons s on s.id = q.saison
    join public.amities a
      on a.petit = least(q.attaquant, q.defenseur)
      and a.grand = greatest(q.attaquant, q.defenseur)
    where q.id = p_attaque and (a.finie_le is null or a.finie_le >= s.debut)
  );
$$;

revoke all on function public.attaque_entre_amis (uuid) from public, anon, authenticated;
grant execute on function public.attaque_entre_amis (uuid) to service_role;
