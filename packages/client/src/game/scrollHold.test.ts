import { describe, expect, it } from "vitest";
import { holdScroll } from "./scrollHold";
import type { Listened } from "./scrollHold";

/** Un bouton d'essai qui garde ses écouteurs. */
function button() {
  const listeners = new Set<(event: TouchEvent) => void>();
  const options: AddEventListenerOptions[] = [];
  const node: Listened = {
    addEventListener: (_type, listener, option) => {
      listeners.add(listener);
      options.push(option);
    },
    removeEventListener: (_type, listener) => {
      listeners.delete(listener);
    },
  };
  const touch = (): number => {
    let stopped = 0;
    const event = { preventDefault: () => (stopped += 1) } as unknown as TouchEvent;
    for (const listener of listeners) listener(event);
    return stopped;
  };
  return { node, listeners, options, touch };
}

describe("le doigt qui glisse un organite soulevé ne fait pas défiler la page (ADR 0150)", () => {
  it("soulevé, le glissement est retenu ; posé, la page défile", () => {
    let lifted = false;
    const { node, touch, options } = button();
    holdScroll(node, () => lifted);
    expect(touch()).toBe(0);
    lifted = true;
    expect(touch()).toBe(1);
    // Le navigateur n'accepte de retenir le défilement que d'un écouteur actif.
    expect(options).toEqual([{ passive: false }]);
  });

  it("l'écouteur s'en va avec le bouton", () => {
    const { node, listeners } = button();
    const remove = holdScroll(node, () => true);
    expect(listeners.size).toBe(1);
    remove();
    expect(listeners.size).toBe(0);
  });
});
