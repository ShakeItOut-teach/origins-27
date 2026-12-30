import { BALANCE, SEASON_DAYS } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  contestBoard,
  contestProgress,
  contestGain,
  createPlayer,
  deserializeState,
  partyOf,
  playerScore,
  ranking,
  serializeState,
} from "./index";
import { contestNumber, contestPrizes, contestTheme } from "./contest-calendar";
import type { PlayerState } from "./index";
import { BOOST_MS } from "./boost";

const HOUR = 3_600_000;
const SEASON = 1_800_000_000_000;
const RULES = BALANCE.contest;
const PRIZES = RULES.prizes;
const POWER_ENDS = SEASON + 8 * DAY_MS;

/** Un joueur qui connaît les classements, posé à une heure du jour demandé. */
function player(day: number, patch: Partial<PlayerState> = {}, tier = 7): PlayerState {
  const now = SEASON + (day - 1) * DAY_MS + HOUR;
  const base = createPlayer(7, SEASON, now, { worldSeed: 27, slot: 4 });
  return advance(
    {
      ...base,
      tier,
      counters: {
        ...base.counters,
        harvests: 10,
        organellesBuilt: 4,
        mutationsChosen: 1,
        mapHarvests: 5,
        huntsWon: 1,
      },
      mutations: ["thrift"],
      organelles: {
        ...base.organelles,
        mitochondrion: 3,
        vacuole: 3,
        ribosome: 2,
        nursery: 1,
        nucleus: 6,
      },
      resources: { sugar: 100 * MICRO, bricks: 100 * MICRO, proteins: 10 * MICRO },
      troops: partyOf({ hunter: 5 }),
      shieldUntil: now + 40 * DAY_MS,
      nextRaidAt: now + 40 * DAY_MS,
      ...patch,
    },
    now,
  ).state;
}

describe("le concours de trois jours", () => {
  it("huit concours du jour 3 au jour 26, trois thèmes à tour de rôle, et un jour de repos", () => {
    const days = Array.from({ length: SEASON_DAYS + 1 }, (_, index) => index + 1);
    expect(days.map((day) => contestNumber(SEASON, day))).toEqual([
      ...[-1, -1],
      ...[0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6, 7, 7, 7],
      ...[-1, -1],
    ]);
    const themes = Array.from({ length: 8 }, (_, contest) => contestTheme(SEASON, contest));
    expect(themes).toEqual(["loot", "power", "slain", "loot", "power", "slain", "loot", "power"]);
    for (const contest of [0, 7]) expect(contestPrizes(SEASON, contest)).toBe(PRIZES);
  });

  it("le joueur y entre dès qu'il connaît les classements, avec une progression nulle", () => {
    // Les classements s'ouvrent au jour 4 : la veille, pas de concours.
    expect(player(3, {}, 6).contest).toBeNull();
    const first = player(4);
    expect(first.contest).toEqual({ week: 0, base: playerScore(first, "loot"), wins: [] });
    const state = player(7);
    expect(state.contest).toEqual({ week: 1, base: playerScore(state, "power"), wins: [] });
    expect(contestProgress(state)).toBe(0);
    expect(deserializeState(serializeState(state))).toEqual(state);
  });

  it("la progression compte ce qui a été gagné depuis l'entrée, jamais moins que zéro", () => {
    const state = player(7);
    const grown = { ...state, troops: partyOf({ hunter: 45 }) };
    expect(contestProgress(grown)).toBe(playerScore(grown, "power") - playerScore(state, "power"));
    expect(contestProgress(grown)).toBeGreaterThan(0);
    expect(contestProgress({ ...state, troops: partyOf() })).toBe(0);
  });

  it("le classement montre les cinquante premiers, du plus fort au moins fort, et la place du joueur", () => {
    const state = player(7);
    const board = contestBoard(state);
    if (board === null) throw new Error("concours attendu");
    expect(board.theme).toBe("power");
    expect(board.endsAt).toBe(POWER_ENDS);
    expect(board.rows.length).toBeLessThanOrEqual(RULES.top);
    expect(board.rows.map((row) => row.score)).toEqual(
      [...board.rows.map((row) => row.score)].sort((a, b) => b - a),
    );
    expect(board.rows.map((row) => row.rank)).toEqual(board.rows.map((_, index) => index + 1));
    // Sans rien faire, le joueur est derrière ceux qui ont progressé.
    expect(board.mine.rank).toBeGreaterThan(RULES.top);
    expect(board.rows.some((row) => row.me)).toBe(false);
    // Avec une grosse armée, il prend la tête.
    const strong = contestBoard({ ...state, troops: partyOf({ toxic: 4000 }) });
    expect(strong?.mine.rank).toBe(1);
    expect(strong?.rows[0]).toMatchObject({ rank: 1, me: true });
    expect(strong?.rows).toHaveLength(RULES.top);
  });

  it("à la fin, le premier ouvre un coffre plein, et le concours suivant commence", () => {
    const state = player(7);
    const strong = {
      ...state,
      troops: partyOf({ toxic: 4000 }),
      organelles: { ...state.organelles, mitochondrion: 5 },
    };
    const midnight = POWER_ENDS;
    // Les réserves sont larges : ici seule la fin du concours nous intéresse.
    const step = advance(
      { ...strong, resources: { sugar: 10 ** 15, bricks: 0, proteins: 0 } },
      midnight,
    );
    const ended = step.events.find((event) => event.type === "contestEnded");
    expect(ended).toMatchObject({ at: midnight, week: 1, theme: "power", rank: 1 });
    const chest = step.state.chests.find((entry) => entry.kind === "contest");
    const gain = contestGain(ranking({ ...step.state, now: midnight - 1 }, "power"), 1, PRIZES);
    expect(chest).toEqual({ kind: "contest", level: 1, at: midnight, energy: 0, ...gain });
    expect(gain?.boosts).toBe(PRIZES.rewards[0]?.boosts);
    expect(step.state.contest).toEqual({ week: 2, base: 0, wins: [] });
    expect(contestProgress(step.state)).toBe(0);
    expect(deserializeState(serializeState(step.state))).toEqual(step.state);
  });

  it("au-delà de la cinquantième place, pas de coffre ; les récompenses décroissent avec le rang", () => {
    const idle = player(7);
    const step = advance(idle, POWER_ENDS);
    const ended = step.events.find((event) => event.type === "contestEnded");
    if (ended?.type !== "contestEnded") throw new Error("fin de concours attendue");
    expect(ended.rank).toBeGreaterThan(RULES.top);
    expect(step.state.chests.some((entry) => entry.kind === "contest")).toBe(false);
    const ocean = ranking(idle, "power");
    expect(contestGain(ocean, RULES.top + 1, PRIZES)).toBeNull();
    expect(contestGain(ocean, 0, PRIZES)).toBeNull();
    let last = Number.POSITIVE_INFINITY;
    for (const rank of [1, 2, 3, 4, 10, 11, 25, 26, 50]) {
      const gain = contestGain(ocean, rank, PRIZES);
      if (gain === null) throw new Error("récompense attendue");
      expect(gain.sugar).toBeLessThanOrEqual(last);
      expect(gain.sugar).toBeGreaterThan(0);
      expect(gain.boosts).toBeGreaterThan(0);
      last = gain.sugar;
    }
    const [first, last50] = [1, 50].map((rank) => contestGain(ocean, rank, PRIZES)?.boosts ?? 0);
    expect(first).toBeGreaterThan(last50 ?? 0);
  });

  it("après une longue absence, chaque concours a été jugé à son heure ; la saison finie, plus de concours", () => {
    const state = player(4);
    const back = advance(state, SEASON + (SEASON_DAYS + 1) * DAY_MS + HOUR);
    const ends = back.events.filter((event) => event.type === "contestEnded");
    expect(ends.map((event) => event.week)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(ends.map((event) => event.at)).toEqual(
      [5, 8, 11, 14, 17, 20, 23, 26].map((days) => SEASON + days * DAY_MS),
    );
    expect(back.state.contest).toBeNull();
    expect(contestBoard(back.state)).toBeNull();
  });

  it("avancer d'une traite ou en plusieurs fois donne le même état à travers un changement de concours", () => {
    const start = player(8, { troops: partyOf({ hunter: 60 }) });
    const to = POWER_ENDS + 3 * HOUR;
    const once = advance(start, to).state;
    const twice = advance(advance(start, POWER_ENDS - 5).state, to).state;
    const thrice = advance(advance(start, POWER_ENDS).state, to).state;
    expect(serializeState(twice)).toBe(serializeState(once));
    expect(serializeState(thrice)).toBe(serializeState(once));
  });

  it("une sauvegarde d'avant les concours y entre en revenant", () => {
    const state = player(9);
    const saved = JSON.parse(serializeState(state)) as Record<string, unknown>;
    const old = Object.fromEntries(Object.entries(saved).filter(([key]) => key !== "contest"));
    const back = deserializeState(JSON.stringify(old));
    expect(back.contest).toBeNull();
    expect(advance(back, state.now + 1000).state.contest?.week).toBe(2);
  });

  it("les accélérateurs gagnés au concours servent dès qu'on les reçoit, avant le jour 9", () => {
    const state = player(8, { boostMs: 3 * BOOST_MS });
    expect(state.tier).toBe(8);
    const building = applyOrder(state, { type: "upgrade", organelle: "mitochondrion" }, state.now);
    if (!building.ok) throw new Error("chantier refusé");
    const boosted = applyOrder(
      building.state,
      { type: "useBoost", target: "construction" },
      state.now,
    );
    expect(boosted.ok).toBe(true);
  });
});
