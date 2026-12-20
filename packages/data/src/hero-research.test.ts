// Les recherches qui renforcent les héros, et le plafond de leur part dans l'armée (décision du
// propriétaire du 19/12/2026).
import { describe, expect, it } from "vitest";
import {
  BALANCE,
  EVOLUTION_IDS,
  HEROES,
  HeroRulesSchema,
  STAT_IDS,
  STAT_NAME_KEYS,
  en,
  fr,
} from "./index";

describe("les recherches des héros", () => {
  it("trois évolutions nouvelles, une par branche, et leurs trois statistiques", () => {
    expect(EVOLUTION_IDS).toEqual(expect.arrayContaining(["ferocity", "rampart", "current"]));
    expect(STAT_IDS).toEqual(expect.arrayContaining(["heroAttack", "heroDefense", "heroSpeed"]));
    expect(BALANCE.evolutions.ferocity.branch).toBe("combat");
    expect(BALANCE.evolutions.rampart.branch).toBe("defense");
    expect(BALANCE.evolutions.current.branch).toBe("harvest");
  });

  it("chacune a son nom et le nom de sa statistique, en français et en anglais", () => {
    expect(fr["evolution.ferocity.name"]).toBe("Férocité");
    expect(en["evolution.rampart.name"]).toBe("Rampart");
    expect(fr["evolution.current.name"]).toBe("Courant porteur");
    expect(fr[STAT_NAME_KEYS.heroAttack]).toBe("Force du héros en attaque");
    expect(en[STAT_NAME_KEYS.heroDefense]).toBe("Hero defence strength");
    expect(en[STAT_NAME_KEYS.heroSpeed]).toBe("Movement hero strength");
  });
});

describe("le plafond de la part des héros dans l'armée", () => {
  it("vaut 25 % : un entier de 1 à 99, sinon le schéma refuse", () => {
    expect(HEROES.maxArmySharePercent).toBe(25);
    const valid = (maxArmySharePercent: unknown) =>
      HeroRulesSchema.safeParse({ ...HEROES, maxArmySharePercent }).success;
    expect(valid(25)).toBe(true);
    expect(valid(1)).toBe(true);
    expect(valid(99)).toBe(true);
    for (const wrong of [0, 100, -5, 25.5, "25", null]) expect(valid(wrong)).toBe(false);
  });
});
