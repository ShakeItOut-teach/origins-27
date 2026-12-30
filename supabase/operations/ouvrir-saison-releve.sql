select
  (select max(s.id) from public.saisons s) as derniere_saison,
  (select count(*) from public.saisons s) as saisons,
  (select count(*) from auth.users u) as comptes,
  (select count(*) from archives.lignes l) as copies;

select t.sort, t.nom, (
    xpath(
      '/row/n/text()',
      query_to_xml(format('select count(*) as n from public.%I', t.nom), false, true, '')
    )
  )[1]::text::bigint as lignes
from public.sort_des_tables t
order by t.sort, t.nom;
