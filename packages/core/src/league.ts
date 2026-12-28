import { BALANCE } from "@o27/data";
import type { ResourceId } from "@o27/data";
import { earnChest } from "./chests";
import { along } from "./curve";
import { ranking } from "./power";
import type { RankRow, Ranking } from "./power";
import { MICRO } from "./types";
import type { PlayerState, Step } from "./types";
import { seasonEndsAt } from "./unlock";

export interface LeagueGain extends Readonly<Record<ResourceId, number>> {
  readonly league: number;
  readonly heroChests: number;
}

export function leagueOf(rank: number, total: number): number {
  const leagues = BALANCE.leagues;
  for (let index = 0; index < leagues.length; index++) {
    const league = leagues[index];
    if (league !== undefined && rank * 100 <= total * league.topPercent) return index;
  }
  return leagues.length - 1;
}

export function topChests(rank: number): number {
  return BALANCE.leagueReward.topChests[rank - 1] ?? 0;
}

function middlePower(rows: readonly RankRow[], league: number): number {
  const inside = rows.filter(({ rank }) => leagueOf(rank, rows.length) === league);
  const half = inside.length / 2;
  const around = inside.slice(Math.ceil(half) - 1, Math.floor(half) + 1);
  return around.reduce((sum, { score }) => sum + score, 0) / Math.max(1, around.length);
}

export function leagueGain({ rows, mine }: Ranking): LeagueGain {
  const league = leagueOf(mine.rank, rows.length);
  const { productionHours, sugarPerHour, bricksPercent } = BALANCE.leagueReward;
  const sugar = Math.floor(productionHours * along(sugarPerHour, middlePower(rows, league)));
  return {
    league,
    sugar: sugar * MICRO,
    bricks: Math.floor((sugar * bricksPercent) / 100) * MICRO,
    proteins: (BALANCE.leagues[league]?.proteins ?? 0) * MICRO,
    heroChests: topChests(mine.rank),
  };
}

export function leagueStep(state: PlayerState, at: number): Step {
  if (state.tier < BALANCE.ranking.tier || at >= seasonEndsAt(state)) return { state, events: [] };
  const eve = ranking({ ...state, now: at - 1 }, "power");
  const { league, heroChests, ...loot } = leagueGain(eve);
  const counters = { ...state.counters, leagueEntered: state.counters.leagueEntered + 1 };
  const earned = earnChest(
    { ...state, counters },
    {
      ...{ kind: "league", at, level: league, ...loot, energy: 0, boosts: 0 },
      ...(heroChests === 0 ? {} : { heroChests }),
    },
  );
  return {
    state: earned.state,
    events: [{ type: "leagueReward", at, league, rank: eve.mine.rank, loot }, ...earned.events],
  };
}
