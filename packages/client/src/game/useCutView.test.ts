import { describe, expect, it } from "vitest";
import { shouldLand } from "./useCutView";

/** La coupe se pose sur votre cellule (ADR 0143) : une fois par clé, jamais cachée. */
describe("l'atterrissage de la coupe", () => {
  it("montrée et pas encore posée pour cette clé : elle se pose", () => {
    expect(shouldLand(false, null, "3:12:32")).toBe(true);
    expect(shouldLand(false, "3:12:32", "3:12:34")).toBe(true);
  });

  it("déjà posée pour cette clé, ou cachée : elle ne bouge pas", () => {
    expect(shouldLand(false, "3:12:32", "3:12:32")).toBe(false);
    expect(shouldLand(true, null, "3:12:32")).toBe(false);
  });
});
