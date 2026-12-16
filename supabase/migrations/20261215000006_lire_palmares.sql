-- Le Hall of Fame des saisons passées (ADR 0111, décisions 5 et 13, 26B ; spécification
-- 2026-12-15-tournoi-des-apex, partie 11).
--
-- Le serveur le lit et le donne avec la foule ; le moteur le relit (`readHallOfFame`) et
-- l'interface le montre. Aucun chiffre d'équilibrage ici : le nombre de lignes et d'APEX par
-- ligne arrivent en paramètres, depuis le moteur (`HALL_OF_FAME_LINES`, `HALL_OF_FAME_MEMBERS`).
--
-- Ce que fait cette migration :
-- - `palmares_recents` : les lignes du Hall of Fame, la dernière saison en tête, puis les mondes
--   dans l'ordre. `palmares` grandit pour toujours (26B) : la lecture passe par cet index et
--   s'arrête à la borne (règle B-12).
-- - `lire_palmares` rend les lignes les plus récentes, sous la forme que le moteur relit :
--   `[{ "seasonStart", "world", "winner": { "banner", "points", "apexes", "members" } | null,
--   "champion" }]`. `apexes` compte tous les APEX humains de la bannière gagnante ; `members` ne
--   garde que les `p_membres` mieux classés. Aucun identifiant de joueur : `palmares` n'en a pas
--   (règle C-09).
--
-- Compatibilité (règles B-11, C-16) : rien de ce que le serveur en ligne appelle ne change.

-- 1. Les lignes les plus récentes d'abord.
create index palmares_recents on public.palmares (saison desc, monde);

-- 2. Les lignes du Hall of Fame, la dernière saison en tête. Une ligne dont la saison n'existe
-- plus n'est pas rendue : son début n'est plus connu.
create function public.lire_palmares (p_limite integer, p_membres integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_lignes jsonb;
begin
  if p_limite is null or p_limite not between 1 and 100
    or p_membres is null or p_membres not between 1 and 50 then
    raise exception 'lire_palmares : paramètres hors bornes';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
      'seasonStart', (extract(epoch from s.debut) * 1000)::bigint,
      'world', p.monde,
      'winner', case when jsonb_typeof(p.entree -> 'winner') = 'object' then jsonb_build_object(
          'banner', p.entree #> '{winner,banner}',
          'points', p.entree #> '{winner,points}',
          'apexes', jsonb_array_length(p.entree #> '{winner,members}'),
          'members', (
            select coalesce(jsonb_agg(m.value order by m.n), '[]'::jsonb)
            from jsonb_array_elements(p.entree #> '{winner,members}') with ordinality as m(value, n)
            where m.n <= p_membres
          )
        ) end,
      'champion', p.entree -> 'champion'
    ) order by p.saison desc, p.monde), '[]'::jsonb)
  into v_lignes
  from (
    select x.saison, x.monde, x.entree from public.palmares x
    order by x.saison desc, x.monde
    limit p_limite
  ) p
  join public.saisons s on s.id = p.saison;

  return v_lignes;
end;
$$;

-- 3. Les droits : fermée aux joueurs, ouverte au seul serveur (règle B-10).
revoke all on function public.lire_palmares (integer, integer) from public, anon, authenticated;
grant execute on function public.lire_palmares (integer, integer) to service_role;
