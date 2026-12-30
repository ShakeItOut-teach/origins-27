select jsonb_pretty(
  public.ouvrir_saison(
    :'usage', :'phrase', null, nullif(:'graine', '')::bigint, :'reglages'::jsonb
  )
) as bilan;
