import { createPlayer, newHeroes, starUpCost } from "@o27/core";
import type { Heroes, PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { hasHeroFor } from "../game/heroView";
import { translate } from "../game/text";
import { HeroSheetBody } from "./HeroSheetBody";
import { HeroTeam } from "./HeroTeam";

/**
 * Les chemins de l'équipe (C-10) : une place vide mène à la collection si un héros trouvé y va,
 * sinon aux coffres ; la fiche ne propose que les places qui prennent le héros, et
 * l'étoile quand les essences et l'ambre suffisent, sinon ce qui manque et où le trouver.
 */
const OWN = { level: 1, stars: 0, experience: 0 };
const ATTACKER = "heros-limule"; // rôle « attack » : la place offensive seulement

function withHeroes(patch: Partial<Heroes>, tier = 8): PlayerState {
  const base = createPlayer(7, 0, 1000);
  return { ...base, tier, heroes: { ...newHeroes(), ...patch } };
}

const team = (state: PlayerState): string =>
  renderToStaticMarkup(
    createElement(HeroTeam, {
      state,
      lang: "fr",
      onOpenHero: () => undefined,
      onCollection: () => undefined,
      onChests: () => undefined,
      help: null,
    }),
  );

const sheet = (state: PlayerState): string =>
  renderToStaticMarkup(
    createElement(HeroSheetBody, {
      state,
      lang: "fr",
      hero: ATTACKER,
      send: () => ({ ok: false, error: "tier" }) as never,
      onDevour: () => undefined,
      onChests: () => undefined,
    }),
  );

/** Le morceau de la page qui commence à cette place. */
const place = (html: string, slot: string): string =>
  html.slice(html.indexOf(`data-testid="hero-place-${slot}"`));

describe("un héros pour cette place ?", () => {
  it("aucun héros, un qui n'y va pas, un qui y va", () => {
    expect(hasHeroFor(newHeroes(), "offense")).toBe(false);
    const owned = { owned: { [ATTACKER]: OWN } };
    expect(hasHeroFor({ ...newHeroes(), ...owned }, "defense")).toBe(false);
    expect(hasHeroFor({ ...newHeroes(), ...owned }, "offense")).toBe(true);
  });
});

describe("une place vide de l'équipe dit son chemin (G-38)", () => {
  it("sans héros qui y va : vers les coffres ; avec : choisir dans la collection", () => {
    const html = team(withHeroes({ owned: { [ATTACKER]: OWN } }));
    const offense = place(html, "offense");
    const defense = place(html, "defense");
    const label = (key: "hero.slotFreeFits" | "hero.slotFreeNone", slot: string) =>
      `aria-label="${translate("fr", key)}" data-testid="hero-place-${slot}"`;
    expect(html).toContain(label("hero.slotFreeFits", "offense"));
    expect(offense.slice(0, offense.indexOf("</div>"))).toContain(translate("fr", "hero.choose"));
    expect(html).toContain(label("hero.slotFreeNone", "defense"));
    expect(defense).toContain(translate("fr", "hero.toChests"));
  });
});

describe("la fiche d'un héros trouvé", () => {
  it("ne propose que la place qui le prend", () => {
    const html = sheet(withHeroes({ owned: { [ATTACKER]: OWN } }));
    expect(html).toContain('data-testid="hero-assign-offense"');
    expect(html).not.toContain('data-testid="hero-assign-defense"');
  });

  it("prend une étoile quand essences et ambre suffisent ; sinon dit ce qui manque et où l'avoir", () => {
    const cost = starUpCost(ATTACKER, OWN);
    if (cost === null) throw new Error("une étoile attendue");
    const cells = { ...newHeroes().cells, [ATTACKER]: cost.cells };
    const owned = { [ATTACKER]: OWN };
    const rich = sheet(withHeroes({ owned, cells, amber: cost.amber }));
    expect(rich).toContain('data-testid="hero-star-up"');
    expect(rich).not.toContain(translate("fr", "hero.starWhere"));
    for (const poorer of [
      { cells, amber: cost.amber - 1 },
      { cells: { ...cells, [ATTACKER]: cost.cells - 1 }, amber: cost.amber },
    ]) {
      const poor = sheet(withHeroes({ owned, ...poorer }));
      expect(poor).not.toContain('data-testid="hero-star-up"');
      expect(poor).toContain(translate("fr", "hero.starWhere"));
      expect(poor).toContain("−1");
    }
  });

  it("montre son expérience, et aucun bouton pour monter de niveau", () => {
    const owned = { [ATTACKER]: { ...OWN, experience: 1234 } };
    const html = sheet(withHeroes({ owned, amber: 9999 }));
    expect(html).toMatch(/aria-label="Expérience.: 1.234 sur/);
    expect(html).not.toContain("hero-level-up");
    expect(sheet(withHeroes({ owned }, 0))).not.toContain("Expérience");
  });
});
