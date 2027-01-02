import { BALANCE, elementTier } from "@o27/data";
import type { ResourceId } from "@o27/data";
import { earnChest } from "./chests";
import { middleProduction } from "./middle-production";
import { ranking } from "./power";
import type { Ranking } from "./power";
import { MICRO } from "./types";
import type { PlayerState, Step } from "./types";
import { openTier, seasonEndsAt } from "./unlock";

export interface LeagueGain extends Readonly<Record<ResourceId, number>> {
  readonly league: number;
}

export function leagueOf(rank: number, total: number): number {
  const leagues = BALANCE.leagues;
  for (let index = 0; index < leagues.length; index++) {
    const league = leagues[index];
    if (league !== undefined && rank * 100 <= total * league.topPercent) return index;
  }
  return leagues.length - 1;
}

export function leagueGain({ rows, mine }: Ranking): LeagueGain {
  const league = leagueOf(mine.rank, rows.length);
  const inside = rows.filter(({ rank }) => leagueOf(rank, rows.length) === league);
  return {
    league,
    ...middleProduction(inside, BALANCE.leagueReward.productionHours),
    proteins: (BALANCE.leagues[league]?.proteins ?? 0) * MICRO,
  };
}

const RANKED_FROM = elementTier("ranking");

export function leagueStep(state: PlayerState, at: number): Step {
  const isRanked = openTier(state, at - 1) >= RANKED_FROM;
  if (!isRanked || at >= seasonEndsAt(state)) return { state, events: [] };
  const eve = ranking({ ...state, now: at - 1 }, "power");
  const { league, ...loot } = leagueGain(eve);
  const counters = { ...state.counters, leagueEntered: state.counters.leagueEntered + 1 };
  const earned = earnChest(
    { ...state, counters },
    { kind: "league", at, level: league, ...loot, energy: 0, boosts: 0 },
  );
  return {
    state: earned.state,
    events: [{ type: "leagueReward", at, league, rank: eve.mine.rank, loot }, ...earned.events],
  };
}
