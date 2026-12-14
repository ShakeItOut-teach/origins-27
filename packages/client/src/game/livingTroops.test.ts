import { TROOP_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { MOVING_MAX, livingTroops, movingThings, troopDelay } from "./livingTroops";

describe("les icônes vivantes du Centrosome (ADR 0107, choix 12A)", () => {
  it("celle qu'on a choisie nage, les autres qu'on peut faire naître battent", () => {
    const living = livingTroops(["hunter", "armored", "swift"], "armored");
    expect(living.get("armored")).toBe("swim");
    expect(living.get("hunter")).toBe("calm");
    expect(living.get("swift")).toBe("calm");
  });

  it("une cellule fille qui attend ses gènes reste immobile, même choisie", () => {
    const living = livingTroops(["hunter"], "toxic");
    expect(living.has("toxic")).toBe(false);
    expect(living.get("hunter")).toBe("calm");
  });

  it("jamais plus de 12 choses qui bougent à la fois (charte G-54)", () => {
    for (const picked of TROOP_IDS) {
      const living = livingTroops(TROOP_IDS, picked);
      const moving = [...living].reduce((sum, [id, alive]) => sum + movingThings(id, alive), 0);
      expect(moving).toBeLessThanOrEqual(MOVING_MAX);
      expect(living.get(picked)).toBe("swim");
    }
  });

  it("au repos, un seul morceau bat par icône ; choisie, tout le corps nage en plus", () => {
    // Le Tardigrade a deux rangées de pattes.
    expect(movingThings("tardigrade", "calm")).toBe(1);
    expect(movingThings("tardigrade", "swim")).toBeGreaterThan(2);
    expect(movingThings("tardigrade", "still")).toBe(0);
  });

  it("deux voisines ne battent pas ensemble", () => {
    const delays = TROOP_IDS.map(troopDelay);
    for (let index = 1; index < delays.length; index++) {
      expect(delays[index]).not.toBe(delays[index - 1]);
    }
    expect(delays.every((delay) => delay <= 0 && delay > -1.6)).toBe(true);
  });
});
