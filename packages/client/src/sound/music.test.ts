import { SEASON_DAYS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { ageOf, planOf } from "./music";

describe("la musique au fil des 27 jours (ADR 0071)", () => {
  it("quatre âges : les abysses, les eaux moyennes, le rivage, l'APEX", () => {
    expect([1, 9, 10, 18, 19, 26, SEASON_DAYS, 40].map(ageOf)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
  });

  it("elle remonte et s'éclaircit d'âge en âge", () => {
    const plans = [1, 12, 22, SEASON_DAYS].map((day) => planOf({ day, moment: "calm" }));
    for (let i = 1; i < plans.length; i++) {
      expect(plans[i]?.root).toBeGreaterThan(plans[i - 1]?.root ?? Infinity);
      expect(plans[i]?.beat).toBeLessThan(plans[i - 1]?.beat ?? 0);
    }
  });

  it("la menace presse le pas et fait monter les deux notes du danger", () => {
    const calm = planOf({ day: 5, moment: "calm" });
    const danger = planOf({ day: 5, moment: "danger" });
    expect(danger.beat).toBeLessThan(calm.beat);
    expect(danger.danger).toBeGreaterThan(calm.danger);
  });

  it("la nuit ralentit et fait taire le danger ; la carte fait entendre les créatures", () => {
    const calm = planOf({ day: 5, moment: "calm" });
    expect(planOf({ day: 5, moment: "rest" }).danger).toBe(0);
    expect(planOf({ day: 5, moment: "rest" }).beat).toBeGreaterThan(calm.beat);
    expect(planOf({ day: 5, moment: "map" }).creature).toBeGreaterThan(calm.creature);
  });
});
