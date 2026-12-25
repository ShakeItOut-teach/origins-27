import { WATER_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { portraitTints } from "./portraitTint";

describe("les teintes d'un portrait (ADR 0191)", () => {
  it("la membrane suit la teinte du joueur, l'eau suit son choix", () => {
    const one = portraitTints(160, "cobalt");
    const other = portraitTints(20, "cobalt");
    expect(one["--portrait-line"]).not.toBe(other["--portrait-line"]);
    expect(one["--portrait-deep"]).toBe(other["--portrait-deep"]);
  });

  it("sept eaux, sept fonds ; la nuit prend les jetons de l'eau de la carte", () => {
    const deep = WATER_IDS.map((water) => portraitTints(160, water)["--portrait-deep"]);
    expect(new Set(deep).size).toBe(WATER_IDS.length);
    expect(portraitTints(160, "night")).toMatchObject({
      "--portrait-shallow": "var(--cut-water-3)",
      "--portrait-deep": "var(--cut-water-1)",
    });
  });
});
