-- La mesure des héros (règle C-17 ; ADR 0135).
--
-- Trois questions, depuis l'arrivée des héros :
--   - combien de coffres de héros les joueurs gagnent et ouvrent ;
--   - quelles raretés ils obtiennent, et combien mettent un héros en place ;
--   - combien d'ambre ils gagnent au combat, et combien ils en paient pour monter un héros.
-- Ce qui est gardé : pour chaque saison et chaque mesure, un nombre et une quantité totale.
-- Les noms des mesures (le serveur les choisit, `packages/server/src/heroMeasure.ts`) :
--   - `chests:earned`, `chests:opened` : des coffres gagnés, ouverts (quantité : combien) ;
--   - `hero:<rareté>` : des héros obtenus de cette rareté (quantité : combien) ;
--   - `hero:placed` : un héros mis à une place ;
--   - `amber:earned`, `amber:spent` : l'ambre gagnée, payée (quantité : combien).
-- Rien d'autre : ni le compte, ni la place, ni le nom (règle B-18). Seuls les joueurs comptent :
-- le serveur note après la réponse à un ordre accepté (`noter_heros`), jamais pour un ordre
-- rejoué.
--
-- Une saison n'a jamais plus d'une ligne par mesure (une douzaine).
--
-- Purge (règle B-13) : à chaque mesure notée, les lignes des saisons commencées avant la sienne
-- partent, par lots de 100 (comme `noter_terre`) : la table ne garde, au bout du compte, que la
-- saison en cours. Les lignes de la saison notée et des saisons plus récentes ne sont pas
-- touchées. Si une saison est effacée, ses lignes partent avec elle (suppression en cascade).
--
-- Accès refusé par défaut : seul le serveur (clé de service) y touche.

create table public.mesures_heros (
  saison bigint not null references public.saisons (id) on delete cascade,
  mesure text not null check (mesure ~ '^[a-zA-Z]{1,20}(:[a-zA-Z]{1,20}){0,2}$'),
  nombre integer not null default 0 check (nombre >= 0),
  quantite bigint not null default 0 check (quantite >= 0),
  primary key (saison, mesure)
);

alter table public.mesures_heros enable row level security;
revoke all on table public.mesures_heros from public, anon, authenticated;

-- Une mesure de plus : un au nombre, `p_quantite` à la quantité. Un nom mal formé ou une
-- quantité négative sont refusés sans rien écrire. Deux ordres en même temps ne perdent rien :
-- l'ajout se fait dans la ligne, sous son verrou. Les lignes des saisons plus anciennes partent
-- au passage, 100 au plus.
create function public.noter_heros (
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
  delete from public.mesures_heros m
  where (m.saison, m.mesure) in (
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
  insert into public.mesures_heros (saison, mesure, nombre, quantite)
  values (p_saison, p_mesure, 1, p_quantite)
  on conflict (saison, mesure) do update set
    nombre = public.mesures_heros.nombre + 1,
    quantite = public.mesures_heros.quantite + excluded.quantite;
end;
$$;

-- Les mesures d'une saison, pour un gardien seulement (`null` pour tout autre) :
-- { "<mesure>": { "nombre": …, "quantite": … }, … }, un objet vide sans aucune mesure.
create function public.statistiques_heros (p_joueur uuid, p_saison bigint)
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
      from public.mesures_heros m
      where m.saison = p_saison
    ),
    '{}'::jsonb
  );
end;
$$;

-- Les droits : fermées aux joueurs (règle B-10), ouvertes au seul serveur.
revoke all on function
  public.noter_heros (bigint, text, bigint),
  public.statistiques_heros (uuid, bigint)
from public, anon, authenticated;

grant execute on function
  public.noter_heros (bigint, text, bigint),
  public.statistiques_heros (uuid, bigint)
to service_role;
