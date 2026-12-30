alter table public.demenagements
  add column depart_su boolean not null default false,
  add column pris_le bigint;
update public.demenagements set depart_su = true where etat = 'parti' and secret <> '';

create or replace function public.prendre_demenagement (
  p_empreinte text,
  p_appareil text,
  p_joueur uuid,
  p_maintenant bigint
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.demenagements%rowtype;
  v_a_garder boolean;
begin
  perform public.purger_demenagements(p_maintenant);
  select * into v from public.demenagements d where d.empreinte = p_empreinte for update;
  if not found then
    return jsonb_build_object('etat', 'inconnu');
  end if;
  if v.appareil <> p_appareil then
    if v.etat = 'parti' then
      return jsonb_build_object('etat', 'deja');
    end if;
    if v.etat = 'attente' then
      update public.demenagements d set etat = 'annule', secret = '' where d.empreinte = p_empreinte;
      if v.expire <= p_maintenant then
        perform public.compter_demenagement(p_maintenant, 'perime');
        return jsonb_build_object('etat', 'expire');
      end if;
    end if;
    return jsonb_build_object('etat', 'annule');
  end if;

  v_a_garder := not exists (
    select 1 from auth.users u where u.id = p_joueur and u.is_anonymous
  ) or exists (
    select 1 from public.etats_joueur e
    where e.joueur = p_joueur
      and coalesce((e.etat -> 'counters' ->> 'harvests')::bigint, 0) > 0
  )
  or exists (select 1 from public.planches g where g.joueur = p_joueur)
  or exists (select 1 from public.noms n where n.joueur = p_joueur);

  if v.etat = 'parti' then
    if v.pris_par = p_joueur and v.secret <> '' and v.cree > p_maintenant - 86400000 then
      if v_a_garder and not v.depart_su then
        update public.demenagements d
        set etat = 'annule', pris_par = null, pris_le = null, secret = ''
        where d.empreinte = p_empreinte;
        update public.stats_demenagements s set nombre = s.nombre - 1
        where s.issue = 'parti' and s.nombre > 0
          and s.jour = (to_timestamp(v.pris_le / 1000.0) at time zone 'UTC')::date;
        perform public.compter_demenagement(p_maintenant, 'conflit');
        return jsonb_build_object('etat', 'conflit');
      end if;
      return jsonb_build_object('etat', 'parti', 'secret', v.secret);
    end if;
    if v.joueur = p_joueur then
      return jsonb_build_object('etat', 'meme');
    end if;
    return jsonb_build_object('etat', 'deja');
  end if;
  if v.etat = 'annule' then
    return jsonb_build_object('etat', 'annule');
  end if;
  if v.expire <= p_maintenant then
    update public.demenagements d set etat = 'annule', secret = '' where d.empreinte = p_empreinte;
    perform public.compter_demenagement(p_maintenant, 'perime');
    return jsonb_build_object('etat', 'expire');
  end if;
  if v.joueur = p_joueur then
    update public.demenagements d set etat = 'parti', pris_par = p_joueur, secret = ''
    where d.empreinte = p_empreinte;
    perform public.compter_demenagement(p_maintenant, 'meme');
    return jsonb_build_object('etat', 'meme');
  end if;
  if v_a_garder then
    update public.demenagements d set etat = 'annule', secret = '' where d.empreinte = p_empreinte;
    perform public.compter_demenagement(p_maintenant, 'conflit');
    return jsonb_build_object('etat', 'conflit');
  end if;
  update public.demenagements d
  set etat = 'parti', pris_par = p_joueur, pris_le = p_maintenant
  where d.empreinte = p_empreinte;
  perform public.compter_demenagement(p_maintenant, 'parti');
  return jsonb_build_object('etat', 'parti', 'secret', v.secret);
end;
$$;

create or replace function public.reprendre_demenagement (
  p_empreinte text,
  p_joueur uuid,
  p_maintenant bigint
) returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.demenagements%rowtype;
begin
  select * into v from public.demenagements d
  where d.empreinte = p_empreinte and d.joueur = p_joueur
  for update;
  if not found then
    return 'inconnu';
  end if;
  if v.etat = 'parti' then
    update public.demenagements d set depart_su = true
    where d.empreinte = p_empreinte and not d.depart_su;
    return 'parti';
  end if;
  if v.etat = 'attente' and v.expire > p_maintenant then
    return 'attente';
  end if;
  if v.etat = 'attente' then
    perform public.compter_demenagement(p_maintenant, 'perime');
  end if;
  update public.demenagements d set etat = 'annule', secret = '' where d.empreinte = p_empreinte;
  return 'garde';
end;
$$;

revoke all on function
  public.prendre_demenagement (text, text, uuid, bigint),
  public.reprendre_demenagement (text, uuid, bigint)
from public, anon, authenticated;

grant execute on function
  public.prendre_demenagement (text, text, uuid, bigint),
  public.reprendre_demenagement (text, uuid, bigint)
to service_role;
