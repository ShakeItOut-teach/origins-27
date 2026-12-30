import { isCount, isRecord } from "./save-guards";
import { sortedByKey } from "./save-parts";
import type { Contest, ContestWins } from "./types";

const FIRST_VERSION_WITH_WINS = 55;
const SIDE = /^(attack|defense):./;

function invalid(): never {
  throw new TypeError("sauvegarde invalide : concours");
}

const force = (value: unknown): number => (isCount(value) && value > 0 ? value : invalid());

function readWins(value: unknown): ContestWins {
  if (!isRecord(value) || !Array.isArray(value.specimens) || !isRecord(value.humans)) {
    return invalid();
  }
  return {
    specimens: value.specimens.map(force),
    humans: Object.fromEntries(
      Object.entries(value.humans).map(([side, won]) => [
        SIDE.test(side) ? side : invalid(),
        force(won),
      ]),
    ),
  };
}

export function readContest(value: unknown, version: number): Contest | null {
  if (!isRecord(value) || !isCount(value.week) || !isCount(value.base)) return null;
  const { week, base, wins } = value;
  return version < FIRST_VERSION_WITH_WINS || wins === undefined
    ? { week, base }
    : { week, base, wins: readWins(wins) };
}

export function writeContest(contest: Contest | null): Contest | null {
  if (contest === null) return null;
  const { week, base, wins } = contest;
  if (wins === undefined) return { week, base };
  return {
    ...{ week, base },
    wins: { specimens: [...wins.specimens], humans: sortedByKey(wins.humans) },
  };
}
