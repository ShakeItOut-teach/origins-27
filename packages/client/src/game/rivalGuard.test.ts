import { describe, expect, it } from "vitest";
import { guardRangeText } from "./rivalGuard";

describe("la garde d'un rival, à l'écran", () => {
  it("la fiche d'un organisme non espionné dit sa fourchette, en phrase, jamais sous 1", () => {
    expect(guardRangeText("entre {a} et {b}", 10)).toBe("entre 7 et 13");
    expect(guardRangeText("between {a} and {b}", 1)).toBe("between 1 and 2");
  });
});
