import { BALANCE } from "@o27/data";
import type { BoostGoal, BoostTarget, EvolutionId, Order, OrganelleId } from "@o27/data";
import type { OrderErrorCode, PlayerState, Step } from "./types";
import { orderTier } from "./unlock";

export type BoostOrder = Extract<Order, { readonly type: "useBoost" }>;

export interface BoostChoice {
  readonly goal: BoostGoal;
  readonly savedMs: number;
  readonly order: BoostOrder;
}

export const BOOST_MS = BALANCE.boost.minutes * 60_000;

export const boostsKept = (state: Pick<PlayerState, "boostMs">): number =>
  Math.ceil(state.boostMs / BOOST_MS);

interface Work {
  readonly what: OrganelleId | EvolutionId;
  readonly level: number;
  readonly leftMs: number;
}

function workOf(state: PlayerState, target: BoostTarget): Work | null {
  const running = target === "construction" ? state.construction : state.research;
  if (running === null) return null;
  const what = "organelle" in running ? running.organelle : running.evolution;
  return { what, level: running.toLevel, leftMs: Math.max(0, running.endsAt - state.now) };
}

export function boostChoices(state: PlayerState, target: BoostTarget): readonly BoostChoice[] {
  if (orderTier("useBoost") > state.tier) return [];
  const work = workOf(state, target);
  if (work === null || work.leftMs === 0 || state.boostMs <= 0) return [];
  const { what, level, leftMs } = work;
  const goal = state.boostMs >= leftMs ? "finish" : "all";
  const whole: BoostChoice = {
    goal,
    savedMs: Math.min(leftMs, state.boostMs),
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

export function useBoost(
  state: PlayerState,
  { target, through }: BoostOrder,
): Step | { readonly error: OrderErrorCode } {
  if (state.boostMs <= 0) return { error: "noBoost" };
  const work = workOf(state, target);
  if (work === null) return { error: "nothingToBoost" };
  if (through !== undefined && (through.what !== work.what || through.level !== work.level))
    return { error: "nothingToBoost" };
  if (through?.goal === "finish" && state.boostMs < work.leftMs) return { error: "noBoost" };
  const wanted = (through?.goal ?? "hour") === "hour" ? BOOST_MS : work.leftMs;
  const savedMs = Math.min(wanted, work.leftMs, state.boostMs);
  const sooner = <T extends { readonly endsAt: number }>(running: T | null): T | null =>
    running === null ? null : { ...running, endsAt: running.endsAt - savedMs };
  return {
    state: {
      ...state,
      boostMs: state.boostMs - savedMs,
      undo: state.undo?.target === target ? null : state.undo,
      ...(target === "construction"
        ? { construction: sooner(state.construction) }
        : { research: sooner(state.research) }),
    },
    events: [{ type: "boostUsed", at: state.now, target, savedMs }],
  };
}
