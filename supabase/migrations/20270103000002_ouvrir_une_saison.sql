create function public.palmares_manquant (p_saison bigint) returns text
language sql
stable
set search_path = ''
as $$
  select case
    when not exists (select 1 from public.etats_joueur e where e.saison = p_saison)
      and not exists (select 1 from public.fins_de_saison f where f.saison = p_saison) then null
    when not exists (
      select 1 from public.podiums p where p.saison = p_saison and p.pret_le is not null
    ) then 'le podium n''est pas prêt'
    when not exists (
      select 1 from public.podiums p where p.saison = p_saison and p.rangs_finis_le is not null
    ) then 'les rangs ne sont pas tous numérotés'
    when exists (
      select 1
      from public.clotures_monde c
      where c.saison = p_saison
        and not exists (
          select 1 from public.palmares h where h.saison = c.saison and h.monde = c.monde
        )
    ) then 'un monde n''a pas sa ligne au Hall of Fame'
  end
$$;

create function public.graine_neuve (p_graines jsonb) returns bigint
language sql
stable
set search_path = ''
as $$
  select g.valeur::bigint
  from jsonb_array_elements_text(p_graines) with ordinality as g (valeur, rang)
  order by (
    select max(s.debut) from public.saisons s where s.graine = g.valeur::bigint
  ) nulls first, g.rang
  limit 1
$$;

create function public.presser_les_verrous (p_echeance timestamptz) returns void
language plpgsql
set search_path = ''
as $$
declare
  v_reste bigint;
begin
  v_reste := floor(extract(epoch from p_echeance - clock_timestamp()) * 1000);
  if v_reste <= 0 then
    raise exception 'Verrous non obtenus à temps. Rien n''est changé : relancer.';
  end if;
  perform set_config('lock_timeout', v_reste::text, true);
end;
$$;

create function public.compter_amis_en_attente (p_saison bigint, p_reglages jsonb) returns bigint
language plpgsql
set search_path = ''
as $$
declare
  v_plafond constant integer := (p_reglages ->> 'plafond_gestes')::integer;
  v_inviteur uuid;
  v_compte jsonb;
  v_amis bigint := 0;
begin
  for v_inviteur in
    select distinct i.inviteur from public.invitations i where i.compte_le is null order by 1
  loop
    v_compte := public.compter_amis(
      p_saison,
      v_inviteur,
      (p_reglages ->> 'palier')::integer,
      (p_reglages ->> 'payes')::integer,
      (p_reglages ->> 'coffres')::integer,
      (p_reglages ->> 'dixieme')::integer,
      (p_reglages ->> 'bonus')::integer
    );
    continue when v_compte is null;
    v_amis := v_amis + (v_compte ->> 'amis')::integer;
    perform public.noter_gestes(
      (now() at time zone 'UTC')::date,
      coalesce((v_compte ->> 'palier')::integer, 0),
      jsonb_build_object(
        'friendCounted', least((v_compte ->> 'amis')::integer, v_plafond),
        'friendSameAddress', least((v_compte ->> 'meme_adresse')::integer, v_plafond),
        'friendTenth', (v_compte ->> 'dixieme')::boolean::integer,
        'friendThirtieth', (v_compte ->> 'trentieme')::boolean::integer
      ),
      v_plafond,
      (p_reglages ->> 'garder_gestes')::integer
    );
  end loop;
  return v_amis;
end;
$$;

create function public.ouvrir_saison (
  p_usage text,
  p_phrase text,
  p_debut timestamptz,
  p_graine bigint,
  p_reglages jsonb
) returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_echeance constant timestamptz := clock_timestamp() + interval '15 seconds';
  v_debut constant timestamptz := date_trunc('milliseconds', coalesce(p_debut, now()));
  v_a_vider text[];
  v_archivees text[];
  v_souvenirs text[];
  v_citees text[];
  v_comptes uuid[];
  v_avant jsonb := '{}';
  v_videes jsonb := '{}';
  v_saison public.saisons%rowtype;
  v_neuve public.saisons%rowtype;
  v_fin timestamptz;
  v_graine bigint;
  v_amis bigint;
  v_archives bigint := 0;
  v_rangs bigint := 0;
  v_texte text;
  v_n bigint;
begin
  if p_usage is null or p_usage not in ('suivante', 'recommencer') then
    raise exception 'Usage inconnu : « suivante » ou « recommencer ». Rien n''est changé.';
  end if;
  foreach v_texte in array array[
    'jours', 'palier', 'payes', 'coffres', 'dixieme', 'bonus', 'plafond_gestes', 'garder_gestes'
  ] loop
    if coalesce(p_reglages ->> v_texte, '') !~ '^[1-9][0-9]{0,3}$' then
      raise exception 'Réglage % absent ou illisible. Rien n''est changé.', v_texte;
    end if;
  end loop;
  if jsonb_typeof(p_reglages -> 'graines') is distinct from 'array'
    or jsonb_array_length(p_reglages -> 'graines') not between 1 and 100 then
    raise exception 'Réglage graines absent ou illisible. Rien n''est changé.';
  end if;
  v_texte := public.tables_mal_classees();
  if v_texte is not null then
    raise exception 'Tables mal classées : %. Rien n''est changé.', v_texte;
  end if;
  v_archivees := array(
    select t.nom from public.sort_des_tables t where t.sort = 'archivee' order by t.nom
  );
  v_a_vider := array(
    select t.nom from public.sort_des_tables t
    where t.sort in ('archivee', 'effacee')
    order by t.nom = 'etats_joueur', t.nom
  );
  v_souvenirs := array(
    select t.nom from public.sort_des_tables t where t.sort = 'souvenir' order by t.nom
  );

  perform public.presser_les_verrous(v_echeance);
  v_comptes := array(select u.id from auth.users u order by u.id for key share of u);
  perform public.presser_les_verrous(v_echeance);
  lock table public.saisons in access exclusive mode;
  foreach v_texte in array v_a_vider loop
    if v_texte = 'etats_joueur' then
      perform public.presser_les_verrous(v_echeance);
      lock table public.codes_ami in exclusive mode;
    end if;
    perform public.presser_les_verrous(v_echeance);
    execute format('lock table public.%I in access exclusive mode', v_texte);
  end loop;
  foreach v_texte in array v_souvenirs loop
    perform public.presser_les_verrous(v_echeance);
    execute format('lock table public.%I in share mode', v_texte);
    execute format('select count(*) from public.%I', v_texte) into v_n;
    v_avant := v_avant || jsonb_build_object(v_texte, v_n);
  end loop;
  perform public.presser_les_verrous(v_echeance);

  select s.* into v_saison from public.saisons s order by s.debut desc, s.id desc limit 1;
  if not found or v_saison.debut > now()
    or v_saison.id <> (select max(s.id) from public.saisons s) then
    raise exception 'La dernière saison n''est pas celle qui se joue. Rien n''est changé.';
  end if;
  if p_phrase is distinct from (
    case p_usage
      when 'suivante' then format('OUVRIR-APRES-SAISON-%s', v_saison.id)
      else format('EFFACER-LES-PARTIES-DE-LA-SAISON-%s-EN-COURS', v_saison.id)
    end
  ) then
    raise exception 'La phrase n''est pas celle de cet usage pour la saison %. Rien n''est changé.',
      v_saison.id;
  end if;
  v_fin := v_saison.debut + make_interval(hours => 24 * (p_reglages ->> 'jours')::integer);
  if p_usage = 'recommencer' and now() >= v_fin then
    raise exception 'La saison % est finie : c''est « suivante » qu''il faut. Rien n''est changé.',
      v_saison.id;
  end if;
  if p_usage = 'suivante' and now() < v_fin then
    raise exception 'La saison % n''est pas finie. Rien n''est changé.', v_saison.id;
  end if;
  if p_usage = 'suivante' then
    v_texte := public.palmares_manquant(v_saison.id);
    if v_texte is not null then
      raise exception 'Le palmarès de la saison % n''est pas complet : %. Rien n''est changé.',
        v_saison.id, v_texte;
    end if;
  end if;
  if v_debut > now() or v_debut < now() - interval '1 hour' or v_debut <= v_saison.debut
    or (p_usage = 'suivante' and v_debut < v_fin) then
    raise exception 'Le début demandé est hors bornes. Rien n''est changé.';
  end if;
  v_graine := coalesce(p_graine, public.graine_neuve(p_reglages -> 'graines'));
  if v_graine is null or v_graine not between 1 and 2147483647 then
    raise exception 'La graine est hors bornes. Rien n''est changé.';
  end if;

  v_amis := public.compter_amis_en_attente(v_saison.id, p_reglages);

  foreach v_texte in array v_a_vider loop
    execute format('select count(*) from public.%I', v_texte) into v_n;
    v_videes := v_videes || jsonb_build_object(v_texte, v_n);
  end loop;
  foreach v_texte in array v_archivees loop
    execute format(
      'insert into archives.lignes (saison, nom_table, joueur, ligne)
       select $1, $2, t.joueur, to_jsonb(t) - ''joueur'' from public.%I t',
      v_texte
    ) using v_saison.id, v_texte;
    get diagnostics v_n = row_count;
    if v_n <> (v_videes ->> v_texte)::bigint then
      raise exception 'Vérification : la copie de % n''est pas entière. Tout est annulé.', v_texte;
    end if;
    v_archives := v_archives + v_n;
  end loop;
  if p_usage = 'suivante' then
    insert into public.rangs_saison (joueur, saison, monde, rang_monde, rang_saison)
    select f.joueur, f.saison, f.monde, f.rang_monde, f.rang_saison
    from public.fins_de_saison f
    where f.saison = v_saison.id and f.rang_monde is not null and f.rang_saison is not null;
    get diagnostics v_rangs = row_count;
  end if;

  v_citees := array(
    select t.nom
    from unnest(v_a_vider) as t (nom)
    where exists (
      select 1
      from pg_catalog.pg_constraint c
      join pg_catalog.pg_class r on r.oid = c.conrelid
      where c.contype = 'f' and c.confrelid = format('public.%I', t.nom)::regclass
        and r.relname <> all (v_a_vider)
    )
  );
  execute 'truncate table ' || (
    select string_agg(format('public.%I', t.nom), ', ')
    from unnest(v_a_vider) as t (nom)
    where t.nom <> all (v_citees)
  );
  foreach v_texte in array v_citees loop
    execute format('delete from public.%I', v_texte);
  end loop;

  update public.saisons s
  set remplacee_le = now(), interrompue = (p_usage = 'recommencer')
  where s.id = v_saison.id;
  perform setval(pg_get_serial_sequence('public.saisons', 'id'), v_saison.id);
  insert into public.saisons (debut, graine) values (v_debut, v_graine) returning * into v_neuve;

  if exists (
    select 1 from unnest(v_comptes) as k (id)
    where not exists (select 1 from auth.users u where u.id = k.id)
  ) then
    raise exception 'Vérification : un compte a disparu. Tout est annulé.';
  end if;
  foreach v_texte in array v_a_vider loop
    execute format('select count(*) from public.%I', v_texte) into v_n;
    if v_n <> 0 then
      raise exception 'Vérification : % a encore % lignes. Tout est annulé.', v_texte, v_n;
    end if;
  end loop;
  foreach v_texte in array v_souvenirs loop
    execute format('select count(*) from public.%I', v_texte) into v_n;
    if v_n - (v_texte = 'rangs_saison')::integer * v_rangs <> (v_avant ->> v_texte)::bigint then
      raise exception 'Vérification : % a changé pendant l''ouverture. Tout est annulé.', v_texte;
    end if;
  end loop;
  select s.* into v_saison
  from public.saisons s
  where s.debut <= now()
  order by s.debut desc
  limit 1;
  if v_saison is distinct from v_neuve or v_neuve.prochaine_place <> 0
    or v_neuve.monde_ouvert <> 1 or v_neuve.remplacee_le is not null then
    raise exception 'Vérification : la saison neuve n''est pas celle attendue. Tout est annulé.';
  end if;

  return jsonb_build_object(
    'usage', p_usage,
    'saison_neuve', v_neuve.id,
    'debut', v_neuve.debut,
    'graine', v_neuve.graine,
    'comptes', cardinality(v_comptes),
    'effacees', v_videes,
    'archives', v_archives,
    'rangs', v_rangs,
    'amis_comptes', v_amis
  );
end;
$$;

revoke all on function
  public.palmares_manquant (bigint),
  public.graine_neuve (jsonb),
  public.presser_les_verrous (timestamptz),
  public.compter_amis_en_attente (bigint, jsonb),
  public.ouvrir_saison (text, text, timestamptz, bigint, jsonb)
from public, anon, authenticated, service_role;
