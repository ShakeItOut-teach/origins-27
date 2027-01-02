import { applyOrder, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { HEROES } from "@o27/data";
import type { HeroId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { revealFor } from "../ui/reveals.fixture";
import { openingAims, revealSays, summarySays } from "./guideChests";
import { GUIDE_STEPS } from "./guideSteps";
import { guideText } from "./guideText";
import type { GuideAim } from "./guideAim";
import { revealsOf, summaryOf } from "./heroReveal";
import type { Reveal } from "./heroReveal";
import { heroName } from "./heroView";
import { declared } from "./sheetRules";
import { readSheet } from "./tokenSheet.fixture";

const AMMONITE: HeroId = "heros-ammonite";
const OWNED = { level: 1, stars: 0, experience: 0 };
const born = (seed = 7): PlayerState => {
  const first = createPlayer(seed, 0, 1_000, { worldSeed: 27, slot: 4 });
  return {
    ...first,
    tier: 4,
    organelles: { ...first.organelles, symbiosome: 1 },
    heroes: { ...first.heroes, chests: 20, arrival: 20 },
  };
};
const withAmber = (amber: number): PlayerState => {
  const state = born();
  const owned = { [AMMONITE]: OWNED };
  return { ...state, heroes: { ...state.heroes, owned, amber } };
};
const need = HEROES.rarities.common.cells;
const said = (aim: Pick<GuideAim, "say" | "fill"> | null): string =>
  aim === null ? "" : guideText("fr", aim.say, aim.fill);

describe("la phrase d'un coffre suit l'état du héros (ADR 0279)", () => {
  const says = (reveal: Reveal, state = born()): string => said(revealSays(state, reveal));
  const cells = (extra: Partial<Reveal>): Reveal => revealFor("common", "cells", extra);

  it("pas encore obtenu : le nombre exact qui manque, puis le singulier", () => {
    expect(says(cells({ gathered: need - 3 }))).toBe(
      "Plus que [3 essences|heroCells] pour obtenir *Ammonite*.",
    );
    expect(says(cells({ gathered: need - 1 }))).toContain("Plus qu’[une essence|");
  });

  it("ces essences suffisent, ou le héros sort entier : il est débloqué", () => {
    for (const kind of ["formed", "new"] as const)
      expect(says(revealFor("common", kind))).toBe("*Ammonite* est débloqué.");
  });

  it("déjà obtenu : les essences le renforceront, jamais « il est à vous » plus tard", () => {
    const text = says(cells({ known: true, gathered: need - 2 }), withAmber(999));
    expect(text).toContain("donneront des étoiles à *Ammonite*");
    expect(text).not.toContain("obtenir");
  });

  it("jauge pleine : l'étoile se dit seulement si l'ambre suffit aussi", () => {
    const full = cells({ known: true, gathered: need });
    expect(says(full, withAmber(999))).toContain("peut gagner [une étoile|star]");
    expect(says(full, withAmber(0))).toContain("donneront des étoiles");
  });

  it("déjà obtenu et sorti entier : ce double devient des essences", () => {
    expect(says(revealFor("common", "double"))).toContain("Ce double de *Ammonite*");
  });
});

describe("les coffres s'ouvrent par lot, et aucun bouton n'y est mort (ADR 0289)", () => {
  const reveals = [revealFor("common", "new"), revealFor("rare", "cells")];
  const look = (opening: { index: number; over: boolean }) =>
    openingAims(
      {
        ...{ state: born(), seen: new Set<string>(), scene: true, late: false },
        opening: { reveals, ...opening },
      },
      "guide.chests",
    );

  it("« Ouvrir les autres » est montré d'abord, « suivant » seulement s'il n'est pas là", () => {
    const places = look({ index: 0, over: false }).map(({ at }) => at ?? "");
    expect(places[0]).toContain("capsule-chain");
    expect(places[1]).toContain("capsule-next");
    expect(new Set(look({ index: 0, over: false }).slice(0, 2).map(said)).size).toBe(1);
  });

  it("sur la page, le seul bouton qui répond est celui qui ouvre tout le lot, et il est blanc", () => {
    const look = { state: born(), seen: new Set<string>(), scene: false, late: false };
    const aims = GUIDE_STEPS.find(({ id }) => id === "chests")?.aims({ ...look, opening: null });
    const many = aims?.find(({ at }) => at?.includes("hero-open-many"));
    expect(many?.also).toBe(".hero-chances");
    const css = readSheet("../ui/Guide.css");
    const shown = ".hero-actions > .button.button-quiet[data-tuto-ring]";
    const beside = ".hero-actions:has(> .button-quiet[data-tuto-ring]) > .button";
    expect(declared(css, shown, "background")).toBe("var(--white)");
    expect(declared(css, beside, "background")).toBe("transparent");
  });

  it("toute la scène répond, à chaque moment", () => {
    for (const over of [false, true]) {
      for (const aim of look({ index: 0, over })) expect(aim.also).toBe(".capsule-veil");
    }
  });
});

describe("le bilan du guide se calcule sur ce lot (ADR 0279)", () => {
  const summary = (state: PlayerState, reveals: readonly Reveal[]): GuideAim | undefined =>
    openingAims(
      {
        ...{ state, seen: new Set<string>(), scene: true, late: false },
        opening: { reveals, index: reveals.length - 1, over: true },
      },
      "guide.chests",
    )[0];

  it("deux lots de suite : deux phrases justes, sur un héros de la liste", () => {
    for (const seed of [1, 7, 42, 99, 1234, 5150]) {
      let state = born(seed);
      const texts: string[] = [];
      for (const [batch, count] of [10, 10].entries()) {
        const before = state;
        const result = applyOrder(state, { type: "openHeroChest", count }, state.now);
        if (!result.ok) throw new Error(result.error);
        state = result.state;
        const reveals = revealsOf(result.events, before);
        const aim = summary(state, reveals);
        const named = summaryOf(reveals).heroes.find(({ hero }) => aim?.lit?.includes(hero));
        if (aim === undefined || named === undefined) throw new Error("héros affiché attendu");
        const text = said(aim);
        texts.push(text);
        expect(text).toContain(heroName("fr", named.hero));
        const isOwned = state.heroes.owned[named.hero] !== undefined;
        const left = HEROES.rarities[HEROES.heroes[named.hero].rarity].cells;
        const missing = left - state.heroes.cells[named.hero];
        if (text.includes("Plus qu")) expect(isOwned).toBe(false);
        else expect(isOwned).toBe(true);
        if (text.includes("Plus que")) expect(text).toContain(`Plus que [${String(missing)} `);
        if (batch === 1 && state.heroes.owned[named.hero] !== undefined)
          expect(text).toMatch(/débloqué|donneront des étoiles/);
      }
      expect(new Set(texts).size).toBe(2);
    }
  });

  it("le premier lot dit ce qui manque au plus proche ; le suivant, d'abord ce qui est gagné", () => {
    const won = revealFor("common", "new");
    const near = revealFor("uncommon", "cells", { gathered: 3 });
    const far = revealFor("rare", "cells", { gathered: 1 });
    const fed = revealFor("common", "cells", { known: true });
    expect(summarySays([won, near, far], true)?.hero).toBe(near.hero);
    expect(said(summarySays([won, near, far], false))).toContain("est débloqué");
    expect(said(summarySays([near, fed], false))).toContain("donneront des étoiles à *Ammonite*");
    expect(summarySays([far, near], false)?.hero).toBe(near.hero);
  });
});
