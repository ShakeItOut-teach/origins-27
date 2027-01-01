import { daughterCells, plannedLevel, queueHasRoom } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { FIRST_TROOP_COUNT, elementTier } from "@o27/data";
import type { Order, TutorialId } from "@o27/data";
import { boostTarget, payable } from "./habits";

const TROOPS = elementTier("troops");
const MAP = elementTier("map");
const HEROES = elementTier("heroes");

export function guidedOrder(state: PlayerState): Order | null {
  if (state.tier === TROOPS - 1 && plannedLevel(state, "nucleus") < 2) {
    return { type: "upgrade", organelle: "nucleus" };
  }
  if (state.tier >= HEROES && plannedLevel(state, "symbiosome") === 0) {
    return { type: "build", organelle: "symbiosome" };
  }
  if (state.tier < TROOPS || state.tier >= MAP) return null;
  if (plannedLevel(state, "nursery") === 0) return { type: "build", organelle: "nursery" };
  const wanted = FIRST_TROOP_COUNT - daughterCells(state);
  if (wanted <= 0 || state.training !== null) return null;
  return {
    type: "trainTroop",
    troop: "hunter",
    count: Math.max(1, Math.min(wanted, payable(state, "hunter"))),
  };
}

type Send = (order: Order) => boolean;

export function guidedBuild(state: PlayerState, send: Send): boolean | null {
  const order = guidedOrder(state);
  if (order === null || (state.construction !== null && !queueHasRoom(state))) return null;
  return order.type !== "trainTroop" && send(order);
}

export function guidedTraining(state: PlayerState, send: Send): boolean {
  const order = guidedOrder(state);
  if (order?.type !== "trainTroop") return false;
  send(order);
  return true;
}

export function earlyBoost(state: PlayerState, send: Send): void {
  const target = state.tier < elementTier("rivals") ? boostTarget(state, state.now) : null;
  if (target !== null) send({ type: "useBoost", target });
}

export const TUTORIALS_DONE: readonly [TutorialId, (state: PlayerState) => boolean][] = [
  ["Harvest", () => true],
  ["Build", (state) => state.counters.organellesBuilt >= 1],
  ["BuildQueue", (state) => state.buildQueue.length > 0],
  ["Bricks", (state) => state.organelles.ribosome >= 1],
  ["Nucleus", (state) => plannedLevel(state, "nucleus") >= 2],
  ["Divide", (state) => state.tier >= MAP],
  ["Expedition", (state) => state.counters.mapHarvests >= 1],
  ["Heroes", (state) => state.heroes.arrival === 0],
  ["Mutate", (state) => state.mutations.length > 0],
];

export function dueTutorials(state: PlayerState): readonly Order[] {
  return TUTORIALS_DONE.filter(
    ([tutorial, done]) => !state.tutorialRewards.includes(tutorial) && done(state),
  ).map(([tutorial]) => ({ type: "claimTutorial", tutorial }));
}
