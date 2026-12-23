import { HERO_RARITIES } from "@o27/data";
import { describe, expect, it } from "vitest";
import { revealFor } from "../ui/reveals.fixture";
import { revealSaid, revealWord } from "./revealWords";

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
      "5 essences pour Mégalodon\u00a0: 7 réunies sur 500.",
    );
    expect(revealSaid("en", revealFor("mythic", "cells"))).toContain("5 essences for");
  });

  it("des essences d'un héros déjà à vous le disent à voix haute", () => {
    expect(revealSaid("fr", revealFor("mythic", "cells", { known: true }))).toBe(
      "5 essences pour Mégalodon, déjà à vous\u00a0: 7 réunies sur 500.",
    );
    expect(revealSaid("en", revealFor("mythic", "cells", { known: true }))).toContain(
      "already yours",
    );
    expect(revealSaid("fr", revealFor("mythic", "cells"))).not.toContain("déjà à vous");
  });

  it("aucune phrase ne garde une accolade à remplir", () => {
    for (const lang of ["fr", "en"] as const)
      for (const rarity of HERO_RARITIES)
        for (const kind of ["new", "star", "amber", "cells", "formed"] as const)
          expect(revealSaid(lang, revealFor(rarity, kind))).not.toMatch(/[{}]/);
  });
});
