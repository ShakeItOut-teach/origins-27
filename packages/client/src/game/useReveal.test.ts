import type * as React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useReveal } from "./useReveal";

const hooks = vi.hoisted(() => ({ scroll: vi.fn() }));
vi.mock("react", async (original) => ({
  ...(await original<typeof React>()),
  useRef: () => ({ current: { scrollIntoView: hooks.scroll } }),
  useEffect: (run: () => void) => {
    run();
  },
}));

beforeEach(() => {
  hooks.scroll.mockClear();
});

describe("ce qu'on déplie vient à l'écran", () => {
  it("fermé, rien ne défile", () => {
    useReveal(false);
    expect(hooks.scroll).not.toHaveBeenCalled();
  });

  it("ouvert, défile juste ce qu'il faut ; « start » le met en haut", () => {
    useReveal(true);
    expect(hooks.scroll).toHaveBeenLastCalledWith({ block: "nearest" });
    useReveal(true, "start");
    expect(hooks.scroll).toHaveBeenLastCalledWith({ block: "start" });
  });
});
