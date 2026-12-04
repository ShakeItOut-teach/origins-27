-- La lutte contre la triche, l'avertissement (tâche R-142d ; ADR 0054, ADR 0058, ADR 0061 ;
-- spécification R-142, parties 4, 6, 7 et 10).
--
-- Ce qui change :
--   - le gardien juge un signalement compte par compte : « Tricheur », « Nourrissière » ou « Pas
--     concerné » (`juger_signalement`) ; « Tricheur » n'est possible que pour un compte qui a un
--     préjudice (ADR 0058, section 5), et dont les pillages ne s'équilibrent pas à `p_ecart` %
--     près avec ceux des autres comptes du signalement, cette saison (ADR 0061) ;
--   - la même IP avec des pillages où un seul profite est désormais une triche vue par le jeu :
--     le contrôle de l'en-tête fabriqué a réussi en ligne le 04/12/2026 (spécification,
--     partie 13), et la sanction part toute seule (ADR 0054, section 1), si le butin de la saison
--     va dans un seul sens entre les comptes du signalement (ADR 0061, section 2) ;
--   - la première sanction d'un tricheur, dans la saison, est un avertissement, que le joueur
--     voit à sa connexion jusqu'à ce qu'il touche « J'ai compris » (`sanction_a_voir`,
--     `voir_sanction`) ;
--   - le gardien lit la vue nouvelle par `lire_triche_et_sanctions`. L'ancienne `lire_triche`
--     reste telle quelle pour le serveur d'avant, le temps d'une mise en ligne (règle C-16) : elle
--     sera retirée par une migration suivante, quand plus aucun serveur ne l'appelle.
--
-- Ce qui ne part pas encore : le bannissement d'un tricheur déjà averti (tâche R-142e) et
-- l'effacement de la cellule d'une « nourrissière » (tâche R-142f). Le verdict est gardé sur le
-- compte du signalement ; aucune ligne de sanction n'est écrite pour eux.
--
-- Accès refusé par défaut : seul le serveur (clé de service) y touche.

-- Le verdict du gardien, ou du jeu, pour chaque compte d'un signalement jugé.
alter table public.signalements_comptes
add column verdict text check (verdict in ('tricheur', 'nourrissiere', 'pas_concerne'));

-- Le numéro d'un compte dans un signalement : le gardien désigne un compte par lui, jamais par
-- son identifiant de compte (règle B-18). Il ne change pas quand d'autres comptes rejoignent le
-- signalement. Les lignes déjà là reçoivent le leur.
alter table public.signalements_comptes
add column numero bigint generated always as identity;
create unique index signalements_comptes_numero on public.signalements_comptes (numero);

-- Les sanctions de la saison (spécification, partie 10). Elles repartent à zéro à chaque saison
-- (ADR 0054, section 6) et s'en vont `reportDays` jours après sa fin (`purger_sanctions`).
-- Seul l'avertissement existe pour l'instant : R-142e et R-142f élargiront `sorte`.
create table public.sanctions (
  id bigint generated always as identity primary key,
  saison bigint not null references public.saisons (id) on delete cascade,
  joueur uuid not null references auth.users (id) on delete cascade,
  sorte text not null check (sorte in ('avertissement')),
  role text not null check (role in ('tricheur')),
  etat text not null default 'en_cours' check (etat in ('en_cours', 'annulee')),
  -- Le signalement d'origine ; il peut partir avant elle (purge), la sanction reste.
  signalement bigint references public.signalements_triche (id) on delete set null,
  -- Qui l'a fait partir : le jeu (une triche vue par lui) ou le gardien (un signalement jugé).
  par text not null check (par in ('jeu', 'gardien')),
  cree_le timestamptz not null default now(),
  -- Quand le joueur a touché « J'ai compris » ; tant que c'est vide, sa fenêtre revient.
  vue_le timestamptz
);

-- Un seul avertissement par joueur et par saison : deux détections en même temps n'en écrivent
-- pas deux (règle B-29).
create unique index sanctions_un_avertissement on public.sanctions (saison, joueur)
where sorte = 'avertissement';
create index sanctions_par_saison on public.sanctions (saison, id);
create index sanctions_par_joueur on public.sanctions (joueur, saison, id);

alter table public.sanctions enable row level security;
revoke all on public.sanctions from public, anon, authenticated;

-- Le butin pris entre un compte et les autres comptes d'un signalement, cette saison, toutes
-- ressources additionnées (le `loot` d'un combat, en unités entières ; ADR 0061, section 2) :
-- ce qu'il leur a pris, et ce qu'ils lui ont pris. Seuls les pillages gagnés comptent. Coût
-- borné : 21 comptes au plus, 3 attaques par jour et par cible, une saison (règle B-12).
create function public.butin_entre (p_saison bigint, p_joueur uuid, p_autres uuid[])
returns table (pris bigint, subi bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select
    coalesce((
      select sum(greatest(coalesce((a.resultat ->> 'loot')::numeric, 0), 0))
      from public.attaques a
      where a.attaquant = p_joueur
        and a.defenseur = any (p_autres)
        and a.saison = p_saison
        and a.etat = 'resolue'
        and coalesce((a.resultat ->> 'attackerWon')::boolean, false)
    ), 0)::bigint,
    coalesce((
      select sum(greatest(coalesce((a.resultat ->> 'loot')::numeric, 0), 0))
      from public.attaques a
      where a.attaquant = any (p_autres)
        and a.defenseur = p_joueur
        and a.saison = p_saison
        and a.etat = 'resolue'
        and coalesce((a.resultat ->> 'attackerWon')::boolean, false)
    ), 0)::bigint;
$$;

-- « Tricheur » est-il possible pour ce compte ? Il a pris quelque chose aux autres comptes du
-- signalement, cette saison (ADR 0058, section 5 : « S'il ne doit rien, c'est qu'il n'a pas
-- triché. »), et ce qu'ils lui ont pris ne compense pas ce qu'il a pris à `p_ecart` % près,
-- l'écart mesuré sur ce qu'il a pris (lecture de l'ADR 0061, section 2). Pour les deux sortes de
-- signalement : des amis qui jouent ensemble ne sont pas des tricheurs.
create function public.tricheur_possible (p_pris bigint, p_subi bigint, p_ecart integer)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_pris > 0 and (p_pris - p_subi) * 100 > p_ecart::bigint * p_pris;
$$;

-- La sanction suivante d'un tricheur : un avertissement, s'il n'en a pas reçu cette saison.
-- Déjà averti, la suivante est le bannissement (tâche R-142e) : rien de plus ne part encore.
create function public.sanctionner_tricheur (
  p_saison bigint,
  p_joueur uuid,
  p_signalement bigint,
  p_par text
) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.sanctions (saison, joueur, sorte, role, signalement, par)
  values (p_saison, p_joueur, 'avertissement', 'tricheur', p_signalement, p_par)
  on conflict (saison, joueur) where sorte = 'avertissement' do nothing;
end;
$$;

-- `signaler`, comme avant, et en plus : la même IP avec des pillages où un seul profite est jugée
-- par le jeu tout de suite, si le pillé n'a rien pris à celui qui profite de toute la saison
-- (ADR 0061, section 2, décision du 04/12/2026 : sinon, ce sont peut-être des amis, et le
-- signalement reste à regarder) ; avec plus de deux comptes, si le butin de la saison va dans
-- un seul sens entre tous (spécification, partie 5.2). Celui qui profite est « Tricheur » et
-- reçoit sa sanction suivante ; celui qui est pillé est « Nourrissière » (sa sanction viendra
-- avec R-142f). Une paire déjà jugée cette saison
-- ne rouvre pas de signalement : son nombre de pillages monte.
create or replace function public.signaler (p_saison bigint, p_sorte text, p_comptes jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_joueurs uuid[];
  v_id bigint;
  v_etat text;
begin
  select array_agg(distinct (c ->> 'joueur')::uuid)
  into v_joueurs
  from jsonb_array_elements(p_comptes) as c;
  if v_joueurs is null or cardinality(v_joueurs) < 2 or cardinality(v_joueurs) > 21 then
    return;
  end if;

  -- Déjà écarté : un signalement écarté de cette sorte qui tient déjà tous ces comptes. Pour une
  -- triche vue par le jeu, aussi déjà jugé : on garde le compte des pillages à jour, sans plus.
  select s.id, s.etat into v_id, v_etat
  from public.signalements_comptes e
  join public.signalements_triche s on s.id = e.signalement
  where e.joueur = v_joueurs[1]
    and s.saison = p_saison
    and s.sorte = p_sorte
    and (s.etat = 'ecarte' or (s.etat = 'juge' and p_sorte = 'meme_ip_pillages'))
    and (
      select count(*) from public.signalements_comptes c2
      where c2.signalement = s.id and c2.joueur = any (v_joueurs)
    ) = cardinality(v_joueurs)
  order by s.id desc
  limit 1;
  if v_etat = 'juge' then
    update public.signalements_comptes c
    set pillages = greatest(c.pillages, coalesce((n ->> 'pillages')::integer, 0))
    from jsonb_array_elements(p_comptes) as n
    where c.signalement = v_id and c.joueur = (n ->> 'joueur')::uuid;
  end if;
  if v_id is not null then
    return;
  end if;

  -- Le signalement ouvert qui tient déjà l'un de ces comptes, s'il reste de la place pour les
  -- autres : 21 comptes au plus par signalement (`CHEAT_REPORT_ACCOUNTS`, la borne du schéma de
  -- la vue du gardien). Une adresse partagée par beaucoup de monde ouvre un autre signalement
  -- plutôt que d'en faire grossir un seul sans fin (règle B-12).
  select s.id into v_id
  from public.signalements_comptes c
  join public.signalements_triche s on s.id = c.signalement
  where c.joueur = any (v_joueurs)
    and s.saison = p_saison
    and s.sorte = p_sorte
    and s.etat = 'a_regarder'
    and (
      select count(*) from public.signalements_comptes autre
      where autre.signalement = s.id and autre.joueur <> all (v_joueurs)
    ) + cardinality(v_joueurs) <= 21
  order by s.id desc
  limit 1
  for update of s;

  if v_id is null then
    insert into public.signalements_triche (saison, sorte)
    values (p_saison, p_sorte)
    returning id into v_id;
  end if;

  -- Toujours dans le même ordre (règle B-29) : deux détections en même temps ne se bloquent pas.
  insert into public.signalements_comptes (signalement, joueur, role, pillages)
  select
    v_id,
    (c ->> 'joueur')::uuid,
    c ->> 'role',
    greatest(coalesce((c ->> 'pillages')::integer, 0), 0)
  from jsonb_array_elements(p_comptes) as c
  order by (c ->> 'joueur')::uuid
  on conflict (signalement, joueur) do update
  set
    role = coalesce(excluded.role, public.signalements_comptes.role),
    pillages = greatest(excluded.pillages, public.signalements_comptes.pillages);

  -- La même IP et des pillages où un seul profite : une triche vue par le jeu (ADR 0054,
  -- section 1), depuis que le contrôle de l'en-tête fabriqué a réussi (spécification, partie 13),
  -- quand le pillé n'a rien pris à celui qui profite de toute la saison (ADR 0061, section 2).
  -- Le rôle d'un compte peut changer quand une autre détection le rejoint : on ne s'y fie donc
  -- pas seul. Le jeu ne juge seul que si, sur toute la saison et entre tous les comptes du
  -- signalement, le butin va dans un seul sens : rien n'a été pris à un compte qui profite, et
  -- un compte pillé n'a rien pris à personne. Sinon, le signalement reste à regarder.
  if p_sorte = 'meme_ip_pillages' and not exists (
    select 1
    from public.signalements_comptes p
    cross join lateral public.butin_entre(
      p_saison,
      p.joueur,
      array(
        select o.joueur from public.signalements_comptes o
        where o.signalement = v_id and o.joueur <> p.joueur
      )
    ) as b
    where p.signalement = v_id
      and case when p.role = 'profite' then b.subi > 0 else b.pris > 0 end
  ) then
    update public.signalements_comptes
    set verdict = case role when 'profite' then 'tricheur' else 'nourrissiere' end
    where signalement = v_id;
    update public.signalements_triche
    set etat = 'juge', decide_le = now()
    where id = v_id;
    perform public.sanctionner_tricheur(p_saison, c.joueur, v_id, 'jeu')
    from public.signalements_comptes c
    where c.signalement = v_id and c.role = 'profite'
    order by c.joueur;
  end if;
end;
$$;

-- « Triche » : le gardien juge un signalement à regarder, compte par compte.
-- `p_choix` : [{ numero, verdict }], un verdict par compte du signalement, désigné par son
-- numéro, pas un de plus, et au moins un « tricheur » ou « nourrissiere ». Renvoie `null` pour
-- qui n'est pas gardien ; 'decide' si le signalement n'est plus à regarder (déjà décidé, ou
-- parti : rejouer ne change rien) ; 'choix' si le choix ne va pas ; 'ok' sinon. Pas
-- d'identifiant d'ordre : la base vérifie, sous verrou, que le signalement est encore à
-- regarder ; c'est ce qui rend « Triche » rejouable sans effet (règle B-05). Tout s'écrit d'un
-- coup (règle B-06).
create function public.juger_signalement (
  p_joueur uuid,
  p_signalement bigint,
  p_choix jsonb,
  p_ecart integer
) returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saison bigint;
  v_comptes integer;
begin
  if not exists (select 1 from public.gardiens g where g.joueur = p_joueur) then
    return null;
  end if;
  select s.saison into v_saison
  from public.signalements_triche s
  where s.id = p_signalement and s.etat = 'a_regarder'
  for update;
  if not found then
    return 'decide';
  end if;

  if p_ecart is null or p_ecart not between 0 and 100
    or p_choix is null or jsonb_typeof(p_choix) <> 'array' then
    return 'choix';
  end if;
  select count(*) into v_comptes
  from public.signalements_comptes c
  where c.signalement = p_signalement;
  if jsonb_array_length(p_choix) <> v_comptes
    or (select count(distinct e ->> 'numero') from jsonb_array_elements(p_choix) as e) <> v_comptes
    or exists (
      select 1 from jsonb_array_elements(p_choix) as e
      where coalesce(e ->> 'verdict', '') not in ('tricheur', 'nourrissiere', 'pas_concerne')
        or not exists (
          select 1 from public.signalements_comptes c
          where c.signalement = p_signalement and c.numero::text = e ->> 'numero'
        )
    )
    or not exists (
      select 1 from jsonb_array_elements(p_choix) as e
      where e ->> 'verdict' in ('tricheur', 'nourrissiere')
    ) then
    return 'choix';
  end if;

  -- « Tricheur » seulement là où il est possible.
  if exists (
    select 1
    from jsonb_array_elements(p_choix) as e
    join public.signalements_comptes c
      on c.signalement = p_signalement and c.numero::text = e ->> 'numero'
    cross join lateral public.butin_entre(
      v_saison,
      c.joueur,
      array(
        select o.joueur from public.signalements_comptes o
        where o.signalement = p_signalement and o.joueur <> c.joueur
      )
    ) as b
    where e ->> 'verdict' = 'tricheur'
      and not public.tricheur_possible(b.pris, b.subi, p_ecart)
  ) then
    return 'choix';
  end if;

  update public.signalements_comptes c
  set verdict = e ->> 'verdict'
  from jsonb_array_elements(p_choix) as e
  where c.signalement = p_signalement and c.numero::text = e ->> 'numero';
  update public.signalements_triche
  set etat = 'juge', decide_le = now()
  where id = p_signalement;
  perform public.sanctionner_tricheur(v_saison, c.joueur, p_signalement, 'gardien')
  from public.signalements_comptes c
  where c.signalement = p_signalement and c.verdict = 'tricheur'
  order by c.joueur;
  return 'ok';
end;
$$;

-- Ce que voit le gardien : comme `lire_triche`, et en plus, pour chaque compte, son numéro dans
-- le signalement (pour le juger ; jamais son identifiant de compte ni son e-mail), le butin pris aux autres comptes du signalement et celui qu'ils lui
-- ont pris, et si « Tricheur » lui est possible ; puis les sanctions de la saison (50 au plus,
-- les plus récentes d'abord) ; et les mesures de la saison (règle C-17), sans personne :
-- signalements écartés et jugés, avertissements, ceux que le jeu a fait partir, ceux qui ont été
-- vus. `null` pour qui n'est pas gardien.
create function public.lire_triche_et_sanctions (
  p_joueur uuid,
  p_saison bigint,
  p_aujourdhui date,
  p_ecart integer
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.gardiens g where g.joueur = p_joueur) then
    return null;
  end if;

  return jsonb_build_object(
    'signalements', coalesce((
      select jsonb_agg(ouvert.ligne order by ouvert.id)
      from (
        select
          s.id,
          jsonb_build_object(
            'id', s.id,
            'sorte', s.sorte,
            'creeLe', floor(extract(epoch from s.cree_le) * 1000)::bigint,
            'comptes', (
              select coalesce(jsonb_agg(compte.ligne order by compte.rang), '[]'::jsonb)
              from (
                select
                  row_number() over (order by c.role nulls last, p.monde, p.place, c.joueur) as rang,
                  jsonb_build_object(
                    'numero', c.numero,
                    'nom', carte.vitrine ->> 'name',
                    'palier', (carte.vitrine ->> 'tier')::integer,
                    'zone', (carte.vitrine ->> 'zone')::integer,
                    'place', p.place,
                    'monde', p.monde,
                    'visiteur', coalesce(u.is_anonymous, false),
                    'role', c.role,
                    'pillages', c.pillages,
                    'pris', b.pris,
                    'subi', b.subi,
                    'tricheurPossible',
                    public.tricheur_possible(b.pris, b.subi, p_ecart)
                  ) as ligne
                from (
                  select c0.* from public.signalements_comptes c0
                  where c0.signalement = s.id
                  order by c0.joueur
                  limit 21
                ) as c
                left join public.places p on p.joueur = c.joueur and p.saison = s.saison
                left join auth.users u on u.id = c.joueur
                cross join lateral (
                  select public.vitrine_de(s.saison, c.joueur) as vitrine
                ) as carte
                cross join lateral public.butin_entre(
                  s.saison,
                  c.joueur,
                  array(
                    select o.joueur from public.signalements_comptes o
                    where o.signalement = s.id and o.joueur <> c.joueur
                    order by o.joueur
                    limit 21
                  )
                ) as b
              ) as compte
            )
          ) as ligne
        from public.signalements_triche s
        where s.saison = p_saison and s.etat = 'a_regarder'
        order by s.id
        limit 50
      ) as ouvert
    ), '[]'::jsonb),
    'sanctions', coalesce((
      select jsonb_agg(recente.ligne order by recente.id desc)
      from (
        select
          sa.id,
          jsonb_build_object(
            'id', sa.id,
            'nom', public.vitrine_de(sa.saison, sa.joueur) ->> 'name',
            'sorte', sa.sorte,
            'role', sa.role,
            'etat', sa.etat,
            'par', sa.par,
            'creeLe', floor(extract(epoch from sa.cree_le) * 1000)::bigint,
            'vue', sa.vue_le is not null
          ) as ligne
        from public.sanctions sa
        where sa.saison = p_saison
        order by sa.id desc
        limit 50
      ) as recente
    ), '[]'::jsonb),
    'mesures', jsonb_build_object(
      'ecartes', (
        select count(*) from public.signalements_triche st
        where st.saison = p_saison and st.etat = 'ecarte'
      ),
      'juges', (
        select count(*) from public.signalements_triche st
        where st.saison = p_saison and st.etat = 'juge'
      ),
      'avertissements', (
        select count(*) from public.sanctions sa
        where sa.saison = p_saison and sa.sorte = 'avertissement'
      ),
      'parLeJeu', (
        select count(*) from public.sanctions sa
        where sa.saison = p_saison and sa.par = 'jeu'
      ),
      'vues', (
        select count(*) from public.sanctions sa
        where sa.saison = p_saison and sa.vue_le is not null
      )
    ),
    'marquesDuJour', (
      select count(*) from public.marques_adresse m
      where m.joueur = p_joueur and m.jour = p_aujourdhui
    )
  );
end;
$$;

-- La sanction que le joueur n'a pas encore vue, cette saison : la plus ancienne ; `null` s'il
-- n'y en a pas. Lue à chaque visite (`/etat`) : un index, une ligne (règle B-12).
create function public.sanction_a_voir (p_joueur uuid, p_saison bigint)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('id', sa.id, 'sorte', sa.sorte)
  from public.sanctions sa
  where sa.joueur = p_joueur
    and sa.saison = p_saison
    and sa.etat = 'en_cours'
    and sa.vue_le is null
  order by sa.id
  limit 1;
$$;

-- « J'ai compris » : le joueur a vu sa sanction. Seulement la sienne ; rejouer ne change rien.
create function public.voir_sanction (p_joueur uuid, p_sanction bigint)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.sanctions
  set vue_le = now()
  where id = p_sanction and joueur = p_joueur and vue_le is null;
  return found;
end;
$$;

-- La purge des sanctions, lancée avec celle des signalements : au plus `p_limite` sanctions d'une
-- saison commencée avant `p_purger_avant`. Renvoie le nombre de sanctions effacées.
create function public.purger_sanctions (p_purger_avant timestamptz, p_limite integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_effaces integer;
begin
  if p_purger_avant is null or p_limite is null or p_limite not between 1 and 10000 then
    raise exception 'purger_sanctions : paramètres hors bornes';
  end if;
  delete from public.sanctions s
  where s.id in (
    select v.id
    from public.sanctions v
    where v.saison in (select z.id from public.saisons z where z.debut < p_purger_avant)
    order by v.id
    limit p_limite
    for update skip locked
  );
  get diagnostics v_effaces = row_count;
  return v_effaces;
end;
$$;

revoke all on function
  public.butin_entre (bigint, uuid, uuid[]),
  public.tricheur_possible (bigint, bigint, integer),
  public.sanctionner_tricheur (bigint, uuid, bigint, text),
  public.signaler (bigint, text, jsonb),
  public.juger_signalement (uuid, bigint, jsonb, integer),
  public.lire_triche_et_sanctions (uuid, bigint, date, integer),
  public.sanction_a_voir (uuid, bigint),
  public.voir_sanction (uuid, bigint),
  public.purger_sanctions (timestamptz, integer)
from public, anon, authenticated;

grant execute on function
  public.juger_signalement (uuid, bigint, jsonb, integer),
  public.lire_triche_et_sanctions (uuid, bigint, date, integer),
  public.sanction_a_voir (uuid, bigint),
  public.voir_sanction (uuid, bigint),
  public.purger_sanctions (timestamptz, integer)
to service_role;
