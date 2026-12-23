import { describe, expect, it } from "vitest";

import { ruleOf, sheet } from "./sheet.fixture";

const mapCss = sheet("./MapView.css");

const sideOf = (rule: string, side: "width" | "height"): number =>
  Number(new RegExp(`(?:^|[\\s;])${side}: (\\d+)px`).exec(rule)?.[1] ?? 0);

describe("les feuilles de la carte", () => {
  it("la pastille du repos contient son icône de 20 px (G-05)", () => {
    const badge = ruleOf(mapCss, ".map-ring-rest");
    expect(sideOf(badge, "width")).toBeGreaterThanOrEqual(20);
    expect(sideOf(badge, "height")).toBeGreaterThanOrEqual(20);
  });

  it("aucune règle ne change la taille d'une icône au trait, ni ne la cache", () => {
    expect(mapCss).not.toMatch(/\bsvg\b[^{]*\{/);
  });
});
