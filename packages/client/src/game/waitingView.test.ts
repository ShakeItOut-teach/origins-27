import { describe, expect, it, vi } from "vitest";
import { showWaiting } from "./waitingView";

const HEIGHT = 700;
const bars = [
  { top: 0, bottom: 93, left: 0, right: 375 },
  { top: 640, bottom: HEIGHT, left: 0, right: 375 },
];
const at = (top: number) => ({
  getBoundingClientRect: () => ({ top, bottom: top + 44, left: 200, right: 360 }),
  scrollIntoView: vi.fn(),
});

describe("ce qui attend se voit en arrivant (ADR 0177)", () => {
  it("plus bas que l'écran ou caché sous une barre : la page y descend", () => {
    for (const top of [900, 620, 60]) {
      const one = at(top);
      expect(showWaiting([one], HEIGHT, bars)).toBe(true);
      expect(one.scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: "center" });
    }
  });

  it("un seul des coffres déjà visible : rien ne bouge", () => {
    const [far, near] = [at(900), at(300)];
    expect(showWaiting([far, near], HEIGHT, bars)).toBe(false);
    expect(far.scrollIntoView).not.toHaveBeenCalled();
  });

  it("rien n'attend : rien ne bouge", () => {
    expect(showWaiting([], HEIGHT, bars)).toBe(false);
  });
});
