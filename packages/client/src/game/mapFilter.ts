/**
 * Les calques de la carte (QV-16, comme Rise of Kingdoms ; repris sur la coupe, ADR 0143) : le
 * joueur choisit ce qui se voit. Tout est montré par défaut ; sa propre cellule reste toujours
 * visible. Le filtre ne change que ce qui est dessiné et touchable : il n'enlève rien au jeu.
 */
import type { CutTarget } from "./cutTargets";

/** Ce qu'on peut cacher : mes marches (les trajets de mes groupes), alliés, rivaux, gisements. */
export const MAP_LAYERS = ["marches", "allies", "rivals", "deposits"] as const;
export type MapLayer = (typeof MAP_LAYERS)[number];
export type MapFilter = Readonly<Record<MapLayer, boolean>>;

export const SHOW_ALL: MapFilter = { marches: true, allies: true, rivals: true, deposits: true };

/** Les calques offerts : « Alliés » seulement quand le joueur a une alliance (pas de choix vide). */
export function mapLayers(inAlliance: boolean): MapLayer[] {
  return MAP_LAYERS.filter((layer) => layer !== "allies" || inAlliance);
}

/** Un calque allumé ou éteint. */
export function toggleLayer(filter: MapFilter, layer: MapLayer): MapFilter {
  return { ...filter, [layer]: !filter[layer] };
}

/** Combien de calques offerts sont montrés. */
export function shownCount(filter: MapFilter, layers: readonly MapLayer[]): number {
  return layers.filter((layer) => filter[layer]).length;
}

/** Le calque d'une cible ; `null` pour ce qui ne se cache pas (lieux, proies, prédateurs). */
export function targetLayer(target: CutTarget): MapLayer | null {
  if (target.kind === "deposit") return "deposits";
  if (target.kind !== "rival") return null;
  return target.side === "ally" ? "allies" : "rivals";
}

/** Les cibles dont le calque est montré. */
export function shownTargets(targets: readonly CutTarget[], filter: MapFilter): CutTarget[] {
  return targets.filter((target) => {
    const layer = targetLayer(target);
    return layer === null || filter[layer];
  });
}
