-- La lutte contre la triche, les signalements (tâche R-142c ; ADR 0054, ADR 0055 ; spécification
-- R-142, parties 5 et 10). Le jeu ne punit personne ici : il écrit des signalements, que le
-- propriétaire (un gardien) regarde dans l'onglet « Triche ».
--
-- Deux sortes de signalements :
--   meme_ip          : des joueurs d'un même monde, cette saison, venus de la même adresse (une
--                      marque commune dans les `markDays` derniers jours) ;
--   meme_ip_pillages : la même adresse, et un compte qui a pillé l'autre au moins N fois sur la
--                      fenêtre, sans jamais être pillé en retour (« un seul profite »).
-- Des pillages seuls, sans même adresse, ne font rien (ADR 0055, section 2).
--
-- Un signalement ne garde jamais la marque elle-même : seulement les comptes, le nombre de
-- pillages, et des dates. Il part avec un compte supprimé, et au plus tard `reportDays` jours
-- après la fin de sa saison (`purger_signalements`, bornée, lancée par les visites).
-- Accès refusé par défaut : seul le serveur (clé de service) y touche.

create table public.signalements_triche (
  id bigint generated always as identity primary key,
  saison bigint not null references public.saisons (id) on delete cascade,
  sorte text not null check (sorte in ('meme_ip', 'meme_ip_pillages')),
  etat text not null default 'a_regarder' check (etat in ('a_regarder', 'ecarte', 'juge')),
  cree_le timestamptz not null default now(),
  decide_le timestamptz
);

create index signalements_triche_par_saison on public.signalements_triche (saison, sorte, etat);

create table public.signalements_comptes (
  signalement bigint not null references public.signalements_triche (id) on delete cascade,
  joueur uuid not null references auth.users (id) on delete cascade,
  -- Dans un pillage : celui qui profite, et celui qui est pillé. Rien pour la même IP seule.
  role text check (role in ('profite', 'pille')),
  pillages integer not null default 0 check (pillages >= 0),
  primary key (signalement, joueur)
);

create index signalements_comptes_par_joueur on public.signalements_comptes (joueur, signalement);

-- Compter les pillages d'un compte sur un autre, sur une fenêtre, sans parcourir la saison.
create index attaques_par_paire on public.attaques (attaquant, defenseur, combat);

alter table public.signalements_triche enable row level security;
alter table public.signalements_comptes enable row level security;
revoke all on public.signalements_triche, public.signalements_comptes
from public, anon, authenticated;

-- Écrit un signalement, ou complète celui qui est déjà ouvert pour l'un de ces comptes. Des faits
-- que le propriétaire a déjà écartés (les mêmes comptes, la même sorte, la même saison) ne
-- reviennent pas. `p_comptes` : [{ joueur, role, pillages }], 21 comptes au plus.
create function public.signaler (p_saison bigint, p_sorte text, p_comptes jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_joueurs uuid[];
  v_id bigint;
begin
  select array_agg(distinct (c ->> 'joueur')::uuid)
  into v_joueurs
  from jsonb_array_elements(p_comptes) as c;
  if v_joueurs is null or cardinality(v_joueurs) < 2 or cardinality(v_joueurs) > 21 then
    return;
  end if;

  -- Déjà écarté : un signalement écarté de cette sorte qui tient déjà tous ces comptes.
  if exists (
    select 1
    from public.signalements_comptes e
    join public.signalements_triche s on s.id = e.signalement
    where e.joueur = v_joueurs[1]
      and s.saison = p_saison
      and s.sorte = p_sorte
      and s.etat = 'ecarte'
      and (
        select count(*) from public.signalements_comptes c2
        where c2.signalement = s.id and c2.joueur = any (v_joueurs)
      ) = cardinality(v_joueurs)
  ) then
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
end;
$$;

-- La marque d'une visite (R-142b), et désormais la détection de la même IP seule : quand une
-- marque est nouvelle pour ce joueur et ce jour, les autres joueurs de son monde, cette saison,
-- qui ont la même marque dans la fenêtre de garde forment un signalement « meme_ip » (règle
-- B-14 : un monde ne regarde jamais un autre monde). Coût fixe : une marque nouvelle par joueur
-- et par jour, 200 lignes lues au plus, 20 autres comptes au plus.
drop function public.noter_marque (uuid, date, text, integer);

create function public.noter_marque (
  p_joueur uuid,
  p_jour date,
  p_marque text,
  p_garder_jours integer,
  p_saison bigint default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nouvelle integer;
  v_monde integer;
  v_autres jsonb;
begin
  if p_garder_jours is null or p_garder_jours < 1 or p_garder_jours > 30 then
    raise exception 'garder_jours';
  end if;
  insert into public.marques_adresse (joueur, jour, marque)
  values (p_joueur, p_jour, p_marque)
  on conflict do nothing;
  get diagnostics v_nouvelle = row_count;

  if v_nouvelle = 1 and p_saison is not null then
    select p.monde into v_monde
    from public.places p
    where p.joueur = p_joueur and p.saison = p_saison;
  end if;
  if v_monde is not null then
    select coalesce(jsonb_agg(jsonb_build_object('joueur', autres.joueur)), '[]'::jsonb)
    into v_autres
    from (
      select distinct recentes.joueur
      from (
        select m.joueur
        from public.marques_adresse m
        where m.marque = p_marque
          and m.jour > p_jour - p_garder_jours
          and m.joueur <> p_joueur
        order by m.jour desc
        limit 200
      ) as recentes
      where exists (
        select 1 from public.places p
        where p.joueur = recentes.joueur and p.saison = p_saison and p.monde = v_monde
      )
      limit 20
    ) as autres;
    if jsonb_array_length(v_autres) > 0 then
      perform public.signaler(
        p_saison,
        'meme_ip',
        v_autres || jsonb_build_array(jsonb_build_object('joueur', p_joueur))
      );
    end if;
  end if;

  -- La purge bornée de R-142b : au plus 100 marques expirées, les plus vieilles d'abord.
  delete from public.marques_adresse m
  where (m.joueur, m.jour, m.marque) in (
    select v.joueur, v.jour, v.marque
    from public.marques_adresse v
    where v.jour <= p_jour - p_garder_jours
    order by v.jour
    limit 100
    for update skip locked
  );
end;
$$;

-- Le règlement d'une attaque entre humains, et désormais la détection de « un seul profite » avec
-- la même IP : une marque commune aux deux comptes, gardée dans les `p_marque_jours` jours avant
-- le combat (`CHEAT.markDays`). Sans fenêtre, seuil ou durée (`null`), rien n'est regardé :
-- c'est le comportement d'avant.
-- Le signalement s'écrit dans la même écriture que le combat (règle B-06).
drop function public.regler_attaque (uuid, jsonb, jsonb, jsonb);

create function public.regler_attaque (
  p_attaque uuid,
  p_ecritures jsonb,
  p_resultat jsonb,
  p_detail jsonb,
  p_fenetre_ms bigint default null,
  p_pillages integer default null,
  p_marque_jours integer default null
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ecriture jsonb;
  v_saison bigint;
  v_attaquant uuid;
  v_defenseur uuid;
  v_combat bigint;
  v_compte integer;
  v_jour date;
begin
  perform 1 from public.attaques a where a.id = p_attaque and a.etat = 'en_route' for update;
  if not found then
    return false;
  end if;

  begin
    for v_ecriture in select * from jsonb_array_elements(coalesce(p_ecritures, '[]'::jsonb)) loop
      update public.etats_joueur
      set etat = v_ecriture -> 'etat', version = version + 1, mis_a_jour = now()
      where joueur = (v_ecriture ->> 'joueur')::uuid
        and version = (v_ecriture ->> 'version')::integer;
      if not found then
        raise exception 'version périmée' using errcode = '40001';
      end if;
    end loop;
  exception when serialization_failure then
    return false;
  end;

  update public.attaques
  set
    etat = case
      when p_resultat is null or p_resultat = 'null'::jsonb then 'annulee'
      when coalesce((p_resultat ->> 'fought')::boolean, false) then 'resolue'
      else 'rebond'
    end,
    resultat = nullif(p_resultat, 'null'::jsonb),
    detail = nullif(p_detail, 'null'::jsonb),
    regle_le = now()
  where id = p_attaque
  returning saison, attaquant, defenseur, combat
  into v_saison, v_attaquant, v_defenseur, v_combat;

  -- Un pillage réussi : l'attaquant a gagné et emporté quelque chose.
  if p_fenetre_ms is not null
    and p_pillages is not null
    and p_marque_jours is not null
    and coalesce((p_resultat ->> 'fought')::boolean, false)
    and coalesce((p_resultat ->> 'attackerWon')::boolean, false)
    and coalesce((p_resultat ->> 'loot')::numeric, 0) > 0 then
    v_jour := (to_timestamp(v_combat / 1000.0) at time zone 'utc')::date;
    select count(*) into v_compte
    from public.attaques a
    where a.attaquant = v_attaquant
      and a.defenseur = v_defenseur
      and a.combat > v_combat - p_fenetre_ms
      and a.etat = 'resolue'
      and coalesce((a.resultat ->> 'attackerWon')::boolean, false)
      and coalesce((a.resultat ->> 'loot')::numeric, 0) > 0;

    if v_compte >= p_pillages
      -- Jamais pillé en retour sur la fenêtre.
      and not exists (
        select 1
        from public.attaques a
        where a.attaquant = v_defenseur
          and a.defenseur = v_attaquant
          and a.combat > v_combat - p_fenetre_ms
          and a.etat = 'resolue'
          and coalesce((a.resultat ->> 'attackerWon')::boolean, false)
      )
      -- La même adresse : une marque commune, des `p_marque_jours` jours avant le combat.
      and exists (
        select 1
        from public.marques_adresse ma
        where ma.joueur = v_attaquant
          and ma.jour > v_jour - p_marque_jours
          and exists (
            select 1 from public.marques_adresse mb
            where mb.joueur = v_defenseur
              and mb.marque = ma.marque
              and mb.jour > v_jour - p_marque_jours
          )
      ) then
      perform public.signaler(
        v_saison,
        'meme_ip_pillages',
        jsonb_build_array(
          jsonb_build_object('joueur', v_attaquant, 'role', 'profite', 'pillages', v_compte),
          jsonb_build_object('joueur', v_defenseur, 'role', 'pille', 'pillages', v_compte)
        )
      );
    end if;
  end if;
  return true;
end;
$$;

-- Ce que voit le gardien dans l'onglet « Triche » : les signalements à regarder de la saison (50
-- au plus, les plus anciens d'abord ; 21 comptes au plus chacun, comme `signaler` et le schéma de
-- la vue), et combien de marques son propre compte a pour le jour (pour le contrôle de l'en-tête
-- fabriqué, spécification partie 13). `null` pour qui n'est pas gardien.
create function public.lire_triche (
  p_joueur uuid,
  p_saison bigint,
  p_aujourdhui date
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
                    'nom', carte.vitrine ->> 'name',
                    'palier', (carte.vitrine ->> 'tier')::integer,
                    'zone', (carte.vitrine ->> 'zone')::integer,
                    'place', p.place,
                    'monde', p.monde,
                    'visiteur', coalesce(u.is_anonymous, false),
                    'role', c.role,
                    'pillages', c.pillages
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
              ) as compte
            )
          ) as ligne
        from public.signalements_triche s
        where s.saison = p_saison and s.etat = 'a_regarder'
        order by s.id
        limit 50
      ) as ouvert
    ), '[]'::jsonb),
    'marquesDuJour', (
      select count(*) from public.marques_adresse m
      where m.joueur = p_joueur and m.jour = p_aujourdhui
    )
  );
end;
$$;

-- La purge des signalements, lancée avec l'effacement des saisons finies, au plus une fois par
-- heure, par les visites (`/etat`) : elle ne dépend pas de ce que le gardien ouvre l'onglet. Au
-- plus `p_limite` signalements d'une saison commencée avant `p_purger_avant` (`reportDays` jours
-- après la fin de la saison), avec leurs comptes. Renvoie le nombre de signalements effacés.
create function public.purger_signalements (p_purger_avant timestamptz, p_limite integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_effaces integer;
begin
  if p_purger_avant is null or p_limite is null or p_limite not between 1 and 10000 then
    raise exception 'purger_signalements : paramètres hors bornes';
  end if;
  delete from public.signalements_triche s
  where s.id in (
    select v.id
    from public.signalements_triche v
    where v.saison in (select z.id from public.saisons z where z.debut < p_purger_avant)
    order by v.id
    limit p_limite
    for update skip locked
  );
  get diagnostics v_effaces = row_count;
  return v_effaces;
end;
$$;

-- « Pas de triche » : le gardien écarte un signalement à regarder. `null` pour qui n'est pas
-- gardien ; faux si le signalement n'est plus à regarder (déjà décidé, ou parti).
create function public.ecarter_signalement (p_joueur uuid, p_signalement bigint)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.gardiens g where g.joueur = p_joueur) then
    return null;
  end if;
  update public.signalements_triche
  set etat = 'ecarte', decide_le = now()
  where id = p_signalement and etat = 'a_regarder';
  return found;
end;
$$;

revoke all on function
  public.signaler (bigint, text, jsonb),
  public.noter_marque (uuid, date, text, integer, bigint),
  public.regler_attaque (uuid, jsonb, jsonb, jsonb, bigint, integer, integer),
  public.lire_triche (uuid, bigint, date),
  public.purger_signalements (timestamptz, integer),
  public.ecarter_signalement (uuid, bigint)
from public, anon, authenticated;

grant execute on function
  public.noter_marque (uuid, date, text, integer, bigint),
  public.regler_attaque (uuid, jsonb, jsonb, jsonb, bigint, integer, integer),
  public.lire_triche (uuid, bigint, date),
  public.purger_signalements (timestamptz, integer),
  public.ecarter_signalement (uuid, bigint)
to service_role;
