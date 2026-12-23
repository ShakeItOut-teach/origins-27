/** La scène de la cellule : ce que le dessin reçoit de la partie. */
import type { Creature, PlayerState } from "@o27/core";
import type { Scene } from "./draw";

export function cellScene(
  state: Pick<PlayerState, "seed" | "organelles" | "construction" | "research">,
  creature: Creature,
): Scene {
  return {
    seed: state.seed,
    creature,
    organelles: state.organelles,
    building: state.construction?.organelle ?? null,
    researching: state.research !== null,
  };
}
