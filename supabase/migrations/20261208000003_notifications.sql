-- Les notifications sur le téléphone (plan de la qualité de vie, QV-20 ; ADR 0083).
--
-- Ce qui est gardé :
--   - `abonnements_push` : un appareil abonné, par son adresse d'envoi (celle que donne le
--     navigateur, chez son service d'envoi), ses deux clés de chiffrement, les sortes choisies et
--     la langue des messages. Rien d'autre sur le joueur.
--   - `notifications_prevues` : les prochains instants où prévenir un joueur. Celles du moteur
--     (chantier, bouclier, attaque d'un rival simulé) sont remplacées à chaque visite et à chaque
--     ordre ; celle d'une attaque d'un autre humain est écrite par la base quand l'attaque part.
--   - `stats_notifications` : des totaux par jour et par sorte, sans joueur (règle C-17).
--
-- Qui envoie : chaque minute, une tâche de la base (`pg_cron`) regarde s'il y a des
-- notifications dues ; s'il y en a, elle appelle la fonction `pousser` (par `pg_net`), avec une
-- clé tirée au hasard ici même et gardée dans le coffre de la base (Supabase Vault). La fonction
-- fait vérifier la clé, prend un lot, envoie, puis note ce qui est parti et ce qui est perdu ;
-- tant que le lot était plein, elle en reprend un autre, jusqu'à un plafond de lots et de temps
-- (`NOTIFY.rounds`, `NOTIFY.roundsBudgetMs`) : le débit suit la file.
--
-- Purge (règle B-13) :
--   - une notification prise est effacée, envoyée ou non (en retard, sorte non choisie) : elle
--     ne bloque jamais la file (règle B-28) ; celles du moteur sont remplacées à chaque visite ;
--     une notification jetée parce qu'en retard est comptée (`en_retard`) : ce retard se voit ;
--   - un abonnement part avec le compte, quand le joueur éteint tout, quand le service d'envoi
--     le dit disparu, au-delà de `devicesMax` appareils (le plus ancien), et 60 jours après la
--     dernière venue du joueur (100 au plus à chaque passage de `pousser`) ;
--   - les totaux s'effacent après 90 jours, à chaque passage de `pousser`.
-- Les chiffres (lot, délais, durées) vivent dans `data` (`NOTIFY`, règle B-03) et arrivent ici
-- en paramètres.
--
-- Accès refusé par défaut : seul le serveur (clé de service) y touche.

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create table public.abonnements_push (
  adresse text primary key
    check (char_length(adresse) <= 1000 and adresse ~ '^https://[a-z0-9.-]+/'),
  joueur uuid not null references auth.users (id) on delete cascade,
  -- La clé publique de l'appareil (65 octets) et son secret (16 octets), en base64url.
  cle_appareil text not null check (cle_appareil ~ '^[A-Za-z0-9_-]{87}$'),
  secret_appareil text not null check (secret_appareil ~ '^[A-Za-z0-9_-]{22}$'),
  sortes text[] not null
    check (cardinality(sortes) between 1 and 3
      and sortes <@ array['attack', 'shield', 'build']::text[]),
  langue text not null check (langue in ('fr', 'en')),
  -- Instants du jeu, en millisecondes.
  cree_le bigint not null,
  vu_le bigint not null,
  -- Le dernier envoi, pour compter la visite qui le suit ; remis à vide une fois comptée.
  envoye_le bigint,
  envoye_sorte text check (envoye_sorte in ('attack', 'shield', 'build'))
);

create index abonnements_push_joueur on public.abonnements_push (joueur);
create index abonnements_push_vu_le on public.abonnements_push (vu_le);

alter table public.abonnements_push enable row level security;
revoke all on table public.abonnements_push from public, anon, authenticated;

create table public.notifications_prevues (
  id bigint generated always as identity primary key,
  joueur uuid not null references auth.users (id) on delete cascade,
  sorte text not null check (sorte in ('attack', 'shield', 'build')),
  -- L'instant où prévenir, en millisecondes.
  a bigint not null,
  -- L'attaque d'un autre humain qui l'a fait naître ; vide pour celles du moteur.
  attaque uuid references public.attaques (id) on delete cascade
);

create index notifications_prevues_a on public.notifications_prevues (a);
create index notifications_prevues_joueur on public.notifications_prevues (joueur);
create unique index notifications_prevues_attaque on public.notifications_prevues (attaque)
  where attaque is not null;

alter table public.notifications_prevues enable row level security;
revoke all on table public.notifications_prevues from public, anon, authenticated;

create table public.stats_notifications (
  jour date not null,
  sorte text not null check (sorte in ('attack', 'shield', 'build')),
  envoyees integer not null default 0 check (envoyees >= 0),
  visites integer not null default 0 check (visites >= 0),
  abonnements integer not null default 0 check (abonnements >= 0),
  desabonnements integer not null default 0 check (desabonnements >= 0),
  perdues integer not null default 0 check (perdues >= 0),
  -- Prises trop tard (`NOTIFY.lateMinutes`) et jetées sans envoi : la file n'a pas suivi.
  en_retard integer not null default 0 check (en_retard >= 0),
  primary key (jour, sorte)
);

-- Les appels de `pousser` dans la fenêtre en cours (règle B-08), par appelant reconnu : une
-- ligne pour la tâche planifiée (la bonne clé), une pour tous les autres, réécrites sur place.
-- Un chemin sans joueur a sa limite tenue par la base ; les inconnus n'entament jamais celle
-- de la tâche.
create unlogged table public.appels_pousser (
  qui text primary key check (qui in ('tache', 'inconnu')),
  debut bigint not null,
  nombre integer not null check (nombre >= 1)
);

alter table public.appels_pousser enable row level security;
revoke all on table public.appels_pousser from public, anon, authenticated;

alter table public.stats_notifications enable row level security;
revoke all on table public.stats_notifications from public, anon, authenticated;

-- Ajoute `p_nombre` à une colonne des totaux du jour, pour chaque sorte de `p_sortes` (une sorte
-- répétée compte autant de fois). La colonne vient d'une liste fermée : pas de SQL fabriqué.
create function public.compter_notifications (
  p_jour date,
  p_sortes text[],
  p_colonne text,
  p_nombre integer
) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_colonne not in (
    'envoyees', 'visites', 'abonnements', 'desabonnements', 'perdues', 'en_retard'
  ) then
    raise exception 'colonne';
  end if;
  if p_nombre <= 0 or coalesce(cardinality(p_sortes), 0) = 0 then
    return;
  end if;
  insert into public.stats_notifications as s
    (jour, sorte, envoyees, visites, abonnements, desabonnements, perdues, en_retard)
  select p_jour, x.sorte,
    case when p_colonne = 'envoyees' then x.fois * p_nombre else 0 end,
    case when p_colonne = 'visites' then x.fois * p_nombre else 0 end,
    case when p_colonne = 'abonnements' then x.fois * p_nombre else 0 end,
    case when p_colonne = 'desabonnements' then x.fois * p_nombre else 0 end,
    case when p_colonne = 'perdues' then x.fois * p_nombre else 0 end,
    case when p_colonne = 'en_retard' then x.fois * p_nombre else 0 end
  from (
    select u.sorte, count(*)::integer as fois from unnest(p_sortes) u (sorte) group by u.sorte
  ) x
  on conflict (jour, sorte) do update set
    envoyees = s.envoyees + excluded.envoyees,
    visites = s.visites + excluded.visites,
    abonnements = s.abonnements + excluded.abonnements,
    desabonnements = s.desabonnements + excluded.desabonnements,
    perdues = s.perdues + excluded.perdues,
    en_retard = s.en_retard + excluded.en_retard;
end;
$$;

-- Abonne un appareil, ou change ses sortes. Un appareil passé d'un compte à l'autre suit le
-- dernier. Chaque sorte allumée compte un abonnement, chaque sorte éteinte un désabonnement.
-- Au-delà de `p_max` appareils pour ce joueur, les plus anciens partent.
create function public.ecrire_abonnement (
  p_joueur uuid,
  p_adresse text,
  p_cle text,
  p_secret text,
  p_sortes text[],
  p_langue text,
  p_maintenant bigint,
  p_jour date,
  p_max integer
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_avant text[];
  v_sortes text[];
begin
  select array_agg(distinct x.sorte order by x.sorte) into v_sortes
  from unnest(p_sortes) x (sorte);
  if v_sortes is null or p_max is null or p_max < 1 then
    raise exception 'abonnement';
  end if;
  select a.sortes into v_avant
  from public.abonnements_push a
  where a.adresse = p_adresse and a.joueur = p_joueur
  for update;
  insert into public.abonnements_push as a
    (adresse, joueur, cle_appareil, secret_appareil, sortes, langue, cree_le, vu_le)
  values (p_adresse, p_joueur, p_cle, p_secret, v_sortes, p_langue, p_maintenant, p_maintenant)
  on conflict (adresse) do update set
    joueur = excluded.joueur,
    cle_appareil = excluded.cle_appareil,
    secret_appareil = excluded.secret_appareil,
    sortes = excluded.sortes,
    langue = excluded.langue,
    vu_le = excluded.vu_le;
  perform public.compter_notifications(p_jour,
    array(select unnest(v_sortes) except select unnest(coalesce(v_avant, '{}'::text[]))),
    'abonnements', 1);
  perform public.compter_notifications(p_jour,
    array(select unnest(coalesce(v_avant, '{}'::text[])) except select unnest(v_sortes)),
    'desabonnements', 1);
  delete from public.abonnements_push a
  where a.adresse in (
    select o.adresse from public.abonnements_push o
    where o.joueur = p_joueur
    order by o.vu_le desc, o.cree_le desc, o.adresse
    offset p_max
  );
end;
$$;

-- Désabonne un appareil du joueur : chacune de ses sortes compte un désabonnement.
create function public.retirer_abonnement (
  p_joueur uuid,
  p_adresse text,
  p_jour date
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sortes text[];
begin
  delete from public.abonnements_push a
  where a.adresse = p_adresse and a.joueur = p_joueur
  returning a.sortes into v_sortes;
  perform public.compter_notifications(p_jour, v_sortes, 'desabonnements', 1);
end;
$$;

-- Les sortes choisies par un appareil du joueur, ou rien s'il n'est pas abonné.
create function public.lire_abonnement (p_joueur uuid, p_adresse text)
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select a.sortes from public.abonnements_push a
  where a.adresse = p_adresse and a.joueur = p_joueur;
$$;

-- Après une visite ou un ordre : remplace les instants prévus par le moteur pour ce joueur, s'il
-- a un appareil abonné (sinon rien n'est écrit). `p_moments` : `[{ "kind", "at" }]`, trois au
-- plus, une sorte une fois. Une visite (`p_visite`) dans les `p_fenetre_ms` qui suivent un envoi
-- compte une visite pour la sorte envoyée, une seule fois.
create function public.prevoir_notifications (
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
    with vus as (
      update public.abonnements_push a set envoye_le = null, envoye_sorte = null
      where a.joueur = p_joueur and a.envoye_le >= p_maintenant - p_fenetre_ms
      returning a.envoye_sorte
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

-- Prend les notifications dues, `p_limite` au plus, sans attendre celles qu'un autre passage
-- prend (règle B-28), et les efface. Celles en retard de plus de `p_retard_ms` sont comptées
-- (`en_retard`) et jetées. Rend `{ "envois": [...], "prises": n }` : une notification par
-- appareil du joueur qui a choisi sa sorte, et combien ont été prises (un lot plein en appelle
-- un autre).
create function public.prendre_notifications (
  p_maintenant bigint,
  p_limite integer,
  p_retard_ms bigint,
  p_jour date
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_prises jsonb;
  v_retard text[];
  v_envois jsonb;
begin
  with prises as (
    delete from public.notifications_prevues n
    where n.id in (
      select d.id from public.notifications_prevues d
      where d.a <= p_maintenant
      order by d.a
      limit p_limite
      for update skip locked
    )
    returning n.joueur, n.sorte, n.a
  )
  select coalesce(
    jsonb_agg(jsonb_build_object('joueur', p.joueur, 'sorte', p.sorte, 'a', p.a)), '[]'::jsonb)
  into v_prises
  from prises p;
  select array_agg(x.sorte) into v_retard
  from jsonb_to_recordset(v_prises) x (joueur uuid, sorte text, a bigint)
  where x.a <= p_maintenant - p_retard_ms;
  perform public.compter_notifications(p_jour, v_retard, 'en_retard', 1);
  with envois as (
    select a.adresse, a.cle_appareil, a.secret_appareil, a.langue, x.sorte
    from jsonb_to_recordset(v_prises) x (joueur uuid, sorte text, a bigint)
    join public.abonnements_push a on a.joueur = x.joueur and x.sorte = any (a.sortes)
    where x.a > p_maintenant - p_retard_ms
  ),
  notes as (
    update public.abonnements_push a set envoye_le = p_maintenant, envoye_sorte = e.sorte
    from (
      select distinct on (x.adresse) x.adresse, x.sorte from envois x order by x.adresse, x.sorte
    ) e
    where a.adresse = e.adresse
    returning a.adresse
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'endpoint', e.adresse, 'p256dh', e.cle_appareil, 'auth', e.secret_appareil,
    'lang', e.langue, 'kind', e.sorte)), '[]'::jsonb)
  into v_envois
  from envois e;
  return jsonb_build_object('envois', v_envois, 'prises', jsonb_array_length(v_prises));
end;
$$;

-- Après un passage de `pousser` : les envois par sorte (`{ "attack": 3, … }`), les appareils
-- que le service d'envoi dit disparus (retirés, chacune de leurs sortes compte une perte), puis
-- les purges : les totaux de plus de `p_garder_jours`, et 100 abonnements au plus d'un joueur
-- qui n'est pas venu depuis `p_inactif_ms`.
create function public.noter_envois (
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
    if v_sorte not in ('attack', 'shield', 'build')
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

-- Les totaux depuis `p_depuis` par sorte, et les abonnés par sorte aujourd'hui.
create function public.lire_stats_notifications (p_depuis date)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'jours', coalesce((
      select jsonb_agg(t order by t.sorte)
      from (
        select s.sorte, sum(s.envoyees) as envoyees, sum(s.visites) as visites,
          sum(s.abonnements) as abonnements, sum(s.desabonnements) as desabonnements,
          sum(s.perdues) as perdues, sum(s.en_retard) as en_retard
        from public.stats_notifications s
        where s.jour >= p_depuis
        group by s.sorte
      ) t
    ), '[]'::jsonb),
    'abonnes', coalesce((
      select jsonb_object_agg(x.sorte, x.nombre)
      from (
        select k.sorte, count(*) as nombre
        from public.abonnements_push a, unnest(a.sortes) k (sorte)
        group by k.sorte
      ) x
    ), '{}'::jsonb)
  );
$$;

-- Le coffre de la base : la paire de clés du serveur pour signer ses envois (VAPID), fabriquée
-- par le serveur la première fois, et la clé que la tâche planifiée donne à `pousser`.
-- Elles ne sortent que vers le rôle de service, jamais vers un joueur.
create function public.lire_cle_push ()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select s.decrypted_secret from vault.decrypted_secrets s where s.name = 'cle_push';
$$;

-- Garde la paire de clés proposée, sauf si une autre l'a été avant : rend celle qui est gardée.
-- Deux passages en même temps ne gardent qu'une paire (verrou de la transaction).
create function public.poser_cle_push (p_cle text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cle text;
begin
  if p_cle is null or char_length(p_cle) > 1000 or p_cle !~ '^[{].*"kty":"EC".*[}]$' then
    raise exception 'cle';
  end if;
  perform pg_advisory_xact_lock(hashtext('cle_push'));
  v_cle := public.lire_cle_push();
  if v_cle is null then
    perform vault.create_secret(p_cle, 'cle_push', 'Clé du serveur pour les notifications');
    v_cle := p_cle;
  end if;
  return v_cle;
end;
$$;

-- L'appel de `pousser` : la base reconnaît d'abord l'appelant (la clé de la tâche, ou non),
-- puis compte l'appel sur sa ligne (règle B-08), `p_max` appels par fenêtre de `p_fenetre_ms`,
-- avant tout autre travail. Rend 'trop', 'cle' ou 'ok'. Des inconnus, même nombreux, ne
-- comptent que sur leur ligne : la tâche garde toujours sa place. Une seule instruction
-- verrouille la ligne : deux appels en même temps ne passent jamais tous les deux la limite.
create function public.verifier_cle_pousser (
  p_cle text,
  p_max integer,
  p_fenetre_ms bigint,
  p_maintenant bigint
) returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tache boolean;
  v_nombre integer;
begin
  v_tache := coalesce(p_cle = (
    select s.decrypted_secret from vault.decrypted_secrets s where s.name = 'cle_pousser'
  ), false);
  insert into public.appels_pousser as d (qui, debut, nombre)
  values (case when v_tache then 'tache' else 'inconnu' end, p_maintenant, 1)
  on conflict (qui) do update set
    debut = case
      when d.debut + p_fenetre_ms <= excluded.debut then excluded.debut
      else d.debut
    end,
    nombre = case
      when d.debut + p_fenetre_ms <= excluded.debut then 1
      else least(d.nombre, p_max) + 1
    end
  returning d.nombre into v_nombre;
  if v_nombre > p_max then
    return 'trop';
  end if;
  if v_tache then
    return 'ok';
  end if;
  return 'cle';
end;
$$;

-- L'attaque d'un autre humain part : son défenseur est prévenu tout de suite, s'il a un appareil
-- abonné. Rappelée (ou disparue) avant l'envoi, la notification ne part plus.
create function public.prevenir_attaque ()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.etat = 'en_route'
      and exists (select 1 from public.abonnements_push a where a.joueur = new.defenseur) then
      insert into public.notifications_prevues (joueur, sorte, a, attaque)
      values (new.defenseur, 'attack', new.depart, new.id)
      on conflict (attaque) where attaque is not null do nothing;
    end if;
  elsif new.etat <> 'en_route' then
    delete from public.notifications_prevues n where n.attaque = new.id;
  end if;
  return null;
end;
$$;

create trigger attaques_prevenir
after insert or update of etat on public.attaques
for each row execute function public.prevenir_attaque();

revoke all on function public.compter_notifications (date, text[], text, integer)
  from public, anon, authenticated;
revoke all on function public.ecrire_abonnement (
  uuid, text, text, text, text[], text, bigint, date, integer
) from public, anon, authenticated;
revoke all on function public.retirer_abonnement (uuid, text, date) from public, anon, authenticated;
revoke all on function public.lire_abonnement (uuid, text) from public, anon, authenticated;
revoke all on function public.prevoir_notifications (uuid, jsonb, bigint, boolean, date, bigint)
  from public, anon, authenticated;
revoke all on function public.prendre_notifications (bigint, integer, bigint, date)
  from public, anon, authenticated;
revoke all on function public.noter_envois (date, jsonb, text[], integer, bigint, bigint)
  from public, anon, authenticated;
revoke all on function public.lire_stats_notifications (date) from public, anon, authenticated;
revoke all on function public.lire_cle_push () from public, anon, authenticated;
revoke all on function public.poser_cle_push (text) from public, anon, authenticated;
revoke all on function public.verifier_cle_pousser (text, integer, bigint, bigint)
  from public, anon, authenticated;
revoke all on function public.prevenir_attaque () from public, anon, authenticated;

grant execute on function public.ecrire_abonnement (
  uuid, text, text, text, text[], text, bigint, date, integer
) to service_role;
grant execute on function public.retirer_abonnement (uuid, text, date) to service_role;
grant execute on function public.lire_abonnement (uuid, text) to service_role;
grant execute on function public.prevoir_notifications (uuid, jsonb, bigint, boolean, date, bigint)
  to service_role;
grant execute on function public.prendre_notifications (bigint, integer, bigint, date)
  to service_role;
grant execute on function public.noter_envois (date, jsonb, text[], integer, bigint, bigint)
  to service_role;
grant execute on function public.lire_stats_notifications (date) to service_role;
grant execute on function public.lire_cle_push () to service_role;
grant execute on function public.poser_cle_push (text) to service_role;
grant execute on function public.verifier_cle_pousser (text, integer, bigint, bigint)
  to service_role;

-- La clé de la tâche planifiée : 64 signes tirés au hasard par la base, jamais écrits ailleurs.
do $$
begin
  if not exists (select 1 from vault.decrypted_secrets s where s.name = 'cle_pousser') then
    perform vault.create_secret(
      replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
      'cle_pousser', 'Clé de la tâche qui appelle la fonction pousser');
  end if;
end;
$$;

-- Chaque minute : s'il y a des notifications dues, appeler la fonction `pousser`. Sans
-- notification due, rien n'est appelé. L'adresse est celle du projet en ligne (publique, comme
-- dans le client) ; une base d'essai n'a jamais d'abonné, donc jamais rien à pousser.
select cron.schedule(
  'pousser-notifications',
  '* * * * *',
  $cron$
  select net.http_post(
    url := 'https://dzotlvwbmjiqyfiymmlz.supabase.co/functions/v1/pousser',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cle', (select s.decrypted_secret from vault.decrypted_secrets s where s.name = 'cle_pousser')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  )
  where exists (
    select 1 from public.notifications_prevues n
    where n.a <= (extract(epoch from clock_timestamp()) * 1000)::bigint
  );
  $cron$
);
