import { describe, expect, it } from "vitest";
import { boostsKept } from "./boost";
import { SAVE_VERSION, deserializeState, serializeState } from "./index";
import { inThisVersion, renumbered } from "./save-former.fixture";
import { SAVE_V45 } from "./saves-accelerateurs.fixture";
import { SAVE_V44 } from "./saves-amis.fixture";

const HOUR = 3_600_000;

const former = (boosts: string): string => SAVE_V44.replace('"boosts":10', `"boosts":${boosts}`);

describe("l'exemple figé de la version 45 (B-20, ADR 0219)", () => {
  it("se relit et se réécrit dans la version courante, un accélérateur entamé compris", () => {
    expect(SAVE_V45).toContain('"version":45');
    const state = deserializeState(SAVE_V45);
    expect(state.boostMs).toBe(10 * HOUR - 108_600);
    expect(boostsKept(state)).toBe(10);
    expect(serializeState(state)).toBe(renumbered(SAVE_V45, 45));
  });

  it("refuse une réserve absente, cassée ou négative", () => {
    const kept = `"boostMs":${String(10 * HOUR - 108_600)}`;
    expect(SAVE_V45).toContain(kept);
    for (const bad of ["-1", "1.5", '"10"', "null"])
      expect(() => deserializeState(SAVE_V45.replace(kept, `"boostMs":${bad}`)), bad).toThrow(
        TypeError,
      );
    expect(() => deserializeState(SAVE_V45.replace(`${kept},`, ""))).toThrow(TypeError);
  });
});

describe("une partie de la version 44 (B-20, C-16)", () => {
  it("garde ses accélérateurs en entier : 135 valent 135 heures", () => {
    const state = deserializeState(former("135"));
    expect(state.boostMs).toBe(135 * HOUR);
    expect(boostsKept(state)).toBe(135);
  });

  it("ne change que de numéro et d'unité", () => {
    const state = deserializeState(SAVE_V44);
    expect(serializeState(state)).toBe(
      inThisVersion(SAVE_V44).replace('"version":44', `"version":${String(SAVE_VERSION)}`),
    );
    expect(serializeState(state)).not.toContain('"boosts":10');
  });

  it("une réserve abîmée repart à zéro, comme avant", () => {
    for (const bad of ["-1", "1.5", '"10"', "null"])
      expect(deserializeState(former(bad)).boostMs, bad).toBe(0);
  });
});
