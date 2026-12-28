import { seasonDay, topChests } from "@o27/core";
import type { LeagueGain, PlayerState } from "@o27/core";
import { SEASON_DAYS } from "@o27/data";
import type { RankingId } from "@o27/data";
import { chestGains } from "./chestGains";
import type { ChestGain } from "./chestGains";
import { factIcons, legendOf, line } from "./facts";
import type { LegendEntry } from "./facts";
import { translate } from "./text";
import type { Lang } from "./text";
import { tutorialText } from "./tutorial";

export function leaguePays(state: PlayerState): boolean {
  return seasonDay(state, state.now) < SEASON_DAYS;
}

export function shownChests(state: PlayerState, category: RankingId, rank: number): number {
  return category === "power" && leaguePays(state) ? topChests(rank) : 0;
}

export function leagueGains(lang: Lang, gain: LeagueGain): ChestGain[] {
  return chestGains(lang, { ...gain, energy: 0, boosts: 0 });
}

const said = (lang: Lang, key: "league.middle" | "league.chests"): string =>
  tutorialText(translate(lang, key), (name) => translate(lang, name));

export function leagueMiddle(lang: Lang): string {
  return said(lang, "league.middle");
}

export function leagueLegend(lang: Lang, gain: LeagueGain, category: RankingId): LegendEntry[] {
  const facts = leagueGains(lang, gain).map(({ fact }) => fact);
  const icons = [...factIcons(facts), ...(category === "power" ? [line("chest")] : [])];
  return legendOf(lang, icons).map((entry) =>
    entry.id === "chest" ? { ...entry, text: said(lang, "league.chests") } : entry,
  );
}
