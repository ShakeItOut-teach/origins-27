import { describe, expect, it } from "vitest";
import { HOLD_MS } from "./pressHold";
import type { Wait } from "./pressHold";
import { SLIDE_SIZE, SPOTS, nearestSpot } from "./slideLayout";
import type { Movable } from "./slideLayout";
import { gridPoint, slideDragger } from "./useSlideDrag";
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

/** Une horloge d'essai : le temps n'avance que quand on le dit. */
function fakeClock() {
  let now = 0;
  const pending: { at: number; then: () => void; live: boolean }[] = [];
  const wait: Wait = (ms, then) => {
    const one = { at: now + ms, then, live: true };
    pending.push(one);
    return () => {
      one.live = false;
    };
  };
  const pass = (ms: number): void => {
    now += ms;
    for (const one of pending) {
      if (one.live && one.at <= now) {
        one.live = false;
        one.then();
      }
    }
  };
  return { wait, pass };
}

function harness(enabled = true) {
  const shown: (Drag | null)[] = [];
  const dropped: [Movable, number][] = [];
  const lifted: Movable[] = [];
  const clock = fakeClock();
  const dragger = slideDragger({
    enabled: () => enabled,
    box: () => BOX,
    show: (drag) => shown.push(drag),
    drop: (id, spot) => dropped.push([id, spot]),
    wait: clock.wait,
    lifted: (id) => lifted.push(id),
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
  return { dragger, shown, dropped, lifted, click, pass: clock.pass };
}

describe("soulever un organite d'un appui long, puis le glisser (ADR 0150)", () => {
  it("gridPoint : un point de l'écran, en cases depuis le coin de la lame", () => {
    expect(gridPoint(BOX, 20, 40)).toEqual({ col: 0, row: 0 });
    expect(gridPoint(BOX, 620, 640)).toEqual({ col: SLIDE_SIZE, row: SLIDE_SIZE });
    expect(gridPoint(BOX, 170, 290)).toEqual({ col: 1.5, row: 2.5 });
  });

  it("un doigt levé avant la fin de l'appui reste un toucher : rien ne se soulève, le clic ouvre", () => {
    const { dragger, shown, dropped, lifted, click, pass } = harness();
    const at = centre(0, 3);
    const handlers = dragger.bind("cilia");
    handlers.onPointerDown(pointer(at.x, at.y));
    pass(HOLD_MS - 1);
    handlers.onPointerUp(pointer(at.x, at.y));
    pass(HOLD_MS);
    expect(lifted).toEqual([]);
    expect(shown.filter((drag) => drag !== null)).toEqual([]);
    expect(dropped).toEqual([]);
    expect(click("cilia")).toBe(0);
    expect(dragger.lifting()).toBe(false);
  });

  it("au bout de l'appui, l'organite se soulève ; seulement alors le doigt ne fait plus défiler", () => {
    const { dragger, shown, lifted, pass } = harness();
    const at = centre(0, 3);
    dragger.bind("cilia").onPointerDown(pointer(at.x, at.y));
    pass(HOLD_MS - 1);
    expect(lifted).toEqual([]);
    expect(dragger.lifting()).toBe(false);
    pass(1);
    expect(lifted).toEqual(["cilia"]);
    expect(shown).toEqual([{ id: "cilia", dx: 0, dy: 0 }]);
    expect(dragger.lifting()).toBe(true);
  });

  it("un doigt qui bouge avant la fin de l'appui fait défiler : rien ne se soulève ni ne se pose", () => {
    const { dragger, shown, dropped, lifted, click, pass } = harness();
    const from = centre(0, 3);
    const handlers = dragger.bind("cilia");
    handlers.onPointerDown(pointer(from.x, from.y));
    pass(HOLD_MS / 2);
    handlers.onPointerMove(pointer(from.x, from.y + 40));
    pass(HOLD_MS);
    // Le navigateur reprend le geste pour défiler.
    handlers.onPointerCancel();
    expect(lifted).toEqual([]);
    expect(shown.filter((drag) => drag !== null)).toEqual([]);
    expect(dropped).toEqual([]);
    expect(dragger.lifting()).toBe(false);
    expect(click("cilia")).toBe(0);
  });

  it("un doigt qui tremble à peine reste un appui long", () => {
    const { dragger, lifted, pass } = harness();
    const handlers = dragger.bind("cilia");
    handlers.onPointerDown(pointer(100, 100));
    handlers.onPointerMove(pointer(104, 103));
    pass(HOLD_MS);
    expect(lifted).toEqual(["cilia"]);
  });

  it("soulevé, il suit le doigt puis s'aimante à la case la plus proche ; le clic qui suit n'ouvre rien", () => {
    const { dragger, shown, dropped, click, pass } = harness();
    const from = centre(0, 3);
    const to = centre(2, 0);
    const handlers = dragger.bind("cilia");
    handlers.onPointerDown(pointer(from.x, from.y));
    pass(HOLD_MS);
    handlers.onPointerMove(pointer(from.x + 30, from.y - 10));
    // Lâché un peu à côté du centre de la case : il s'y pose quand même.
    handlers.onPointerUp(pointer(to.x + 30, to.y - 20));
    expect(shown[1]).toEqual({ id: "cilia", dx: 30, dy: -10 });
    expect(shown.at(-1)).toBeNull();
    const spot = SPOTS.findIndex((one) => one.col === 2 && one.row === 0);
    expect(nearestSpot(2.8, 0.3)).toBe(spot);
    expect(dropped).toEqual([["cilia", spot]]);
    expect(dragger.lifting()).toBe(false);
    // Le clic qui suit le glisser n'ouvre rien ; le suivant, si.
    expect(click("cilia")).toBe(2);
    expect(click("cilia")).toBe(0);
  });

  it("un appui long jamais suivi d'un clic n'avale pas le toucher suivant", () => {
    const { dragger, click, pass } = harness();
    const handlers = dragger.bind("cilia");
    handlers.onPointerDown(pointer(100, 100));
    pass(HOLD_MS);
    handlers.onPointerCancel();
    // Un nouveau toucher, court : il ouvre.
    handlers.onPointerDown(pointer(100, 100));
    handlers.onPointerUp(pointer(100, 100));
    expect(click("cilia")).toBe(0);
  });

  it("avant son palier, ou d'un autre bouton que le principal, rien ne se soulève", () => {
    for (const [enabled, button] of [
      [false, 0],
      [true, 2],
    ] as const) {
      const { dragger, dropped, lifted, pass } = harness(enabled);
      const handlers = dragger.bind("cilia");
      handlers.onPointerDown(pointer(100, 100, button));
      pass(HOLD_MS);
      handlers.onPointerMove(pointer(400, 400, button));
      handlers.onPointerUp(pointer(400, 400, button));
      expect(lifted).toEqual([]);
      expect(dropped).toEqual([]);
    }
  });

  it("un glisser repris par le navigateur repose l'organite sans le déplacer", () => {
    const { dragger, shown, dropped, pass } = harness();
    const handlers = dragger.bind("vacuole");
    handlers.onPointerDown(pointer(100, 100));
    pass(HOLD_MS);
    handlers.onPointerMove(pointer(300, 300));
    handlers.onPointerCancel();
    handlers.onPointerUp(pointer(300, 300));
    expect(shown.at(-1)).toBeNull();
    expect(dropped).toEqual([]);
  });

  it("un autre organite ne suit pas le doigt posé sur le premier", () => {
    const { dragger, shown, pass } = harness();
    dragger.bind("cilia").onPointerDown(pointer(100, 100));
    pass(HOLD_MS);
    dragger.bind("vacuole").onPointerMove(pointer(300, 300));
    expect(shown).toEqual([{ id: "cilia", dx: 0, dy: 0 }]);
  });

  it("le menu du navigateur ne s'ouvre pas sur un organite", () => {
    const { dragger } = harness();
    let prevented = 0;
    dragger.bind("cilia").onContextMenu({
      preventDefault: () => (prevented += 1),
      stopPropagation: () => undefined,
    });
    expect(prevented).toBe(1);
  });
});
