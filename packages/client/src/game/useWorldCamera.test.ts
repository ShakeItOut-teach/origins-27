import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CameraMover, mapFingers } from "./useWorldCamera";
import type { FingerFacts } from "./useWorldCamera";
import { cellSize, unproject } from "./worldView";
import type { WorldCamera } from "./worldView";

const FRAME = { width: 375, height: 500 };
const START: WorldCamera = { x: 0, y: 0, span: 15 };
const CELL = cellSize(START, FRAME);

let images: ((at: number) => void)[] = [];
let written = "0.26s";
let still = false;

const image = (at: number): void => {
  const now = images;
  images = [];
  for (const draw of now) draw(at);
};

beforeEach(() => {
  images = [];
  written = "0.26s";
  still = false;
  vi.useFakeTimers();
  vi.stubGlobal("document", { documentElement: {} });
  vi.stubGlobal("getComputedStyle", () => ({ getPropertyValue: () => written }));
  vi.stubGlobal("matchMedia", () => ({ matches: still }));
  vi.stubGlobal("performance", { now: () => 0 });
  vi.stubGlobal("requestAnimationFrame", (draw: (at: number) => void) => images.push(draw));
  vi.stubGlobal("cancelAnimationFrame", (id: number) => {
    images = images.map((draw, index) => (index === id - 1 ? () => undefined : draw));
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function hand() {
  const mover = new CameraMover(START, () => undefined);
  mover.frame = FRAME;
  const handlers = mapFingers(mover, () => ({ left: 0, top: 0 }));
  const at = (x: number, y: number, pointerId = 1, buttons = 1): FingerFacts => ({
    pointerId,
    buttons,
    clientX: x,
    clientY: y,
    currentTarget: { hasPointerCapture: () => false, setPointerCapture: () => undefined },
  });
  const opened: string[] = [];
  const click = (detail: number): void => {
    const stop = vi.fn();
    handlers.onClickCapture({ detail, stopPropagation: stop });
    if (stop.mock.calls.length === 0) opened.push(detail === 0 ? "clavier" : "doigt");
  };
  return { mover, handlers, at, click, opened };
}

describe("les doigts sur l'océan", () => {
  it("moins de six points : un toucher ; au-delà, un glissement qui suit le doigt", () => {
    const { mover, handlers, at, click, opened } = hand();
    handlers.onPointerDown(at(100, 100));
    handlers.onPointerMove(at(104, 103));
    expect(mover.camera).toEqual(START);
    handlers.onPointerUp(at(104, 103));
    click(1);
    expect(opened).toEqual(["doigt"]);
    handlers.onPointerDown(at(100, 100));
    handlers.onPointerMove(at(150, 100));
    expect(mover.camera.x).toBeCloseTo(-50 / CELL);
    expect(mover.camera.span).toBe(START.span);
  });

  it("après un glissement, Entrée ouvre encore ; le clic du glissement n'ouvre rien", () => {
    const { handlers, at, click, opened } = hand();
    const drag = (): void => {
      handlers.onPointerDown(at(100, 100));
      handlers.onPointerMove(at(160, 100));
      handlers.onPointerUp(at(160, 100));
    };
    drag();
    click(0);
    expect(opened).toEqual(["clavier"]);
    click(1);
    expect(opened).toEqual(["clavier"]);
    click(1);
    expect(opened).toEqual(["clavier", "doigt"]);
    drag();
    handlers.onPointerDown(at(100, 100));
    handlers.onPointerUp(at(100, 100));
    click(1);
    expect(opened).toEqual(["clavier", "doigt", "doigt"]);
  });

  it("un appui relâché hors de la carte est oublié", () => {
    const { mover, handlers, at } = hand();
    handlers.onPointerDown(at(100, 100));
    handlers.onPointerMove(at(150, 100, 1, 0));
    handlers.onPointerMove(at(200, 100, 1, 1));
    expect(mover.camera).toEqual(START);
  });

  it("deux doigts grossissent autour de leur milieu", () => {
    const { mover, handlers, at } = hand();
    const middle = { x: 150, y: 200 };
    const held = unproject(START, FRAME, middle);
    handlers.onPointerDown(at(130, 200, 1));
    handlers.onPointerDown(at(170, 200, 2));
    handlers.onPointerMove(at(125, 200, 1));
    handlers.onPointerMove(at(175, 200, 2));
    expect(mover.camera.span).toBeCloseTo((START.span * 40) / 50);
    const now = unproject(mover.camera, FRAME, middle);
    expect(now.x).toBeCloseTo(held.x);
    expect(now.y).toBeCloseTo(held.y);
  });
});

describe("le trajet de la carte vers un point", () => {
  const THERE: WorldCamera = { x: 10, y: -10, span: 15 };

  it("il avance image par image, et un appui l'arrête où il est", () => {
    const { mover, handlers, at } = hand();
    mover.glideTo(THERE);
    image(130);
    const half = mover.camera;
    expect(half.x).toBeGreaterThan(0);
    expect(half.x).toBeLessThan(THERE.x);
    handlers.onPointerDown(at(10, 10));
    image(260);
    image(300);
    expect(mover.camera).toBe(half);
  });

  it("il arrive à la case demandée", () => {
    const { mover } = hand();
    mover.glideTo(THERE);
    image(130);
    image(260);
    expect(mover.camera).toBe(THERE);
  });

  it("en route, son but est l'arrivée ; arrêtée ou arrivée, c'est là où elle est", () => {
    const { mover } = hand();
    expect(mover.goal()).toBe(START);
    mover.glideTo(THERE);
    image(130);
    expect(mover.goal()).toBe(THERE);
    mover.halt();
    expect(mover.goal()).toBe(mover.camera);
    expect(mover.goal()).not.toBe(THERE);
  });

  it("« réduire les animations », ou une durée absente, va droit au but", () => {
    const { mover } = hand();
    still = true;
    mover.glideTo(THERE);
    expect(mover.camera).toBe(THERE);
    still = false;
    written = "";
    mover.glideTo(START);
    expect(mover.camera).toBe(START);
  });
});
