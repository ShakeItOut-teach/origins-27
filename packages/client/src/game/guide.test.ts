import { GUIDE_STEPS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { guideSteps, guideText, guideTier } from "./guide";
import { translate } from "./text";

describe("le guide, à l'écran", () => {
  it("les fiches arrivent avec leur palier, dans l'ordre", () => {
    expect(guideSteps(0)).toEqual([]);
    expect(guideSteps(1).map((step) => step.id)).toEqual(["build", "production"]);
    const four = guideSteps(4).map((step) => step.id);
    expect(four).toContain("troops");
    expect(four).not.toContain("rivals");
    const all = guideSteps(12);
    expect(all).toHaveLength(GUIDE_STEPS.length);
    for (let index = 1; index < all.length; index++) {
      const before = all[index - 1];
      const after = all[index];
      if (before === undefined || after === undefined) continue;
      expect(guideTier(before)).toBeLessThanOrEqual(guideTier(after));
    }
  });

  it("les noms suivent le vocabulaire choisi", () => {
    const text = "L’organite {o:nursery} ; ressource : {r:sugar}.";
    expect(guideText(text, (key) => translate("fr", key, false))).toBe(
      "L’organite Pouponnière ; ressource : Sucre.",
    );
    expect(guideText(text, (key) => translate("fr", key, true))).toBe(
      "L’organite Centrosome ; ressource : ATP.",
    );
  });
});
