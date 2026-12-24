import { describe, expect, it } from "vitest";
import { lootIds, takenLegend } from "./takenLoot";

const loot = { sugar: 80, bricks: 0, proteins: 5, energy: 2, boosts: 0 };

describe("les ressources d'une quête, montrées dans la scène du coffre (ADR 0177)", () => {
  it("seules celles gagnées sont montrées", () => {
    expect(lootIds(loot)).toEqual(["sugar", "proteins", "energy"]);
  });

  it("la légende nomme exactement ce qui est montré, et rien sans quête (G-60)", () => {
    for (const lang of ["fr", "en"] as const) {
      const entries = takenLegend(lang, loot);
      expect(entries).toHaveLength(3);
      for (const entry of entries) expect(entry.text).not.toBe("");
    }
    expect(takenLegend("fr", null)).toEqual([]);
  });
});
