// Ce que l'écran des héros lit du moteur (ADR 0139) : les chances d'un coffre, le garanti, les
// cellules à réunir, le bonus à chaque place, le prix d'un niveau, la part gardée en dévorant.
// L'écran n'écrit aucune de ces formules (règle F-01) : il les demande ici.
import { HEROES, HERO_IDS, HERO_RARITIES } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  chestChances,
  chestsToGuaranteed,
  chestsToLegendary,
  createPlayer,
  devourGain,
  heroCellsNeeded,
  heroPercent,
  heroPower,
  heroSlotBonus,
  levelUpCost,
  newHeroes,
  openHeroChests,
} from "./index";

const T0 = 1_800_000_000_000;
const OWN = { level: 1, stars: 0, absorbed: 0 };
const MILLION = 1_000_000;

describe("les chances d'un coffre ordinaire", () => {
  it("les chiffres du propriétaire : Mythique 0,002 %, Légendaire 0,01 %, Commun 1 %", () => {
    const by = new Map(chestChances().map((chance) => [chance.rarity, chance]));
    expect(by.get("mythic")?.wholePpm).toBe(20);
    expect(by.get("legendary")?.wholePpm).toBe(100);
    expect(by.get("common")?.wholePpm).toBe(10_000);
    // Le reste donne des cellules : 5 % de Mythique, 7 % de Légendaire.
    const whole = HERO_RARITIES.reduce((sum, rarity) => sum + HEROES.rarities[rarity].heroPpm, 0);
    expect(by.get("mythic")?.cellsPpm).toBe(((MILLION - whole) * 5) / 100);
    expect(by.get("legendary")?.cellsPpm).toBe(((MILLION - whole) * 7) / 100);
  });

  it("toutes les chances font un coffre entier, dans l'ordre des raretés", () => {
    const chances = chestChances();
    expect(chances.map((chance) => chance.rarity)).toEqual([...HERO_RARITIES]);
    const total = chances.reduce((sum, chance) => sum + chance.wholePpm + chance.cellsPpm, 0);
    expect(total).toBeCloseTo(MILLION, 6);
  });
});

describe("le garanti et les cellules", () => {
  it("le garanti : 100 coffres d'une partie neuve, un de moins par coffre sans mieux que Commun", () => {
    expect(chestsToGuaranteed(newHeroes())).toBe(HEROES.guaranteedEvery);
    const state = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
    const step = openHeroChests(state, 3);
    if ("error" in step) throw new Error("ouverture attendue");
    expect(chestsToGuaranteed(step.state.heroes)).toBe(HEROES.guaranteedEvery - 3);
    // Jamais moins d'un : le centième coffre est le garanti lui-même.
    const due = { ...newHeroes(), sinceGuaranteed: HEROES.guaranteedEvery + 5 };
    expect(chestsToGuaranteed(due)).toBe(1);
  });

  it("le Légendaire garanti tous les 50 : 50 après l’arrivée, 1 juste avant, puis 50 de nouveau", () => {
    const { every } = HEROES.legendaryGuaranteed;
    const arrival = HEROES.arrivalChests;
    // Les coffres d’arrivée ne comptent pas : à la naissance, ils passent d’abord.
    expect(chestsToLegendary(newHeroes())).toBe(arrival + every);
    const ordinary = (opened: number) => ({ ...newHeroes(), arrival: 0, chests: 0, opened });
    expect(chestsToLegendary(ordinary(arrival))).toBe(every);
    expect(chestsToLegendary(ordinary(arrival + every - 1))).toBe(1);
    expect(chestsToLegendary(ordinary(arrival + every))).toBe(every);
    expect(chestsToLegendary(ordinary(arrival + 3 * every - 1))).toBe(1);
    const state = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
    const step = openHeroChests(state, 4);
    if ("error" in step) throw new Error("ouverture attendue");
    expect(chestsToLegendary(step.state.heroes)).toBe(arrival - 4 + every);
  });

  it("les cellules à réunir : 100 pour un Légendaire, 500 pour le Mythique", () => {
    expect(heroCellsNeeded("heros-liopleurodon")).toBe(100);
    expect(heroCellsNeeded("heros-megalodon")).toBe(500);
    for (const hero of HERO_IDS) {
      expect(heroCellsNeeded(hero)).toBe(HEROES.rarities[HEROES.heroes[hero].rarity].cells);
    }
  });
});

describe("le bonus à une place, un niveau, dévorer", () => {
  it("le bonus d'une place est celui que le combat lit", () => {
    const state = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
    const owned = { "heros-limule": OWN, "heros-archelon": { level: 6, stars: 2, absorbed: 9 } };
    const placed = {
      ...state,
      heroes: { ...newHeroes(), owned, offense: "heros-limule", defense: "heros-archelon" },
    } as const;
    const attack = heroSlotBonus("heros-limule", OWN, "offense");
    const guard = heroSlotBonus("heros-archelon", owned["heros-archelon"], "defense");
    expect(attack).toEqual({
      stat: "attack",
      percent: Math.trunc(heroPower("heros-limule", OWN) / 10),
    });
    expect(guard.stat).toBe("defense");
    expect(heroPercent(placed, "attack")).toBe(attack.percent);
    expect(heroPercent(placed, "defense")).toBe(guard.percent);
    // Un héros de mouvement raccourcit les trajets, à l'une ou l'autre place.
    const swift = heroSlotBonus("heros-ichtyosaure", OWN, "defense");
    expect(swift.stat).toBe("travelTime");
    expect(swift.percent).toBeLessThan(0);
  });

  it("le prix d'un niveau grandit avec le niveau ; rien au plus haut", () => {
    const cost = HEROES.rarities.common.amberPerLevel;
    expect(levelUpCost("heros-limule", OWN)).toBe(cost);
    expect(levelUpCost("heros-limule", { ...OWN, level: 3 })).toBe(cost * 3);
    expect(levelUpCost("heros-limule", { ...OWN, level: HEROES.maxLevel })).toBeNull();
  });

  it("dévorer garde 25 % de la force du dévoré", () => {
    const eaten = { level: 4, stars: 1, absorbed: 0 };
    expect(devourGain("heros-limule", eaten)).toBe(
      Math.trunc((heroPower("heros-limule", eaten) * 25) / 100),
    );
  });
});
