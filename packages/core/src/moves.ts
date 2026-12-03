/**
 * Changer de case dans l'océan : « Remonter », qui fait changer de zone.
 */
import { RESOURCE_IDS } from "@o27/data";
import { ZONE_COUNT, cellIn, migrateOffer } from "./ocean";
import type { OrderErrorCode, PlayerState, Step } from "./types";

type Outcome = Step | { readonly error: OrderErrorCode };

/** Remonter d'une zone : la cellule s'installe plus près de la surface, pour de bon. */
export function migrate(state: PlayerState): Outcome {
  const offer = migrateOffer(state, state.now);
  if (offer === null || offer.zone >= ZONE_COUNT) return { error: "surface" };
  if (!offer.open) return { error: "zoneClosed" };
  // On ne déménage pas en laissant des cellules dehors.
  if (state.expedition !== null || state.hunt !== null || state.raid !== null) {
    return { error: "busy" };
  }
  if (RESOURCE_IDS.some((id) => state.resources[id] < offer.cost[id])) {
    return { error: "insufficient" };
  }
  // La case d'arrivée existe : on le vérifie avant de payer.
  cellIn(state.worldSeed, state.slot, offer.zone);
  return {
    state: {
      ...state,
      zone: offer.zone,
      resources: {
        sugar: state.resources.sugar - offer.cost.sugar,
        bricks: state.resources.bricks - offer.cost.bricks,
        proteins: state.resources.proteins - offer.cost.proteins,
      },
    },
    events: [{ type: "migrated", at: state.now, zone: offer.zone }],
  };
}
