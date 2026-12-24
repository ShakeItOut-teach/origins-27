import type * as React from "react";
import type { RefObject } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mountLive } from "./liveHooks.fixture";
import { FIXED_BARS, screenRoom } from "./tutorialReveal";
import type { Span } from "./tutorialReveal";
import { showWaiting, useWaitingView } from "./waitingView";
import type { WaitingView } from "./waitingView";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("./liveHooks.fixture")).liveHooks({ ...real }) };
});

const HEIGHT = 700;
const bars = [
  { top: 0, bottom: 93, left: 0, right: 375 },
  { top: 640, bottom: HEIGHT, left: 0, right: 375 },
];
const screen = (box: Span) => screenRoom(HEIGHT, bars, box);
const at = (top: number) => ({
  getBoundingClientRect: () => ({ top, bottom: top + 44, left: 200, right: 360 }),
  scrollIntoView: vi.fn(),
});

describe("ce qui attend se voit en arrivant (ADR 0177)", () => {
  it("plus bas que l'écran ou caché sous une barre : la page y descend", () => {
    for (const top of [900, 620, 60]) {
      const one = at(top);
      expect(showWaiting([one], screen)).toBe(true);
      expect(one.scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: "center" });
    }
  });

  it("un seul des coffres déjà visible : rien ne bouge", () => {
    const [far, near] = [at(900), at(300)];
    expect(showWaiting([far, near], screen)).toBe(false);
    expect(far.scrollIntoView).not.toHaveBeenCalled();
  });

  it("rien n'attend : rien ne bouge", () => {
    expect(showWaiting([], screen)).toBe(false);
  });
});

describe("la page des coffres branchée sur l'écran (ADR 0177)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function page(...first: readonly ReturnType<typeof at>[]) {
    const scrollTo = vi.fn();
    vi.stubGlobal("window", { innerHeight: HEIGHT, scrollTo });
    vi.stubGlobal("document", {
      querySelectorAll: (selector: string) =>
        selector === FIXED_BARS ? bars.map((bar) => ({ getBoundingClientRect: () => bar })) : [],
    });
    const box = { waits: first };
    const root = { querySelectorAll: () => box.waits };
    const ref = { current: root } as unknown as RefObject<HTMLElement | null>;
    const live = mountLive(useWaitingView, ref);
    const view = (): WaitingView => live.tree() as WaitingView;
    return { box, root, scrollTo, view };
  }

  it("à l'arrivée, elle descend une fois vers ce qui attend", () => {
    const one = at(900);
    const { view, scrollTo } = page(one);
    view();
    expect(one.scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("à la fermeture de la scène, elle descend vers ce qui attend encore", () => {
    const { box, view } = page(at(300));
    const next = at(900);
    box.waits = [next];
    view().closed("waiting");
    view();
    expect(next.scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it("« Voir mes héros » remonte en haut, et le focus va à la page", () => {
    const one = at(300);
    const { root, scrollTo, view } = page(one);
    const held = view();
    held.closed("top");
    expect(held.focusBack()).toBe(root);
    view();
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith(0, 0);
    expect(one.scrollIntoView).not.toHaveBeenCalled();
    expect(view().focusBack()).toBe(one);
  });

  it("le focus revient sur un point déjà à l'écran", () => {
    const [far, near] = [at(900), at(300)];
    expect(page(far, near).view().focusBack()).toBe(near);
  });

  it("le focus revient sur le premier point quand aucun n'est à l'écran, sur la page quand rien n'attend", () => {
    const [far, further] = [at(900), at(1200)];
    expect(page(far, further).view().focusBack()).toBe(far);
    const { root, view } = page();
    expect(view().focusBack()).toBe(root);
  });
});
