import { describe, expect, it } from "vitest";
import { BALANCE, BalanceSchema, energyShown } from "./index";

const shown = (parts: readonly number[]): readonly number[] => parts.map(energyShown);
const costOf = ({ energy }: { readonly energy: number }): number => energy;

describe("l'énergie se compte en demi-points et se montre en points (ADR 0272)", () => {
  it("toute chasse coûte 0,5, une attaque 1, un prédateur 2 ; la première attaque reste offerte", () => {
    expect(shown(BALANCE.hunt.bands.map(costOf))).toEqual([0.5, 0.5, 0.5]);
    expect(energyShown(BALANCE.rivals.raid.energy)).toBe(1);
    expect(BALANCE.rivals.raid.firstEnergy).toBe(0);
    expect(energyShown(BALANCE.predators.energy)).toBe(2);
  });

  it("récoltes, gisements, Léviathan, coffres, cadeau et boutique : les points d'avant", () => {
    expect(shown(BALANCE.expedition.bands.map(costOf))).toEqual([1, 2, 3]);
    expect(energyShown(BALANCE.ocean.deposit.energy)).toBe(2);
    expect(energyShown(BALANCE.events.leviathan.energy)).toBe(3);
    expect(energyShown(BALANCE.events.leviathan.energyGain)).toBe(5);
    expect(energyShown(BALANCE.chests.normal.energy)).toBe(2);
    expect(energyShown(BALANCE.chests.challenge.energy)).toBe(4);
    expect(energyShown(BALANCE.alliance.gift.energy)).toBe(2);
    expect(energyShown(BALANCE.alliance.shop.energy.amount)).toBe(5);
  });

  it("dix points au plus, un point toutes les vingt minutes, six gardés par la récolte automatique", () => {
    const { max, perPoint, regenSeconds, autoKept } = BALANCE.energy;
    expect(shown([max, autoKept])).toEqual([10, 6]);
    expect(perPoint * regenSeconds).toBe(20 * 60);
  });

  it("le schéma refuse une jauge ou une réserve gardée qui ne tombe pas sur un point entier", () => {
    for (const change of [{ max: 21 }, { autoKept: 11 }]) {
      const broken = { ...BALANCE, energy: { ...BALANCE.energy, ...change } };
      expect(BalanceSchema.safeParse(broken).success, JSON.stringify(change)).toBe(false);
    }
    expect(BalanceSchema.safeParse(BALANCE).success).toBe(true);
  });
});
