-- Le déménagement d'une partie vers la nouvelle adresse du jeu, https://origins27.com (ADR 0132).
--
-- La session d'un joueur vit dans le stockage de son navigateur, propre à chaque adresse. Pour
-- qu'il emporte sa partie de l'ancienne adresse à la nouvelle sans la perdre :
--   1. la nouvelle adresse tire un secret d'appareil, le garde, et en donne l'empreinte à
--      l'ancienne ;
--   2. l'ancienne adresse confie au serveur sa session, liée à cette empreinte, et reçoit un
--      code (`donner_demenagement`) ;
--   3. la nouvelle adresse présente le code ET son secret d'appareil, et reçoit la session
--      (`prendre_demenagement`). Un code sans le secret de l'appareil ne sert à rien : un lien
--      fabriqué avec la session d'un autre ne fait adopter sa partie à personne ;
--   4. si le déménagement échoue, l'ancienne adresse reprend la main (`reprendre_demenagement`).
-- Un code est pris OU repris, jamais les deux : la session ne sert jamais aux deux adresses en
-- même temps (un jeton de renouvellement réutilisé ferait tomber la session des deux côtés).
--
-- Ce qui est gardé :
--   - `empreinte` : l'empreinte SHA-256 du code, en hexadécimal. Le code n'est jamais gardé ;
--   - `appareil` : l'empreinte SHA-256 du secret de l'appareil d'arrivée (base64url). Le secret
--     lui-même n'entre jamais en base ;
--   - `secret` : la session, chiffrée par le code (AES-GCM, `packages/server/src/move.ts`). Sans
--     le code, elle est illisible. Elle est effacée (texte vide) dès que le code est repris,
--     annulé ou périmé. Prise, elle peut être redemandée par le compte qui l'a prise si la
--     réponse s'est perdue ; elle ne sert plus un jour après sa création, et la purge qui suit
--     ce jour la vide ;
--   - `etat` : `attente`, puis `parti` (pris par la nouvelle adresse) ou `annule` ;
--   - `pris_par` : le compte qui l'a pris, seul à pouvoir redemander une réponse perdue.
--
-- Purge (règle B-13), à chaque appel, 100 lignes au plus pour chaque ménage :
--   - les lignes jamais prises (annulées, ou en attente) de plus de 30 jours s'effacent : pour
--     l'ancienne adresse, un code inconnu est un code jamais pris ;
--   - les lignes prises restent, sans leur secret, tant que le compte existe : c'est la trace
--     qui dit à l'ancienne adresse que la partie est partie ;
--   - les secrets de plus d'un jour sont vidés.
-- Un compte supprimé emporte ses lignes (C-09).
--
-- Mesure (règle C-17) : `stats_demenagements`, des totaux par jour et par issue, sans joueur,
-- gardés un an. Le gardien les lit dans `/stats` (`lire_stats_demenagements`).
--
-- Accès refusé par défaut : seul le serveur (clé de service) y touche.

create table public.demenagements (
  empreinte text primary key check (empreinte ~ '^[0-9a-f]{64}$'),
  joueur uuid not null references auth.users (id) on delete cascade,
  appareil text not null check (appareil ~ '^[A-Za-z0-9_-]{43}$'),
  secret text not null check (length(secret) <= 8000),
  cree bigint not null,
  expire bigint not null,
  etat text not null default 'attente' check (etat in ('attente', 'parti', 'annule')),
  pris_par uuid references auth.users (id) on delete set null
);

-- Les deux ménages de la purge : chacun lit au plus 100 lignes de son index (règle B-12).
create index demenagements_secrets on public.demenagements (cree) where secret <> '';
create index demenagements_jamais_pris on public.demenagements (cree) where etat <> 'parti';
create index demenagements_joueur on public.demenagements (joueur);
create index demenagements_pris_par on public.demenagements (pris_par);

alter table public.demenagements enable row level security;
revoke all on table public.demenagements from public, anon, authenticated;

create table public.stats_demenagements (
  jour date not null,
  -- donne : un code fait ; parti : une partie a déménagé ; meme : le même compte des deux
  -- côtés ; conflit : une vraie partie attendait déjà ; perime : le code n'a pas servi à temps.
  issue text not null check (issue in ('donne', 'parti', 'meme', 'conflit', 'perime')),
  nombre integer not null default 0 check (nombre >= 0),
  primary key (jour, issue)
);

alter table public.stats_demenagements enable row level security;
revoke all on table public.stats_demenagements from public, anon, authenticated;

-- Un de plus au total du jour (en temps universel) pour `p_issue`.
create function public.compter_demenagement (p_maintenant bigint, p_issue text) returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.stats_demenagements as s (jour, issue, nombre)
  values ((to_timestamp(p_maintenant / 1000.0) at time zone 'UTC')::date, p_issue, 1)
  on conflict (jour, issue) do update set nombre = s.nombre + 1;
$$;

-- Le ménage, sans attendre les lignes qu'un autre appel tient (B-28).
create function public.purger_demenagements (p_maintenant bigint) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.demenagements d
  where d.empreinte in (
    select v.empreinte from public.demenagements v
    where v.etat <> 'parti' and v.cree < p_maintenant - 30::bigint * 86400000
    order by v.cree
    limit 100
    for update skip locked
  );
  update public.demenagements d set secret = ''
  where d.empreinte in (
    select v.empreinte from public.demenagements v
    where v.secret <> '' and v.cree < p_maintenant - 86400000
    order by v.cree
    limit 100
    for update skip locked
  );
  delete from public.stats_demenagements s
  where (s.jour, s.issue) in (
    select t.jour, t.issue from public.stats_demenagements t
    where t.jour < (to_timestamp(p_maintenant / 1000.0) at time zone 'UTC')::date - 366
    order by t.jour
    limit 100
  );
end;
$$;

-- Un nouveau code pour `p_joueur`, valable `p_duree_ms`, que seul l'appareil dont le secret a
-- l'empreinte `p_appareil` pourra prendre. Un code encore en attente du même joueur est annulé :
-- un seul déménagement à la fois.
create function public.donner_demenagement (
  p_joueur uuid,
  p_empreinte text,
  p_appareil text,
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
  if p_appareil is null or p_appareil !~ '^[A-Za-z0-9_-]{43}$' then
    raise exception 'appareil';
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
  insert into public.demenagements (empreinte, joueur, appareil, secret, cree, expire)
  values (p_empreinte, p_joueur, p_appareil, p_secret, p_maintenant, p_maintenant + p_duree_ms);
  perform public.compter_demenagement(p_maintenant, 'donne');
end;
$$;

-- La nouvelle adresse présente le code et l'empreinte de son secret d'appareil, avec le compte
-- qu'elle a déjà (`p_joueur`) :
--   { etat: 'parti', secret }  le code est pris : voici la session. Le même compte la
--                              redemande, si la réponse s'est perdue, tant qu'elle sert ;
--   { etat: 'meme' }           c'est déjà ce compte : rien à faire ;
--   { etat: 'conflit' }        ce compte a déjà une vraie partie (un courriel, ou une récolte) :
--                              rien n'est écrasé, le code est annulé, l'ancienne adresse garde
--                              la sienne ;
--   { etat: 'expire' }         trop tard : le code est annulé ;
--   { etat: 'annule' }, { etat: 'deja' } : rien à prendre ;
--   { etat: 'inconnu' }        aucune ligne pour ce code (jamais donné, ou purgé : jamais pris).
-- Sans le secret de l'appareil, aucune session n'est donnée ni aucun code pris. Un code pris
-- est dit 'deja' ; un code encore en attente est annulé sous le verrou ('annule', ou 'expire'
-- s'il était périmé) : plus personne ne le prendra. C'est ainsi que l'ancienne adresse, son
-- jeton refusé, fait décider la base par la nouvelle, comme `reprendre` : sans cela, une partie
-- dont le déménagement a échoué resterait bloquée (règle F-06), ou serait reprise alors que
-- l'appareil attendu peut encore prendre le code (un jeton présenté deux fois).
create function public.prendre_demenagement (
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
begin
  perform public.purger_demenagements(p_maintenant);
  select * into v from public.demenagements d where d.empreinte = p_empreinte for update;
  if not found then
    return jsonb_build_object('etat', 'inconnu');
  end if;
  -- Le code sans le secret de son appareil ne prend rien. Pris, il est dit tel ; encore en
  -- attente, il est annulé pour de bon : la décision est celle de la base, jamais une supposition.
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
  if v.etat = 'parti' then
    if v.pris_par = p_joueur and v.secret <> '' and v.cree > p_maintenant - 86400000 then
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
  -- Le compte d'arrivée ne doit rien perdre : seul un compte de visiteur qui n'a encore rien
  -- récolté laisse sa place (la même garde que `transferer`).
  if not exists (select 1 from auth.users u where u.id = p_joueur and u.is_anonymous)
    or exists (
      select 1 from public.etats_joueur e
      where e.joueur = p_joueur
        and coalesce((e.etat -> 'counters' ->> 'harvests')::bigint, 0) > 0
    ) then
    update public.demenagements d set etat = 'annule', secret = '' where d.empreinte = p_empreinte;
    perform public.compter_demenagement(p_maintenant, 'conflit');
    return jsonb_build_object('etat', 'conflit');
  end if;
  update public.demenagements d set etat = 'parti', pris_par = p_joueur
  where d.empreinte = p_empreinte;
  perform public.compter_demenagement(p_maintenant, 'parti');
  return jsonb_build_object('etat', 'parti', 'secret', v.secret);
end;
$$;

-- L'ancienne adresse, revenue, demande ce qu'est devenu son code (le sien seulement) :
--   'parti'   la nouvelle adresse l'a pris : l'ancienne oublie la session ;
--   'attente' le déménagement est en cours : rien ne change ;
--   'garde'   jamais pris (annulé ou périmé) : il est annulé pour de bon, l'ancienne adresse
--             peut se resservir de sa session ;
--   'inconnu' aucun code de ce joueur sous cette empreinte : jamais pris (une ligne prise reste
--             tant que le compte existe), l'ancienne adresse peut se resservir de sa session.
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
  if v.etat = 'attente' then
    perform public.compter_demenagement(p_maintenant, 'perime');
  end if;
  update public.demenagements d set etat = 'annule', secret = '' where d.empreinte = p_empreinte;
  return 'garde';
end;
$$;

-- Les totaux depuis `p_depuis`, par issue : { donne, parti, meme, conflit, perime }.
create function public.lire_stats_demenagements (p_depuis date) returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_object_agg(t.issue, t.nombre), '{}'::jsonb)
  from (
    select s.issue, sum(s.nombre) as nombre
    from public.stats_demenagements s
    where s.jour >= p_depuis
    group by s.issue
  ) t;
$$;

revoke all on function
  public.compter_demenagement (bigint, text),
  public.purger_demenagements (bigint),
  public.donner_demenagement (uuid, text, text, text, bigint, bigint),
  public.prendre_demenagement (text, text, uuid, bigint),
  public.reprendre_demenagement (text, uuid, bigint),
  public.lire_stats_demenagements (date)
from public, anon, authenticated;

grant execute on function
  public.donner_demenagement (uuid, text, text, text, bigint, bigint),
  public.prendre_demenagement (text, text, uuid, bigint),
  public.reprendre_demenagement (text, uuid, bigint),
  public.lire_stats_demenagements (date)
to service_role;
