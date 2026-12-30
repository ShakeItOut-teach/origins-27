import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  SAVE_VERSION,
  advance,
  contestBoard,
  contestEndsAt,
  contestProgress,
  createPlayer,
  deserializeState,
  humanCard,
  partyOf,
  serializeState,
  withCrowd,
} from "./index";
import type { GameEvent, HumanCard, PlayerState } from "./index";
import { contestNumber, contestPrizes, contestTheme } from "./contest-calendar";
import { organismScore } from "./power";

const SEASON = Date.UTC(2026, 11, 22, 15, 54);
const NEXT_SEASON = SEASON + 28 * DAY_MS;
const WORLD = { worldSeed: 27, slot: 4 };
const HOUR = 3_600_000;
const JANUARY_1 = Date.UTC(2027, 0, 1, 15, 54);
const DECEMBER_30 = Date.UTC(2026, 11, 30, 20);

function calm(now: number, hunters: number, seasonStart = SEASON): PlayerState {
  const born = createPlayer(7, seasonStart, now, WORLD);
  return {
    ...born,
    tier: 9,
    counters: { ...born.counters, lootTaken: 50_000 },
    resources: { ...born.resources, sugar: 1e15 },
    troops: partyOf({ hunter: hunters }),
    shieldUntil: now + 40 * DAY_MS,
    nextRaidAt: now + 40 * DAY_MS,
  };
}

function savedBefore(state: PlayerState, base: number): string {
  const save = JSON.parse(serializeState(state)) as Record<string, unknown>;
  return JSON.stringify({ ...save, version: 52, contest: { week: 1, base } });
}

const ends = (events: readonly GameEvent[]) =>
  events.flatMap((event) => (event.type === "contestEnded" ? [event] : []));
const prizesWon = (state: PlayerState) => state.chests.filter(({ kind }) => kind === "contest");

describe("la bascule du concours en cours (ADR 0271)", () => {
  const before = (at = DECEMBER_30): PlayerState =>
    deserializeState(savedBefore(calm(at, 900_000), 40));

  it("une partie de la version 52 garde son concours, son numéro et sa progression", () => {
    const state = before();
    expect(state.version).toBe(SAVE_VERSION);
    expect(state.contest).toEqual({ week: 1, base: 40, wins: [] });
    const later = advance(state, DECEMBER_30 + HOUR);
    expect(ends(later.events)).toEqual([]);
    expect(later.state.contest).toEqual({ week: 1, base: 40, wins: [] });
    const board = contestBoard(later.state);
    expect(board).toMatchObject({ week: 1, theme: "troops", endsAt: JANUARY_1 });
    expect(board?.mine.score).toBe(contestProgress(state));
    expect(contestProgress(state)).toBeGreaterThan(800_000);
  });

  it("un champ venu trop tôt dans la sauvegarde ne compte pour rien", () => {
    const odd = savedBefore(calm(DECEMBER_30, 10), 40).replace(
      '"base":40}',
      '"base":40,"wins":[{"n":9}]}',
    );
    expect(deserializeState(odd).contest).toEqual({ week: 1, base: 40, wins: [] });
  });

  it("il finit le 1er janvier avec ses anciens lots, puis celui du pilleur commence", () => {
    const done = advance(before(JANUARY_1 - HOUR), JANUARY_1);
    expect(ends(done.events)).toEqual([
      expect.objectContaining({ at: JANUARY_1, week: 1, theme: "troops", rank: 1 }),
    ]);
    expect(prizesWon(done.state)).toEqual([
      expect.objectContaining({ at: JANUARY_1, boosts: 10, heroChests: 10, proteins: 300 * MICRO }),
    ]);
    expect(done.state.contest).toEqual({ week: 2, base: 50_000, wins: [] });
    expect(contestBoard(done.state)).toMatchObject({
      ...{ theme: "loot", endsAt: Date.UTC(2027, 0, 4, 15, 54) },
      mine: expect.objectContaining({ score: 0 }) as unknown,
    });
    expect(ends(advance(done.state, JANUARY_1 + HOUR).events)).toEqual([]);
  });

  it("absent jusqu'au 6 janvier : le concours est jugé à la nouvelle fin, pas à l'ancienne", () => {
    const back = advance(before(JANUARY_1 - HOUR), Date.UTC(2027, 0, 6, 10));
    expect(ends(back.events).map(({ week, at }) => [week, at])).toEqual([
      [1, JANUARY_1],
      [2, Date.UTC(2027, 0, 4, 15, 54)],
    ]);
    expect(prizesWon(back.state).map(({ at, level }) => [at, level])).toEqual([[JANUARY_1, 1]]);
    expect(back.state.contest?.week).toBe(3);
  });

  it("d'un coup ou visite par visite, la bascule donne la même partie", () => {
    const to = JANUARY_1 + 5 * HOUR;
    const once = advance(before(), to);
    const steps = [DECEMBER_30 + HOUR, JANUARY_1 - 1, JANUARY_1, to];
    let state = before();
    for (const step of steps) state = advance(state, step).state;
    expect(state).toEqual(once.state);
  });

  it("jusqu'à la fin de la saison : sept concours, puis deux jours de repos", () => {
    const days = Array.from({ length: 28 }, (_, index) => contestNumber(SEASON, index + 1));
    expect(days).toEqual([
      ...[0, 0, 0, 0, 0, 0, 0, 1, 1, 1],
      ...[2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6],
      ...[-1, -1, -1],
    ]);
    const themes = [0, 1, 2, 3, 4, 5, 6].map((contest) => contestTheme(SEASON, contest));
    expect(themes).toEqual(["power", "troops", "loot", "power", "slain", "loot", "power"]);
    expect(contestPrizes(SEASON, 1)).not.toBe(contestPrizes(SEASON, 2));
  });

  it("les Spécimens du concours en cours comptent toujours depuis le jour 8, sans bond", () => {
    const state = before();
    const leader = contestBoard(state)?.rows.find(({ me }) => !me);
    const gains = Array.from({ length: BALANCE.world.organisms }, (_, slot) =>
      slot === WORLD.slot
        ? 0
        : organismScore(state, slot, 9, "troops") - organismScore(state, slot, 8, "troops"),
    );
    expect(leader?.score).toBe(Math.max(...gains));
    expect(leader?.score).toBeGreaterThan(0);
  });
});

describe("les jours de repos (ADR 0271)", () => {
  const lastEnd = SEASON + 25 * DAY_MS;
  const resting = (seasonStart: number, at: number): PlayerState =>
    advance(calm(at - 2 * DAY_MS, 500, seasonStart), at).state;

  it("ni concours ni tableau, et aucune fin répétée chaque nuit", () => {
    const state = resting(SEASON, lastEnd + HOUR);
    expect(state.contest).toBeNull();
    expect(contestBoard(state)).toBeNull();
    expect(contestProgress(state)).toBe(0);
    const later = advance(state, lastEnd + DAY_MS + 2 * HOUR);
    expect(ends(later.events)).toEqual([]);
    expect(later.state.contest).toBeNull();
  });

  it("la vitrine passe au numéro suivant, pour que la progression du dernier reste gardée", () => {
    const during = humanCard(resting(SEASON, lastEnd - HOUR));
    const after = humanCard(resting(SEASON, lastEnd + HOUR));
    expect(during.week).toBe(6);
    expect(after).toMatchObject({ week: 7, contest: 0 });
    expect(humanCard(resting(NEXT_SEASON, NEXT_SEASON + 26 * DAY_MS + HOUR)).week).toBe(8);
    expect(humanCard(calm(NEXT_SEASON + HOUR, 5, NEXT_SEASON)).week).toBe(0);
  });

  it("revenu pendant le repos, le dernier concours se juge contre ceux qui y ont joué", () => {
    const eve = lastEnd - 1000;
    const state: PlayerState = {
      ...calm(eve, 900_000),
      contest: { week: 6, base: 0, wins: [] },
    };
    const rival = (progress: number): HumanCard => ({
      ...humanCard({ ...calm(eve, 5), slot: 11 }),
      ...{ week: 7, contest: 0, seenAt: lastEnd + 1000, ended: { 6: progress } },
    });
    const rankAgainst = (card: HumanCard) => {
      const met = advance(withCrowd(state, { cards: [card] }), lastEnd + 2000);
      return ends(met.events).map(({ week, rank }) => [week, rank]);
    };
    expect(rankAgainst(rival(1e13))).toEqual([[6, 2]]);
    expect(rankAgainst(rival(3))).toEqual([[6, 1]]);
  });
});

describe("le meilleur tueur, avant son calcul (ADR 0271)", () => {
  it("personne n'a de point, et personne n'est payé", () => {
    const start = SEASON + 16 * DAY_MS;
    const state = advance(calm(start + HOUR, 900_000), start + 2 * HOUR).state;
    expect(contestBoard(state)).toMatchObject({ week: 4, theme: "slain", mine: { score: 0 } });
    expect(contestBoard(state)?.rows.every(({ score }) => score === 0)).toBe(true);
    const done = advance(state, contestEndsAt(state, 4) + HOUR);
    expect(ends(done.events)).toEqual([expect.objectContaining({ theme: "slain", score: 0 })]);
    expect(prizesWon(done.state)).toEqual([]);
    expect(done.state.contest?.week).toBe(5);
  });
});

describe("la saison suivante (ADR 0271)", () => {
  it("a sa grille et ses lots, sans rien garder de la saison de décembre", () => {
    const day6 = NEXT_SEASON + 5 * DAY_MS + HOUR;
    const state = advance(calm(day6, 10, NEXT_SEASON), day6 + HOUR).state;
    expect(contestBoard(state)).toMatchObject({
      ...{ week: 1, theme: "power", endsAt: NEXT_SEASON + 8 * DAY_MS },
    });
    expect(contestPrizes(NEXT_SEASON, 0)).toBe(contestPrizes(SEASON, 2));
  });

  it("le même monde rejoué dans une autre saison ne relit pas les scores de la précédente", () => {
    const at = (seasonStart: number) => {
      const now = seasonStart + 12 * DAY_MS + HOUR;
      return contestBoard({
        ...calm(now, 10, seasonStart),
        contest: { week: 2, base: 0, wins: [] },
      })?.rows[0]?.score;
    };
    const [first, other] = [at(SEASON), at(NEXT_SEASON)];
    expect(other).not.toBe(first);
    expect(at(SEASON)).toBe(first);
  });
});
