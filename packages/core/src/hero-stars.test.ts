import { HEROES, HERO_IDS } from "@o27/data";
import type { HeroId, Order } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  applyOrder,
  createPlayer,
  heroPower,
  newHeroes,
  payableStars,
  starUpCost,
  starsInOrder,
} from "./index";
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

  it("refusée avant le palier des héros", () => {
    const rich = having(NEW, 10 ** 4, 10 ** 6);
    expect(
      applyOrder(player({ ...rich, arrival: HEROES.arrivalChests }, 3), ORDER, T0 + 1),
    ).toMatchObject({
      error: "locked",
    });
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

function purse(
  amber: number,
  owned: Partial<Record<HeroId, readonly [stars: number, cells: number]>>,
): Heroes {
  const heroes = { ...newHeroes(), amber, owned: {} as Heroes["owned"] };
  const cells = { ...heroes.cells };
  const team: Partial<Record<HeroId, OwnedHero>> = {};
  for (const hero of HERO_IDS) {
    const entry = owned[hero];
    if (entry === undefined) continue;
    team[hero] = { ...NEW, stars: entry[0] };
    cells[hero] = entry[1];
  }
  return { ...heroes, owned: team, cells };
}

const need = (hero: HeroId): number => HEROES.rarities[HEROES.heroes[hero].rarity].cells;
const step = (hero: HeroId): number => HEROES.rarities[HEROES.heroes[hero].rarity].amberPerStar;

function mostStars(heroes: Heroes, left = heroes.amber): number {
  let most = 0;
  for (const hero of HERO_IDS) {
    const owned = heroes.owned[hero];
    const cost = owned === undefined ? null : starUpCost(hero, owned);
    if (owned === undefined || cost === null) continue;
    if (cost.cells > heroes.cells[hero] || cost.amber > left) continue;
    const next = {
      ...heroes,
      cells: { ...heroes.cells, [hero]: heroes.cells[hero] - cost.cells },
      owned: { ...heroes.owned, [hero]: withStar(owned) },
    };
    most = Math.max(most, 1 + mostStars(next, left - cost.amber));
  }
  return most;
}

describe("les étoiles payables ensemble (décision du 25/12/2026, conseil 63)", () => {
  const LIMULE = "heros-limule";
  const RARE = "heros-coelacanthe";

  it("rien sans héros, sans essences, ou sans ambre", () => {
    expect(payableStars(newHeroes())).toBe(0);
    expect(payableStars({ ...newHeroes(), amber: 10 ** 6 })).toBe(0);
    expect(payableStars(purse(10 ** 6, { [LIMULE]: [0, need(LIMULE) - 1] }))).toBe(0);
    expect(payableStars(purse(step(LIMULE) - 1, { [LIMULE]: [0, need(LIMULE)] }))).toBe(0);
  });

  it("deux héros prêts mais l'ambre d'un seul : une étoile, pas deux", () => {
    const ready = { [LIMULE]: [0, need(LIMULE)], [RARE]: [0, need(RARE)] } as const;
    expect(payableStars(purse(step(LIMULE) + step(RARE), ready))).toBe(2);
    expect(payableStars(purse(step(LIMULE) + step(RARE) - 1, ready))).toBe(1);
  });

  it("deux étoiles d'un même héros comptent chacune à son prix, jamais au-delà de la dernière", () => {
    const twice = { [LIMULE]: [0, 2 * need(LIMULE)] } as const;
    expect(payableStars(purse(3 * step(LIMULE), twice))).toBe(2);
    expect(payableStars(purse(3 * step(LIMULE) - 1, twice))).toBe(1);
    const last = { [LIMULE]: [HEROES.maxStars - 1, 9 * need(LIMULE)] } as const;
    expect(payableStars(purse(10 ** 6, last))).toBe(1);
    expect(payableStars(purse(10 ** 6, { [LIMULE]: [HEROES.maxStars, 10 ** 4] }))).toBe(0);
  });

  it("jamais plus, jamais moins que la meilleure suite d'achats possible", () => {
    const some = [LIMULE, "heros-ammonite", RARE, "heros-megalodon"] as const;
    const entry = fc.tuple(
      fc.integer({ min: 0, max: HEROES.maxStars }),
      fc.integer({ min: 0, max: 2 }),
    );
    fc.assert(
      fc.property(
        fc.array(entry, { minLength: 4, maxLength: 4 }),
        fc.nat(1500),
        (entries, amber) => {
          const owned: Partial<Record<HeroId, readonly [number, number]>> = {};
          some.forEach((hero, i) => {
            const [stars, lots] = entries[i] ?? [0, 0];
            owned[hero] = [stars, lots * need(hero)];
          });
          const heroes = purse(amber, owned);
          expect(payableStars(heroes)).toBe(mostStars(heroes));
        },
      ),
      { numRuns: 60 },
    );
  });
});

describe("le héros le plus proche de sa prochaine étoile", () => {
  const LIMULE = "heros-limule";
  const AMMONITE = "heros-ammonite";

  it("les prêts d'abord, puis celui à qui il manque la plus petite part", () => {
    const heroes = purse(step(LIMULE), {
      [AMMONITE]: [0, need(AMMONITE) - 1],
      [LIMULE]: [0, need(LIMULE)],
      "heros-megalodon": [0, 1],
    });
    expect(starsInOrder(heroes)).toEqual([LIMULE, AMMONITE, "heros-megalodon"]);
  });

  it("l'ambre compte aussi : à essences égales, l'étoile la moins chère", () => {
    const heroes = purse(1, {
      [AMMONITE]: [3, need(AMMONITE)],
      [LIMULE]: [1, need(LIMULE)],
    });
    expect(starsInOrder(heroes)[0]).toBe(LIMULE);
    const rich = { ...heroes, amber: 10 ** 6 };
    expect(starsInOrder(rich)[0]).toBe(LIMULE);
  });

  it("jamais un héros absent, ni un héros à toutes ses étoiles", () => {
    expect(starsInOrder(newHeroes())).toEqual([]);
    expect(starsInOrder(purse(10 ** 6, { [LIMULE]: [HEROES.maxStars, 10 ** 4] }))).toEqual([]);
  });
});
