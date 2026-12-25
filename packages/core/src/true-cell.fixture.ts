import { DAY_MS, createPlayer, humanCard, rankOf, withCrowd } from "./index";
import type { PlayerState, Rival } from "./index";
import { BALANCE } from "@o27/data";

const SEASON = 1_800_000_000_000;
const { organisms: ORGANISMS, guests: GUESTS } = BALANCE.world;
export const GUEST_SLOTS = Array.from({ length: GUESTS }, (_, index) => ORGANISMS + index);
export const LATE = 21;

export function slotOfRank(rank: number): number {
  for (let slot = 0; slot < ORGANISMS; slot += 1) if (rankOf(27, slot) === rank) return slot;
  throw new Error("rang sans place");
}

export function living(slot: number, zone: number): PlayerState {
  const now = SEASON + (LATE - 1) * DAY_MS;
  return { ...createPlayer(7, SEASON, now, { worldSeed: 27, slot }), tier: 9, zone };
}

export function seenBy(viewer: PlayerState, ...others: readonly PlayerState[]): PlayerState {
  return withCrowd(viewer, { cards: others.map(humanCard) });
}

export function rivalOf(rivals: readonly Rival[], other: PlayerState): Rival | undefined {
  return rivals.find((rival) => rival.id === `o:${String(other.slot)}`);
}
