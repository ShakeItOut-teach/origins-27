import { describe, expect, it } from "vitest";
import { ROOM } from "./cutLayout";
import {
  WHEEL_STEP,
  ZOOM,
  ZOOM_STEP,
  anchoredScroll,
  keyZoomFactor,
  pinchFactor,
  rulerTicks,
  wheelZoomFactor,
  zoomBy,
  zoomFloor,
  zoomLevel,
} from "./cutZoom";
import { keyForGame } from "./shortcuts";

/** Le zoom et la règle de la coupe (ADR 0143), repris de l'ancienne carte de l'océan. */
describe("le zoom de la coupe", () => {
  it("à chaque recul, l'écart entre deux cibles tient leur dessin : rien ne se touche", () => {
    // En points : de près, la gravure et son nom ; plus loin, la gravure ; de loin, un point.
    const drawn = {
      near: { width: 160, height: 132 },
      mid: { width: 52, height: 52 },
      far: { width: 12, height: 12 },
    };
    for (let k = 3; k <= ZOOM.max; k += 0.25) {
      const size = drawn[zoomLevel(k)];
      expect(ROOM.u * k).toBeGreaterThanOrEqual(size.width);
      expect(ROOM.r * k).toBeGreaterThanOrEqual(size.height);
    }
  });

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

describe("les gestes du zoom (G-19 : le clavier aussi)", () => {
  it("+ (ou =) s'approche d'un cran, − recule d'un cran ; une autre touche ne fait rien", () => {
    expect(keyZoomFactor("+")).toBe(ZOOM_STEP);
    expect(keyZoomFactor("=")).toBe(ZOOM_STEP);
    expect(keyZoomFactor("-")).toBe(1 / ZOOM_STEP);
    expect(keyZoomFactor("a")).toBeNull();
  });

  it("Ctrl, Alt ou Cmd avec + : le zoom du navigateur, pas celui de la coupe ; pas dans un champ", () => {
    const plain = { ctrlKey: false, metaKey: false, altKey: false, tag: "DIV", editable: false };
    expect(keyForGame(plain)).toBe(true);
    for (const held of ["ctrlKey", "metaKey", "altKey"] as const) {
      expect(keyForGame({ ...plain, [held]: true }), held).toBe(false);
    }
    expect(keyForGame({ ...plain, tag: "INPUT" })).toBe(false);
    expect(keyForGame({ ...plain, tag: "SELECT" })).toBe(false);
    expect(keyForGame({ ...plain, editable: true })).toBe(false);
  });

  it("la molette ne zoome qu'avec Ctrl ou Cmd : vers soi on recule, vers l'écran on s'approche", () => {
    expect(wheelZoomFactor({ ctrlKey: false, metaKey: false, deltaY: 100 })).toBeNull();
    expect(wheelZoomFactor({ ctrlKey: true, metaKey: false, deltaY: 100 })).toBe(1 / WHEEL_STEP);
    expect(wheelZoomFactor({ ctrlKey: false, metaKey: true, deltaY: -100 })).toBe(WHEEL_STEP);
  });

  it("deux doigts qui s'écartent s'approchent d'autant ; le premier écart ne zoome pas", () => {
    expect(pinchFactor(100, 150)).toBe(1.5);
    expect(pinchFactor(0, 150)).toBeNull();
    expect(pinchFactor(100, 0)).toBeNull();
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
