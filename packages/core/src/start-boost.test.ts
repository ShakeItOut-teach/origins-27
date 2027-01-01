import { BALANCE, HEROES, elementTier } from "@o27/data";
import type { Order } from "@o27/data";
import { describe, expect, it } from "vitest";
import { boostChoices, boostsReady } from "./boost";
import { advance, applyOrder, createPlayer, deserializeState, serializeState } from "./index";
import type { PlayerState } from "./index";

const NOW = 1_800_000_000_000;
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const OFFERED = BALANCE.boost.startMinutes * MINUTE;
const WORLD = { worldSeed: 27, slot: 4 };
const HOUSE = elementTier("heroes");

const born = (more: Partial<PlayerState> = {}): PlayerState => ({
  ...createPlayer(7, NOW, NOW, WORLD),
  organelles: { ...createPlayer(7, NOW, NOW).organelles, symbiosome: 1 },
  ...{ tier: HOUSE, counters: { ...createPlayer(7, NOW, NOW).counters, harvests: 10 } },
  ...more,
});

const opened = (count: number, state = born()): PlayerState => {
  const step = applyOrder(state, { type: "openHeroChest", count }, state.now);
  if (!step.ok) throw new Error(step.error);
  return step.state;
};

const building = (state: PlayerState, leftMs: number): PlayerState => ({
  ...state,
  construction: {
    organelle: "nucleus",
    toLevel: 2,
    endsAt: state.now + leftMs,
    durationMs: leftMs,
    helped: true,
  },
});

const HOUR_ORDER: Order = { type: "useBoost", target: "construction" };
const boost = (state: PlayerState) => applyOrder(state, HOUR_ORDER, state.now);

describe("l'heure offerte au début (ADR 0236, ADR 0279)", () => {
  it("offerte dès la naissance, elle sert dès qu'on peut bâtir (ADR 0279)", () => {
    const state = building(born(), 5 * MINUTE);
    expect(boostChoices(state, "construction").map(({ goal }) => goal)).toEqual(["finish"]);
    const step = boost(state);
    if (!step.ok) throw new Error(step.error);
    expect(step.state.organelles.nucleus).toBe(2);
    expect(step.state.startBoostMs).toBe(OFFERED - 5 * MINUTE);
    expect(step.state.boostMs).toBe(state.boostMs - 5 * MINUTE);
  });

  it("les autres coffres d'arrivée n'ajoutent rien avant le palier des accélérateurs", () => {
    const none = born();
    const one = opened(1);
    const all = opened(HEROES.arrivalChests - 1, one);
    const together = opened(HEROES.arrivalChests);
    for (const state of [none, one, all, together]) {
      expect(state.startBoostMs).toBe(OFFERED);
      expect(boostsReady(state)).toBe(1);
    }
    expect(all.boostMs).toBe(HEROES.arrivalChests * HOUR);
    const spent = boost(building(all, 90 * MINUTE));
    if (!spent.ok) throw new Error(spent.error);
    expect(boostsReady(spent.state)).toBe(0);
    expect(boostChoices(spent.state, "construction")).toEqual([]);
    const again = boost(spent.state);
    expect(again.ok ? "accepté" : again.error).toBe("noBoost");
  });

  it("elle ne sert qu'aux chantiers : la recherche des cellules filles attend le palier (ADR 0255)", () => {
    const rank: PlayerState["rankResearch"] = { rank: 2, endsAt: NOW + 30 * MINUTE };
    const at = (tier: number) => ({ ...building(opened(1), 5 * MINUTE), tier, rankResearch: rank });
    const early = at(BALANCE.boost.tier - 1);
    expect(boostChoices(early, "construction")).toHaveLength(1);
    for (const goal of ["hour", "finish", "all", null] as const) {
      const through = goal && { goal, what: "troopRank" as const, level: 2 };
      const order: Order = {
        ...{ type: "useBoost", target: "rankResearch" },
        ...(through === null ? {} : { through }),
      };
      expect(applyOrder(early, order, NOW)).toEqual({ ok: false, error: "locked" });
      expect(applyOrder(at(BALANCE.boost.tier), order, NOW).ok).toBe(true);
    }
    expect(boostChoices(early, "rankResearch")).toEqual([]);
    expect(boostChoices(at(BALANCE.boost.tier), "rankResearch")).toHaveLength(1);
  });

  it("au palier des accélérateurs, toute la réserve s'ouvre, l'heure entamée comprise", () => {
    const spent = boost(building(opened(HEROES.arrivalChests), 20 * MINUTE));
    if (!spent.ok) throw new Error(spent.error);
    const open = { ...building(spent.state, 30 * HOUR), tier: BALANCE.boost.tier };
    const [, whole] = boostChoices(open, "construction");
    expect(whole).toMatchObject({ goal: "all", savedMs: 10 * HOUR - 20 * MINUTE });
    const all = applyOrder(open, whole?.order ?? HOUR_ORDER, open.now);
    if (!all.ok) throw new Error(all.error);
    expect(all.state).toMatchObject({ boostMs: 0, startBoostMs: 0 });
  });
});

describe("la sauvegarde 50 (B-20)", () => {
  const raw = (state: PlayerState, change: object): string =>
    JSON.stringify({ ...(JSON.parse(serializeState(state)) as object), ...change });

  it("se relit telle quelle ; le champ ne s'écrit que s'il reste de l'heure", () => {
    const state = opened(3);
    expect(deserializeState(serializeState(state))).toEqual(state);
    expect(serializeState(state)).toContain(`"startBoostMs":${String(OFFERED)}`);
    expect(serializeState({ ...state, startBoostMs: 0 })).not.toContain("startBoostMs");
  });

  it("une partie 49 d'avant le palier : une heure de sa réserve s'ouvre, jamais plus", () => {
    const at = (tier: number, boostMs: number) =>
      deserializeState(raw(born({ tier }), { version: 49, boostMs })).startBoostMs;
    expect(at(3, 10 * HOUR)).toBe(OFFERED);
    expect(at(3, 25 * MINUTE)).toBe(25 * MINUTE);
    expect(at(3, 0)).toBe(0);
    expect(at(BALANCE.boost.tier, 10 * HOUR)).toBe(0);
  });

  it("une partie 49 aux coffres fermés trouve l'heure en ouvrant le premier", () => {
    const former = deserializeState(raw(born({ boostMs: 0, startBoostMs: 0 }), { version: 49 }));
    expect(opened(1, former).startBoostMs).toBe(OFFERED);
  });

  it("refuse une heure abîmée, ou plus longue que la réserve", () => {
    const state = opened(1);
    for (const startBoostMs of [-1, 1.5, "1", null, state.boostMs + 1])
      expect(() => deserializeState(raw(state, { startBoostMs })), String(startBoostMs)).toThrow(
        TypeError,
      );
  });

  it("d'un bond ou par petits pas, la même partie", () => {
    const state = building(opened(2), 40 * MINUTE);
    const used = boost(state);
    if (!used.ok) throw new Error(used.error);
    let slow = used.state;
    for (let i = 1; i <= 6; i++) slow = advance(slow, used.state.now + i * 10 * MINUTE).state;
    expect(slow).toEqual(advance(used.state, used.state.now + HOUR).state);
  });
});
