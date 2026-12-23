import { afterEach, describe, expect, it, vi } from "vitest";
import { tokenMs } from "./tokens";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("une durée des jetons, en millisecondes (G-50)", () => {
  it.each([
    ["0.3s", 300],
    [" 6s", 6000],
    ["", 0],
  ])("« %s » donne %i", (written, ms) => {
    vi.stubGlobal("document", { documentElement: {} });
    vi.stubGlobal("getComputedStyle", () => ({ getPropertyValue: () => written }));
    expect(tokenMs("--dur-appear")).toBe(ms);
  });
});
