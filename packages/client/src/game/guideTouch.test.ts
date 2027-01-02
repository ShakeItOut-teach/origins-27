import { afterEach, expect, it, vi } from "vitest";
import { FakeElement, guideScreen } from "../ui/guideScreen.fixture";
import { newHold } from "./guideHold";
import { STUCK_MS, STUCK_TAPS, nextLock } from "./guideLock";
import { watchTouches } from "./guideTouch";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("un bouton voisin permis répond aussi, sans toucher celui qui est montré (ADR 0289)", () => {
  const { isRefused } = guideScreen();
  const shown = new FakeElement(["button"]);
  const beside = new FakeElement(["button", ".scene"]);
  const aim = { at: "#all", also: ".scene", say: "guide.chests" } as const;
  const held = { ...newHold(), aim, element: shown } as unknown as ReturnType<typeof newHold>;
  const stop = watchTouches({ held, isPaused: () => false, see: () => undefined });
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
  const stop = watchTouches({ held, isPaused: () => false, see: () => undefined });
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
