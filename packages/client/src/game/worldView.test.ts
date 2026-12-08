import { oceanRadius } from "@o27/core";
import { describe, expect, it } from "vitest";
import {
  centerCamera,
  labelSpot,
  NAME_SPAN,
  panCamera,
  project,
  rulerTicks,
  SPAN,
  TOUCH_SPAN,
  zoomCamera,
} from "./worldView";
import type { WorldCamera } from "./worldView";

describe("le cadrage de la grande carte", () => {
  const camera: WorldCamera = { x: 2, y: -1, span: SPAN.start };

  it("le centre de la vue est au milieu de la lame", () => {
    expect(project(camera, 2, -1)).toEqual({ x: 0.5, y: 0.5 });
    expect(project(camera, 2 + SPAN.start / 2, -1).x).toBeCloseTo(1);
  });

  it("on ne recule ni ne s'approche au-delà des limites", () => {
    let far = camera;
    let near = camera;
    for (let i = 0; i < 30; i++) {
      far = zoomCamera(far, 1.4);
      near = zoomCamera(near, 1 / 1.4);
    }
    expect(far.span).toBe(SPAN.max);
    expect(near.span).toBe(SPAN.min);
  });

  it("à l'ouverture, les organismes sont assez gros pour être touchés", () => {
    expect(SPAN.start).toBeLessThanOrEqual(TOUCH_SPAN);
  });

  it("à l'ouverture, rivaux et prédateurs portent leur nom, et seulement là où on peut les toucher", () => {
    expect(SPAN.start).toBeLessThanOrEqual(NAME_SPAN);
    expect(NAME_SPAN).toBeLessThanOrEqual(TOUCH_SPAN);
  });

  it("faire glisser déplace la vue du même écart, sans sortir de la goutte", () => {
    const moved = panCamera(camera, 0.5, 0);
    expect(project(moved, 2, -1).x).toBeCloseTo(1);
    let lost = camera;
    for (let i = 0; i < 50; i++) lost = panCamera(lost, -1, -1);
    expect(lost.x).toBeLessThanOrEqual(oceanRadius());
    expect(lost.y).toBeLessThanOrEqual(oceanRadius());
  });

  it("la vue peut dépasser le bord de l'océan : ce qui est au bord vient au milieu de l'écran", () => {
    let north: WorldCamera = { x: 0, y: 0, span: SPAN.start };
    for (let i = 0; i < 50; i++) north = panCamera(north, 0, 1);
    // Le bord nord de l'océan (celui du moteur) se pose au milieu de la vue, pas contre son bord.
    expect(project(north, 0, -oceanRadius()).y).toBeCloseTo(0.5);
    let east: WorldCamera = { x: 0, y: 0, span: SPAN.start };
    for (let i = 0; i < 50; i++) east = panCamera(east, -1, 0);
    expect(project(east, oceanRadius(), 0).x).toBeCloseTo(0.5);
  });

  it("chaque case de l'océan peut être centrée, de près comme à mi-recul", () => {
    const edge = oceanRadius();
    for (const span of [SPAN.start, edge]) {
      for (let x = -edge; x <= edge; x += 7) {
        for (let y = -edge; y <= edge; y += 7) {
          if (x * x + y * y > edge * edge) continue;
          const view = centerCamera({ x: 0, y: 0, span }, { x, y });
          expect(project(view, x, y)).toEqual({ x: 0.5, y: 0.5 });
        }
      }
    }
  });

  it("entre mi-recul et recul complet, la vue s'écarte de moins en moins du centre", () => {
    // 200 cases de recul : la vue s'arrête à 80 cases du centre (40 + une demi-marge de 40).
    const far = centerCamera({ x: 0, y: 0, span: 200 }, { x: oceanRadius(), y: 0 });
    expect(far.x).toBe(80);
    expect(centerCamera({ x: 0, y: 0, span: 2 * oceanRadius() }, { x: 90, y: 0 }).x).toBe(0);
  });

  it("sur un écran en hauteur ou en largeur, une case reste carrée", () => {
    const view: WorldCamera = { x: 0, y: 0, span: 40 };
    // Écran deux fois plus haut que large : 40 cases en largeur, 80 en hauteur.
    expect(project(view, 20, 0, 2).x).toBeCloseTo(1);
    expect(project(view, 0, 40, 2).y).toBeCloseTo(1);
    // Écran deux fois plus large que haut : 40 cases en hauteur, 80 en largeur.
    expect(project(view, 40, 0, 0.5).x).toBeCloseTo(1);
    expect(project(view, 0, 20, 0.5).y).toBeCloseTo(1);
    expect(labelSpot(view, 30, 2)).toEqual(project(view, 0, -30, 2));
  });

  it("de très loin, l'océan entier est centré dans la lame", () => {
    let far: WorldCamera = { x: 100, y: -90, span: SPAN.start };
    for (let i = 0; i < 30; i++) far = zoomCamera(far, 1.6);
    expect(far.span).toBe(SPAN.max);
    expect(far.x).toBeCloseTo(0);
    expect(far.y).toBeCloseTo(0);
  });

  it("la profondeur d'un cercle s'écrit là où il passe le plus près du regard", () => {
    const east: WorldCamera = { x: 100, y: 0, span: 30 };
    expect(labelSpot(east, 98)).toEqual(project(east, 98, 0));
    const centre: WorldCamera = { x: 0, y: 0, span: SPAN.max };
    expect(labelSpot(centre, 50)).toEqual(project(centre, 0, -50));
  });
});

describe("se repérer sur la grande carte", () => {
  it("« Aller à » centre la vue sur la case, sans sortir de l'océan", () => {
    const camera: WorldCamera = { x: 0, y: 0, span: 30 };
    expect(centerCamera(camera, { x: 12, y: -40 })).toEqual({ x: 12, y: -40, span: 30 });
    const edge = centerCamera(camera, { x: 200, y: 0 });
    expect(edge.x).toBeLessThanOrEqual(oceanRadius());
    expect(edge.span).toBe(30);
  });

  it("les graduations tombent sur des multiples du pas, dans la vue seulement", () => {
    const camera: WorldCamera = { x: 0, y: 0, span: 100 };
    const ticks = rulerTicks(camera, 1);
    expect(ticks.step).toBe(20);
    expect(ticks.columns.map((tick) => tick.value)).toEqual([-40, -20, 0, 20, 40]);
    expect(ticks.rows.map((tick) => tick.value)).toEqual([-40, -20, 0, 20, 40]);
    for (const tick of [...ticks.columns, ...ticks.rows]) {
      expect(tick.at).toBeGreaterThan(0.05);
      expect(tick.at).toBeLessThan(0.95);
    }
    expect(ticks.columns.find((tick) => tick.value === 0)?.at).toBeCloseTo(0.5);
  });

  it("de près, les graduations se resserrent ; de loin, elles s'écartent", () => {
    expect(rulerTicks({ x: 0, y: 0, span: SPAN.min }, 1).step).toBe(5);
    expect(rulerTicks({ x: 0, y: 0, span: SPAN.start }, 1).step).toBe(10);
    expect(rulerTicks({ x: 0, y: 0, span: SPAN.max }, 1).step).toBe(50);
  });

  it("une carte sans hauteur ou très écrasée ne fige pas l'écran : peu de graduations", () => {
    for (const aspect of [0, 1 / 1000, 1000, Number.NaN, Number.POSITIVE_INFINITY]) {
      const ticks = rulerTicks({ x: 0, y: 0, span: 100 }, aspect);
      expect(ticks.columns.length + ticks.rows.length).toBeLessThan(60);
    }
  });

  it("sur un écran en hauteur, il y a plus de graduations en hauteur qu'en largeur", () => {
    const ticks = rulerTicks({ x: 0, y: 0, span: 100 }, 2);
    expect(ticks.rows.length).toBeGreaterThan(ticks.columns.length);
  });
});
