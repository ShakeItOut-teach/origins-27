import { BALANCE } from "@o27/data";
import type { BoostGoal, BoostTarget, EvolutionId, Order, OrganelleId, TroopId } from "@o27/data";
import { birthSchedule, nextBatch } from "./birth-queue";
import { boostOpen, spentPurse, usableBoostMs } from "./start-boost";
import type { OrderErrorCode, PlayerState, Step, Training } from "./types";

export type BoostOrder = Extract<Order, { readonly type: "useBoost" }>;

export interface BoostChoice {
  readonly goal: BoostGoal;
  readonly savedMs: number;
  readonly order: BoostOrder;
}

export const BOOST_MS = BALANCE.boost.minutes * 60_000;

export const boostsKept = (state: Pick<PlayerState, "boostMs">): number =>
  Math.ceil(state.boostMs / BOOST_MS);

export const boostsReady = (
  state: Pick<PlayerState, "tier" | "boostMs" | "startBoostMs">,
): number => Math.ceil(usableBoostMs(state) / BOOST_MS);

interface Work {
  readonly what: OrganelleId | EvolutionId | TroopId | "troopRank";
  readonly level: number;
  readonly leftMs: number;
}

function trainingWork(state: PlayerState): Work | null {
  const batch = birthSchedule(state)[0];
  if (batch === undefined) return null;
  return { what: batch.troop, level: 1, leftMs: Math.max(0, batch.endsAt - state.now) };
}

export function boostedWork(state: PlayerState, target: BoostTarget): Work | null {
  if (target === "training") return trainingWork(state);
  const running = state[target];
  if (running === null) return null;
  const leftMs = Math.max(0, running.endsAt - state.now);
  if ("rank" in running) return { what: "troopRank", level: running.rank, leftMs };
  const what = "organelle" in running ? running.organelle : running.evolution;
  return { what, level: running.toLevel, leftMs };
}

export function boostChoices(state: PlayerState, target: BoostTarget): readonly BoostChoice[] {
  if (!boostOpen(state.tier, target)) return [];
  const usable = usableBoostMs(state);
  const work = boostedWork(state, target);
  if (work === null || work.leftMs === 0 || usable <= 0) return [];
  const { what, level, leftMs } = work;
  if (target === "training" && usable < leftMs) return [];
  const goal = usable >= leftMs ? "finish" : "all";
  const whole: BoostChoice = {
    goal,
    savedMs: Math.min(leftMs, usable),
    order: { type: "useBoost", target, through: { goal, what, level } },
  };
  if (whole.savedMs <= BOOST_MS) return [whole];
  const hour: BoostChoice = {
    goal: "hour",
    savedMs: BOOST_MS,
    order: { type: "useBoost", target, through: { goal: "hour", what, level } },
  };
  return [hour, whole];
}

function bornAtOnce(state: PlayerState, training: Training, savedMs: number): Step {
  const { troop, remaining } = training;
  const grown = {
    ...state,
    ...spentPurse(state, savedMs),
    undo: state.undo?.target === "training" ? null : state.undo,
    troops: { ...state.troops, [troop]: state.troops[troop] + remaining },
  };
  return {
    state: nextBatch(grown, state.now),
    events: [
      { type: "boostUsed", at: state.now, target: "training", savedMs },
      { type: "troopBorn", at: state.now, troop, count: remaining },
    ],
  };
}

export function useBoost(
  state: PlayerState,
  { target, through }: BoostOrder,
): Step | { readonly error: OrderErrorCode } {
  if (!boostOpen(state.tier, target)) return { error: "locked" };
  const usable = usableBoostMs(state);
  if (usable <= 0) return { error: "noBoost" };
  const work = boostedWork(state, target);
  if (work === null) return { error: "nothingToBoost" };
  if (through !== undefined && (through.what !== work.what || through.level !== work.level))
    return { error: "nothingToBoost" };
  if (through?.goal === "finish" && usable < work.leftMs) return { error: "noBoost" };
  if (target === "training") {
    if (state.training === null) return { error: "nothingToBoost" };
    if (usable < work.leftMs) return { error: "noBoost" };
    return bornAtOnce(state, state.training, work.leftMs);
  }
  const wanted = (through?.goal ?? "hour") === "hour" ? BOOST_MS : work.leftMs;
  const savedMs = Math.min(wanted, work.leftMs, usable);
  const sooner = <T extends { readonly endsAt: number }>(running: T | null): T | null =>
    running === null ? null : { ...running, endsAt: running.endsAt - savedMs };
  return {
    state: {
      ...state,
      ...spentPurse(state, savedMs),
      undo: state.undo?.target === target ? null : state.undo,
      [target]: sooner(state[target]),
    },
    events: [{ type: "boostUsed", at: state.now, target, savedMs }],
  };
}
