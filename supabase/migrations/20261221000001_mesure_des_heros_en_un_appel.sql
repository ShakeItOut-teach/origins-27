-- La mesure des héros en un seul appel par ordre (règle B-12 : pas de requête dans une boucle ;
-- ADR 0135, migration 20261219000001).
--
-- Un ordre d'ouverture de dix coffres faisait jusqu'à quatorze appels à `noter_heros`, un par
-- mesure, l'un après l'autre. `noter_heros_lot` reçoit toutes les mesures d'un ordre à la fois,
-- un objet { "<mesure>": <quantité>, … } : chaque mesure ajoute un à son nombre et sa quantité à
-- son total, comme `noter_heros`, qui reste pour le serveur déjà en ligne (règle B-11).
--
-- Tout est vérifié avant d'écrire : un nom mal formé, une quantité qui n'est pas un entier
-- positif ou nul, ou plus de 40 mesures, et rien n'est écrit. Les lignes sont prises dans l'ordre
-- des noms : deux ordres en même temps prennent leurs verrous dans le même ordre (règle B-29).
-- Une seule purge par appel, la même que `noter_heros` : 100 lignes au plus des saisons
-- commencées avant celle notée (règle B-13).
--
-- Accès refusé par défaut : seul le serveur (clé de service) l'appelle.

create function public.noter_heros_lot (
  p_saison bigint,
  p_mesures jsonb
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  m record;
begin
  if p_mesures is null or jsonb_typeof(p_mesures) <> 'object' then
    raise exception 'mesures';
  end if;
  if (select count(*) from jsonb_object_keys(p_mesures)) > 40 then
    raise exception 'mesures';
  end if;
  for m in select e.key, e.value from jsonb_each(p_mesures) e loop
    if m.key !~ '^[a-zA-Z]{1,20}(:[a-zA-Z]{1,20}){0,2}$' then
      raise exception 'mesure';
    end if;
    -- La quantité n'est lue qu'une fois sûre d'être un entier : rien ne casse sur « 1.5 ».
    if jsonb_typeof(m.value) <> 'number' or m.value::text !~ '^[0-9]{1,15}$' then
      raise exception 'quantite';
    end if;
  end loop;
  delete from public.mesures_heros h
  where (h.saison, h.mesure) in (
    select v.saison, v.mesure
    from public.mesures_heros v
    where v.saison in (
      select z.id from public.saisons z
      where z.debut < (select c.debut from public.saisons c where c.id = p_saison)
    )
    order by v.saison, v.mesure
    limit 100
    -- Deux ordres en même temps ne s'attendent pas (règle B-28).
    for update skip locked
  );
  for m in select e.key, e.value from jsonb_each(p_mesures) e order by e.key loop
    insert into public.mesures_heros (saison, mesure, nombre, quantite)
    values (p_saison, m.key, 1, m.value::text::bigint)
    on conflict (saison, mesure) do update set
      nombre = public.mesures_heros.nombre + 1,
      quantite = public.mesures_heros.quantite + excluded.quantite;
  end loop;
end;
$$;

-- Les droits : fermée aux joueurs (règle B-10), ouverte au seul serveur.
revoke all on function public.noter_heros_lot (bigint, jsonb) from public, anon, authenticated;
grant execute on function public.noter_heros_lot (bigint, jsonb) to service_role;
