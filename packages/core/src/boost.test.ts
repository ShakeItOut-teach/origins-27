import { BALANCE, BOOST_TARGETS } from "@o27/data";
import type { BoostGoal, Order } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { BOOST_MS, boostChoices, boostsKept } from "./boost";
import { applyOrder, createPlayer } from "./index";
import type { PlayerState } from "./index";

const NOW = 1_800_000_000_000;
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

const working = (leftMs: number, boostMs: number, more: Partial<PlayerState> = {}): PlayerState => {
  const base = createPlayer(7, NOW - 9 * 24 * HOUR, NOW, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    ...{ tier: 8, boostMs, startBoostMs: 0, nextRaidAt: null },
    construction: {
      organelle: "wall",
      toLevel: 4,
      endsAt: NOW + leftMs,
      durationMs: leftMs,
      helped: true,
    },
    research: { evolution: "venom", toLevel: 2, endsAt: NOW + leftMs },
    ...{ troopRank: 2, rankResearch: { rank: 3, endsAt: NOW + leftMs } },
    ...more,
  };
};

const wall = (goal: BoostGoal, level = 4): Order => ({
  type: "useBoost",
  target: "construction",
  through: { goal, what: "wall", level },
});
const levelThree = (goal: BoostGoal, level = 3): Order => ({
  type: "useBoost",
  target: "rankResearch",
  through: { goal, what: "troopRank", level },
});
const HOUR_ORDER: Order = { type: "useBoost", target: "construction" };

const done = (state: PlayerState, order: Order, now = state.now): PlayerState => {
  const step = applyOrder(state, order, now);
  if (!step.ok) throw new Error(step.error);
  return step.state;
};
const refused = (state: PlayerState, order: Order, now = state.now): string => {
  const step = applyOrder(state, order, now);
  return step.ok ? "accepté" : step.error;
};
const offered = (state: PlayerState): [string, number][] =>
  boostChoices(state, "construction").map(({ goal, savedMs }) => [goal, savedMs]);

describe("la réserve est du temps (ADR 0219)", () => {
  it("se montre arrondie à l'heure au-dessus, jamais zéro tant qu'il en reste", () => {
    const shown = [0, 1, HOUR, 14 * HOUR + 1, 14.5 * HOUR, 135 * HOUR];
    expect(shown.map((boostMs) => boostsKept({ boostMs }))).toEqual([0, 1, 1, 15, 15, 135]);
  });

  it("l'heure ne retire que ce qui reste à faire : trois minutes en coûtent trois", () => {
    const after = done(working(3 * MINUTE, 2 * HOUR), HOUR_ORDER);
    expect(after.boostMs).toBe(2 * HOUR - 3 * MINUTE);
    expect(after.organelles.wall).toBe(4);
  });

  it("l'heure retire ce qu'il y a quand il reste moins d'une heure en réserve", () => {
    const state = working(5 * HOUR, 25 * MINUTE);
    const after = done(state, HOUR_ORDER);
    expect(after.boostMs).toBe(0);
    expect(after.construction?.endsAt).toBe(NOW + 5 * HOUR - 25 * MINUTE);
    expect(refused(after, HOUR_ORDER)).toBe("noBoost");
  });
});

describe("ce qui est proposé", () => {
  it("assez : une heure, ou finir", () => {
    expect(offered(working(3 * HOUR, 135 * HOUR))).toEqual([
      ["hour", BOOST_MS],
      ["finish", 3 * HOUR],
    ]);
  });

  it("pas assez : une heure, ou tout ce qui reste, dit en temps exact", () => {
    expect(offered(working(30 * HOUR, 14 * HOUR + 5 * MINUTE))).toEqual([
      ["hour", BOOST_MS],
      ["all", 14 * HOUR + 5 * MINUTE],
    ]);
  });

  it("un seul geste quand une heure suffit, ou quand il ne reste pas une heure", () => {
    expect(offered(working(40 * MINUTE, 135 * HOUR))).toEqual([["finish", 40 * MINUTE]]);
    expect(offered(working(HOUR, HOUR))).toEqual([["finish", HOUR]]);
    expect(offered(working(5 * HOUR, 25 * MINUTE))).toEqual([["all", 25 * MINUTE]]);
  });

  it("rien sans réserve, ni sans chantier", () => {
    expect(offered(working(HOUR, 0))).toEqual([]);
    expect(offered(working(HOUR, HOUR, { construction: null }))).toEqual([]);
  });

  it("chaque proposition est un ordre que le moteur accepte et qui retire ce qu'elle dit", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 90 * HOUR }),
        fc.integer({ min: 1, max: 150 * HOUR }),
        fc.constantFrom(...BOOST_TARGETS),
        (leftMs, boostMs, target) => {
          const state = working(leftMs, boostMs);
          for (const { order, savedMs, goal } of boostChoices(state, target)) {
            const step = applyOrder(state, order, NOW);
            if (!step.ok) throw new Error(step.error);
            expect(step.state.boostMs).toBe(boostMs - savedMs);
            expect(savedMs).toBeLessThanOrEqual(leftMs);
            expect(step.events).toContainEqual({ type: "boostUsed", at: NOW, target, savedMs });
            expect(step.state[target] === null).toBe(savedMs === leftMs);
            if (goal === "finish") expect(step.state[target]).toBeNull();
          }
        },
      ),
    );
  });
});

describe("finir d'un coup", () => {
  it("le temps qui a passé depuis le toucher n'est jamais dépensé", () => {
    const state = working(3 * HOUR, 135 * HOUR);
    const after = done(state, wall("finish"), NOW + 2 * HOUR);
    expect(after.organelles.wall).toBe(4);
    expect(after.boostMs).toBe(134 * HOUR);
  });

  it("refuse si la réserve ne suffit pas, sans rien retirer ; « tout » passe", () => {
    const state = working(30 * HOUR, 14 * HOUR);
    expect(refused(state, wall("finish"))).toBe("noBoost");
    const after = done(state, wall("all"));
    expect(after.boostMs).toBe(0);
    expect(after.construction?.endsAt).toBe(NOW + 16 * HOUR);
  });

  it("un second envoi n'entame pas le chantier suivant de la file", () => {
    const next = { organelle: "wall" as const, toLevel: 5, paid: { sugar: 0, bricks: 0 } };
    const state = working(3 * HOUR, 135 * HOUR, { buildQueue: [next] });
    const after = done(state, wall("finish"));
    expect(after.construction).toMatchObject({ organelle: "wall", toLevel: 5 });
    expect(refused(after, wall("finish"))).toBe("nothingToBoost");
    expect(refused(after, wall("all"))).toBe("nothingToBoost");
    expect(done(after, wall("finish", 5)).organelles.wall).toBe(5);
  });

  it("une heure n'entame pas le chantier suivant de la file", () => {
    const base = working(3 * HOUR, 135 * HOUR);
    const state: PlayerState = {
      ...base,
      organelles: { ...base.organelles, wall: 7 },
      construction: {
        organelle: "wall",
        toLevel: 8,
        endsAt: NOW + 3 * HOUR,
        durationMs: 3 * HOUR,
        helped: true,
      },
      buildQueue: [{ organelle: "wall", toLevel: 9, paid: { sugar: 0, bricks: 0 } }],
    };
    const [hour] = boostChoices(state, "construction");
    expect(hour?.order).toEqual(wall("hour", 8));
    const late = NOW + 3 * HOUR + MINUTE;
    expect(refused(state, wall("hour", 8), late)).toBe("nothingToBoost");
    const ahead = done(state, wall("hour", 9), late);
    expect(ahead.boostMs).toBe(134 * HOUR);
    expect(ahead.construction).toMatchObject({ organelle: "wall", toLevel: 9 });
    expect(done(state, HOUR_ORDER, late)).toEqual(ahead);
  });

  it("une heure nommée ne prend qu'une heure, et ce qu'il y a quand la réserve est courte", () => {
    expect(done(working(5 * HOUR, 135 * HOUR), wall("hour")).construction?.endsAt).toBe(
      NOW + 4 * HOUR,
    );
    const short = done(working(5 * HOUR, 25 * MINUTE), wall("hour"));
    expect(short.boostMs).toBe(0);
    expect(short.construction?.endsAt).toBe(NOW + 5 * HOUR - 25 * MINUTE);
  });

  it("nomme aussi l'évolution, et ne touche pas à une autre", () => {
    const named = (what: "venom" | "frenzy"): Order => ({
      type: "useBoost",
      target: "research",
      through: { goal: "finish", what, level: 2 },
    });
    const state = working(3 * HOUR, 4 * HOUR);
    expect(refused(state, named("frenzy"))).toBe("nothingToBoost");
    const after = done(state, named("venom"));
    expect(after.evolutions.venom).toBe(2);
    expect(after.boostMs).toBe(HOUR);
    expect(after.construction).toEqual(state.construction);
  });

  it("ouvre le niveau des cellules filles cherché, et ne retire que le temps qui restait", () => {
    const state = working(23 * HOUR, 40 * HOUR);
    const after = done(state, levelThree("finish"), NOW + 3 * HOUR);
    expect(after).toMatchObject({ troopRank: 3, rankResearch: null, boostMs: 20 * HOUR });
    expect(done(state, levelThree("finish")).construction).toEqual(state.construction);
    expect(refused(after, levelThree("finish"))).toBe("nothingToBoost");
  });

  it("une heure ou toute la réserve rapprochent la fin de la recherche, sans l'ouvrir", () => {
    const state = working(23 * HOUR, 5 * HOUR);
    const hour = done(state, { type: "useBoost", target: "rankResearch" });
    expect(hour).toMatchObject({ troopRank: 2, boostMs: 4 * HOUR });
    expect(hour.rankResearch).toEqual({ rank: 3, endsAt: NOW + 22 * HOUR });
    expect(refused(state, levelThree("finish"))).toBe("noBoost");
    expect(done(state, levelThree("all"))).toMatchObject({
      ...{ boostMs: 0, rankResearch: { rank: 3, endsAt: NOW + 18 * HOUR } },
    });
  });

  it("nomme le niveau cherché : ni celui d'après, ni une évolution ou un organite du même niveau", () => {
    const state = working(3 * HOUR, 40 * HOUR, { rankResearch: { rank: 4, endsAt: NOW + HOUR } });
    expect(refused(state, levelThree("finish"))).toBe("nothingToBoost");
    expect(done(state, levelThree("finish", 4)).troopRank).toBe(4);
    const crossed: Order = {
      ...{ type: "useBoost", target: "rankResearch" },
      through: { goal: "finish", what: "wall", level: 4 },
    };
    expect(refused(state, crossed)).toBe("nothingToBoost");
    expect(refused({ ...state, rankResearch: null }, levelThree("finish", 4))).toBe(
      "nothingToBoost",
    );
  });

  it("une heure nomme le niveau visé : en retard, elle n'entame pas la recherche du suivant", () => {
    const state = working(3 * HOUR, 40 * HOUR);
    const [hour] = boostChoices(state, "rankResearch");
    expect(hour?.order).toEqual(levelThree("hour"));
    expect(refused(state, levelThree("hour"), NOW + 4 * HOUR)).toBe("nothingToBoost");
    const next: PlayerState = {
      ...state,
      ...{ troopRank: 3, rankResearch: { rank: 4, endsAt: NOW + 9 * HOUR } },
    };
    expect(refused(next, levelThree("hour"))).toBe("nothingToBoost");
    expect(done(next, levelThree("hour", 4))).toMatchObject({
      ...{ boostMs: 39 * HOUR, rankResearch: { rank: 4, endsAt: NOW + 8 * HOUR } },
    });
  });

  it("sans l'heure offerte, rien n'est proposé avant le palier des accélérateurs", () => {
    const opens = BALANCE.boost.tier;
    for (const target of BOOST_TARGETS) {
      if (target === "training") continue;
      const at = (tier: number) => boostChoices(working(3 * HOUR, 4 * HOUR, { tier }), target);
      expect(at(opens - 1)).toEqual([]);
      expect(at(opens).map(({ goal }) => goal)).toEqual(["hour", "finish"]);
    }
  });

  it("une réserve encore fermée ne sert à rien, ni avant de bâtir", () => {
    const at = (tier: number, seasonStart: number) =>
      refused(working(HOUR, HOUR, { tier, seasonStart }), wall("finish"));
    expect(at(BALANCE.boost.tier - 1, NOW - 48 * HOUR)).toBe("noBoost");
    expect(at(0, NOW)).toBe("noBoost");
  });
});
