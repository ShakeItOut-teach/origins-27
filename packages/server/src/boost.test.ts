import { SAVE_VERSION, DAY_MS, createPlayer, serializeState } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { FIRST_TROOP_COUNT, GESTURE_KEEP_DAYS, GESTURE_MAX } from "@o27/data";
import type { BoostGoal } from "@o27/data";
import { describe, expect, it } from "vitest";
import { START, setup } from "./router-setup";

const AT = START + 10 * DAY_MS;
const HOUR = 3_600_000;
const PLAYER = "10000000-0000-4000-8000-000000000001";
const DONE = { status: "done", outcome: { ok: true } };
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const refusal = (error: string) => ({ status: "done", outcome: { ok: false, error } });

const HOUR_ORDER = { type: "useBoost", target: "construction" };
const wall = (goal: BoostGoal, level = 4) => ({
  ...HOUR_ORDER,
  through: { goal, what: "wall", level },
});

const LONG_NEXT: Partial<PlayerState> = {
  construction: {
    organelle: "wall",
    toLevel: 8,
    endsAt: AT + 3 * HOUR,
    durationMs: 3 * HOUR,
    helped: true,
  },
  buildQueue: [{ organelle: "wall", toLevel: 9, paid: { sugar: 0, bricks: 0 } }],
};

function served(hours: number, change: Partial<PlayerState> = {}) {
  const born = createPlayer(7, START, AT, { worldSeed: 27, slot: 3 });
  const state: PlayerState = {
    ...born,
    ...{ tier: 9, boostMs: hours * HOUR, nextRaidAt: AT + 30 * DAY_MS },
    construction: {
      organelle: "wall",
      toLevel: 4,
      endsAt: AT + 3 * HOUR,
      durationMs: 3 * HOUR,
      helped: true,
    },
    buildQueue: [{ organelle: "wall", toLevel: 5, paid: { sugar: 0, bricks: 0 } }],
    ...change,
  };
  const t = setup();
  t.time.now = AT;
  const store = (etat: unknown) => t.states.set(PLAYER, { etat, version: 1 });
  store(JSON.parse(serializeState(state)));
  const send = async (n: number, order: object) =>
    (await t.post("ordre", { orderId: id(n), order })).body;
  const kept = () => t.states.get(PLAYER)?.etat as PlayerState;
  return { t, send, kept, store };
}

describe("useBoost, par le serveur (ADR 0219)", () => {
  it("« Finir » termine le chantier et ne retire que le temps qui restait", async () => {
    const { t, send, kept } = served(135);
    t.time.now = AT + HOUR;
    expect(await send(1, wall("finish"))).toMatchObject(DONE);
    expect(kept().organelles.wall).toBe(4);
    expect(kept().boostMs).toBe(133 * HOUR);
  });

  it("l'heure offerte sert dès le premier chantier, avant le palier des accélérateurs, elle seule (ADR 0236, ADR 0279)", async () => {
    const { send, kept, store } = served(0);
    store({
      ...JSON.parse(serializeState(createPlayer(7, AT, AT, { worldSeed: 27, slot: 3 }))),
      ...{ tier: 1, counters: { ...createPlayer(7, AT, AT).counters, harvests: 10 } },
      construction: {
        organelle: "nucleus",
        toLevel: 2,
        endsAt: AT + 10 * 60_000,
        durationMs: 10 * 60_000,
        helped: true,
      },
    });
    const finish = { ...HOUR_ORDER, through: { goal: "finish", what: "nucleus", level: 2 } };
    expect(await send(1, finish)).toMatchObject(DONE);
    expect(kept().organelles.nucleus).toBe(2);
    expect(kept().startBoostMs).toBe(50 * 60_000);
  });

  it("« Finir » fait naître d'un coup les dix premières cellules filles, puis se ferme avec la carte (ADR 0279)", async () => {
    const { send, kept, store } = served(0);
    const born = createPlayer(7, AT, AT, { worldSeed: 27, slot: 3 });
    store({
      ...JSON.parse(serializeState(born)),
      ...{ tier: 2, organelles: { ...born.organelles, nucleus: 2, nursery: 1 } },
      resources: { sugar: 5e9, bricks: 5e9, proteins: 0 },
    });
    const train = { type: "trainTroop", troop: "hunter", count: FIRST_TROOP_COUNT };
    const finish = {
      ...{ type: "useBoost", target: "training" },
      through: { goal: "finish", what: "hunter", level: 1 },
    };
    expect(await send(1, finish)).toMatchObject(refusal("nothingToBoost"));
    expect(await send(2, train)).toMatchObject(DONE);
    const { startBoostMs } = kept();
    expect(await send(3, finish)).toMatchObject(DONE);
    expect(await send(3, finish)).toMatchObject({ replayed: true });
    expect(kept()).toMatchObject({ tier: 3, training: null });
    expect(kept().troops.hunter).toBe(FIRST_TROOP_COUNT);
    expect(kept().startBoostMs).toBeLessThan(startBoostMs);
    expect(await send(4, { ...train, count: 1 })).toMatchObject(DONE);
    expect(await send(5, finish)).toMatchObject(refusal("locked"));
  });

  it("rejoué, ou touché deux fois, il n'entame pas le chantier suivant", async () => {
    const { send, kept } = served(135);
    await send(1, wall("finish"));
    const once = kept();
    expect(once.construction).toMatchObject({ organelle: "wall", toLevel: 5 });
    expect(await send(1, wall("finish"))).toMatchObject({ replayed: true });
    expect(await send(2, wall("finish"))).toMatchObject(refusal("nothingToBoost"));
    expect(kept().boostMs).toBe(once.boostMs);
    expect(kept().construction).toEqual(once.construction);
  });

  it("une heure touchée au moment où le chantier finit n'entame pas le suivant de la file", async () => {
    const { t, send, kept } = served(135, LONG_NEXT);
    t.time.now = AT + 3 * HOUR + 60_000;
    expect(await send(1, wall("hour", 8))).toMatchObject(refusal("nothingToBoost"));
    const after = kept();
    expect(after.boostMs).toBe(135 * HOUR);
    expect(after.construction).toMatchObject({ organelle: "wall", toLevel: 9 });
    expect(await send(2, wall("hour", 9))).toMatchObject(DONE);
    expect(kept().boostMs).toBe(134 * HOUR);
    expect(kept().construction?.endsAt).toBe((after.construction?.endsAt ?? 0) - HOUR);
  });

  it("l'heure d'un site resté ouvert, sans chantier nommé, est toujours acceptée (C-16)", async () => {
    const { t, send, kept } = served(135, LONG_NEXT);
    t.time.now = AT + 3 * HOUR + 60_000;
    expect(await send(1, HOUR_ORDER)).toMatchObject(DONE);
    expect(kept().boostMs).toBe(134 * HOUR);
    expect(kept().construction).toMatchObject({ organelle: "wall", toLevel: 9 });
  });

  it("refuse ce que le joueur n'a pas, et ne lui retire rien", async () => {
    const { send, kept } = served(2);
    expect(await send(1, wall("finish"))).toMatchObject(refusal("noBoost"));
    expect(kept().boostMs).toBe(2 * HOUR);
    expect(await send(2, wall("all"))).toMatchObject(DONE);
    expect(kept().boostMs).toBe(0);
    expect(kept().construction?.endsAt).toBe(AT + HOUR);
    expect(await send(3, wall("all"))).toMatchObject(refusal("noBoost"));
  });

  it("un champ abîmé ou une quantité inventée ne passent pas", async () => {
    const { send, kept } = served(135);
    const { through } = wall("finish");
    for (const [n, bad] of [
      { ...through, goal: "everything" },
      { ...through, what: "moon" },
      { ...through, level: 0 },
      { ...through, level: 1.5 },
      { ...through, hours: 40 },
      { goal: "finish" },
    ].entries())
      expect(await send(n + 1, { ...HOUR_ORDER, through: bad })).toEqual({ status: "invalid" });
    expect(kept().boostMs).toBe(135 * HOUR);
  });

  it("un site resté ouvert : son ordre vaut une heure, sur une partie d'avant gardée en entier (C-16)", async () => {
    const { send, kept, store } = served(0);
    const { boostMs, ...former } = kept();
    expect(boostMs).toBe(0);
    const heroes = { ...former.heroes, opened: 1, arrival: former.heroes.arrival - 1 };
    store({ ...former, heroes, version: 44, boosts: 135 });
    expect(await send(1, HOUR_ORDER)).toMatchObject(DONE);
    expect(kept()).toMatchObject({ version: SAVE_VERSION, boostMs: 134 * HOUR });
    expect(kept()).not.toHaveProperty("boosts");
    expect(kept().construction?.endsAt).toBe(AT + 2 * HOUR);
  });

  it("compte une heure, « Finir » ou toute la réserve, jamais un refus ni un renvoi (C-17)", async () => {
    const { t, send } = served(6, { buildQueue: [] });
    await send(1, HOUR_ORDER);
    await send(1, HOUR_ORDER);
    await send(2, wall("hour"));
    await send(3, wall("finish"));
    await send(4, wall("finish"));
    const poor = served(1);
    await poor.send(1, wall("all"));
    await Promise.all([t.settle(), poor.t.settle()]);
    const counted = [t, poor.t].map(({ db }) =>
      (db.argsOf("noter_gestes") as { p_gestes: unknown }[]).map(({ p_gestes }) => p_gestes),
    );
    expect(counted).toEqual([
      [{ boostHour: 1 }, { boostHour: 1 }, { boostFinish: 1 }],
      [{ boostAll: 1 }],
    ]);
    expect(t.db.argsOf("noter_gestes")[0]).toMatchObject({
      ...{ p_palier: 9, p_plafond: GESTURE_MAX, p_garder_jours: GESTURE_KEEP_DAYS },
    });
  });
});

const level = (goal: BoostGoal, rank = 3) => ({
  ...{ type: "useBoost", target: "rankResearch" },
  through: { goal, what: "troopRank", level: rank },
});
const searching = (leftMs: number, rank = 3): Partial<PlayerState> => ({
  ...{ construction: null, buildQueue: [], troopRank: rank - 1 },
  rankResearch: { rank, endsAt: AT + leftMs },
});

describe("useBoost sur une naissance, par le serveur (ADR 0279)", () => {
  it("compte à part ce qui fait naître les cellules filles (C-17)", async () => {
    const training = { troop: "hunter", remaining: 4, nextAt: AT + 60_000 } as const;
    const early = {
      ...{ tier: 2, startBoostMs: HOUR, construction: null, buildQueue: [] },
      training,
    };
    const { t, send } = served(40, early);
    const born = (goal: BoostGoal, what = "hunter") => ({
      ...{ type: "useBoost", target: "training" },
      through: { goal, what, level: 1 },
    });
    expect(await send(1, born("finish", "armored"))).toMatchObject(refusal("nothingToBoost"));
    expect(await send(2, born("finish"))).toMatchObject(DONE);
    expect(await send(2, born("finish"))).toMatchObject({ replayed: true });
    const old = served(40, early);
    expect(await old.send(1, { type: "useBoost", target: "training" })).toMatchObject(DONE);
    await Promise.all([t.settle(), old.t.settle()]);
    const counted = [t, old.t].map(({ db }) =>
      (db.argsOf("noter_gestes") as { p_gestes: unknown }[]).map(({ p_gestes }) => p_gestes),
    );
    expect(counted).toEqual([[{ boostBirth: 1 }], [{ boostBirth: 1 }]]);
  });
});

describe("useBoost sur la recherche d'un niveau des cellules filles, par le serveur", () => {
  it("« Finir » acquiert le niveau et ne retire que le temps qui restait", async () => {
    const { t, send, kept } = served(40, searching(23 * HOUR));
    t.time.now = AT + 3 * HOUR;
    expect(await send(1, level("finish"))).toMatchObject(DONE);
    expect(kept()).toMatchObject({ troopRank: 3, boostMs: 20 * HOUR });
    expect(kept().rankResearch ?? null).toBeNull();
  });

  it("rejoué, il rend la même réponse sans rien retirer ; touché de nouveau, il est refusé", async () => {
    const { send, kept } = served(40, searching(3 * HOUR));
    await send(1, level("finish"));
    const once = kept();
    expect(await send(1, level("finish"))).toMatchObject({ replayed: true });
    expect(await send(2, level("finish"))).toMatchObject(refusal("nothingToBoost"));
    expect(kept()).toMatchObject({ troopRank: 3, boostMs: once.boostMs });
  });

  it("la recherche finie entre-temps : le niveau est acquis et la réserve reste entière", async () => {
    const { t, send } = served(40, searching(3 * HOUR));
    t.time.now = AT + 4 * HOUR;
    expect(await send(1, level("finish"))).toMatchObject(refusal("nothingToBoost"));
    expect(await send(2, level("all"))).toMatchObject(refusal("nothingToBoost"));
    expect(await send(4, level("hour"))).toMatchObject(refusal("nothingToBoost"));
    expect(await send(3, { type: "useBoost", target: "rankResearch" })).toMatchObject(
      refusal("nothingToBoost"),
    );
    expect((await t.post("etat", {})).body).toMatchObject({
      state: { troopRank: 3, boostMs: 40 * HOUR },
    });
  });

  it("un « Finir » en retard n'entame pas la recherche du niveau suivant", async () => {
    const { send, kept } = served(90, searching(36 * HOUR, 4));
    expect(await send(1, level("finish", 3))).toMatchObject(refusal("nothingToBoost"));
    expect(kept()).toMatchObject({ troopRank: 3, boostMs: 90 * HOUR });
    expect(kept().rankResearch).toEqual({ rank: 4, endsAt: AT + 36 * HOUR });
  });

  it("une heure en retard n'entame pas la recherche du niveau suivant, nommée elle l'accélère", async () => {
    const { send, kept } = served(90, searching(36 * HOUR, 4));
    expect(await send(1, level("hour", 3))).toMatchObject(refusal("nothingToBoost"));
    expect(kept().boostMs).toBe(90 * HOUR);
    expect(kept().rankResearch).toEqual({ rank: 4, endsAt: AT + 36 * HOUR });
    expect(await send(2, level("hour", 4))).toMatchObject(DONE);
    expect(kept().boostMs).toBe(89 * HOUR);
    expect(kept().rankResearch).toEqual({ rank: 4, endsAt: AT + 35 * HOUR });
  });

  it("refusé quand la réserve ne suffit pas, et avant le palier des accélérateurs", async () => {
    const poor = served(2, searching(3 * HOUR));
    expect(await poor.send(1, level("finish"))).toMatchObject(refusal("noBoost"));
    expect(poor.kept().boostMs).toBe(2 * HOUR);
    const early = served(40, { ...searching(3 * HOUR), tier: 4, startBoostMs: HOUR });
    expect(await early.send(1, level("finish"))).toMatchObject(refusal("locked"));
    expect(await early.send(2, level("hour"))).toMatchObject(refusal("locked"));
    expect(early.kept()).toMatchObject({ troopRank: 2, boostMs: 40 * HOUR, startBoostMs: HOUR });
  });

  it("un site resté ouvert : ses ordres laissent la recherche, et la partie garde sa forme (C-16)", async () => {
    const { send, kept } = served(40, {
      ...searching(23 * HOUR),
      construction: {
        organelle: "wall",
        toLevel: 4,
        endsAt: AT + 3 * HOUR,
        durationMs: 3 * HOUR,
        helped: true,
      },
    });
    expect(await send(1, HOUR_ORDER)).toMatchObject(DONE);
    const before = kept();
    expect(before.rankResearch).toEqual({ rank: 3, endsAt: AT + 23 * HOUR });
    expect(await send(2, wall("finish"))).toMatchObject(DONE);
    expect(kept().rankResearch).toEqual(before.rankResearch);
    expect(await send(3, { type: "useBoost", target: "rankResearch" })).toMatchObject(DONE);
    expect(kept().rankResearch).toEqual({ rank: 3, endsAt: AT + 22 * HOUR });
    expect(kept().version).toBe(before.version);
    expect(Object.keys(kept()).filter((key) => !(key in before))).toEqual([]);
  });

  it("compte à part ce qui accélère une recherche des cellules filles (C-17)", async () => {
    const { t, send } = served(40, searching(23 * HOUR));
    await send(1, { type: "useBoost", target: "rankResearch" });
    await send(2, level("hour"));
    await send(3, level("finish"));
    await send(4, level("finish"));
    const poor = served(1, searching(23 * HOUR));
    await poor.send(1, level("all"));
    await Promise.all([t.settle(), poor.t.settle()]);
    const counted = [t, poor.t].map(({ db }) =>
      (db.argsOf("noter_gestes") as { p_gestes: unknown }[]).map(({ p_gestes }) => p_gestes),
    );
    expect(counted).toEqual([
      [{ boostRankHour: 1 }, { boostRankHour: 1 }, { boostRankFinish: 1 }],
      [{ boostRankAll: 1 }],
    ]);
  });
});
