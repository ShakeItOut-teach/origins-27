-- La lutte contre la triche (tâche R-142b, ADR 0054, section 5) : la marque brouillée de
-- l'adresse IP de chaque visite. L'adresse elle-même n'est jamais gardée : le serveur en fait une
-- empreinte (HMAC-SHA-256, avec une clé secrète à part) et ne garde que l'empreinte, une ligne
-- par joueur, par jour et par marque. Elle sert à repérer deux cellules venues de la même
-- adresse. Elle est effacée au bout de 30 jours (décision du propriétaire, durée passée par le
-- serveur depuis data) ; elle part avec le compte s'il est supprimé.
-- Accès refusé par défaut, comme partout : seul le serveur (clé de service) y touche.

create table public.marques_adresse (
  joueur uuid not null references auth.users (id) on delete cascade,
  jour date not null,
  marque text not null check (marque ~ '^[0-9a-f]{64}$'),
  primary key (joueur, jour, marque)
);

-- Retrouver les joueurs d'une même marque (la détection), et purger par jour.
create index marques_adresse_par_marque on public.marques_adresse (marque, jour);
create index marques_adresse_par_jour on public.marques_adresse (jour);

alter table public.marques_adresse enable row level security;
revoke all on public.marques_adresse from public, anon, authenticated;

-- Garde la marque d'une visite, une fois par joueur, par jour et par marque, puis efface ce qui
-- a `p_garder_jours` jours ou plus. La durée vient de data (`CHEAT.markDays`), bornée ici aussi.
create function public.noter_marque (
  p_joueur uuid,
  p_jour date,
  p_marque text,
  p_garder_jours integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_garder_jours is null or p_garder_jours < 1 or p_garder_jours > 30 then
    raise exception 'garder_jours';
  end if;
  insert into public.marques_adresse (joueur, jour, marque)
  values (p_joueur, p_jour, p_marque)
  on conflict do nothing;
  delete from public.marques_adresse m where m.jour <= p_jour - p_garder_jours;
end;
$$;

revoke all on function public.noter_marque (uuid, date, text, integer)
from public, anon, authenticated;

grant execute on function public.noter_marque (uuid, date, text, integer)
to service_role;
