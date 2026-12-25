import { createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { HERO_IDS, WATER_IDS } from "@o27/data";
import type { HeroId, Order } from "@o27/data";
import { describe, expect, it } from "vitest";
import { gapTold, partLook, portraitChoices, refusedGap } from "./portraitChoice";

const BORN = createPlayer(1, 0, 0);
const at = (tier: number, change: Partial<PlayerState> = {}): PlayerState => ({
  ...BORN,
  tier,
  apexTitle: "none",
  ...change,
});

function having(state: PlayerState, hero: HeroId): PlayerState {
  const owned = { [hero]: { level: 1, stars: 1, experience: 0 } };
  return { ...state, heroes: { ...state.heroes, owned } };
}

const ids = (state: PlayerState, part: "figure" | "water" | "outline"): string[] =>
  portraitChoices(state, part).map(({ id }) => id);

const order = (figure: string, outline = "membrane"): Order =>
  ({ type: "choosePortrait", figure, water: "night", outline }) as Order;

describe("ce que le portrait propose (ADR 0191, F-03)", () => {
  it("au début : la cellule, les héros sous cadenas, et rien de la course à l'APEX", () => {
    const choices = portraitChoices(at(0), "figure");
    expect(choices.map(({ id }) => id)).toEqual(["cell", ...HERO_IDS]);
    expect(choices.filter(({ gap }) => gap === null).map(({ id }) => id)).toEqual(["cell"]);
  });

  it("la course à l'APEX ouverte : une seule case « Votre APEX », sans dire la lignée", () => {
    const last = portraitChoices(at(12), "figure").at(-1);
    expect(last).toMatchObject({ id: "apex", name: "genes.apex.title", gap: { kind: "title" } });
    expect(last?.look.figure).toBeNull();
    expect(last?.wanted).toBeNull();
  });

  it("un titre gagné montre sa lignée, à tout palier, et aucune autre", () => {
    const shown = ids(at(0, { apexTitle: "tyrannosaur" }), "figure");
    expect(shown.slice(0, 2)).toEqual(["cell", "tyrannosaur"]);
    expect(shown).not.toContain("apex");
    expect(shown).toHaveLength(HERO_IDS.length + 2);
  });

  it("un héros trouvé passe devant ceux qui manquent et garde l'eau choisie", () => {
    const portrait = { figure: "cell", water: "cobalt", outline: "membrane" } as const;
    const state = having(at(0, { portrait }), "heros-mosasaure");
    const [, found, missing] = portraitChoices(state, "figure");
    expect(found).toMatchObject({ id: "heros-mosasaure", gap: null });
    expect(found?.look.water).toBe("cobalt");
    expect(missing).toMatchObject({ gap: { kind: "hero" }, look: { water: "night" } });
  });

  it("sept eaux, toutes libres, montrées derrière la figure portée", () => {
    const waters = portraitChoices(at(0), "water");
    expect(waters.map(({ id }) => id)).toEqual([...WATER_IDS]);
    expect(waters.every(({ gap, look }) => gap === null && look.figure === "cell")).toBe(true);
  });

  it("la cuirasse attend la défense, les fougères la course à l'APEX", () => {
    expect(ids(at(0), "outline")).toEqual(["membrane", "cilia"]);
    expect(ids(at(5), "outline")).toEqual(["membrane", "cilia", "cuirass"]);
    expect(ids(at(12), "outline")).toEqual(["membrane", "cilia", "cuirass", "ferns"]);
    const crowned = at(0, { apexTitle: "tyrannosaur" });
    expect(ids(crowned, "outline")).toEqual(["membrane", "cilia", "ferns"]);
  });

  it("un contour gagné passe devant celui qui manque", () => {
    const crowned = at(12, { apexTitle: "tyrannosaur" });
    expect(ids(crowned, "outline")).toEqual(["membrane", "cilia", "ferns", "cuirass"]);
  });

  it("prendre une case ne change que sa partie", () => {
    const portrait = { figure: "cell", water: "cobalt", outline: "cilia" } as const;
    const water = portraitChoices(at(0, { portrait }), "water").find(({ id }) => id === "night");
    expect(water?.wanted).toEqual({ figure: "cell", water: "night", outline: "cilia" });
  });

  it("chaque bouton de partie ne montre que la sienne", () => {
    const portrait = { figure: "cell", water: "cobalt", outline: "cilia" } as const;
    const state = at(0, { portrait });
    expect(partLook(state, "figure")).toEqual({
      figure: "cell",
      water: "cobalt",
      outline: "membrane",
    });
    expect(partLook(state, "water")).toEqual({
      figure: null,
      water: "cobalt",
      outline: "membrane",
    });
    expect(partLook(state, "outline")).toEqual({ figure: null, water: "night", outline: "cilia" });
  });
});

describe("un choix refusé dit ce qui manque et où le gagner (G-38)", () => {
  it("un refus du serveur désigne la partie qui manque", () => {
    expect(refusedGap(at(0), order("heros-mosasaure"))).toEqual({
      part: "figure",
      id: "heros-mosasaure",
    });
    expect(refusedGap(at(5), order("cell", "cuirass"))).toEqual({ part: "outline", id: "cuirass" });
  });

  it("un refus sans rien qui manque le dit autrement ; un autre ordre ne dit rien", () => {
    expect(refusedGap(at(0), order("cell"))).toBe("lost");
    expect(refusedGap(at(0), { type: "harvest" } as Order)).toBeNull();
  });

  it("un refus ne nomme pas une mécanique pas encore ouverte (F-03)", () => {
    expect(refusedGap(at(0), order("cell", "cuirass"))).toBe("lost");
    expect(refusedGap(at(0), order("tyrannosaur"))).toBe("lost");
    expect(refusedGap(at(12), order("tyrannosaur", "ferns"))).toEqual({
      part: "outline",
      id: "ferns",
    });
  });

  it("chaque manque a sa phrase et son chemin", () => {
    expect(gapTold({ kind: "hero" }, "figure").to).toEqual(["cell", "chests"]);
    expect(gapTold({ kind: "repelled", done: 6, needed: 10 }, "outline").to).toEqual([
      "stories",
      "defense",
    ]);
    const figure = gapTold({ kind: "title" }, "figure");
    const ferns = gapTold({ kind: "title" }, "outline");
    expect(figure.to).toEqual(["season", "apex"]);
    expect(figure.text).not.toBe(ferns.text);
  });
});
