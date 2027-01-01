import { BALANCE, UNLOCKS } from "@o27/data";
import type { Order } from "@o27/data";
import { describe, expect, it } from "vitest";
import { applyOrder, createPlayer, visiblePlaces } from "./index";
import type { PlayerState } from "./index";

/**
 * L'énergie gagnée au-delà du plein (un coffre, un cadeau d'alliance) ne disparaît jamais
 * d'elle-même : seul le joueur la dépense. Le propriétaire, le 14/12/2026 : « j'ai perdu de
 * l'énergie quand j'ai ouvert un coffre alors que j'étais à 10/10 et que j'ai reçu 2 d'énergie ».
 */

const T0 = 1_800_000_000_000;
const WORLD = { worldSeed: 27, slot: 4 };
const ABOVE = BALANCE.energy.max + 2;

function ok(state: PlayerState, order: Order, now: number): PlayerState {
  const result = applyOrder(state, order, now);
  if (!result.ok) throw new Error(`ordre refusé : ${result.error}`);
  return result.state;
}

function atTier3(overrides: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(7, T0, T0, WORLD);
  return {
    ...base,
    tier: 3,
    counters: { ...base.counters, harvests: 10, organellesBuilt: 3, mutationsChosen: 1 },
    mutations: ["thrift"],
    ...overrides,
  };
}

describe("l'énergie au-delà du plein", () => {
  it("un nouveau palier remplit la jauge, mais ne la vide jamais", () => {
    const base = createPlayer(7, T0, T0);
    const counters = { ...base.counters, organellesBuilt: UNLOCKS[1]?.condition?.atLeast ?? 0 };
    for (const [energy, kept] of [
      [ABOVE, ABOVE],
      [0, BALANCE.energy.max],
    ] as const) {
      const opened = ok({ ...base, counters, energy }, { type: "harvest", taps: 1 }, T0);
      expect(opened.tier).toBe(1);
      expect(opened.energy).toBe(kept);
    }
  });

  it("un nouveau palier remplit toujours une jauge pas pleine", () => {
    const start = { ...createPlayer(7, T0, T0), energy: 3 };
    expect(ok(start, { type: "harvest", taps: 10 }, T0).energy).toBe(BALANCE.energy.max);
  });

  it("annuler une expédition ne fait jamais baisser l'énergie", () => {
    const state = atTier3({ energy: ABOVE });
    const target = visiblePlaces(WORLD.worldSeed, WORLD.slot).find((entry) => entry.band === 0);
    if (target === undefined) throw new Error("lieu attendu");
    const sent = ok(state, { type: "sendExpedition", place: target.id }, T0);
    const cancelled = ok(sent, { type: "cancelExpedition" }, T0 + 1000);
    expect(cancelled.energy).toBeGreaterThanOrEqual(sent.energy);
    expect(cancelled.energy).toBeGreaterThanOrEqual(BALANCE.energy.max);
  });
});
