import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  createPlayer,
  deserializeState,
  levelDuration,
  modifierPercent,
  orderTier,
  plannedLevel,
  queueSchedule,
  queuedDuration,
  serializeState,
} from "./index";
import type { PlayerState } from "./index";

const SEASON = 1_800_000_000_000;
const RULES = BALANCE.buildQueue;
const UPGRADES = orderTier("upgrade");

/** Un joueur bien pourvu, au palier demandé, au deuxième jour. */
function player(tier: number): PlayerState {
  const now = SEASON + DAY_MS + 3_600_000;
  const base = createPlayer(7, SEASON, now, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    tier,
    counters: { ...base.counters, harvests: 10, organellesBuilt: 3, mutationsChosen: 1 },
    organelles: { ...base.organelles, mitochondrion: 2, vacuole: 2, ribosome: 1, nucleus: 4 },
    resources: { sugar: 1000 * MICRO, bricks: 1000 * MICRO, proteins: 0 },
    shieldUntil: now + 40 * DAY_MS,
    nextRaidAt: now + 40 * DAY_MS,
  };
}

function beginner(): PlayerState {
  const { now, resources } = player(RULES.tier);
  return { ...createPlayer(7, SEASON, now, { worldSeed: 27, slot: 4 }), resources };
}

function ok(state: PlayerState, order: Parameters<typeof applyOrder>[1]): PlayerState {
  const result = applyOrder(state, order, state.now);
  if (!result.ok) throw new Error(`refusé : ${result.error}`);
  return result.state;
}

function midSeason(cilia: number): PlayerState {
  const base = player(BALANCE.geneGrid.rowTiers[1] ?? 0);
  const level = 9;
  return {
    ...base,
    counters: { ...base.counters, organellesBuilt: 10, mutationsChosen: 2 },
    organelles: {
      ...base.organelles,
      ...Object.fromEntries(
        (
          [
            "mitochondrion",
            "vacuole",
            "ribosome",
            "nursery",
            "wall",
            "plasmid",
            "reticulum",
            "symbiosome",
          ] as const
        ).map((id) => [id, level]),
      ),
      nucleus: level + 1,
      cilia,
    },
    mutations: ["swiftCilia", "thickWall"],
    resources: { sugar: 1e12 * MICRO, bricks: 1e12 * MICRO, proteins: 0 },
  };
}

function busy(state: PlayerState): PlayerState {
  let next = ok(state, { type: "upgrade", organelle: "vacuole" });
  next = ok(next, { type: "upgrade", organelle: "ribosome" });
  return ok(next, { type: "upgrade", organelle: "mitochondrion" });
}

describe("la file de chantiers", () => {
  it("s'ouvre une fois les deux premiers bâtiments finis : le deuxième attend derrière le premier", () => {
    expect(RULES.tier).toBe(orderTier("unqueue"));
    const bare = { ...beginner(), tier: RULES.tier };
    const first = ok(bare, { type: "build", organelle: "mitochondrion" });
    const second = ok(first, { type: "build", organelle: "ribosome" });
    expect(second.construction?.organelle).toBe("mitochondrion");
    expect(second.buildQueue).toMatchObject([{ organelle: "ribosome", toLevel: 1 }]);
    const back = ok(second, { type: "unqueue" });
    expect(back.resources).toEqual(first.resources);
  });

  it("avant ce palier, on ne bâtit pas : aucune file ne peut exister", () => {
    const early = { ...beginner(), tier: RULES.tier - 1 };
    expect(applyOrder(early, { type: "build", organelle: "cilia" }, early.now)).toEqual({
      ok: false,
      error: "locked",
    });
  });

  it("on met en file ce qu'on peut payer, payé d'avance, jusqu'à la taille de la file", () => {
    let state = ok(player(UPGRADES), { type: "upgrade", organelle: "mitochondrion" });
    const before = state.resources.sugar;
    const queued = applyOrder(state, { type: "upgrade", organelle: "mitochondrion" }, state.now);
    if (!queued.ok) throw new Error("file refusée");
    // Le même organite, un niveau de plus que celui en chantier.
    expect(queued.state.buildQueue[0]).toMatchObject({ organelle: "mitochondrion", toLevel: 4 });
    expect(queued.state.resources.sugar).toBeLessThan(before);
    expect(queued.events).toContainEqual({
      type: "constructionQueued",
      at: state.now,
      organelle: "mitochondrion",
      toLevel: 4,
    });
    expect(plannedLevel(queued.state, "mitochondrion")).toBe(4);
    state = queued.state;
    // Bâtir un organite neuf peut aussi attendre ; on ne le bâtit pas deux fois.
    state = ok(state, { type: "build", organelle: "cilia" });
    expect(applyOrder(state, { type: "build", organelle: "cilia" }, state.now)).toEqual({
      ok: false,
      error: "alreadyBuilt",
    });
    while (state.buildQueue.length < RULES.size) {
      state = ok(state, { type: "upgrade", organelle: "vacuole" });
    }
    expect(applyOrder(state, { type: "upgrade", organelle: "ribosome" }, state.now)).toEqual({
      ok: false,
      error: "busy",
    });
    expect(deserializeState(serializeState(state))).toEqual(state);
  });

  it("chaque chantier démarre tout seul quand le précédent s'achève", () => {
    let state = ok(player(UPGRADES), { type: "upgrade", organelle: "mitochondrion" });
    state = ok(state, { type: "upgrade", organelle: "vacuole" });
    state = ok(state, { type: "upgrade", organelle: "mitochondrion" });
    const firstEnd = state.construction?.endsAt ?? 0;
    const step = advance(state, firstEnd);
    expect(step.state.organelles.mitochondrion).toBe(3);
    expect(step.state.construction).toMatchObject({ organelle: "vacuole", toLevel: 3 });
    expect(step.state.construction?.endsAt).toBeGreaterThan(firstEnd);
    expect(step.events).toContainEqual(
      expect.objectContaining({ type: "constructionStarted", at: firstEnd, organelle: "vacuole" }),
    );
    // Absent toute une journée : les trois chantiers sont faits.
    const later = advance(state, state.now + DAY_MS).state;
    expect(later.organelles).toMatchObject({ mitochondrion: 4, vacuole: 3 });
    expect(later.construction).toBeNull();
    expect(later.buildQueue).toEqual([]);
  });

  it("on retire le dernier de la file, et il est remboursé", () => {
    const start = ok(player(UPGRADES), { type: "upgrade", organelle: "mitochondrion" });
    expect(applyOrder(start, { type: "unqueue" }, start.now)).toEqual({
      ok: false,
      error: "queueEmpty",
    });
    const queued = ok(start, { type: "upgrade", organelle: "vacuole" });
    const back = ok(queued, { type: "unqueue" });
    expect(back.resources).toEqual(start.resources);
    expect(back.buildQueue).toEqual([]);
    expect(
      applyOrder({ ...beginner(), tier: RULES.tier - 1 }, { type: "unqueue" }, start.now),
    ).toEqual({
      ok: false,
      error: "locked",
    });
  });

  it("prévoit la durée et la fin de chaque chantier en file, comme le moteur les fera", () => {
    const base = player(UPGRADES);
    const rich: PlayerState = {
      ...base,
      // Ce que le Noyau 5 demande, au rang 4 (rotation du lot 3).
      organelles: { ...base.organelles, vacuole: 4, cilia: 4, ribosome: 4 },
      resources: { sugar: 100_000 * MICRO, bricks: 100_000 * MICRO, proteins: 0 },
    };
    let state = ok(rich, { type: "upgrade", organelle: "mitochondrion" });
    // Le Noyau en file : les chantiers d'après iront plus vite, une fois qu'il sera monté.
    state = ok(state, { type: "upgrade", organelle: "nucleus" });
    state = ok(state, { type: "upgrade", organelle: "vacuole" });
    const plan = queueSchedule(state);
    expect(plan.map((entry) => [entry.organelle, entry.toLevel])).toEqual([
      ["nucleus", 5],
      ["vacuole", 5],
    ]);
    expect(plan[0]?.startsAt).toBe(state.construction?.endsAt);
    expect(plan[1]?.startsAt).toBe(plan[0]?.endsAt);
    expect(plan[1]?.durationMs).toBeLessThan(levelDuration(state, "vacuole", 5));
    for (const entry of plan) {
      expect(entry.endsAt - entry.startsAt).toBe(entry.durationMs);
      expect(entry.paid).toEqual(state.buildQueue[plan.indexOf(entry)]?.paid);
      // Le moteur, arrivé au début du chantier, lui donne exactement cette fin.
      const started = advance(state, entry.startsAt).state;
      expect(started.construction).toMatchObject({
        organelle: entry.organelle,
        toLevel: entry.toLevel,
        endsAt: entry.endsAt,
      });
    }
  });

  it("la durée d'un chantier mis en file : celle qu'il aura en démarrant, le Noyau d'avant monté", () => {
    const base = player(UPGRADES);
    const rich: PlayerState = {
      ...base,
      organelles: { ...base.organelles, vacuole: 4, cilia: 4, ribosome: 4 },
      resources: { sugar: 100_000 * MICRO, bricks: 100_000 * MICRO, proteins: 0 },
    };
    const running = ok(rich, { type: "upgrade", organelle: "nucleus" });
    const announced = queuedDuration(running, "vacuole", 5);
    expect(announced).toBeLessThan(levelDuration(running, "vacuole", 5));
    const queued = ok(running, { type: "upgrade", organelle: "vacuole" });
    expect(queueSchedule(queued)[0]?.durationMs).toBe(announced);
    const behind = ok(rich, { type: "upgrade", organelle: "mitochondrion" });
    const waiting = ok(behind, { type: "upgrade", organelle: "nucleus" });
    const last = queuedDuration(waiting, "vacuole", 5);
    const plan = queueSchedule(ok(waiting, { type: "upgrade", organelle: "vacuole" }));
    expect(plan[1]?.durationMs).toBe(last);
    expect(queuedDuration(rich, "vacuole", 5)).toBe(levelDuration(rich, "vacuole", 5));
  });

  it("les Cils raccourcissent les trajets, jamais les chantiers en cours ou en file", () => {
    const few = busy(midSeason(1));
    const many = busy(midSeason(5));
    expect(modifierPercent(many, "travelTime")).toBeLessThan(modifierPercent(few, "travelTime"));
    expect(many.construction).toEqual(few.construction);
    expect(queueSchedule(many)).toEqual(queueSchedule(few));
    expect(queueSchedule(many)).toHaveLength(2);
  });

  it("Division rapide prise pendant un chantier : il garde sa fin, la file raccourcit comme le moteur", () => {
    const state = busy(midSeason(5));
    const before = queueSchedule(state);
    const after = ok(state, { type: "chooseGenes", genes: ["quickDivision", "harpoon"] });
    const plan = queueSchedule(after);
    expect(after.construction).toEqual(state.construction);
    expect(plan).toHaveLength(2);
    expect(plan[0]?.startsAt).toBe(state.construction?.endsAt);
    plan.forEach((entry, index) => {
      const old = before[index]?.durationMs ?? 0;
      expect(entry.durationMs).toBeLessThan(old);
      expect(entry.durationMs).toBeGreaterThanOrEqual(Math.floor((old * 79) / 100));
      expect(advance(after, entry.startsAt).state.construction).toMatchObject({
        organelle: entry.organelle,
        toLevel: entry.toLevel,
        endsAt: entry.endsAt,
      });
    });
  });

  it("une file vide ne prévoit rien", () => {
    expect(queueSchedule(player(UPGRADES))).toEqual([]);
  });
});
