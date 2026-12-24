import { HEROES, HERO_IDS } from "@o27/data";
import type { Order } from "@o27/data";
import { describe, expect, it } from "vitest";
import { applyOrder, createPlayer, heroPower, newHeroes, starUpCost } from "./index";
import { starUpRefusal, withStar } from "./hero-page";
import type { Heroes, OwnedHero, PlayerState } from "./index";

const T0 = 1_800_000_000_000;
const NEW: OwnedHero = { level: 1, stars: 0, experience: 0 };
const ORDER: Order = { type: "starUpHero", hero: "heros-limule" };
const COMMON = HEROES.rarities.common;

function player(patch: Partial<Heroes>, tier = 4): PlayerState {
  const state = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
  return { ...state, tier, heroes: { ...newHeroes(), chests: 0, arrival: 0, ...patch } };
}

function having(owned: OwnedHero, cells: number, amber: number): Partial<Heroes> {
  return {
    owned: { "heros-limule": owned },
    cells: { ...newHeroes().cells, "heros-limule": cells },
    amber,
  };
}

describe("une étoile se paie en essences et en ambre (ADR 0173)", () => {
  it("le prix : un héros entier en essences, et une ambre qui monte à chaque étoile", () => {
    for (const hero of HERO_IDS) {
      const { cells, amberPerStar } = HEROES.rarities[HEROES.heroes[hero].rarity];
      expect(starUpCost(hero, NEW)).toEqual({ cells, amber: amberPerStar });
      expect(starUpCost(hero, { ...NEW, stars: 4 })).toEqual({ cells, amber: 5 * amberPerStar });
      expect(starUpCost(hero, { ...NEW, stars: HEROES.maxStars })).toBeNull();
    }
  });

  it("l'ordre prend le prix exact et rend le héros plus fort, sans toucher à son niveau", () => {
    const own = { level: 7, stars: 1, experience: 50 };
    const amber = 2 * COMMON.amberPerStar;
    const state = player(having(own, COMMON.cells + 3, amber + 1));
    const result = applyOrder(state, ORDER, T0 + 1);
    if (!result.ok) throw new Error(result.error);
    expect(result.state.heroes.owned["heros-limule"]).toEqual({ ...own, stars: 2 });
    expect(result.state.heroes.cells["heros-limule"]).toBe(3);
    expect(result.state.heroes.amber).toBe(1);
    expect(result.events).toContainEqual({
      type: "heroStarred",
      at: T0 + 1,
      hero: "heros-limule",
      stars: 2,
      cells: COMMON.cells,
      amber,
    });
  });

  it("l'aperçu d'une étoile est l'état que rend l'ordre", () => {
    const own = { level: 7, stars: 1, experience: 50 };
    const result = applyOrder(player(having(own, 10 ** 4, 10 ** 6)), ORDER, T0 + 1);
    if (!result.ok) throw new Error(result.error);
    expect(result.state.heroes.owned["heros-limule"]).toEqual(withStar(own));
  });

  it("chaque refus dit sa raison, la même à l'écran et par l'ordre", () => {
    const { cells, amberPerStar: amber } = COMMON;
    const full = { ...NEW, stars: HEROES.maxStars };
    const cases = [
      [{ amber: 10 ** 6 }, "noHero"],
      [having(full, 10 ** 4, 10 ** 6), "maxStars"],
      [having(NEW, cells - 1, 10 ** 6), "noCells"],
      [having(NEW, cells, amber - 1), "insufficient"],
    ] as const;
    for (const [heroes, error] of cases) {
      const state = player(heroes);
      expect(applyOrder(state, ORDER, T0 + 1)).toMatchObject({ ok: false, error });
      expect(starUpRefusal(state.heroes, "heros-limule")).toBe(error);
    }
    expect(starUpRefusal(player(having(NEW, cells, amber)).heroes, "heros-limule")).toBeNull();
  });

  it("refusée avant le palier des troupes", () => {
    const rich = having(NEW, 10 ** 4, 10 ** 6);
    expect(applyOrder(player(rich, 3), ORDER, T0 + 1)).toMatchObject({ error: "locked" });
  });

  it("les étoiles multiplient ce que donnent la rareté et le niveau", () => {
    for (const level of [1, 10, HEROES.maxLevel]) {
      const plain = heroPower("heros-megalodon", { ...NEW, level });
      for (let stars = 1; stars <= HEROES.maxStars; stars += 1) {
        expect(heroPower("heros-megalodon", { ...NEW, level, stars })).toBe(
          Math.floor((plain * (100 + HEROES.starPercent * stars)) / 100),
        );
      }
    }
  });
});
