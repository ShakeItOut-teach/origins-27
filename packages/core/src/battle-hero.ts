import type { HeroSlot } from "@o27/data";
import { bonusLine, line } from "./battle";
import { leftDefense } from "./heroes";
import { departing } from "./sortie-hero";
import { modifierPercent } from "./stats";
import type { BattleHero, BattleLead, BattleLine, PlayerState } from "./types";

export function heroSide(state: PlayerState, slot: HeroSlot): { readonly hero?: BattleHero } {
  const hero = state.heroes[slot];
  const owned = hero === null ? undefined : state.heroes.owned[hero];
  if (hero === null || owned === undefined || leftDefense(state, slot)) return {};
  const stat = slot === "offense" ? "attack" : "defense";
  const without: PlayerState = { ...state, heroes: { ...state.heroes, [slot]: null } };
  const percent = modifierPercent(state, stat) - modifierPercent(without, stat);
  return { hero: { hero, level: owned.level, stars: owned.stars, percent } };
}

export function leadAtDeparture(state: PlayerState): BattleLead {
  const { hero } = heroSide(departing(state), "offense");
  return hero === undefined ? { noHero: true } : { hero };
}

export function leadOf({ hero, noHero }: BattleLead): BattleLead {
  return {
    ...(hero === undefined ? {} : { hero }),
    ...(noHero === undefined ? {} : { noHero }),
  };
}

/** Les morceaux de la défense, tels que `defenseParts` les a comptés. */
export interface DefenseParts {
  readonly cells: number;
  readonly wall: number;
  readonly bonus: number;
  readonly total: number;
}

/**
 * Les lignes d'une défense : la membrane et la Paroi, avec le niveau de la Paroi au moment du
 * combat, les bonus de défense, puis `more` (les renforts).
 */
export function defenseLines(
  state: PlayerState,
  parts: DefenseParts,
  more: readonly BattleLine[],
): BattleLine[] {
  return [
    { ...line("wall", parts.wall), level: state.organelles.wall },
    bonusLine("defenseBonus", parts.total - parts.cells - parts.wall, parts.bonus),
    ...more,
  ];
}
