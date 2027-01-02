import { afterEach, expect, it, vi } from "vitest";
import { FakeElement, guideScreen } from "../ui/guideScreen.fixture";
import { newHold } from "./guideHold";
import { STUCK_MS, STUCK_TAPS, nextLock } from "./guideLock";
import { watchTouches } from "./guideTouch";

const stray = vi.fn();
const quiet = { isPaused: () => false, see: () => undefined, stray };

afterEach(() => {
  stray.mockClear();
  vi.unstubAllGlobals();
});

it("un toucher refusé se dit, au doigt comme au clavier, pas un toucher juste (ADR 0289)", () => {
  const { isRefused } = guideScreen();
  const shown = new FakeElement(["button"]);
  const held = { ...newHold(), element: shown } as unknown as ReturnType<typeof newHold>;
  const stop = watchTouches({ held, ...quiet });
  isRefused("click", shown);
  expect(stray).not.toHaveBeenCalled();
  isRefused("click", new FakeElement(["button"]));
  isRefused("keydown", new FakeElement(["button"]), "Enter");
  expect(stray.mock.calls).toEqual(Array(2).fill([{ isWait: false, isLit: true }]));
  stop();
});

it("un bouton voisin permis répond aussi, sans toucher celui qui est montré (ADR 0289)", () => {
  const { isRefused } = guideScreen();
  const shown = new FakeElement(["button"]);
  const beside = new FakeElement(["button", ".scene"]);
  const aim = { at: "#all", also: ".scene", say: "guide.chests" } as const;
  const held = { ...newHold(), aim, element: shown } as unknown as ReturnType<typeof newHold>;
  const stop = watchTouches({ held, ...quiet });
  for (const type of ["pointerdown", "click"]) expect(isRefused(type, beside)).toBe(false);
  expect(isRefused("click", new FakeElement(["button"]))).toBe(true);
  expect(shown.clicks).toBe(0);
  stop();
});

it("toucher ce qui est éclairé compte comme toucher ce qui est montré", () => {
  const { isRefused } = guideScreen();
  const shown = new FakeElement(["button"]);
  const lit = new FakeElement();
  const held = { ...newHold(), lit, element: shown } as unknown as ReturnType<typeof newHold>;
  const stop = watchTouches({ held, ...quiet });
  const look = (now: number) => {
    held.lock = nextLock(held.lock, { key: "chests", now, reachable: true });
  };
  look(0);
  for (let tap = 1; tap <= STUCK_TAPS; tap++) {
    expect(isRefused("click", lit)).toBe(true);
    expect([held.lock.taps, held.lock.strays, shown.clicks]).toEqual([tap, 0, tap]);
  }
  look(STUCK_MS);
  expect(held.lock.free).toBe(true);
  stop();
});
