/** La scène de la cellule : ce que le dessin reçoit de la partie. */
import { companionForm } from "@o27/core";
import type { Creature, PlayerState } from "@o27/core";
import type { GeneFamily } from "@o27/data";
import type { Scene } from "./draw";

/** La teinte du compagnon : celle de la famille qui l'a façonné. */
const FAMILY_HUE: Readonly<Record<GeneFamily | "none", number>> = {
  none: 280,
  metabolism: 42,
  predation: 352,
  mobility: 165,
  resilience: 212,
};

export function cellScene(
  state: Pick<PlayerState, "seed" | "organelles" | "construction" | "research" | "companion">,
  creature: Creature,
): Scene {
  return {
    seed: state.seed,
    creature,
    organelles: state.organelles,
    building: state.construction?.organelle ?? null,
    researching: state.research !== null,
    companion:
      state.companion === null
        ? null
        : {
            species: state.companion.species,
            stage: companionForm(state.companion).stage,
            hue: FAMILY_HUE[companionForm(state.companion).family ?? "none"],
          },
  };
}
