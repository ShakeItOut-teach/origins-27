import { describe, expect, it } from "vitest";
import { readCount, shareOf, withinRange } from "./sliderCount";

const births = { min: 1, max: 36 };
const party = { min: 0, max: 36 };

describe("le nombre qu'on tape", () => {
  it("un nombre permis reste tel qu'il est tapé, sans ses zéros de tête", () => {
    expect(readCount("24", births)).toEqual({ text: "24", value: 24 });
    expect(readCount("007", births)).toEqual({ text: "7", value: 7 });
  });

  it("trop grand, il est ramené au maximum", () => {
    expect(readCount("999", births)).toEqual({ text: "36", value: 36 });
    expect(readCount("99999999999999999999", births).value).toBe(36);
  });

  it("vide ou sans chiffre : le champ se vide et le plus petit nombre permis compte", () => {
    for (const raw of ["", "abc", " "]) {
      expect(readCount(raw, births)).toEqual({ text: "", value: 1 });
      expect(readCount(raw, party)).toEqual({ text: "", value: 0 });
    }
  });

  it("zéro se tape là où il est permis, et nulle part ailleurs", () => {
    expect(readCount("0", births)).toEqual({ text: "", value: 1 });
    expect(readCount("0", party)).toEqual({ text: "0", value: 0 });
  });

  it("collé avec ses séparateurs de milliers, il se lit en entier", () => {
    const wide = { min: 1, max: 1_000_000 };
    for (const raw of ["1 200", "1\u202F200", "1\u00A0200", "1,200", "1.200", "1’200"])
      expect(readCount(raw, wide).value).toBe(1200);
  });

  it("collé avec des décimales, il s'arrête à la virgule : jamais dix fois plus", () => {
    expect(readCount("12,5", births).value).toBe(12);
    expect(readCount("12.75", births).value).toBe(12);
  });
});

describe("la place du nombre sur le curseur", () => {
  it("24 sur 36 : aux deux tiers ; jamais hors du curseur", () => {
    expect(shareOf(24, 36)).toBeCloseTo(2 / 3);
    expect(shareOf(0, 36)).toBe(0);
    expect(shareOf(50, 36)).toBe(1);
    expect(shareOf(1, 0)).toBe(0);
  });

  it("rien de payable : le plus petit nombre permis reste", () => {
    expect(withinRange(20, { min: 1, max: 0 })).toBe(1);
  });
});
