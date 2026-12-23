import { describe, expect, it } from "vitest";
import { RARITIES, revealFor } from "../ui/reveals.fixture";
import { essencePlaces, revealSaid, revealWord } from "./revealWords";

describe("le mot de la révélation (ADR 0166)", () => {
  it("un héros débloqué se dit tel, jamais des essences", () => {
    for (const kind of ["new", "formed"] as const) {
      expect(revealWord("fr", revealFor("epic", kind))).toBe("Héros débloqué");
      expect(revealWord("en", revealFor("epic", kind))).toBe("Hero unlocked");
    }
  });

  it("des essences, une étoile, de l'ambre : chacun son mot", () => {
    expect(revealWord("fr", revealFor("epic", "cells"))).toBe("Essences");
    expect(revealWord("fr", revealFor("epic", "star"))).toBe("Une étoile de plus");
    expect(revealWord("fr", revealFor("epic", "amber"))).toBe("Changé en ambre");
    expect(revealWord("fr", revealFor("epic", "formed", { stars: 1 }))).toBe("Une étoile de plus");
    expect(revealWord("fr", revealFor("epic", "formed", { amber: 30 }))).toBe("Changé en ambre");
  });

  it("à voix haute : le héros et sa rareté, ou le compte des essences", () => {
    expect(revealSaid("fr", revealFor("mythic", "new"))).toBe(
      "Héros débloqué\u00a0: Mégalodon, Mythique.",
    );
    expect(revealSaid("fr", revealFor("mythic", "cells"))).toBe(
      "5 essences pour Mégalodon\u00a0: 12 réunies sur 60.",
    );
    expect(revealSaid("en", revealFor("mythic", "cells"))).toContain("5 essences for");
  });

  it("aucune phrase ne garde une accolade à remplir", () => {
    for (const lang of ["fr", "en"] as const)
      for (const rarity of RARITIES)
        for (const kind of ["new", "star", "amber", "cells", "formed"] as const)
          expect(revealSaid(lang, revealFor(rarity, kind))).not.toMatch(/[{}]/);
  });
});

describe("les essences posées sur la goutte", () => {
  it("il y en a autant que le coffre en a donné", () => {
    for (const count of [1, 3, 10]) expect(essencePlaces(count)).toHaveLength(count);
  });

  it("elles se tiennent au bord, sans couvrir la forme au milieu", () => {
    for (const { x, y } of essencePlaces(10)) {
      expect(Math.hypot(x - 0.5, y - 0.5)).toBeCloseTo(0.44);
      expect(y).toBeGreaterThan(0.5);
    }
  });
});
