import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  createPlayer,
  humanCard,
  leagueGain,
  leagueOf,
  partyOf,
  ranking,
  seasonEndsAt,
  totalPower,
  topChests,
  withCrowd,
} from "./index";
import type { PlayerState, RankRow, RewardChest, Step } from "./index";

const HOUR = 3_600_000;
const SEASON = 1_800_000_000_000;
const REWARD = BALANCE.leagueReward;
const LAST = BALANCE.leagues.length - 1;

function player(tier: number, day: number, hunters = 10): PlayerState {
  const now = SEASON + (day - 1) * DAY_MS + HOUR;
  const base = createPlayer(7, SEASON, now, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    tier,
    counters: {
      ...base.counters,
      harvests: 10,
      organellesBuilt: 4,
      mutationsChosen: 1,
      mapHarvests: 5,
      huntsWon: 1,
      rivalFights: tier >= 7 ? 3 : 1,
    },
    mutations: ["thrift"],
    organelles: { ...base.organelles, mitochondrion: 2, vacuole: 5, nursery: 3 },
    resources: { sugar: 1e6 * MICRO, bricks: 100 * MICRO, proteins: 10 * MICRO },
    troops: partyOf({ hunter: hunters }),
    shieldUntil: now + 40 * DAY_MS,
    nextRaidAt: now + 40 * DAY_MS,
  };
}

const midnightOf = (day: number): number => SEASON + day * DAY_MS;

function strong(hunters: number, slot = 4): PlayerState {
  const now = midnightOf(5) - 1000;
  return { ...player(7, 5, hunters), slot, now };
}

const leagueChests = (step: Step): readonly RewardChest[] =>
  step.state.chests.filter(({ kind }) => kind === "league");

function rowsOf(scores: readonly number[]): RankRow[] {
  const [model] = ranking(player(7, 5), "power").rows;
  if (model === undefined) throw new Error("classement vide");
  return scores.map((score, index) => ({ ...model, score, rank: index + 1, slot: index }));
}

function gainAt(scores: readonly number[], rank: number) {
  const rows = rowsOf(scores);
  const mine = rows[rank - 1];
  if (mine === undefined) throw new Error("rang inconnu");
  return leagueGain({ rows, mine });
}

const falling = (total: number): number[] =>
  Array.from({ length: total }, (_, index) => (total - index) * 97);

describe("la ligue d'un rang", () => {
  it("va de la plus haute à la plus basse, à 500 comme à 510 lignes", () => {
    for (const total of [500, 510]) {
      expect([1, 5, 6, total].map((rank) => leagueOf(rank, total))).toEqual([0, 0, 1, LAST]);
      const leagues = falling(total).map((_, index) => leagueOf(index + 1, total));
      expect(leagues).toEqual([...leagues].sort((one, other) => one - other));
    }
  });
});

describe("deux heures de la production du milieu de la ligue (ADR 0250)", () => {
  const point = REWARD.sugarPerHour[3];
  if (point === undefined) throw new Error("courbe trop courte");
  const [power, sugarPerHour] = point;
  const rest = Array.from({ length: 495 }, () => 0);

  it("la puissance du milieu donne l'ATP et les lipides", () => {
    const gain = gainAt([9e9, 9e9, power, 1, 0, ...rest], 1);
    const sugar = REWARD.productionHours * sugarPerHour;
    expect(gain.sugar).toBe(sugar * MICRO);
    expect(gain.bricks).toBe(Math.floor((sugar * REWARD.bricksPercent) / 100) * MICRO);
  });

  it("une ligue au nombre pair de joueurs prend la moyenne des deux du milieu", () => {
    const four = Array.from({ length: 396 }, () => 0);
    const pair = gainAt([9e9, power + 40, power - 40, 0, ...four], 1);
    const single = gainAt([9e9, 9e9, power, 1, 0, ...rest], 1);
    expect(pair.sugar).toBe(single.sugar);
  });

  it("chacun de la ligue reçoit autant, et une ligue plus haute reçoit toujours plus", () => {
    for (const total of [500, 510]) {
      const scores = falling(total);
      const byLeague = new Map<number, Set<string>>();
      scores.forEach((_, index) => {
        const { league, sugar, bricks, proteins } = gainAt(scores, index + 1);
        const seen = byLeague.get(league) ?? new Set();
        byLeague.set(league, seen.add([sugar, bricks, proteins].join("/")));
      });
      const paid = Array.from({ length: LAST + 1 }, (_, league) => [
        ...(byLeague.get(league) ?? []),
      ]);
      expect(paid.map((amounts) => amounts.length)).toEqual(paid.map(() => 1));
      const sugars = paid.map(([amounts = ""]) => Number(amounts.split("/")[0]));
      expect(sugars).toEqual([...new Set(sugars)].sort((one, other) => other - one));
    }
  });

  it("les protéines suivent la ligue, comme avant", () => {
    const scores = falling(500);
    for (const rank of [1, 6, 30, 120, 300, 500]) {
      const { league, proteins } = gainAt(scores, rank);
      expect(proteins).toBe((BALANCE.leagues[league]?.proteins ?? 0) * MICRO);
    }
  });
});

describe("les coffres de héros des cinq premiers de l'océan", () => {
  it("cinq, quatre, trois, deux, un, puis plus rien", () => {
    expect([1, 2, 3, 4, 5, 6, 500].map(topChests)).toEqual([5, 4, 3, 2, 1, 0, 0]);
    expect(gainAt(falling(500), 2).heroChests).toBe(4);
    expect(gainAt(falling(500), 6).heroChests).toBe(0);
  });

  it("ils attendent dans le coffre de ligue, et viennent quand on l'ouvre", () => {
    const step = advance(strong(5_000_000), midnightOf(5));
    const [chest] = leagueChests(step);
    expect(chest).toMatchObject({ level: 0, heroChests: 5 });
    const before = step.state.heroes.chests;
    expect(step.events.some(({ type }) => type === "heroChestsEarned")).toBe(false);
    const index = step.state.chests.findIndex(({ kind }) => kind === "league");
    const opened = applyOrder(step.state, { type: "openReward", index }, step.state.now);
    if (!opened.ok) throw new Error(opened.error);
    expect(opened.state.heroes.chests).toBe(before + 5);
    expect(opened.state.heroes.bonus).toBe(step.state.heroes.bonus);
    expect(opened.events).toMatchObject([
      { type: "rewardOpened", kind: "league", loot: { heroChests: 5 } },
      { type: "heroChestsEarned", count: 5 },
    ]);
  });

  it("un joueur hors des cinq premiers n'en reçoit aucun, et son coffre n'en parle pas", () => {
    const step = advance(player(7, 5), midnightOf(5));
    const [chest] = leagueChests(step);
    expect(chest?.sugar).toBeGreaterThan(0);
    expect(chest).not.toHaveProperty("heroChests");
  });

  it("deux joueurs à égalité : chacun garde le rang que son écran lui montre", () => {
    const one = strong(5_000_000);
    const other = strong(5_000_000, 9);
    expect(totalPower(one)).toBe(totalPower(other));
    const mine = withCrowd(one, { cards: [humanCard(other)] });
    const theirs = withCrowd(other, { cards: [humanCard(one)] });
    for (const state of [mine, theirs]) {
      const shown = leagueGain(ranking(state, "power")).heroChests;
      expect(leagueChests(advance(state, midnightOf(5)))[0]?.heroChests).toBe(shown);
    }
  });

  it("derrière un joueur plus fort, le deuxième en reçoit quatre", () => {
    const first = strong(9_000_000, 9);
    const state = withCrowd(strong(5_000_000), { cards: [humanCard(first)] });
    expect(leagueChests(advance(state, midnightOf(5)))[0]?.heroChests).toBe(4);
  });
});

describe("chaque minuit", () => {
  it("le coffre contient ce que l'écran montrait une seconde plus tôt", () => {
    for (const day of [4, 5, 12, 20, 26]) {
      const midnight = midnightOf(day);
      const eve = advance(player(7, day, 400), midnight - 1000).state;
      const { league, ...loot } = leagueGain(ranking(eve, "power"));
      const step = advance(eve, midnight);
      const { heroChests, ...paid } = loot;
      expect(leagueChests(step)[0]).toEqual({
        ...{ kind: "league", at: midnight, level: league, energy: 0, boosts: 0 },
        ...paid,
        ...(heroChests === 0 ? {} : { heroChests }),
      });
      expect(step.state.counters.leagueEntered).toBe(eve.counters.leagueEntered + 1);
    }
  });

  it("deux minuits manqués donnent deux coffres, le même en une ou en deux visites", () => {
    const state = player(7, 5);
    const once = advance(state, midnightOf(6) + HOUR);
    const twice = advance(advance(state, midnightOf(5) + HOUR).state, midnightOf(6) + HOUR);
    expect(leagueChests(once)).toHaveLength(2);
    expect(leagueChests(twice)).toEqual(leagueChests(once));
  });

  it("avant le palier 7, rien", () => {
    const step = advance(player(6, 3), midnightOf(3));
    expect(step.events.some(({ type }) => type === "leagueReward")).toBe(false);
    expect(step.state.tier).toBe(7);
  });

  it("au dernier minuit, rien : la partie est finie", () => {
    const state = player(7, 26);
    const end = seasonEndsAt(state);
    const chests = leagueChests(advance(state, end + HOUR));
    expect(chests.map(({ at }) => at)).toEqual([end - DAY_MS]);
  });

  it("une saison entière d'absence laisse un coffre par minuit, les plus vieux ouverts seuls", () => {
    const step = advance(player(7, 4), seasonEndsAt(player(7, 4)));
    const rewards = step.events.filter(({ type }) => type === "leagueReward");
    expect(rewards).toHaveLength(23);
    expect(step.state.chests.length).toBeLessThanOrEqual(BALANCE.rewardChests.kept);
  });
});
