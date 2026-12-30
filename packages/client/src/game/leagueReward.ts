import { DAY_MS, seasonDay } from "@o27/core";
import type { LeagueGain, PlayerState } from "@o27/core";
import { SEASON_DAYS } from "@o27/data";
import { chestGains } from "./chestGains";
import type { ChestGain } from "./chestGains";
import { factIcons, legendOf } from "./facts";
import type { LegendEntry } from "./facts";
import { translate } from "./text";
import type { Lang } from "./text";
import { tutorialText } from "./tutorial";

export function leaguePays(state: PlayerState): boolean {
  return seasonDay(state, state.now) < SEASON_DAYS;
}

export function leagueClosesIn(state: PlayerState): number {
  return state.seasonStart + seasonDay(state, state.now) * DAY_MS - state.now;
}

export function leagueGains(lang: Lang, gain: LeagueGain): ChestGain[] {
  return chestGains(lang, { ...gain, energy: 0, boosts: 0 });
}

export function leagueMiddle(lang: Lang): string {
  return tutorialText(translate(lang, "league.middle"), (name) => translate(lang, name));
}

export function leagueLegend(lang: Lang, gain: LeagueGain): LegendEntry[] {
  return legendOf(lang, factIcons(leagueGains(lang, gain).map(({ fact }) => fact)));
}
