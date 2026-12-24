import { HERO_IDS, HERO_RARITIES } from "@o27/data";
import { describe, expect, it } from "vitest";
import { revealFor } from "../ui/reveals.fixture";
import { heroName } from "./heroView";
import { revealSaid, revealWord } from "./revealWords";
import { fillText, translate } from "./text";

describe("le mot de la révélation (ADR 0166)", () => {
  it("un héros débloqué se dit tel, jamais des essences", () => {
    for (const kind of ["new", "formed"] as const) {
      expect(revealWord("fr", revealFor("epic", kind))).toBe("Héros débloqué");
      expect(revealWord("en", revealFor("epic", kind))).toBe("Hero unlocked");
    }
  });

  it("des essences, un héros déjà à vous : chacun son mot", () => {
    expect(revealWord("fr", revealFor("epic", "cells"))).toBe("Essences");
    expect(revealWord("fr", revealFor("epic", "double"))).toBe("Déjà à vous");
  });

  it("le mot d'une carte tient sur une ligne à 320 px", () => {
    for (const lang of ["fr", "en"] as const)
      for (const reveal of [
        revealFor("epic", "new"),
        revealFor("epic", "formed"),
        revealFor("epic", "double"),
        revealFor("epic", "double", { full: true }),
      ])
        expect(revealWord(lang, reveal).length).toBeLessThanOrEqual(18);
  });

  it("un héros entier à cinq étoiles dit qu'il a tout, jamais seulement « déjà à vous »", () => {
    const full = { full: true } as const;
    expect(revealWord("fr", revealFor("epic", "double", full))).toBe("Toutes ses étoiles");
    expect(revealWord("fr", revealFor("epic", "cells", full))).toBe("Essences");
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

  it("un héros entier déjà à vous se dit en essences, à voix haute", () => {
    expect(revealSaid("fr", revealFor("epic", "double"))).toBe(
      "70 essences pour Dunkleosteus, déjà à vous\u00a0: 72 réunies sur 70.",
    );
  });

  it("à cinq étoiles, une seule phrase, au bon français pour chaque héros", () => {
    for (const lang of ["fr", "en"] as const)
      for (const hero of HERO_IDS) {
        const said = revealSaid(lang, revealFor("epic", "cells", { full: true, hero }));
        const n = revealFor("epic", "cells").cells;
        expect(said).toBe(
          fillText(translate(lang, "hero.gotFull"), { n, name: heroName(lang, hero) }),
        );
        expect(said).not.toMatch(/\bde [AEIOUYHÉ]/);
      }
  });

  it("aucune phrase ne garde une accolade à remplir", () => {
    for (const lang of ["fr", "en"] as const)
      for (const rarity of HERO_RARITIES)
        for (const kind of ["new", "double", "cells", "formed"] as const)
          expect(revealSaid(lang, revealFor(rarity, kind))).not.toMatch(/[{}]/);
  });
});
