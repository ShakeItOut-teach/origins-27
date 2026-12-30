import { BALANCE } from "@o27/data";
import { contestTheme } from "./contest-calendar";
import { victoryOf } from "./experience";
import { markOf } from "./fight-essences";
import type { ContestWins, GameEvent, PlayerState } from "./types";

const { bestWins, humanWins } = BALANCE.contest.slain;

const NONE: ContestWins = { specimens: [], humans: {} };

const best = (forces: readonly number[]): readonly number[] =>
  [...forces].sort((one, other) => other - one).slice(0, bestWins);

const sum = (forces: readonly number[]): number =>
  forces.reduce((total, force) => total + force, 0);

export function slainForce({ specimens, humans }: ContestWins = NONE): number {
  const [most = 0] = best(specimens);
  const capped = Object.values(humans).map((force) => Math.min(force, most));
  return sum(best([...specimens, ...capped]));
}

export function slainByHumans(wins: ContestWins = NONE): number {
  return slainForce(wins) - slainForce({ ...wins, humans: {} });
}

function withHuman(
  humans: ContestWins["humans"],
  side: string,
  force: number,
): ContestWins["humans"] {
  const kept = Object.entries({ ...humans, [side]: Math.max(force, humans[side] ?? 0) })
    .sort(([one, first], [other, second]) => second - first || (one < other ? -1 : 1))
    .slice(0, humanWins)
    .sort(([one], [other]) => (one < other ? -1 : 1));
  return Object.fromEntries(kept);
}

function added(state: PlayerState, wins: ContestWins, event: GameEvent): ContestWins {
  if (event.type !== "raidReturned" && event.type !== "attackRepelled") return wins;
  const force = victoryOf(event);
  if (force === 0) return wins;
  if (event.versus !== true) return { ...wins, specimens: best([...wins.specimens, force]) };
  if (event.friend === true) return wins;
  const side = `${event.type === "raidReturned" ? "attack" : "defense"}:${markOf(state, event)}`;
  return { ...wins, humans: withHuman(wins.humans, side, force) };
}

export function trackWins(state: PlayerState, events: readonly GameEvent[]): PlayerState {
  const { contest, seasonStart } = state;
  if (contest === null || contestTheme(seasonStart, contest.week) !== "slain") return state;
  const before = contest.wins ?? NONE;
  const wins = events.reduce((kept, event) => added(state, kept, event), before);
  return wins === before ? state : { ...state, contest: { ...contest, wins } };
}
