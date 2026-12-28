create table public.passages (
  preuve text primary key check (preuve ~ '^[0-9a-f]{64}$'),
  code text check (code ~ '^[0-9]{8}$'),
  cle text check (cle ~ '^[A-Za-z0-9_-]{87}$'),
  sel text check (sel ~ '^[A-Za-z0-9_-]{22}$'),
  pour uuid references auth.users (id) on delete set null,
  de uuid references auth.users (id) on delete set null,
  recu text unique check (recu ~ '^[0-9a-f]{64}$'),
  secret text not null default '' check (length(secret) <= 8000),
  etat text not null default 'ouvert' check (etat in ('ouvert', 'pret', 'parti', 'annule')),
  cree bigint not null,
  expire bigint not null,
  check (etat = 'annule' or num_nonnulls(code, cle, sel) = 3)
);

create unique index passages_code_ouvert on public.passages (code) where etat = 'ouvert';
create index passages_code on public.passages (code, cree desc);
create index passages_pour on public.passages (pour);
create index passages_de on public.passages (de);
create index passages_secrets on public.passages (cree)
  where secret <> '' and (etat <> 'parti' or de is null);
create index passages_jamais_partis on public.passages (cree) where etat <> 'parti';
create index passages_partis on public.passages (cree)
  where etat = 'parti' and (secret = '' or de is null);

alter table public.passages enable row level security;
revoke all on table public.passages from public, anon, authenticated;

create function public.purger_passages (p_maintenant bigint) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.passages p
  where p.preuve in (
    select v.preuve from public.passages v
    where v.etat <> 'parti' and v.cree < p_maintenant - 30::bigint * 86400000
    order by v.cree
    limit 100
    for update skip locked
  );
  delete from public.passages p
  where p.preuve in (
    select v.preuve from public.passages v
    where v.etat = 'parti' and (v.secret = '' or v.de is null)
      and v.cree < p_maintenant - 366::bigint * 86400000
    order by v.cree
    limit 100
    for update skip locked
  );
  update public.passages p set secret = ''
  where p.preuve in (
    select v.preuve from public.passages v
    where v.secret <> '' and (v.etat <> 'parti' or v.de is null)
      and v.cree < p_maintenant - 86400000
    order by v.cree
    limit 100
    for update skip locked
  );
end;
$$;

create function public.ouvrir_passage (
  p_pour uuid,
  p_preuve text,
  p_code text,
  p_cle text,
  p_sel text,
  p_maintenant bigint,
  p_duree_ms bigint
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.passages%rowtype;
begin
  if p_pour is null or p_duree_ms is null or p_duree_ms not between 1 and 3600000 then
    raise exception 'ouvrir_passage : paramètres hors bornes' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(27237, hashtext(p_pour::text));

  select * into v from public.passages p where p.preuve = p_preuve for update;
  if found then
    if v.pour = p_pour and v.etat = 'ouvert' and v.expire > p_maintenant then
      return jsonb_build_object('etat', 'ouvert', 'code', v.code, 'expire', v.expire);
    end if;
    return jsonb_build_object('etat', 'fini');
  end if;

  update public.passages p set etat = 'annule', secret = ''
  where p.pour = p_pour and p.etat in ('ouvert', 'pret');
  update public.passages p set etat = 'annule'
  where p.code = p_code and p.etat = 'ouvert' and p.expire <= p_maintenant;

  insert into public.passages (preuve, code, cle, sel, pour, cree, expire)
  values (p_preuve, p_code, p_cle, p_sel, p_pour, p_maintenant, p_maintenant + p_duree_ms)
  on conflict (code) where etat = 'ouvert' do nothing;
  if not found then
    return jsonb_build_object('etat', 'pris');
  end if;
  perform public.purger_passages(p_maintenant);
  return jsonb_build_object('etat', 'ouvert', 'code', p_code, 'expire', p_maintenant + p_duree_ms);
end;
$$;

create function public.voir_passage (p_code text, p_joueur uuid, p_maintenant bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v public.passages%rowtype;
begin
  select * into v from public.passages p
  where p.code = p_code
  order by p.cree desc
  limit 1;
  if not found then
    return jsonb_build_object('etat', 'inconnu');
  end if;
  if v.pour = p_joueur then
    return jsonb_build_object('etat', 'meme');
  end if;
  if v.etat <> 'ouvert' or v.expire <= p_maintenant or v.pour is null then
    return jsonb_build_object('etat', 'perime');
  end if;
  return jsonb_build_object('etat', 'ouvert', 'cle', v.cle, 'sel', v.sel, 'cree', v.cree);
end;
$$;

create function public.donner_passage (
  p_code text,
  p_cle text,
  p_de uuid,
  p_recu text,
  p_secret text,
  p_maintenant bigint,
  p_duree_ms bigint
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.passages%rowtype;
  v_avant text[];
begin
  if p_de is null or p_recu is null or length(coalesce(p_secret, '')) < 1
    or p_duree_ms is null or p_duree_ms not between 1 and 3600000 then
    raise exception 'donner_passage : paramètres hors bornes' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(27237, hashtext(p_de::text));
  perform pg_advisory_xact_lock(27238, hashtext(p_recu));

  select * into v from public.passages p where p.recu = p_recu for update;
  if found then
    if v.de is distinct from p_de then
      return jsonb_build_object('etat', 'perime');
    end if;
    if v.etat = 'parti' then
      return jsonb_build_object('etat', 'parti');
    end if;
    if v.etat = 'pret' and v.expire > p_maintenant then
      return jsonb_build_object('etat', 'donne', 'expire', v.expire);
    end if;
    return jsonb_build_object('etat', 'perime');
  end if;

  select * into v from public.passages p
  where p.code = p_code and p.cle = p_cle and p.etat = 'ouvert'
  for update;
  if not found or v.expire <= p_maintenant or v.pour is null or v.pour = p_de then
    return jsonb_build_object('etat', 'perime');
  end if;

  v_avant := array(
    select p.preuve from public.passages p where p.de = p_de and p.etat = 'pret'
  );
  update public.passages p set etat = 'annule', secret = ''
  where p.de = p_de and p.etat = 'pret';
  if exists (
    select 1 from public.passages p where p.preuve = any (v_avant) and p.etat = 'parti'
  ) then
    return jsonb_build_object('etat', 'parti');
  end if;

  update public.passages p
  set etat = 'pret', de = p_de, recu = p_recu, secret = p_secret,
    expire = p_maintenant + p_duree_ms
  where p.preuve = v.preuve;
  return jsonb_build_object('etat', 'donne', 'expire', p_maintenant + p_duree_ms);
end;
$$;

create function public.attendre_passage (
  p_preuve text,
  p_pour uuid,
  p_choisi boolean,
  p_fermer boolean,
  p_maintenant bigint
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.passages%rowtype;
  v_partie boolean;
begin
  select * into v from public.passages p where p.preuve = p_preuve for update;
  if not found
    or (v.etat = 'parti' and v.secret = '')
    or (v.etat <> 'parti' and p_fermer is not true and v.pour is distinct from p_pour) then
    return jsonb_build_object('etat', 'inconnu');
  end if;
  if v.etat = 'annule' then
    return jsonb_build_object('etat', 'perime');
  end if;
  if v.etat <> 'parti' and (
    p_fermer is true or v.expire <= p_maintenant or (v.etat = 'pret' and v.de is null)
  ) then
    update public.passages p set etat = 'annule', secret = '' where p.preuve = p_preuve;
    return jsonb_build_object('etat', 'perime');
  end if;
  if v.etat = 'ouvert' then
    return jsonb_build_object('etat', 'ouvert', 'code', v.code, 'expire', v.expire);
  end if;

  v_partie := not exists (
    select 1 from auth.users u where u.id = p_pour and u.is_anonymous
  ) or exists (
    select 1 from public.etats_joueur e
    where e.joueur = p_pour
      and coalesce((e.etat -> 'counters' ->> 'harvests')::bigint, 0) > 0
  ) or (
    not exists (select 1 from public.etats_joueur e where e.joueur = p_pour)
    and exists (select 1 from public.comptes_ayant_joue c where c.joueur = p_pour)
  )
  or exists (select 1 from public.planches g where g.joueur = p_pour)
  or exists (select 1 from public.noms n where n.joueur = p_pour)
  or public.nombre_d_amis(p_pour) > 0;
  if v.etat = 'pret' and v_partie and p_choisi is not true then
    return jsonb_build_object(
      'etat', 'choix',
      'de', v.de,
      'debut_de',
      (select floor(extract(epoch from u.created_at) * 1000)::bigint
       from auth.users u where u.id = v.de),
      'debut_pour',
      (select floor(extract(epoch from u.created_at) * 1000)::bigint
       from auth.users u where u.id = p_pour),
      'nom_de', (select n.nom from public.noms n where n.joueur = v.de),
      'nom_pour', (select n.nom from public.noms n where n.joueur = p_pour)
    );
  end if;
  update public.passages p set etat = 'parti' where p.preuve = p_preuve and p.etat = 'pret';
  return jsonb_build_object(
    'etat', 'parti', 'secret', v.secret, 'vide', not v_partie,
    'autre', v.pour is distinct from p_pour
  );
end;
$$;

create function public.finir_passage (p_preuve text) returns void
language sql
security definer
set search_path = ''
as $$
  update public.passages p set secret = '' where p.preuve = p_preuve and p.etat = 'parti';
$$;

create function public.reprendre_passage (
  p_recu text,
  p_annuler boolean,
  p_maintenant bigint
) returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.passages%rowtype;
begin
  perform pg_advisory_xact_lock(27238, hashtext(p_recu));
  select * into v from public.passages p where p.recu = p_recu for update;
  if not found then
    if p_annuler then
      insert into public.passages (preuve, recu, etat, cree, expire)
      values (p_recu, p_recu, 'annule', p_maintenant, p_maintenant)
      on conflict do nothing;
    end if;
    return 'inconnu';
  end if;
  if v.etat = 'parti' then
    return 'parti';
  end if;
  if v.etat = 'pret' and v.expire > p_maintenant and p_annuler is not true then
    return 'attente';
  end if;
  update public.passages p set etat = 'annule', secret = '' where p.preuve = v.preuve;
  return 'garde';
end;
$$;

revoke all on function
  public.purger_passages (bigint),
  public.ouvrir_passage (uuid, text, text, text, text, bigint, bigint),
  public.voir_passage (text, uuid, bigint),
  public.donner_passage (text, text, uuid, text, text, bigint, bigint),
  public.attendre_passage (text, uuid, boolean, boolean, bigint),
  public.finir_passage (text),
  public.reprendre_passage (text, boolean, bigint)
from public, anon, authenticated;

grant execute on function
  public.ouvrir_passage (uuid, text, text, text, text, bigint, bigint),
  public.voir_passage (text, uuid, bigint),
  public.donner_passage (text, text, uuid, text, text, bigint, bigint),
  public.attendre_passage (text, uuid, boolean, boolean, bigint),
  public.finir_passage (text),
  public.reprendre_passage (text, boolean, bigint)
to service_role;
