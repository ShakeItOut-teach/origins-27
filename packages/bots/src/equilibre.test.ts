import { createPlayer, newHeroes, tournamentEntry, troopForce } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { APEX_LINEAGES, BALANCE, HEROES, ORGANELLE_IDS, TOURNAMENT } from "@o27/data";
import { describe, expect, it } from "vitest";
import { asLineage, entryOf, heroShares } from "./equilibre";

const T0 = 1_800_000_000_000;
const STRONG = { level: 30, stars: 5, experience: 0 };

function balancedArmy(): PlayerState {
  const base = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
  const all = ORGANELLE_IDS.map((id) => [id, BALANCE.apex.allBuildingsLevel] as const);
  return {
    ...base,
    tier: BALANCE.apex.tier,
    organelles: { ...base.organelles, ...Object.fromEntries(all) },
    apex: { endsAt: T0, place: 1 },
    troops: { ...base.troops, hunter: 500, guardian: 500 },
    heroes: {
      ...newHeroes(),
      owned: { "heros-megalodon": STRONG, "heros-ammonite": STRONG },
      offense: "heros-megalodon",
      defense: "heros-ammonite",
    },
  };
}

function forceWithoutApex(state: PlayerState): number {
  const entry = tournamentEntry(state);
  if (entry === null) throw new Error("entrée attendue");
  const cells = troopForce(state);
  return (
    (cells.attack + (entry.hero?.attack ?? 0)) * (100 + entry.attackPercent) +
    (cells.defense + entry.wall + (entry.hero?.defense ?? 0)) * (100 + entry.defensePercent)
  );
}

describe("ce que pèsent les héros au tournoi (ADR 0145, ADR 0170)", () => {
  it("heroShares : sans héros, les autres bonus de défense ne bougent pas", () => {
    const state = balancedArmy();
    const none = { ...state, heroes: { ...state.heroes, offense: null, defense: null } };
    const { total } = heroShares(state);
    expect(total).toBeCloseTo((1 - forceWithoutApex(none) / forceWithoutApex(state)) * 100);
    expect(total).toBeGreaterThan(HEROES.maxArmySharePercent - 2);
    expect(total).toBeLessThanOrEqual(HEROES.maxArmySharePercent);
  });

  it("une petite armée menée par un Rare ou un Épique au plus haut reste sous 24 % (ADR 0173, décision 5)", () => {
    const state = balancedArmy();
    for (const hero of ["heros-helicoprion", "heros-dunkleosteus"] as const) {
      const owned = { ...state.heroes.owned, [hero]: STRONG };
      const led = { ...state, heroes: { ...state.heroes, owned, offense: hero } };
      expect(heroShares(led).total, hero).toBeLessThan(24);
    }
  });
});

describe("la même armée dans chaque lignée (ADR 0266)", () => {
  const { troops, ...rest } = balancedArmy();
  const state = { ...rest, troops: { ...troops, hunter: 5000, guardian: 5000 } };
  const total = (unit: { attack: number; defense: number } | null) =>
    (unit?.attack ?? 0) + (unit?.defense ?? 0);

  it("à armée égale, le héros de chaque lignée reste sous la moitié de son propre APEX", () => {
    for (const lineage of APEX_LINEAGES) {
      const { hero, apex, ...entry } = asLineage(state, lineage, 1);
      expect(entry.lineage).toBe(lineage);
      const most = (total(apex) * TOURNAMENT.hero.maxApexPercent) / 100;
      expect.soft(total(hero), lineage).toBeGreaterThan(0);
      expect.soft(total(hero), lineage).toBeLessThanOrEqual(most);
    }
  });

  it("dans sa propre lignée, un joueur garde l'entrée que le jeu lui donne", () => {
    const own = entryOf(state, 1);
    expect(asLineage(state, own.lineage, 1)).toEqual({ ...own, landedAt: 0 });
  });
});
