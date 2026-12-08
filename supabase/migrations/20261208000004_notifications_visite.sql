-- Les notifications sur le téléphone (QV-20, ADR 0083) : la visite qui suit un envoi est
-- comptée pour la sorte envoyée.
--
-- Ce qui change : dans `prevoir_notifications`, la sorte du dernier envoi était lue après avoir
-- été effacée (`returning` rend la ligne écrite), donc vide ; la base refusait alors de compter
-- la visite et la visite entière échouait. Elle se lit maintenant sur la ligne d'avant
-- l'écriture. Mêmes paramètres, même réponse : le serveur déjà en ligne l'appelle comme avant
-- (règle B-11). Le reste est celui de la migration 20261208000003. Les droits ne changent pas :
-- remplacer une fonction garde les siens (fermée aux joueurs, ouverte au seul serveur).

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
  if jsonb_typeof(p_moments) is distinct from 'array' or jsonb_array_length(p_moments) > 3 then
    raise exception 'moments';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_moments) m (v)
    where jsonb_typeof(m.v) is distinct from 'object'
      or coalesce(m.v ->> 'at', '') !~ '^[0-9]{1,15}$'
      or coalesce(m.v ->> 'kind', '') not in ('attack', 'shield', 'build')
  ) or (
    select count(distinct m.v ->> 'kind') <> count(*) from jsonb_array_elements(p_moments) m (v)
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
