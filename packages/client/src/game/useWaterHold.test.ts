import { describe, expect, it } from "vitest";
import { pressHold } from "./pressHold";
import { localPoint, onWater, waterHandlers } from "./useWaterHold";
import type { Touched } from "./useWaterHold";

/** Un élément d'essai : de l'eau, ou un bouton (une cible, une carte, votre cellule). */
const water: Touched = { closest: () => null };
const button: Touched = { closest: () => ({ tagName: "BUTTON" }) };

/** Les gestes de l'eau, avec une attente qu'on déclenche à la main. */
function harness() {
  let fire: (() => void) | null = null;
  const chosen: string[] = [];
  const handlers = waterHandlers(
    (onHold) =>
      pressHold((_ms, then) => {
        fire = then;
        return () => {
          fire = null;
        };
      }, onHold),
    (x, y) => chosen.push(`${String(x)}:${String(y)}`),
  );
  const pointer = (target: Touched | null = water, buttonIndex = 0, x = 40, y = 60) => ({
    button: buttonIndex,
    clientX: x,
    clientY: y,
    target,
  });
  return {
    handlers,
    chosen,
    pointer,
    fire: () => {
      fire?.();
    },
  };
}

describe("l'appui long sur l'eau de la coupe (ADR 0143)", () => {
  it("l'eau se garde ; un bouton, une carte ou rien de touché, non", () => {
    expect(onWater(water)).toBe(true);
    expect(onWater(button)).toBe(false);
    expect(onWater(null)).toBe(false);
  });

  it("le doigt gardé sur l'eau choisit la case touchée", () => {
    const { handlers, chosen, pointer, fire } = harness();
    handlers.down(pointer());
    fire();
    expect(chosen).toEqual(["40:60"]);
  });

  it("un appui sur un bouton, ou d'un autre bouton que le gauche, ne lance pas l'appui long", () => {
    for (const press of [
      { target: button, index: 0 },
      { target: water, index: 2 },
    ]) {
      const { handlers, chosen, pointer, fire } = harness();
      handlers.down(pointer(press.target, press.index));
      fire();
      expect(chosen).toEqual([]);
    }
  });

  it("un doigt qui défile ou se lève avant ne choisit rien", () => {
    const moved = harness();
    moved.handlers.down(moved.pointer());
    moved.handlers.move(moved.pointer(water, 0, 40, 120));
    moved.fire();
    expect(moved.chosen).toEqual([]);
    const lifted = harness();
    lifted.handlers.down(lifted.pointer());
    lifted.handlers.up();
    lifted.fire();
    expect(lifted.chosen).toEqual([]);
  });

  it("le clic droit choisit sans attendre, à la place du menu du navigateur ; pas sur un bouton", () => {
    const { handlers, chosen, pointer } = harness();
    expect(handlers.menu(pointer(water, 2, 5, 7))).toBe(true);
    expect(chosen).toEqual(["5:7"]);
    expect(handlers.menu(pointer(button, 2))).toBe(false);
    expect(chosen).toHaveLength(1);
  });

  it("Android envoie aussi le menu contextuel après l'appui long : une seule case choisie", () => {
    const first = harness();
    first.handlers.down(first.pointer());
    first.fire();
    expect(first.handlers.menu(first.pointer())).toBe(true);
    expect(first.chosen).toHaveLength(1);
    const second = harness();
    second.handlers.down(second.pointer());
    second.handlers.menu(second.pointer());
    second.fire();
    expect(second.chosen).toHaveLength(1);
  });

  it("un appui long resté sans doigt levé n'avale pas le clic droit suivant", () => {
    const { handlers, chosen, pointer, fire } = harness();
    handlers.down(pointer());
    fire();
    handlers.down(pointer(water, 2));
    expect(handlers.menu(pointer(water, 2))).toBe(true);
    expect(chosen).toHaveLength(2);
  });
});

describe("le point touché, relatif au coin de la coupe", () => {
  it("l'écran moins le coin de la coupe : ce que la coupe reçoit pour choisir sa case", () => {
    expect(localPoint(130, 245, { left: 30, top: 45 })).toEqual({ x: 100, y: 200 });
    expect(localPoint(10, 10, { left: 10, top: 10 })).toEqual({ x: 0, y: 0 });
  });
});
