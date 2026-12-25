import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mountLive } from "./liveHooks.fixture";
import { readTokens } from "./tokenSheet.fixture";
import { useGiven } from "./useGiven";

const stretch = vi.hoisted(() => ({ times: 1 }));
vi.mock("react", async (original) => {
  const real = await original<Record<string, unknown>>();
  return { ...real, ...(await import("./liveHooks.fixture")).liveHooks(real) };
});
vi.mock("./tokens", () => ({
  tokenMs: (name: string) => readTokens().seconds(name) * 1000 * stretch.times,
}));

const READ = readTokens().seconds("--dur-read") * 1000;
const GIFT = {
  tech: "network",
  count: 5,
  credits: 300,
  research: 300,
  paid: { sugar: 500, bricks: 300, proteins: 0 },
} as const;

function mounted() {
  const live = mountLive(() => useGiven(), null);
  const now = () => live.tree() as ReturnType<typeof useGiven>;
  return {
    now,
    pass: (ms: number): void => {
      vi.advanceTimersByTime(ms);
      now();
    },
    close: live.unmount,
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  stretch.times = 1;
});
afterEach(() => {
  vi.useRealTimers();
});

describe("ce qui vient de bouger, juste après un don (ADR 0203)", () => {
  it("rien avant le premier don, puis le don, tel quel", () => {
    const page = mounted();
    expect(page.now()).toMatchObject({ given: null, fresh: false });
    page.now().show(GIFT);
    expect(page.now()).toMatchObject({ given: GIFT, fresh: true });
    page.close();
  });

  it.each([1, 3])("ce qui vient de bouger s'efface après --dur-read (jeton × %i)", (times) => {
    stretch.times = times;
    const page = mounted();
    page.now().show(GIFT);
    page.now();
    page.pass(READ * times - 1);
    expect(page.now().fresh).toBe(true);
    page.pass(1);
    expect(page.now().fresh).toBe(false);
    expect(page.now().given).toMatchObject(GIFT);
    page.close();
  });

  it("un second don change la clé et relance le délai", () => {
    const page = mounted();
    page.now().show(GIFT);
    const first = page.now().given?.key;
    page.pass(READ - 100);
    page.now().show({ ...GIFT, count: 1 });
    expect(page.now().given?.key).not.toBe(first);
    page.pass(READ - 1);
    expect(page.now()).toMatchObject({ fresh: true, given: { count: 1 } });
    page.pass(1);
    expect(page.now().fresh).toBe(false);
    page.close();
  });

  it("la page quittée ne laisse aucune minuterie", () => {
    const page = mounted();
    page.now().show(GIFT);
    page.now();
    expect(vi.getTimerCount()).toBe(1);
    page.close();
    expect(vi.getTimerCount()).toBe(0);
  });
});
