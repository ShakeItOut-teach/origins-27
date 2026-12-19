-- Les notifications sur le téléphone (QV-20, ADR 0083) : une sorte de plus, `crisis`, prévenue
-- quand la crise de saison commence (plan de la réserve de départ, RD-02).
--
-- Ce qui change : la base accepte la sorte `crisis` partout où elle acceptait `attack`, `shield`
-- et `build` (`NOTIFY_KINDS` dans `packages/data/src/notify.ts`) :
--   - les sortes d'un appareil (`abonnements_push.sortes`, donc `ecrire_abonnement`), jusqu'à 4 ;
--   - la sorte du dernier envoi, celle d'une notification prévue, celle des totaux du jour ;
--   - `prevoir_notifications` : au plus 3 attaques, un bouclier, un chantier et une crise, donc
--     6 instants ; la crise reste unique ;
--   - `noter_envois` : les envois comptés par sorte.
-- On ajoute sans rien retirer (règle B-11, C-16) : le serveur déjà en ligne envoie les mêmes
-- paramètres et les mêmes sortes qu'avant, toujours acceptés, et aucune ligne gardée n'est
-- touchée (chaque ancienne valeur reste permise). Les droits ne changent pas : remplacer une
-- fonction garde les siens (fermée aux joueurs, ouverte au seul serveur). Le reste des deux
-- fonctions est celui des migrations 20261215000001 et 20261208000003.

alter table public.abonnements_push drop constraint abonnements_push_sortes_check;
alter table public.abonnements_push add constraint abonnements_push_sortes_check
  check (cardinality(sortes) between 1 and 4
    and sortes <@ array['attack', 'shield', 'build', 'crisis']::text[]);

alter table public.abonnements_push drop constraint abonnements_push_envoye_sorte_check;
alter table public.abonnements_push add constraint abonnements_push_envoye_sorte_check
  check (envoye_sorte in ('attack', 'shield', 'build', 'crisis'));

alter table public.notifications_prevues drop constraint notifications_prevues_sorte_check;
alter table public.notifications_prevues add constraint notifications_prevues_sorte_check
  check (sorte in ('attack', 'shield', 'build', 'crisis'));

alter table public.stats_notifications drop constraint stats_notifications_sorte_check;
alter table public.stats_notifications add constraint stats_notifications_sorte_check
  check (sorte in ('attack', 'shield', 'build', 'crisis'));

create or replace function public.prevoir_notifications (
  p_joueur uuid,
  p_moments jsonb,
  p_maintenant bigint,
  p_visite boolean,
  p_jour date,
  p_fenetre_ms bigint
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sortes text[];
begin
  if jsonb_typeof(p_moments) is distinct from 'array' or jsonb_array_length(p_moments) > 6 then
    raise exception 'moments';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_moments) m (v)
    where jsonb_typeof(m.v) is distinct from 'object'
      or coalesce(m.v ->> 'at', '') !~ '^[0-9]{1,15}$'
      or coalesce(m.v ->> 'kind', '') not in ('attack', 'shield', 'build', 'crisis')
  ) or exists (
    select 1 from jsonb_array_elements(p_moments) m (v)
    group by m.v ->> 'kind'
    having count(*) > case when m.v ->> 'kind' = 'attack' then 3 else 1 end
  ) then
    raise exception 'moments';
  end if;
  if not exists (select 1 from public.abonnements_push a where a.joueur = p_joueur) then
    return;
  end if;
  if p_visite then
    -- `returning` rend la ligne après l'écriture : la sorte envoyée se lit sur `o`, la même
    -- ligne telle qu'elle était avant.
    with vus as (
      update public.abonnements_push a set envoye_le = null, envoye_sorte = null
      from public.abonnements_push o
      where o.adresse = a.adresse
        and a.joueur = p_joueur and a.envoye_le >= p_maintenant - p_fenetre_ms
      returning o.envoye_sorte
    )
    select array_agg(distinct v.envoye_sorte) into v_sortes from vus v;
    perform public.compter_notifications(p_jour, v_sortes, 'visites', 1);
  end if;
  update public.abonnements_push a set vu_le = p_maintenant
  where a.joueur = p_joueur and a.vu_le < p_maintenant;
  delete from public.notifications_prevues n where n.joueur = p_joueur and n.attaque is null;
  insert into public.notifications_prevues (joueur, sorte, a)
  select p_joueur, m.v ->> 'kind', (m.v ->> 'at')::bigint
  from jsonb_array_elements(p_moments) m (v)
  where (m.v ->> 'at')::bigint > p_maintenant;
end;
$$;

create or replace function public.noter_envois (
  p_jour date,
  p_envois jsonb,
  p_perdues text[],
  p_garder_jours integer,
  p_maintenant bigint,
  p_inactif_ms bigint
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sorte text;
  v_nombre jsonb;
  v_sortes text[];
begin
  if jsonb_typeof(p_envois) is distinct from 'object'
    or coalesce(cardinality(p_perdues), 0) > 1000 then
    raise exception 'envois';
  end if;
  for v_sorte, v_nombre in select e.key, e.value from jsonb_each(p_envois) e loop
    if v_sorte not in ('attack', 'shield', 'build', 'crisis')
      or coalesce(v_nombre #>> '{}', '') !~ '^[0-9]{1,6}$' then
      raise exception 'envois';
    end if;
    perform public.compter_notifications(
      p_jour, array[v_sorte], 'envoyees', (v_nombre #>> '{}')::integer);
  end loop;
  with perdus as (
    delete from public.abonnements_push a where a.adresse = any (p_perdues)
    returning a.sortes
  )
  select array_agg(x.sorte) into v_sortes from perdus p, unnest(p.sortes) x (sorte);
  -- Une perte par appareil et par sorte.
  perform public.compter_notifications(p_jour, v_sortes, 'perdues', 1);
  delete from public.stats_notifications s where s.jour < p_jour - p_garder_jours;
  delete from public.abonnements_push a
  where a.adresse in (
    select o.adresse from public.abonnements_push o
    where o.vu_le < p_maintenant - p_inactif_ms
    order by o.vu_le
    limit 100
    for update skip locked
  );
end;
$$;
