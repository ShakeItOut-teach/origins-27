import { describe, expect, it } from "vitest";
import { CORE, grainShown, medallionTicks, vacuoleScale } from "./core";

describe("le cœur de la cellule en médaillon", () => {
  it("la Vacuole grossit avec son niveau, sans jamais dépasser le noyau", () => {
    expect(vacuoleScale(1)).toBeLessThan(vacuoleScale(5));
    for (let level = 0; level <= 20; level++) {
      expect(vacuoleScale(level)).toBeLessThan(CORE.nucleus);
    }
    expect(vacuoleScale(20)).toBe(CORE.vacuole.max);
  });

  it("aucun grain de cytoplasme ne se pose sur le médaillon", () => {
    const outer = CORE.nucleus * CORE.outerRing;
    expect(CORE.clearing).toBeGreaterThan(outer);
    expect(grainShown(outer)).toBe(false);
    expect(grainShown(CORE.clearing)).toBe(true);
  });

  it("la plus grosse vésicule ne touche pas le médaillon, même quand le noyau se balance (ADR 0095)", () => {
    const outer = CORE.nucleus * CORE.outerRing;
    const biggest = (CORE.grain.min + CORE.grain.spread) * CORE.vesicle;
    // Le noyau s'écarte du centre jusqu'à drift sur chaque axe à la fois.
    const sway = CORE.drift * Math.SQRT2;
    const halfStrokes = (CORE.stroke.vesicle + CORE.stroke.ring) / 2;
    expect(CORE.vesicle).toBeGreaterThan(1);
    // Il reste les deux demi-traits et un demi-pixel de papier, dès une cellule de 80 px de rayon
    // (un téléphone de 360 px en donne environ 86).
    for (const base of [80, 90, 140, 240]) {
      const gap = (CORE.clearing - biggest - sway - outer) * base;
      expect(gap).toBeGreaterThan(halfStrokes + 0.5);
    }
  });

  it("les organites restent hors du médaillon", () => {
    const outer = CORE.nucleus * CORE.outerRing;
    expect(Math.min(CORE.spread.x, CORE.spread.y) - CORE.vacuole.max).toBeGreaterThan(outer);
  });

  it("un double filet gradué : une graduation longue toutes les quatre", () => {
    const ticks = medallionTicks();
    expect(ticks).toHaveLength(48);
    expect(ticks.filter((tick) => tick.from === CORE.innerRing)).toHaveLength(12);
    for (const tick of ticks) {
      expect(tick.from).toBeGreaterThanOrEqual(CORE.innerRing);
      expect(tick.from).toBeLessThan(CORE.outerRing);
    }
  });
});
