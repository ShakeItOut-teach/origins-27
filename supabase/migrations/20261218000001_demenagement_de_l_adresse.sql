-- Le déménagement d'une partie vers la nouvelle adresse du jeu, https://origins27.com (ADR 0132).
--
-- La session d'un joueur vit dans le stockage de son navigateur, propre à chaque adresse. Pour
-- qu'il emporte sa partie de l'ancienne adresse à la nouvelle sans la perdre :
--   1. l'ancienne adresse confie au serveur sa session, et reçoit un code (`donner_demenagement`) ;
--   2. la nouvelle adresse présente le code et reçoit la session (`prendre_demenagement`) ;
--   3. si le déménagement échoue, l'ancienne adresse reprend la main (`reprendre_demenagement`).
-- Un code est pris OU repris, jamais les deux : la session ne sert jamais aux deux adresses en
-- même temps (un jeton de renouvellement réutilisé ferait tomber la session des deux côtés).
--
-- Ce qui est gardé :
--   - `empreinte` : l'empreinte SHA-256 du code, en hexadécimal. Le code lui-même n'est jamais
--     gardé ;
--   - `secret` : la session, chiffrée par le code (AES-GCM, `packages/server/src/move.ts`). Sans
--     le code, elle est illisible. Elle est effacée (texte vide) dès que le code est repris,
--     annulé ou périmé, et une heure après sa création au plus tard ;
--   - `etat` : `attente`, puis `parti` (pris par la nouvelle adresse) ou `annule` ;
--   - `pris_par` : le compte qui l'a pris, pour qu'une réponse perdue en route puisse être
--     redemandée par lui seul, tant que le code vaut.
--
-- Purge (règle B-13) : chaque nouveau code efface, 100 au plus, les lignes de plus de 30 jours,
-- et vide les secrets de plus d'une heure. Un compte supprimé emporte ses lignes (C-09).
--
-- Accès refusé par défaut : seul le serveur (clé de service) y touche.

create table public.demenagements (
  empreinte text primary key check (empreinte ~ '^[0-9a-f]{64}$'),
  joueur uuid not null references auth.users (id) on delete cascade,
  secret text not null check (length(secret) <= 8000),
  cree bigint not null,
  expire bigint not null,
  etat text not null default 'attente' check (etat in ('attente', 'parti', 'annule')),
  pris_par uuid references auth.users (id) on delete set null
);

create index demenagements_cree on public.demenagements (cree);
create index demenagements_joueur on public.demenagements (joueur);
create index demenagements_pris_par on public.demenagements (pris_par);

alter table public.demenagements enable row level security;
revoke all on table public.demenagements from public, anon, authenticated;

-- Le ménage : les lignes de plus de 30 jours partent, les secrets de plus d'une heure sont
-- vidés ; 100 lignes au plus pour chaque, sans attendre celles qu'un autre appel tient (B-28).
create function public.purger_demenagements (p_maintenant bigint) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.demenagements d
  where d.empreinte in (
    select v.empreinte from public.demenagements v
    where v.cree < p_maintenant - 30::bigint * 86400000
    order by v.cree
    limit 100
    for update skip locked
  );
  update public.demenagements d set secret = ''
  where d.empreinte in (
    select v.empreinte from public.demenagements v
    where v.cree < p_maintenant - 3600000 and v.secret <> ''
    order by v.cree
    limit 100
    for update skip locked
  );
end;
$$;

-- Un nouveau code pour `p_joueur`, valable `p_duree_ms`. Un code encore en attente du même
-- joueur est annulé : un seul déménagement à la fois.
create function public.donner_demenagement (
  p_joueur uuid,
  p_empreinte text,
  p_secret text,
  p_maintenant bigint,
  p_duree_ms bigint
) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_empreinte is null or p_empreinte !~ '^[0-9a-f]{64}$' then
    raise exception 'empreinte';
  end if;
  if p_secret is null or length(p_secret) < 1 or length(p_secret) > 8000 then
    raise exception 'secret';
  end if;
  if p_duree_ms is null or p_duree_ms < 1 or p_duree_ms > 3600000 then
    raise exception 'duree';
  end if;
  perform public.purger_demenagements(p_maintenant);
  update public.demenagements d set etat = 'annule', secret = ''
  where d.joueur = p_joueur and d.etat = 'attente';
  insert into public.demenagements (empreinte, joueur, secret, cree, expire)
  values (p_empreinte, p_joueur, p_secret, p_maintenant, p_maintenant + p_duree_ms);
end;
$$;

-- La nouvelle adresse présente le code, avec le compte qu'elle a déjà (`p_joueur`) :
--   { etat: 'parti', secret }  le code est pris : voici la session (redemandable par le même
--                              compte tant que le code vaut, si la réponse s'est perdue) ;
--   { etat: 'meme' }           c'est déjà ce compte : rien à faire ;
--   { etat: 'conflit' }        ce compte a déjà une vraie partie (un e-mail, ou une récolte) :
--                              rien n'est écrasé, le code est annulé, l'ancienne adresse garde
--                              la sienne ;
--   { etat: 'expire' }         trop tard : le code est annulé ;
--   { etat: 'annule' }, { etat: 'deja' }, { etat: 'inconnu' } : rien à prendre.
create function public.prendre_demenagement (
  p_empreinte text,
  p_joueur uuid,
  p_maintenant bigint
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.demenagements%rowtype;
begin
  perform public.purger_demenagements(p_maintenant);
  select * into v from public.demenagements d where d.empreinte = p_empreinte for update;
  if not found then
    return jsonb_build_object('etat', 'inconnu');
  end if;
  if v.etat = 'parti' then
    if v.pris_par = p_joueur and v.expire > p_maintenant and v.secret <> '' then
      return jsonb_build_object('etat', 'parti', 'secret', v.secret);
    end if;
    return jsonb_build_object('etat', 'deja');
  end if;
  if v.etat = 'annule' then
    return jsonb_build_object('etat', 'annule');
  end if;
  if v.expire <= p_maintenant then
    update public.demenagements d set etat = 'annule', secret = '' where d.empreinte = p_empreinte;
    return jsonb_build_object('etat', 'expire');
  end if;
  if v.joueur = p_joueur then
    update public.demenagements d set etat = 'parti', pris_par = p_joueur, secret = ''
    where d.empreinte = p_empreinte;
    return jsonb_build_object('etat', 'meme');
  end if;
  -- Le compte d'arrivée ne doit rien perdre : seul un compte de visiteur qui n'a encore rien
  -- récolté laisse sa place (la même garde que `transferer`).
  if not exists (select 1 from auth.users u where u.id = p_joueur and u.is_anonymous)
    or exists (
      select 1 from public.etats_joueur e
      where e.joueur = p_joueur
        and coalesce((e.etat -> 'counters' ->> 'harvests')::bigint, 0) > 0
    ) then
    update public.demenagements d set etat = 'annule', secret = '' where d.empreinte = p_empreinte;
    return jsonb_build_object('etat', 'conflit');
  end if;
  update public.demenagements d set etat = 'parti', pris_par = p_joueur
  where d.empreinte = p_empreinte;
  return jsonb_build_object('etat', 'parti', 'secret', v.secret);
end;
$$;

-- L'ancienne adresse, revenue, demande ce qu'est devenu son code (le sien seulement) :
--   'parti'   la nouvelle adresse l'a pris : l'ancienne oublie la session ;
--   'attente' le déménagement est en cours : rien ne change ;
--   'garde'   jamais pris (annulé ou périmé) : il est annulé pour de bon, l'ancienne adresse
--             peut se resservir de sa session ;
--   'inconnu' aucun code de ce joueur sous cette empreinte.
create function public.reprendre_demenagement (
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
    return 'parti';
  end if;
  if v.etat = 'attente' and v.expire > p_maintenant then
    return 'attente';
  end if;
  update public.demenagements d set etat = 'annule', secret = '' where d.empreinte = p_empreinte;
  return 'garde';
end;
$$;

revoke all on function
  public.purger_demenagements (bigint),
  public.donner_demenagement (uuid, text, text, bigint, bigint),
  public.prendre_demenagement (text, uuid, bigint),
  public.reprendre_demenagement (text, uuid, bigint)
from public, anon, authenticated;

grant execute on function
  public.donner_demenagement (uuid, text, text, bigint, bigint),
  public.prendre_demenagement (text, uuid, bigint),
  public.reprendre_demenagement (text, uuid, bigint)
to service_role;
