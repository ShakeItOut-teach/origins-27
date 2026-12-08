import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import { battleRuleNumbers } from "./battleRules";

describe("les règles du combat sur la fiche", () => {
  it("disent la part perdue à force égale que le jeu applique : 30 % et 16 %, jamais « 15.5 »", () => {
    expect(BALANCE.rivals.combat.defenderLossPercent).toBe(15.5);
    expect(battleRuleNumbers()).toEqual({ a: "30", d: "16", min: "2", max: "90" });
  });
});
