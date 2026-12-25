import { bornBatch, hungerAt, produce } from "./births";
import type { BirthLimits } from "./births";
import { trainMs } from "./hunt";
import { spliceDue, spliced } from "./splicing";
import type { GameEvent, PlayerState, Step } from "./types";

const NEVER = Number.POSITIVE_INFINITY;

function within(at: number, { until, before }: BirthLimits): boolean {
  return at <= until && at < before;
}

export function growsTogether(state: PlayerState, limits: BirthLimits): boolean {
  if (within(spliceDue(state), limits)) return true;
  const { training } = state;
  if (training === null || training.remaining < 2) return false;
  return within(training.nextAt + trainMs(state, training.troop), limits);
}

function growthStep(state: PlayerState, limits: BirthLimits): Step | null {
  const birth = state.training?.nextAt ?? NEVER;
  const splice = spliceDue(state);
  const at = Math.min(birth, splice);
  if (!within(at, limits) || hungerAt(state) < at) return null;
  if (birth > splice) return spliced(produce(state, at), at);
  return bornBatch(state, { ...limits, until: Math.min(limits.until, splice) });
}

export function growth(state: PlayerState, limits: BirthLimits): Step {
  let current = state;
  const events: GameEvent[] = [];
  for (let step = growthStep(state, limits); step !== null; step = growthStep(current, limits)) {
    current = step.state;
    events.push(...step.events);
  }
  return { state: current, events };
}
