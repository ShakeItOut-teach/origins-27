import { describe, expect, it } from "vitest";
import { ZOOM, anchoredScroll, rulerTicks, zoomBy, zoomFloor, zoomLevel } from "./cutZoom";

/** Le zoom et la règle de la coupe (ADR 0143), repris de l'ancienne carte de l'océan. */
describe("le zoom de la coupe", () => {
  it("on ne s'approche ni ne recule au-delà des bornes", () => {
    const floor = zoomFloor(700, 140);
    expect(floor).toBe(5);
    expect(zoomBy(ZOOM.phone, 100, floor)).toBe(ZOOM.max);
    expect(zoomBy(ZOOM.phone, 0.001, floor)).toBe(floor);
    expect(zoomFloor(10, 140)).toBeGreaterThan(0);
  });

  it("à l'ouverture, les cibles ont leur gravure et leur nom ; de loin, ce sont des points", () => {
    expect(zoomLevel(ZOOM.phone)).toBe("near");
    expect(zoomLevel(ZOOM.wide)).toBe("near");
    expect(zoomLevel(12)).toBe("mid");
    expect(zoomLevel(4)).toBe("far");
  });

  it("le point visé reste sous le doigt quand le zoom change", () => {
    // Le point de la coupe sous le doigt (300 + 100 = 400 points, à 20 par case : la case 20).
    const after = anchoredScroll(300, 100, 20, 40);
    expect((after + 100) / 40).toBeCloseTo(20);
    expect(anchoredScroll(0, 100, 40, 20)).toBe(0);
  });
});

describe("la règle de la coupe", () => {
  it("les graduations tombent sur des multiples du pas, dans la vue seulement", () => {
    const ticks = rulerTicks(-7, 14, 26);
    expect(ticks.length).toBeGreaterThan(0);
    for (const tick of ticks) {
      expect(tick.value % 5).toBe(0);
      expect(tick.at).toBeGreaterThan(0);
      expect(tick.at).toBeLessThan(1);
    }
  });

  it("elles disent la distance à votre cellule, des deux côtés", () => {
    const values = rulerTicks(-12, 24, 26).map((tick) => tick.value);
    expect(values).toContain(0);
    expect(values).toContain(5);
    expect(values.filter((value) => value === 5)).toHaveLength(2);
  });

  it("de près, elles se resserrent ; de loin, elles s'écartent, sans jamais se chevaucher", () => {
    const near = rulerTicks(-7, 14, 30);
    const far = rulerTicks(-70, 140, 3);
    const gap = (ticks: typeof near) => (ticks[1]?.value ?? 0) - (ticks[0]?.value ?? 0);
    expect(Math.abs(gap(far))).toBeGreaterThan(Math.abs(gap(near)));
    expect(far.length).toBeLessThan(10);
  });
});
