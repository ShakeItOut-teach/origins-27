/**
 * La force des héros grandit avec trois recherches (Férocité, Ténacité, Courant porteur), et la
 * part des héros dans la force de l'armée ne dépasse jamais un plafond des données (décision du
 * propriétaire du 19/12/2026 : « le héros ne dépasse pas les 25% de la puissance de notre armée
 * sans l'APEX »).
 */
import { BALANCE, HEROES, HERO_IDS } from "@o27/data";
import type { EvolutionId, HeroId, HeroSlot } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  createPlayer,
  evolutionBonus,
  heroArmyPercent,
  heroPercent,
  heroPower,
  heroSlotBonus,
  heroSlotBonusIn,
  modifierPercent,
  newHeroes,
  nucleusPercent,
} from "./index";
import type { OwnedHero, PlayerState } from "./index";

const T0 = 1_800_000_000_000;
const OWN: OwnedHero = { level: 1, stars: 0, absorbed: 0 };
const TOP = BALANCE.research.maxLevel;
const SHARE = HEROES.maxArmySharePercent;

/** Le meilleur héros possible : niveau 30, cinq étoiles, beaucoup de héros dévorés. */
const BEST: OwnedHero = { level: HEROES.maxLevel, stars: HEROES.maxStars, absorbed: 5000 };

/** Une partie neuve, ces héros en place, ces recherches à ces niveaux. */
function placed(
  heroes: Partial<Record<HeroSlot, readonly [HeroId, OwnedHero]>>,
  levels: Partial<Record<EvolutionId, number>> = {},
): PlayerState {
  const state = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
  const owned: Partial<Record<HeroId, OwnedHero>> = {};
  for (const entry of Object.values(heroes)) owned[entry[0]] = entry[1];
  return {
    ...state,
    evolutions: { ...state.evolutions, ...levels },
    heroes: {
      ...newHeroes(),
      owned,
      offense: heroes.offense?.[0] ?? null,
      defense: heroes.defense?.[0] ?? null,
    },
  };
}

/** La part des héros dans la force finale de l'armée, en fraction : héros / (100 + tout). */
function armyShare(state: PlayerState, stat: "attack" | "defense"): number {
  return heroArmyPercent(state, stat) / (100 + modifierPercent(state, stat));
}

describe("les recherches renforcent le héros de leur place", () => {
  it("la Férocité : de la force au héros offensif, selon son niveau, rien d'autre", () => {
    for (const level of [0, 1, 7, TOP]) {
      const state = placed({ offense: ["heros-megalodon", BEST] }, { ferocity: level });
      const power = heroPower("heros-megalodon", BEST);
      const expected = Math.trunc((power * (100 + evolutionBonus("ferocity", level))) / 1000);
      expect(heroSlotBonus("heros-megalodon", BEST, "offense", state)).toEqual({
        stat: "attack",
        percent: expected,
      });
      expect(heroPercent(state, "attack")).toBe(expected);
      // Le bonus propre ne grandit pas.
      expect(heroPercent(state, "carry")).toBe(HEROES.heroes["heros-megalodon"].unique.percent);
    }
    // Sans partie, le chiffre d'avant ; une autre recherche ne le change pas.
    const base = Math.trunc(heroPower("heros-megalodon", BEST) / 10);
    expect(heroSlotBonus("heros-megalodon", BEST, "offense").percent).toBe(base);
    const other = placed({ offense: ["heros-megalodon", BEST] }, { rampart: TOP, current: TOP });
    expect(heroPercent(other, "attack")).toBe(base);
  });

  it("la Ténacité : de la force au héros défensif, selon son niveau, son bonus propre non", () => {
    const owned: OwnedHero = { level: 12, stars: 3, absorbed: 40 };
    const power = heroPower("heros-bothriolepis", owned);
    for (const level of [0, 1, 7, TOP]) {
      const state = placed({ defense: ["heros-bothriolepis", owned] }, { rampart: level });
      expect(heroPercent(state, "defense")).toBe(
        Math.trunc((power * (100 + evolutionBonus("rampart", level))) / 1000),
      );
      expect(heroPercent(state, "upkeep")).toBe(HEROES.heroes["heros-bothriolepis"].unique.percent);
    }
    const wrong = placed({ defense: ["heros-bothriolepis", owned] }, { ferocity: TOP });
    expect(heroPercent(wrong, "defense")).toBe(Math.trunc(power / 10));
  });

  it("le Courant porteur : de la force au héros de mouvement, selon son niveau, aux deux places", () => {
    const owned: OwnedHero = { level: 20, stars: 5, absorbed: 0 };
    const power = heroPower("heros-basilosaurus", owned);
    for (const slot of ["offense", "defense"] as const) {
      for (const level of [0, 1, TOP]) {
        const state = placed({ [slot]: ["heros-basilosaurus", owned] }, { current: level });
        const expected = -Math.trunc(
          (power * HEROES.movementPercent * (100 + evolutionBonus("current", level))) / 100_000,
        );
        expect(heroPercent(state, "travelTime")).toBe(expected);
        expect(heroSlotBonus("heros-basilosaurus", owned, slot, state).percent).toBe(expected);
      }
    }
    // La Férocité ne touche pas un héros de mouvement, même à la place offensive.
    const fierce = placed({ offense: ["heros-basilosaurus", owned] }, { ferocity: TOP });
    expect(heroPercent(fierce, "travelTime")).toBe(
      -Math.trunc((power * HEROES.movementPercent) / 1000),
    );
  });

  it("les trois recherches renforcent de 5 % par niveau en moyenne jusqu'à l'ancrage (données)", () => {
    expect(BALANCE.evolutions.ferocity).toMatchObject({ stat: "heroAttack", percentPerLevel: 5 });
    expect(BALANCE.evolutions.rampart).toMatchObject({ stat: "heroDefense", percentPerLevel: 5 });
    expect(BALANCE.evolutions.current).toMatchObject({ stat: "heroSpeed", percentPerLevel: 5 });
    const anchor = BALANCE.research.bonusAnchorLevel;
    for (const id of ["ferocity", "rampart", "current"] as const) {
      expect(evolutionBonus(id, anchor)).toBe(5 * anchor);
    }
  });
});

describe("le plafond : le héros ne pèse jamais plus de 25 % de l'armée, hors APEX", () => {
  const strongest = (): PlayerState =>
    placed(
      { offense: ["heros-megalodon", BEST], defense: ["heros-archelon", BEST] },
      { ferocity: TOP, rampart: TOP, current: TOP },
    );

  it("le plafond vaut 25 (données)", () => {
    expect(SHARE).toBe(25);
  });

  it("le meilleur héros, toutes les recherches au plus haut : 25 % au plus, en attaque et en défense", () => {
    const state = strongest();
    for (const stat of ["attack", "defense"] as const) {
      expect(armyShare(state, stat)).toBeLessThanOrEqual(SHARE / 100);
      // Contre-épreuve : sans le plafond, sa part dépasserait de loin 25 %.
      const raw = heroPercent(state, stat);
      const others = modifierPercent(state, stat) - heroArmyPercent(state, stat);
      expect(raw / (100 + others + raw)).toBeGreaterThan(SHARE / 100);
      expect(heroArmyPercent(state, stat)).toBeLessThan(raw);
    }
    // Le plafond suit le reste de l'armée : plus de Toxines, plus de place pour le héros.
    const venom = { ...state, evolutions: { ...state.evolutions, venom: TOP } };
    expect(heroArmyPercent(venom, "attack")).toBeGreaterThan(heroArmyPercent(state, "attack"));
    expect(armyShare(venom, "attack")).toBeLessThanOrEqual(SHARE / 100);
  });

  it("un héros faible n'est pas touché : sa part reste sous 25 %", () => {
    const state = placed({ offense: ["heros-limule", OWN], defense: ["heros-ammonite", OWN] });
    for (const stat of ["attack", "defense"] as const) {
      expect(heroArmyPercent(state, stat)).toBe(heroPercent(state, stat));
      expect(heroArmyPercent(state, stat)).toBeGreaterThan(0);
      expect(armyShare(state, stat)).toBeLessThan(SHARE / 100);
    }
  });

  it("pour tout héros, tout niveau, toute recherche, la part reste sous le plafond", () => {
    const heroAt = (slot: HeroSlot) =>
      fc.constantFrom(
        ...HERO_IDS.filter((hero) => {
          const role = HEROES.heroes[hero].role;
          return slot === "offense" ? role !== "defense" : role !== "attack";
        }),
      );
    const owned = fc.record({
      level: fc.integer({ min: 1, max: HEROES.maxLevel }),
      stars: fc.integer({ min: 0, max: HEROES.maxStars }),
      absorbed: fc.integer({ min: 0, max: 20_000 }),
    });
    const level = fc.integer({ min: 0, max: TOP });
    fc.assert(
      fc.property(
        heroAt("offense"),
        heroAt("defense"),
        owned,
        owned,
        fc.record({ ferocity: level, rampart: level, venom: level, shell: level }),
        (attacker, guard, one, two, levels) => {
          if (attacker === guard) return;
          const state = placed({ offense: [attacker, one], defense: [guard, two] }, levels);
          for (const stat of ["attack", "defense"] as const) {
            expect(armyShare(state, stat)).toBeLessThanOrEqual(SHARE / 100);
            expect(heroArmyPercent(state, stat)).toBeLessThanOrEqual(heroPercent(state, stat));
          }
        },
      ),
    );
  });

  it("l'écran lit le chiffre de la place, renforcé puis plafonné, sans calculer lui-même", () => {
    const state = strongest();
    expect(
      heroSlotBonusIn({ ...state, heroes: { ...state.heroes, offense: null } }, "offense"),
    ).toBeNull();
    const offense = heroSlotBonusIn(state, "offense");
    expect(offense).toEqual({
      stat: "attack",
      percent: heroPercent(state, "attack"),
      counted: heroArmyPercent(state, "attack"),
    });
    const weak = placed({ offense: ["heros-limule", OWN] }, { ferocity: 4 });
    const shown = heroSlotBonusIn(weak, "offense");
    expect(shown).toEqual({
      stat: "attack",
      percent: heroSlotBonus("heros-limule", OWN, "offense", weak).percent,
      counted: heroSlotBonus("heros-limule", OWN, "offense", weak).percent,
    });
    // Un héros de mouvement n'a pas le plafond de l'armée : loin du plancher des trajets, ce qui
    // compte est ce qu'il donne (au plancher, voir le test suivant).
    const swift = placed({ defense: ["heros-ichtyosaure", OWN] });
    const move = heroSlotBonusIn(swift, "defense");
    expect(move?.stat).toBe("travelTime");
    expect(move?.percent).toBeLessThan(0);
    expect(move?.counted).toBe(move?.percent);
  });

  it("un héros de mouvement compte en entier hors du plancher, et ce qui reste au plancher", () => {
    // Les durées se multiplient (propriétaire, 21/12/2026, question 6, ADR 0145) : tant que les
    // trajets ne sont pas au plancher, la réduction du héros compte en entier, sur ce qui reste.
    const plain = placed({ defense: ["heros-ichtyosaure", OWN] });
    const shown = heroSlotBonusIn(plain, "defense");
    expect(shown?.percent).toBeLessThan(0);
    expect(modifierPercent(plain, "travelTime")).toBeGreaterThan(BALANCE.modifierFloorPercent);
    expect(shown?.counted).toBe(shown?.percent);
    const swift = placed({ defense: ["heros-ichtyosaure", BEST] }, { current: TOP });
    for (const cilia of [0, 5, 10, 15, TOP]) {
      const state = { ...swift, organelles: { ...swift.organelles, cilia } };
      const counted = heroSlotBonusIn(state, "defense")?.counted ?? 0;
      expect(counted).toBeLessThanOrEqual(0);
      expect(counted).toBeGreaterThanOrEqual(heroSlotBonusIn(state, "defense")?.percent ?? 0);
    }
    // Les Cils au plus haut mettent déjà les trajets au plancher : le héros n'y change plus rien.
    const floored = { ...swift, organelles: { ...swift.organelles, cilia: TOP } };
    const alone = { ...floored, heroes: { ...floored.heroes, defense: null } };
    expect(modifierPercent(alone, "travelTime")).toBe(BALANCE.modifierFloorPercent);
    expect(heroSlotBonusIn(floored, "defense")?.counted).toBe(0);
  });

  it("Courant porteur raccourcit encore les trajets tant qu'ils ne sont pas au plancher", () => {
    // Noyau au rang 20, Ichtyosaure monté au plus haut (sans repas), Courant porteur 12 contre 9.
    const grown: OwnedHero = { level: HEROES.maxLevel, stars: HEROES.maxStars, absorbed: 0 };
    const base = placed({ defense: ["heros-ichtyosaure", grown] });
    const top = { ...base, organelles: { ...base.organelles, nucleus: TOP } };
    const at = (current: number) => ({ ...top, evolutions: { ...top.evolutions, current } });
    expect(modifierPercent(at(12), "travelTime")).toBeGreaterThan(BALANCE.modifierFloorPercent);
    expect(modifierPercent(at(12), "travelTime")).toBeLessThan(
      modifierPercent(at(9), "travelTime"),
    );
    // Avec l'addition, les deux étaient au plancher : les trois niveaux de plus ne changeaient rien.
    const added = (state: PlayerState) =>
      Math.max(
        BALANCE.modifierFloorPercent,
        nucleusPercent(state, "travelTime") + heroPercent(state, "travelTime"),
      );
    expect(added(at(12))).toBe(added(at(9)));
  });
});
