-- Le compte des gestes faits à l'écran (tâche R-141, règle C-17) : par exemple le champ
-- « Aller à » de la carte de l'océan. L'appareil compte ses gestes et les envoie avec sa
-- visite suivante. La base n'en garde que des totaux, par jour, par palier et par geste, sans
-- le joueur : rien de personnel. Accès refusé par défaut : seul le serveur (clé de service) y
-- touche, et seul un gardien lit les totaux.

create table public.usage_gestes (
  jour date not null,
  palier integer not null check (palier >= 0),
  geste text not null check (geste ~ '^[a-zA-Z]{1,24}$'),
  nombre integer not null default 0 check (nombre >= 0),
  primary key (jour, palier, geste)
);

alter table public.usage_gestes enable row level security;
revoke all on public.usage_gestes from public, anon, authenticated;

-- Ajoute les gestes d'une visite aux totaux du jour. `p_gestes` est un objet { geste: nombre },
-- déjà vérifié par le serveur ; la base revérifie quand même chaque ligne : un nom mal formé
-- ou un nombre qui n'est pas un entier de 1 à 1000 est laissé, sans faire échouer le reste.
create function public.noter_gestes (p_jour date, p_palier integer, p_gestes jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  g record;
  n integer;
begin
  if p_gestes is null or jsonb_typeof(p_gestes) <> 'object' or p_palier is null or p_palier < 0 then
    return;
  end if;
  for g in select e.key, e.value from jsonb_each(p_gestes) e loop
    -- Le nombre n'est lu qu'une fois sûr d'être un entier : rien ne casse sur « 1.5 ».
    if g.key ~ '^[a-zA-Z]{1,24}$'
       and jsonb_typeof(g.value) = 'number'
       and g.value::text ~ '^[0-9]{1,4}$' then
      n := g.value::text::integer;
      if n between 1 and 1000 then
        insert into public.usage_gestes (jour, palier, geste, nombre)
        values (p_jour, p_palier, g.key, n)
        on conflict (jour, palier, geste) do update set
          nombre = public.usage_gestes.nombre + excluded.nombre;
      end if;
    end if;
  end loop;
end;
$$;

-- Les totaux des trente derniers jours, pour un gardien seulement (`null` pour tout autre).
create function public.statistiques_gestes (p_joueur uuid, p_aujourdhui date)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.gardiens where joueur = p_joueur) then
    return null;
  end if;
  return coalesce(
    (
      select jsonb_agg(
        jsonb_build_object('jour', u.jour, 'palier', u.palier, 'geste', u.geste, 'nombre', u.nombre)
        order by u.jour, u.palier, u.geste
      )
      from public.usage_gestes u
      where u.jour > p_aujourdhui - 30 and u.jour <= p_aujourdhui
    ),
    '[]'::jsonb
  );
end;
$$;

revoke all on function
  public.noter_gestes (date, integer, jsonb),
  public.statistiques_gestes (uuid, date)
from public, anon, authenticated;

grant execute on function
  public.noter_gestes (date, integer, jsonb),
  public.statistiques_gestes (uuid, date)
to service_role;

       and jsonb_typeof(g.value) = 'number'
       and g.value::text ~ '^[0-9]{1,4}
  end loop;
end;
$$;

-- Les totaux des trente derniers jours, pour un gardien seulement (`null` pour tout autre).
create function public.statistiques_gestes (p_joueur uuid, p_aujourdhui date)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.gardiens where joueur = p_joueur) then
    return null;
  end if;
  return coalesce(
    (
      select jsonb_agg(
        jsonb_build_object('jour', u.jour, 'palier', u.palier, 'geste', u.geste, 'nombre', u.nombre)
        order by u.jour, u.palier, u.geste
      )
      from public.usage_gestes u
      where u.jour > p_aujourdhui - 30 and u.jour <= p_aujourdhui
    ),
    '[]'::jsonb
  );
end;
$$;

revoke all on function
  public.noter_gestes (date, integer, jsonb),
  public.statistiques_gestes (uuid, date)
from public, anon, authenticated;

grant execute on function
  public.noter_gestes (date, integer, jsonb),
  public.statistiques_gestes (uuid, date)
to service_role;
 then
      n := g.value::text::integer;
      if n between 1 and 1000 then
        insert into public.usage_gestes (jour, palier, geste, nombre)
        values (p_jour, p_palier, g.key, n)
        on conflict (jour, palier, geste) do update set
          nombre = public.usage_gestes.nombre + excluded.nombre;
      end if;
    end if;
  end loop;
end;
$$;

-- Les totaux des trente derniers jours, pour un gardien seulement (`null` pour tout autre).
create function public.statistiques_gestes (p_joueur uuid, p_aujourdhui date)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.gardiens where joueur = p_joueur) then
    return null;
  end if;
  return coalesce(
    (
      select jsonb_agg(
        jsonb_build_object('jour', u.jour, 'palier', u.palier, 'geste', u.geste, 'nombre', u.nombre)
        order by u.jour, u.palier, u.geste
      )
      from public.usage_gestes u
      where u.jour > p_aujourdhui - 30 and u.jour <= p_aujourdhui
    ),
    '[]'::jsonb
  );
end;
$$;

revoke all on function
  public.noter_gestes (date, integer, jsonb),
  public.statistiques_gestes (uuid, date)
from public, anon, authenticated;

grant execute on function
  public.noter_gestes (date, integer, jsonb),
  public.statistiques_gestes (uuid, date)
to service_role;
