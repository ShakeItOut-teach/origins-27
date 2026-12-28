import { BALANCE } from "@o27/data";
import type { ResourceId } from "@o27/data";
import { earnChest } from "./chests";
import { ranking } from "./power";
import { MICRO } from "./types";
import type { PlayerState, Step } from "./types";

export function leagueOf(rank: number, total: number): number {
  const leagues = BALANCE.leagues;
  for (let index = 0; index < leagues.length; index++) {
    const league = leagues[index];
    if (league !== undefined && rank * 100 <= total * league.topPercent) return index;
  }
  return leagues.length - 1;
}

export function leagueRewardFor(league: number): Readonly<Record<ResourceId, number>> {
  const percent = BALANCE.leagues[league]?.rewardPercent ?? 0;
  const base = BALANCE.leagueReward;
  const scaled = (amount: number): number => Math.floor((amount * percent * MICRO) / 100);
  return {
    sugar: scaled(base.sugar),
    bricks: scaled(base.bricks),
    proteins: scaled(base.proteins),
  };
}

export function leagueStep(state: PlayerState, at: number): Step {
  if (state.tier < BALANCE.ranking.tier) return { state, events: [] };
  const { mine, rows } = ranking(state, "power");
  const league = leagueOf(mine.rank, rows.length);
  const loot = leagueRewardFor(league);
  const earned = earnChest(
    { ...state, counters: { ...state.counters, leagueEntered: state.counters.leagueEntered + 1 } },
    { kind: "league", at, level: league, ...loot, energy: 0, boosts: 0 },
  );
  return {
    state: earned.state,
    events: [{ type: "leagueReward", at, league, rank: mine.rank, loot }, ...earned.events],
  };
}
