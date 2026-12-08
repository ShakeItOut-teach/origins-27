-- La part des espèces par mutation (plan de la qualité de vie, QV-18 ; ADR 0082).
--
-- Sous une mutation proposée, le joueur lit « 38 % des espèces l'ont choisie cette saison ».
-- Ce qui est gardé :
--   - pour chaque saison et chaque mutation, le nombre de joueurs qui l'ont choisie ;
--   - sous le nom vide (''), le nombre de joueurs qui ont choisi au moins une mutation.
-- Rien d'autre : ni le compte, ni la place, ni le nom (règle B-18). Seuls les joueurs comptent :
-- les rivaux simulés n'ont pas de mutation (règle B-26), et seul un ordre accepté par le serveur
-- passe ici (`noter_mutation`, appelée après la réponse).
--
-- Le seuil d'affichage (20 joueurs) vit dans `data` (`MUTATION_SHARE`, règle B-03) : la base
-- rend les nombres, le serveur ne les montre qu'au-delà du seuil.
--
-- Purge (règle B-13) : à chaque mutation notée, les compteurs des saisons commencées avant la
-- sienne partent, par lots de 100 (comme les masques de la discussion) : la table ne garde, au
-- bout du compte, que la saison en cours. Une saison n'a jamais plus de lignes que de mutations,
-- plus une. Si une saison est effacée, ses compteurs partent avec elle (suppression en cascade).
--
-- Accès refusé par défaut : seul le serveur (clé de service) y touche.

create table public.parts_mutations (
  saison bigint not null references public.saisons (id) on delete cascade,
  mutation text not null check (mutation ~ '^[a-zA-Z]{0,40}$'),
  joueurs integer not null default 0 check (joueurs >= 0),
  primary key (saison, mutation)
);

alter table public.parts_mutations enable row level security;
revoke all on table public.parts_mutations from public, anon, authenticated;

-- Un joueur vient de choisir `p_mutation`. `p_premiere` : c'est sa première mutation de la
-- saison, il entre dans le total. Un nom mal formé est refusé sans rien écrire. Les compteurs des
-- saisons plus anciennes partent au passage, 100 lignes au plus.
create function public.noter_mutation (
  p_saison bigint,
  p_mutation text,
  p_premiere boolean
) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_mutation is null or p_mutation !~ '^[a-zA-Z]{1,40}$' then
    raise exception 'mutation';
  end if;
  delete from public.parts_mutations p
  where (p.saison, p.mutation) in (
    select v.saison, v.mutation
    from public.parts_mutations v
    where v.saison in (
      select z.id from public.saisons z
      where z.debut < (select c.debut from public.saisons c where c.id = p_saison)
    )
    order by v.saison, v.mutation
    limit 100
    -- Deux joueurs qui choisissent en même temps ne s'attendent pas (règle B-28).
    for update skip locked
  );
  insert into public.parts_mutations (saison, mutation, joueurs)
  values (p_saison, p_mutation, 1)
  on conflict (saison, mutation) do update set
    joueurs = public.parts_mutations.joueurs + 1;
  if p_premiere then
    insert into public.parts_mutations (saison, mutation, joueurs)
    values (p_saison, '', 1)
    on conflict (saison, mutation) do update set
      joueurs = public.parts_mutations.joueurs + 1;
  end if;
end;
$$;

-- Les compteurs d'une saison : { "": total, "<mutation>": joueurs, … }, un objet vide sans
-- aucun choix. Lus par la clé primaire ; au plus une ligne par mutation.
create function public.lire_parts_mutations (p_saison bigint)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_object_agg(p.mutation, p.joueurs), '{}'::jsonb)
  from public.parts_mutations p
  where p.saison = p_saison;
$$;

-- Les droits : fermées aux joueurs (règle B-10), ouvertes au seul serveur.
revoke all on function
  public.noter_mutation (bigint, text, boolean),
  public.lire_parts_mutations (bigint)
from public, anon, authenticated;

grant execute on function
  public.noter_mutation (bigint, text, boolean),
  public.lire_parts_mutations (bigint)
to service_role;
