/**
 * Le filtre de la carte (QV-16, comme Rise of Kingdoms) : sur l'océan, le joueur choisit ce qui
 * se voit. Tout est montré par défaut ; sa propre cellule reste toujours visible. Le filtre ne
 * change que ce qui est dessiné et touchable : il n'enlève rien au jeu.
 */
import { slotRelation } from "@o27/core";
import type { PlayerState, Rival } from "@o27/core";
import type { OceanScene } from "../cell/OceanCanvas";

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

/** Un allié est dans « Alliés » ; tous les autres organismes sont des rivaux. */
export function relationLayer(relation: ReturnType<typeof slotRelation>): MapLayer {
  return relation === "ally" ? "allies" : "rivals";
}

/** La relation d'un rival à portée, lue sur sa place (« o:12 »). */
export function rivalLayer(state: PlayerState, rival: Rival): MapLayer {
  const slot = Number(rival.id.slice(rival.id.indexOf(":") + 1));
  return Number.isInteger(slot) ? relationLayer(slotRelation(state, slot)) : "rivals";
}

/** Les rivaux à portée dont le calque est montré. */
export function shownRivals(
  state: PlayerState,
  rivals: readonly Rival[],
  filter: MapFilter,
): Rival[] {
  return rivals.filter((rival) => filter[rivalLayer(state, rival)]);
}

/** Les gisements touchables, si leur calque est montré. */
export function shownDeposits<T>(deposits: readonly T[], filter: MapFilter): readonly T[] {
  return filter.deposits ? deposits : [];
}

/**
 * La scène de l'océan telle que la carte la montre : sans les calques éteints, et ce qu'il reste
 * des gisements au cinquantième. La cellule du joueur n'est jamais retirée.
 */
export function filterScene(scene: OceanScene, filter: MapFilter): OceanScene {
  return {
    ...scene,
    organisms: scene.organisms.filter((organism) => filter[relationLayer(organism.relation)]),
    deposits: filter.deposits
      ? scene.deposits.map((deposit) => ({ ...deposit, fill: shownFill(deposit.fill) }))
      : [],
    trails: filter.marches ? scene.trails : [],
  };
}

/**
 * Ce qu'il reste d'un gisement, tel que la carte le montre : au cinquantième. Ce qui repousse ne
 * change la scène qu'à un pas visible, et une planche figée ne se redessine pas pour rien
 * (charte G-53).
 */
export function shownFill(left: number): number {
  return Math.round(Math.min(Math.max(left, 0), 1) * 50) / 50;
}
