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

create function public.porter_les_avis () returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.avis a set joueur = new.joueur where a.joueur = old.joueur;
  return null;
end;
$$;

create trigger etats_joueur_porter_avis
after update of joueur on public.etats_joueur
for each row
when (old.joueur is distinct from new.joueur)
execute function public.porter_les_avis ();

revoke all on function
  public.rendre_avis_anonyme (),
  public.porter_les_avis ()
from public, anon, authenticated;

update public.avis a set joueur = null where a.joueur is null;
