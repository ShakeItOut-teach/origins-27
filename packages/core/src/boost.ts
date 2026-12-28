import { BALANCE } from "@o27/data";
import type { BoostGoal, BoostTarget, EvolutionId, Order, OrganelleId } from "@o27/data";
import { spentPurse, usableBoostMs } from "./start-boost";
import type { OrderErrorCode, PlayerState, Step } from "./types";
import { orderTier } from "./unlock";

export type BoostOrder = Extract<Order, { readonly type: "useBoost" }>;

export interface BoostChoice {
  readonly goal: "hour" | BoostGoal;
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
  const usable = usableBoostMs(state);
  const work = workOf(state, target);
  if (work === null || work.leftMs === 0 || usable <= 0) return [];
  const { what, level, leftMs } = work;
  const goal = usable >= leftMs ? "finish" : "all";
  const whole: BoostChoice = {
    goal,
    savedMs: Math.min(leftMs, usable),
    order: { type: "useBoost", target, through: { goal, what, level } },
  };
  if (whole.savedMs <= BOOST_MS) return [whole];
  return [{ goal: "hour", savedMs: BOOST_MS, order: { type: "useBoost", target } }, whole];
}

export function useBoost(
  state: PlayerState,
  { target, through }: BoostOrder,
): Step | { readonly error: OrderErrorCode } {
  const usable = usableBoostMs(state);
  if (usable <= 0) return { error: "noBoost" };
  const work = workOf(state, target);
  if (work === null) return { error: "nothingToBoost" };
  if (through !== undefined && (through.what !== work.what || through.level !== work.level))
    return { error: "nothingToBoost" };
  if (through?.goal === "finish" && usable < work.leftMs) return { error: "noBoost" };
  const wanted = through === undefined ? BOOST_MS : work.leftMs;
  const savedMs = Math.min(wanted, work.leftMs, usable);
  const sooner = <T extends { readonly endsAt: number }>(running: T | null): T | null =>
    running === null ? null : { ...running, endsAt: running.endsAt - savedMs };
  return {
    state: {
      ...state,
      ...spentPurse(state, savedMs),
      undo: state.undo?.target === target ? null : state.undo,
      ...(target === "construction"
        ? { construction: sooner(state.construction) }
        : { research: sooner(state.research) }),
    },
    events: [{ type: "boostUsed", at: state.now, target, savedMs }],
  };
}
