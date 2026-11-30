-- Les limites de débit (règle B-08) : chaque chemin du serveur compte les demandes de chaque
-- joueur dans une fenêtre de temps. La base tient le compte, pas la mémoire d'une instance : les
-- instances du serveur partagent la même table. Les chiffres viennent de `packages/data`
-- (`RATE_LIMITS`) et arrivent en paramètres, comme les autres limites (`p_limite`, `p_par_minute`).
--
-- Une ligne par joueur et par chemin, réécrite sur place : la table ne grossit pas avec le temps
-- (règle B-13). Elle a au plus autant de lignes que de comptes fois le nombre de chemins, et la
-- suppression d'un compte efface les siennes. Elle est « unlogged » : écrite à chaque demande,
-- elle ne charge pas le journal de la base ; après une panne de la base elle repart vide, ce qui
-- ne fait que rouvrir les fenêtres en cours.
create unlogged table public.debits (
  joueur uuid not null references auth.users (id) on delete cascade,
  chemin text not null check (char_length(chemin) between 1 and 32),
  -- Début de la fenêtre en cours, en millisecondes (l'heure du serveur, comme `p_maintenant`).
  debut bigint not null,
  -- Demandes comptées dans cette fenêtre ; jamais plus que la limite plus un.
  nombre integer not null check (nombre >= 1),
  primary key (joueur, chemin)
);

alter table public.debits enable row level security;
revoke all on table public.debits from public, anon, authenticated;

-- Prend un jeton : vrai si la demande passe, faux si ce joueur a déjà fait `p_max` demandes sur
-- ce chemin dans la fenêtre en cours. Une seule instruction, qui verrouille la ligne : deux
-- demandes en même temps ne passent jamais toutes les deux la limite. Une demande refusée est
-- comptée mais ne repousse pas la fenêtre ; une heure qui recule reste dans la fenêtre en cours.
create function public.prendre_jeton (
  p_joueur uuid,
  p_chemin text,
  p_max integer,
  p_fenetre_ms bigint,
  p_maintenant bigint
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nombre integer;
begin
  insert into public.debits as d (joueur, chemin, debut, nombre)
  values (p_joueur, p_chemin, p_maintenant, 1)
  on conflict (joueur, chemin) do update set
    debut = case
      when d.debut + p_fenetre_ms <= excluded.debut then excluded.debut
      else d.debut
    end,
    nombre = case
      when d.debut + p_fenetre_ms <= excluded.debut then 1
      else least(d.nombre, p_max) + 1
    end
  returning d.nombre into v_nombre;
  return v_nombre <= p_max;
end;
$$;

-- Un verrou par joueur avant de compter (règle B-08) : sans lui, deux avis ou deux messages
-- envoyés en même temps lisent le même compte et passent tous les deux la limite. Le verrou
-- tient jusqu'à la fin de la transaction ; la première clé dit ce qu'on compte (27001 : les avis,
-- 27002 : les messages), la seconde est le joueur.
create or replace function public.donner_avis (
  p_joueur uuid,
  p_jour date,
  p_jour_saison integer,
  p_palier integer,
  p_note smallint,
  p_texte text,
  p_langue text,
  p_limite integer
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(27001, hashtext(p_joueur::text));
  if (select count(*) from public.avis where joueur = p_joueur and jour = p_jour) >= p_limite then
    return false;
  end if;
  insert into public.avis (joueur, jour, jour_saison, palier, note, texte, langue)
  values (p_joueur, p_jour, p_jour_saison, p_palier, p_note, p_texte, p_langue);
  return true;
end;
$$;

create or replace function public.ecrire_message (
  p_saison bigint,
  p_joueur uuid,
  p_texte text,
  p_palier integer,
  p_par_minute integer,
  p_jours integer
) returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_moi jsonb := public.vitrine_de(p_saison, p_joueur);
begin
  if v_moi is null or v_moi ->> 'banner' is null
    or coalesce((v_moi ->> 'tier')::integer, 0) < p_palier then
    return 'banc';
  end if;
  perform pg_advisory_xact_lock(27002, hashtext(p_joueur::text));
  if (
    select count(*) from public.messages_alliance m
    where m.auteur = p_joueur and m.cree_le > now() - interval '1 minute'
  ) >= p_par_minute then
    return 'trop';
  end if;
  delete from public.messages_alliance m where m.cree_le < now() - make_interval(days => p_jours);
  insert into public.messages_alliance (saison, banniere, auteur, place, nom, texte)
  values (
    p_saison,
    v_moi ->> 'banner',
    p_joueur,
    (v_moi ->> 'place')::integer,
    left(coalesce(v_moi ->> 'name', ''), 60),
    left(p_texte, 1000)
  );
  return 'ok';
end;
$$;

revoke all on function
  public.prendre_jeton (uuid, text, integer, bigint, bigint),
  public.donner_avis (uuid, date, integer, integer, smallint, text, text, integer),
  public.ecrire_message (bigint, uuid, text, integer, integer, integer)
from public, anon, authenticated;

grant execute on function
  public.prendre_jeton (uuid, text, integer, bigint, bigint)
to service_role;
