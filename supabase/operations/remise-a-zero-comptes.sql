-- Les comptes de la remise à zéro (ADR 0153), lus avant et après le bloc
-- `remise-a-zero-saison-1.sql`. Lecture seule : rien n'est écrit. Que des nombres : aucun
-- identifiant, aucune adresse, aucune donnée personnelle.
begin transaction read only;

select groupe, nom, lignes from (values
  ('1 partie', 'etats_joueur', (select count(*) from public.etats_joueur)),
  ('1 partie', 'ordres', (select count(*) from public.ordres)),
  ('1 partie', 'sauvegardes', (select count(*) from public.sauvegardes)),
  ('1 partie', 'places', (select count(*) from public.places)),
  ('1 partie', 'annonces_heros', (select count(*) from public.annonces_heros)),
  ('1 partie', 'vitrines', (select count(*) from public.vitrines)),
  ('1 partie', 'prises', (select count(*) from public.prises)),
  ('1 partie', 'attaques', (select count(*) from public.attaques)),
  ('1 partie', 'renforts', (select count(*) from public.renforts)),
  ('1 partie', 'espionnages', (select count(*) from public.espionnages)),
  ('1 partie', 'notifications_prevues', (select count(*) from public.notifications_prevues)),
  ('1 partie', 'votes_chef', (select count(*) from public.votes_chef)),
  ('1 partie', 'guerres', (select count(*) from public.guerres)),
  ('1 partie', 'messages_alliance', (select count(*) from public.messages_alliance)),
  ('1 partie', 'signalements_messages', (select count(*) from public.signalements_messages)),
  ('1 partie', 'masques_discussion', (select count(*) from public.masques_discussion)),
  ('1 partie', 'fins_de_saison', (select count(*) from public.fins_de_saison)),
  ('1 partie', 'clotures_monde', (select count(*) from public.clotures_monde)),
  ('1 partie', 'podium_lignes', (select count(*) from public.podium_lignes)),
  ('1 partie', 'podium_lignees', (select count(*) from public.podium_lignees)),
  ('2 souvenir', 'podiums', (select count(*) from public.podiums)),
  ('2 souvenir', 'palmares', (select count(*) from public.palmares)),
  ('2 souvenir', 'planches', (select count(*) from public.planches)),
  ('2 souvenir', 'signalements_triche', (select count(*) from public.signalements_triche)),
  ('2 souvenir', 'signalements_comptes', (select count(*) from public.signalements_comptes)),
  ('2 souvenir', 'sanctions', (select count(*) from public.sanctions)),
  ('3 garde', 'auth.users', (select count(*) from auth.users)),
  ('3 garde', 'auth.users anonymes', (select count(*) from auth.users where is_anonymous)),
  ('3 garde', 'auth.users avec e-mail', (select count(*) from auth.users where is_anonymous is not true)),
  ('3 garde', 'gardiens', (select count(*) from public.gardiens)),
  ('3 garde', 'arrivees', (select count(*) from public.arrivees)),
  ('3 garde', 'abonnements_push', (select count(*) from public.abonnements_push)),
  ('3 garde', 'demenagements', (select count(*) from public.demenagements)),
  ('3 garde', 'avis', (select count(*) from public.avis)),
  ('3 garde', 'presences', (select count(*) from public.presences))
) as t(groupe, nom, lignes)
order by groupe, nom;

-- Les trois tables du premier brouillon (ADR 0007), que le bloc retire : leurs lignes si elles
-- sont là, « aucune » sinon (après la remise à zéro, ou sur une base où seules les migrations
-- ont été rejouées). La requête est fabriquée avec les seules tables présentes, puis lancée par
-- `\gexec` : nommer une table absente serait une erreur.
select coalesce(
  string_agg(
    format('select %L::text as brouillon, count(*) as lignes from public.%I', c.relname, c.relname),
    ' union all ' order by c.relname
  ),
  'select ''aucune''::text as brouillon, null::bigint as lignes'
)
from pg_catalog.pg_class c
join pg_catalog.pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind in ('r', 'p', 'f', 'm')
  and c.relname in ('profiles', 'saves', 'leaderboard')
\gexec

-- La fonction `delete_me()` du brouillon, que le bloc retire : là ou non.
select to_regprocedure('public.delete_me()') is not null as fonction_delete_me_la;

-- Les deux dernières saisons : avant la remise à zéro, la 1 seule ; après, la neuve au jour 1.
select id, debut, graine, prochaine_place, monde_ouvert,
  floor(extract(epoch from now() - debut) / 86400)::int + 1 as jour
from public.saisons
order by id desc
limit 2;

rollback;
