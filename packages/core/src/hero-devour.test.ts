import { HEROES, HERO_IDS } from "@o27/data";
import type { HeroId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { applyOrder, createPlayer, heroPower, newHeroes, partyOf } from "./index";
import { canEverDevour, devourPreview, devourRefusal, smallestMealLevel } from "./hero-page";
import type { Heroes, OwnedHero, PlayerState } from "./index";

const T0 = 1_800_000_000_000;
const BIG: HeroId = "heros-megalodon";
const SMALL: HeroId = "heros-limule";
const NEW: OwnedHero = { level: 1, stars: 0, experience: 0 };

const LED_HUNT = {
  type: "hunt",
  prey: "p:0:0:0",
  kind: "fleeing",
  power: 1,
  proteins: 0,
  energy: 0,
  restMs: 0,
  party: partyOf({ hunter: 1 }),
  startedAt: T0,
  arrivesAt: T0 + 10_000,
  resolveAt: T0 + 20_000,
  returnsAt: T0 + 30_000,
  outcome: null,
  cancelled: false,
  leader: SMALL,
} as const;

function player(big: OwnedHero, small: OwnedHero, more: Partial<Heroes> = {}): PlayerState {
  const state = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
  const owned = { [BIG]: big, [SMALL]: small };
  return { ...state, tier: 4, heroes: { ...newHeroes(), owned, ...more } };
}

const eat = (state: PlayerState, eater: HeroId = BIG, eaten: HeroId = SMALL) =>
  applyOrder(state, { type: "devourHero", eater, eaten }, T0 + 1);

describe("dévorer un héros d'une rareté plus faible (ADR 0173)", () => {
  it("le mangé repart du niveau 1 et perd une étoile ; le mangeur gagne un tiers de son niveau", () => {
    const big = { level: 5, stars: 2, experience: 70 };
    const cells = { ...newHeroes().cells, [SMALL]: 12 };
    const state = player(
      big,
      { level: 11, stars: 3, experience: 40 },
      { cells, defense: BIG, offense: SMALL, amber: 9 },
    );
    const result = eat(state);
    if (!result.ok) throw new Error(result.error);
    const { heroes } = result.state;
    expect(heroes.owned[SMALL]).toEqual({ level: 1, stars: 2, experience: 0 });
    expect(heroes.owned[BIG]).toEqual({ ...big, level: 8 });
    expect(heroes).toMatchObject({ cells, defense: BIG, offense: SMALL, amber: 9 });
    expect(result.events).toContainEqual({
      type: "heroDevoured",
      at: T0 + 1,
      eater: BIG,
      eaten: SMALL,
      levels: 3,
      level: 8,
    });
  });

  it("sans étoile à perdre, le mangé reste à zéro étoile", () => {
    const result = eat(player(NEW, { ...NEW, level: 3 }));
    expect(result.ok && result.state.heroes.owned[SMALL]).toEqual(NEW);
  });

  it("jamais au-delà du plus haut niveau", () => {
    const near = { level: HEROES.maxLevel - 2, stars: 0, experience: 9 };
    const result = eat(player(near, { ...NEW, level: HEROES.maxLevel }));
    expect(result.ok && result.state.heroes.owned[BIG]).toEqual({
      level: HEROES.maxLevel,
      stars: 0,
      experience: 0,
    });
  });

  it("chaque refus dit sa raison, la même à l'écran et par l'ordre", () => {
    const meal = { ...NEW, level: 9 };
    const top = { ...NEW, level: HEROES.maxLevel };
    const state = player(NEW, meal);
    const hunting = { ...state, sorties: [LED_HUNT] };
    const resting = { ...state, sorties: [{ ...LED_HUNT, leader: "heros-archelon" as const }] };
    const same = { ...state.heroes.owned, "heros-ammonite": meal } as const;
    const twins = { ...state, heroes: { ...state.heroes, owned: same } };
    const cases = [
      [state, BIG, BIG, "sameHero"],
      [state, BIG, "heros-mosasaure", "noHero"],
      [state, SMALL, BIG, "notWeaker"],
      [twins, SMALL, "heros-ammonite", "notWeaker"],
      [hunting, BIG, SMALL, "heroAway"],
      [player(top, meal), BIG, SMALL, "maxLevel"],
      [player(NEW, { ...NEW, level: 2 }), BIG, SMALL, "tooSmallMeal"],
    ] as const;
    for (const [from, eater, eaten, error] of cases) {
      expect(eat(from, eater, eaten)).toMatchObject({ ok: false, error });
      expect(devourRefusal(from, eater, eaten)).toBe(error);
      expect(devourPreview(from, eater, eaten)).toBeNull();
    }
    expect(devourRefusal(state, BIG, SMALL)).toBeNull();
    expect(devourRefusal(resting, BIG, SMALL)).toBeNull();
    const fed = { ...hunting, sorties: [{ ...LED_HUNT, leader: BIG }] };
    expect(devourRefusal(fed, BIG, SMALL)).toBe("heroAway");
  });

  it("le plus petit repas nourrit, un niveau de moins est refusé ; un héros sans plus faible que lui ne mange jamais", () => {
    const meal = (level: number) => devourRefusal(player(NEW, { ...NEW, level }), BIG, SMALL);
    expect(meal(smallestMealLevel())).toBeNull();
    expect(meal(smallestMealLevel() - 1)).toBe("tooSmallMeal");
    const prey = { level: HEROES.maxLevel, stars: 0, experience: 0 };
    for (const hero of HERO_IDS)
      for (const level of [1, HEROES.maxLevel - 1, HEROES.maxLevel]) {
        const eater = { ...NEW, level };
        const owned = { ...Object.fromEntries(HERO_IDS.map((id) => [id, prey])), [hero]: eater };
        const state = player(NEW, NEW, { owned });
        const eats = HERO_IDS.some((id) => devourRefusal(state, hero, id) === null);
        expect(canEverDevour(hero, eater), hero).toBe(eats);
      }
  });

  it("l'aperçu dit exactement ce que l'ordre fera, la force comprise", () => {
    const big = { level: 5, stars: 2, experience: 70 };
    const small = { level: 11, stars: 3, experience: 40 };
    const state = player(big, small);
    const preview = devourPreview(state, BIG, SMALL);
    const result = eat(state);
    if (!result.ok || preview === null) throw new Error("repas attendu");
    const { owned } = result.state.heroes;
    expect(preview.levels).toBe(3);
    expect(preview.eater.before).toEqual({ ...big, power: heroPower(BIG, big) });
    expect(preview.eaten.before).toEqual({ ...small, power: heroPower(SMALL, small) });
    for (const [hero, after] of [
      [BIG, preview.eater.after],
      [SMALL, preview.eaten.after],
    ] as const) {
      const now = owned[hero] ?? NEW;
      expect(after).toEqual({ ...now, power: heroPower(hero, now) });
    }
    expect(preview.eater.after.power).toBeGreaterThan(preview.eater.before.power);
  });
});
