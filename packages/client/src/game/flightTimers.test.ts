import { describe, expect, it } from "vitest";
import { createFlightTimers } from "./flightTimers";
import type { Clock } from "./flightTimers";

/** Une horloge de test : on la fait avancer à la main. */
function testClock(): Clock & { readonly tick: () => void } {
  const due = new Map<number, () => void>();
  let next = 0;
  return {
    set: (run) => {
      next += 1;
      due.set(next, run);
      return next;
    },
    clear: (timer) => {
      due.delete(timer);
    },
    tick: () => {
      for (const [timer, run] of [...due]) {
        due.delete(timer);
        run();
      }
    },
  };
}

describe("les minuteries des grains en vol", () => {
  it("retirent les grains à la fin du vol, puis s'oublient", () => {
    const clock = testClock();
    const timers = createFlightTimers(clock);
    const ended: string[] = [];
    timers.after(1100, () => ended.push("sucre"));
    timers.after(1100, () => ended.push("briques"));
    expect(timers.pending()).toBe(2);
    clock.tick();
    expect(ended).toEqual(["sucre", "briques"]);
    expect(timers.pending()).toBe(0);
  });

  it("ne sonnent plus une fois l'écran fermé", () => {
    const clock = testClock();
    const timers = createFlightTimers(clock);
    const ended: string[] = [];
    timers.after(1100, () => ended.push("sucre"));
    timers.clearAll();
    clock.tick();
    expect(ended).toEqual([]);
    expect(timers.pending()).toBe(0);
  });
});
