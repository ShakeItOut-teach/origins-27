/**
 * La règle de l'entretien déjà réduit (ADR 0093), étendue aux durées des chantiers, des naissances
 * et des trajets (propriétaire, 21/12/2026, ADR 0145) : chaque source de réduction se retire de ce
 * que les autres ont laissé. Les réductions se multiplient, au lieu de s'additionner ; le plancher
 * reste appliqué après, comme filet. Les autres statistiques gardent l'addition.
 */
import { BALANCE } from "@o27/data";
import type { MutationId } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  createPlayer,
  evolutionPercent,
  modifierPercent,
  nucleusPercent,
  partyOf,
  upkeepRate,
} from "./index";
import type { PlayerState } from "./index";
import { compoundPercent } from "./stats";

const T0 = 1_800_000_000_000;
const FLOOR = BALANCE.modifierFloorPercent;

interface Stack {
  readonly nucleus: number;
  readonly frugal: number;
  readonly dormancy: boolean;
}

/** Un joueur et ses sources de réduction d'entretien : le Noyau, Sobriété, la Dormance. */
function player({ nucleus, frugal, dormancy }: Stack): PlayerState {
  const base = createPlayer(7, T0, T0);
  const mutations: readonly MutationId[] = dormancy ? ["dormancy"] : [];
  return {
    ...base,
    organelles: { ...base.organelles, nucleus },
    evolutions: { ...base.evolutions, frugal },
    mutations,
    troops: partyOf({ hunter: 100 }),
  };
}

const stacks = fc.record({
  nucleus: fc.integer({ min: 1, max: 40 }),
  frugal: fc.integer({ min: 0, max: BALANCE.research.maxLevel }),
  dormancy: fc.boolean(),
});

/** Une liste de réductions et de hausses, chacune d'une source. */
const parts = fc.array(fc.integer({ min: -90, max: 50 }), { maxLength: 9 });

describe("l'entretien déjà réduit : les réductions se multiplient", () => {
  it("chaque réduction se retire de ce que les autres ont laissé", () => {
    // −20 % puis −10 % : il reste 80 % × 90 % = 72 %, soit −28 % (et non −30 %).
    expect(compoundPercent([-20, -10])).toBe(-28);
    // Le Noyau au niveau 16 (−30 %), la Dormance (−15 %), Sobriété au niveau 10 (−20 %) :
    // 70 % × 85 % × 80 % = 47,6 %, soit −52 % (l'addition aurait donné −65 %).
    expect(compoundPercent([-30, -15, -20])).toBe(-52);
    expect(compoundPercent([])).toBe(0);
    expect(compoundPercent([0, 0])).toBe(0);
  });

  it("l'ordre des réductions ne change rien", () => {
    fc.assert(
      fc.property(parts, (list) => {
        const reversed = [...list].reverse();
        const sorted = [...list].sort((a, b) => a - b);
        expect(compoundPercent(reversed)).toBe(compoundPercent(list));
        expect(compoundPercent(sorted)).toBe(compoundPercent(list));
      }),
    );
  });

  it("avec une seule réduction, le résultat est le même qu'avec l'addition", () => {
    fc.assert(
      fc.property(fc.integer({ min: -100, max: 100 }), (percent) => {
        expect(compoundPercent([percent])).toBe(percent);
        expect(compoundPercent([0, percent, 0])).toBe(percent);
      }),
    );
    // Un joueur dont seul le Noyau réduit l'entretien : rien ne change pour lui.
    const nucleusOnly = player({ nucleus: 9, frugal: 0, dormancy: false });
    expect(modifierPercent(nucleusOnly, "upkeep")).toBe(nucleusPercent(nucleusOnly, "upkeep"));
    const frugalOnly = player({ nucleus: 1, frugal: 4, dormancy: false });
    expect(modifierPercent(frugalOnly, "upkeep")).toBe(evolutionPercent(frugalOnly, "upkeep"));
  });

  it("des réductions multipliées réduisent moins que leur somme, jamais moins que la plus forte", () => {
    fc.assert(
      fc.property(fc.array(fc.integer({ min: -90, max: 0 }), { maxLength: 9 }), (list) => {
        const combined = compoundPercent(list);
        const sum = list.reduce((total, percent) => total + percent, 0);
        expect(combined).toBeGreaterThanOrEqual(sum);
        expect(combined).toBeLessThanOrEqual(Math.min(0, ...list));
        expect(combined).toBeGreaterThanOrEqual(-100);
      }),
    );
  });

  it("l'entretien d'un joueur ne passe jamais sous le plancher, et reste un entier", () => {
    fc.assert(
      fc.property(stacks, (stack) => {
        const percent = modifierPercent(player(stack), "upkeep");
        expect(Number.isInteger(percent)).toBe(true);
        expect(percent).toBeGreaterThanOrEqual(FLOOR);
        expect(percent).toBeLessThanOrEqual(0);
        expect(upkeepRate(player(stack))).toBeGreaterThan(0);
      }),
    );
  });

  it("le Noyau, Sobriété et la Dormance d'un joueur se multiplient, plancher appliqué après", () => {
    const stack = { nucleus: 16, frugal: 10, dormancy: true };
    const state = player(stack);
    const nucleus = nucleusPercent(state, "upkeep");
    const frugal = evolutionPercent(state, "upkeep");
    const dormancy = BALANCE.mutations.dormancy.percent;
    expect(modifierPercent(state, "upkeep")).toBe(
      Math.max(FLOOR, compoundPercent([nucleus, frugal, dormancy])),
    );
    // Tout au plus haut : le plancher retient encore, comme un filet.
    const maxed = player({ nucleus: 60, frugal: BALANCE.research.maxLevel, dormancy: true });
    expect(modifierPercent(maxed, "upkeep")).toBe(FLOOR);
  });

  it("les autres statistiques gardent l'addition", () => {
    const state = player({ nucleus: 16, frugal: 10, dormancy: true });
    const sugar = modifierPercent(state, "sugarProduction");
    expect(sugar).toBe(nucleusPercent(state, "sugarProduction"));
    const evolved = { ...state, evolutions: { ...state.evolutions, synthesis: 12 } };
    expect(modifierPercent(evolved, "bricksProduction")).toBe(
      nucleusPercent(evolved, "bricksProduction") + evolutionPercent(evolved, "bricksProduction"),
    );
  });
});

describe("les durées se multiplient comme l'entretien (propriétaire, 21/12/2026)", () => {
  /** Un joueur au Noyau 20, avec cette recherche de durée à ce niveau. */
  function timed(id: "repair" | "frenzy" | "pursuit", level: number): PlayerState {
    const state = player({ nucleus: BALANCE.research.maxLevel, frugal: 0, dormancy: false });
    return { ...state, evolutions: { ...state.evolutions, [id]: level } };
  }

  it("au Noyau 20, Réparation rapide au niveau 14 raccourcit encore les chantiers", () => {
    const at13 = timed("repair", 13);
    const at14 = timed("repair", 14);
    const nucleus = nucleusPercent(at13, "buildTime");
    expect(modifierPercent(at13, "buildTime")).toBe(
      Math.max(FLOOR, compoundPercent([nucleus, evolutionPercent(at13, "buildTime")])),
    );
    expect(modifierPercent(at14, "buildTime")).toBeLessThan(modifierPercent(at13, "buildTime"));
    // Avec l'addition, les deux niveaux étaient déjà au plancher : le 14e ne changeait rien.
    const added = (state: PlayerState) =>
      Math.max(FLOOR, nucleus + evolutionPercent(state, "buildTime"));
    expect(added(at14)).toBe(added(at13));
  });

  it("les naissances et les trajets se multiplient aussi", () => {
    for (const [id, stat] of [
      ["frenzy", "trainTime"],
      ["pursuit", "travelTime"],
    ] as const) {
      const state = timed(id, 10);
      expect(modifierPercent(state, stat)).toBe(
        Math.max(
          FLOOR,
          compoundPercent([nucleusPercent(state, stat), evolutionPercent(state, stat)]),
        ),
      );
    }
  });
});
