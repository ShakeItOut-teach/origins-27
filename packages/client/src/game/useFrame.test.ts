import type * as React from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { mountLive } from "./liveHooks.fixture";
import { useFrame } from "./useFrame";
import type { WorldFrame } from "./worldView";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("./liveHooks.fixture")).liveHooks({ ...real }) };
});

const watching = new Set<() => void>();

beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private readonly tell: () => void) {}
      observe(): void {
        watching.add(this.tell);
      }
      disconnect(): void {
        watching.delete(this.tell);
      }
    },
  );
});

afterEach(() => {
  watching.clear();
  vi.unstubAllGlobals();
});

function view(first?: boolean) {
  const element = { clientWidth: 300, clientHeight: 300 };
  const clip = { current: element as unknown as HTMLElement };
  let frame: WorldFrame = { width: -1, height: -1 };
  const mounted = mountLive(
    ({ shown }: { readonly shown: boolean | undefined }) => {
      frame = useFrame(clip, shown);
      return null;
    },
    { shown: first },
  );
  const resize = (side: number): void => {
    element.clientWidth = side;
    element.clientHeight = side;
    for (const tell of watching) tell();
    mounted.tree();
  };
  return { set: mounted.set, resize, side: () => frame.width };
}

it("une vue cachée n'est pas mesurée ; montrée de nouveau, elle l'est avant l'image", () => {
  const { set, resize, side } = view(true);
  expect(side()).toBe(300);
  set({ shown: false });
  resize(900);
  expect(side()).toBe(300);
  expect(watching.size).toBe(0);
  set({ shown: true });
  expect(side()).toBe(900);
  resize(450);
  expect(side()).toBe(450);
});

it("sans dire si elle est à l'écran, une vue est toujours mesurée ; une taille nulle est refusée", () => {
  const { resize, side } = view();
  resize(420);
  expect(side()).toBe(420);
  resize(0);
  expect(side()).toBe(420);
});
