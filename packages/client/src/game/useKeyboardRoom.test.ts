import type * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useKeyboardRoom } from "./useKeyboardRoom";

const hooks = vi.hoisted(() => ({ room: 0, stop: undefined as (() => void) | undefined }));
vi.mock("react", async (original) => ({
  ...(await original<typeof React>()),
  useState: () => [hooks.room, (next: number) => (hooks.room = next)],
  useEffect: (run: () => (() => void) | undefined) => {
    hooks.stop = run();
  },
}));

class View extends EventTarget {
  height = 667;
  offsetTop = 0;
  scale = 1;
}

afterEach(() => {
  vi.unstubAllGlobals();
  hooks.room = 0;
});

describe("la place du clavier, suivie sur l'appareil", () => {
  it("la place du clavier suit `visualViewport` et cesse d'écouter au démontage", () => {
    const view = new View();
    vi.stubGlobal("window", { innerHeight: 667, visualViewport: view });
    expect(useKeyboardRoom()).toBe(0);
    view.height = 377;
    view.dispatchEvent(new Event("resize"));
    expect(hooks.room).toBe(290);
    view.offsetTop = 200;
    view.dispatchEvent(new Event("scroll"));
    expect(hooks.room).toBe(90);
    hooks.stop?.();
    view.offsetTop = 0;
    view.dispatchEvent(new Event("resize"));
    view.dispatchEvent(new Event("scroll"));
    expect(hooks.room).toBe(90);
  });

  it("sans `visualViewport`, rien ne casse", () => {
    vi.stubGlobal("window", { innerHeight: 667, visualViewport: null });
    expect(useKeyboardRoom()).toBe(0);
  });
});
