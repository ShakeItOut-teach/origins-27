import type { HeroId, HeroSlot } from "@o27/data";
import { assignHero } from "./heroes";
import { MARCHES, plannedLead } from "./marches";
import type { PlayerState } from "./types";

export interface LeadMove {
  readonly led: number | null;
  readonly bare: number | "defense";
}

export function leadMove(
  state: PlayerState,
  hero: HeroId,
  seat: HeroSlot | number,
): LeadMove | null {
  const led = MARCHES.find((march) => plannedLead(state, march) === hero) ?? null;
  const guards = state.heroes.defense === hero && seat !== "defense";
  if (guards) return { led: null, bare: "defense" };
  if (typeof seat === "number") return led === null || led === seat ? null : { led, bare: led };
  const moved = assignHero(state, seat, hero);
  if ("error" in moved) return null;
  const bare = MARCHES.find(
    (march) => plannedLead(state, march) !== null && plannedLead(moved.state, march) === null,
  );
  return bare === undefined ? null : { led, bare };
}
