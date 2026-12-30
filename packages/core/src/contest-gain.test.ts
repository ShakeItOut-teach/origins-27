import { BALANCE, SEASON_DAYS } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  contestBoard,
  contestChests,
  contestEndsAt,
  contestGain,
  contestPays,
  contestProgress,
  createPlayer,
  deserializeState,
  humanCard,
  partyOf,
  ranking,
  serializeState,
  withCrowd,
} from "./index";
import type { PlayerState, RankRow, RewardChest, Step } from "./index";

const HOUR = 3_600_000;
const SEASON = 1_800_000_000_000;
const RULES = BALANCE.contest;
const FIRST_END = SEASON + 7 * DAY_MS;

function player(day: number, hunters = 5): PlayerState {
  const now = SEASON + (day - 1) * DAY_MS + HOUR;
  const base = createPlayer(7, SEASON, now, { worldSeed: 27, slot: 4 });
  const entered: PlayerState = {
    ...base,
    tier: 7,
    organelles: { ...base.organelles, mitochondrion: 3, vacuole: 5, nursery: 1, nucleus: 6 },
    resources: { sugar: 1e9 * MICRO, bricks: 0, proteins: 0 },
    shieldUntil: now + 40 * DAY_MS,
    nextRaidAt: now + 40 * DAY_MS,
  };
  return { ...advance(entered, now).state, troops: partyOf({ hunter: hunters }) };
}

const contestChest = (step: Step): RewardChest | undefined =>
  step.state.chests.find(({ kind }) => kind === "contest");

function rowsOf(scores: readonly number[]): RankRow[] {
  const [model] = ranking(player(5), "power").rows;
  if (model === undefined) throw new Error("classement vide");
  return scores.map((score, index) => ({ ...model, score, rank: index + 1, slot: index }));
}

function huntersFor(rank: number): number {
  let low = 0;
  let high = 1_000_000;
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    const eve = advance(player(7, middle), FIRST_END - 1000).state;
    if ((contestBoard(eve)?.mine.rank ?? 0) <= rank) high = middle;
    else low = middle;
  }
  return high;
}

describe("les coffres de héros des neuf premiers du concours (ADR 0259)", () => {
  it("dix, huit, sept, et ainsi jusqu'à un au neuvième, puis plus rien", () => {
    expect(Array.from({ length: 11 }, (_, index) => contestChests(index + 1))).toEqual([
      ...[10, 8, 7, 6, 5, 4, 3, 2, 1],
      ...[0, 0],
    ]);
  });

  it.each([1, 2, 9, 10, 50])(
    "le rang %i les trouve dans son coffre, et les reçoit en l'ouvrant",
    (rank) => {
      const step = advance(player(7, huntersFor(rank)), FIRST_END);
      const chest = contestChest(step);
      const count = contestChests(rank);
      expect(chest?.level).toBe(rank);
      expect(chest?.heroChests).toBe(count === 0 ? undefined : count);
      expect(step.events.some(({ type }) => type === "heroChestsEarned")).toBe(false);
      const index = step.state.chests.findIndex(({ kind }) => kind === "contest");
      const opened = applyOrder(step.state, { type: "openReward", index }, step.state.now);
      if (!opened.ok) throw new Error(opened.error);
      expect(opened.state.heroes.chests).toBe(step.state.heroes.chests + count);
      expect(opened.state.heroes.bonus).toBe(step.state.heroes.bonus);
      expect(opened.state.resources.sugar).toBe(step.state.resources.sugar + (chest?.sugar ?? 0));
    },
  );

  it("le cinquante et unième n'a pas de coffre", () => {
    const step = advance(player(7, huntersFor(51)), FIRST_END);
    expect(step.events).toContainEqual(expect.objectContaining({ type: "contestEnded", rank: 51 }));
    expect(contestChest(step)).toBeUndefined();
  });
});

describe("les ressources du concours suivent la cellule au milieu de l'océan (ADR 0259)", () => {
  const [, , , point] = BALANCE.leagueReward.sugarPerHour;
  if (point === undefined) throw new Error("courbe trop courte");
  const [power, sugarPerHour] = point;
  const around = (middle: readonly number[]) => [
    ...Array.from({ length: 249 }, () => 9e9),
    ...middle,
    ...Array.from({ length: 249 }, () => 0),
  ];

  it("chaque rang reçoit ses heures de production, en ATP et en lipides", () => {
    const ocean = { rows: rowsOf(around([power])) };
    for (const { toRank, productionHours, proteins, boosts } of RULES.rewards) {
      const sugar = productionHours * sugarPerHour;
      expect(contestGain(ocean, toRank)).toEqual({
        sugar: sugar * MICRO,
        bricks: Math.floor((sugar * BALANCE.leagueReward.bricksPercent) / 100) * MICRO,
        proteins: proteins * MICRO,
        boosts,
        heroChests: contestChests(toRank),
      });
    }
  });

  it("un océan au nombre pair de cellules prend la moyenne des deux du milieu", () => {
    const pair = contestGain({ rows: rowsOf(around([power + 40, power - 40])) }, 1);
    expect(pair).toEqual(contestGain({ rows: rowsOf(around([power])) }, 1));
  });

  it("elles grandissent d'une semaine à l'autre", () => {
    const weeks = [7, 14, 21].map((day) => contestGain(ranking(player(day), "power"), 50)?.sugar);
    expect(weeks).toEqual([...new Set(weeks)].sort((one, other) => (one ?? 0) - (other ?? 0)));
  });
});

describe("la fin du concours", () => {
  it("le concours qui finit avec la saison ne paie pas, les trois autres paient", () => {
    const base = player(1);
    const paid = Array.from({ length: SEASON_DAYS + 1 }, (_, index) =>
      contestPays({ ...base, now: SEASON + index * DAY_MS + HOUR }),
    );
    expect(paid.lastIndexOf(true) + 1).toBe(3 * RULES.days);
    expect(paid.slice(0, 3 * RULES.days)).not.toContain(false);
  });

  it("le coffre contient ce que l'écran montrait une seconde plus tôt, chaque semaine", () => {
    for (const [day, hunters] of [
      [7, 800],
      [14, 9000],
      [21, 60_000],
      [SEASON_DAYS, 200_000],
    ] as const) {
      const state = player(day, hunters);
      const end = contestEndsAt(state, state.contest?.week ?? 0);
      const base = 0;
      const eve = advance(
        { ...state, contest: { week: state.contest?.week ?? 0, base } },
        end - 1000,
      ).state;
      const shown = contestBoard(eve)?.mine;
      const step = advance(eve, end);
      const ended = step.events.find(({ type }) => type === "contestEnded");
      expect(ended).toMatchObject({ at: end, rank: shown?.rank, score: shown?.score });
      const gain = contestGain(ranking(eve, "power"), shown?.rank ?? 0);
      if (gain === null) {
        expect(contestChest(step)).toBeUndefined();
        continue;
      }
      const { heroChests, ...loot } = gain;
      expect(contestChest(step)).toEqual({
        ...{ kind: "contest", at: end, level: shown?.rank, energy: 0, ...loot },
        ...(heroChests === 0 ? {} : { heroChests }),
      });
    }
  });

  it("derrière un joueur qui a plus progressé, le deuxième reçoit huit coffres", () => {
    const first = player(7, 900_000);
    const card = { ...humanCard({ ...first, slot: 9 }), contest: contestProgress(first) };
    const state = withCrowd(player(7, 500_000), { cards: [card] });
    expect(contestChest(advance(state, FIRST_END))).toMatchObject({ level: 2, heroChests: 8 });
  });

  it("un coffre qui attend passe par la sauvegarde sans rien perdre", () => {
    const { state } = advance(player(7, 900_000), FIRST_END);
    expect(contestChest({ state, events: [] })?.heroChests).toBe(10);
    expect(deserializeState(serializeState(state))).toEqual(state);
  });
});

describe("un coffre du concours gagné avant (C-16, B-20)", () => {
  it("garde son contenu, et s'ouvre sans coffre de héros", () => {
    const former: RewardChest = {
      ...{ kind: "contest", at: SEASON, level: 1, energy: 0, boosts: 10 },
      ...{ sugar: 1500 * MICRO, bricks: 1000 * MICRO, proteins: 300 * MICRO },
    };
    const state = { ...player(9), chests: [former] };
    const read = deserializeState(serializeState(state));
    expect(read.chests).toEqual([former]);
    const opened = applyOrder(read, { type: "openReward", index: 0 }, read.now);
    if (!opened.ok) throw new Error(opened.error);
    expect(opened.state.heroes.chests).toBe(read.heroes.chests);
    expect(opened.state.resources.bricks - read.resources.bricks).toBe(1000 * MICRO);
  });
});
