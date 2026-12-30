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
  contestProgress,
  createPlayer,
  deserializeState,
  humanCard,
  partyOf,
  ranking,
  serializeState,
  withCrowd,
} from "./index";
import { contestNumber } from "./contest-calendar";
import type { PlayerState, RankRow, RewardChest, Step } from "./index";

const HOUR = 3_600_000;
const SEASON = 1_800_000_000_000;
const { calendar, prizes: PRIZES } = BALANCE.contest;
const POWER_ENDS = SEASON + 8 * DAY_MS;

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
    const eve = advance(player(8, middle), POWER_ENDS - 1000).state;
    if ((contestBoard(eve)?.mine.rank ?? 0) <= rank) high = middle;
    else low = middle;
  }
  return high;
}

describe("les coffres de héros des neuf premiers du concours (ADR 0259)", () => {
  it("dix, huit, sept, et ainsi jusqu'à un au neuvième, puis plus rien", () => {
    expect(Array.from({ length: 11 }, (_, index) => contestChests(PRIZES, index + 1))).toEqual([
      ...[10, 8, 7, 6, 5, 4, 3, 2, 1],
      ...[0, 0],
    ]);
  });

  it.each([1, 2, 9, 10, 50])(
    "le rang %i les trouve dans son coffre, et les reçoit en l'ouvrant",
    (rank) => {
      const step = advance(player(8, huntersFor(rank)), POWER_ENDS);
      const chest = contestChest(step);
      const count = contestChests(PRIZES, rank);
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
    const step = advance(player(8, huntersFor(51)), POWER_ENDS);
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
    for (const { toRank, productionHours, proteins, boosts } of PRIZES.rewards) {
      const sugar = productionHours * sugarPerHour;
      expect(contestGain(ocean, toRank, PRIZES)).toEqual({
        sugar: sugar * MICRO,
        bricks: Math.floor((sugar * BALANCE.leagueReward.bricksPercent) / 100) * MICRO,
        proteins: proteins * MICRO,
        boosts,
        heroChests: contestChests(PRIZES, toRank),
      });
    }
  });

  it("un océan au nombre pair de cellules prend la moyenne des deux du milieu", () => {
    const pair = contestGain({ rows: rowsOf(around([power + 40, power - 40])) }, 1, PRIZES);
    expect(pair).toEqual(contestGain({ rows: rowsOf(around([power])) }, 1, PRIZES));
  });

  it("elles grandissent avec la saison", () => {
    const sugars = [7, 14, 21].map(
      (day) => contestGain(ranking(player(day), "power"), 50, PRIZES)?.sugar,
    );
    expect(sugars).toEqual([...new Set(sugars)].sort((one, other) => (one ?? 0) - (other ?? 0)));
  });
});

describe("la fin du concours", () => {
  it("le dernier concours paie, et son coffre s'ouvre avant la fermeture", () => {
    const week = calendar.openings.length - 1;
    const end = contestEndsAt({ seasonStart: SEASON }, week);
    const contest = { week, base: 0 };
    const last = { ...player(26, 900_000), contest, now: end - 1000 };
    expect(end).toBe(SEASON + (SEASON_DAYS - 1) * DAY_MS);
    const { state } = advance(last, end);
    expect(state.contest).toBeNull();
    expect(contestBoard(state)).toBeNull();
    const index = state.chests.findIndex(({ kind }) => kind === "contest");
    const opened = applyOrder(state, { type: "openReward", index }, state.now);
    if (!opened.ok) throw new Error(opened.error);
    expect(opened.state.heroes.chests).toBe(state.heroes.chests + (PRIZES.topChests[0] ?? 0));
  });

  it("le coffre contient ce que l'écran montrait une seconde plus tôt, à chaque thème", () => {
    for (const [day, hunters, lootTaken, paid] of [
      [5, 800, 1_000_000, true],
      [8, 9000, 0, true],
      [11, 800, 0, false],
      [14, 60_000, 100_000, true],
      [26, 200_000, 0, true],
    ] as const) {
      const born = player(day, hunters);
      const state = { ...born, counters: { ...born.counters, lootTaken } };
      const week = contestNumber(SEASON, day);
      const end = contestEndsAt(state, week);
      const eve = advance({ ...state, contest: { week, base: 0 } }, end - 1000).state;
      const shown = contestBoard(eve)?.mine;
      const step = advance(eve, end);
      const ended = step.events.find(({ type }) => type === "contestEnded");
      expect(ended).toMatchObject({ at: end, rank: shown?.rank, score: shown?.score });
      const gain = contestGain(ranking(eve, "power"), shown?.rank ?? 0, PRIZES);
      expect(gain !== null && shown?.score !== 0).toBe(paid);
      if (gain === null || !paid) {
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
    const first = player(8, 900_000);
    const card = { ...humanCard({ ...first, slot: 9 }), contest: contestProgress(first) };
    const state = withCrowd(player(8, 500_000), { cards: [card] });
    expect(contestChest(advance(state, POWER_ENDS))).toMatchObject({
      level: 2,
      heroChests: PRIZES.topChests[1],
    });
  });

  it("un coffre qui attend passe par la sauvegarde sans rien perdre", () => {
    const { state } = advance(player(8, 900_000), POWER_ENDS);
    expect(contestChest({ state, events: [] })?.heroChests).toBe(PRIZES.topChests[0]);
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
