import { beforeEach, describe, expect, it } from "vitest";
import { takeCrashes } from "./crash";
import { runSurface, surfaceShown } from "./liveView";
import type { LiveState, Surface } from "./liveView";

/**
 * Une planche vivante (PixiJS) peut ne pas démarrer, ou perdre son contexte WebGL : la cellule
 * ne doit jamais disparaître. La planche fixe prend alors sa place (règles F-05, F-14).
 */
function surface(start: (broke: () => void) => Promise<EventTarget>) {
  const log = { stops: 0 };
  const value: Surface = {
    start,
    stop: () => {
      log.stops += 1;
    },
  };
  return { value, log };
}

function watch() {
  const states: LiveState[] = [];
  return { states, onState: (state: LiveState) => states.push(state) };
}

describe("une planche vivante", () => {
  beforeEach(() => {
    takeCrashes();
  });

  it("qui démarre devient vivante", async () => {
    const { value } = surface(() => Promise.resolve(new EventTarget()));
    const { states, onState } = watch();
    runSurface(value, onState);
    await Promise.resolve();
    await Promise.resolve();
    expect(states).toEqual(["live"]);
    expect(takeCrashes()).toEqual([]);
  });

  it("dont l'initialisation rejette montre la planche fixe, et le code est noté", async () => {
    const { value } = surface(() => Promise.reject(new Error("WebGL absent")));
    const { states, onState } = watch();
    runSurface(value, onState);
    await Promise.resolve();
    await Promise.resolve();
    expect(states).toEqual(["still"]);
    expect(takeCrashes()).toEqual(["pixi_init"]);
  });

  it("qui perd son contexte WebGL montre la planche fixe, puis revit quand il revient", async () => {
    const canvas = new EventTarget();
    const { value } = surface(() => Promise.resolve(canvas));
    const { states, onState } = watch();
    runSurface(value, onState);
    await Promise.resolve();
    await Promise.resolve();
    canvas.dispatchEvent(new Event("webglcontextlost"));
    canvas.dispatchEvent(new Event("webglcontextrestored"));
    expect(states).toEqual(["live", "still", "live"]);
    expect(takeCrashes()).toEqual(["webgl_perdu"]);
  });

  it("dont le dessin lève montre la planche fixe", async () => {
    let broke = (): void => undefined;
    const { value } = surface((onBroke) => {
      broke = onBroke;
      return Promise.resolve(new EventTarget());
    });
    const { states, onState } = watch();
    runSurface(value, onState);
    await Promise.resolve();
    await Promise.resolve();
    broke();
    expect(states).toEqual(["live", "still"]);
    expect(takeCrashes()).toEqual(["dessin_casse"]);
  });

  it("retirée, elle s'arrête et n'écoute plus son canevas", async () => {
    const canvas = new EventTarget();
    const { value, log } = surface(() => Promise.resolve(canvas));
    const { states, onState } = watch();
    const remove = runSurface(value, onState);
    await Promise.resolve();
    await Promise.resolve();
    remove();
    canvas.dispatchEvent(new Event("webglcontextlost"));
    expect(log.stops).toBe(1);
    expect(states).toEqual(["live"]);
  });

  it("retirée avant d'avoir démarré, elle s'arrête dès qu'elle démarre, sans rien montrer", async () => {
    const { value, log } = surface(() => Promise.resolve(new EventTarget()));
    const { states, onState } = watch();
    const remove = runSurface(value, onState);
    remove();
    await Promise.resolve();
    await Promise.resolve();
    expect(log.stops).toBe(1);
    expect(states).toEqual([]);
  });

  it("retirée avant un échec de démarrage, elle ne montre rien, mais l'échec est noté", async () => {
    const { value } = surface(() => Promise.reject(new Error("WebGL absent")));
    const { states, onState } = watch();
    const remove = runSurface(value, onState);
    remove();
    await Promise.resolve();
    await Promise.resolve();
    expect(states).toEqual([]);
    expect(takeCrashes()).toEqual(["pixi_init"]);
  });
});

describe("une lame cachée ne dessine rien (F-16)", () => {
  const PARENT = {};
  const sees = (visible: boolean) => () => visible;

  it("placée et visible : elle dessine", () => {
    expect(surfaceShown({ offsetParent: PARENT, checkVisibility: sees(true) })).toBe(true);
  });

  it("retirée (display: none) : elle ne dessine pas", () => {
    expect(surfaceShown({ offsetParent: null, checkVisibility: sees(false) })).toBe(false);
  });

  it("invisible mais placée (visibility: hidden, la cellule d'un autre onglet) : elle ne dessine pas", () => {
    expect(surfaceShown({ offsetParent: PARENT, checkVisibility: sees(false) })).toBe(false);
  });

  it("demande aussi l'invisibilité, pas seulement le retrait", () => {
    const asked: unknown[] = [];
    surfaceShown({
      offsetParent: PARENT,
      checkVisibility: (options) => {
        asked.push(options);
        return true;
      },
    });
    expect(asked).toEqual([{ visibilityProperty: true }]);
  });

  it("navigateur sans checkVisibility : seul le retrait compte", () => {
    expect(surfaceShown({ offsetParent: PARENT })).toBe(true);
    expect(surfaceShown({ offsetParent: null })).toBe(false);
  });
});
