\set reglages `cat supabase/operations/ouvrir-saison-reglages.json`
begin;

select set_config('essai.reglages', :'reglages', true);

insert into auth.users (id) values
  ('00000000-0000-4000-8000-0000000000a1'),
  ('00000000-0000-4000-8000-0000000000b2'),
  ('00000000-0000-4000-8000-0000000000c3');

do $$
declare
  a constant uuid := '00000000-0000-4000-8000-0000000000a1';
  b constant uuid := '00000000-0000-4000-8000-0000000000b2';
  c constant uuid := '00000000-0000-4000-8000-0000000000c3';
  s bigint;
  v_attaque uuid;
  v_message bigint;
  v_signalement bigint;
begin
  update public.saisons set debut = now() - interval '5 days'
  where id = (select max(id) from public.saisons)
  returning id into strict s;

  insert into public.etats_joueur (joueur, saison, etat, version) values
    (a, s, '{"tier":7,"de":"a"}', 3), (b, s, '{"tier":9,"de":"b"}', 1);
  insert into public.ordres (joueur, id, resultat)
    values (a, '00000000-0000-4000-8000-0000000000d1', '{"ok":true}');
  insert into public.sauvegardes (joueur, jour, etat, version) values (a, current_date, '{}', 1);
  insert into public.places (joueur, saison, monde, place) values (a, s, 1, 0), (b, s, 1, 1);
  insert into public.vitrines (saison, place, joueur, carte) values (s, 0, a, '{}');
  insert into public.prises (saison, gisement, quantite) values (s, 'd:1:2:3', 5);
  insert into public.attaques (
    saison, attaquant, defenseur, place_attaquant, place_defenseur, nom_attaquant, nom_defenseur,
    troupes, depart, arrivee, combat
  ) values (s, a, b, 0, 1, 'A', 'B', '{}', 1, 2, 3)
  returning id into v_attaque;
  insert into public.renforts (attaque, aidant, nom_aidant, troupes, arrivee)
    values (v_attaque, c, 'C', '{}', 2);
  insert into public.espionnages (
    saison, espion, cible, place_espion, place_cible, nom_espion, nom_cible, reussi, moment
  ) values (s, a, b, 0, 1, 'A', 'B', true, 1);
  insert into public.notifications_prevues (joueur, sorte, a, attaque) values
    (b, 'attack', 1, v_attaque), (a, 'build', 1, null);
  insert into public.votes_chef (saison, votant, candidat) values (s, a, 1);
  insert into public.guerres (saison, banniere, ennemie) values (s, 'AAA', 'BBB');
  insert into public.messages_alliance (saison, banniere, auteur, place, nom, texte)
    values (s, 'AAA', a, 0, 'A', 'Bonjour')
  returning id into v_message;
  insert into public.signalements_messages (message, joueur) values (v_message, b);
  insert into public.masques_discussion (saison, joueur, auteur, place, nom)
    values (s, b, a, 0, 'A');

  insert into public.fins_de_saison (saison, joueur, monde, place, pris_le, rang_monde, rang_saison)
    values (s, a, 1, 0, now(), 2, 5), (s, b, 1, 1, now(), null, null);
  insert into public.clotures_monde (saison, monde) values (s, 1);
  insert into public.podium_lignes (saison, sorte, cle, monde, entree)
    values (s, 'rang', '1', 1, '{}');
  insert into public.podium_lignees (saison, lignee, nombre) values (s, 'bacterie', 1);
  insert into public.podiums (saison) values (s);
  insert into public.planches (joueur, saison, planche) values (a, 1700000000000, '{}');
  insert into public.rangs_saison (joueur, saison, monde, rang_monde, rang_saison)
    values (c, s, 1, 1, 1);

  insert into public.signalements_triche (saison, sorte) values (s, 'meme_ip')
  returning id into v_signalement;
  insert into public.signalements_comptes (signalement, joueur, attaque)
    values (v_signalement, a, v_attaque);
  insert into public.sanctions (saison, joueur, sorte, role, signalement, par)
    values (s, a, 'avertissement', 'tricheur', v_signalement, 'jeu');
  insert into public.gardiens (joueur) values (c);
  insert into public.rythmes_joueur values (a, current_date, 0, 1, 0, 0);
  insert into public.arrivees (joueur, jour) values (a, current_date), (b, current_date);
  insert into public.presences (joueur, jour, jour_saison, palier) values (a, current_date, 1, 0);
  insert into public.avis (joueur, jour, jour_saison, palier, note)
    values (a, current_date, 1, 0, 5);
  insert into public.debits (joueur, chemin, debut, nombre) values (a, 'etat', 0, 1);
  insert into public.marques_adresse (joueur, jour, marque)
    values (a, current_date, repeat('f', 64));
  insert into public.abonnements_push (
    adresse, joueur, cle_appareil, secret_appareil, sortes, langue, cree_le, vu_le
  ) values (
    'https://push.example/1', b, repeat('a', 87), repeat('b', 22), array['attack'], 'fr', 0, 0
  );
  insert into public.demenagements (empreinte, joueur, appareil, secret, cree, expire)
    values (repeat('e', 64), a, repeat('c', 43), '', 0, 1);
  insert into public.parts_mutations (saison, mutation, joueurs) values (s, 'flagelle', 1);
  insert into public.mesures_terre (saison, mesure) values (s, 'terre');
  insert into public.mesures_heros (saison, mesure) values (s, 'heros');
  insert into public.mesures_reserve (saison, mesure) values (s, 'reserve');
  insert into public.usage_ordres (jour, type) values (current_date, 'harvest');
  insert into public.usage_refus (jour, code) values (current_date, 'closed');
  insert into public.usage_gestes (jour, palier, geste) values (current_date, 0, 'tap');
  insert into public.stats_notifications (jour, sorte) values (current_date, 'attack');
  insert into public.stats_demenagements (jour, issue) values (current_date, 'donne');
  insert into public.passages (preuve, code, cle, sel, cree, expire)
    values (repeat('a', 64), '47291836', repeat('K', 87), repeat('S', 22), 1, 2);
  insert into public.appels_pousser (qui, debut, nombre) values ('tache', 0, 1);
  insert into public.codes_ami (joueur, code) values (a, 'ABC234');
  insert into public.invitations (invite, inviteur, saison, naissance) values (b, a, s, 'ocean');
  insert into public.nouvelles_ami (joueur, sorte, autre) values (a, 'arrive', b);
  insert into public.amities (petit, grand) values (a, b);
  insert into public.demandes_ami (de, vers, saison) values (a, b, s);
  insert into public.noms (joueur, nom, forme) values (a, 'Mirtal', 'mirtal');
  insert into public.noms_precedents (joueur, nom, forme) values (a, 'Corail', 'corail');
  insert into public.signalements_nom (porteur, nom, forme, revoir_le)
    values (a, 'Mirtal', 'mirtal', now())
  returning id into v_signalement;
  insert into public.signalements_nom_joueurs (signalement, joueur) values (v_signalement, b);
  insert into public.noms_retires (empreinte) values (public.empreinte_du_nom('velum'));
end;
$$;

do $$
begin
  if public.tables_mal_classees() is not null then
    raise exception 'ECHEC : range chaque table dans public.sort_des_tables, par une migration : %',
      public.tables_mal_classees();
  end if;
end;
$$;

create function pg_temp.derniere () returns bigint
language sql
as $$ select max(s.id) from public.saisons s $$;

create function pg_temp.contenu (p_table text) returns text
language plpgsql
as $$
declare
  v_texte text;
begin
  execute format(
    'select count(*) || '' '' || coalesce(md5(string_agg(t::text, '' '' order by t::text)), '''')
     from public.%I t',
    p_table
  ) into v_texte;
  return v_texte;
end;
$$;

create function pg_temp.photo () returns jsonb
language sql
as $$
  select jsonb_object_agg(s.nom, pg_temp.contenu(s.nom))
    || jsonb_build_object('archives', (select count(*) from archives.lignes))
  from public.sort_des_tables s
$$;

create function pg_temp.phrase (p_usage text, p_saison bigint) returns text
language sql
as $$
  select case p_usage
    when 'suivante' then 'OUVRIR-APRES-SAISON-' || p_saison
    else 'EFFACER-LES-PARTIES-DE-LA-SAISON-' || p_saison || '-EN-COURS'
  end
$$;

create function pg_temp.ouvrir (
  p_usage text,
  p_phrase text default 'la bonne',
  p_debut timestamptz default null,
  p_graine bigint default null,
  p_reglages jsonb default current_setting('essai.reglages')::jsonb
) returns jsonb
language sql
as $$
  select public.ouvrir_saison(
    p_usage,
    case when p_phrase = 'la bonne' then pg_temp.phrase(p_usage, pg_temp.derniere()) else p_phrase end,
    p_debut,
    p_graine,
    p_reglages
  )
$$;

create function pg_temp.refus (
  p_attendu text,
  p_usage text,
  p_phrase text default 'la bonne',
  p_debut timestamptz default null,
  p_graine bigint default null,
  p_reglages jsonb default current_setting('essai.reglages')::jsonb
) returns void
language plpgsql
as $$
declare
  v_avant constant jsonb := pg_temp.photo();
  v_erreur text;
begin
  begin
    perform pg_temp.ouvrir(p_usage, p_phrase, p_debut, p_graine, p_reglages);
  exception when raise_exception then
    v_erreur := sqlerrm;
  end;
  if v_erreur is null or v_erreur not like p_attendu then
    raise exception 'ECHEC : refus attendu « % », obtenu « % »', p_attendu, v_erreur;
  end if;
  if pg_temp.photo() is distinct from v_avant then
    raise exception 'ECHEC : un refus a changé la base (%)', p_attendu;
  end if;
end;
$$;

savepoint les_refus;

do $$
declare
  s constant bigint := pg_temp.derniere();
  v_reglages constant jsonb := current_setting('essai.reglages')::jsonb;
begin
  if exists (
    select 1 from public.sort_des_tables t
    where t.nom not in ('palmares', 'palmares_apex') and pg_temp.contenu(t.nom) like '0 %'
  ) then
    raise exception 'ECHEC : l''essai n''a pas rempli toutes les tables : %', (
      select string_agg(t.nom, ', ') from public.sort_des_tables t
      where pg_temp.contenu(t.nom) like '0 %'
    );
  end if;

  perform pg_temp.refus('Usage inconnu%', 'effacer');
  perform pg_temp.refus('Usage inconnu%', null);
  perform pg_temp.refus('Réglage payes absent%', 'recommencer', p_reglages => v_reglages - 'payes');
  perform pg_temp.refus(
    'Réglage jours absent%', 'recommencer', p_reglages => v_reglages || '{"jours":"0"}'
  );
  perform pg_temp.refus(
    'Réglage graines absent%', 'recommencer', p_reglages => v_reglages || '{"graines":[]}'
  );
  perform pg_temp.refus('La saison % n''est pas finie%', 'suivante');
  perform pg_temp.refus('La phrase%', 'suivante', '');
  perform pg_temp.refus('La phrase%', 'recommencer', null);
  perform pg_temp.refus('La phrase%', 'recommencer', pg_temp.phrase('suivante', s));
  perform pg_temp.refus('La phrase%', 'suivante', pg_temp.phrase('recommencer', s));
  perform pg_temp.refus('La phrase%', 'recommencer', pg_temp.phrase('recommencer', s - 1));
  perform pg_temp.refus('La phrase%', 'recommencer', pg_temp.phrase('recommencer', s + 1));
  perform pg_temp.refus('Le début%', 'recommencer', p_debut => now() + interval '1 second');
  perform pg_temp.refus('Le début%', 'recommencer', p_debut => now() - interval '2 hours');
  perform pg_temp.refus('La graine%', 'recommencer', p_graine => 0);
  perform pg_temp.refus('La graine%', 'recommencer', p_graine => 2147483648);
end;
$$;

do $$
begin
  create table public.table_pas_rangee (id integer);
  create materialized view public.vue_pas_rangee as select 1 as id;
  perform pg_temp.refus('Tables mal classées%table_pas_rangee%vue_pas_rangee%', 'recommencer');
  insert into public.sort_des_tables (nom, sort) values
    ('table_pas_rangee', 'archivee'), ('vue_pas_rangee', 'gardee');
  perform pg_temp.refus('Tables mal classées : table_pas_rangee (sans colonne%', 'recommencer');
end;
$$;
rollback to savepoint les_refus;

do $$
begin
  insert into public.sort_des_tables (nom, sort) values ('table_disparue', 'effacee');
  begin
    perform pg_temp.ouvrir('recommencer');
    raise exception 'ECHEC : une table absente de la base n''arrête pas l''ouverture';
  exception when raise_exception then
    if sqlerrm not like 'Tables mal classées : table_disparue (absente)%' then
      raise;
    end if;
  end;
end;
$$;
rollback to savepoint les_refus;

create function public.essai_casser () returns trigger
language plpgsql
as $$
begin
  case current_setting('essai.casser')
    when 'compte' then
      delete from auth.users where id = '00000000-0000-4000-8000-0000000000c3';
    when 'partie' then
      insert into public.prises (saison, gisement, quantite)
      select s.id, 'd:1:2:3', 5 from public.saisons s limit 1;
    when 'souvenir' then
      delete from public.amities;
    when 'saison' then
      update public.saisons set prochaine_place = 1 where remplacee_le is null;
  end case;
  return null;
end;
$$;
create trigger essai_casser after insert on public.saisons
for each statement execute function public.essai_casser();
do $$
begin
  perform set_config('essai.casser', 'compte', true);
  perform pg_temp.refus('Vérification : un compte a disparu%', 'recommencer');
  perform set_config('essai.casser', 'partie', true);
  perform pg_temp.refus('Vérification : prises a encore%', 'recommencer');
  perform set_config('essai.casser', 'souvenir', true);
  perform pg_temp.refus('Vérification : amities a changé%', 'recommencer');
  perform set_config('essai.casser', 'saison', true);
  perform pg_temp.refus('Vérification : la saison neuve%', 'recommencer');
end;
$$;
rollback to savepoint les_refus;

do $$
declare
  s constant bigint := pg_temp.derniere();
begin
  update public.saisons set debut = now() - interval '27 days' + interval '1 second' where id = s;
  perform pg_temp.refus('La saison % n''est pas finie%', 'suivante');

  update public.saisons set debut = now() - interval '27 days' where id = s;
  perform pg_temp.refus('La saison % est finie%', 'recommencer');
  perform pg_temp.refus('Le palmarès%podium n''est pas prêt%', 'suivante');
  update public.podiums set pret_le = now(), podium = '{}' where saison = s;
  perform pg_temp.refus('Le palmarès%rangs ne sont pas tous%', 'suivante');
  update public.podiums set rangs_finis_le = now() where saison = s;
  perform pg_temp.refus('Le palmarès%Hall of Fame%', 'suivante');
  insert into public.palmares (saison, monde, entree, mesure) values (s, 1, '{}', '{}');
  insert into public.palmares_apex (saison, monde, rang, joueur)
    values (s, 1, 1, '00000000-0000-4000-8000-0000000000a1');
  perform pg_temp.refus('Le début%', 'suivante', p_debut => now() - interval '1 minute');

  insert into public.saisons (debut, graine) values (now() + interval '1 day', 5);
  perform pg_temp.refus('La dernière saison%', 'suivante');
  delete from public.saisons where debut > now();
  if public.palmares_manquant(s) is not null then
    raise exception 'ECHEC : un palmarès complet est dit incomplet';
  end if;
end;
$$;

create temporary table avant on commit drop as
select t.nom, t.sort, pg_temp.contenu(t.nom) as contenu from public.sort_des_tables t;
create temporary table essai_suivante on commit drop as
select pg_temp.derniere() as finie, pg_temp.ouvrir('suivante') as bilan;

do $$
declare
  a constant uuid := '00000000-0000-4000-8000-0000000000a1';
  b constant uuid := '00000000-0000-4000-8000-0000000000b2';
  s constant bigint := (select e.finie from essai_suivante e);
  v_bilan constant jsonb := (select e.bilan from essai_suivante e);
  v_reglages constant jsonb := current_setting('essai.reglages')::jsonb;
  v_neuve public.saisons%rowtype;
  v_ecarts text;
begin
  select string_agg(v.nom, ', ') into v_ecarts
  from avant v
  where case
    when v.sort in ('archivee', 'effacee') then pg_temp.contenu(v.nom) not like '0 %'
    else pg_temp.contenu(v.nom) <> v.contenu and v.nom not in (
      'saisons', 'rangs_saison', 'codes_ami', 'invitations', 'nouvelles_ami', 'usage_gestes',
      'signalements_comptes'
    )
  end;
  if v_ecarts is not null then
    raise exception 'ECHEC : après l''ouverture, ces tables n''ont pas le bon contenu : %', v_ecarts;
  end if;
  if (select count(*) from auth.users) <> 3
    or not exists (
      select 1 from public.signalements_comptes c where c.joueur = a and c.attaque is null
    ) then
    raise exception 'ECHEC : un compte ou un signalement a disparu';
  end if;

  select n.* into strict v_neuve from public.saisons n where n.debut <= now()
  order by n.debut desc limit 1;
  if v_neuve.id <> s + 1 or v_neuve.debut <> date_trunc('milliseconds', now())
    or v_neuve.graine <> (v_reglages -> 'graines' ->> 0)::bigint or v_neuve.remplacee_le is not null
    or v_neuve.prochaine_place <> 0 or v_neuve.monde_ouvert <> 1 then
    raise exception 'ECHEC : la saison neuve n''est pas celle attendue : %', to_jsonb(v_neuve);
  end if;
  if not exists (
    select 1 from public.saisons v where v.id = s and v.remplacee_le = now() and not v.interrompue
  ) then
    raise exception 'ECHEC : la saison finie n''est pas notée comme remplacée';
  end if;

  if (select count(*) from archives.lignes) <> 5 or not exists (
    select 1 from archives.lignes l
    where l.joueur = a and l.saison = s and l.nom_table = 'etats_joueur'
      and l.ligne -> 'etat' = '{"tier":7,"de":"a"}' and (l.ligne ->> 'version')::integer = 3
      and not l.ligne ? 'joueur'
  ) then
    raise exception 'ECHEC : la copie des parties n''est pas entière';
  end if;
  if not exists (
    select 1 from public.rangs_saison r
    where r.joueur = a and r.saison = s and r.monde = 1 and r.rang_monde = 2 and r.rang_saison = 5
  ) or exists (select 1 from public.rangs_saison r where r.joueur = b) then
    raise exception 'ECHEC : les rangs ne sont pas recopiés';
  end if;

  if not exists (
    select 1 from public.codes_ami c
    where c.joueur = a and c.comptes = 1 and c.payes = 1 and c.saison_payes = s
      and c.coffres_gagnes = (v_reglages ->> 'coffres')::integer and c.coffres_pris = 0
  ) or exists (select 1 from public.invitations i where i.compte_le is null)
    or not exists (
      select 1 from public.usage_gestes g
      where g.geste = 'friendCounted' and g.palier = 7 and g.nombre = 1
    ) or exists (select 1 from public.usage_gestes g where g.geste = 'friendTenth') then
    raise exception 'ECHEC : l''ami arrivé avant l''ouverture n''est pas compté';
  end if;

  if v_bilan <> jsonb_build_object(
    'usage', 'suivante', 'saison_neuve', s + 1, 'debut', v_neuve.debut, 'graine', v_neuve.graine,
    'comptes', 3, 'archives', 5, 'rangs', 1, 'amis_comptes', 1,
    'effacees', v_bilan -> 'effacees'
  ) or (v_bilan -> 'effacees' ->> 'etats_joueur')::integer <> 2
    or v_bilan::text ~ '[0-9a-f]{8}-[0-9a-f]{4}-' then
    raise exception 'ECHEC : le bilan n''est pas celui attendu : %', v_bilan;
  end if;

  perform pg_temp.refus('La phrase%', 'suivante', pg_temp.phrase('suivante', s));
  perform pg_temp.refus('La saison % n''est pas finie%', 'suivante');

  if public.prendre_place(v_neuve.id, b, 500) is distinct from 0 then
    raise exception 'ECHEC : le premier revenu n''a pas la place 0';
  end if;
  if public.enregistrer(b, s, 0, '{"de":"avant"}', null, null)
    or exists (select 1 from public.etats_joueur) then
    raise exception 'ECHEC : une partie est née dans la saison remplacée';
  end if;
  if not public.enregistrer(a, v_neuve.id, 0, '{"tier":0}', null, null) then
    raise exception 'ECHEC : un ancien joueur n''a pas sa partie neuve';
  end if;
  if public.enregistrer(
    a, v_neuve.id, 1, '{"tier":99}', '00000000-0000-4000-8000-0000000000d1', '{"ok":true}'
  ) or (select e.etat from public.etats_joueur e where e.joueur = a) <> '{"tier":0}' then
    raise exception 'ECHEC : un ordre d''avant l''ouverture a changé la partie neuve';
  end if;
end;
$$;

update public.saisons set debut = now() - interval '3 days' where id = pg_temp.derniere();
truncate avant;
insert into avant
select t.nom, t.sort, pg_temp.contenu(t.nom) from public.sort_des_tables t;
create temporary table essai_recommencer on commit drop as
select pg_temp.derniere() as interrompue, pg_temp.ouvrir('recommencer') as bilan;

do $$
declare
  a constant uuid := '00000000-0000-4000-8000-0000000000a1';
  c constant uuid := '00000000-0000-4000-8000-0000000000c3';
  s constant bigint := (select e.interrompue from essai_recommencer e);
  v_ecarts text;
begin
  select string_agg(v.nom, ', ') into v_ecarts
  from avant v
  where case
    when v.sort in ('archivee', 'effacee') then pg_temp.contenu(v.nom) not like '0 %'
    else v.nom <> 'saisons' and pg_temp.contenu(v.nom) <> v.contenu
  end;
  if v_ecarts is not null then
    raise exception 'ECHEC : après « recommencer », ces tables n''ont pas le bon contenu : %',
      v_ecarts;
  end if;
  if pg_temp.derniere() <> s + 1 or not exists (
    select 1 from public.saisons v where v.id = s and v.interrompue and v.remplacee_le is not null
  ) or (select n.graine from public.saisons n where n.id = s + 1)
    <> (current_setting('essai.reglages')::jsonb -> 'graines' ->> 1)::bigint then
    raise exception 'ECHEC : « recommencer » n''a pas ouvert la saison attendue';
  end if;
  if (select count(*) from archives.lignes l where l.saison = s) <> 2 then
    raise exception 'ECHEC : la partie interrompue n''est pas copiée';
  end if;
  perform pg_temp.refus('La phrase%', 'recommencer', pg_temp.phrase('recommencer', s));

  if public.graine_neuve('[22, 27, 91]') <> 91 or public.graine_neuve('[27]') <> 27 then
    raise exception 'ECHEC : la graine choisie n''est pas la moins récente';
  end if;

  insert into public.etats_joueur (joueur, saison, etat, version) values (a, s + 1, '{}', 1);
  update public.rangs_saison r set rang_saison = 6 where r.joueur = c;
  update public.etats_joueur e set joueur = c where e.joueur = a;
  if exists (select 1 from archives.lignes l where l.joueur = a)
    or (select count(*) from archives.lignes l where l.joueur = c) <> 4
    or (select string_agg(r.joueur || ' ' || r.rang_saison, ',') from public.rangs_saison r)
      <> c || ' 5' then
    raise exception 'ECHEC : la copie et le meilleur rang ne suivent pas une partie portée';
  end if;

  update archives.lignes l set archive_le = now() - interval '30 days' - interval '1 second'
  where l.nom_table = 'etats_joueur';
  if public.purger_archives(now() - interval '31 days', 500) <> 0
    or public.purger_archives(now() + interval '1 day', 1) <> 1
    or public.purger_archives(now() + interval '1 day', 500) <> 2 then
    raise exception 'ECHEC : la purge n''efface pas les copies de plus de 30 jours, par lots';
  end if;
  if exists (select 1 from archives.lignes l where l.nom_table = 'etats_joueur')
    or (select count(*) from archives.lignes) <> 4 then
    raise exception 'ECHEC : la purge a effacé une copie récente, ou gardé une vieille';
  end if;
  delete from auth.users where id = c;
  if exists (select 1 from archives.lignes l where l.joueur = c)
    or exists (select 1 from public.rangs_saison r where r.joueur = c) then
    raise exception 'ECHEC : la copie et le rang ne partent pas avec le compte';
  end if;
end;
$$;

do $$
declare
  v_role text;
  v_fonction text;
begin
  foreach v_role in array array['anon', 'authenticated', 'service_role'] loop
    foreach v_fonction in array array[
      'public.ouvrir_saison(text, text, timestamptz, bigint, jsonb)',
      'public.compter_amis_en_attente(bigint, jsonb)', 'public.presser_les_verrous(timestamptz)',
      'public.graine_neuve(jsonb)', 'public.palmares_manquant(bigint)',
      'public.tables_mal_classees()', 'public.refuser_saison_remplacee()',
      'public.porter_les_saisons_passees()'
    ] loop
      if has_function_privilege(v_role, v_fonction, 'execute') then
        raise exception 'ECHEC : % peut appeler %', v_role, v_fonction;
      end if;
    end loop;
    if has_schema_privilege(v_role, 'archives', 'usage')
      or has_table_privilege(v_role, 'archives.lignes', 'select')
      or has_table_privilege(v_role, 'public.sort_des_tables', 'select')
      or has_table_privilege(v_role, 'public.rangs_saison', 'insert, update, delete') then
      raise exception 'ECHEC : % touche aux archives, au classement ou aux rangs', v_role;
    end if;
    if has_table_privilege(v_role, 'public.rangs_saison', 'select') <> (v_role = 'service_role')
      or has_function_privilege(v_role, 'public.purger_archives(timestamptz, integer)', 'execute')
        <> (v_role = 'service_role') then
      raise exception 'ECHEC : droits de % sur les rangs ou la purge', v_role;
    end if;
  end loop;
end;
$$;

rollback;
