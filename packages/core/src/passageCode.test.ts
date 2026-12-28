import { describe, expect, it } from "vitest";
import { codeDigits, codeShown, isPassageCode, passageCodeFrom } from "./passageCode";

const GOOD = "47291836";

describe("le code qui désigne l'application", () => {
  it("se lit en deux groupes de quatre, collé ou tapé", () => {
    expect(codeShown(GOOD)).toBe("4729\u00a01836");
    expect(codeShown("4729")).toBe("4729");
    expect(codeDigits(" 4729-1836 9 ")).toBe(GOOD);
  });

  it("est reconnu, avec ou sans espace", () => {
    expect(isPassageCode(GOOD)).toBe(true);
    expect(isPassageCode("4729\u00a01836")).toBe(true);
    expect(isPassageCode("4729183")).toBe(false);
  });

  it("refuse un seul chiffre faux, où qu'il soit : la partie n'ira jamais chez un inconnu", () => {
    for (const [at, digit] of Array.from(GOOD).entries()) {
      for (let other = 0; other < 10; other++) {
        if (String(other) === digit) continue;
        expect(isPassageCode(GOOD.slice(0, at) + String(other) + GOOD.slice(at + 1))).toBe(false);
      }
    }
  });

  it("refuse deux chiffres voisins inversés", () => {
    for (let at = 0; at < GOOD.length - 1; at++) {
      const swapped =
        GOOD.slice(0, at) + GOOD.charAt(at + 1) + GOOD.charAt(at) + GOOD.slice(at + 2);
      if (swapped !== GOOD) expect(isPassageCode(swapped)).toBe(false);
    }
  });

  it("se fabrique depuis n'importe quel tirage, et reste toujours valable", () => {
    for (let seed = 0; seed < 256; seed++) {
      const random = Uint8Array.from({ length: 8 }, (_, at) => (seed * 7 + at * 31) % 256);
      expect(isPassageCode(passageCodeFrom(random))).toBe(true);
    }
    expect(passageCodeFrom(Uint8Array.of(4, 7, 2, 9, 1, 8, 3))).toBe(GOOD);
    expect(isPassageCode(passageCodeFrom(new Uint8Array(0)))).toBe(true);
  });
});
