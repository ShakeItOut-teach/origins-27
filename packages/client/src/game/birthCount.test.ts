import { TRAIN_COUNT_MAX } from "@o27/data";
import { describe, expect, it } from "vitest";
import { addOne, cleanCount, countOf } from "./birthCount";

describe("le nombre qu'on tape", () => {
  it("un nombre reste tel qu'il est tapé", () => {
    expect(cleanCount("37")).toBe("37");
    expect(countOf("37")).toBe(37);
  });

  it("vide, zéro ou sans chiffre : zéro naissance", () => {
    for (const raw of ["", "0", "000", "abc", " "]) expect(countOf(cleanCount(raw))).toBe(0);
    expect(cleanCount("")).toBe("");
    expect(cleanCount("000")).toBe("0");
  });

  it("les zéros de tête tombent", () => {
    expect(cleanCount("007")).toBe("7");
  });

  it("collé avec ses séparateurs de milliers, il se lit en entier", () => {
    for (const raw of ["1 200", "1\u202F200", "1\u00A0200", "1,200", "1.200", "1’200"])
      expect(cleanCount(raw)).toBe("1200");
    expect(cleanCount("× 1 250 000")).toBe(String(TRAIN_COUNT_MAX));
  });

  it("collé avec des décimales, il s'arrête à la virgule : jamais dix fois plus", () => {
    expect(cleanCount("12,5")).toBe("12");
    expect(cleanCount("12.75")).toBe("12");
  });

  it("trop grand : la borne d'un ordre", () => {
    expect(cleanCount("99999999999999999999")).toBe(String(TRAIN_COUNT_MAX));
  });

  it("+1 ajoute une cellule, sans passer la borne", () => {
    expect(addOne("")).toBe("1");
    expect(addOne("37")).toBe("38");
    expect(addOne(String(TRAIN_COUNT_MAX))).toBe(String(TRAIN_COUNT_MAX));
  });
});
