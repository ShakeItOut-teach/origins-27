import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { refocus } from "./refocus";

class Focusable {
  focused = 0;
  focus(): void {
    this.focused += 1;
  }
}

describe("le focus rendu à la page (F-11, F-12)", () => {
  const frames: (() => void)[] = [];
  const page = { modal: false, target: null as Focusable | null };
  const paint = (times: number): void => {
    for (let n = 0; n < times; n++) frames.shift()?.();
  };

  beforeEach(() => {
    frames.length = 0;
    page.modal = false;
    page.target = null;
    vi.stubGlobal("HTMLElement", Focusable);
    vi.stubGlobal("requestAnimationFrame", (run: () => void) => frames.push(run));
    vi.stubGlobal("document", {
      querySelector: (selector: string) =>
        selector === '[aria-modal="true"]' ? (page.modal ? new Focusable() : null) : page.target,
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("une fenêtre modale garde le focus ; fermée, il va à l'élément attendu", () => {
    const target = new Focusable();
    const anchor = new Focusable();
    page.modal = true;
    page.target = target;
    refocus(".cible");
    refocus(anchor as unknown as HTMLElement);
    paint(500);
    expect([target.focused, anchor.focused]).toEqual([0, 0]);
    page.modal = false;
    paint(2);
    expect([target.focused, anchor.focused]).toEqual([1, 1]);
    expect(frames).toEqual([]);
  });

  it("un élément qui n'arrive jamais : l'attente finit seule", () => {
    refocus(".cible");
    paint(500);
    expect(frames).toEqual([]);
  });
});
