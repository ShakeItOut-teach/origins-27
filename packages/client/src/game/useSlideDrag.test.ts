import { describe, expect, it } from "vitest";
import { SLIDE_SIZE, SPOTS, nearestSpot } from "./slideLayout";
import type { Movable } from "./slideLayout";
import { DRAG_SLOP, gridPoint, slideDragger } from "./useSlideDrag";
import type { Drag, PointerFacts } from "./useSlideDrag";

/** Une lame de 600 px de côté, posée à 20 px du bord : une case fait 100 px. */
const BOX = { left: 20, top: 40, width: 600, height: 600 } as const;

/** Le centre d'une case de la grille, à l'écran. */
const centre = (col: number, row: number) => ({
  x: BOX.left + ((col + 0.5) * BOX.width) / SLIDE_SIZE,
  y: BOX.top + ((row + 0.5) * BOX.height) / SLIDE_SIZE,
});

const pointer = (x: number, y: number, button = 0): PointerFacts => ({
  button,
  pointerId: 1,
  clientX: x,
  clientY: y,
  currentTarget: {
    setPointerCapture: () => {
      // Un essai : aucun vrai pointeur à capturer.
      throw new Error("no pointer");
    },
  },
});

function harness(enabled = true) {
  const shown: (Drag | null)[] = [];
  const dropped: [Movable, number][] = [];
  const dragger = slideDragger({
    enabled: () => enabled,
    box: () => BOX,
    show: (drag) => shown.push(drag),
    drop: (id, spot) => dropped.push([id, spot]),
  });
  let stopped = 0;
  const click = (id: Movable): number => {
    stopped = 0;
    dragger.bind(id).onClickCapture({
      preventDefault: () => (stopped += 1),
      stopPropagation: () => (stopped += 1),
    });
    return stopped;
  };
  return { dragger, shown, dropped, click };
}

describe("le glisser d'un organite sur la lame (ADR 0134)", () => {
  it("gridPoint : un point de l'écran, en cases depuis le coin de la lame", () => {
    expect(gridPoint(BOX, 20, 40)).toEqual({ col: 0, row: 0 });
    expect(gridPoint(BOX, 620, 640)).toEqual({ col: SLIDE_SIZE, row: SLIDE_SIZE });
    expect(gridPoint(BOX, 170, 290)).toEqual({ col: 1.5, row: 2.5 });
  });

  it("sous le seuil de 6 px, le doigt n'a pas glissé : rien ne bouge, le clic choisit", () => {
    const { dragger, shown, dropped, click } = harness();
    const at = centre(0, 3);
    const handlers = dragger.bind("cilia");
    handlers.onPointerDown(pointer(at.x, at.y));
    handlers.onPointerMove(pointer(at.x + DRAG_SLOP - 1, at.y));
    handlers.onPointerUp(pointer(at.x + DRAG_SLOP - 1, at.y));
    expect(shown.filter((drag) => drag !== null)).toEqual([]);
    expect(dropped).toEqual([]);
    expect(click("cilia")).toBe(0);
  });

  it("au-delà du seuil, l'organite suit le doigt puis s'aimante à la case la plus proche", () => {
    const { dragger, shown, dropped, click } = harness();
    const from = centre(0, 3);
    const to = centre(2, 0);
    const handlers = dragger.bind("cilia");
    handlers.onPointerDown(pointer(from.x, from.y));
    handlers.onPointerMove(pointer(from.x + DRAG_SLOP, from.y));
    // Lâché un peu à côté du centre de la case : il s'y pose quand même.
    handlers.onPointerUp(pointer(to.x + 30, to.y - 20));
    expect(shown[0]).toEqual({ id: "cilia", dx: DRAG_SLOP, dy: 0 });
    expect(shown.at(-1)).toBeNull();
    const spot = SPOTS.findIndex((one) => one.col === 2 && one.row === 0);
    expect(nearestSpot(2.8, 0.3)).toBe(spot);
    expect(dropped).toEqual([["cilia", spot]]);
    // Le clic qui suit le glisser ne choisit rien ; le suivant, si.
    expect(click("cilia")).toBe(2);
    expect(click("cilia")).toBe(0);
  });

  it("hors du mode Arranger, ou d'un autre bouton que le principal, rien ne se glisse", () => {
    for (const [enabled, button] of [
      [false, 0],
      [true, 2],
    ] as const) {
      const { dragger, dropped } = harness(enabled);
      const handlers = dragger.bind("cilia");
      handlers.onPointerDown(pointer(100, 100, button));
      handlers.onPointerMove(pointer(400, 400, button));
      handlers.onPointerUp(pointer(400, 400, button));
      expect(dropped).toEqual([]);
    }
  });

  it("un glisser annulé repose l'organite sans le déplacer", () => {
    const { dragger, shown, dropped } = harness();
    const handlers = dragger.bind("vacuole");
    handlers.onPointerDown(pointer(100, 100));
    handlers.onPointerMove(pointer(300, 300));
    handlers.onPointerCancel();
    handlers.onPointerUp(pointer(300, 300));
    expect(shown.at(-1)).toBeNull();
    expect(dropped).toEqual([]);
  });

  it("un autre organite ne suit pas le doigt posé sur le premier", () => {
    const { dragger, shown } = harness();
    dragger.bind("cilia").onPointerDown(pointer(100, 100));
    dragger.bind("vacuole").onPointerMove(pointer(300, 300));
    expect(shown).toEqual([]);
  });
});
