import { newHeroes, starUpCost } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { HEROES } from "@o27/data";
import type { HeroId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { growing, grown, rich } from "../ui/heroGrowth.fixture";
import { amberFact } from "./heroPurse";
import { purseFace, starReady, starReadyAway, starRows } from "./starList";
import { purseShown, starsReady } from "./starPurse";
import { isVisible } from "./unlock";

const LIMULE = "heros-limule";
const AMMONITE = "heros-ammonite";
const price = starUpCost(LIMULE, grown(1));
if (price === null) throw new Error("une étoile attendue");

const OPENS = Array.from({ length: 30 }, (_, tier) => tier).find((tier) =>
  isVisible("heroGrowth", tier),
);
if (OPENS === undefined) throw new Error("un palier attendu");

function team(
  amber: number,
  owned: Partial<Record<HeroId, readonly [stars: number, cells: number]>>,
  tier = 9,
): PlayerState {
  const cells = { ...newHeroes().cells };
  const heroes: Partial<Record<HeroId, ReturnType<typeof grown>>> = {};
  for (const [id, [stars, held]] of Object.entries(owned) as [
    HeroId,
    readonly [number, number],
  ][]) {
    heroes[id] = grown(3, stars);
    cells[id] = held;
  }
  return growing({ amber, cells, owned: heroes }, tier);
}

describe("la languette n'existe qu'à partir du palier des étoiles (F-03)", () => {
  it("rien avant, même avec de quoi payer", () => {
    const heroes = { [LIMULE]: [0, 10 * price.cells] } as const;
    const before = team(10 ** 5, heroes, OPENS - 1);
    expect(purseShown(before)).toBe(false);
    expect(starsReady(before)).toBe(0);
    expect(starReady(before, LIMULE)).toBe(false);
    expect(purseShown(team(10 ** 5, heroes, OPENS))).toBe(true);
    expect(starsReady(team(10 ** 5, heroes, OPENS))).toBeGreaterThan(0);
  });

  it("rien sans héros ni ambre : pas de pastille vide", () => {
    expect(purseShown(growing({ amber: 0 }))).toBe(false);
    expect(purseShown(growing({ amber: 3 }))).toBe(true);
    expect(purseShown(team(0, { [LIMULE]: [0, 0] }))).toBe(true);
    expect(purseShown(team(0, { [LIMULE]: [HEROES.maxStars, 0] }))).toBe(false);
  });
});

describe("ce que dit la languette (conseil 63)", () => {
  it("des étoiles payables : l'ambre et leur nombre, sans héros", () => {
    const face = purseFace(rich(LIMULE, grown(1), price.cells, price.amber), "fr");
    expect(face).toMatchObject({ stars: 1, near: null, amberMax: null });
    expect(face.label).toBe(`Ambre\u00a0: ${String(price.amber)}. 1 étoile à ajouter.`);
  });

  it("sinon, le plus proche et ses essences", () => {
    const face = purseFace(rich(LIMULE, grown(1), price.cells - 3, 64), "fr");
    expect(face.stars).toBe(0);
    expect(face.near).toEqual({
      hero: LIMULE,
      cells: { now: price.cells - 3, max: price.cells },
    });
    expect(face.amberMax).toBeNull();
    expect(face.label).toContain("Limule");
  });

  it("essences réunies, ambre trop courte : c'est l'ambre qui dit ce qui manque", () => {
    const face = purseFace(rich(LIMULE, grown(1), price.cells, price.amber - 1), "en");
    expect(face).toMatchObject({
      stars: 0,
      amber: String(price.amber - 1),
      amberMax: String(price.amber),
      near: { hero: LIMULE, cells: null },
    });
  });

  it("toutes les étoiles prises : l'ambre seule", () => {
    const face = purseFace(team(40, { [LIMULE]: [HEROES.maxStars, 0] }), "fr");
    expect(face).toMatchObject({ amber: "40", stars: 0, near: null, label: "Ambre\u00a0: 40" });
  });

  it("la languette dit l'ambre avec les mots de la liste", () => {
    const done = team(40, { [LIMULE]: [HEROES.maxStars, 0] });
    for (const lang of ["fr", "en"] as const)
      expect(purseFace(done, lang).label).toBe(amberFact(lang, 40).label);
    const short = rich(LIMULE, grown(1), price.cells, price.amber - 1);
    expect(purseFace(short, "fr").label).toContain(
      amberFact("fr", price.amber - 1, price.amber).label,
    );
  });
});

describe("la liste des héros sous la languette", () => {
  it("les prêts d'abord, puis les plus proches ; ceux qui ont tout ferment la liste", () => {
    const state = team(price.amber, {
      [AMMONITE]: [HEROES.maxStars, 0],
      [LIMULE]: [0, price.cells],
      "heros-megalodon": [0, 1],
    });
    const rows = starRows(state, "fr");
    expect(rows.map((row) => row.hero)).toEqual([LIMULE, "heros-megalodon", AMMONITE]);
    expect(rows.map((row) => row.ready)).toEqual([true, false, false]);
    expect(rows.map((row) => row.gauges.length)).toEqual([2, 2, 0]);
  });
});

describe("le chemin du point d'or", () => {
  it("la porte de la collection s'allume pour un héros prêt qui ne tient pas de place", () => {
    const state = team(price.amber, { [LIMULE]: [0, price.cells] });
    expect(starReadyAway(state)).toBe(true);
    const placed = { ...state, heroes: { ...state.heroes, offense: LIMULE } } as const;
    expect(starReadyAway(placed)).toBe(false);
    expect(starReady(placed, LIMULE)).toBe(true);
    expect(starReady(placed, AMMONITE)).toBe(false);
  });
});
