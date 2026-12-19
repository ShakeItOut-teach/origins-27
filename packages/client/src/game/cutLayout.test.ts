import { ZONE_COUNT } from "@o27/core";
import { describe, expect, it } from "vitest";
import { cutBands, cutHeight, cutSpots, tripPath, zoneAtY } from "./cutLayout";

/** La mise en page de la coupe (ADR 0141) : un dessin, qui ne change aucune règle. */
describe("les zones de la coupe", () => {
  it("l'océan ouvert : la terre ferme en haut, les abysses en bas, votre zone plus haute", () => {
    const bands = cutBands(1, 10, { world: true, wide: false, count: 6 });
    expect(bands.map((band) => band.zone)).toEqual(
      Array.from({ length: ZONE_COUNT + 1 }, (_, index) => ZONE_COUNT - index),
    );
    const mine = bands.find((band) => band.mine);
    expect(mine?.zone).toBe(1);
    for (const band of bands.filter((entry) => !entry.mine)) {
      expect(mine?.height ?? 0).toBeGreaterThan(band.height);
    }
    expect(bands.filter((band) => band.above).every((band) => band.zone > 1)).toBe(true);
  });

  it("les zones s'empilent sans trou, et la hauteur totale est leur somme", () => {
    const bands = cutBands(2, 20, { world: true, wide: true, count: 4 });
    for (let index = 1; index < bands.length; index += 1) {
      const above = bands[index - 1];
      expect(bands[index]?.top).toBe((above?.top ?? 0) + (above?.height ?? 0));
    }
    expect(cutHeight(bands)).toBe(bands.reduce((sum, band) => sum + band.height, 0));
    const second = bands[1];
    if (second === undefined) throw new Error("pas de zone");
    expect(zoneAtY(bands, second.top + 1)).toBe(second.zone);
  });

  it("avant l'océan, la coupe n'est que la goutte : votre seule zone", () => {
    const bands = cutBands(0, 1, { world: false, wide: false, count: 3 });
    expect(bands).toHaveLength(1);
    expect(bands[0]?.mine).toBe(true);
  });

  it("une zone encore fermée le dit", () => {
    const bands = cutBands(0, 1, { world: true, wide: false, count: 3 });
    const top = bands.find((band) => band.zone === ZONE_COUNT - 1);
    expect(top?.open).toBe(false);
  });
});

describe("les places et les chemins", () => {
  it("une place par cible, dans la largeur, plus bas à mesure qu'on s'éloigne", () => {
    const spots = cutSpots(8, false);
    expect(spots).toHaveLength(8);
    expect(spots.every((spot) => spot.x > 0 && spot.x < 1)).toBe(true);
  });

  it("le groupe part de la cellule et arrive sur la cible", () => {
    const from = { x: 0.5, y: 100 };
    const to = { x: 0.25, y: 300 };
    expect(tripPath(from, to, 0, 400)).toMatchObject({ x: 0.5, y: 100 });
    expect(tripPath(from, to, 1, 400)).toMatchObject({ x: 0.25, y: 300 });
    expect(tripPath(from, to, 2, 400)).toMatchObject({ x: 0.25, y: 300 });
    expect(tripPath(from, to, 0.5, 400).length).toBeCloseTo(Math.hypot(100, 200));
  });
});
