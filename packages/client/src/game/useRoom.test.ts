import type * as React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { mountLive } from "./liveHooks.fixture";
import { useRoom } from "./useRoom";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("./liveHooks.fixture")).liveHooks({ ...real }) };
});

afterEach(() => {
  vi.unstubAllGlobals();
});

it("la place suit la hauteur entière, espaces du bord compris (ADR 0269)", () => {
  const written = new Map<string, string>();
  const style = {
    setProperty: (name: string, value: string) => written.set(name, value),
    removeProperty: (name: string) => written.delete(name),
  };
  let grow = (): void => undefined;
  const observe = vi.fn();
  vi.stubGlobal("document", { documentElement: { style } });
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(run: () => void) {
        grow = run;
      }
      observe = observe;
      disconnect = vi.fn();
    },
  );
  const node = { offsetHeight: 128 };
  const bar = { current: node as unknown as HTMLElement };
  const live = mountLive(() => {
    useRoom(bar, "--counters-room");
    return null;
  }, {});
  expect(observe).toHaveBeenCalledWith(node, { box: "border-box" });
  expect(written.get("--counters-room")).toBe("128px");
  node.offsetHeight = 144;
  grow();
  expect(written.get("--counters-room")).toBe("144px");
  live.unmount();
  expect(written.has("--counters-room")).toBe(false);
});
