-- La mesure de la terre ferme (règle C-17 ; ADR 0115, décisions 5 et 6).
--
-- Deux questions, après la sortie des eaux :
--   - combien d'APEX lancent un rang 21, et sur quels organites ;
--   - ce que les événements de terre rapportent aux joueurs : combien de récoltes, quel butin.
-- Ce qui est gardé : pour chaque saison et chaque mesure, un nombre et une quantité totale.
-- Les noms des mesures (le serveur les choisit, `packages/server/src/landMeasure.ts`) :
--   - `landRank:<organite>` : un rang de terre lancé sur cet organite ;
--   - `landRank` : un APEX qui lance son premier rang de terre ;
--   - `gather:<événement>` : une récolte d'APEX dans un gisement né de l'événement ;
--   - `gather:<événement>:zone` : une récolte d'APEX dans un gisement ordinaire qu'il couvre.
-- La quantité est le butin chargé, en millionièmes d'unité (0 pour un rang).
-- Rien d'autre : ni le compte, ni la place, ni le nom (règle B-18). Seuls les joueurs comptent :
-- le serveur note après la réponse à un ordre accepté (`noter_terre`), jamais pour un ordre rejoué.
--
-- Une saison n'a jamais plus d'une ligne par mesure (une trentaine).
--
-- Purge (règle B-13) : à chaque mesure notée, les lignes des saisons commencées avant la sienne
-- partent, par lots de 100 (comme les parts des mutations, `noter_mutation`) : la table ne
-- garde, au bout du compte, que la saison en cours. Les lignes de la saison notée et des
-- saisons plus récentes ne sont pas touchées. Si une saison est effacée, ses lignes partent
-- avec elle (suppression en cascade).
--
-- Accès refusé par défaut : seul le serveur (clé de service) y touche.

create table public.mesures_terre (
  saison bigint not null references public.saisons (id) on delete cascade,
  mesure text not null check (mesure ~ '^[a-zA-Z]{1,20}(:[a-zA-Z]{1,20}){0,2}$'),
  nombre integer not null default 0 check (nombre >= 0),
  quantite bigint not null default 0 check (quantite >= 0),
  primary key (saison, mesure)
);

alter table public.mesures_terre enable row level security;
revoke all on table public.mesures_terre from public, anon, authenticated;

-- Une mesure de plus : un au nombre, `p_quantite` à la quantité. Un nom mal formé ou une
-- quantité négative sont refusés sans rien écrire. Deux ordres en même temps ne perdent rien :
-- l'ajout se fait dans la ligne, sous son verrou. Les lignes des saisons plus anciennes partent
-- au passage, 100 au plus.
create function public.noter_terre (
  p_saison bigint,
  p_mesure text,
  p_quantite bigint
) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_mesure is null or p_mesure !~ '^[a-zA-Z]{1,20}(:[a-zA-Z]{1,20}){0,2}$' then
    raise exception 'mesure';
  end if;
  if p_quantite is null or p_quantite < 0 then
    raise exception 'quantite';
  end if;
  delete from public.mesures_terre m
  where (m.saison, m.mesure) in (
    select v.saison, v.mesure
    from public.mesures_terre v
    where v.saison in (
      select z.id from public.saisons z
      where z.debut < (select c.debut from public.saisons c where c.id = p_saison)
    )
    order by v.saison, v.mesure
    limit 100
    -- Deux ordres en même temps ne s'attendent pas (règle B-28).
    for update skip locked
  );
  insert into public.mesures_terre (saison, mesure, nombre, quantite)
  values (p_saison, p_mesure, 1, p_quantite)
  on conflict (saison, mesure) do update set
    nombre = public.mesures_terre.nombre + 1,
    quantite = public.mesures_terre.quantite + excluded.quantite;
end;
$$;

-- Les mesures d'une saison, pour un gardien seulement (`null` pour tout autre) :
-- { "<mesure>": { "nombre": …, "quantite": … }, … }, un objet vide sans aucune mesure.
create function public.statistiques_terre (p_joueur uuid, p_saison bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.gardiens g where g.joueur = p_joueur) then
    return null;
  end if;
  return coalesce(
    (
      select jsonb_object_agg(
        m.mesure,
        jsonb_build_object('nombre', m.nombre, 'quantite', m.quantite)
      )
      from public.mesures_terre m
      where m.saison = p_saison
    ),
    '{}'::jsonb
  );
end;
$$;

-- Les droits : fermées aux joueurs (règle B-10), ouvertes au seul serveur.
revoke all on function
  public.noter_terre (bigint, text, bigint),
  public.statistiques_terre (uuid, bigint)
from public, anon, authenticated;

grant execute on function
  public.noter_terre (bigint, text, bigint),
  public.statistiques_terre (uuid, bigint)
to service_role;
