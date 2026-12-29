import { describe, expect, it } from "vitest";
import { BALANCE } from "./balance";
import { ESSENCE_SOURCES, FIGHT_ESSENCES, FightEssencesSchema } from "./fight-essences";
import { OrderSchema } from "./orders";
import { UNLOCKS } from "./unlocks";

const orderTier = (type: string) =>
  UNLOCKS.find(({ orders }) => orders.some((order) => order === type))?.tier ?? -1;

describe("les essences gagnées au combat (ADR 0256)", () => {
  it("les quatre gains acceptés par le propriétaire, et leur nombre par jour", () => {
    expect(ESSENCE_SOURCES.map((source) => [source, FIGHT_ESSENCES.gains[source]])).toEqual([
      ["revenge", { essences: 4, perDay: 1 }],
      ["leviathan", { essences: 3, perDay: 1 }],
      ["newFoe", { essences: 2, perDay: 2 }],
      ["repelled", { essences: 1, perDay: 2 }],
    ]);
    expect(FIGHT_ESSENCES.revengeHours).toBe(24);
  });

  it("aucun Mythique ne se suit, et la vengeance paie le plus", () => {
    expect(FIGHT_ESSENCES.highestRarity).toBe("legendary");
    const { gains } = FIGHT_ESSENCES;
    const low = { ...gains, revenge: { essences: 3, perDay: 1 } };
    expect(FightEssencesSchema.safeParse(FIGHT_ESSENCES).success).toBe(true);
    expect(FightEssencesSchema.safeParse({ ...FIGHT_ESSENCES, gains: low }).success).toBe(false);
    const mythic = { ...FIGHT_ESSENCES, highestRarity: "mythic" };
    expect(FightEssencesSchema.safeParse(mythic).success).toBe(false);
  });

  it("suivre un héros s'ouvre juste après tous les accélérateurs, qui paient aussi l'ennemi nouveau", () => {
    expect(orderTier("followHero")).toBe(BALANCE.boost.tier + 1);
    const ok = (order: unknown) => OrderSchema.safeParse(order).success;
    expect(ok({ type: "followHero", hero: "heros-liopleurodon" })).toBe(true);
    expect(ok({ type: "followHero", hero: null })).toBe(false);
    expect(ok({ type: "followHero" })).toBe(false);
    expect(ok({ type: "followHero", hero: "heros-dragon" })).toBe(false);
  });
});
