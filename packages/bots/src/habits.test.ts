import { createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, ORGANELLE_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { BUILD_ORDER, canTame, racing } from "./habits";

const START = 1_800_000_000_000;

function at(tier: number, zone: number): PlayerState {
  const state = createPlayer(7, START, START, { worldSeed: 27, slot: 4 });
  return { ...state, tier, zone };
}

describe("la course à la sortie des eaux", () => {
  it("n'attend pas le palier de l'APEX moins deux", () => {
    expect(racing(at(BALANCE.apex.tier - 3, 3))).toBe(false);
  });

  it("loin de la surface, on bâtit d'abord de quoi produire, même au palier de l'APEX", () => {
    expect(racing(at(BALANCE.apex.tier, 0))).toBe(false);
    expect(racing(at(BALANCE.apex.tier, 1))).toBe(false);
  });

  it("commence dans la zone crépusculaire, et s'arrête une fois sorti des eaux", () => {
    expect(racing(at(BALANCE.apex.tier - 2, 2))).toBe(true);
    const out = at(BALANCE.apex.tier, 3);
    expect(racing(out)).toBe(true);
    expect(racing({ ...out, apex: { endsAt: START, place: 1 } })).toBe(false);
  });
});

describe("les quatorze bâtiments (ADR 0104)", () => {
  it("le robot bâtit et monte chaque bâtiment, les quatre nouveaux compris", () => {
    expect([...BUILD_ORDER].sort()).toEqual([...ORGANELLE_IDS].sort());
  });

  it("il n'apprivoise qu'une fois le Symbiosome bâti, et sans compagnon", () => {
    const ready = at(BALANCE.companion.tier, 0);
    expect(canTame(ready)).toBe(false);
    const home = { ...ready, organelles: { ...ready.organelles, symbiosome: 1 } };
    expect(canTame(home)).toBe(true);
    expect(canTame({ ...home, tier: BALANCE.companion.tier - 1 })).toBe(false);
    const pet = { species: 0, genes: { metabolism: 0, predation: 0, mobility: 0, resilience: 0 } };
    expect(canTame({ ...home, companion: pet })).toBe(false);
  });
});
