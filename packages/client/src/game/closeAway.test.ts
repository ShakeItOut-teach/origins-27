import { describe, expect, it } from "vitest";
import { closeAway } from "./closeAway";
import type { Surroundings } from "./closeAway";

/** Le menu, et la page autour, comme cibles d'un toucher. */
const MENU = { name: "menu" } as unknown as EventTarget;
const PAGE = { name: "page" } as unknown as EventTarget;

type Listener = (event: { target: unknown }) => void;

/** Une page et une fenêtre d'essai, qui gardent leurs écouteurs par nom d'événement. */
function surroundings() {
  const heard = new Map<string, Set<Listener>>();
  const add = (type: string, listener: Listener): void => {
    const set = heard.get(type) ?? new Set<Listener>();
    set.add(listener);
    heard.set(type, set);
  };
  const remove = (type: string, listener: Listener): void => {
    heard.get(type)?.delete(listener);
  };
  const side = { addEventListener: add, removeEventListener: remove };
  const around = { page: side, screen: side } as unknown as Surroundings;
  const fire = (type: string, target: unknown = null): void => {
    for (const listener of heard.get(type) ?? []) listener({ target });
  };
  const count = (): number => [...heard.values()].reduce((sum, set) => sum + set.size, 0);
  return { around, fire, count };
}

describe("le menu du noyau se ferme quand on fait autre chose (ADR 0137)", () => {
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
