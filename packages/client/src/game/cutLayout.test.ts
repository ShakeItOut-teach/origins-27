import { ZONE_COUNT, cellDistance, oceanRadius, zoneAt } from "@o27/core";
import { describe, expect, it } from "vitest";
import {
  DROP_HALF,
  cutBands,
  apart,
  dropSpots,
  planeFrame,
  planePx,
  planeSize,
  pxPlane,
  spreadOut,
  toCell,
  toPlane,
  TRIP_CLEAR,
  tripPath,
} from "./cutLayout";

/** La mise en page de la coupe (ADR 0143) : l'océan déroulé autour de vous, sans changer une règle. */
const YOU = { x: 30, y: 80 };
const ocean = planeFrame(YOU, 1, true);

describe("l'océan déroulé autour de votre cellule", () => {
  it("vous êtes au milieu, à votre distance du centre", () => {
    const you = toPlane(ocean, YOU);
    expect(you.u).toBeCloseTo(0);
    expect(you.r).toBeCloseTo(Math.hypot(YOU.x, YOU.y));
  });

  it("chaque case revient à elle-même : la case touchée est la vraie case", () => {
    for (const cell of [YOU, { x: 31, y: 80 }, { x: 0, y: -120 }, { x: -60, y: 20 }]) {
      expect(toCell(ocean, toPlane(ocean, cell))).toEqual(cell);
    }
  });

  it("près de vous, une case garde sa vraie taille dans les deux sens : la règle mesure juste", () => {
    for (const cell of [
      { x: 36, y: 80 },
      { x: 30, y: 74 },
      { x: 25, y: 85 },
    ]) {
      const at = toPlane(ocean, cell);
      const shown = Math.hypot(at.u, at.r - ocean.r0);
      expect(Math.abs(shown - cellDistance(YOU, cell))).toBeLessThan(0.75);
    }
  });

  it("face au centre, ce qui est à votre droite est à droite", () => {
    const south = planeFrame({ x: 0, y: 100 }, 0, true);
    expect(toPlane(south, { x: 10, y: 100 }).u).toBeGreaterThan(0);
    expect(toPlane(south, { x: -10, y: 100 }).u).toBeLessThan(0);
  });

  it("en points d'écran, le chemin aller-retour est exact, et la coupe a la taille de l'océan", () => {
    const at = toPlane(ocean, { x: -40, y: 10 });
    const back = pxPlane(ocean, 20, planePx(ocean, 20, at));
    expect(back.u).toBeCloseTo(at.u);
    expect(back.r).toBeCloseTo(at.r);
    expect(planeSize(ocean, 10).height).toBeCloseTo(oceanRadius() * 10);
  });
});

describe("les zones de la coupe", () => {
  it("l'océan ouvert : la terre ferme en haut, les abysses en bas, sans trou", () => {
    const bands = cutBands(ocean, 1, 10);
    expect(bands.map((band) => band.zone)).toEqual(
      Array.from({ length: ZONE_COUNT + 1 }, (_, index) => ZONE_COUNT - index),
    );
    expect(bands[0]?.rFrom).toBe(0);
    expect(bands[bands.length - 1]?.rTo).toBe(oceanRadius());
    for (let index = 1; index < bands.length; index += 1) {
      expect(bands[index]?.rFrom).toBe(bands[index - 1]?.rTo);
    }
    expect(bands.find((band) => band.mine)?.zone).toBe(1);
    expect(bands.filter((band) => band.above).every((band) => band.zone > 1)).toBe(true);
  });

  it("chaque zone de la coupe est celle du moteur à cette distance du centre", () => {
    const bands = cutBands(ocean, 1, 10);
    for (const band of bands) {
      // Juste après son bord intérieur, au milieu et juste avant son bord extérieur.
      for (const r of [band.rFrom + 0.01, (band.rFrom + band.rTo) / 2, band.rTo - 0.01]) {
        expect(zoneAt(r, 0), `zone ${String(band.zone)} à ${String(r)}`).toBe(band.zone);
      }
    }
  });

  it("avant l'océan, la goutte n'est que votre zone, un peu de chaque côté de vous", () => {
    const drop = planeFrame(YOU, 1, false);
    const bands = cutBands(drop, 1, 1);
    expect(bands.map((band) => band.zone)).toEqual([1]);
    expect(drop.uMax).toBe(DROP_HALF);
  });
});

describe("les cibles sans case", () => {
  it("se posent autour de vous, à l'écart des autres et de vous", () => {
    const taken = [{ u: 7, r: ocean.r0 }];
    const spots = dropSpots(ocean, taken, 6);
    expect(spots).toHaveLength(6);
    const all = [{ u: 0, r: ocean.r0 }, ...taken, ...spots];
    for (const [index, spot] of all.entries()) {
      for (const other of all.slice(index + 1)) {
        expect(apart(spot, other)).toBe(true);
      }
    }
  });
});

describe("deux cibles sur des cases voisines", () => {
  it("s'écartent juste assez, sans quitter leur voisinage ni vous cacher", () => {
    const at = { u: 6, r: ocean.r0 };
    const [first, second, third] = spreadOut(ocean, [at, at, { u: 0.5, r: ocean.r0 }]);
    expect(first).toEqual(at);
    expect(apart(at, second ?? at)).toBe(true);
    expect(Math.hypot((second?.u ?? 0) - at.u, (second?.r ?? 0) - at.r)).toBeLessThanOrEqual(12);
    expect(apart(third ?? at, { u: 0, r: ocean.r0 })).toBe(true);
    expect(apart(third ?? at, second ?? at)).toBe(true);
  });
});

describe("le chemin d'une sortie", () => {
  it("part de la cellule, finit sur la cible, et le groupe avance dessus", () => {
    const from = { x: 100, y: 100 };
    const to = { x: 400, y: 500 };
    expect(tripPath(from, to, 0)).toMatchObject({ x: 100, y: 100 });
    expect(tripPath(from, to, 1)).toMatchObject({ x: 400, y: 500, length: 500 });
    expect(tripPath(from, to, 0.5)).toMatchObject({ x: 250, y: 300 });
    expect(tripPath(from, to, 2).x).toBe(400);
  });

  it("au départ, les groupes sont au bord de la cellule, chacun de son côté, pas l'un sur l'autre", () => {
    const you = { x: 0, y: 0 };
    const starts = [
      { x: 300, y: 0 },
      { x: 0, y: 300 },
      { x: -300, y: -300 },
    ].map((target) => tripPath(you, target, 0, TRIP_CLEAR));
    for (const [index, one] of starts.entries()) {
      expect(Math.hypot(one.x, one.y)).toBeCloseTo(TRIP_CLEAR);
      for (const other of starts.slice(index + 1)) {
        expect(Math.hypot(one.x - other.x, one.y - other.y)).toBeGreaterThan(TRIP_CLEAR);
      }
    }
    expect(tripPath(you, { x: 300, y: 0 }, 1, TRIP_CLEAR).x).toBe(300);
    expect(tripPath(you, { x: 40, y: 0 }, 0, TRIP_CLEAR).x).toBe(20);
  });
});
