-- Les notifications sur le téléphone (QV-20, ADR 0083) : le joueur absent est prévenu de chaque
-- attaque d'un rival simulé, pas seulement de la prochaine.
--
-- Ce qui change : le moteur envoie maintenant jusqu'à 3 instants d'attaque (`NOTIFY.attacksAhead`
-- dans `packages/data/src/notify.ts`), la prochaine et celles qui suivront si le joueur ne
-- revient pas. `prevoir_notifications` les accepte : au plus 3 attaques, un bouclier et un
-- chantier, donc 5 instants. Le bouclier et le chantier restent uniques. Mêmes paramètres, même
-- réponse : le serveur déjà en ligne l'appelle comme avant (règle B-11), et ce qu'il envoie
-- (une attaque au plus) reste accepté. Le reste est celui de la migration 20261208000004. Les
-- droits ne changent pas : remplacer une fonction garde les siens (fermée aux joueurs, ouverte
-- au seul serveur).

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
  if jsonb_typeof(p_moments) is distinct from 'array' or jsonb_array_length(p_moments) > 5 then
    raise exception 'moments';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_moments) m (v)
    where jsonb_typeof(m.v) is distinct from 'object'
      or coalesce(m.v ->> 'at', '') !~ '^[0-9]{1,15}$'
      or coalesce(m.v ->> 'kind', '') not in ('attack', 'shield', 'build')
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
