import { describe, expect, it } from "vitest";
import { closeAway } from "./closeAway";
import type { Surroundings } from "./closeAway";

/** Le menu, et la page autour, comme cibles d'un toucher. */
const MENU = { name: "menu" } as unknown as EventTarget;
const PAGE = { name: "page" } as unknown as EventTarget;

type Listener = (event: { target: unknown }) => void;

/** Une page et une fenêtre d'essai, qui gardent chacune leurs écouteurs par nom d'événement. */
function surroundings() {
  const heard = {
    page: new Map<string, Set<Listener>>(),
    screen: new Map<string, Set<Listener>>(),
  };
  const side = (on: Map<string, Set<Listener>>) => ({
    addEventListener: (type: string, listener: Listener): void => {
      const set = on.get(type) ?? new Set<Listener>();
      set.add(listener);
      on.set(type, set);
    },
    removeEventListener: (type: string, listener: Listener): void => {
      on.get(type)?.delete(listener);
    },
  });
  const around = { page: side(heard.page), screen: side(heard.screen) } as unknown as Surroundings;
  const fireOn = (where: "page" | "screen", type: string, target: unknown = null): void => {
    for (const listener of heard[where].get(type) ?? []) listener({ target });
  };
  /** Le navigateur : un toucher et un défilement passent par la page, un redimensionnement par la fenêtre. */
  const fire = (type: string, target: unknown = null): void => {
    fireOn(type === "resize" ? "screen" : "page", type, target);
  };
  const count = (): number =>
    [...heard.page.values(), ...heard.screen.values()].reduce((sum, set) => sum + set.size, 0);
  return { around, fire, fireOn, count };
}

describe("le menu du noyau se ferme quand on fait autre chose (ADR 0150)", () => {
  it("un toucher ailleurs le ferme ; un toucher sur lui, non", () => {
    const { around, fire } = surroundings();
    let closed = 0;
    closeAway(
      around,
      (target) => target === MENU,
      () => (closed += 1),
    );
    fire("pointerdown", MENU);
    expect(closed).toBe(0);
    fire("pointerdown", PAGE);
    expect(closed).toBe(1);
  });

  it("la page qui défile ou change de taille le ferme", () => {
    const { around, fire } = surroundings();
    let closed = 0;
    closeAway(
      around,
      () => false,
      () => (closed += 1),
    );
    fire("scroll");
    fire("resize");
    expect(closed).toBe(2);
  });

  it("la carte qui défile à la molette le ferme : le défilement s'écoute sur la page", () => {
    const { around, fireOn } = surroundings();
    let closed = 0;
    closeAway(
      around,
      () => false,
      () => (closed += 1),
    );
    fireOn("screen", "scroll");
    expect(closed).toBe(0);
    fireOn("page", "scroll", PAGE);
    expect(closed).toBe(1);
  });

  it("fermé, il ne laisse aucun écouteur derrière lui", () => {
    const { around, count } = surroundings();
    const remove = closeAway(
      around,
      () => false,
      () => undefined,
    );
    expect(count()).toBe(3);
    remove();
    expect(count()).toBe(0);
  });
});
