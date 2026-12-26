import type { HeroSlot } from "@o27/data";
import { bonusLine, line } from "./battle";
import { leftDefense } from "./heroes";
import { departing } from "./sortie-hero";
import { armyHundredths, modifierPercent } from "./stats";
import type { BattleHero, BattleLead, BattleLine, Hunt, PlayerState } from "./types";

export function heroSide(state: PlayerState, slot: HeroSlot): { readonly hero?: BattleHero } {
  const hero = state.heroes[slot];
  const owned = hero === null ? undefined : state.heroes.owned[hero];
  if (hero === null || owned === undefined || leftDefense(state, slot)) return {};
  const stat = slot === "offense" ? "attack" : "defense";
  const without: PlayerState = { ...state, heroes: { ...state.heroes, [slot]: null } };
  const percent = modifierPercent(state, stat) - modifierPercent(without, stat);
  const hundredths = armyHundredths(state, stat) - armyHundredths(without, stat);
  return { hero: { hero, level: owned.level, stars: owned.stars, percent, hundredths } };
}

export function offenseAtDeparture(state: PlayerState): { readonly hero?: BattleHero } {
  return heroSide(departing(state), "offense");
}

export function leadOf({ hero, leader }: Pick<Hunt, "hero" | "leader">): BattleLead {
  if (hero !== undefined) return { hero };
  return leader === undefined ? { noHero: true } : {};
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
