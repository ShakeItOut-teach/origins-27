/**
 * Un morceau du jeu chargé à la demande peut ne pas arriver : réseau coupé, ou version
 * remplacée en ligne entre-temps. Son échec ne doit jamais atteindre le rendu, où React
 * démonterait tout (page blanche, règle F-05) : on rend alors `nothing`, et le chargement
 * sera retenté la fois suivante.
 */
export function orNothing<T>(load: () => Promise<T>, nothing: T): () => Promise<T> {
  // L'échec est réparé : le joueur garde son jeu, sans ce morceau.
  return () => load().catch(() => nothing);
}
