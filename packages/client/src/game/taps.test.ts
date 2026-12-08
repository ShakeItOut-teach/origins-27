import { describe, expect, it } from "vitest";
import { TAP_BOLD_MS, TAP_IDLE_MS, perMinute, recentTaps } from "./taps";

describe("les touchers dans le gain affiché", () => {
  const taps = [
    { at: 1_000, gained: 2 },
    { at: 3_000, gained: 3 },
  ];

  it("aucun toucher : rien en plus, pas en gras", () => {
    expect(recentTaps([], 5_000)).toEqual({ gained: 0, last: 0, tapping: false });
  });

  it("on touche encore : tout ce qui a été gagné compte, en gras", () => {
    expect(recentTaps(taps, 3_000 + TAP_BOLD_MS - 1)).toEqual({
      gained: 5,
      last: 3_000,
      tapping: true,
    });
  });

  it("plus de deux secondes sans toucher : compté, mais plus en gras", () => {
    expect(recentTaps(taps, 3_000 + TAP_BOLD_MS)).toEqual({
      gained: 5,
      last: 3_000,
      tapping: false,
    });
  });

  it("dix secondes sans toucher : on repart de zéro", () => {
    expect(recentTaps(taps, 3_000 + TAP_IDLE_MS + 1).gained).toBe(0);
    expect(recentTaps(taps, 3_000 + TAP_IDLE_MS).gained).toBe(5);
  });

  it("le gain par minute : la production, plus les touchers", () => {
    expect(perMinute(0.001, 0)).toBe(60);
    expect(perMinute(0.001, 5)).toBe(65);
    expect(perMinute(-0.001, 30)).toBe(-30);
  });
});
