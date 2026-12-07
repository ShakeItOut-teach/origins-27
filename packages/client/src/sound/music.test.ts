import { SEASON_DAYS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { CROSSFADE_S, PASSAGES, ageOf, lapOf, liftOf, planOf } from "./music";

describe("la musique au fil des 27 jours (ADR 0076)", () => {
  it("quatre âges : les abysses, les eaux moyennes, le rivage, l'APEX", () => {
    expect([1, 9, 10, 18, 19, 26, SEASON_DAYS, 40].map(ageOf)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
  });

  it("d'âge en âge, le morceau s'éclaircit et remonte vers son ton d'origine", () => {
    const plans = [1, 12, 22, SEASON_DAYS].map((day) => planOf({ day, moment: "calm" }));
    for (let i = 1; i < plans.length; i++) {
      expect(plans[i]?.cut).toBeGreaterThan(plans[i - 1]?.cut ?? Infinity);
      expect(plans[i]?.rate).toBeGreaterThan(plans[i - 1]?.rate ?? Infinity);
    }
    expect(plans[0]?.rate).toBeLessThan(1);
  });

  it("chaque moment a son passage : la montée, la partie tendue, le passage paisible", () => {
    const passageOf = (moment: "calm" | "map" | "danger" | "rest"): string =>
      planOf({ day: 5, moment }).passage;
    expect(passageOf("calm")).toBe("rise");
    expect(passageOf("map")).toBe("rise");
    expect(passageOf("danger")).toBe("tense");
    expect(passageOf("rest")).toBe("still");
  });

  it("seule la menace fait sonner les deux notes du danger ; la carte ouvre l'espace et le sonar", () => {
    const calm = planOf({ day: 5, moment: "calm" });
    expect(calm.danger).toBe(0);
    expect(planOf({ day: 5, moment: "danger" }).danger).toBeGreaterThan(0);
    const map = planOf({ day: 5, moment: "map" });
    expect(map.echo).toBeGreaterThan(calm.echo);
    expect(map.sonar).toBeGreaterThan(calm.sonar);
  });

  it("la nuit étouffe et ralentit, sans le danger", () => {
    const calm = planOf({ day: 20, moment: "calm" });
    const rest = planOf({ day: 20, moment: "rest" });
    expect(rest.cut).toBeLessThan(calm.cut);
    expect(rest.rate).toBeLessThan(calm.rate);
    expect(rest.danger).toBe(0);
  });
});

describe("les boucles du morceau", () => {
  it("les trois passages se suivent sans se chevaucher dans le morceau", () => {
    expect(PASSAGES.rise.to).toBeLessThanOrEqual(PASSAGES.still.from);
    expect(PASSAGES.still.to).toBeLessThanOrEqual(PASSAGES.tense.from);
  });

  it("deux tours se fondent l'un dans l'autre, et la vitesse allonge le tour", () => {
    const lap = lapOf("tense", 0.9, 10);
    expect(lap.from).toBe(PASSAGES.tense.from);
    expect(lap.span).toBeCloseTo(PASSAGES.tense.to - PASSAGES.tense.from);
    expect(lap.len).toBeCloseTo(lap.span / 0.9);
    expect(lap.next).toBeCloseTo(lap.at + lap.len - CROSSFADE_S);
  });

  it("chaque passage est ramené au même niveau, sans jamais trop pousser un silence", () => {
    const rate = 100;
    const samples = new Float32Array(rate * 200);
    // La montée deux fois plus forte que le passage paisible ; la partie tendue muette.
    samples.fill(0.2, 0, rate * 86);
    samples.fill(0.1, Math.ceil(rate * 88.8), rate * 122);
    const rise = liftOf(samples, rate, "rise");
    const still = liftOf(samples, rate, "still");
    expect(still).toBeCloseTo(rise * 2, 1);
    expect(liftOf(samples, rate, "tense")).toBe(0);
    expect(liftOf(new Float32Array(rate * 200).fill(0.0001), rate, "rise")).toBe(4);
  });
});
