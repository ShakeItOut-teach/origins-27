import { HEROES, HERO_IDS } from "@o27/data";
import type { HeroId } from "@o27/data";
import { heroPower } from "./heroes";
import type { Heroes, OrderErrorCode, OwnedHero, PlayerState, Step } from "./types";

export function devourGain(eaten: HeroId, owned: OwnedHero): number {
  return Math.trunc((heroPower(eaten, owned) * HEROES.devourPercent) / 100);
}

export function afterDevour(eater: OwnedHero, eaten: HeroId, owned: OwnedHero): OwnedHero {
  return { ...eater, absorbed: eater.absorbed + devourGain(eaten, owned) };
}

function devourPlan(
  heroes: Heroes,
  eater: HeroId,
  eaten: HeroId,
):
  | { readonly error: "sameHero" | "noHero" }
  | { readonly big: OwnedHero; readonly small: OwnedHero } {
  if (eater === eaten) return { error: "sameHero" };
  const big = heroes.owned[eater];
  const small = heroes.owned[eaten];
  return big === undefined || small === undefined ? { error: "noHero" } : { big, small };
}

export function devourRefusal(
  heroes: Heroes,
  eater: HeroId,
  eaten: HeroId,
): "sameHero" | "noHero" | null {
  const plan = devourPlan(heroes, eater, eaten);
  return "error" in plan ? plan.error : null;
}

export function devourHero(
  state: PlayerState,
  eater: HeroId,
  eaten: HeroId,
): Step | { readonly error: OrderErrorCode } {
  const heroes = state.heroes;
  const plan = devourPlan(heroes, eater, eaten);
  if ("error" in plan) return { error: plan.error };
  const { big, small } = plan;
  const absorbed = devourGain(eaten, small);
  const owned: Partial<Record<HeroId, OwnedHero>> = {};
  for (const id of HERO_IDS) {
    const entry = id === eater ? afterDevour(big, eaten, small) : heroes.owned[id];
    if (id !== eaten && entry !== undefined) owned[id] = entry;
  }
  return {
    state: {
      ...state,
      heroes: {
        ...heroes,
        owned,
        offense: heroes.offense === eaten ? null : heroes.offense,
        defense: heroes.defense === eaten ? null : heroes.defense,
      },
    },
    events: [{ type: "heroDevoured", at: state.now, eater, eaten, absorbed }],
  };
}
