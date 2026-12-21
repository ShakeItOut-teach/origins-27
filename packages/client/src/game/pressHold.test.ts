import { describe, expect, it } from "vitest";
import { HOLD_MS, pressHold } from "./pressHold";
import type { Wait } from "./pressHold";

/** Une attente d'essai : rien n'arrive tant qu'on ne la déclenche pas. */
function harness() {
  let pending: (() => void) | null = null;
  let cancelled = 0;
  let asked = 0;
  const wait: Wait = (ms, then) => {
    asked = ms;
    pending = then;
    return () => {
      cancelled += 1;
      pending = null;
    };
  };
  let holds = 0;
  const press = pressHold(wait, () => (holds += 1));
  return {
    press,
    fire: () => {
      pending?.();
    },
    holds: () => holds,
    cancelled: () => cancelled,
    asked: () => asked,
  };
}

describe("l'appui long (ADR 0137)", () => {
  it("attend le temps qui montre le nom d'une icône, un peu moins d'une demi-seconde", () => {
    const { press, asked } = harness();
    press.down(10, 10);
    expect(asked()).toBe(HOLD_MS);
    expect(HOLD_MS).toBeGreaterThanOrEqual(400);
    expect(HOLD_MS).toBeLessThanOrEqual(500);
  });

  it("au bout de l'attente, l'appui long ; le clic qui suit est avalé, une seule fois", () => {
    const { press, fire, holds } = harness();
    press.down(10, 10);
    fire();
    expect(holds()).toBe(1);
    expect(press.swallow()).toBe(true);
    expect(press.swallow()).toBe(false);
  });

  it("le doigt levé avant : pas d'appui long, le clic passe", () => {
    const { press, fire, holds, cancelled } = harness();
    press.down(10, 10);
    press.up();
    fire();
    expect(cancelled()).toBe(1);
    expect(holds()).toBe(0);
    expect(press.swallow()).toBe(false);
  });

  it("le doigt qui glisse de plus de 10 px fait défiler : l'attente s'arrête", () => {
    const { press, fire, holds } = harness();
    press.down(10, 10);
    press.move(14, 16);
    press.move(10, 21);
    fire();
    expect(holds()).toBe(0);
  });

  it("un nouveau doigt oublie le clic d'un appui long d'avant, jamais venu", () => {
    const { press, fire } = harness();
    press.down(10, 10);
    fire();
    press.down(10, 10);
    press.up();
    expect(press.swallow()).toBe(false);
  });

  it("le menu contextuel arrête l'attente et dit si l'appui long de ce doigt a déjà ouvert", () => {
    const { press, fire, holds, cancelled } = harness();
    press.down(10, 10);
    expect(press.menu()).toBe(false);
    expect(cancelled()).toBe(1);
    fire();
    expect(holds()).toBe(0);
    press.down(10, 10);
    fire();
    expect(press.menu()).toBe(true);
    press.up();
    expect(press.menu()).toBe(false);
  });
});
