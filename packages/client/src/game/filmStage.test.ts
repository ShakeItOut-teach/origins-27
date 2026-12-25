import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { filmFits, filmStage } from "./filmStage";

type Listener = () => void;

function browser({ readyState, idle }: { readyState: string; idle: boolean }) {
  const listeners = new Map<string, Listener>();
  const resting: { run: Listener | null; timeout: number | undefined; cancelled: number[] } = {
    run: null,
    timeout: undefined,
    cancelled: [],
  };
  const rest = {
    requestIdleCallback(run: Listener, options: { timeout: number }) {
      resting.run = run;
      resting.timeout = options.timeout;
      return 7;
    },
    cancelIdleCallback: (id: number) => {
      resting.cancelled.push(id);
    },
  };
  vi.stubGlobal("document", { readyState });
  vi.stubGlobal("window", {
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    addEventListener: (type: string, listener: Listener) => listeners.set(type, listener),
    removeEventListener: (type: string) => listeners.delete(type),
    ...(idle ? rest : {}),
  });
  return { listeners, resting };
}

const stage = () => filmStage(() => undefined);

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("le film attend le repos de la page (ADR 0184)", () => {
  it("page déjà chargée : il part au repos du navigateur, en 1,5 s au plus, et s'annule", () => {
    const { resting } = browser({ readyState: "complete", idle: true });
    const run = vi.fn();
    const leave = stage().whenCalm(run);
    expect([resting.timeout, run.mock.calls.length]).toEqual([1500, 0]);
    resting.run?.();
    expect(run).toHaveBeenCalledTimes(1);
    leave();
    expect(resting.cancelled).toEqual([7]);
  });

  it("sans requestIdleCallback, le film est demandé 300 ms après le chargement", () => {
    browser({ readyState: "complete", idle: false });
    const run = vi.fn();
    stage().whenCalm(run);
    vi.advanceTimersByTime(299);
    expect(run).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(run).toHaveBeenCalledTimes(1);
    stage().whenCalm(run)();
    vi.advanceTimersByTime(1000);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("page en cours de chargement : rien avant load", () => {
    const { listeners } = browser({ readyState: "interactive", idle: false });
    const run = vi.fn();
    stage().whenCalm(run);
    vi.advanceTimersByTime(5000);
    expect(run).not.toHaveBeenCalled();
    listeners.get("load")?.();
    vi.advanceTimersByTime(300);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("quittée avant load, plus rien n'écoute ; entre load et le repos, rien n'est appelé", () => {
    const { listeners } = browser({ readyState: "loading", idle: false });
    const run = vi.fn();
    stage().whenCalm(run)();
    expect(listeners.size).toBe(0);
    const leave = stage().whenCalm(run);
    listeners.get("load")?.();
    leave();
    vi.advanceTimersByTime(1000);
    expect(run).not.toHaveBeenCalled();
  });
});

describe("ce que le film écoute du navigateur", () => {
  it("bat chaque seconde, et s'arrête", () => {
    browser({ readyState: "complete", idle: true });
    const run = vi.fn();
    const leave = stage().everySecond(run);
    vi.advanceTimersByTime(3000);
    expect(run).toHaveBeenCalledTimes(3);
    leave();
    vi.advanceTimersByTime(3000);
    expect(run).toHaveBeenCalledTimes(3);
  });

  it("ne réagit qu'au passage à « réduire les animations »", () => {
    browser({ readyState: "complete", idle: true });
    let change: (event: { matches: boolean }) => void = () => undefined;
    vi.stubGlobal("matchMedia", () => ({
      matches: false,
      addEventListener: (_: string, listener: typeof change) => {
        change = listener;
      },
      removeEventListener: () => undefined,
    }));
    const run = vi.fn();
    stage().onLessMotion(run);
    change({ matches: false });
    expect(run).not.toHaveBeenCalled();
    change({ matches: true });
    expect(run).toHaveBeenCalledTimes(1);
  });
});

describe("le film convient-il à cet appareil ?", () => {
  const fits = (navigator: object, matches = false): boolean => {
    vi.stubGlobal("navigator", navigator);
    vi.stubGlobal("matchMedia", () => ({ matches }));
    return filmFits();
  };

  it("non avec les données économisées, en 3g, ou avec moins d'animations", () => {
    expect(fits({ connection: { saveData: true } })).toBe(false);
    expect(fits({ connection: { effectiveType: "3g" } })).toBe(false);
    expect(fits({}, true)).toBe(false);
  });

  it("oui quand le navigateur ne dit rien de son réseau", () => {
    expect(fits({})).toBe(true);
  });
});
