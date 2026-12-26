import { HEROES, HERO_IDS } from "@o27/data";
import type { HeroId, HeroSlot } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { contenders, slotBonusWith } from "./hero-page";
import { applyOrder, createPlayer, heroSlotBonusIn, partyOf, visiblePrey } from "./index";
import type { PlayerState } from "./index";

const T0 = 1_800_000_000_000;
const HUNTER = "heros-dunkleosteus";
const MIXED = "heros-tiktaalik";
const MOVER = "heros-ichtyosaure";

type Team = Partial<Record<HeroId, number>>;

function player(
  team: Team,
  places: Partial<Record<HeroSlot, HeroId | null>> = {},
  stars: Team = {},
): PlayerState {
  const base = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
  const owned = Object.fromEntries(
    Object.entries(team).map(([hero, level]) => [
      hero,
      { level, stars: stars[hero as HeroId] ?? 0, experience: 0 },
    ]),
  );
  return { ...base, tier: 9, heroes: { ...base.heroes, owned, ...places } };
}

const names = (state: PlayerState, slot: HeroSlot): HeroId[] =>
  contenders(state, slot).map((one) => one.hero);

describe("les prétendants d'une place (conseil 62)", () => {
  it("le plus fort d'abord, les héros de mouvement après ceux qui frappent", () => {
    const state = player({ [HUNTER]: 1, "heros-limule": 20, [MIXED]: 5, [MOVER]: 30 });
    expect(names(state, "offense")).toEqual(["heros-limule", MIXED, HUNTER, MOVER]);
  });

  it("une place ne montre que les héros possédés qui la prennent", () => {
    const state = player({ "heros-limule": 3, "heros-ammonite": 3, [MIXED]: 3 });
    expect(names(state, "offense")).toEqual([MIXED, "heros-limule"]);
    expect(names(state, "defense")).toEqual([MIXED, "heros-ammonite"]);
    expect(names(player({}), "offense")).toEqual([]);
  });

  it("dit où chacun est : ici, à l'autre place, ou parti", () => {
    const state = player({ [HUNTER]: 5, [MIXED]: 5 }, { offense: HUNTER, defense: MIXED });
    const out = contenders(state, "offense");
    expect(out.map(({ hero, holds, away }) => ({ hero, holds, away }))).toEqual([
      { hero: HUNTER, holds: "offense", away: false },
      { hero: MIXED, holds: "defense", away: false },
    ]);
  });

  it("ce qu'il annonce est ce que la place donne une fois l'ordre passé", () => {
    const each = (max: number) =>
      fc.record(Object.fromEntries(HERO_IDS.map((hero) => [hero, fc.integer({ min: 0, max })])));
    const slots = fc.constantFrom<HeroSlot>("offense", "defense");
    const level = fc.integer({ min: 0, max: 20 });
    const scene = fc.record({
      ...{ all: each(HEROES.maxLevel), stars: each(HEROES.maxStars), slot: slots },
      evolutions: fc.record({ ferocity: level, rampart: level, current: level }),
      symbiosome: fc.integer({ min: 1, max: 20 }),
      picks: fc.record({ offense: fc.nat(), defense: fc.nat() }),
    });
    fc.assert(
      fc.property(scene, ({ all, stars, slot, evolutions, symbiosome, picks }) => {
        const team = Object.fromEntries(Object.entries(all).filter(([, level]) => level > 0));
        const pick = (place: HeroSlot, taken: HeroId | null): HeroId | null => {
          const fits = names(player(team), place).filter((hero) => hero !== taken);
          return [...fits, null][picks[place] % (fits.length + 1)] ?? null;
        };
        const offense = pick("offense", null);
        const base = player(team, { offense, defense: pick("defense", offense) }, stars);
        const state = {
          ...base,
          evolutions: { ...base.evolutions, ...evolutions },
          organelles: { ...base.organelles, symbiosome },
        };
        for (const one of contenders(state, slot)) {
          const step = applyOrder(state, { type: "assignHero", slot, hero: one.hero }, T0);
          if (!step.ok) throw new Error("ordre attendu");
          expect(heroSlotBonusIn(step.state, slot)).toEqual(one.bonus);
          const owned = state.heroes.owned[one.hero];
          if (owned !== undefined)
            expect(one.bonus).toEqual(slotBonusWith(state, slot, one.hero, owned));
        }
      }),
      { numRuns: 60 },
    );
  });

  it("un héros déjà à l'autre place n'y compte plus", () => {
    const whale = "heros-basilosaurus";
    const base = player({ [whale]: 20 }, { offense: whale }, { [whale]: 5 });
    const state = { ...base, evolutions: { ...base.evolutions, current: 20 } };
    const announced = contenders(state, "defense")[0]?.bonus;
    const step = applyOrder(state, { type: "assignHero", slot: "defense", hero: whale }, T0);
    if (!step.ok) throw new Error("ordre attendu");
    expect(announced).toEqual({ stat: "travelTime", hundredths: -6200 });
    expect(heroSlotBonusIn(step.state, "defense")).toEqual(announced);
  });
});

describe("choisir au moment d'envoyer (conseils 64 et 65)", () => {
  it("le héros parti n'est remplacé par personne, et prendre le défenseur vide la défense", () => {
    const base = player({ [HUNTER]: 5, [MIXED]: 5 }, { offense: HUNTER, defense: MIXED });
    const energetic = { ...base, energy: 10, troops: partyOf({ hunter: 60 }) };
    const prey = visiblePrey(27, 4)[0]?.id ?? "";
    const party = partyOf({ hunter: 10 });
    const left = applyOrder(energetic, { type: "sendHunt", prey, party }, T0);
    if (!left.ok) throw new Error("départ attendu");
    const out = left.state;
    expect(contenders(out, "offense").map((one) => one.away)).toEqual([true, false]);
    expect(out.heroes.offense).toBe(HUNTER);
    const taken = applyOrder(out, { type: "assignHero", slot: "offense", hero: MIXED }, T0);
    if (!taken.ok) throw new Error("ordre attendu");
    expect(taken.state.heroes.offense).toBe(MIXED);
    expect(taken.state.heroes.defense).toBeNull();
  });
});
