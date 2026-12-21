/**
 * Ce que le rapport d'un combat garde du camp en plus de ses forces (ADR 0146) : le héros qui le
 * menait ou le gardait, et le niveau de la Paroi. Ce module ne décide rien : le combat a déjà
 * compté l'un et l'autre dans ses bonus et dans la ligne « wall » ; il les nomme pour le récit.
 */
import type { HeroSlot } from "@o27/data";
import { line } from "./battle";
import { modifierPercent } from "./stats";
import type { BattleHero, BattleLine, PlayerState } from "./types";

/**
 * Le héros de cette place, et ce qu'il a vraiment ajouté à l'attaque (l'offensif) ou à la défense
 * (le défensif) : le bonus du joueur avec lui, moins le bonus sans lui. Les plafonds et les
 * planchers du bonus sont ainsi comptés, sans refaire la règle des héros. `{}` sans héros à cette
 * place, ou si le sien n'y changeait rien (un héros de mouvement, par exemple).
 */
export function heroSide(state: PlayerState, slot: HeroSlot): { readonly hero?: BattleHero } {
  const hero = state.heroes[slot];
  const owned = hero === null ? undefined : state.heroes.owned[hero];
  if (hero === null || owned === undefined) return {};
  const stat = slot === "offense" ? "attack" : "defense";
  const without: PlayerState = { ...state, heroes: { ...state.heroes, [slot]: null } };
  const percent = modifierPercent(state, stat) - modifierPercent(without, stat);
  if (percent === 0) return {};
  return { hero: { hero, level: owned.level, stars: owned.stars, percent } };
}

/** Les morceaux de la défense, tels que `defenseParts` les a comptés. */
export interface DefenseParts {
  readonly cells: number;
  readonly wall: number;
  readonly bonusPercent: number;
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
    line("defenseBonus", parts.total - parts.cells - parts.wall, parts.bonusPercent),
    ...more,
  ];
}
