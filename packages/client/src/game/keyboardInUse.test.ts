import { afterEach, describe, expect, it, vi } from "vitest";
import { startsAtKeyboard, watchKeyboard } from "./keyboardInUse";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("la page sait si le joueur se sert du clavier", () => {
  it("avant tout geste, il s'en sert peut-être, sauf au doigt", () => {
    expect(startsAtKeyboard()).toBe(false);
    for (const coarse of [true, false]) {
      vi.stubGlobal("matchMedia", (query: string) => ({
        matches: coarse && query === "(pointer: coarse)",
      }));
      expect(startsAtKeyboard()).toBe(!coarse);
    }
  });

  it("une touche le dit tout de suite, le doigt ou la souris dit le contraire", () => {
    const page = new EventTarget();
    const told: boolean[] = [];
    watchKeyboard(page, (inUse) => told.push(inUse));
    expect(told).toEqual([]);
    for (const type of ["keydown", "pointerdown", "keydown"]) page.dispatchEvent(new Event(type));
    expect(told).toEqual([true, false, true]);
  });

  it("l'écran parti, plus rien n'écoute (F-16)", () => {
    const page = new EventTarget();
    const told: boolean[] = [];
    watchKeyboard(page, (inUse) => told.push(inUse))();
    for (const type of ["keydown", "pointerdown"]) page.dispatchEvent(new Event(type));
    expect(told).toEqual([]);
  });
});
