import { describe, expect, it, vi } from "vitest";
import { createBackKey } from "./backKey";
import { leaveHeldPage } from "./backMark";

function phone() {
  const listeners = new Set<() => void>();
  const waiting: (() => void)[] = [];
  const states: unknown[] = [null];
  const pop = (): void => {
    states.pop();
    for (const listener of [...listeners]) listener();
  };
  const history = {
    get state() {
      return states.at(-1);
    },
    pushState: (state: unknown) => states.push(state),
    back: pop,
  };
  const hold = createBackKey(
    {
      history,
      addEventListener: (_, listener) => listeners.add(listener),
      removeEventListener: (_, listener) => listeners.delete(listener),
    },
    (run) => waiting.push(run),
  );
  return {
    ...{ hold, pop, history },
    later: () => {
      for (const run of waiting.splice(0)) run();
    },
    entries: () => states.length,
    heard: () => listeners.size,
  };
}

describe("la touche retour du téléphone, pendant l'écriture", () => {
  it("retour annule l'écriture et laisse la page là", () => {
    const { hold, pop, later, entries, heard } = phone();
    const back = vi.fn();
    const release = hold(back);
    expect(entries()).toBe(2);
    pop();
    expect(back).toHaveBeenCalledOnce();
    release();
    later();
    expect([entries(), heard()]).toEqual([1, 0]);
  });

  it("fermée autrement, l'écriture ne laisse pas un retour de trop", () => {
    const { hold, later, entries, heard } = phone();
    const back = vi.fn();
    hold(back)();
    later();
    expect(back).not.toHaveBeenCalled();
    expect([entries(), heard()]).toEqual([1, 0]);
  });

  it("rechargée pendant l'écriture, la page ne garde pas un retour de trop", () => {
    const { hold, history, entries } = phone();
    hold(vi.fn());
    leaveHeldPage(history);
    expect(entries()).toBe(1);
    leaveHeldPage(history);
    expect(entries()).toBe(1);
  });

  it("rouverte aussitôt, elle garde la même page et n'est pas annulée", () => {
    const { hold, pop, later, entries } = phone();
    const [first, second] = [vi.fn(), vi.fn()];
    const release = hold(first);
    release();
    hold(second);
    later();
    expect(entries()).toBe(2);
    pop();
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledOnce();
  });
});
