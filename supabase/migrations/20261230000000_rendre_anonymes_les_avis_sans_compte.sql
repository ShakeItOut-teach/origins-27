create function public.porter_avis (p_de uuid, p_vers uuid) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(27001, hashtext(p_de::text));
  update public.avis a set joueur = p_vers where a.joueur = p_de;
end;
$$;

create function public.porter_les_avis () returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.porter_avis(old.joueur, new.joueur);
  return null;
end;
$$;

create trigger etats_joueur_porter_avis
after update of joueur on public.etats_joueur
for each row
when (old.joueur is distinct from new.joueur)
execute function public.porter_les_avis ();

create function public.rendre_avis_anonyme () returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.texte := '';
  new.cree_le := new.jour::timestamp at time zone 'UTC';
  return new;
end;
$$;

create trigger avis_sans_compte
before update of joueur on public.avis
for each row
when (new.joueur is null)
execute function public.rendre_avis_anonyme ();

revoke all on function
  public.porter_avis (uuid, uuid),
  public.porter_les_avis (),
  public.rendre_avis_anonyme ()
from public, anon, authenticated;

grant execute on function public.porter_avis (uuid, uuid) to service_role;

update public.avis a set joueur = null where a.joueur is null;
