/** Déblocage progressif : quel palier le joueur a atteint, et ce que cela ouvre. */
import {
  BALANCE,
  HEROES,
  MAX_RELEASED_TIER,
  ORGANELLE_IDS,
  SEASON_DAYS,
  UNLOCKS,
  elementTier,
} from "@o27/data";
import type { OrderType, Unlock } from "@o27/data";
import { filledEnergy } from "./energy";
import { daughterCells } from "./sorties";
import { DAY_MS } from "./types";
import type { GameEvent, PlayerState, Step } from "./types";

/** Jour de saison à un instant donné (1 = premier jour). */
export function seasonDay(state: PlayerState, at: number): number {
  return Math.floor(Math.max(0, at - state.seasonStart) / DAY_MS) + 1;
}

export function nextSeasonDayAt(state: PlayerState): number {
  return state.seasonStart + seasonDay(state, state.now) * DAY_MS;
}

/**
 * La fermeture d'une saison qui a commencé à `start` : `SEASON_DAYS` jours de 24 h plus tard, le
 * même instant pour tous ses mondes. Le moteur ne fait jamais avancer une partie au-delà.
 */
export function seasonEndOf(start: number): number {
  return start + SEASON_DAYS * DAY_MS;
}

/** La fermeture de la saison de cette partie. */
export function seasonEndsAt(state: PlayerState): number {
  return seasonEndOf(state.seasonStart);
}

const ORDER_TIER = new Map<OrderType, number>(
  UNLOCKS.flatMap((unlock) => unlock.orders.map((order) => [order, unlock.tier] as const)),
);

/** Palier à partir duquel un ordre est autorisé. */
export function orderTier(order: OrderType): number {
  return ORDER_TIER.get(order) ?? Number.POSITIVE_INFINITY;
}

type Condition = NonNullable<Unlock["condition"]>;

function dayReached(state: PlayerState, minDay: number, at: number): boolean {
  return seasonDay(state, at) >= minDay;
}

function reached(state: PlayerState, counter: Condition["counter"]): number {
  if (counter === "nucleusLevel") return state.organelles.nucleus;
  if (counter === "daughterCells") return daughterCells(state);
  return state.counters[counter];
}

function counterReached(state: PlayerState, { counter, atLeast }: Condition): boolean {
  return reached(state, counter) >= atLeast;
}

export function heldTier(state: PlayerState): number {
  const start = elementTier("heroes");
  if (state.heroes.arrival < HEROES.arrivalChests) return start;
  if (state.counters.mutationsChosen > 0) return start;
  const built = ORGANELLE_IDS.filter((id) => id !== "symbiosome" && state.organelles[id] > 0);
  return Math.min(start, Math.max(...built.map((id) => BALANCE.organelles[id].tier)));
}

function conditionMet(state: PlayerState, unlock: Unlock, at: number): boolean {
  if (unlock.tier <= heldTier(state)) return true;
  if (unlock.minDay !== null && !dayReached(state, unlock.minDay, at)) return false;
  return unlock.condition === null || counterReached(state, unlock.condition);
}

export function openTier(state: PlayerState, at: number = state.now): number {
  const early = UNLOCKS.find(({ tier }) => tier > state.tier);
  const { tier, minDay } = early ?? { tier: state.tier, minDay: null };
  const open = !Number.isInteger(tier) && minDay !== null && dayReached(state, minDay, at);
  return open ? tier : state.tier;
}

export interface TierWait {
  readonly minDay: number | null;
  readonly conditions: readonly Condition[];
}

export function tierWait(state: PlayerState, tier: number): TierWait {
  const ahead = UNLOCKS.filter((unlock) => unlock.tier > state.tier && unlock.tier <= tier);
  const days = ahead.flatMap(({ minDay }) =>
    minDay === null || dayReached(state, minDay, state.now) ? [] : [minDay],
  );
  return {
    minDay: days.length === 0 ? null : Math.max(...days),
    conditions: ahead.flatMap(({ condition }) =>
      condition === null || counterReached(state, condition) ? [] : [condition],
    ),
  };
}

/**
 * Fait monter le joueur de palier tant que les conditions sont remplies,
 * sans jamais dépasser le dernier palier livré.
 */
export function evaluateTier(state: PlayerState, at: number): Step {
  let current = state;
  const events: GameEvent[] = [];
  for (;;) {
    const wanted = current.tier + 1;
    const next = UNLOCKS.find(({ tier }) => tier === wanted);
    if (next === undefined || next.tier > MAX_RELEASED_TIER) break;
    if (!conditionMet(current, next, at)) break;
    // Un nouveau palier remplit la jauge : le joueur peut essayer tout de suite la nouveauté.
    // Il ne la vide jamais : l'énergie gagnée au-delà du plein (un coffre) reste.
    current = { ...current, tier: next.tier, ...filledEnergy(current, at) };
    events.push({ type: "tierReached", at, tier: next.tier });
  }
  return { state: current, events };
}
