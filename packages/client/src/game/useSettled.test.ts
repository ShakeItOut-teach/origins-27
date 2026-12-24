import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mountLive } from "./liveHooks.fixture";
import { readTokens } from "./tokenSheet.fixture";
import { useSettled } from "./useSettled";

vi.mock("react", async (original) => {
  const real = await original<Record<string, unknown>>();
  return { ...real, ...(await import("./liveHooks.fixture")).liveHooks(real) };
});
vi.mock("./tokens", () => ({ tokenMs: (name: string) => readTokens().seconds(name) * 1000 }));

const WAIT = readTokens().seconds("--dur-appear") * 1000;

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("la garde contre un double appui (G-55, ADR 0173)", () => {
  it("pas prêt au montage, prêt après --dur-appear, de nouveau pas prêt quand le moment change", () => {
    const held = mountLive(({ moment }: { moment: string }) => useSettled(moment), {
      moment: "a",
    });
    const ready = (): boolean => (held.tree() as () => boolean)();
    expect(ready()).toBe(false);
    vi.advanceTimersByTime(WAIT - 1);
    expect(ready()).toBe(false);
    vi.advanceTimersByTime(1);
    expect(ready()).toBe(true);
    held.set({ moment: "a" });
    expect(ready()).toBe(true);
    held.set({ moment: "b" });
    expect(ready()).toBe(false);
    vi.advanceTimersByTime(WAIT);
    expect(ready()).toBe(true);
    held.unmount();
  });
});
