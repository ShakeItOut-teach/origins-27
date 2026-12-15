import { APEX_LINEAGES } from "@o27/data";
import { describe, expect, it } from "vitest";
import { APEX_UNIT, FIGURE_HEIGHT, FIGURE_WIDTH, unitDelay, unitFrame } from "./apexUnit";

describe("l'APEX en unité : sa gravure recadrée (ADR 0116)", () => {
  it("chaque lignée a son cadre, dans les limites de sa gravure", () => {
    for (const lineage of APEX_LINEAGES) {
      const [x, y, w, h] = APEX_UNIT[lineage].crop;
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + w).toBeLessThanOrEqual(FIGURE_WIDTH);
      expect(y + h).toBeLessThanOrEqual(FIGURE_HEIGHT);
    }
  });

  it("l'animal est centré dans sa case, son plus grand côté sur 44 points de 48", () => {
    for (const lineage of APEX_LINEAGES) {
      const [x, y, w, h] = APEX_UNIT[lineage].crop;
      const frame = unitFrame(lineage);
      const perPoint = frame.width / FIGURE_WIDTH;
      expect(frame.left + (x + w / 2) * perPoint).toBeCloseTo(50, 1);
      expect(frame.top + (y + h / 2) * perPoint).toBeCloseTo(50, 1);
      expect(Math.max(w, h) * perPoint).toBeCloseTo((44 / 48) * 100, 1);
    }
  });

  it("le tyrannosaure, plus large que haut : sa gravure à la largeur de la case, centrée en hauteur", () => {
    expect(unitFrame("tyrannosaur")).toEqual({ left: -0.93, top: 17.53, width: 101.85 });
  });

  it("deux lignées voisines ne bougent pas ensemble, sans hasard", () => {
    const delays = APEX_LINEAGES.map(unitDelay);
    expect(new Set(delays).size).toBe(APEX_LINEAGES.length);
    expect(unitDelay("brachiosaur")).toBe(unitDelay("brachiosaur"));
  });
});
