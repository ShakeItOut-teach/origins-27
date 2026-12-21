import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Wait } from "./pressHold";
import { useBrowserWait } from "./useBrowserWait";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** L'attente que rend le crochet, lue dans un rendu. */
function waitOf(): Wait {
  const seen: { wait: Wait | null } = { wait: null };
  const Probe = () => {
    seen.wait = useBrowserWait();
    return null;
  };
  renderToStaticMarkup(createElement(Probe));
  if (seen.wait === null) throw new Error("le crochet n'a rien rendu");
  return seen.wait;
}

describe("l'attente du navigateur pour un crochet (règle F-16)", () => {
  it("attend, puis appelle ; annulée, elle n'appelle rien", () => {
    vi.useFakeTimers();
    vi.stubGlobal("window", { setTimeout, clearTimeout });
    const wait = waitOf();
    let called = 0;
    wait(450, () => (called += 1));
    vi.advanceTimersByTime(449);
    expect(called).toBe(0);
    vi.advanceTimersByTime(1);
    expect(called).toBe(1);
    const cancel = wait(450, () => (called += 1));
    cancel();
    vi.advanceTimersByTime(1000);
    expect(called).toBe(1);
  });
});
